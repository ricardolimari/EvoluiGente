import { jsPDF } from 'jspdf'
import QRCode from 'qrcode'

export function formatWorkload(minutes: number): string {
  if (minutes < 60) return `${minutes} min`
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return m === 0 ? `${h}h` : `${h}h ${m}min`
}

export type CertificateParams = {
  collaboratorName: string
  trailTitle: string
  platformName: string
  primaryColor: string
  secondaryColor: string
  /** Data URL (data:image/...;base64,...) da logo da empresa, ou null se não configurada. */
  logoBase64: string | null
  workloadMinutes: number
  showWorkload: boolean
  issuedAt: Date
  /** ID real da linha em `certificates` — usado para montar o link de validação/QR Code. */
  certificateId: string
  /** Ex: https://evoluigente.vercel.app */
  appUrl: string
}

/**
 * Desenha uma imagem dentro de uma área reservada preservando a proporção original
 * (equivalente a object-fit: contain), centralizada na área. Evita a logo esticada/distorcida
 * que acontece quando addImage() é chamado com um w/h fixo que ignora as dimensões reais.
 */
function drawImageContained(
  doc: jsPDF,
  imageBase64: string,
  areaX: number,
  areaY: number,
  areaW: number,
  areaH: number,
  align: 'left' | 'center' = 'center'
) {
  const props = doc.getImageProperties(imageBase64)
  const scale = Math.min(areaW / props.width, areaH / props.height)
  const drawW = props.width * scale
  const drawH = props.height * scale
  const offsetX = align === 'center' ? areaX + (areaW - drawW) / 2 : areaX
  const offsetY = areaY + (areaH - drawH) / 2
  doc.addImage(imageBase64, 'auto', offsetX, offsetY, drawW, drawH)
}

export async function buildCertificatePdf(params: CertificateParams): Promise<jsPDF> {
  const {
    collaboratorName,
    trailTitle,
    platformName,
    primaryColor,
    secondaryColor,
    logoBase64,
    workloadMinutes,
    showWorkload,
    issuedAt,
    certificateId,
    appUrl,
  } = params

  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' })
  const W = 297
  const H = 210

  const date = issuedAt.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })
  const workload = formatWorkload(workloadMinutes)
  const validationUrl = `${appUrl}/certificados/validar/${certificateId}`
  const shortCode = certificateId.replace(/-/g, '').substring(0, 10).toUpperCase()

  const BAND_TOP = 72 // largura da faixa lateral no topo
  const BAND_BOTTOM = 54 // largura da faixa lateral embaixo (corte diagonal)
  const CONTENT_X = 88 // início seguro do conteúdo (livre da faixa em qualquer altura)

  // Fundo branco (área de conteúdo)
  doc.setFillColor('#FFFFFF')
  doc.rect(0, 0, W, H, 'F')

  // Faixa lateral colorida com corte diagonal (identidade visual da empresa)
  doc.setFillColor(primaryColor)
  doc.lines([[BAND_TOP, 0], [BAND_BOTTOM - BAND_TOP, H], [-BAND_BOTTOM, 0]], 0, 0, [1, 1], 'F', true)

  // Costura diagonal em cor secundária, marcando a borda do corte
  doc.setDrawColor(secondaryColor)
  doc.setLineWidth(1.4)
  doc.line(BAND_TOP, 0, BAND_BOTTOM, H)

  // Motivo circular decorativo dentro da faixa (translúcido, puramente geométrico)
  doc.setDrawColor('#FFFFFF')
  doc.setLineWidth(0.6)
  doc.circle(20, H - 34, 26)
  doc.circle(20, H - 34, 19)

  // Logo — canto superior direito da área de conteúdo, proporção sempre preservada
  const logoArea = { x: W - 62, y: 16, w: 46, h: 24 }
  if (logoBase64) {
    try {
      drawImageContained(doc, logoBase64, logoArea.x, logoArea.y, logoArea.w, logoArea.h)
    } catch {
      /* logo inválida — ignora silenciosamente */
    }
  } else {
    doc.setTextColor(primaryColor)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(13)
    doc.text(platformName, W - 16, 28, { align: 'right' })
  }

  // "CERTIFICADO" — título principal, alinhado à esquerda do conteúdo
  doc.setTextColor(primaryColor)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(34)
  doc.text('Certificado', CONTENT_X, 46)
  doc.setDrawColor(secondaryColor)
  doc.setLineWidth(1.4)
  doc.line(CONTENT_X, 51, CONTENT_X + 40, 51)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10.5)
  doc.setTextColor('#6B7280')
  doc.text('DE CONCLUSÃO DE TREINAMENTO', CONTENT_X, 58)

  // Corpo do certificado — texto corrido, alinhado à esquerda
  const bodyWidth = W - CONTENT_X - 20
  doc.setTextColor('#374151')
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(13)
  doc.text('Certificamos que', CONTENT_X, 82)

  doc.setTextColor(primaryColor)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(24)
  const nameLines = doc.splitTextToSize(collaboratorName, bodyWidth)
  doc.text(nameLines, CONTENT_X, 95)
  const afterName = 95 + (nameLines.length - 1) * 10

  doc.setTextColor('#374151')
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(13)
  doc.text('concluiu com êxito a trilha de treinamento', CONTENT_X, afterName + 12)

  doc.setTextColor(primaryColor)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(17)
  const titleLines = doc.splitTextToSize(`"${trailTitle}"`, bodyWidth)
  doc.text(titleLines, CONTENT_X, afterName + 25)
  const afterTitle = afterName + 25 + (titleLines.length - 1) * 9

  // Carga horária (opcional, por empresa) e data
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(11)
  doc.setTextColor('#6B7280')
  if (showWorkload) {
    doc.text(`Carga horária: ${workload}  •  Concluído em ${date}`, CONTENT_X, afterTitle + 14)
  } else {
    doc.text(`Concluído em ${date}`, CONTENT_X, afterTitle + 14)
  }

  // Linha separadora do rodapé
  doc.setDrawColor('#E5E7EB')
  doc.setLineWidth(0.4)
  doc.line(CONTENT_X, 178, W - 16, 178)

  // Rodapé esquerdo: empresa emissora
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(11)
  doc.setTextColor(primaryColor)
  doc.text(`Emitido por ${platformName}`, CONTENT_X, 187)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  doc.setTextColor('#9CA3AF')
  doc.text(`Código de verificação: ${shortCode}`, CONTENT_X, 193)

  // Rodapé direito: QR Code de validação pública
  try {
    const qrDataUrl = await QRCode.toDataURL(validationUrl, { margin: 0, width: 200 })
    const qrSize = 20
    doc.addImage(qrDataUrl, 'PNG', W - 16 - qrSize, 170, qrSize, qrSize)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(7)
    doc.setTextColor('#9CA3AF')
    doc.text('Escaneie para validar', W - 16 - qrSize / 2, 193, { align: 'center' })
  } catch {
    /* geração de QR falhou — certificado ainda é válido sem ele */
  }

  return doc
}
