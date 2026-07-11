'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { useToast } from '@/components/ui/Toast'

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
  const toast = useToast()
  const [loading, setLoading] = useState(false)

  async function handleDelete() {
    if (!confirm('Excluir esta pílula? Esta ação não pode ser desfeita.')) return

    setLoading(true)
    const supabase = createClient()

    // Se for vídeo ou PDF, remove o arquivo do R2 antes
    if ((pillType === 'video' || pillType === 'pdf') && contentUrl) {
      await fetch('/api/storage/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ keys: [contentUrl] }),
      })
    }

    const { error } = await supabase.from('pills').delete().eq('id', pillId)

    if (error) {
      toast('Erro ao excluir a pílula. Tente novamente.', 'error')
      setLoading(false)
      return
    }

    toast('Pílula excluída.', 'success')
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
