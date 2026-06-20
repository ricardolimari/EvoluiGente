# EvoluiGente — Banco de Dados (Schema)

> Este documento descreve todas as tabelas, relacionamentos e políticas de segurança (RLS) do banco PostgreSQL via Supabase.

---

## Visão Geral do Schema

```
companies (empresas)
    └── users (gestores e colaboradores)
    └── brand_configs (configuração white-label)
    └── trails (trilhas de aprendizado)
            └── modules (módulos da trilha)
                    └── pills (pílulas de conteúdo)
                            └── quiz_questions (perguntas de quiz)
    └── enrollments (matrículas de colaboradores em trilhas)
            └── progress (progresso por pílula)
    └── certificates (certificados emitidos)
```

---

## Tabelas

### `companies` — Empresas (tenants)

```sql
CREATE TABLE companies (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name          TEXT NOT NULL,
  slug          TEXT UNIQUE NOT NULL,       -- usado na URL: evoluigente.com/empresa-slug
  plan          TEXT NOT NULL DEFAULT 'starter', -- starter | growth | pro | enterprise
  max_users     INT NOT NULL DEFAULT 10,
  active        BOOLEAN NOT NULL DEFAULT true,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);
```

---

### `brand_configs` — Configuração White-Label

```sql
CREATE TABLE brand_configs (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id      UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  platform_name   TEXT NOT NULL DEFAULT 'Minha Plataforma',
  logo_url        TEXT,                       -- URL no Supabase Storage
  primary_color   TEXT NOT NULL DEFAULT '#6366F1',   -- hex
  secondary_color TEXT NOT NULL DEFAULT '#F59E0B',   -- hex
  custom_domain   TEXT,                       -- domínio personalizado (futuro)
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(company_id)
);
```

---

### `users` — Usuários (Gestores e Colaboradores)

```sql
-- Esta tabela espelha/estende o auth.users do Supabase
CREATE TABLE users (
  id            UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  company_id    UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  full_name     TEXT NOT NULL,
  email         TEXT NOT NULL,
  role          TEXT NOT NULL DEFAULT 'collaborator', -- admin | manager | collaborator
  avatar_url    TEXT,
  active        BOOLEAN NOT NULL DEFAULT true,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);
```

**Roles:**
- `admin` — Super admin da instância (uso interno/EvoluiGente)
- `manager` — Gestor da empresa (cria trilhas, vê relatórios)
- `collaborator` — Colaborador (faz os treinamentos)

---

### `trails` — Trilhas de Aprendizado

```sql
CREATE TABLE trails (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id    UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  created_by    UUID NOT NULL REFERENCES users(id),
  title         TEXT NOT NULL,
  description   TEXT,
  cover_url     TEXT,                        -- imagem de capa
  status        TEXT NOT NULL DEFAULT 'draft', -- draft | published | archived
  order_index   INT NOT NULL DEFAULT 0,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);
```

---

### `modules` — Módulos de uma Trilha

```sql
CREATE TABLE modules (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trail_id      UUID NOT NULL REFERENCES trails(id) ON DELETE CASCADE,
  title         TEXT NOT NULL,
  description   TEXT,
  order_index   INT NOT NULL DEFAULT 0,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);
```

---

### `pills` — Pílulas de Conteúdo

```sql
CREATE TABLE pills (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  module_id     UUID NOT NULL REFERENCES modules(id) ON DELETE CASCADE,
  title         TEXT NOT NULL,
  type          TEXT NOT NULL,               -- video | text | quiz | pdf
  content_url   TEXT,                        -- URL do vídeo/PDF no Storage
  content_text  TEXT,                        -- conteúdo em texto/markdown
  duration_sec  INT,                         -- duração estimada em segundos
  order_index   INT NOT NULL DEFAULT 0,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);
```

---

### `quiz_questions` — Perguntas de Quiz

