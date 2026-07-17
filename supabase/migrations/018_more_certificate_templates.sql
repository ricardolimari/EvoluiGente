-- ============================================================
-- Adiciona 2 modelos novos ao catálogo de certificados
-- ============================================================

ALTER TABLE public.brand_configs DROP CONSTRAINT certificate_template_check;

ALTER TABLE public.brand_configs
  ADD CONSTRAINT certificate_template_check
  CHECK (certificate_template IN ('diagonal', 'classico', 'minimalista', 'elegante', 'premium'));
