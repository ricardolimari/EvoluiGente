import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { encrypt } from '@/lib/crypto'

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
  const apiKeyInput = (body?.apiKey ?? '').trim()
  const webhookSecretInput = (body?.webhookSecret ?? '').trim()

  const admin = createAdminClient()

  // Campo em branco = mantém o valor já salvo (o form não reexibe o segredo em texto puro)
  const { data: existing } = await admin
    .from('company_payment_gateways')
    .select('credentials, webhook_secret_encrypted')
    .eq('company_id', caller.company_id)
    .maybeSingle()

  if ((!apiKeyInput && !existing) || (!webhookSecretInput && !existing)) {
    return NextResponse.json({ error: 'Preencha a API Key e o segredo do webhook.' }, { status: 400 })
  }

  const credentials = apiKeyInput
    ? { ciphertext: encrypt(JSON.stringify({ apiKey: apiKeyInput })) }
    : existing!.credentials

  const webhookSecretEncrypted = webhookSecretInput
    ? encrypt(webhookSecretInput)
    : existing!.webhook_secret_encrypted

  const { error } = await admin.from('company_payment_gateways').upsert(
    {
      company_id: caller.company_id,
      gateway_type: 'asaas',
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
