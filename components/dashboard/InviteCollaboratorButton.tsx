'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

export function InviteCollaboratorButton({
  atLimit = false,
  maxUsers,
}: {
  atLimit?: boolean
  maxUsers?: number
}) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  function reset() {
    setFullName(''); setEmail(''); setPassword('')
    setError(null); setSuccess(false)
  }

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const res = await fetch('/api/colaboradores', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ full_name: fullName, email, password }),
    })

    const data = await res.json()

    if (!res.ok) {
      setError(data.error ?? 'Erro ao convidar colaborador.')
      setLoading(false)
      return
    }

    setSuccess(true)
    setLoading(false)
    router.refresh()
  }

  return (
    <>
      <button
        onClick={() => { reset(); setOpen(true) }}
        disabled={atLimit}
        title={atLimit ? `Limite de ${maxUsers} colaboradores atingido` : undefined}
        className="bg-[var(--color-primary)] text-white text-sm font-medium px-4 py-2 rounded-lg hover:opacity-90 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
      >
        + Cadastrar Colaborador
      </button>

      {open && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 px-4">
          <div className="bg-white rounded-2xl shadow-lg w-full max-w-md p-6">
            {success ? (
              <div className="text-center py-4">
                <div className="text-3xl mb-2">✅</div>
                <h2 className="text-lg font-semibold text-gray-900">Colaborador criado!</h2>
                <p className="text-sm text-gray-500 mt-2">
                  Informe ao colaborador o e-mail e a senha para o primeiro acesso.
                </p>
                <button
                  onClick={() => setOpen(false)}
                  className="mt-5 bg-[var(--color-primary)] text-white text-sm font-medium px-4 py-2 rounded-lg hover:opacity-90 transition-colors"
                >
                  Fechar
                </button>
              </div>
            ) : (
              <>
                <h2 className="text-lg font-semibold text-gray-900 mb-1">Cadastrar Colaborador</h2>
                <p className="text-sm text-gray-500 mb-4">
                  Defina uma senha temporária para o primeiro acesso.
                </p>
                <form onSubmit={handleInvite} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Nome completo *</label>
                    <input
                      type="text" value={fullName} onChange={(e) => setFullName(e.target.value)}
                      required autoFocus
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">E-mail *</label>
                    <input
                      type="email" value={email} onChange={(e) => setEmail(e.target.value)}
                      required
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Senha temporária *</label>
                    <input
                      type="text" value={password} onChange={(e) => setPassword(e.target.value)}
                      placeholder="Mínimo 6 caracteres" required minLength={6}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>

                  {error && (
                    <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-3 py-2">
                      {error}
                    </div>
                  )}

                  <div className="flex justify-end gap-2 pt-2">
                    <button type="button" onClick={() => setOpen(false)}
                      className="text-sm text-gray-600 px-4 py-2 rounded-lg hover:bg-gray-100 transition-colors">
                      Cancelar
                    </button>
                    <button type="submit" disabled={loading}
                      className="bg-[var(--color-primary)] text-white text-sm font-medium px-4 py-2 rounded-lg hover:opacity-90 transition-colors disabled:opacity-50">
                      {loading ? 'Cadastrando...' : 'Cadastrar'}
                    </button>
                  </div>
                </form>
              </>
            )}
          </div>
        </div>
      )}
    </>
  )
}
