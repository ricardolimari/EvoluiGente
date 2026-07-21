import type { GatewayType } from '@/lib/types'
import type { PaymentGateway } from './types'
import { asaasGateway } from './asaas'
import { iuguGateway } from './iugu'
import { pagarmeGateway } from './pagarme'
import { stripeGateway } from './stripe'

const GATEWAYS: Record<GatewayType, PaymentGateway> = {
  asaas: asaasGateway,
  iugu: iuguGateway,
  pagarme: pagarmeGateway,
  stripe: stripeGateway,
}

export function getGateway(type: GatewayType): PaymentGateway {
  const gateway = GATEWAYS[type]
  if (!gateway) throw new Error(`Gateway não suportado: ${type}`)
  return gateway
}

export type { PaymentGateway, CreateChargeParams, CreateChargeResult, ResolvedWebhookEvent, WebhookSecrets } from './types'
