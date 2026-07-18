'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { buildCertificatePdf, type CertificateTemplate } from '@/lib/certificate'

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
  showWorkload,
  template,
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
  showWorkload: boolean
  template: CertificateTemplate
  alreadyIssued: boolean
}) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleGenerate() {
    setLoading(true)
    setError(null)

    // Abre a aba em branco já na resposta síncrona ao clique — no mobile
    // (iOS Safari/Chrome), abrir/redirecionar uma aba depois de vários
    // `await` perde a associação com o gesto do usuário e é bloqueado
    // silenciosamente. Preencher essa aba só depois de pronta preserva o
    // gesto e evita que a pré-visualização não abra.
    const previewTab = window.open('', '_blank')

    try {
      const supabase = createClient()

      // 1) Garante a linha em `certificates` primeiro — precisamos do ID real
      //    (não do enrollment_id) para o QR Code e o link de validação pública
      const { data: certRow, error: upsertError } = await supabase
        .from('certificates')
        .upsert(
          { enrollment_id: enrollmentId, user_id: userId, trail_id: trailId },
          { onConflict: 'enrollment_id' }
        )
        .select('id, issued_at')
        .single()

      if (upsertError || !certRow) {
        setError('Erro ao registrar o certificado.')
        setLoading(false)
        return
      }

      // 2) Monta o PDF (logo com proporção preservada + QR de validação já com o ID real)
      const logoBase64 = logoUrl ? await fetchLogoBase64(logoUrl) : null
      const doc = await buildCertificatePdf({
        template,
        collaboratorName,
        trailTitle,
        platformName,
        primaryColor,
        secondaryColor,
        logoBase64,
        workloadMinutes,
        showWorkload,
        issuedAt: new Date(certRow.issued_at),
        certificateId: certRow.id,
        appUrl: window.location.origin,
      })

      // 3) Sobe o PDF e associa o caminho ao certificado
      const blob = doc.output('blob')
      const path = `${userId}/${trailId}.pdf`

      const { error: upErr } = await supabase.storage
        .from('certificates')
        .upload(path, blob, { contentType: 'application/pdf', upsert: true })

      if (upErr) {
        previewTab?.close()
        setError(`Erro ao salvar o certificado: ${upErr.message}`)
        setLoading(false)
        return
      }

      await supabase.from('certificates').update({ certificate_url: path }).eq('id', certRow.id)

      const blobUrl = URL.createObjectURL(blob)
      if (previewTab) {
        previewTab.location.href = blobUrl
      } else {
        // Pop-up bloqueado mesmo com a abertura síncrona: cai para o
        // download direto, que ainda funciona na maioria dos navegadores.
        doc.save(`certificado-${trailTitle}.pdf`)
      }
      setLoading(false)
      if (!alreadyIssued) router.refresh()
    } catch {
      previewTab?.close()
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
