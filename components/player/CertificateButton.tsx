'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { jsPDF } from 'jspdf'
import { createClient } from '@/lib/supabase/client'

function formatWorkload(minutes: number): string {
  if (minutes < 60) return `${minutes} min`
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return m === 0 ? `${h}h` : `${h}h ${m}min`
}

async function fetchLogoBase64(url: string): Promise<string | null> {
  try {
    const res = await fetch(url)
    const blob = await res.blob()
    return new Promise((resolve) => {
      const reader = new FileReader()
      reader.onloadend = () => resolve(reader.result as string)
      reader.onerror = () => resolve(null)
      reader.readAsDataURL(blob)
    })
  } catch {
    return null
  }
}

export function CertificateButton({
  userId,
  enrollmentId,
  trailId,
  collaboratorName,
  trailTitle,
  platformName,
  primaryColor,
  secondaryColor,
  logoUrl,
  workloadMinutes,
  alreadyIssued,
}: {
  userId: string
  enrollmentId: string
  trailId: string
  collaboratorName: string
  trailTitle: string
  platformName: string
  primaryColor: string
  secondaryColor: string
  logoUrl: string | null
  workloadMinutes: number
  alreadyIssued: boolean
}) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function buildPdf() {
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' })
    const W = 297
    const H = 210

    const verCode = enrollmentId.replace(/-/g, '').substring(0, 10).toUpperCase()
    const date = new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })
    const workload = formatWorkload(workloadMinutes)

    // Fundo branco
    doc.setFillColor('#FFFFFF')
    doc.rect(0, 0, W, H, 'F')

    // Borda externa (cor primária)
    doc.setDrawColor(primaryColor)
    doc.setLineWidth(3)
    doc.rect(5, 5, W - 10, H - 10)

    // Borda interna (cor secundária)
    doc.setDrawColor(secondaryColor)
    doc.setLineWidth(0.8)
    doc.rect(8, 8, W - 16, H - 16)

    // Faixa de cabeçalho
    doc.setFillColor(primaryColor)
    doc.rect(5, 5, W - 10, 40, 'F')

    // Linha de acento (cor secundária) abaixo do cabeçalho
    doc.setFillColor(secondaryColor)
    doc.rect(5, 45, W - 10, 2.5, 'F')

    // Logo no cabeçalho (canto direito)
    const logoBase64 = logoUrl ? await fetchLogoBase64(logoUrl) : null
    if (logoBase64) {
      try {
        doc.addImage(logoBase64, 'auto', W - 62, 8, 50, 30)
      } catch { /* logo inválido — ignora */ }
    }

    // Texto do cabeçalho
    doc.setTextColor('#FFFFFF')
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(26)
    doc.text('CERTIFICADO', 18, 26)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(11)
    doc.text('DE CONCLUSÃO', 18, 36)

    if (!logoBase64) {
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(12)
      doc.text(platformName, W - 18, 28, { align: 'right' })
    }

    // "Certificamos que"
    doc.setTextColor('#777777')
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(13)
    doc.text('Certificamos que', W / 2, 65, { align: 'center' })

    // Nome do colaborador
    doc.setTextColor(primaryColor)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(28)
    doc.text(collaboratorName, W / 2, 82, { align: 'center' })

    // Linha decorativa sob o nome (cor secundária)
    const nameW = doc.getTextWidth(collaboratorName)
    doc.setDrawColor(secondaryColor)
    doc.setLineWidth(1)
    doc.line(W / 2 - nameW / 2, 86, W / 2 + nameW / 2, 86)

    // "concluiu com êxito..."
    doc.setTextColor('#555555')
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(12)
    doc.text('concluiu com êxito a trilha de treinamento', W / 2, 98, { align: 'center' })

    // Título da trilha
    doc.setTextColor(primaryColor)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(16)
    const titleLines = doc.splitTextToSize(`"${trailTitle}"`, W - 80)
    doc.text(titleLines, W / 2, 111, { align: 'center' })

    const afterTitle = 111 + (titleLines.length - 1) * 9

    // Carga horária e data (mesma linha, separados por |)
    const infoY = afterTitle + 15
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(11)
    doc.setTextColor('#888888')
    doc.text(`Carga horária: ${workload}`, W / 2 - 6, infoY, { align: 'right' })
    doc.setTextColor('#CCCCCC')
    doc.text('  |  ', W / 2, infoY, { align: 'center' })
    doc.setTextColor('#888888')
    doc.text(`Concluído em ${date}`, W / 2 + 6, infoY, { align: 'left' })

    // Linha separadora do rodapé
    doc.setDrawColor('#DDDDDD')
    doc.setLineWidth(0.5)
    doc.line(18, 182, W - 18, 182)

    // Rodapé: plataforma à esquerda, código à direita
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(10)
    doc.setTextColor(primaryColor)
    doc.text(platformName, 18, 191)

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(9)
    doc.setTextColor('#AAAAAA')
    doc.text(`Código de verificação: ${verCode}`, W - 18, 191, { align: 'right' })

    return doc
  }

  async function handleGenerate() {
    setLoading(true)
    setError(null)

    try {
      const doc = await buildPdf()
      const blob = doc.output('blob')
      const path = `${userId}/${trailId}.pdf`

      const supabase = createClient()

      const { error: upErr } = await supabase.storage
        .from('certificates')
        .upload(path, blob, { contentType: 'application/pdf', upsert: true })

      if (upErr) {
        setError(`Erro ao salvar o certificado: ${upErr.message}`)
        setLoading(false)
        return
      }

      const { error: rowErr } = await supabase.from('certificates').upsert(
        { enrollment_id: enrollmentId, user_id: userId, trail_id: trailId, certificate_url: path },
        { onConflict: 'enrollment_id' }
      )

      if (rowErr) {
        setError('Erro ao registrar o certificado.')
        setLoading(false)
        return
      }

      doc.save(`certificado-${trailTitle}.pdf`)
      setLoading(false)
      if (!alreadyIssued) router.refresh()
    } catch {
      setError('Erro ao gerar o certificado.')
      setLoading(false)
    }
  }

  return (
    <div className="text-center">
      <button
        onClick={handleGenerate}
        disabled={loading}
        className="text-white text-sm font-medium px-5 py-2.5 rounded-lg transition-opacity hover:opacity-90 disabled:opacity-50"
        style={{ backgroundColor: primaryColor }}
      >
        {loading ? 'Gerando...' : alreadyIssued ? '🏆 Baixar certificado' : '🏆 Gerar certificado'}
      </button>
      {error && <p className="text-red-600 text-xs mt-2">{error}</p>}
    </div>
  )
}
