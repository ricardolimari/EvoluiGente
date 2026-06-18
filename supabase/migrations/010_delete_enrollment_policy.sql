-- Permite gestores/admin removerem matrículas de colaboradores da empresa
CREATE POLICY "managers_delete_enrollments"
ON enrollments FOR DELETE
USING (
  public.auth_user_role() IN ('admin', 'manager')
  AND trail_id IN (
    SELECT id FROM trails
    WHERE company_id = public.auth_user_company_id()
  )
);
