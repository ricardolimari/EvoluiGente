'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

export function DeleteCompanyButton({
  companyId,
  companyName,
}: {
  companyId: string
  companyName: string
}) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)

  async function handleDelete() {
    if (
      !confirm(
        `Excluir a empresa "${companyName}"?\n\nTodos os usuários, trilhas, vídeos e certificados dessa empresa serão apagados permanentemente. Esta ação não pode ser desfeita.`
      )
    )
      return

    setLoading(true)
    const res = await fetch(`/api/admin/empresas/${companyId}`, { method: 'DELETE' })

    if (!res.ok) {
      const data = await res.json().catch(() => null)
      alert(data?.error ?? 'Erro ao excluir empresa.')
      setLoading(false)
      return
    }

    router.refresh()
  }

  return (
    <button
      onClick={handleDelete}
      disabled={loading}
      title="Excluir empresa"
      className="text-gray-300 hover:text-red-600 transition-colors text-sm disabled:opacity-50 px-1"
    >
      {loading ? '...' : '🗑'}
    </button>
  )
}
