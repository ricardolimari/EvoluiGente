'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useToast } from '@/components/ui/Toast'
import type { GatewayType } from '@/lib/types'

const GATEWAYS: {
  id: GatewayType
  label: string
  apiKeyHint: string
  needsWebhookSecret: boolean
  iconLetter: string
  iconColor: string
}[] = [
  { id: 'asaas', label: 'Asaas', apiKeyHint: '$aact_...', needsWebhookSecret: true, iconLetter: 'A', iconColor: '#00A868' },
  { id: 'iugu', label: 'Iugu', apiKeyHint: 'Token de API da conta Iugu', needsWebhookSecret: false, iconLetter: 'I', iconColor: '#6D28D9' },
  { id: 'pagarme', label: 'Pagar.me', apiKeyHint: 'sk_...', needsWebhookSecret: true, iconLetter: 'P', iconColor: '#059669' },
]

const WEBHOOK_INSTRUCTIONS: Record<GatewayType, string> = {
  asaas:
    'No painel da Asaas, vá em Integrações → Webhooks → Nova configuração, cole a URL acima e defina o "Token de autenticação" com o mesmo valor do campo "Segredo do webhook" abaixo.',
  iugu:
    'No painel da Iugu, vá em Configurações → Integrações → Gatilhos, clique em "Adicionar gatilho" e cole a URL acima. Não é necessário configurar segredo — a Iugu não assina os webhooks.',
  pagarme:
    'No painel da Pagar.me, vá em Configurações → Webhooks → Adicionar webhook, cole a URL acima e defina a mesma chave no campo "Segredo do webhook" abaixo, usada para validar a assinatura.',
}

function GatewayIcon({ letter, color }: { letter: string; color: string }) {
  return (
    <span
      className="inline-flex items-center justify-center w-5 h-5 rounded-md text-white text-[11px] font-bold flex-shrink-0"
      style={{ backgroundColor: color }}
    >
      {letter}
    </span>
  )
}

export function PaymentGatewayForm({
  initialGateway,
  maskedApiKey,
  maskedWebhookSecret,
  webhookUrl,
}: {
  initialGateway: GatewayType
  maskedApiKey: string | null
  maskedWebhookSecret: string | null
  webhookUrl: string
}) {
  const router = useRouter()
  const toast = useToast()
  const [gatewayType, setGatewayType] = useState<GatewayType>(initialGateway)
  const [apiKey, setApiKey] = useState('')
  const [webhookSecret, setWebhookSecret] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const gatewayInfo = GATEWAYS.find((g) => g.id === gatewayType)!
  const sameGatewayAsSaved = gatewayType === initialGateway

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const res = await fetch('/api/dashboard/payment-gateway', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ gatewayType, apiKey, webhookSecret }),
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
      <h2 className="text-base font-semibold text-gray-900">Gateway de pagamento</h2>

      <div className="flex gap-2">
        {GATEWAYS.map((g) => (
          <button
            key={g.id}
            type="button"
            onClick={() => setGatewayType(g.id)}
            className={`flex-1 flex items-center justify-center gap-2 text-sm font-medium px-3 py-2 rounded-lg border transition-colors ${
              gatewayType === g.id
                ? 'border-indigo-300 bg-indigo-50 text-indigo-700'
                : 'border-gray-200 text-gray-600 hover:bg-gray-50'
            }`}
          >
            <GatewayIcon letter={g.iconLetter} color={g.iconColor} />
            {g.label}
          </button>
        ))}
      </div>

      <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
        <p className="text-sm font-medium text-gray-700 mb-1 flex items-center gap-2">
          <GatewayIcon letter={gatewayInfo.iconLetter} color={gatewayInfo.iconColor} />
          URL do webhook — {gatewayInfo.label}
        </p>
        <code className="block bg-white border border-gray-200 rounded-lg px-3 py-2 text-xs text-gray-700 break-all mt-2">
          {webhookUrl}
        </code>
        <p className="text-xs text-gray-500 mt-2">{WEBHOOK_INSTRUCTIONS[gatewayType]}</p>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          API Key {sameGatewayAsSaved && maskedApiKey && (
            <span className="text-gray-400 font-normal">— atual: {maskedApiKey}</span>
          )}
        </label>
        <input
          type="password"
          value={apiKey}
          onChange={(e) => setApiKey(e.target.value)}
          placeholder={sameGatewayAsSaved && maskedApiKey ? 'Deixe em branco para manter a atual' : gatewayInfo.apiKeyHint}
          required={!(sameGatewayAsSaved && maskedApiKey)}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
        <p className="text-xs text-gray-400 mt-1">
          {gatewayType === 'asaas' && 'Encontre em: Asaas → Integrações → Chave de API.'}
          {gatewayType === 'iugu' && 'Encontre em: Iugu → Configurações → API e Chaves.'}
          {gatewayType === 'pagarme' && 'Encontre em: Pagar.me → Configurações → Chaves de API (use a Secret Key).'}
        </p>
      </div>

      {gatewayInfo.needsWebhookSecret && (
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Segredo do webhook {sameGatewayAsSaved && maskedWebhookSecret && (
              <span className="text-gray-400 font-normal">— atual: {maskedWebhookSecret}</span>
            )}
          </label>
          <input
            type="password"
            value={webhookSecret}
            onChange={(e) => setWebhookSecret(e.target.value)}
            placeholder={
              sameGatewayAsSaved && maskedWebhookSecret ? 'Deixe em branco para manter o atual' : 'Crie um token qualquer'
            }
            required={!(sameGatewayAsSaved && maskedWebhookSecret)}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <p className="text-xs text-gray-400 mt-1">
            {gatewayType === 'asaas' &&
              'Invente um token e cadastre o mesmo valor no webhook do Asaas, em "Token de autenticação".'}
            {gatewayType === 'pagarme' &&
              'Invente um segredo e cadastre o mesmo valor ao criar o webhook na Pagar.me — ele assina os eventos com esse segredo.'}
          </p>
        </div>
      )}

      {gatewayType === 'iugu' && (
        <div className="bg-blue-50 border border-blue-100 text-blue-700 text-xs rounded-lg px-3 py-2.5">
          A Iugu não exige um segredo de webhook separado — a autenticidade de cada pagamento é
          confirmada automaticamente com a própria API Key acima.
        </div>
      )}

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
