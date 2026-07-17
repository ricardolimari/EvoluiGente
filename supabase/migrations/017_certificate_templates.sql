-- ============================================================
-- Permite a cada empresa escolher entre modelos prontos de
-- certificado (nao e um editor visual livre - so um catalogo
-- fixo de layouts, todos ja parametrizados por logo/cores).
-- ============================================================

ALTER TABLE public.brand_configs
  ADD COLUMN IF NOT EXISTS certificate_template TEXT NOT NULL DEFAULT 'diagonal';

ALTER TABLE public.brand_configs
  ADD CONSTRAINT certificate_template_check
  CHECK (certificate_template IN ('diagonal', 'classico', 'minimalista'));
