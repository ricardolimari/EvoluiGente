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
  /** Usado para correlacionar o webhook de volta com a compra (trailId + email, etc). */
  externalReference: string
}

export interface CreateChargeResult {
  /** ID da cobrança no gateway da empresa — vira gateway_transaction_id em external_purchases. */
  transactionId: string
  /** URL de checkout hospedada pelo gateway, para onde o comprador é redirecionado. */
  paymentUrl: string
}

export interface PaymentGateway {
  createCharge(params: CreateChargeParams): Promise<CreateChargeResult>
  /** Valida a assinatura/token do webhook recebido antes de processar o evento. */
  verifyWebhookSignature(rawBody: string, headers: Headers, webhookSecret: string): boolean
  /** Extrai o status normalizado do payload do webhook (paid | refunded | outro = ignorar). */
  parseWebhookEvent(payload: unknown): {
    transactionId: string
    status: 'paid' | 'refunded' | 'other'
    externalReference: string | null
  } | null
}
