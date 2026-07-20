-- ============================================================
-- Corrige policy de INSERT em enrollments sem isolamento por empresa
-- ============================================================
-- A policy "managers_create_enrollments" (criada em 002_fix_rls_recursion.sql)
-- só checava o role do usuário, nunca se a trilha/o colaborador pertenciam à
-- empresa do gestor. Isso permitia matricular qualquer usuário em qualquer
-- trilha de qualquer empresa — inclusive se autoinscrever de graça numa
-- trilha vendida pela Evolui Store, pulando o pagamento.

DROP POLICY IF EXISTS "managers_create_enrollments" ON public.enrollments;

CREATE POLICY "managers_create_enrollments"
ON public.enrollments FOR INSERT
WITH CHECK (
  public.auth_user_role() IN ('admin', 'manager')
  AND trail_id IN (
    SELECT id FROM public.trails WHERE company_id = public.auth_user_company_id()
  )
  AND user_id IN (
    SELECT id FROM public.users WHERE company_id = public.auth_user_company_id()
  )
);
