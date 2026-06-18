-- ============================================================
-- FIX: faltavam policies para modules, pills e quiz_questions
-- ============================================================
-- Essas tabelas tinham RLS habilitado mas NENHUMA policy, então
-- todo SELECT/INSERT era bloqueado. O acesso é herdado da trilha
-- pai: gestor da empresa dona gerencia tudo; colaborador só lê
-- conteúdo de trilhas publicadas da própria empresa.
-- ============================================================

-- ------------------------------------------------------------
-- MODULES
-- ------------------------------------------------------------
DROP POLICY IF EXISTS "managers_manage_modules" ON public.modules;
DROP POLICY IF EXISTS "collaborators_see_published_modules" ON public.modules;

CREATE POLICY "managers_manage_modules"
ON public.modules FOR ALL
USING (
  public.auth_user_role() IN ('admin', 'manager')
  AND trail_id IN (
    SELECT id FROM public.trails WHERE company_id = public.auth_user_company_id()
  )
)
WITH CHECK (
  public.auth_user_role() IN ('admin', 'manager')
  AND trail_id IN (
    SELECT id FROM public.trails WHERE company_id = public.auth_user_company_id()
  )
);

CREATE POLICY "collaborators_see_published_modules"
ON public.modules FOR SELECT
USING (
  trail_id IN (
    SELECT id FROM public.trails
    WHERE company_id = public.auth_user_company_id()
      AND status = 'published'
  )
);

-- ------------------------------------------------------------
-- PILLS
-- ------------------------------------------------------------
DROP POLICY IF EXISTS "managers_manage_pills" ON public.pills;
DROP POLICY IF EXISTS "collaborators_see_published_pills" ON public.pills;

CREATE POLICY "managers_manage_pills"
ON public.pills FOR ALL
USING (
  public.auth_user_role() IN ('admin', 'manager')
  AND module_id IN (
    SELECT m.id FROM public.modules m
    JOIN public.trails t ON t.id = m.trail_id
    WHERE t.company_id = public.auth_user_company_id()
  )
)
WITH CHECK (
  public.auth_user_role() IN ('admin', 'manager')
  AND module_id IN (
    SELECT m.id FROM public.modules m
    JOIN public.trails t ON t.id = m.trail_id
    WHERE t.company_id = public.auth_user_company_id()
  )
);

CREATE POLICY "collaborators_see_published_pills"
ON public.pills FOR SELECT
USING (
  module_id IN (
    SELECT m.id FROM public.modules m
    JOIN public.trails t ON t.id = m.trail_id
    WHERE t.company_id = public.auth_user_company_id()
      AND t.status = 'published'
  )
);

-- ------------------------------------------------------------
-- QUIZ_QUESTIONS
-- ------------------------------------------------------------
DROP POLICY IF EXISTS "managers_manage_quiz" ON public.quiz_questions;
DROP POLICY IF EXISTS "collaborators_see_published_quiz" ON public.quiz_questions;

CREATE POLICY "managers_manage_quiz"
ON public.quiz_questions FOR ALL
USING (
  public.auth_user_role() IN ('admin', 'manager')
  AND pill_id IN (
    SELECT p.id FROM public.pills p
    JOIN public.modules m ON m.id = p.module_id
    JOIN public.trails t ON t.id = m.trail_id
    WHERE t.company_id = public.auth_user_company_id()
  )
)
WITH CHECK (
  public.auth_user_role() IN ('admin', 'manager')
  AND pill_id IN (
    SELECT p.id FROM public.pills p
    JOIN public.modules m ON m.id = p.module_id
    JOIN public.trails t ON t.id = m.trail_id
    WHERE t.company_id = public.auth_user_company_id()
  )
);

CREATE POLICY "collaborators_see_published_quiz"
ON public.quiz_questions FOR SELECT
USING (
  pill_id IN (
    SELECT p.id FROM public.pills p
    JOIN public.modules m ON m.id = p.module_id
    JOIN public.trails t ON t.id = m.trail_id
    WHERE t.company_id = public.auth_user_company_id()
      AND t.status = 'published'
  )
);
