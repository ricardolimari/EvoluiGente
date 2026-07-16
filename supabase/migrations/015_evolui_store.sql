-- ============================================================
-- EVOLUI STORE — venda pública de trilhas para clientes externos
-- ============================================================
-- Pagamento processado SEMPRE com o gateway da PRÓPRIA EMPRESA
-- CLIENTE (credenciais dela, dinheiro cai na conta dela). O
-- EvoluiGente nunca intermedeia o pagamento — só orquestra o
-- checkout e libera acesso via webhook.
-- ============================================================

-- ------------------------------------------------------------
-- USERS: novo role "external" (comprador externo, sem vínculo
-- empregatício com nenhuma empresa)
-- ------------------------------------------------------------
ALTER TABLE public.users ALTER COLUMN company_id DROP NOT NULL;

ALTER TABLE public.users DROP CONSTRAINT role_check;
ALTER TABLE public.users ADD CONSTRAINT role_check
  CHECK (role IN ('admin', 'manager', 'collaborator', 'external'));

ALTER TABLE public.users ADD CONSTRAINT external_company_id_check
  CHECK (
    (role = 'external' AND company_id IS NULL)
    OR (role != 'external' AND company_id IS NOT NULL)
  );

-- ------------------------------------------------------------
-- TRAILS: campos de venda pública
-- ------------------------------------------------------------
ALTER TABLE public.trails ADD COLUMN IF NOT EXISTS is_public_for_sale BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE public.trails ADD COLUMN IF NOT EXISTS price_cents INT;
ALTER TABLE public.trails ADD COLUMN IF NOT EXISTS currency TEXT NOT NULL DEFAULT 'BRL';
ALTER TABLE public.trails ADD COLUMN IF NOT EXISTS slug TEXT UNIQUE;

ALTER TABLE public.trails ADD CONSTRAINT trails_for_sale_requires_price_slug CHECK (
  is_public_for_sale = false
  OR (slug IS NOT NULL AND price_cents IS NOT NULL AND price_cents > 0)
);

-- ------------------------------------------------------------
-- COMPANY_PAYMENT_GATEWAYS: cada empresa configura a própria
-- conta de gateway (ex: Asaas). Credenciais e segredo do webhook
-- ficam encriptados (AES-256-GCM, lib/crypto.ts) — só o servidor
-- consegue decifrar, nunca vai em texto puro pro cliente.
-- ------------------------------------------------------------
-- v1: uma linha por empresa (um gateway configurado de cada vez). Dá pra
-- evoluir pra UNIQUE(company_id, gateway_type) quando suportar múltiplos
-- gateways simultâneos por empresa.
CREATE TABLE public.company_payment_gateways (
  id                       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id               UUID NOT NULL UNIQUE REFERENCES public.companies(id) ON DELETE CASCADE,
  gateway_type             TEXT NOT NULL CHECK (gateway_type IN ('asaas')),
  credentials              JSONB NOT NULL,        -- { "ciphertext": "..." }
  webhook_secret_encrypted TEXT NOT NULL,
  active                   BOOLEAN NOT NULL DEFAULT true,
  created_at               TIMESTAMPTZ DEFAULT NOW(),
  updated_at               TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.company_payment_gateways ENABLE ROW LEVEL SECURITY;

CREATE TRIGGER update_company_payment_gateways_updated_at BEFORE UPDATE ON public.company_payment_gateways
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ------------------------------------------------------------
-- EXTERNAL_CUSTOMERS: comprador externo (pessoa fora da empresa)
-- ------------------------------------------------------------
CREATE TABLE public.external_customers (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id  UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  email         TEXT NOT NULL,
  name          TEXT NOT NULL,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.external_customers ENABLE ROW LEVEL SECURITY;

-- ------------------------------------------------------------
-- EXTERNAL_PURCHASES: registro da compra + referência da
-- cobrança no gateway da empresa (nunca no meu)
-- ------------------------------------------------------------
CREATE TABLE public.external_purchases (
  id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  external_customer_id    UUID NOT NULL REFERENCES public.external_customers(id) ON DELETE CASCADE,
  trail_id                UUID NOT NULL REFERENCES public.trails(id),
  company_id              UUID NOT NULL REFERENCES public.companies(id),
  gateway_transaction_id  TEXT NOT NULL,
  status                  TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'refunded')),
  paid_at                 TIMESTAMPTZ,
  created_at              TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (company_id, gateway_transaction_id)
);

