'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

export function MarkCompleteButton({
  enrollmentId,
  pillId,
  trailId,
  alreadyDone,
}: {
  enrollmentId: string
  pillId: string
  trailId: string
  alreadyDone: boolean
}) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleComplete() {
    setLoading(true)
    setError(null)

    const supabase = createClient()
    const { error: upsertError } = await supabase
      .from('progress')
      .upsert(
        {
          enrollment_id: enrollmentId,
          pill_id: pillId,
          completed: true,
          completed_at: new Date().toISOString(),
        },
        { onConflict: 'enrollment_id,pill_id' }
      )

    if (upsertError) {
      setError('Erro ao salvar progresso. Tente novamente.')
      setLoading(false)
      return
    }

    // Volta para a trilha e atualiza o progresso exibido
    router.push(`/trilha/${trailId}`)
    router.refresh()
  }

  if (alreadyDone) {
    return (
      <div className="flex items-center gap-2 text-green-600 text-sm font-medium">
        <span>✓</span> Pílula concluída
      </div>
    )
  }

  return (
    <div className="text-right">
      <button
        onClick={handleComplete}
        disabled={loading}
        className="bg-green-600 text-white text-sm font-medium px-5 py-2.5 rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50"
      >
        {loading ? 'Salvando...' : 'Marcar como concluída'}
      </button>
      {error && <p className="text-red-600 text-xs mt-2">{error}</p>}
    </div>
  )
}
