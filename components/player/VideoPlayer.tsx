'use client'

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { badgeIcon, badgeLabel } from '@/lib/gamification'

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
  const router  = useRouter()
  const videoRef = useRef<HTMLVideoElement>(null)
  const savingRef = useRef(false)
  const [done, setDone]     = useState(alreadyDone)
  const [error, setError]   = useState<string | null>(null)
  const [xpNote, setXpNote] = useState<{ xp: number; badges: string[] } | null>(null)
  const [speed, setSpeed]   = useState(1)

  const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2]

  function handleSpeedChange(rate: number) {
    setSpeed(rate)
    if (videoRef.current) videoRef.current.playbackRate = rate
  }

  async function markComplete() {
    if (savingRef.current || done) return
    savingRef.current = true

    const res = await fetch('/api/pills/complete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ enrollmentId, pillId, trailId }),
    })
    const data = await res.json()

    if (!res.ok) {
      setError('Erro ao salvar progresso.')
      savingRef.current = false
      return
    }

    setDone(true)
    setXpNote({ xp: data.xp_gained, badges: data.new_badges ?? [] })
    setTimeout(() => setXpNote(null), 3500)
    router.refresh()
  }

  function handleTimeUpdate(e: React.SyntheticEvent<HTMLVideoElement>) {
    const video = e.currentTarget
    if (!video.duration) return
    if (video.currentTime / video.duration >= 0.8) {
      markComplete()
    }
  }

  return (
    <>
      <div>
        <div className="bg-black rounded-xl overflow-hidden">
          <video
            ref={videoRef}
            src={src}
            controls
            controlsList="nodownload noremoteplayback"
            disablePictureInPicture
            onContextMenu={(e) => e.preventDefault()}
            onTimeUpdate={handleTimeUpdate}
            onLoadedMetadata={() => { if (videoRef.current) videoRef.current.playbackRate = speed }}
            className="w-full max-h-[70vh]"
          />
        </div>

        <div className="mt-2 flex items-center gap-1.5">
          <span className="text-xs text-gray-400 mr-1">Velocidade:</span>
          {SPEEDS.map((s) => (
            <button
              key={s}
              onClick={() => handleSpeedChange(s)}
              className={`text-xs font-medium px-2 py-1 rounded-md transition-colors ${
                speed === s
                  ? 'bg-[var(--color-primary)] text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {s}x
            </button>
          ))}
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
