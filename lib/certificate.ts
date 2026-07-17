import { jsPDF } from 'jspdf'
import QRCode from 'qrcode'

export type CertificateTemplate = 'diagonal' | 'classico' | 'minimalista'

export const CERTIFICATE_TEMPLATES: { id: CertificateTemplate; label: string; description: string }[] = [
  { id: 'diagonal', label: 'Diagonal', description: 'Faixa lateral colorida com corte diagonal, texto alinhado à esquerda.' },
  { id: 'classico', label: 'Clássico', description: 'Caixa com borda e cabeçalho colorido, texto centralizado — mais formal.' },
  { id: 'minimalista', label: 'Minimalista', description: 'Bem enxuto, quase sem elementos decorativos, foco na tipografia.' },
]

export function formatWorkload(minutes: number): string {
  if (minutes < 60) return `${minutes} min`
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return m === 0 ? `${h}h` : `${h}h ${m}min`
}

export type CertificateParams = {
  template: CertificateTemplate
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

type ResolvedParams = Omit<CertificateParams, 'workloadMinutes' | 'issuedAt' | 'certificateId' | 'appUrl'> & {
  workload: string
  date: string
  validationUrl: string
  shortCode: string
}

/**
 * Desenha uma imagem dentro de uma área reservada preservando a proporção original
 * (equivalente a object-fit: contain), centralizada ou alinhada à esquerda na área.
 * Evita a logo esticada/distorcida que acontece quando addImage() é chamado com um
 * w/h fixo que ignora as dimensões reais.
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

async function drawQrCode(doc: jsPDF, validationUrl: string, x: number, y: number, size: number, label: string) {
  try {
    const qrDataUrl = await QRCode.toDataURL(validationUrl, { margin: 0, width: 200 })
    doc.addImage(qrDataUrl, 'PNG', x, y, size, size)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(7)
    doc.setTextColor('#9CA3AF')
    doc.text(label, x + size / 2, y + size + 4, { align: 'center' })
  } catch {
    /* geração de QR falhou — certificado ainda é válido sem ele */
  }
}

// ============================================================
// TEMPLATE: Diagonal — faixa lateral colorida, texto à esquerda
// ============================================================
async function drawDiagonal(doc: jsPDF, p: ResolvedParams) {
  const W = 297
  const H = 210
  const BAND_TOP = 72
  const BAND_BOTTOM = 54
  const CONTENT_X = 88

  doc.setFillColor('#FFFFFF')
  doc.rect(0, 0, W, H, 'F')

  doc.setFillColor(p.primaryColor)
  doc.lines([[BAND_TOP, 0], [BAND_BOTTOM - BAND_TOP, H], [-BAND_BOTTOM, 0]], 0, 0, [1, 1], 'F', true)

  doc.setDrawColor(p.secondaryColor)
  doc.setLineWidth(1.4)
  doc.line(BAND_TOP, 0, BAND_BOTTOM, H)

  doc.setDrawColor('#FFFFFF')
  doc.setLineWidth(0.6)
  doc.circle(20, H - 34, 26)
  doc.circle(20, H - 34, 19)

  const logoArea = { x: W - 62, y: 16, w: 46, h: 24 }
  if (p.logoBase64) {
    try {
      drawImageContained(doc, p.logoBase64, logoArea.x, logoArea.y, logoArea.w, logoArea.h)
    } catch { /* logo inválida — ignora */ }
  } else {
    doc.setTextColor(p.primaryColor)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(13)
    doc.text(p.platformName, W - 16, 28, { align: 'right' })
  }

  doc.setTextColor(p.primaryColor)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(34)
  doc.text('Certificado', CONTENT_X, 46)
  doc.setDrawColor(p.secondaryColor)
  doc.setLineWidth(1.4)
  doc.line(CONTENT_X, 51, CONTENT_X + 40, 51)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10.5)
  doc.setTextColor('#6B7280')
  doc.text('DE CONCLUSÃO DE TREINAMENTO', CONTENT_X, 58)

  const bodyWidth = W - CONTENT_X - 20
  doc.setTextColor('#374151')
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(13)
  doc.text('Certificamos que', CONTENT_X, 82)

  doc.setTextColor(p.primaryColor)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(24)
  const nameLines = doc.splitTextToSize(p.collaboratorName, bodyWidth)
  doc.text(nameLines, CONTENT_X, 95)
  const afterName = 95 + (nameLines.length - 1) * 10

  doc.setTextColor('#374151')
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(13)
  doc.text('concluiu com êxito a trilha de treinamento', CONTENT_X, afterName + 12)

  doc.setTextColor(p.primaryColor)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(17)
  const titleLines = doc.splitTextToSize(`"${p.trailTitle}"`, bodyWidth)
  doc.text(titleLines, CONTENT_X, afterName + 25)
  const afterTitle = afterName + 25 + (titleLines.length - 1) * 9

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(11)
  doc.setTextColor('#6B7280')
  doc.text(
    p.showWorkload ? `Carga horária: ${p.workload}  •  Concluído em ${p.date}` : `Concluído em ${p.date}`,
    CONTENT_X,
    afterTitle + 14
  )

  doc.setDrawColor('#E5E7EB')
  doc.setLineWidth(0.4)
  doc.line(CONTENT_X, 178, W - 16, 178)

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(11)
  doc.setTextColor(p.primaryColor)
  doc.text(`Emitido por ${p.platformName}`, CONTENT_X, 187)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  doc.setTextColor('#9CA3AF')
  doc.text(`Código de verificação: ${p.shortCode}`, CONTENT_X, 193)

  const qrSize = 20
  await drawQrCode(doc, p.validationUrl, W - 16 - qrSize, 170, qrSize, 'Escaneie para validar')
}

