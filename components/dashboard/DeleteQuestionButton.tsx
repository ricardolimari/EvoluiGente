'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

export function DeleteQuestionButton({ questionId }: { questionId: string }) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)

  async function handleDelete() {
    if (!confirm('Excluir esta pergunta?')) return
    setLoading(true)
    const supabase = createClient()
    const { error } = await supabase.from('quiz_questions').delete().eq('id', questionId)
    if (error) {
      alert('Erro ao excluir. Tente novamente.')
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
      title="Excluir pergunta"
      className="text-gray-300 hover:text-red-600 transition-colors text-sm disabled:opacity-50"
    >
      {loading ? '...' : '🗑'}
    </button>
  )
}
