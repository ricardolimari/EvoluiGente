-- ============================================================
-- Permite ao gestor sincronizar o nome da empresa (companies.name)
-- com o "Nome da plataforma" (brand_configs.platform_name) que ele
-- edita em Configurações — hoje esses campos são independentes,
-- causando confusão no painel do Super Admin.
--
-- Restrito à coluna "name" via GRANT column-level: mesmo que
-- alguém tente forjar uma requisição alterando plan/max_users/
-- active, o Postgres bloqueia no nível de permissão da coluna,
-- independente do RLS.
-- ============================================================

REVOKE UPDATE ON public.companies FROM authenticated;
GRANT UPDATE (name) ON public.companies TO authenticated;

DROP POLICY IF EXISTS "managers_update_own_company_name" ON public.companies;
CREATE POLICY "managers_update_own_company_name"
ON public.companies FOR UPDATE
USING (
  id = public.auth_user_company_id()
  AND public.auth_user_role() IN ('admin', 'manager')
)
WITH CHECK (
  id = public.auth_user_company_id()
  AND public.auth_user_role() IN ('admin', 'manager')
);
