-- ============================================================
-- Permite a cada empresa escolher se a carga horária aparece no
-- certificado. Quando desativado, o campo de duração do vídeo
-- some da tela de criação de pílula (não faz sentido coletar um
-- dado que a empresa optou por não exibir).
-- ============================================================

ALTER TABLE public.brand_configs
  ADD COLUMN IF NOT EXISTS show_workload_on_certificate BOOLEAN NOT NULL DEFAULT true;