// ============================================================
// TEMPLATE: Clássico — caixa com borda, cabeçalho colorido, centralizado
// ============================================================
async function drawClassico(doc: jsPDF, p: ResolvedParams) {
  const W = 297
  const H = 210

  doc.setFillColor('#FFFFFF')
  doc.rect(0, 0, W, H, 'F')

  doc.setDrawColor(p.primaryColor)
  doc.setLineWidth(1.2)
  doc.rect(10, 10, W - 20, H - 20)
  doc.setDrawColor(p.secondaryColor)
  doc.setLineWidth(0.4)
  doc.rect(13, 13, W - 26, H - 26)

  doc.setFillColor(p.primaryColor)
  doc.rect(10, 10, W - 20, 38, 'F')
  doc.setFillColor(p.secondaryColor)
  doc.rect(10, 48, W - 20, 1.8, 'F')

  const logoArea = { x: W - 68, y: 15, w: 48, h: 28 }
  if (p.logoBase64) {
    try {
      drawImageContained(doc, p.logoBase64, logoArea.x, logoArea.y, logoArea.w, logoArea.h)
    } catch { /* logo inválida — ignora */ }
  }

  doc.setTextColor('#FFFFFF')
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(24)
  doc.text('CERTIFICADO', 22, 28)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10.5)
  doc.text('DE CONCLUSÃO DE TREINAMENTO', 22, 36)

  if (!p.logoBase64) {
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(13)
    doc.text(p.platformName, W - 22, 30, { align: 'right' })
  }

  doc.setTextColor('#6B7280')
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(12.5)
  doc.text('Certificamos que', W / 2, 68, { align: 'center' })

  doc.setTextColor(p.primaryColor)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(28)
  doc.text(p.collaboratorName, W / 2, 85, { align: 'center' })

  const nameW = doc.getTextWidth(p.collaboratorName)
  doc.setDrawColor(p.secondaryColor)
  doc.setLineWidth(0.8)
  doc.line(W / 2 - Math.min(nameW / 2, 90), 89, W / 2 + Math.min(nameW / 2, 90), 89)

  doc.setTextColor('#4B5563')
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(12)
  doc.text('concluiu com êxito a trilha de treinamento', W / 2, 100, { align: 'center' })

  doc.setTextColor(p.primaryColor)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(16)
  const titleLines = doc.splitTextToSize(`"${p.trailTitle}"`, W - 90)
  doc.text(titleLines, W / 2, 113, { align: 'center' })
  const afterTitle = 113 + (titleLines.length - 1) * 8.5

  doc.setTextColor('#6B7280')
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(11)
  doc.text(`Emitido por ${p.platformName}`, W / 2, afterTitle + 10, { align: 'center' })

  const infoY = afterTitle + 22
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10.5)
  doc.setTextColor('#9CA3AF')
  if (p.showWorkload) {
    doc.text(`Carga horária: ${p.workload}`, W / 2 - 4, infoY, { align: 'right' })
    doc.text('|', W / 2, infoY, { align: 'center' })
    doc.text(`Concluído em ${p.date}`, W / 2 + 4, infoY, { align: 'left' })
  } else {
    doc.text(`Concluído em ${p.date}`, W / 2, infoY, { align: 'center' })
  }

  doc.setDrawColor('#E5E7EB')
  doc.setLineWidth(0.4)
  doc.line(22, 178, W - 22, 178)

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(10)
  doc.setTextColor(p.primaryColor)
  doc.text(p.platformName, 22, 187)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  doc.setTextColor('#9CA3AF')
  doc.text(`Código de verificação: ${p.shortCode}`, 22, 193)

  const qrSize = 20
  await drawQrCode(doc, p.validationUrl, W - 22 - qrSize, 172, qrSize, 'Escaneie para validar')
}

