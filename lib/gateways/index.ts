import type { GatewayType } from '@/lib/types'
import type { PaymentGateway } from './types'
import { asaasGateway } from './asaas'

const GATEWAYS: Record<GatewayType, PaymentGateway> = {
  asaas: asaasGateway,
}

export function getGateway(type: GatewayType): PaymentGateway {
  const gateway = GATEWAYS[type]
  if (!gateway) throw new Error(`Gateway não suportado: ${type}`)
  return gateway
}

export type { PaymentGateway, CreateChargeParams, CreateChargeResult } from './types'
