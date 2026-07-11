'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { useToast } from '@/components/ui/Toast'

export function DeleteModuleButton({
  moduleId,
  moduleTitle,
}: {
  moduleId: string
  moduleTitle: string
}) {
  const router = useRouter()
  const toast = useToast()
  const [loading, setLoading] = useState(false)

  async function handleDelete() {
    if (
      !confirm(
        `Excluir o módulo "${moduleTitle}"?\n\nTodas as pílulas dentro dele também serão removidas. Esta ação não pode ser desfeita.`
      )
    )
      return

    setLoading(true)
    const supabase = createClient()

    // Remove arquivos do R2 das pílulas de vídeo e PDF antes de deletar o módulo
    const { data: pills } = await supabase
      .from('pills')
      .select('content_url, type')
      .eq('module_id', moduleId)
      .in('type', ['video', 'pdf'])

    if (pills && pills.length > 0) {
      const keys = pills.filter((p) => p.content_url).map((p) => p.content_url as string)
      if (keys.length > 0) {
        await fetch('/api/storage/delete', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ keys }),
        })
      }
    }

    const { error } = await supabase.from('modules').delete().eq('id', moduleId)

    if (error) {
      toast('Erro ao excluir o módulo. Tente novamente.', 'error')
      setLoading(false)
      return
    }

    toast('Módulo excluído.', 'success')
    setLoading(false)
    router.refresh()
  }

  return (
    <button
      onClick={handleDelete}
      disabled={loading}
      title="Excluir módulo"
      className="text-gray-300 hover:text-red-600 transition-colors text-sm disabled:opacity-50 px-1"
    >
      {loading ? '...' : '🗑'}
    </button>
  )
}
