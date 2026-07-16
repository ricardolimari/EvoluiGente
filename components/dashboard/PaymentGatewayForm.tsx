'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useToast } from '@/components/ui/Toast'

export function PaymentGatewayForm({
  maskedApiKey,
  maskedWebhookSecret,
}: {
  maskedApiKey: string | null
  maskedWebhookSecret: string | null
}) {
  const router = useRouter()
  const toast = useToast()
  const [apiKey, setApiKey] = useState('')
  const [webhookSecret, setWebhookSecret] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const res = await fetch('/api/dashboard/payment-gateway', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ apiKey, webhookSecret }),
    })

    if (!res.ok) {
      const data = await res.json().catch(() => null)
      setError(data?.error ?? 'Erro ao salvar. Tente novamente.')
      setLoading(false)
      return
    }

    setApiKey('')
    setWebhookSecret('')
    toast('Configuração salva!', 'success')
    setLoading(false)
    router.refresh()
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-gray-100 p-6 space-y-4">
      <h2 className="text-base font-semibold text-gray-900">Conta Asaas</h2>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          API Key {maskedApiKey && <span className="text-gray-400 font-normal">— atual: {maskedApiKey}</span>}
        </label>
        <input
          type="password"
          value={apiKey}
          onChange={(e) => setApiKey(e.target.value)}
          placeholder={maskedApiKey ? 'Deixe em branco para manter a atual' : '$aact_...'}
          required={!maskedApiKey}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
        <p className="text-xs text-gray-400 mt-1">Encontre em: Asaas → Integrações → Chave de API.</p>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Segredo do webhook {maskedWebhookSecret && <span className="text-gray-400 font-normal">— atual: {maskedWebhookSecret}</span>}
        </label>
        <input
          type="password"
          value={webhookSecret}
          onChange={(e) => setWebhookSecret(e.target.value)}
          placeholder={maskedWebhookSecret ? 'Deixe em branco para manter o atual' : 'Crie um token qualquer'}
          required={!maskedWebhookSecret}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
        <p className="text-xs text-gray-400 mt-1">
          Invente um token e cadastre o mesmo valor no webhook do Asaas, em &quot;Token de autenticação&quot;.
        </p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-3 py-2">
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={loading}
        className="bg-[var(--color-primary)] text-white text-sm font-medium px-4 py-2 rounded-lg hover:opacity-90 transition-colors disabled:opacity-50"
      >
        {loading ? 'Salvando...' : 'Salvar configuração'}
      </button>
    </form>
  )
}
