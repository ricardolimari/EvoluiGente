import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { decrypt } from '@/lib/crypto'
import { PaymentGatewayForm } from '@/components/dashboard/PaymentGatewayForm'
import type { GatewayType } from '@/lib/types'

function maskSecret(plaintext: string): string {
  if (plaintext.length <= 4) return '••••'
  return `••••${plaintext.slice(-4)}`
}

export default async function PagamentosPage() {
  const user = await getCurrentUser()
  if (!user || user.role !== 'manager') redirect('/dashboard')

  const supabase = await createClient()
  const { data: gateway } = await supabase
    .from('company_payment_gateways')
    .select('gateway_type, credentials, webhook_secret_encrypted, active')
    .eq('company_id', user.company_id!)
    .maybeSingle()

  let maskedApiKey: string | null = null
  let maskedWebhookSecret: string | null = null

  if (gateway) {
    try {
      const credentials = JSON.parse(decrypt(gateway.credentials.ciphertext)) as { apiKey: string }
      maskedApiKey = maskSecret(credentials.apiKey)
      if (gateway.webhook_secret_encrypted) {
        maskedWebhookSecret = maskSecret(decrypt(gateway.webhook_secret_encrypted))
      }
    } catch {
      // credenciais corrompidas ou chave de criptografia trocada — trata como não configurado
    }
  }

  const initialGateway: GatewayType = (gateway?.gateway_type as GatewayType) ?? 'asaas'
  const webhookUrl = `${process.env.NEXT_PUBLIC_APP_URL ?? 'https://evoluigente.vercel.app'}/api/webhooks/external-sales/${user.company_id}`

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold text-gray-900">Pagamentos — Evolui Store</h1>
      <p className="text-gray-500 mt-1">
        Configure sua própria conta Asaas, Iugu ou Pagar.me para vender trilhas ao público. O dinheiro cai
        direto na sua conta — o EvoluiGente nunca intermedia o pagamento.
      </p>

      <div className="mt-6 bg-white rounded-xl border border-gray-100 p-6">
        <p className="text-sm font-medium text-gray-700 mb-1">URL do webhook</p>
        <p className="text-xs text-gray-500 mb-2">
          Cadastre essa URL no painel do seu gateway (Asaas: Integrações → Webhooks. Iugu: Configurações →
          Integrações → Gatilhos. Pagar.me: Configurações → Webhooks).
        </p>
        <code className="block bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-xs text-gray-700 break-all">
          {webhookUrl}
        </code>
      </div>

      <div className="mt-6">
        <PaymentGatewayForm
          initialGateway={initialGateway}
          maskedApiKey={maskedApiKey}
          maskedWebhookSecret={maskedWebhookSecret}
        />
      </div>
    </div>
  )
}
