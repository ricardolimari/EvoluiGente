'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { jsPDF } from 'jspdf'
import { createClient } from '@/lib/supabase/client'

export function CertificateButton({
  userId,
  enrollmentId,
  trailId,
  collaboratorName,
  trailTitle,
  platformName,
  primaryColor,
  secondaryColor,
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
  alreadyIssued: boolean
}) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function buildPdf() {
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' })
    const W = doc.internal.pageSize.getWidth()
    const H = doc.internal.pageSize.getHeight()

    // Borda
    doc.setDrawColor(primaryColor)
    doc.setLineWidth(2)
    doc.rect(10, 10, W - 20, H - 20)

    // Título
    doc.setTextColor(primaryColor)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(34)
    doc.text('CERTIFICADO', W / 2, 45, { align: 'center' })

    // Linha de acento (cor secundária)
    doc.setDrawColor(secondaryColor)
    doc.setLineWidth(1.2)
    doc.line(W / 2 - 30, 52, W / 2 + 30, 52)

    // Subtítulo
    doc.setTextColor('#444444')
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(14)
    doc.text('Certificamos que', W / 2, 70, { align: 'center' })

    // Nome
    doc.setTextColor('#111111')
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(26)
    doc.text(collaboratorName, W / 2, 86, { align: 'center' })

    // Corpo
    doc.setTextColor('#444444')
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(14)
    doc.text('concluiu com êxito a trilha de treinamento', W / 2, 102, { align: 'center' })

    // Trilha
    doc.setTextColor(primaryColor)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(18)
    doc.text(`"${trailTitle}"`, W / 2, 116, { align: 'center' })

    // Data
    const hoje = new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })
    doc.setTextColor('#666666')
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(12)
    doc.text(`Concluído em ${hoje}`, W / 2, 140, { align: 'center' })

    // Plataforma
    doc.setTextColor('#999999')
    doc.setFontSize(11)
    doc.text(platformName, W / 2, H - 22, { align: 'center' })

    return doc
  }

  async function handleGenerate() {
    setLoading(true)
    setError(null)

    try {
      const doc = buildPdf()
      const blob = doc.output('blob')
      const path = `${userId}/${trailId}.pdf`

      const supabase = createClient()

      // Salva o PDF no Storage
      const { error: upErr } = await supabase.storage
        .from('certificates')
        .upload(path, blob, { contentType: 'application/pdf', upsert: true })

      if (upErr) {
        setError(`Erro ao salvar o certificado: ${upErr.message}`)
        setLoading(false)
        return
      }

      // Registra na tabela (idempotente por enrollment)
      const { error: rowErr } = await supabase.from('certificates').upsert(
        {
          enrollment_id: enrollmentId,
          user_id: userId,
          trail_id: trailId,
          certificate_url: path,
        },
        { onConflict: 'enrollment_id' }
      )

      if (rowErr) {
        setError('Erro ao registrar o certificado.')
        setLoading(false)
        return
      }

      // Baixa o PDF para o colaborador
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
