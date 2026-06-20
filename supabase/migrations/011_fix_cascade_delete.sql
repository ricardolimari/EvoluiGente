-- ============================================================
-- FIX: políticas DELETE faltando em progress e certificates.
-- Quando admin/gestor exclui uma trilha, o cascade tenta deletar:
--   trails → enrollments → progress
--   trails → enrollments → certificates
-- Sem políticas DELETE nessas tabelas, o RLS bloqueia o cascade
-- e a exclusão da trilha falha com permission denied.
-- O mesmo vale para excluir módulos (pills → progress).
-- ============================================================

-- ------------------------------------------------------------
-- PROGRESS — permitir gestor/admin deletar via cascade
-- ------------------------------------------------------------
DROP POLICY IF EXISTS "managers_delete_company_progress" ON public.progress;
CREATE POLICY "managers_delete_company_progress"
ON public.progress FOR DELETE
USING (
  public.auth_user_role() IN ('admin', 'manager')
  AND enrollment_id IN (
    SELECT e.id
    FROM public.enrollments e
    JOIN public.trails t ON t.id = e.trail_id
    WHERE t.company_id = public.auth_user_company_id()
  )
);

-- ------------------------------------------------------------
-- CERTIFICATES — permitir gestor/admin deletar via cascade
-- ------------------------------------------------------------
DROP POLICY IF EXISTS "managers_delete_company_certificates" ON public.certificates;
CREATE POLICY "managers_delete_company_certificates"
ON public.certificates FOR DELETE
USING (
  public.auth_user_role() IN ('admin', 'manager')
  AND trail_id IN (
    SELECT id FROM public.trails
    WHERE company_id = public.auth_user_company_id()
  )
);
