-- ============================================================
-- Certificados: políticas da tabela certificates + bucket
-- privado "certificates" para os PDFs.
-- Caminho dos arquivos: {user_id}/{trail_id}.pdf
-- ============================================================

-- ------------------------------------------------------------
-- TABELA certificates
-- ------------------------------------------------------------
-- Colaborador vê os próprios certificados
DROP POLICY IF EXISTS "cert_select_own" ON public.certificates;
CREATE POLICY "cert_select_own"
ON public.certificates FOR SELECT
USING (user_id = auth.uid());

-- Gestor/admin vê os certificados das trilhas da empresa
DROP POLICY IF EXISTS "cert_select_managers" ON public.certificates;
CREATE POLICY "cert_select_managers"
ON public.certificates FOR SELECT
USING (
  public.auth_user_role() IN ('admin', 'manager')
  AND trail_id IN (
    SELECT id FROM public.trails WHERE company_id = public.auth_user_company_id()
  )
);

-- Colaborador cria o próprio certificado (ao concluir a trilha)
DROP POLICY IF EXISTS "cert_insert_own" ON public.certificates;
CREATE POLICY "cert_insert_own"
ON public.certificates FOR INSERT
WITH CHECK (
  user_id = auth.uid()
  AND enrollment_id IN (
    SELECT id FROM public.enrollments WHERE user_id = auth.uid()
  )
);

-- Permite atualizar o próprio certificado (regerar)
DROP POLICY IF EXISTS "cert_update_own" ON public.certificates;
CREATE POLICY "cert_update_own"
ON public.certificates FOR UPDATE
USING (user_id = auth.uid());

-- ------------------------------------------------------------
-- STORAGE: bucket privado "certificates"
-- ------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public)
VALUES ('certificates', 'certificates', false)
ON CONFLICT (id) DO NOTHING;

-- Colaborador faz upload do próprio certificado (1ª pasta = user_id)
DROP POLICY IF EXISTS "cert_files_insert_own" ON storage.objects;
CREATE POLICY "cert_files_insert_own"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'certificates'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

-- Atualizar o próprio (regerar com upsert)
DROP POLICY IF EXISTS "cert_files_update_own" ON storage.objects;
CREATE POLICY "cert_files_update_own"
ON storage.objects FOR UPDATE TO authenticated
USING (
  bucket_id = 'certificates'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

-- Ler o próprio certificado (via signed URL)
DROP POLICY IF EXISTS "cert_files_select_own" ON storage.objects;
CREATE POLICY "cert_files_select_own"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'certificates'
  AND (storage.foldername(name))[1] = auth.uid()::text
);