ALTER TABLE public.external_purchases ENABLE ROW LEVEL SECURITY;

CREATE INDEX idx_external_purchases_company_paid_at ON public.external_purchases (company_id, paid_at);

-- ------------------------------------------------------------
-- FUNÇÃO: usuário externo comprou (e pagou) esta trilha?
-- SECURITY DEFINER — mesmo padrão de auth_user_company_id/role
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.auth_user_purchased_trail(p_trail_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.external_purchases ep
    JOIN public.external_customers ec ON ec.id = ep.external_customer_id
    WHERE ep.trail_id = p_trail_id
      AND ep.status = 'paid'
      AND ec.auth_user_id = auth.uid()
  );
$$;

-- ------------------------------------------------------------
-- RLS — TRAILS: vitrine pública (sem login) + comprador externo
-- ------------------------------------------------------------
DROP POLICY IF EXISTS "public_sees_trails_for_sale" ON public.trails;
CREATE POLICY "public_sees_trails_for_sale"
ON public.trails FOR SELECT
TO anon, authenticated
USING (is_public_for_sale = true AND status = 'published');

-- ------------------------------------------------------------
-- RLS — MODULES / PILLS / QUIZ_QUESTIONS: comprador externo só
-- lê conteúdo de trilha que ele efetivamente pagou
-- ------------------------------------------------------------
DROP POLICY IF EXISTS "external_sees_purchased_modules" ON public.modules;
CREATE POLICY "external_sees_purchased_modules"
ON public.modules FOR SELECT
USING (public.auth_user_purchased_trail(trail_id));

DROP POLICY IF EXISTS "external_sees_purchased_pills" ON public.pills;
CREATE POLICY "external_sees_purchased_pills"
ON public.pills FOR SELECT
USING (
  module_id IN (
    SELECT m.id FROM public.modules m
    WHERE public.auth_user_purchased_trail(m.trail_id)
  )
);

DROP POLICY IF EXISTS "external_sees_purchased_quiz" ON public.quiz_questions;
CREATE POLICY "external_sees_purchased_quiz"
ON public.quiz_questions FOR SELECT
USING (
  pill_id IN (
    SELECT p.id FROM public.pills p
    JOIN public.modules m ON m.id = p.module_id
    WHERE public.auth_user_purchased_trail(m.trail_id)
  )
);

-- ------------------------------------------------------------
-- RLS — COMPANY_PAYMENT_GATEWAYS: só o gestor da própria empresa
-- (nunca outra empresa, nunca collaborator/external)
-- ------------------------------------------------------------
DROP POLICY IF EXISTS "managers_manage_own_gateway" ON public.company_payment_gateways;
CREATE POLICY "managers_manage_own_gateway"
ON public.company_payment_gateways FOR ALL
USING (
  company_id = public.auth_user_company_id()
  AND public.auth_user_role() = 'manager'
)
WITH CHECK (
  company_id = public.auth_user_company_id()
  AND public.auth_user_role() = 'manager'
);

-- ------------------------------------------------------------
-- RLS — EXTERNAL_CUSTOMERS / EXTERNAL_PURCHASES: cada um só lê
-- os próprios registros. Escrita só via service_role (webhook).
-- ------------------------------------------------------------
DROP POLICY IF EXISTS "external_sees_own_customer_row" ON public.external_customers;
CREATE POLICY "external_sees_own_customer_row"
ON public.external_customers FOR SELECT
USING (auth_user_id = auth.uid());

DROP POLICY IF EXISTS "external_sees_own_purchases" ON public.external_purchases;
CREATE POLICY "external_sees_own_purchases"
ON public.external_purchases FOR SELECT
USING (
  external_customer_id IN (
    SELECT id FROM public.external_customers WHERE auth_user_id = auth.uid()
  )
);
