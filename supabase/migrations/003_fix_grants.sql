-- ============================================================
-- FIX: permission denied for table users (e demais tabelas)
-- ============================================================
-- Causa: tabelas criadas via SQL puro não receberam os GRANTs
-- para os papéis da API do Supabase (anon, authenticated,
-- service_role). O RLS continua protegendo as LINHAS; os GRANTs
-- liberam o acesso à TABELA. Esse é o modelo padrão do Supabase.
-- ============================================================

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

-- Privilégios em todas as tabelas existentes
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public
  TO anon, authenticated, service_role;

-- Privilégios em sequences (para inserts)
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public
  TO anon, authenticated, service_role;

-- Execução das funções auxiliares
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public
  TO anon, authenticated, service_role;

-- Garante que TABELAS FUTURAS também recebam os grants automaticamente
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES
  TO anon, authenticated, service_role;

ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES
  TO anon, authenticated, service_role;

ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT EXECUTE ON FUNCTIONS
  TO anon, authenticated, service_role;