// ============================================================
// TEMPLATE: Minimalista — enxuto, foco na tipografia
// ============================================================
async function drawMinimalista(doc: jsPDF, p: ResolvedParams) {
  const W = 297
  const H = 210

  doc.setFillColor('#FFFFFF')
  doc.rect(0, 0, W, H, 'F')

  doc.setDrawColor(p.primaryColor)
  doc.setLineWidth(0.6)
  doc.line(30, 22, W - 30, 22)

  const logoArea = { x: 0, y: 30, w: 60, h: 16 }
  if (p.logoBase64) {
    try {
      drawImageContained(doc, p.logoBase64, W / 2 - 30, logoArea.y, 60, logoArea.h, 'center')
    } catch { /* logo inválida — ignora */ }
  } else {
    doc.setTextColor('#9CA3AF')
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(11)
    doc.text(p.platformName.toUpperCase(), W / 2, 40, { align: 'center' })
  }

  doc.setTextColor('#9CA3AF')
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(11)
  doc.text('CERTIFICADO DE CONCLUSÃO', W / 2, 62, { align: 'center' })

  doc.setTextColor('#374151')
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(12)
  doc.text('Certificamos que', W / 2, 84, { align: 'center' })

  doc.setTextColor(p.primaryColor)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(26)
  doc.text(p.collaboratorName, W / 2, 99, { align: 'center' })

  doc.setTextColor('#374151')
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(12)
  doc.text('concluiu com êxito a trilha de treinamento', W / 2, 114, { align: 'center' })

  doc.setTextColor('#1F2937')
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(15)
  const titleLines = doc.splitTextToSize(p.trailTitle, W - 100)
  doc.text(titleLines, W / 2, 128, { align: 'center' })
  const afterTitle = 128 + (titleLines.length - 1) * 8

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)
  doc.setTextColor('#9CA3AF')
  doc.text(
    p.showWorkload ? `${p.workload} · Concluído em ${p.date}` : `Concluído em ${p.date}`,
    W / 2,
    afterTitle + 14,
    { align: 'center' }
  )

  doc.setDrawColor(p.secondaryColor)
  doc.setLineWidth(0.6)
  doc.line(30, H - 22, W - 30, H - 22)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  doc.setTextColor('#9CA3AF')
  doc.text(`${p.platformName}  ·  Código: ${p.shortCode}`, W / 2, H - 15, { align: 'center' })

  const qrSize = 16
  await drawQrCode(doc, p.validationUrl, W / 2 - qrSize / 2, H - 42, qrSize, '')
}

export async function buildCertificatePdf(params: CertificateParams): Promise<jsPDF> {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' })

  const resolved: ResolvedParams = {
    template: params.template,
    collaboratorName: params.collaboratorName,
    trailTitle: params.trailTitle,
    platformName: params.platformName,
    primaryColor: params.primaryColor,
    secondaryColor: params.secondaryColor,
    logoBase64: params.logoBase64,
    showWorkload: params.showWorkload,
    workload: formatWorkload(params.workloadMinutes),
    date: params.issuedAt.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' }),
    validationUrl: `${params.appUrl}/certificados/validar/${params.certificateId}`,
    shortCode: params.certificateId.replace(/-/g, '').substring(0, 10).toUpperCase(),
  }

  if (params.template === 'classico') {
    await drawClassico(doc, resolved)
  } else if (params.template === 'minimalista') {
    await drawMinimalista(doc, resolved)
  } else {
    await drawDiagonal(doc, resolved)
  }

  return doc
}
