import type { PaymentGateway, CreateChargeParams, CreateChargeResult, WebhookSecrets, ResolvedWebhookEvent } from './types'

const IUGU_BASE_URL = 'https://api.iugu.com/v1'

function basicAuthHeader(apiToken: string): string {
  // A Iugu autentica via HTTP Basic Auth: API Token como usuário, senha vazia
  return `Basic ${Buffer.from(`${apiToken}:`).toString('base64')}`
}

type IuguCustomVariable = { name: string; value: string }
type IuguInvoice = {
  id: string
  status: string
  secure_url: string
  custom_variables?: IuguCustomVariable[]
}

export const iuguGateway: PaymentGateway = {
  async createCharge(params: CreateChargeParams): Promise<CreateChargeResult> {
    const apiToken = params.credentials.apiKey
    if (!apiToken) throw new Error('Credencial "apiKey" ausente para o gateway Iugu.')

    const dueDate = new Date()
    dueDate.setDate(dueDate.getDate() + 3)

    const res = await fetch(`${IUGU_BASE_URL}/invoices`, {
      method: 'POST',
      headers: { Authorization: basicAuthHeader(apiToken), 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: params.customerEmail,
        due_date: dueDate.toISOString().slice(0, 10),
        // Fatura (não Cobrança Direta) é o único endpoint da Iugu que cobre
        // cartão + boleto + Pix ao mesmo tempo, deixando o comprador escolher
        payable_with: ['credit_card', 'bank_slip', 'pix'],
        items: [{ description: params.description, quantity: 1, price_cents: params.amountCents }],
        // A Iugu exige nome + cpf_cnpj do pagador para métodos como Pix
        payer: { name: params.customerName, cpf_cnpj: params.customerDocument },
        // "external_reference" da Iugu tem limite de 60 caracteres — usamos
        // custom_variables (sem esse limite) pra guardar a referência completa
        custom_variables: [{ name: 'external_reference', value: params.externalReference }],
      }),
    })

    const data = (await res.json()) as IuguInvoice & { errors?: unknown }
    if (!res.ok || !data?.id) {
      throw new Error(typeof data?.errors === 'string' ? data.errors : 'Erro ao criar fatura na Iugu.')
    }

    return { transactionId: data.id, paymentUrl: data.secure_url }
  },

  async resolveWebhookEvent(
    rawBody: string,
    _headers: Headers,
    secrets: WebhookSecrets
  ): Promise<ResolvedWebhookEvent | null> {
    const apiToken = secrets.credentials.apiKey
    if (!apiToken) return null

    // A Iugu envia o webhook como application/x-www-form-urlencoded
    const params = new URLSearchParams(rawBody)
    const invoiceId = params.get('data[id]')
    if (!invoiceId) return null

    // A Iugu não assina o payload do webhook — a autenticidade é confirmada
    // re-consultando a própria API com a API Key da empresa. Se a fatura não
    // existir ou a chave estiver errada, essa chamada falha e tratamos como inválido.
    const res = await fetch(`${IUGU_BASE_URL}/invoices/${invoiceId}`, {
      headers: { Authorization: basicAuthHeader(apiToken) },
    })
    if (!res.ok) return null

    const invoice = (await res.json()) as IuguInvoice
    if (!invoice?.id) return null

    const externalReference =
      invoice.custom_variables?.find((v) => v.name === 'external_reference')?.value ?? null

    let status: ResolvedWebhookEvent['status'] = 'other'
    if (invoice.status === 'paid') status = 'paid'
    else if (invoice.status === 'refunded' || invoice.status === 'chargeback') status = 'refunded'

    return { transactionId: invoice.id, status, externalReference }
  },
}
