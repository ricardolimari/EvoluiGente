'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

export function DeletePillButton({
  pillId,
  pillType,
  contentUrl,
}: {
  pillId: string
  pillType: string
  contentUrl: string | null
}) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)

  async function handleDelete() {
    if (!confirm('Excluir esta pílula? Esta ação não pode ser desfeita.')) return

    setLoading(true)
    const supabase = createClient()

    // Se for vídeo, remove o arquivo do Storage antes
    if (pillType === 'video' && contentUrl) {
      await supabase.storage.from('content').remove([contentUrl])
    }

    const { error } = await supabase.from('pills').delete().eq('id', pillId)

    if (error) {
      alert('Erro ao excluir a pílula. Tente novamente.')
      setLoading(false)
      return
    }

    setLoading(false)
    router.refresh()
  }

  return (
    <button
      onClick={handleDelete}
      disabled={loading}
      title="Excluir pílula"
      className="text-gray-300 hover:text-red-600 transition-colors text-sm disabled:opacity-50"
    >
      {loading ? '...' : '🗑'}
    </button>
  )
}
