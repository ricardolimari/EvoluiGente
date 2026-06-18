'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

export function DeleteCollaboratorButton({
  collaboratorId,
  collaboratorName,
}: {
  collaboratorId: string
  collaboratorName: string
}) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleDelete() {
    setLoading(true)
    setError(null)
    const res = await fetch(`/api/colaboradores/${collaboratorId}`, { method: 'DELETE' })
    const data = await res.json()
    if (!res.ok) {
      setError(data.error ?? 'Erro ao excluir colaborador.')
      setLoading(false)
      return
    }
    setOpen(false)
    setLoading(false)
    router.refresh()
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="text-red-500 text-sm font-medium px-3 py-1.5 rounded-lg hover:bg-red-50 transition-colors"
      >
        Excluir
      </button>

      {open && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 px-4">
          <div className="bg-white rounded-2xl shadow-lg w-full max-w-sm p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-1">Excluir colaborador</h2>
            <p className="text-sm text-gray-500 mt-2">
              Tem certeza que deseja excluir{' '}
              <span className="font-medium text-gray-800">{collaboratorName}</span>?
              <br />
              <span className="text-red-600">
                Todos os dados, matrículas e progresso serão removidos permanentemente.
              </span>
            </p>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-3 py-2 mt-3">
                {error}
              </div>
            )}

            <div className="flex justify-end gap-2 mt-5">
              <button
                onClick={() => { setOpen(false); setError(null) }}
                disabled={loading}
                className="text-sm text-gray-600 px-4 py-2 rounded-lg hover:bg-gray-100 transition-colors disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                onClick={handleDelete}
                disabled={loading}
                className="text-sm text-white bg-red-600 hover:bg-red-700 font-medium px-4 py-2 rounded-lg transition-colors disabled:opacity-50"
              >
                {loading ? 'Excluindo...' : 'Excluir'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
