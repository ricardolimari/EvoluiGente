import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { decrypt } from '@/lib/crypto'
import { getGateway } from '@/lib/gateways'
import { sendEmail } from '@/lib/resend'
import { externalPurchaseAccessEmail } from '@/lib/emailTemplates'
import { isRateLimited } from '@/lib/rateLimit'
import type { GatewayType } from '@/lib/types'

export async function POST(
  request: Request,
  { params }: { params: Promise<{ company_id: string }> }
) {
  const { company_id } = await params

  // Limite generoso (não deve bloquear retries legítimos do gateway,
  // só conter um flood de requisições forjadas contra esse endpoint)
  if (isRateLimited(`webhook:${company_id}`, 120, 60 * 1000)) {
    return NextResponse.json({ ok: true })
  }

  const rawBody = await request.text()

  const admin = createAdminClient()

  const { data: gatewayConfig } = await admin
    .from('company_payment_gateways')
    .select('gateway_type, credentials, webhook_secret_encrypted')
    .eq('company_id', company_id)
    .eq('active', true)
    .maybeSingle()

  if (!gatewayConfig) {
    return NextResponse.json({ error: 'Gateway não configurado.' }, { status: 404 })
  }

  const gateway = getGateway(gatewayConfig.gateway_type as GatewayType)
  const credentials = JSON.parse(decrypt(gatewayConfig.credentials.ciphertext)) as Record<string, string>
  const webhookSecret = gatewayConfig.webhook_secret_encrypted
    ? decrypt(gatewayConfig.webhook_secret_encrypted)
    : null

  // resolveWebhookEvent já cuida de validar autenticidade E extrair o evento —
  // algumas integrações (ex: Iugu) só confirmam autenticidade re-consultando a
  // própria API, então as duas etapas não dá pra separar de forma genérica.
  // Requisição não autêntica/irreconhecível: responde 200 sem detalhar o motivo
  // (evita vazar informação útil pra um atacante tentando forjar eventos).
  const event = await gateway.resolveWebhookEvent(rawBody, request.headers, { webhookSecret, credentials })

  if (!event || event.status !== 'paid' || !event.externalReference) {
    return NextResponse.json({ ok: true })
  }

  const [trailId, email, encodedName] = event.externalReference.split('::')
  const name = decodeURIComponent(encodedName ?? '')

  if (!trailId || !email) {
    return NextResponse.json({ ok: true })
  }

  // Idempotência: se já processamos esse gateway_transaction_id, não repete o trabalho
  const { data: existing } = await admin
    .from('external_purchases')
    .select('id, status')
    .eq('company_id', company_id)
    .eq('gateway_transaction_id', event.transactionId)
    .maybeSingle()

  if (existing?.status === 'paid') {
    return NextResponse.json({ ok: true })
  }

  // 1) Encontra ou cria o usuário no Auth
  let authUserId: string
  const { data: existingProfile } = await admin
    .from('users')
    .select('id')
    .eq('email', email)
    .maybeSingle()

  if (existingProfile) {
    authUserId = existingProfile.id
  } else {
    const { data: created, error: createError } = await admin.auth.admin.createUser({
      email,
      email_confirm: true,
    })
    if (createError || !created.user) {
      console.error('Erro ao criar usuário externo:', createError)
      return NextResponse.json({ error: 'Erro ao criar usuário.' }, { status: 500 })
    }
    authUserId = created.user.id

    await admin.from('users').insert({
      id: authUserId,
      company_id: null,
      full_name: name || email,
      email,
      role: 'external',
    })
  }

  // 2) Encontra ou cria o registro de cliente externo
  const { data: existingCustomer } = await admin
    .from('external_customers')
    .select('id')
    .eq('auth_user_id', authUserId)
    .maybeSingle()

  const externalCustomerId = existingCustomer?.id ?? (
    await admin
      .from('external_customers')
      .insert({ auth_user_id: authUserId, email, name: name || email })
      .select('id')
      .single()
  ).data?.id

  // 3) Matrícula (reaproveita enrollments/progress/certificates — mesmo fluxo do colaborador interno)
  const { data: existingEnrollment } = await admin
    .from('enrollments')
    .select('id')
    .eq('user_id', authUserId)
    .eq('trail_id', trailId)
    .maybeSingle()

  if (!existingEnrollment) {
    await admin.from('enrollments').insert({
      user_id: authUserId,
      trail_id: trailId,
      status: 'in_progress',
    })
  }

  // 4) Registra a compra como paga (idempotente via UNIQUE(company_id, gateway_transaction_id))
  await admin.from('external_purchases').upsert(
    {
      external_customer_id: externalCustomerId,
      trail_id: trailId,
      company_id,
      gateway_transaction_id: event.transactionId,
      status: 'paid',
      paid_at: new Date().toISOString(),
    },
    { onConflict: 'company_id,gateway_transaction_id' }
  )

  // 5) Envia e-mail de acesso (best-effort — não bloqueia a confirmação do webhook)
  try {
    const { data: trail } = await admin.from('trails').select('title').eq('id', trailId).single()
    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'https://evoluigente.com.br'

    const { data: link } = await admin.auth.admin.generateLink({
      type: 'recovery',
      email,
      options: { redirectTo: `${appUrl}/redefinir-senha` },
    })

    if (link.properties?.action_link) {
      await sendEmail({
        to: email,
        subject: `Acesso liberado — ${trail?.title ?? 'seu curso'}`,
        html: externalPurchaseAccessEmail({
          fullName: name || email,
          trailTitle: trail?.title ?? 'seu curso',
          accessUrl: link.properties.action_link,
        }),
      })
    }
  } catch (err) {
    console.error('Erro ao enviar e-mail de acesso externo:', err)
  }

  return NextResponse.json({ ok: true })
}
