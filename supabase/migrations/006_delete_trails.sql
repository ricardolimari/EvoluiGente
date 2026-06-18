-- ============================================================
-- Permite que gestor/admin EXCLUA trilhas da própria empresa.
-- (modules e pills já permitem DELETE via policy FOR ALL.)
-- A exclusão da trilha faz CASCADE em modules, pills, enrollments,
-- progress e certificates automaticamente.
-- ============================================================

DROP POLICY IF EXISTS "managers_delete_trails" ON public.trails;
CREATE POLICY "managers_delete_trails"
ON public.trails FOR DELETE
USING (
  company_id = public.auth_user_company_id()
  AND public.auth_user_role() IN ('admin', 'manager')
);
