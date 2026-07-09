'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { badgeIcon, badgeLabel } from '@/lib/gamification'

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
  const [error, setError]   = useState<string | null>(null)
  const [xpNote, setXpNote] = useState<{ xp: number; badges: string[] } | null>(null)

  async function handleComplete() {
    setLoading(true)
    setError(null)

    const res = await fetch('/api/pills/complete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ enrollmentId, pillId, trailId }),
    })
    const data = await res.json()

    if (!res.ok) {
      setError(data.error ?? 'Erro ao salvar progresso. Tente novamente.')
      setLoading(false)
      return
    }

    setXpNote({ xp: data.xp_gained, badges: data.new_badges ?? [] })
    setTimeout(() => {
      setXpNote(null)
      router.push(`/trilha/${trailId}`)
      router.refresh()
    }, 2000)
  }

  if (alreadyDone) {
    return (
      <div className="flex items-center gap-2 text-green-600 text-sm font-medium">
        <span>✓</span> Pílula concluída
      </div>
    )
  }

  return (
    <>
      <div className="text-right">
        <button
          onClick={handleComplete}
          disabled={loading || xpNote !== null}
          className="bg-green-600 text-white text-sm font-medium px-5 py-2.5 rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50"
        >
          {loading ? 'Salvando...' : 'Marcar como concluída'}
        </button>
        {error && <p className="text-red-600 text-xs mt-2">{error}</p>}
      </div>

      {xpNote && (
        <div className="fixed bottom-6 right-6 z-50 bg-gray-900 text-white rounded-xl px-5 py-4 shadow-2xl min-w-[180px]">
          <p className="font-bold text-amber-400">⚡ +{xpNote.xp} XP</p>
          {xpNote.badges.map((b) => (
            <p key={b} className="text-xs mt-1 text-gray-300">
              {badgeIcon(b)} {badgeLabel(b)} desbloqueada!
            </p>
          ))}
        </div>
      )}
    </>
  )
}
