'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useToast } from '@/components/ui/Toast'
import { DeletePillButton } from '@/components/dashboard/DeletePillButton'
import type { Pill } from '@/lib/types'

type PillWithQuiz = Pill & { quiz_questions: { id: string }[] }

const PILL_ICON: Record<string, string> = {
  text: '📄',
  video: '🎬',
  quiz: '❓',
  pdf: '📎',
}

export function PillsList({
  moduleId,
  trailId,
  initialPills,
}: {
  moduleId: string
  trailId: string
  initialPills: PillWithQuiz[]
}) {
  const router = useRouter()
  const toast = useToast()
  const [pills, setPills] = useState(initialPills)
  const [dragId, setDragId] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  // initialPills só muda de referência quando o servidor manda dados novos
  // (ex: pílula criada em outro componente + router.refresh()) — sem isso,
  // o estado local ficava preso na lista do primeiro carregamento.
  useEffect(() => {
    setPills(initialPills)
  }, [initialPills])

  function handleDragStart(id: string) {
    setDragId(id)
  }

  function handleDragOver(e: React.DragEvent, overId: string) {
    e.preventDefault()
    if (!dragId || dragId === overId) return

    setPills((prev) => {
      const from = prev.findIndex((p) => p.id === dragId)
      const to = prev.findIndex((p) => p.id === overId)
      if (from === -1 || to === -1) return prev
      const next = [...prev]
      const [moved] = next.splice(from, 1)
      next.splice(to, 0, moved)
      return next
    })
  }

  async function handleDrop() {
    if (!dragId) return
    setDragId(null)
    setSaving(true)

    const res = await fetch('/api/pills/reorder', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ moduleId, orderedIds: pills.map((p) => p.id) }),
    })

    setSaving(false)
    if (!res.ok) {
      toast('Erro ao salvar a nova ordem.', 'error')
    }
    router.refresh()
  }

  return (
    <ul className="mt-3 space-y-2">
      {pills.map((pill, idx) => {
        const isDragging = dragId === pill.id
        return (
          <li
            key={pill.id}
            draggable
            onDragStart={() => handleDragStart(pill.id)}
            onDragOver={(e) => handleDragOver(e, pill.id)}
            onDrop={handleDrop}
            onDragEnd={() => setDragId(null)}
            className={`flex items-center gap-2 text-sm text-gray-700 bg-gray-50 rounded-lg px-3 py-2 cursor-grab active:cursor-grabbing transition-opacity ${
              isDragging ? 'opacity-40' : ''
            } ${saving ? 'pointer-events-none' : ''}`}
          >
            <span className="text-gray-300 select-none" title="Arraste para reordenar">⠿</span>
            <span className="text-xs text-gray-400 font-medium w-4 text-right">{idx + 1}.</span>
            <span>{PILL_ICON[pill.type] ?? '📄'}</span>
            <span className="flex-1">{pill.title}</span>
            {pill.type === 'quiz' && (
              <Link
                href={`/dashboard/trilhas/${trailId}/quiz/${pill.id}`}
                className="text-[var(--color-primary)] text-xs font-medium hover:underline"
              >
                Perguntas ({pill.quiz_questions?.length ?? 0})
              </Link>
            )}
            <DeletePillButton
              pillId={pill.id}
              pillType={pill.type}
              contentUrl={pill.content_url}
            />
          </li>
        )
      })}
    </ul>
  )
}
