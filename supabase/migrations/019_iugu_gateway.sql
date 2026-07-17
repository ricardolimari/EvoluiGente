-- ============================================================
-- Suporte ao gateway Iugu na Evolui Store
-- ============================================================
-- A Iugu nao usa um "segredo de webhook" separado como o Asaas —
-- a autenticidade do evento e confirmada re-consultando a propria
-- API da Iugu (GET /v1/invoices/{id}) com a API Key da empresa,
-- em vez de comparar um token no header. Por isso essa coluna
-- passa a ser opcional.
-- ============================================================

ALTER TABLE public.company_payment_gateways ALTER COLUMN webhook_secret_encrypted DROP NOT NULL;

ALTER TABLE public.company_payment_gateways DROP CONSTRAINT company_payment_gateways_gateway_type_check;
ALTER TABLE public.company_payment_gateways
  ADD CONSTRAINT company_payment_gateways_gateway_type_check
  CHECK (gateway_type IN ('asaas', 'iugu'));
