'use client'

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

export function VideoPlayer({
  src,
  enrollmentId,
  pillId,
  trailId,
  alreadyDone,
}: {
  src: string
  enrollmentId: string
  pillId: string
  trailId: string
  alreadyDone: boolean
}) {
  const router = useRouter()
  const savingRef = useRef(false)
  const [done, setDone] = useState(alreadyDone)
  const [error, setError] = useState<string | null>(null)

  async function markComplete() {
    // Garante que só salva uma vez
    if (savingRef.current || done) return
    savingRef.current = true

    const supabase = createClient()
    const { error: upsertError } = await supabase.from('progress').upsert(
      {
        enrollment_id: enrollmentId,
        pill_id: pillId,
        completed: true,
        completed_at: new Date().toISOString(),
      },
      { onConflict: 'enrollment_id,pill_id' }
    )

    if (upsertError) {
      setError('Erro ao salvar progresso.')
      savingRef.current = false
      return
    }

    setDone(true)
    router.refresh()
  }

  function handleTimeUpdate(e: React.SyntheticEvent<HTMLVideoElement>) {
    const video = e.currentTarget
    if (!video.duration) return
    // 80% assistido marca como concluído
    if (video.currentTime / video.duration >= 0.8) {
      markComplete()
    }
  }

  return (
    <div>
      <div className="bg-black rounded-xl overflow-hidden">
        <video
          src={src}
          controls
          onTimeUpdate={handleTimeUpdate}
          className="w-full max-h-[70vh]"
        />
      </div>

      <div className="mt-4 flex items-center justify-end gap-3">
        {error && <p className="text-red-600 text-xs">{error}</p>}
        {done ? (
          <div className="flex items-center gap-2 text-green-600 text-sm font-medium">
            <span>✓</span> Pílula concluída
          </div>
        ) : (
          <p className="text-sm text-gray-400">
            Assista até 80% para concluir automaticamente.
          </p>
        )}
      </div>
    </div>
  )
}
