import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { encrypt } from '@/lib/crypto'
import type { GatewayType } from '@/lib/types'

const VALID_GATEWAYS: GatewayType[] = ['asaas', 'iugu', 'pagarme', 'stripe']

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 })

  const { data: caller } = await supabase
    .from('users')
    .select('role, company_id')
    .eq('id', user.id)
    .single()

  // Só o gestor da própria empresa configura o gateway dela (nunca o admin da plataforma)
  if (!caller || caller.role !== 'manager' || !caller.company_id) {
    return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 })
  }

  const body = await request.json().catch(() => null)
  const gatewayType = body?.gatewayType as GatewayType | undefined
  const apiKeyInput = (body?.apiKey ?? '').trim()
  const webhookSecretInput = (body?.webhookSecret ?? '').trim()

  if (!gatewayType || !VALID_GATEWAYS.includes(gatewayType)) {
    return NextResponse.json({ error: 'Gateway inválido.' }, { status: 400 })
  }

  // A Iugu não usa segredo de webhook — a autenticidade é confirmada re-consultando a API dela
  const needsWebhookSecret = gatewayType === 'asaas' || gatewayType === 'pagarme' || gatewayType === 'stripe'

  const admin = createAdminClient()

  // Campo em branco = mantém o valor já salvo (o form não reexibe o segredo em texto puro)
  const { data: existing } = await admin
    .from('company_payment_gateways')
    .select('gateway_type, credentials, webhook_secret_encrypted')
    .eq('company_id', caller.company_id)
    .maybeSingle()

  const sameGateway = existing?.gateway_type === gatewayType

  if (!apiKeyInput && !(sameGateway && existing)) {
    return NextResponse.json({ error: 'Preencha a API Key.' }, { status: 400 })
  }
  if (needsWebhookSecret && !webhookSecretInput && !(sameGateway && existing?.webhook_secret_encrypted)) {
    return NextResponse.json({ error: 'Preencha o segredo do webhook.' }, { status: 400 })
  }

  const credentials = apiKeyInput
    ? { ciphertext: encrypt(JSON.stringify({ apiKey: apiKeyInput })) }
    : existing!.credentials

  const webhookSecretEncrypted = !needsWebhookSecret
    ? null
    : webhookSecretInput
      ? encrypt(webhookSecretInput)
      : (sameGateway ? existing?.webhook_secret_encrypted ?? null : null)

  const { error } = await admin.from('company_payment_gateways').upsert(
    {
      company_id: caller.company_id,
      gateway_type: gatewayType,
      credentials,
      webhook_secret_encrypted: webhookSecretEncrypted,
      active: true,
    },
    { onConflict: 'company_id' }
  )

  if (error) {
    console.error('Erro ao salvar gateway:', error)
    return NextResponse.json({ error: 'Erro ao salvar configuração.' }, { status: 500 })
  }

  return NextResponse.json({ ok: true })
}
