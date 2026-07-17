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
  areaH: number
) {
  const props = doc.getImageProperties(imageBase64)
  const scale = Math.min(areaW / props.width, areaH / props.height)
  const drawW = props.width * scale
  const drawH = props.height * scale
  const offsetX = areaX + (areaW - drawW) / 2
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

  // Fundo branco
  doc.setFillColor('#FFFFFF')
  doc.rect(0, 0, W, H, 'F')

  // Borda externa (cor primária) + borda interna fina (cor secundária)
  doc.setDrawColor(primaryColor)
  doc.setLineWidth(1.2)
  doc.rect(10, 10, W - 20, H - 20)
  doc.setDrawColor(secondaryColor)
  doc.setLineWidth(0.4)
  doc.rect(13, 13, W - 26, H - 26)

  // Faixa de cabeçalho (cor primária) com acabamento em cor secundária
  doc.setFillColor(primaryColor)
  doc.rect(10, 10, W - 20, 38, 'F')
  doc.setFillColor(secondaryColor)
  doc.rect(10, 48, W - 20, 1.8, 'F')

  // Logo — área reservada no canto direito do cabeçalho, proporção sempre preservada
  const logoArea = { x: W - 68, y: 15, w: 48, h: 28 }
  if (logoBase64) {
    try {
      drawImageContained(doc, logoBase64, logoArea.x, logoArea.y, logoArea.w, logoArea.h)
    } catch {
      /* logo inválida — ignora silenciosamente */
    }
  }

  // Texto do cabeçalho (título do certificado)
  doc.setTextColor('#FFFFFF')
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(24)
  doc.text('CERTIFICADO', 22, 28)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10.5)
  doc.text('DE CONCLUSÃO DE TREINAMENTO', 22, 36)

  // Sem logo configurada: mostra o nome da plataforma no lugar
  if (!logoBase64) {
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(13)
    doc.text(platformName, W - 22, 30, { align: 'right' })
  }

  // "Certificamos que"
  doc.setTextColor('#6B7280')
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(12.5)
  doc.text('Certificamos que', W / 2, 68, { align: 'center' })

  // Nome do colaborador — elemento de maior destaque tipográfico
  doc.setTextColor(primaryColor)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(30)
  doc.text(collaboratorName, W / 2, 85, { align: 'center' })

  const nameW = doc.getTextWidth(collaboratorName)
  doc.setDrawColor(secondaryColor)
  doc.setLineWidth(0.8)
  doc.line(W / 2 - Math.min(nameW / 2, 90), 89, W / 2 + Math.min(nameW / 2, 90), 89)

  // "concluiu com êxito..."
  doc.setTextColor('#4B5563')
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(12)
  doc.text('concluiu com êxito a trilha de treinamento', W / 2, 100, { align: 'center' })

  // Título da trilha
  doc.setTextColor(primaryColor)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(16)
  const titleLines = doc.splitTextToSize(`"${trailTitle}"`, W - 90)
  doc.text(titleLines, W / 2, 113, { align: 'center' })
  const afterTitle = 113 + (titleLines.length - 1) * 8.5

  // Nome da empresa emissora
  doc.setTextColor('#6B7280')
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(11)
  doc.text(`Emitido por ${platformName}`, W / 2, afterTitle + 10, { align: 'center' })

  // Carga horária (opcional, por empresa) e data
  const infoY = afterTitle + 22
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10.5)
  doc.setTextColor('#9CA3AF')
  if (showWorkload) {
    doc.text(`Carga horária: ${workload}`, W / 2 - 4, infoY, { align: 'right' })
    doc.text('|', W / 2, infoY, { align: 'center' })
    doc.text(`Concluído em ${date}`, W / 2 + 4, infoY, { align: 'left' })
  } else {
    doc.text(`Concluído em ${date}`, W / 2, infoY, { align: 'center' })
  }

  // Linha separadora do rodapé
  doc.setDrawColor('#E5E7EB')
  doc.setLineWidth(0.4)
  doc.line(22, 178, W - 22, 178)

  // Rodapé esquerdo: plataforma
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(10)
  doc.setTextColor(primaryColor)
  doc.text(platformName, 22, 187)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  doc.setTextColor('#9CA3AF')
  doc.text(`Código de verificação: ${shortCode}`, 22, 193)

  // Rodapé direito: QR Code de validação pública
  try {
    const qrDataUrl = await QRCode.toDataURL(validationUrl, { margin: 0, width: 200 })
    const qrSize = 20
    doc.addImage(qrDataUrl, 'PNG', W - 22 - qrSize, 172, qrSize, qrSize)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(7)
    doc.setTextColor('#9CA3AF')
    doc.text('Escaneie para validar', W - 22 - qrSize / 2, 195, { align: 'center' })
  } catch {
    /* geração de QR falhou — certificado ainda é válido sem ele */
  }

  return doc
}
