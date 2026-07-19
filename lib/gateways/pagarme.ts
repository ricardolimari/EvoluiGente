import { createHmac, timingSafeEqual } from 'crypto'
import type { PaymentGateway, CreateChargeParams, CreateChargeResult, WebhookSecrets, ResolvedWebhookEvent } from './types'

const PAGARME_BASE_URL = 'https://api.pagar.me/core/v5'

function basicAuthHeader(secretKey: string): string {
  // A Pagar.me autentica via HTTP Basic Auth: Secret Key como usuário, senha vazia
  return `Basic ${Buffer.from(`${secretKey}:`).toString('base64')}`
}

type PagarmePaymentLink = { id: string; url: string }

export const pagarmeGateway: PaymentGateway = {
  async createCharge(params: CreateChargeParams): Promise<CreateChargeResult> {
    const secretKey = params.credentials.apiKey
    if (!secretKey) throw new Error('Credencial "apiKey" ausente para o gateway Pagar.me.')

    const res = await fetch(`${PAGARME_BASE_URL}/paymentlinks`, {
      method: 'POST',
      headers: { Authorization: basicAuthHeader(secretKey), 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'order',
        name: params.description.slice(0, 64),
        // Volta no campo "code" do pedido pago no webhook — é assim que
        // correlacionamos o evento com a compra, igual custom_variables na Iugu
        order_code: params.externalReference,
        payment_settings: {
          accepted_payment_methods: ['credit_card', 'boleto', 'pix'],
        },
        cart_settings: {
          items: [{ amount: params.amountCents, description: params.description, quantity: 1 }],
        },
        customer_settings: {
          customer: {
            name: params.customerName,
            email: params.customerEmail,
            type: params.customerDocument.length === 14 ? 'company' : 'individual',
            document: params.customerDocument,
          },
        },
      }),
    })

    const data = (await res.json()) as PagarmePaymentLink & { message?: string }
    if (!res.ok || !data?.id || !data?.url) {
      throw new Error(data?.message ?? 'Erro ao criar link de pagamento na Pagar.me.')
    }

    return { transactionId: data.id, paymentUrl: data.url }
  },

  async resolveWebhookEvent(
    rawBody: string,
    headers: Headers,
    secrets: WebhookSecrets
  ): Promise<ResolvedWebhookEvent | null> {
    if (!secrets.webhookSecret) return null

    const signatureHeader = headers.get('x-hub-signature-256')
    if (!signatureHeader) return null

    const expected = createHmac('sha256', secrets.webhookSecret).update(rawBody).digest('hex')
    const received = signatureHeader.replace(/^sha256=/, '')

    const expectedBuf = Buffer.from(expected, 'hex')
    const receivedBuf = Buffer.from(received, 'hex')
    if (expectedBuf.length !== receivedBuf.length || !timingSafeEqual(expectedBuf, receivedBuf)) {
      return null
    }

    const body = JSON.parse(rawBody) as {
      type?: string
      data?: { id?: string; code?: string; status?: string }
    }

    const transactionId = body.data?.id
    if (!transactionId) return null

    const externalReference = body.data?.code ?? null

    let status: ResolvedWebhookEvent['status'] = 'other'
    if (body.type === 'order.paid' || body.data?.status === 'paid') status = 'paid'
    else if (body.type === 'order.refunded' || body.data?.status === 'refunded' || body.data?.status === 'canceled') {
      status = 'refunded'
    }

    return { transactionId, status, externalReference }
  },
}
