-- ============================================================
-- Índices faltantes, UNIQUE em users.email e triggers de updated_at
-- ============================================================
-- Encontrado numa revisão geral do schema: colunas de FK usadas em
-- policies de RLS ou filtros de app sem índice (Postgres não indexa FK
-- automaticamente), e algumas tabelas com coluna updated_at mas sem
-- trigger pra mantê-la atualizada.

-- ------------------------------------------------------------
-- Índices
-- ------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_quiz_questions_pill_id ON public.quiz_questions(pill_id);
CREATE INDEX IF NOT EXISTS idx_certificates_trail_id ON public.certificates(trail_id);
CREATE INDEX IF NOT EXISTS idx_certificates_user_id ON public.certificates(user_id);
CREATE INDEX IF NOT EXISTS idx_external_purchases_external_customer_id ON public.external_purchases(external_customer_id);
CREATE INDEX IF NOT EXISTS idx_external_purchases_trail_id ON public.external_purchases(trail_id);
CREATE INDEX IF NOT EXISTS idx_improvement_suggestions_user_id ON public.improvement_suggestions(user_id);
CREATE INDEX IF NOT EXISTS idx_improvement_suggestions_company_id ON public.improvement_suggestions(company_id);

-- ------------------------------------------------------------
-- users.email — auth.users já garante unicidade de e-mail no login,
-- mas public.users nunca teve essa constraint espelhada. Buscas por
-- e-mail (ex: webhook da Evolui Store) contam com isso implicitamente.
-- ------------------------------------------------------------
ALTER TABLE public.users ADD CONSTRAINT users_email_unique UNIQUE (email);

-- ------------------------------------------------------------
-- Triggers de updated_at faltando (a coluna existe, mas nunca era
-- atualizada automaticamente em modules/pills/brand_configs)
-- ------------------------------------------------------------
CREATE TRIGGER update_modules_updated_at BEFORE UPDATE ON public.modules
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_pills_updated_at BEFORE UPDATE ON public.pills
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_brand_configs_updated_at BEFORE UPDATE ON public.brand_configs
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
