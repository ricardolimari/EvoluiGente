import { jsPDF } from 'jspdf'
import QRCode from 'qrcode'

export type CertificateTemplate = 'diagonal' | 'classico' | 'minimalista' | 'elegante' | 'premium'

export const CERTIFICATE_TEMPLATES: { id: CertificateTemplate; label: string; description: string }[] = [
  { id: 'diagonal', label: 'Diagonal', description: 'Faixa lateral colorida com corte diagonal, texto alinhado à esquerda.' },
  { id: 'classico', label: 'Clássico', description: 'Caixa com borda e cabeçalho colorido, texto centralizado — mais formal.' },
  { id: 'minimalista', label: 'Minimalista', description: 'Bem enxuto, quase sem elementos decorativos, foco na tipografia.' },
  { id: 'elegante', label: 'Elegante', description: 'Moldura dupla com cantos diagonais e texto centralizado — estilo tradicional.' },
  { id: 'premium', label: 'Premium', description: 'Faixas decorativas nos cantos e selo — visual mais sofisticado.' },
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
    if (label) {
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(7)
      doc.setTextColor('#9CA3AF')
      doc.text(label, x + size / 2, y + size + 4, { align: 'center' })
    }
  } catch {
    /* geração de QR falhou — certificado ainda é válido sem ele */
  }
}

/** Rodapé padrão (empresa + código à esquerda, QR à direita) reaproveitado pelos templates. */
async function drawStandardFooter(doc: jsPDF, p: ResolvedParams, leftX: number, rightX: number, lineY: number) {
  doc.setDrawColor('#E5E7EB')
  doc.setLineWidth(0.4)
  doc.line(leftX, lineY, rightX, lineY)

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(10)
  doc.setTextColor(p.primaryColor)
  doc.text(`Emitido por ${p.platformName}`, leftX, lineY + 9)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  doc.setTextColor('#9CA3AF')
  doc.text(`Código de verificação: ${p.shortCode}`, leftX, lineY + 15)

  const qrSize = 20
  await drawQrCode(doc, p.validationUrl, rightX - qrSize, lineY - 8, qrSize, 'Escaneie para validar')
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

  // Nome da empresa em destaque no topo
  doc.setTextColor('#374151')
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(14)
  doc.text(p.platformName, CONTENT_X, 22)

  const logoArea = { x: W - 62, y: 30, w: 46, h: 22 }
  if (p.logoBase64) {
    try {
      drawImageContained(doc, p.logoBase64, logoArea.x, logoArea.y, logoArea.w, logoArea.h)
    } catch { /* logo inválida — ignora */ }
  }

  doc.setTextColor(p.primaryColor)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(32)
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

  await drawStandardFooter(doc, p, CONTENT_X, W - 16, 178)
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
  doc.rect(10, 10, W - 20, 42, 'F')
  doc.setFillColor(p.secondaryColor)
  doc.rect(10, 52, W - 20, 1.8, 'F')

  // Nome da empresa em destaque no topo do cabeçalho
  doc.setTextColor('#FFFFFF')
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(14)
  doc.text(p.platformName, W / 2, 20, { align: 'center' })

  const logoArea = { x: W - 68, y: 24, w: 48, h: 24 }
  if (p.logoBase64) {
    try {
      drawImageContained(doc, p.logoBase64, logoArea.x, logoArea.y, logoArea.w, logoArea.h)
    } catch { /* logo inválida — ignora */ }
  }

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(22)
  doc.text('CERTIFICADO', 22, 36)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)
  doc.text('DE CONCLUSÃO DE TREINAMENTO', 22, 44)

  doc.setTextColor('#6B7280')
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(12.5)
  doc.text('Certificamos que', W / 2, 70, { align: 'center' })

  doc.setTextColor(p.primaryColor)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(28)
  doc.text(p.collaboratorName, W / 2, 87, { align: 'center' })

  const nameW = doc.getTextWidth(p.collaboratorName)
  doc.setDrawColor(p.secondaryColor)
  doc.setLineWidth(0.8)
  doc.line(W / 2 - Math.min(nameW / 2, 90), 91, W / 2 + Math.min(nameW / 2, 90), 91)

  doc.setTextColor('#4B5563')
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(12)
  doc.text('concluiu com êxito a trilha de treinamento', W / 2, 102, { align: 'center' })

  doc.setTextColor(p.primaryColor)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(16)
  const titleLines = doc.splitTextToSize(`"${p.trailTitle}"`, W - 90)
  doc.text(titleLines, W / 2, 115, { align: 'center' })
  const afterTitle = 115 + (titleLines.length - 1) * 8.5

  const infoY = afterTitle + 12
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

  await drawStandardFooter(doc, p, 22, W - 22, 178)
}

