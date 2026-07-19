'use client'

import { useState } from 'react'
import { useToast } from '@/components/ui/Toast'

export function SuggestionButton() {
  const toast = useToast()
  const [open, setOpen] = useState(false)
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const res = await fetch('/api/dashboard/suggestions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message }),
    })

    if (!res.ok) {
      const data = await res.json().catch(() => null)
      setError(data?.error ?? 'Erro ao enviar. Tente novamente.')
      setLoading(false)
      return
    }

    setOpen(false)
    setMessage('')
    setLoading(false)
    toast('Sugestão enviada. Obrigado!', 'success')
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="fixed bottom-5 right-5 z-40 bg-[var(--color-primary)] text-white text-sm font-medium px-4 py-2.5 rounded-full shadow-lg hover:opacity-90 transition-colors"
      >
        💡 Sugerir melhoria
      </button>

      {open && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 px-4">
          <div className="bg-white rounded-2xl shadow-lg w-full max-w-md p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-1">Sugestão de melhoria</h2>
            <p className="text-sm text-gray-500 mb-4">
              Conte pra gente o que podemos melhorar na plataforma.
            </p>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Escreva sua sugestão aqui..."
                  required
                  autoFocus
                  rows={5}
                  maxLength={4000}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                />
              </div>

              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-3 py-2">
                  {error}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="text-sm text-gray-600 px-4 py-2 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={loading || !message.trim()}
                  className="bg-[var(--color-primary)] text-white text-sm font-medium px-4 py-2 rounded-lg hover:opacity-90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? 'Enviando...' : 'Enviar sugestão'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
