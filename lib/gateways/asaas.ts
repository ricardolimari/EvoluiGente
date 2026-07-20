import { timingSafeEqual } from 'crypto'
import type { PaymentGateway, CreateChargeParams, CreateChargeResult, WebhookSecrets, ResolvedWebhookEvent } from './types'

const ASAAS_BASE_URL = 'https://api.asaas.com/v3'

async function findOrCreateCustomer(
  apiKey: string,
  name: string,
  email: string,
  cpfCnpj: string
): Promise<string> {
  const searchRes = await fetch(`${ASAAS_BASE_URL}/customers?email=${encodeURIComponent(email)}`, {
    headers: { access_token: apiKey },
  })
  const searchData = await searchRes.json()
  const existingId = searchData?.data?.[0]?.id
  if (existingId) {
    // Cliente pode ter sido criado antes de exigirmos CPF/CNPJ — garante que está preenchido,
    // já que o Asaas recusa a cobrança se o cliente não tiver documento cadastrado.
    await fetch(`${ASAAS_BASE_URL}/customers/${existingId}`, {
      method: 'PUT',
      headers: { access_token: apiKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ cpfCnpj }),
    })
    return existingId
  }

  const createRes = await fetch(`${ASAAS_BASE_URL}/customers`, {
    method: 'POST',
    headers: { access_token: apiKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, email, cpfCnpj }),
  })
  const created = await createRes.json()
  if (!created?.id) throw new Error('Erro ao criar cliente no Asaas.')
  return created.id
}

export const asaasGateway: PaymentGateway = {
  async createCharge(params: CreateChargeParams): Promise<CreateChargeResult> {
    const apiKey = params.credentials.apiKey
    if (!apiKey) throw new Error('Credencial "apiKey" ausente para o gateway Asaas.')

    const customerId = await findOrCreateCustomer(
      apiKey,
      params.customerName,
      params.customerEmail,
      params.customerDocument
    )

    const dueDate = new Date()
    dueDate.setDate(dueDate.getDate() + 3)

    const res = await fetch(`${ASAAS_BASE_URL}/payments`, {
      method: 'POST',
      headers: { access_token: apiKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customer: customerId,
        billingType: 'UNDEFINED', // comprador escolhe Pix, boleto ou cartão no checkout do Asaas
        value: params.amountCents / 100,
        dueDate: dueDate.toISOString().slice(0, 10),
        description: params.description,
        externalReference: params.externalReference,
      }),
    })

    const data = await res.json()
    if (!res.ok || !data?.id) {
      throw new Error(data?.errors?.[0]?.description ?? 'Erro ao criar cobrança no Asaas.')
    }

    return { transactionId: data.id, paymentUrl: data.invoiceUrl }
  },

  async resolveWebhookEvent(
    rawBody: string,
    headers: Headers,
    secrets: WebhookSecrets
  ): Promise<ResolvedWebhookEvent | null> {
    // O Asaas envia de volta o token configurado no cadastro do webhook nesse header
    const token = headers.get('asaas-access-token')
    if (!token || !secrets.webhookSecret) return null

    const tokenBuf = Buffer.from(token)
    const secretBuf = Buffer.from(secrets.webhookSecret)
    if (tokenBuf.length !== secretBuf.length || !timingSafeEqual(tokenBuf, secretBuf)) {
      return null
    }

    const body = JSON.parse(rawBody) as { event?: string; payment?: { id?: string; externalReference?: string } }
    const transactionId = body.payment?.id
    if (!transactionId) return null

    const externalReference = body.payment?.externalReference ?? null

    if (body.event === 'PAYMENT_CONFIRMED' || body.event === 'PAYMENT_RECEIVED') {
      return { transactionId, status: 'paid', externalReference }
    }
    if (body.event === 'PAYMENT_REFUNDED') {
      return { transactionId, status: 'refunded', externalReference }
    }
    return { transactionId, status: 'other', externalReference }
  },
}
