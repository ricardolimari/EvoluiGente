-- ============================================================
-- FIX de segurança: isolar a leitura de progress por empresa.
-- A política anterior deixava qualquer gestor ler o progresso
-- de TODAS as empresas. Agora restringe às matrículas das
-- trilhas da própria empresa do gestor.
-- ============================================================

DROP POLICY IF EXISTS "managers_see_company_progress" ON public.progress;
CREATE POLICY "managers_see_company_progress"
ON public.progress FOR SELECT
USING (
  public.auth_user_role() IN ('admin', 'manager')
  AND enrollment_id IN (
    SELECT e.id
    FROM public.enrollments e
    JOIN public.trails t ON t.id = e.trail_id
    WHERE t.company_id = public.auth_user_company_id()
  )
);
