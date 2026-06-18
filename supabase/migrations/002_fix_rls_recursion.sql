-- ============================================================
-- FIX: infinite recursion em policies da tabela users (42P17)
-- ============================================================
-- Causa: policies da tabela `users` faziam SELECT na própria
-- tabela `users`, gerando recursão infinita.
-- Solução: funções SECURITY DEFINER que leem role/company_id
-- ignorando o RLS (padrão recomendado pelo Supabase).
-- ============================================================

-- ------------------------------------------------------------
-- Funções auxiliares (SECURITY DEFINER = ignoram RLS)
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.auth_user_company_id()
RETURNS UUID
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT company_id FROM public.users WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.auth_user_role()
RETURNS TEXT
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT role FROM public.users WHERE id = auth.uid();
$$;

-- ------------------------------------------------------------
-- Recria as policies da tabela users sem recursão
-- ------------------------------------------------------------
DROP POLICY IF EXISTS "users_see_own_company"  ON public.users;
DROP POLICY IF EXISTS "users_see_own_profile"  ON public.users;
DROP POLICY IF EXISTS "users_see_same_company" ON public.users;
DROP POLICY IF EXISTS "users_update_own_profile" ON public.users;

-- SELECT: vê o próprio perfil OU (é admin/manager da mesma empresa)
CREATE POLICY "users_select"
ON public.users FOR SELECT
USING (
  id = auth.uid()
  OR (
    company_id = public.auth_user_company_id()
    AND public.auth_user_role() IN ('admin', 'manager')
  )
);

-- UPDATE: cada um edita o próprio perfil
CREATE POLICY "users_update_own_profile"
ON public.users FOR UPDATE
USING (id = auth.uid());

-- ------------------------------------------------------------
-- Atualiza as policies das demais tabelas para usar as funções
-- (evita recursão e fica mais limpo)
-- ------------------------------------------------------------

-- TRAILS
DROP POLICY IF EXISTS "managers_see_all_trails" ON public.trails;
DROP POLICY IF EXISTS "collaborators_see_published_trails" ON public.trails;
DROP POLICY IF EXISTS "managers_create_trails" ON public.trails;
DROP POLICY IF EXISTS "managers_update_trails" ON public.trails;

CREATE POLICY "managers_see_all_trails"
ON public.trails FOR SELECT
USING (
  company_id = public.auth_user_company_id()
  AND public.auth_user_role() IN ('admin', 'manager')
);

CREATE POLICY "collaborators_see_published_trails"
ON public.trails FOR SELECT
USING (
  company_id = public.auth_user_company_id()
  AND status = 'published'
  AND public.auth_user_role() = 'collaborator'
);

CREATE POLICY "managers_create_trails"
ON public.trails FOR INSERT
WITH CHECK (
  company_id = public.auth_user_company_id()
  AND public.auth_user_role() IN ('admin', 'manager')
);

CREATE POLICY "managers_update_trails"
ON public.trails FOR UPDATE
USING (
  company_id = public.auth_user_company_id()
  AND public.auth_user_role() IN ('admin', 'manager')
);

-- ENROLLMENTS
DROP POLICY IF EXISTS "users_see_own_enrollments" ON public.enrollments;
DROP POLICY IF EXISTS "managers_see_company_enrollments" ON public.enrollments;
DROP POLICY IF EXISTS "managers_create_enrollments" ON public.enrollments;

CREATE POLICY "users_see_own_enrollments"
ON public.enrollments FOR SELECT
USING (user_id = auth.uid());

CREATE POLICY "managers_see_company_enrollments"
ON public.enrollments FOR SELECT
USING (
  public.auth_user_role() IN ('admin', 'manager')
  AND trail_id IN (
    SELECT id FROM public.trails WHERE company_id = public.auth_user_company_id()
  )
);

CREATE POLICY "managers_create_enrollments"
ON public.enrollments FOR INSERT
WITH CHECK (public.auth_user_role() IN ('admin', 'manager'));

-- PROGRESS
DROP POLICY IF EXISTS "managers_see_company_progress" ON public.progress;

CREATE POLICY "managers_see_company_progress"
ON public.progress FOR SELECT
USING (public.auth_user_role() IN ('admin', 'manager'));
