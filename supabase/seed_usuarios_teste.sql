-- ============================================================
-- SCRIPT DE USUÁRIOS DE TESTE — EvoluiGente
-- ============================================================
-- INSTRUÇÕES:
-- 1. Execute a migração principal (migration_001_initial.sql) antes deste script
-- 2. Crie os 3 usuários manualmente no painel do Supabase:
--    Supabase → Authentication → Users → "Add user"
--    Use os e-mails e senhas abaixo
-- 3. Após criar cada usuário, copie o UUID gerado pelo Supabase
-- 4. Substitua os placeholders UUID_ADMIN, UUID_GESTOR, UUID_COLABORADOR
--    pelos UUIDs reais e execute o script abaixo
-- ============================================================

-- ============================================================
-- PASSO 1: CRIAR OS USUÁRIOS NO PAINEL DO SUPABASE AUTH
-- (fazer manualmente na interface, não via SQL)
-- ============================================================
--
--  Usuário 1 — Super Admin
--    E-mail: admin@evoluigente.com.br
--    Senha:  Admin@2026!
--
--  Usuário 2 — Gestor
--    E-mail: gestor@empresademo.com.br
--    Senha:  Gestor@2026!
--
--  Usuário 3 — Colaborador
--    E-mail: colaborador@empresademo.com.br
--    Senha:  Colab@2026!
--
-- ============================================================


-- ============================================================
-- PASSO 2: EXECUTAR ESTE SQL APÓS CRIAR OS USUÁRIOS ACIMA
-- Substitua os UUIDs pelos reais antes de executar
-- ============================================================


-- ------------------------------------------------------------
-- EMPRESA INTERNA (para o Super Admin)
-- ------------------------------------------------------------
INSERT INTO companies (id, name, slug, plan, max_users)
VALUES (
  'aaaaaaaa-0000-0000-0000-000000000001',
  'EvoluiGente (Interno)',
  'evoluigente-interno',
  'enterprise',
  9999
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO brand_configs (company_id, platform_name, primary_color, secondary_color)
VALUES (
  'aaaaaaaa-0000-0000-0000-000000000001',
  'EvoluiGente Admin',
  '#6366F1',
  '#F59E0B'
)
ON CONFLICT (company_id) DO NOTHING;


-- ------------------------------------------------------------
-- EMPRESA DE DEMONSTRAÇÃO (para Gestor e Colaborador)
-- ------------------------------------------------------------
INSERT INTO companies (id, name, slug, plan, max_users)
VALUES (
  'bbbbbbbb-0000-0000-0000-000000000002',
  'Empresa Demo Ltda',
  'empresa-demo',
  'growth',
  50
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO brand_configs (company_id, platform_name, primary_color, secondary_color)
VALUES (
  'bbbbbbbb-0000-0000-0000-000000000002',
  'Demo Treinamentos',
  '#0F766E',
  '#F59E0B'
)
ON CONFLICT (company_id) DO NOTHING;


-- ------------------------------------------------------------
-- PERFIS DOS USUÁRIOS
-- Substitua os 3 UUIDs abaixo pelos reais do Supabase Auth
-- ------------------------------------------------------------

-- Super Admin
INSERT INTO users (id, company_id, full_name, email, role)
VALUES (
  'UUID_ADMIN',   -- ← substitua pelo UUID real do Supabase Auth
  'aaaaaaaa-0000-0000-0000-000000000001',
  'Kellen Silva',
  'admin@evoluigente.com.br',
  'admin'
);

-- Gestor da Empresa Demo
INSERT INTO users (id, company_id, full_name, email, role)
VALUES (
  'UUID_GESTOR',  -- ← substitua pelo UUID real do Supabase Auth
  'bbbbbbbb-0000-0000-0000-000000000002',
  'Maria Gestora',
  'gestor@empresademo.com.br',
  'manager'
);

-- Colaborador da Empresa Demo
INSERT INTO users (id, company_id, full_name, email, role)
VALUES (
  'UUID_COLABORADOR', -- ← substitua pelo UUID real do Supabase Auth
  'bbbbbbbb-0000-0000-0000-000000000002',
  'João Colaborador',
  'colaborador@empresademo.com.br',
  'collaborator'
);


-- ------------------------------------------------------------
-- TRILHA E CONTEÚDO DE EXEMPLO (para testar a área do colaborador)
-- ------------------------------------------------------------

INSERT INTO trails (id, company_id, created_by, title, description, status)
VALUES (
  'cccccccc-0000-0000-0000-000000000003',
  'bbbbbbbb-0000-0000-0000-000000000002',
  'UUID_GESTOR',  -- ← substitua pelo UUID real do gestor
  'Onboarding — Bem-vindo à Empresa',
  'Trilha de integração para novos colaboradores. Aqui você vai conhecer nossa história, valores e processos.',
  'published'
);

INSERT INTO modules (id, trail_id, title, order_index)
VALUES
  ('dddddddd-0000-0000-0000-000000000004', 'cccccccc-0000-0000-0000-000000000003', 'Módulo 1: Nossa Empresa', 0),
  ('eeeeeeee-0000-0000-0000-000000000005', 'cccccccc-0000-0000-0000-000000000003', 'Módulo 2: Processos Internos', 1);

INSERT INTO pills (module_id, title, type, content_text, duration_sec, order_index)
VALUES
  (
    'dddddddd-0000-0000-0000-000000000004',
    'Nossa História',
    'text',
    'Fundada em 2015, a Empresa Demo nasceu com o objetivo de transformar a experiência dos nossos clientes. Começamos com apenas 3 funcionários e hoje somos mais de 50 pessoas trabalhando juntas por um propósito comum.',
    120,
    0
  ),
  (
    'dddddddd-0000-0000-0000-000000000004',
    'Nossos Valores',
    'text',
    'Acreditamos em três pilares fundamentais: pessoas em primeiro lugar, inovação contínua e resultado com integridade. Esses valores guiam cada decisão que tomamos no dia a dia.',
    90,
    1
  ),
  (
    'eeeeeeee-0000-0000-0000-000000000005',
    'Como Funciona Nossa Operação',
    'text',
    'Nossa operação está dividida em três áreas principais: Atendimento, Operações e Administrativo. Cada área tem seus processos documentados e você pode acessá-los a qualquer momento no portal interno.',
    150,
    0
  );

-- Matrícula do colaborador na trilha de onboarding
INSERT INTO enrollments (user_id, trail_id, assigned_by, status)
VALUES (
  'UUID_COLABORADOR', -- ← substitua pelo UUID real do colaborador
  'cccccccc-0000-0000-0000-000000000003',
  'UUID_GESTOR',      -- ← substitua pelo UUID real do gestor
  'pending'
);


-- ------------------------------------------------------------
-- VERIFICAÇÃO FINAL
-- Execute para confirmar que os dados estão corretos
-- ------------------------------------------------------------
SELECT
  u.full_name,
  u.email,
  u.role,
  c.name AS empresa,
  c.plan AS plano
FROM users u
JOIN companies c ON c.id = u.company_id
ORDER BY u.role;
