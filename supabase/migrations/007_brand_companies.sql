-- ============================================================
-- White-Label: políticas para brand_configs e companies,
-- + bucket público "logos" para as marcas das empresas.
-- ============================================================

-- ------------------------------------------------------------
-- BRAND_CONFIGS
-- ------------------------------------------------------------
-- Qualquer usuário da empresa lê a marca (colaborador precisa pra renderizar)
DROP POLICY IF EXISTS "brand_select_company" ON public.brand_configs;
CREATE POLICY "brand_select_company"
ON public.brand_configs FOR SELECT
USING (company_id = public.auth_user_company_id());

-- Gestor/admin cria e edita a marca da própria empresa
DROP POLICY IF EXISTS "brand_insert_managers" ON public.brand_configs;
CREATE POLICY "brand_insert_managers"
ON public.brand_configs FOR INSERT
WITH CHECK (
  company_id = public.auth_user_company_id()
  AND public.auth_user_role() IN ('admin', 'manager')
);

DROP POLICY IF EXISTS "brand_update_managers" ON public.brand_configs;
CREATE POLICY "brand_update_managers"
ON public.brand_configs FOR UPDATE
USING (
  company_id = public.auth_user_company_id()
  AND public.auth_user_role() IN ('admin', 'manager')
);

-- ------------------------------------------------------------
-- COMPANIES
-- ------------------------------------------------------------
-- Usuário vê a própria empresa
DROP POLICY IF EXISTS "companies_select_own" ON public.companies;
CREATE POLICY "companies_select_own"
ON public.companies FOR SELECT
USING (id = public.auth_user_company_id());

-- Super admin gerencia todas as empresas (para o painel admin futuro)
DROP POLICY IF EXISTS "companies_admin_all" ON public.companies;
CREATE POLICY "companies_admin_all"
ON public.companies FOR ALL
USING (public.auth_user_role() = 'admin')
WITH CHECK (public.auth_user_role() = 'admin');

-- ------------------------------------------------------------
-- STORAGE: bucket público "logos"
-- ------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public)
VALUES ('logos', 'logos', true)
ON CONFLICT (id) DO NOTHING;

-- Upload/atualização/remoção: gestor/admin, só na pasta da própria empresa
DROP POLICY IF EXISTS "logos_insert_managers" ON storage.objects;
CREATE POLICY "logos_insert_managers"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'logos'
  AND (storage.foldername(name))[1] = public.auth_user_company_id()::text
  AND public.auth_user_role() IN ('admin', 'manager')
);

DROP POLICY IF EXISTS "logos_update_managers" ON storage.objects;
CREATE POLICY "logos_update_managers"
ON storage.objects FOR UPDATE TO authenticated
USING (
  bucket_id = 'logos'
  AND (storage.foldername(name))[1] = public.auth_user_company_id()::text
  AND public.auth_user_role() IN ('admin', 'manager')
);

DROP POLICY IF EXISTS "logos_delete_managers" ON storage.objects;
CREATE POLICY "logos_delete_managers"
ON storage.objects FOR DELETE TO authenticated
USING (
  bucket_id = 'logos'
  AND (storage.foldername(name))[1] = public.auth_user_company_id()::text
  AND public.auth_user_role() IN ('admin', 'manager')
);

-- Leitura é pública (bucket público) — logo aparece sem autenticação
DROP POLICY IF EXISTS "logos_public_read" ON storage.objects;
CREATE POLICY "logos_public_read"
ON storage.objects FOR SELECT
USING (bucket_id = 'logos');
