# PROMPT MESTRE — EvolueGente
# Cole este prompt inteiro em uma nova conversa no Claude para começar o desenvolvimento

---

Você vai me ajudar a construir o **EvolueGente**, um SaaS B2B de microlearning white-label para pequenas e médias empresas brasileiras. Vou te passar toda a documentação do projeto abaixo. Leia tudo antes de começar qualquer código.

---

## VISÃO GERAL DO PRODUTO

O EvolueGente é uma plataforma onde:
- **Eu (Super Admin)** crio empresas clientes e gerencio a plataforma
- **Gestores** (donos de empresa ou RH) criam trilhas de treinamento e gerenciam colaboradores
- **Colaboradores** (funcionários) fazem os treinamentos e recebem certificados

É white-label: cada empresa vê a plataforma com sua própria logo e cores.

---

## STACK TECNOLÓGICA

- **Frontend:** Next.js 14 com App Router
- **Estilização:** Tailwind CSS
- **Backend/Auth/Banco:** Supabase (PostgreSQL + Auth + Storage)
- **Deploy:** Vercel
- **Linguagem:** TypeScript

---

## ESTRUTURA DE PASTAS DO PROJETO

```
evoluegente/
├── app/
│   ├── (auth)/
│   │   └── login/
│   │       └── page.tsx
│   ├── (admin)/
│   │   ├── layout.tsx
│   │   └── admin/
│   │       └── page.tsx
│   ├── (dashboard)/
│   │   ├── layout.tsx
│   │   └── dashboard/
│   │       ├── page.tsx
│   │       ├── colaboradores/
│   │       ├── trilhas/
│   │       ├── relatorios/
│   │       └── configuracoes/
│   ├── (player)/
│   │   ├── layout.tsx
│   │   └── home/
│   │       ├── page.tsx
│   │       └── trilha/[id]/
│   └── api/
├── components/
│   ├── ui/
│   ├── dashboard/
│   └── player/
├── lib/
│   ├── supabase/
│   │   ├── client.ts
│   │   └── server.ts
│   ├── utils.ts
│   └── types.ts
├── middleware.ts
└── hooks/
```

---

## BANCO DE DADOS — TODAS AS TABELAS

```sql
-- COMPANIES (empresas clientes)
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

-- BRAND_CONFIGS (configuração white-label por empresa)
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

-- USERS (espelha auth.users + dados do perfil)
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

-- TRAILS (trilhas de aprendizado)
CREATE TABLE trails (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id    UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  created_by    UUID NOT NULL REFERENCES users(id),
  title         TEXT NOT NULL,
  description   TEXT,
  cover_url     TEXT,
  status        TEXT NOT NULL DEFAULT 'draft', -- draft | published | archived
  order_index   INT NOT NULL DEFAULT 0,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);

-- MODULES (módulos dentro de uma trilha)
CREATE TABLE modules (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trail_id      UUID NOT NULL REFERENCES trails(id) ON DELETE CASCADE,
  title         TEXT NOT NULL,
  description   TEXT,
  order_index   INT NOT NULL DEFAULT 0,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);

-- PILLS (pílulas de conteúdo: vídeo, texto, quiz, pdf)
CREATE TABLE pills (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  module_id     UUID NOT NULL REFERENCES modules(id) ON DELETE CASCADE,
  title         TEXT NOT NULL,
  type          TEXT NOT NULL, -- video | text | quiz | pdf
  content_url   TEXT,
  content_text  TEXT,
  duration_sec  INT,
  order_index   INT NOT NULL DEFAULT 0,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);

-- QUIZ_QUESTIONS (perguntas de quiz)
CREATE TABLE quiz_questions (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pill_id       UUID NOT NULL REFERENCES pills(id) ON DELETE CASCADE,
  question      TEXT NOT NULL,
  options       JSONB NOT NULL,
  correct_index INT NOT NULL,
  order_index   INT NOT NULL DEFAULT 0,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- ENROLLMENTS (matrícula de colaborador em trilha)
CREATE TABLE enrollments (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  trail_id      UUID NOT NULL REFERENCES trails(id) ON DELETE CASCADE,
  assigned_by   UUID REFERENCES users(id),
  status        TEXT NOT NULL DEFAULT 'pending', -- pending | in_progress | completed
  completed_at  TIMESTAMPTZ,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, trail_id)
);

-- PROGRESS (progresso por pílula)
CREATE TABLE progress (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  enrollment_id   UUID NOT NULL REFERENCES enrollments(id) ON DELETE CASCADE,
  pill_id         UUID NOT NULL REFERENCES pills(id) ON DELETE CASCADE,
  completed       BOOLEAN NOT NULL DEFAULT false,
  score           INT,
  completed_at    TIMESTAMPTZ,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(enrollment_id, pill_id)
);

-- CERTIFICATES (certificados emitidos)
CREATE TABLE certificates (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  enrollment_id   UUID NOT NULL REFERENCES enrollments(id) ON DELETE CASCADE,
  user_id         UUID NOT NULL REFERENCES users(id),
  trail_id        UUID NOT NULL REFERENCES trails(id),
  issued_at       TIMESTAMPTZ DEFAULT NOW(),
  certificate_url TEXT,
  UNIQUE(enrollment_id)
);
```

