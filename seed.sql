-- EvolueGente — Dados de Seed para Desenvolvimento
-- Execute APÓS a migração inicial
-- ATENÇÃO: Use apenas em ambiente de desenvolvimento

-- ================================
-- EMPRESA DE TESTE
-- ================================
INSERT INTO companies (id, name, slug, plan, max_users) VALUES
('11111111-1111-1111-1111-111111111111', 'Empresa Demo', 'empresa-demo', 'growth', 50);

-- ================================
-- BRAND CONFIG DA EMPRESA DE TESTE
-- ================================
INSERT INTO brand_configs (company_id, platform_name, primary_color, secondary_color) VALUES
('11111111-1111-1111-1111-111111111111', 'Demo Treinamentos', '#6366F1', '#F59E0B');

-- ================================
-- NOTA: Usuários precisam ser criados via Supabase Auth
-- Depois de criar os usuários no painel Auth do Supabase,
-- insira os perfis abaixo substituindo os UUIDs pelos IDs reais
-- ================================

-- Exemplo (substitua os UUIDs pelos IDs reais do auth.users):
-- INSERT INTO users (id, company_id, full_name, email, role) VALUES
-- ('UUID-DO-GESTOR-NO-AUTH', '11111111-1111-1111-1111-111111111111', 'Maria Gestora', 'gestora@empresademo.com', 'manager'),
-- ('UUID-DO-COLABORADOR-NO-AUTH', '11111111-1111-1111-1111-111111111111', 'João Colaborador', 'joao@empresademo.com', 'collaborator');

-- ================================
-- TRILHA DE EXEMPLO
-- (execute após criar os usuários)
-- ================================

-- INSERT INTO trails (id, company_id, created_by, title, description, status) VALUES
-- ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'UUID-DO-GESTOR', 'Onboarding - Bem-vindo à Empresa', 'Trilha de integração para novos colaboradores', 'published');

-- INSERT INTO modules (id, trail_id, title, order_index) VALUES
-- ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Módulo 1: Cultura e Valores', 0),
-- ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Módulo 2: Processos Internos', 1);

-- INSERT INTO pills (module_id, title, type, content_text, duration_sec, order_index) VALUES
-- ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Nossa História', 'text', 'A empresa foi fundada em 2010 com o objetivo de...', 180, 0),
-- ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Nossos Valores', 'text', 'Acreditamos em pessoas, inovação e resultado...', 120, 1);
