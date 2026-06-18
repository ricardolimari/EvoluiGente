-- ============================================================
-- STORAGE: bucket "content" para vídeos e PDFs das pílulas
-- ============================================================
-- Caminho dos arquivos: {company_id}/{trail_id}/{arquivo}
-- Isolamento por empresa via a 1ª pasta do caminho.
-- ============================================================

-- Cria o bucket privado (não público — acesso via signed URL)
INSERT INTO storage.buckets (id, name, public)
VALUES ('content', 'content', false)
ON CONFLICT (id) DO NOTHING;

-- ------------------------------------------------------------
-- Políticas de Storage (tabela storage.objects)
-- ------------------------------------------------------------

-- Upload: apenas gestor/admin, e só na pasta da própria empresa
DROP POLICY IF EXISTS "content_insert_managers" ON storage.objects;
CREATE POLICY "content_insert_managers"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'content'
  AND (storage.foldername(name))[1] = public.auth_user_company_id()::text
  AND public.auth_user_role() IN ('admin', 'manager')
);

-- Leitura: qualquer usuário da mesma empresa (gestor e colaborador)
DROP POLICY IF EXISTS "content_select_company" ON storage.objects;
CREATE POLICY "content_select_company"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'content'
  AND (storage.foldername(name))[1] = public.auth_user_company_id()::text
);

-- Atualizar/remover: apenas gestor/admin da própria empresa
DROP POLICY IF EXISTS "content_update_managers" ON storage.objects;
CREATE POLICY "content_update_managers"
ON storage.objects FOR UPDATE TO authenticated
USING (
  bucket_id = 'content'
  AND (storage.foldername(name))[1] = public.auth_user_company_id()::text
  AND public.auth_user_role() IN ('admin', 'manager')
);

DROP POLICY IF EXISTS "content_delete_managers" ON storage.objects;
CREATE POLICY "content_delete_managers"
ON storage.objects FOR DELETE TO authenticated
USING (
  bucket_id = 'content'
  AND (storage.foldername(name))[1] = public.auth_user_company_id()::text
  AND public.auth_user_role() IN ('admin', 'manager')
);
