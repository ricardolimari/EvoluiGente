/**
 * Contrato comum a qualquer gateway de pagamento suportado pela Evolui Store.
 * Cada empresa cliente configura suas PRÓPRIAS credenciais (lib/crypto.ts) —
 * o EvoluiGente nunca processa o pagamento com conta própria.
 */
export interface CreateChargeParams {
  credentials: Record<string, string>
  amountCents: number
  description: string
  customerName: string
  customerEmail: string
  /** CPF ou CNPJ do comprador, somente dígitos — exigido pelos gateways para emitir a cobrança/NF. */
  customerDocument: string
  /** Usado para correlacionar o webhook de volta com a compra (trailId + email, etc). */
  externalReference: string
  /** Para onde o comprador volta após pagar — só a Stripe exige isso na criação da cobrança. */
  successUrl?: string
}

export interface CreateChargeResult {
  /** ID da cobrança no gateway da empresa — vira gateway_transaction_id em external_purchases. */
  transactionId: string
  /** URL de checkout hospedada pelo gateway, para onde o comprador é redirecionado. */
  paymentUrl: string
}

export interface ResolvedWebhookEvent {
  transactionId: string
  status: 'paid' | 'refunded' | 'other'
  externalReference: string | null
}

export interface WebhookSecrets {
  /** Segredo/token configurado no cadastro do webhook (nem todo gateway usa — ex: Iugu não usa). */
  webhookSecret: string | null
  /** Credenciais completas da empresa (ex: API Key) — alguns gateways confirmam autenticidade
   * re-consultando a própria API em vez de comparar um token no header. */
  credentials: Record<string, string>
}

export interface PaymentGateway {
  createCharge(params: CreateChargeParams): Promise<CreateChargeResult>
  /**
   * Valida a autenticidade do webhook E extrai o evento normalizado numa única chamada —
   * não dá pra sempre separar as duas etapas (a Iugu, por exemplo, só confirma autenticidade
   * re-consultando a API, e essa mesma consulta já traz o status confiável).
   * Retorna null se o evento não for autêntico ou não for reconhecido.
   */
  resolveWebhookEvent(
    rawBody: string,
    headers: Headers,
    secrets: WebhookSecrets
  ): Promise<ResolvedWebhookEvent | null>
}
