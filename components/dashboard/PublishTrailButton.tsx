'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

export function PublishTrailButton({
  trailId,
  status,
  totalPills,
  emptyModules = 0,
}: {
  trailId: string
  status: string
  totalPills: number
  emptyModules?: number
}) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const isPublished = status === 'published'

  async function handleToggle() {
    setError(null)

    if (!isPublished && totalPills === 0) {
      setError('Adicione ao menos uma pílula antes de publicar.')
      return
    }
    if (!isPublished && emptyModules > 0) {
      setError(
        emptyModules === 1
          ? 'Um módulo está sem pílulas. Adicione conteúdo ou remova o módulo antes de publicar.'
          : `${emptyModules} módulos estão sem pílulas. Adicione conteúdo ou remova-os antes de publicar.`
      )
      return
    }

    setLoading(true)
    const supabase = createClient()
    const { error: updateError } = await supabase
      .from('trails')
      .update({ status: isPublished ? 'draft' : 'published' })
      .eq('id', trailId)

    if (updateError) {
      setError('Erro ao atualizar. Tente novamente.')
      setLoading(false)
      return
    }

    setLoading(false)
    router.refresh()
  }

  return (
    <div className="text-right">
      <button
        onClick={handleToggle}
        disabled={loading}
        className={
          isPublished
            ? 'border border-gray-300 text-gray-700 text-sm font-medium px-4 py-2 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50'
            : 'bg-green-600 text-white text-sm font-medium px-4 py-2 rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50'
        }
      >
        {loading
          ? 'Salvando...'
          : isPublished
          ? 'Despublicar'
          : 'Publicar trilha'}
      </button>
      {error && <p className="text-red-600 text-xs mt-2 max-w-[200px]">{error}</p>}
    </div>
  )
}
