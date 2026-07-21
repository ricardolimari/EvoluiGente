-- ============================================================
-- Suporte ao gateway Stripe na Evolui Store
-- ============================================================

ALTER TABLE public.company_payment_gateways DROP CONSTRAINT company_payment_gateways_gateway_type_check;
ALTER TABLE public.company_payment_gateways
  ADD CONSTRAINT company_payment_gateways_gateway_type_check
  CHECK (gateway_type IN ('asaas', 'iugu', 'pagarme', 'stripe'));