```sql
CREATE TABLE quiz_questions (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pill_id       UUID NOT NULL REFERENCES pills(id) ON DELETE CASCADE,
  question      TEXT NOT NULL,
  options       JSONB NOT NULL,              -- array de strings com as opções
  correct_index INT NOT NULL,               -- índice da resposta correta (0-based)
  order_index   INT NOT NULL DEFAULT 0,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- Exemplo de options: ["Opção A", "Opção B", "Opção C", "Opção D"]
```

---

### `enrollments` — Matrículas

```sql
CREATE TABLE enrollments (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  trail_id      UUID NOT NULL REFERENCES trails(id) ON DELETE CASCADE,
  assigned_by   UUID REFERENCES users(id),  -- quem matriculou
  status        TEXT NOT NULL DEFAULT 'pending', -- pending | in_progress | completed
  completed_at  TIMESTAMPTZ,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, trail_id)
);
```

---

### `progress` — Progresso por Pílula

```sql
CREATE TABLE progress (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  enrollment_id   UUID NOT NULL REFERENCES enrollments(id) ON DELETE CASCADE,
  pill_id         UUID NOT NULL REFERENCES pills(id) ON DELETE CASCADE,
  completed       BOOLEAN NOT NULL DEFAULT false,
  score           INT,                        -- % de acerto no quiz (0-100)
  completed_at    TIMESTAMPTZ,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(enrollment_id, pill_id)
);
```

---

### `certificates` — Certificados

```sql
CREATE TABLE certificates (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  enrollment_id   UUID NOT NULL REFERENCES enrollments(id) ON DELETE CASCADE,
  user_id         UUID NOT NULL REFERENCES users(id),
  trail_id        UUID NOT NULL REFERENCES trails(id),
  issued_at       TIMESTAMPTZ DEFAULT NOW(),
  certificate_url TEXT,                       -- PDF gerado no Storage
  UNIQUE(enrollment_id)
);
```

---

## Row Level Security (RLS)

Toda tabela deve ter RLS ativado. As políticas garantem que usuários só acessam dados da própria empresa.

### Exemplo de políticas para `trails`

```sql
-- Ativar RLS
ALTER TABLE trails ENABLE ROW LEVEL SECURITY;

-- Gestores veem trilhas da própria empresa
CREATE POLICY "managers_see_own_company_trails"
ON trails FOR SELECT
USING (
  company_id = (SELECT company_id FROM users WHERE id = auth.uid())
);

-- Gestores criam trilhas na própria empresa
CREATE POLICY "managers_create_trails"
ON trails FOR INSERT
WITH CHECK (
  company_id = (SELECT company_id FROM users WHERE id = auth.uid())
  AND (SELECT role FROM users WHERE id = auth.uid()) IN ('admin', 'manager')
);

-- Colaboradores veem apenas trilhas publicadas da própria empresa
CREATE POLICY "collaborators_see_published_trails"
ON trails FOR SELECT
USING (
  company_id = (SELECT company_id FROM users WHERE id = auth.uid())
  AND status = 'published'
);
```

> Aplicar políticas semelhantes para todas as tabelas, sempre filtrando por `company_id`.

---

## Índices Recomendados

```sql
CREATE INDEX idx_users_company_id ON users(company_id);
CREATE INDEX idx_trails_company_id ON trails(company_id);
CREATE INDEX idx_enrollments_user_id ON enrollments(user_id);
CREATE INDEX idx_enrollments_trail_id ON enrollments(trail_id);
CREATE INDEX idx_progress_enrollment_id ON progress(enrollment_id);
CREATE INDEX idx_pills_module_id ON pills(module_id);
CREATE INDEX idx_modules_trail_id ON modules(trail_id);
```

---

## Diagrama de Relacionamentos

```
companies
  ├── brand_configs (1:1)
  ├── users (1:N)
  │     └── enrollments (1:N)
  │           └── progress (1:N)
  └── trails (1:N)
        └── modules (1:N)
              └── pills (1:N)
                    └── quiz_questions (1:N)

enrollments ──── trails (N:1)
enrollments ──── users (N:1)
certificates ──── enrollments (1:1)
```

---

*Documentação mantida pela equipe EvoluiGente. Última atualização: Junho 2026.*
