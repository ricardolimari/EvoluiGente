'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { formatDate } from '@/lib/utils'
import { useToast } from '@/components/ui/Toast'
import type { Trail } from '@/lib/types'

const STATUS_LABEL: Record<string, { text: string; className: string }> = {
  draft: { text: 'Rascunho', className: 'bg-gray-100 text-gray-600' },
  published: { text: 'Publicada', className: 'bg-green-100 text-green-700' },
  archived: { text: 'Arquivada', className: 'bg-amber-100 text-amber-700' },
}

export function TrilhasList({ initialTrails }: { initialTrails: Trail[] }) {
  const router = useRouter()
  const toast = useToast()
  const [trails, setTrails] = useState(initialTrails)
  const [dragId, setDragId] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  // initialTrails só muda de referência quando o servidor manda dados novos
  // (ex: trilha criada + router.refresh()) — sem isso, o estado local ficava
  // preso na lista do primeiro carregamento.
  useEffect(() => {
    setTrails(initialTrails)
  }, [initialTrails])

  function handleDragStart(id: string) {
    setDragId(id)
  }

  function handleDragOver(e: React.DragEvent, overId: string) {
    e.preventDefault()
    if (!dragId || dragId === overId) return

    setTrails((prev) => {
      const from = prev.findIndex((t) => t.id === dragId)
      const to = prev.findIndex((t) => t.id === overId)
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

    const res = await fetch('/api/trilhas/reorder', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderedIds: trails.map((t) => t.id) }),
    })

    setSaving(false)
    if (!res.ok) {
      toast('Erro ao salvar a nova ordem.', 'error')
      router.refresh()
      return
    }
    router.refresh()
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {trails.map((trail) => {
        const status = STATUS_LABEL[trail.status] ?? STATUS_LABEL.draft
        const isDragging = dragId === trail.id
        return (
          <div
            key={trail.id}
            draggable
            onDragStart={() => handleDragStart(trail.id)}
            onDragOver={(e) => handleDragOver(e, trail.id)}
            onDrop={handleDrop}
            onDragEnd={() => setDragId(null)}
            className={`relative bg-white rounded-xl border p-5 transition-all cursor-grab active:cursor-grabbing ${
              isDragging ? 'opacity-40 border-indigo-300' : 'border-gray-100 hover:border-indigo-200 hover:shadow-sm'
            } ${saving ? 'pointer-events-none' : ''}`}
          >
            <div className="absolute top-3 right-3 text-gray-300 select-none" title="Arraste para reordenar">
              ⠿
            </div>
            <Link href={`/dashboard/trilhas/${trail.id}`} className="block pr-5">
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-semibold text-gray-900">{trail.title}</h3>
                <span className={`text-xs px-2 py-1 rounded-full whitespace-nowrap ${status.className}`}>
                  {status.text}
                </span>
              </div>
              <p className="text-sm text-gray-500 mt-2 line-clamp-2">
                {trail.description || 'Sem descrição'}
              </p>
              <p className="text-xs text-gray-400 mt-4">
                Criada em {formatDate(trail.created_at)}
              </p>
            </Link>
          </div>
        )
      })}
    </div>
  )
}