---

## OS TRÊS PERFIS DE ACESSO

### Super Admin (role = 'admin')
- Acessa `/admin`
- Cria e gerencia empresas no sistema
- Define planos das empresas
- Vê tudo — não é limitado por company_id
- Sou eu, a dona da plataforma

### Gestor da Empresa (role = 'manager')
- Acessa `/dashboard`
- Cria trilhas, módulos e pílulas de conteúdo
- Cadastra e convida colaboradores
- Atribui trilhas a colaboradores
- Configura white-label (logo e cores) da empresa
- Vê relatórios de progresso
- Só vê dados da própria empresa (isolado por company_id)

### Colaborador (role = 'collaborator')
- Acessa `/home`
- Vê apenas trilhas publicadas atribuídas a ele
- Assiste pílulas, faz quizzes
- Vê próprio progresso
- Baixa certificados ao concluir trilha
- Não cria nada, não vê outros usuários

---

## REDIRECIONAMENTO PÓS-LOGIN

Após o login, o middleware deve ler o `role` do usuário na tabela `users` e redirecionar:
- `admin` → `/admin`
- `manager` → `/dashboard`
- `collaborator` → `/home`

---

## WHITE-LABEL

Ao carregar o layout, buscar o `brand_config` da empresa do usuário e injetar como CSS custom properties:
```typescript
style={{
  '--color-primary': brandConfig.primary_color,
  '--color-secondary': brandConfig.secondary_color,
}}
```
Todos os componentes devem usar `var(--color-primary)` e nunca cores hardcoded.

---

## SEGURANÇA — REGRA DE OURO

Toda query ao banco DEVE filtrar por `company_id`. O RLS do Supabase garante no banco, mas o código também deve filtrar explicitamente:

```typescript
// SEMPRE assim:
const { data } = await supabase
  .from('trails')
  .select('*')
  .eq('company_id', user.company_id)

// NUNCA assim (sem filtro):
const { data } = await supabase.from('trails').select('*')
```

---

## VARIÁVEIS DE AMBIENTE NECESSÁRIAS

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

---

## CONVENÇÕES DE CÓDIGO

- Componentes React: PascalCase (`TrailCard.tsx`)
- Funções/variáveis: camelCase (`getUserProgress`)
- Arquivos utilitários: kebab-case (`format-date.ts`)
- Tabelas do banco: snake_case (já definidas acima)
- Sempre tipar props com TypeScript
- Sempre tratar erros das queries Supabase
- Sempre mostrar estados de loading e empty state

---

## O QUE CONSTRUIR PRIMEIRO (Fase 1 — MVP)

Na ordem exata abaixo, uma tela de cada vez:

1. **Setup do projeto** — Next.js 14 + Tailwind + Supabase configurados
2. **Tela de Login** — com redirecionamento por role
3. **Middleware** — proteção de rotas por role
4. **Layout do Dashboard** — sidebar + header para o gestor
5. **Página inicial do Dashboard** — resumo com cards (total de colaboradores, trilhas, conclusões)
6. **Listagem de Trilhas** — com status (rascunho/publicada)
7. **Criar/Editar Trilha** — formulário simples
8. **Criar Módulo dentro da Trilha**
9. **Criar Pílula de texto** dentro do módulo
10. **Publicar Trilha**
11. **Layout da área do Colaborador** — header simples
12. **Home do Colaborador** — trilhas atribuídas com progresso
13. **Tela da Trilha** — lista de módulos e pílulas
14. **Visualizador de Pílula** — texto + botão de concluir
15. **Cadastro de Colaboradores** — listagem + convidar por e-mail
16. **Atribuir trilha a colaborador**

---

## INSTRUÇÃO PARA O CLAUDE

Comece pelo item 1 da lista acima. Crie todos os arquivos necessários para que eu possa baixar e rodar localmente com `npm run dev`. Após cada etapa, pergunte se está funcionando antes de avançar para a próxima. Se eu reportar algum erro, corrija antes de continuar.

Gere arquivos completos e funcionais — não use comentários como `// implementar depois` ou `// adicionar lógica aqui`. Cada arquivo deve estar pronto para uso.

---
