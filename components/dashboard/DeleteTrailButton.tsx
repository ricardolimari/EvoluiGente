'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { useToast } from '@/components/ui/Toast'

export function DeleteTrailButton({ trailId, trailTitle }: { trailId: string; trailTitle: string }) {
  const router = useRouter()
  const toast = useToast()
  const [loading, setLoading] = useState(false)

  async function handleDelete() {
    if (
      !confirm(
        `Excluir a trilha "${trailTitle}"?\n\nTodos os módulos, pílulas e o progresso dos colaboradores serão removidos. Esta ação não pode ser desfeita.`
      )
    )
      return

    setLoading(true)
    const supabase = createClient()
    const { error } = await supabase.from('trails').delete().eq('id', trailId)

    if (error) {
      toast('Erro ao excluir a trilha. Tente novamente.', 'error')
      setLoading(false)
      return
    }

    toast('Trilha excluída.', 'success')
    router.push('/dashboard/trilhas')
    router.refresh()
  }

  return (
    <button
      onClick={handleDelete}
      disabled={loading}
      className="text-sm text-red-600 hover:bg-red-50 px-3 py-2 rounded-lg transition-colors disabled:opacity-50"
    >
      {loading ? 'Excluindo...' : 'Excluir trilha'}
    </button>
  )
}
