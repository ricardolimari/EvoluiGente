-- EvoluiGente — Migração Inicial
-- Execute este script no SQL Editor do Supabase
-- Criado em: Junho 2026

-- ================================
-- EXTENSIONS
-- ================================
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ================================
-- COMPANIES
-- ================================
CREATE TABLE companies (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name          TEXT NOT NULL,
  slug          TEXT UNIQUE NOT NULL,
  plan          TEXT NOT NULL DEFAULT 'starter',
  max_users     INT NOT NULL DEFAULT 10,
  active        BOOLEAN NOT NULL DEFAULT true,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE companies ENABLE ROW LEVEL SECURITY;

-- ================================
-- BRAND CONFIGS
-- ================================
CREATE TABLE brand_configs (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id      UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  platform_name   TEXT NOT NULL DEFAULT 'Minha Plataforma',
  logo_url        TEXT,
  primary_color   TEXT NOT NULL DEFAULT '#6366F1',
  secondary_color TEXT NOT NULL DEFAULT '#F59E0B',
  custom_domain   TEXT,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(company_id)
);

ALTER TABLE brand_configs ENABLE ROW LEVEL SECURITY;

-- ================================
-- USERS
-- ================================
CREATE TABLE users (
  id            UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  company_id    UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  full_name     TEXT NOT NULL,
  email         TEXT NOT NULL,
  role          TEXT NOT NULL DEFAULT 'collaborator',
  avatar_url    TEXT,
  active        BOOLEAN NOT NULL DEFAULT true,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT role_check CHECK (role IN ('admin', 'manager', 'collaborator'))
);

ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- ================================
-- TRAILS
-- ================================
CREATE TABLE trails (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id    UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  created_by    UUID NOT NULL REFERENCES users(id),
  title         TEXT NOT NULL,
  description   TEXT,
  cover_url     TEXT,
  status        TEXT NOT NULL DEFAULT 'draft',
  order_index   INT NOT NULL DEFAULT 0,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT status_check CHECK (status IN ('draft', 'published', 'archived'))
);

ALTER TABLE trails ENABLE ROW LEVEL SECURITY;

-- ================================
-- MODULES
-- ================================
CREATE TABLE modules (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trail_id      UUID NOT NULL REFERENCES trails(id) ON DELETE CASCADE,
  title         TEXT NOT NULL,
  description   TEXT,
  order_index   INT NOT NULL DEFAULT 0,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE modules ENABLE ROW LEVEL SECURITY;

-- ================================
-- PILLS
-- ================================
CREATE TABLE pills (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  module_id     UUID NOT NULL REFERENCES modules(id) ON DELETE CASCADE,
  title         TEXT NOT NULL,
  type          TEXT NOT NULL,
  content_url   TEXT,
  content_text  TEXT,
  duration_sec  INT,
  order_index   INT NOT NULL DEFAULT 0,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT type_check CHECK (type IN ('video', 'text', 'quiz', 'pdf'))
);

ALTER TABLE pills ENABLE ROW LEVEL SECURITY;

-- ================================
-- QUIZ QUESTIONS
-- ================================
CREATE TABLE quiz_questions (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pill_id       UUID NOT NULL REFERENCES pills(id) ON DELETE CASCADE,
  question      TEXT NOT NULL,
  options       JSONB NOT NULL,
  correct_index INT NOT NULL,
  order_index   INT NOT NULL DEFAULT 0,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE quiz_questions ENABLE ROW LEVEL SECURITY;

-- ================================
-- ENROLLMENTS
-- ================================
CREATE TABLE enrollments (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  trail_id      UUID NOT NULL REFERENCES trails(id) ON DELETE CASCADE,
  assigned_by   UUID REFERENCES users(id),
  status        TEXT NOT NULL DEFAULT 'pending',
  completed_at  TIMESTAMPTZ,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, trail_id),
  CONSTRAINT status_check CHECK (status IN ('pending', 'in_progress', 'completed'))
);

ALTER TABLE enrollments ENABLE ROW LEVEL SECURITY;

-- ================================
-- PROGRESS
-- ================================
CREATE TABLE progress (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  enrollment_id   UUID NOT NULL REFERENCES enrollments(id) ON DELETE CASCADE,
  pill_id         UUID NOT NULL REFERENCES pills(id) ON DELETE CASCADE,
  completed       BOOLEAN NOT NULL DEFAULT false,
  score           INT,
  completed_at    TIMESTAMPTZ,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(enrollment_id, pill_id),
  CONSTRAINT score_check CHECK (score IS NULL OR (score >= 0 AND score <= 100))
);

ALTER TABLE progress ENABLE ROW LEVEL SECURITY;

-- ================================
-- CERTIFICATES
-- ================================
CREATE TABLE certificates (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  enrollment_id   UUID NOT NULL REFERENCES enrollments(id) ON DELETE CASCADE,
  user_id         UUID NOT NULL REFERENCES users(id),
  trail_id        UUID NOT NULL REFERENCES trails(id),
  issued_at       TIMESTAMPTZ DEFAULT NOW(),
  certificate_url TEXT,
  UNIQUE(enrollment_id)
);

ALTER TABLE certificates ENABLE ROW LEVEL SECURITY;

-- ================================
-- ÍNDICES
-- ================================
CREATE INDEX idx_users_company_id ON users(company_id);
CREATE INDEX idx_trails_company_id ON trails(company_id);
CREATE INDEX idx_trails_status ON trails(status);
CREATE INDEX idx_modules_trail_id ON modules(trail_id);
CREATE INDEX idx_pills_module_id ON pills(module_id);
CREATE INDEX idx_enrollments_user_id ON enrollments(user_id);
CREATE INDEX idx_enrollments_trail_id ON enrollments(trail_id);
CREATE INDEX idx_enrollments_status ON enrollments(status);
CREATE INDEX idx_progress_enrollment_id ON progress(enrollment_id);
CREATE INDEX idx_progress_pill_id ON progress(pill_id);

-- ================================
-- RLS POLICIES — USERS
-- ================================
CREATE POLICY "users_see_own_company"
ON users FOR SELECT
USING (company_id = (SELECT company_id FROM users WHERE id = auth.uid()));

CREATE POLICY "users_update_own_profile"
ON users FOR UPDATE
USING (id = auth.uid());

-- ================================
-- RLS POLICIES — TRAILS
-- ================================
-- Gestores veem todas trilhas da empresa
CREATE POLICY "managers_see_all_trails"
ON trails FOR SELECT
USING (
  company_id = (SELECT company_id FROM users WHERE id = auth.uid())
  AND (SELECT role FROM users WHERE id = auth.uid()) IN ('admin', 'manager')
);

-- Colaboradores veem apenas trilhas publicadas
CREATE POLICY "collaborators_see_published_trails"
ON trails FOR SELECT
USING (
  company_id = (SELECT company_id FROM users WHERE id = auth.uid())
  AND status = 'published'
  AND (SELECT role FROM users WHERE id = auth.uid()) = 'collaborator'
);

-- Gestores criam trilhas
CREATE POLICY "managers_create_trails"
ON trails FOR INSERT
WITH CHECK (
  company_id = (SELECT company_id FROM users WHERE id = auth.uid())
  AND (SELECT role FROM users WHERE id = auth.uid()) IN ('admin', 'manager')
);

-- Gestores editam trilhas da empresa
CREATE POLICY "managers_update_trails"
ON trails FOR UPDATE
USING (
  company_id = (SELECT company_id FROM users WHERE id = auth.uid())
  AND (SELECT role FROM users WHERE id = auth.uid()) IN ('admin', 'manager')
);

-- ================================
-- RLS POLICIES — ENROLLMENTS
-- ================================
CREATE POLICY "users_see_own_enrollments"
ON enrollments FOR SELECT
USING (user_id = auth.uid());

CREATE POLICY "managers_see_company_enrollments"
ON enrollments FOR SELECT
USING (
  (SELECT role FROM users WHERE id = auth.uid()) IN ('admin', 'manager')
  AND trail_id IN (
    SELECT id FROM trails
    WHERE company_id = (SELECT company_id FROM users WHERE id = auth.uid())
  )
);

CREATE POLICY "managers_create_enrollments"
ON enrollments FOR INSERT
WITH CHECK (
  (SELECT role FROM users WHERE id = auth.uid()) IN ('admin', 'manager')
);

-- ================================
-- RLS POLICIES — PROGRESS
-- ================================
CREATE POLICY "users_see_own_progress"
ON progress FOR SELECT
USING (
  enrollment_id IN (
    SELECT id FROM enrollments WHERE user_id = auth.uid()
  )
);

CREATE POLICY "users_update_own_progress"
ON progress FOR ALL
USING (
  enrollment_id IN (
    SELECT id FROM enrollments WHERE user_id = auth.uid()
  )
);

-- Gestores veem progresso dos colaboradores da empresa
CREATE POLICY "managers_see_company_progress"
ON progress FOR SELECT
USING (
  (SELECT role FROM users WHERE id = auth.uid()) IN ('admin', 'manager')
);

-- ================================
-- FUNÇÃO: atualizar updated_at automaticamente
-- ================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_companies_updated_at BEFORE UPDATE ON companies
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_trails_updated_at BEFORE UPDATE ON trails
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_enrollments_updated_at BEFORE UPDATE ON enrollments
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_progress_updated_at BEFORE UPDATE ON progress
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
