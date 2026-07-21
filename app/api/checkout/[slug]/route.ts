import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { decrypt } from '@/lib/crypto'
import { getGateway } from '@/lib/gateways'
import type { GatewayType } from '@/lib/types'

export async function POST(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params
  const body = await request.json().catch(() => null)
  const name = (body?.name ?? '').trim()
  const email = (body?.email ?? '').trim().toLowerCase()
  const document = (body?.document ?? '').replace(/\D/g, '')

  if (!name || !email) {
    return NextResponse.json({ error: 'Preencha nome e e-mail.' }, { status: 400 })
  }
  if (document.length !== 11 && document.length !== 14) {
    return NextResponse.json({ error: 'Informe um CPF ou CNPJ válido.' }, { status: 400 })
  }

  const admin = createAdminClient()

  const { data: trail } = await admin
    .from('trails')
    .select('id, title, price_cents, company_id, companies(slug)')
    .eq('slug', slug)
    .eq('is_public_for_sale', true)
    .eq('status', 'published')
    .maybeSingle()

  if (!trail || !trail.price_cents) {
    return NextResponse.json({ error: 'Curso não encontrado ou indisponível para compra.' }, { status: 404 })
  }

  const companySlug = (trail as unknown as { companies: { slug: string } | null }).companies?.slug

  const { data: gatewayConfig } = await admin
    .from('company_payment_gateways')
    .select('gateway_type, credentials')
    .eq('company_id', trail.company_id)
    .eq('active', true)
    .maybeSingle()

  if (!gatewayConfig) {
    return NextResponse.json(
      { error: 'Esta empresa ainda não configurou um meio de pagamento.' },
      { status: 503 }
    )
  }

  try {
    const credentials = JSON.parse(decrypt(gatewayConfig.credentials.ciphertext)) as Record<string, string>
    const gateway = getGateway(gatewayConfig.gateway_type as GatewayType)

    // "::" separa trailId, email e nome — o webhook usa isso pra reconstruir a
    // compra sem precisar criar conta/registro antes do pagamento ser confirmado
    const externalReference = `${trail.id}::${email}::${encodeURIComponent(name)}`

    // Só a Stripe usa isso (exige URL de retorno na criação da cobrança) —
    // manda o comprador de volta pra própria página do curso.
    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'https://evoluigente.com.br'
    const successUrl = companySlug ? `${appUrl}/${companySlug}/cursos/${slug}` : undefined

    const { paymentUrl } = await gateway.createCharge({
      credentials,
      amountCents: trail.price_cents,
      description: `Acesso — ${trail.title}`,
      customerName: name,
      customerEmail: email,
      customerDocument: document,
      externalReference,
      successUrl,
    })

    return NextResponse.json({ paymentUrl })
  } catch (err) {
    console.error('Erro ao criar cobrança:', err)
    return NextResponse.json({ error: 'Erro ao iniciar o pagamento. Tente novamente.' }, { status: 500 })
  }
}
