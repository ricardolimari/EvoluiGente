import Stripe from 'stripe'
import type { PaymentGateway, CreateChargeParams, CreateChargeResult, WebhookSecrets, ResolvedWebhookEvent } from './types'

export const stripeGateway: PaymentGateway = {
  async createCharge(params: CreateChargeParams): Promise<CreateChargeResult> {
    const apiKey = params.credentials.apiKey
    if (!apiKey) throw new Error('Credencial "apiKey" ausente para o gateway Stripe.')

    const stripe = new Stripe(apiKey)

    // A Stripe exige uma URL de retorno na criação da sessão — os outros
    // gateways não têm esse requisito (o comprador só vê a própria página
    // hospedada deles). O checkout route sempre manda a URL da página do
    // curso; o fallback aqui é só uma rede de segurança.
    const returnUrl = params.successUrl ?? process.env.NEXT_PUBLIC_APP_URL ?? 'https://evoluigente.com.br'

    try {
      const session = await stripe.checkout.sessions.create({
        mode: 'payment',
        line_items: [
          {
            price_data: {
              currency: 'brl',
              product_data: { name: params.description },
              unit_amount: params.amountCents,
            },
            quantity: 1,
          },
        ],
        client_reference_id: params.externalReference,
        customer_email: params.customerEmail,
        success_url: returnUrl,
        cancel_url: returnUrl,
        // A própria página hospedada da Stripe pede o CPF/CNPJ do comprador
        // quando necessário (ex: boleto) — não precisamos mandar isso na criação.
        tax_id_collection: { enabled: true },
      })

      if (!session.url) throw new Error('Erro ao criar link de pagamento na Stripe.')

      return { transactionId: session.id, paymentUrl: session.url }
    } catch (err) {
      if (err instanceof Stripe.errors.StripeError) {
        throw new Error(err.message || 'Erro ao criar cobrança na Stripe.')
      }
      throw err
    }
  },

  async resolveWebhookEvent(
    rawBody: string,
    headers: Headers,
    secrets: WebhookSecrets
  ): Promise<ResolvedWebhookEvent | null> {
    if (!secrets.webhookSecret) return null

    const signature = headers.get('stripe-signature')
    if (!signature) return null

    const apiKey = secrets.credentials.apiKey
    if (!apiKey) return null

    const stripe = new Stripe(apiKey)

    let event: Stripe.Event
    try {
      // Nunca reimplementar a verificação de assinatura na mão — a própria
      // documentação da Stripe recomenda usar sempre o SDK oficial pra isso.
      event = await stripe.webhooks.constructEventAsync(rawBody, signature, secrets.webhookSecret)
    } catch {
      return null
    }

    // Boleto/Pix confirmam depois (evento assíncrono); cartão confirma na hora
    // junto com checkout.session.completed. Qualquer outro tipo de evento
    // (a Stripe manda várias dezenas por padrão) é ignorado aqui.
    if (event.type !== 'checkout.session.completed' && event.type !== 'checkout.session.async_payment_succeeded') {
      return null
    }

    const session = event.data.object as Stripe.Checkout.Session
    const transactionId = session.id
    const externalReference = session.client_reference_id ?? null

    const status: ResolvedWebhookEvent['status'] =
      event.type === 'checkout.session.async_payment_succeeded' || session.payment_status === 'paid'
        ? 'paid'
        : 'other'

    return { transactionId, status, externalReference }
  },
}
