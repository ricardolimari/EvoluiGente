'use client'

import { useState } from 'react'

export function ImpersonateButton({
  email,
  name,
}: {
  email: string
  name: string
}) {
  const [loading, setLoading] = useState(false)
  const [link, setLink]       = useState<string | null>(null)
  const [copied, setCopied]   = useState(false)
  const [error, setError]     = useState<string | null>(null)

  async function generate() {
    setLoading(true)
    setError(null)
    const res = await fetch('/api/admin/impersonate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    })
    const data = await res.json()
    setLoading(false)
    if (!res.ok) { setError(data.error ?? 'Erro.'); return }
    setLink(data.link)
  }

  async function copy() {
    if (!link) return
    await navigator.clipboard.writeText(link)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <>
      <button
        onClick={generate}
        disabled={loading}
        className="text-xs font-medium text-indigo-600 px-2.5 py-1.5 rounded-lg border border-indigo-200 hover:bg-indigo-50 transition-colors disabled:opacity-50 whitespace-nowrap"
      >
        {loading ? 'Gerando...' : 'Acessar como este usuário'}
      </button>

      {error && <p className="text-xs text-red-600 mt-1">{error}</p>}

      {link && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 px-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6 space-y-4">
            <div>
              <h2 className="text-base font-semibold text-gray-900">Acessar como {name}</h2>
              <p className="text-sm text-gray-500 mt-1">{email}</p>
            </div>

            <div className="bg-amber-50 border border-amber-200 rounded-lg px-4 py-3 text-sm text-amber-800">
              <strong>Importante:</strong> abra o link em uma janela anônima (Ctrl+Shift+N) para não encerrar sua sessão de admin.
            </div>

            <div className="bg-gray-50 rounded-lg px-3 py-2 text-xs text-gray-600 break-all font-mono">
              {link}
            </div>

            <div className="flex gap-2">
              <button
                onClick={copy}
                className="flex-1 text-sm font-medium border border-gray-200 rounded-lg px-4 py-2 hover:bg-gray-50 transition-colors"
              >
                {copied ? 'Copiado!' : 'Copiar link'}
              </button>
              <button
                onClick={() => window.open(link, '_blank')}
                className="flex-1 text-sm font-medium bg-indigo-600 text-white rounded-lg px-4 py-2 hover:bg-indigo-700 transition-colors"
              >
                Abrir em nova aba
              </button>
            </div>

            <button
              onClick={() => setLink(null)}
              className="w-full text-sm text-gray-400 hover:text-gray-600 py-1"
            >
              Fechar
            </button>
          </div>
        </div>
      )}
    </>
  )
}
