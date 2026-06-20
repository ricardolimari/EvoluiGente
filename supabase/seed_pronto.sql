-- ============================================================
-- SEED COM UUIDs REAIS — EvoluiGente
-- ============================================================

-- Empresa interna (Super Admin)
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

-- Empresa de demonstração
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

-- Perfis dos usuários
INSERT INTO users (id, company_id, full_name, email, role)
VALUES (
  'f235b2d7-8469-46f4-9fa0-c9dcbff1af1a',
  'aaaaaaaa-0000-0000-0000-000000000001',
  'Kellen Silva',
  'admin@evoluigente.com.br',
  'admin'
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO users (id, company_id, full_name, email, role)
VALUES (
  '9ce4c0e2-aefc-400d-bf37-d6d4051d14de',
  'bbbbbbbb-0000-0000-0000-000000000002',
  'Maria Gestora',
  'gestor@empresademo.com.br',
  'manager'
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO users (id, company_id, full_name, email, role)
VALUES (
  '7bcb3388-6f63-4ae0-a823-4a73410ba1ec',
  'bbbbbbbb-0000-0000-0000-000000000002',
  'João Colaborador',
  'colaborador@empresademo.com.br',
  'collaborator'
)
ON CONFLICT (id) DO NOTHING;

-- Trilha de exemplo
INSERT INTO trails (id, company_id, created_by, title, description, status)
VALUES (
  'cccccccc-0000-0000-0000-000000000003',
  'bbbbbbbb-0000-0000-0000-000000000002',
  '9ce4c0e2-aefc-400d-bf37-d6d4051d14de',
  'Onboarding — Bem-vindo à Empresa',
  'Trilha de integração para novos colaboradores.',
  'published'
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO modules (id, trail_id, title, order_index)
VALUES
  ('dddddddd-0000-0000-0000-000000000004', 'cccccccc-0000-0000-0000-000000000003', 'Módulo 1: Nossa Empresa', 0),
  ('eeeeeeee-0000-0000-0000-000000000005', 'cccccccc-0000-0000-0000-000000000003', 'Módulo 2: Processos Internos', 1)
ON CONFLICT (id) DO NOTHING;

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
    'Acreditamos em três pilares: pessoas em primeiro lugar, inovação contínua e resultado com integridade.',
    90,
    1
  ),
  (
    'eeeeeeee-0000-0000-0000-000000000005',
    'Como Funciona Nossa Operação',
    'text',
    'Nossa operação está dividida em três áreas: Atendimento, Operações e Administrativo.',
    150,
    0
  );

-- Matrícula do colaborador na trilha de onboarding
INSERT INTO enrollments (user_id, trail_id, assigned_by, status)
VALUES (
  '7bcb3388-6f63-4ae0-a823-4a73410ba1ec',
  'cccccccc-0000-0000-0000-000000000003',
  '9ce4c0e2-aefc-400d-bf37-d6d4051d14de',
  'pending'
)
ON CONFLICT (user_id, trail_id) DO NOTHING;

-- Verificação final
SELECT u.full_name, u.email, u.role, c.name AS empresa
FROM users u
JOIN companies c ON c.id = u.company_id
ORDER BY u.role;