// ============================================================
// TEMPLATE: Minimalista — enxuto, foco na tipografia
// ============================================================
async function drawMinimalista(doc: jsPDF, p: ResolvedParams) {
  const W = 297
  const H = 210

  doc.setFillColor('#FFFFFF')
  doc.rect(0, 0, W, H, 'F')

  // Nome da empresa em destaque no topo
  doc.setTextColor(p.primaryColor)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(15)
  doc.text(p.platformName, W / 2, 26, { align: 'center' })

  doc.setDrawColor(p.primaryColor)
  doc.setLineWidth(0.6)
  doc.line(30, 34, W - 30, 34)

  if (p.logoBase64) {
    try {
      drawImageContained(doc, p.logoBase64, W / 2 - 30, 40, 60, 16, 'center')
    } catch { /* logo inválida — ignora */ }
  }

  doc.setTextColor('#9CA3AF')
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(11)
  doc.text('CERTIFICADO DE CONCLUSÃO', W / 2, 68, { align: 'center' })

  doc.setTextColor('#374151')
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(12)
  doc.text('Certificamos que', W / 2, 88, { align: 'center' })

  doc.setTextColor(p.primaryColor)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(26)
  doc.text(p.collaboratorName, W / 2, 103, { align: 'center' })

  doc.setTextColor('#374151')
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(12)
  doc.text('concluiu com êxito a trilha de treinamento', W / 2, 118, { align: 'center' })

  doc.setTextColor('#1F2937')
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(15)
  const titleLines = doc.splitTextToSize(p.trailTitle, W - 100)
  doc.text(titleLines, W / 2, 132, { align: 'center' })
  const afterTitle = 132 + (titleLines.length - 1) * 8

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

// ============================================================
// TEMPLATE: Elegante — moldura dupla, cantos diagonais, centralizado
// ============================================================
async function drawElegante(doc: jsPDF, p: ResolvedParams) {
  const W = 297
  const H = 210

  doc.setFillColor('#FFFFFF')
  doc.rect(0, 0, W, H, 'F')

  // Moldura dupla
  doc.setDrawColor(p.primaryColor)
  doc.setLineWidth(1)
  doc.rect(10, 10, W - 20, H - 20)
  doc.setDrawColor(p.secondaryColor)
  doc.setLineWidth(0.4)
  doc.rect(14, 14, W - 28, H - 28)

  // Cantos diagonais decorativos (topo-esquerda / baixo-direita)
  doc.setFillColor(p.primaryColor)
  doc.triangle(10, 10, 68, 10, 10, 68, 'F')
  doc.triangle(W - 10, H - 10, W - 68, H - 10, W - 10, H - 68, 'F')
  doc.setDrawColor(p.secondaryColor)
  doc.setLineWidth(1)
  doc.line(10, 46, 46, 10)
  doc.line(W - 10, H - 46, W - 46, H - 10)

  // Nome da empresa em destaque no topo
  doc.setTextColor(p.primaryColor)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(15)
  doc.text(p.platformName.toUpperCase(), W / 2, 30, { align: 'center' })

  const logoArea = { x: W / 2 - 25, y: 34, w: 50, h: 14 }
  if (p.logoBase64) {
    try {
      drawImageContained(doc, p.logoBase64, logoArea.x, logoArea.y, logoArea.w, logoArea.h)
    } catch { /* logo inválida — ignora */ }
  }

  doc.setTextColor(p.primaryColor)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(36)
  doc.text('CERTIFICADO', W / 2, 68, { align: 'center' })

  doc.setTextColor('#6B7280')
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(11)
  doc.text('ESTE CERTIFICADO COMPROVA QUE', W / 2, 78, { align: 'center' })

  doc.setTextColor(p.primaryColor)
  doc.setFont('times', 'bolditalic')
  doc.setFontSize(30)
  doc.text(p.collaboratorName, W / 2, 96, { align: 'center' })

  const nameW = doc.getTextWidth(p.collaboratorName)
  doc.setDrawColor(p.secondaryColor)
  doc.setLineWidth(0.6)
  doc.line(W / 2 - Math.min(nameW / 2, 80), 100, W / 2 + Math.min(nameW / 2, 80), 100)

  doc.setTextColor('#4B5563')
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(11)
  const workloadText = p.showWorkload ? `, com carga horária de ${p.workload},` : ''
  const bodyText = `concluiu com êxito a trilha "${p.trailTitle}" ministrada por ${p.platformName}${workloadText} concluída em ${p.date}.`
  const bodyLines = doc.splitTextToSize(bodyText.toUpperCase(), W - 110)
  doc.text(bodyLines, W / 2, 115, { align: 'center' })

  await drawStandardFooter(doc, p, 40, W - 60, 178)
}

// ============================================================
// TEMPLATE: Premium — faixas decorativas nos cantos e selo
// ============================================================
async function drawPremium(doc: jsPDF, p: ResolvedParams) {
  const W = 297
  const H = 210

  doc.setFillColor('#FFFFFF')
  doc.rect(0, 0, W, H, 'F')

  // Faixas decorativas no canto superior-esquerdo
  doc.setFillColor(p.primaryColor)
  doc.triangle(0, 0, 95, 0, 0, 62, 'F')
  doc.setFillColor(p.secondaryColor)
  doc.triangle(0, 0, 72, 0, 0, 46, 'F')

  // Faixas decorativas no canto inferior-direito
  doc.setFillColor(p.primaryColor)
  doc.triangle(W, H, W - 95, H, W, H - 62, 'F')
  doc.setFillColor(p.secondaryColor)
  doc.triangle(W, H, W - 72, H, W, H - 46, 'F')

  // Selo circular (canto superior-direito)
  doc.setFillColor(p.secondaryColor)
  doc.circle(W - 32, 30, 15, 'F')
  doc.setDrawColor('#FFFFFF')
  doc.setLineWidth(0.6)
  doc.circle(W - 32, 30, 12)
  doc.setTextColor('#FFFFFF')
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(8)
  doc.text('OFICIAL', W - 32, 32, { align: 'center' })

  // Nome da empresa em destaque no topo
  doc.setTextColor('#374151')
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(15)
  doc.text(p.platformName, W / 2, 20, { align: 'center' })

  const logoArea = { x: 22, y: 68, w: 44, h: 16 }
  if (p.logoBase64) {
    try {
      drawImageContained(doc, p.logoBase64, logoArea.x, logoArea.y, logoArea.w, logoArea.h, 'left')
    } catch { /* logo inválida — ignora */ }
  }

  doc.setTextColor('#1F2937')
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(30)
  doc.text('Certificado', 22, 58)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(13)
  doc.setTextColor('#6B7280')
  doc.text('de conclusão', 22, 66)

  // Badge "confere o presente certificado a"
  const badgeText = 'CONFERE O PRESENTE CERTIFICADO A'
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(9)
  const badgeW = doc.getTextWidth(badgeText) + 16
  doc.setFillColor(p.primaryColor)
  doc.roundedRect(W / 2 - badgeW / 2, 84, badgeW, 9, 2, 2, 'F')
  doc.setTextColor('#FFFFFF')
  doc.text(badgeText, W / 2, 90, { align: 'center' })

  doc.setTextColor(p.primaryColor)
  doc.setFont('times', 'bolditalic')
  doc.setFontSize(28)
  doc.text(p.collaboratorName, W / 2, 110, { align: 'center' })

  doc.setTextColor('#4B5563')
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(11)
  const workloadText = p.showWorkload ? `, com carga horária total de ${p.workload},` : ''
  const bodyText = `pela conclusão da trilha "${p.trailTitle}"${workloadText} concluída em ${p.date}.`
  const bodyLines = doc.splitTextToSize(bodyText, W - 90)
  doc.text(bodyLines, W / 2, 124, { align: 'center' })

  await drawStandardFooter(doc, p, 22, W - 60, 178)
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

  switch (params.template) {
    case 'classico':
      await drawClassico(doc, resolved)
      break
    case 'minimalista':
      await drawMinimalista(doc, resolved)
      break
    case 'elegante':
      await drawElegante(doc, resolved)
      break
    case 'premium':
      await drawPremium(doc, resolved)
      break
    default:
      await drawDiagonal(doc, resolved)
  }

  return doc
}
