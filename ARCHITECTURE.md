# EvoluiGente — Arquitetura e Decisões Técnicas

---

## 1. Arquitetura Multi-tenant

O EvoluiGente opera como uma arquitetura **multi-tenant com isolamento por linha** (row-level tenancy). Isso significa que:

- Todos os clientes (empresas) estão no **mesmo banco de dados**
- Os dados são isolados pela coluna `company_id` em cada tabela
- O isolamento é garantido pelas políticas de **Row Level Security (RLS)** do PostgreSQL/Supabase
- Cada empresa é identificada pelo seu UUID e pelo `slug` único

### Por que não um banco por empresa?
Para PMEs com volumes de dados baixos, um banco por empresa seria ineficiente operacionalmente e caro. O isolamento por RLS é seguro e escalável para o estágio atual do produto.

---

## 2. Autenticação e Sessões

### Fluxo de Login
```
Usuário acessa /login
    ↓
Supabase Auth (email + senha ou magic link)
    ↓
Token JWT retornado com claims do usuário
    ↓
Middleware Next.js lê o token e redireciona:
    - role = manager  → /dashboard
    - role = collaborator → /home (área do aluno)
```

### Middleware de Proteção de Rotas (`middleware.ts`)
```typescript
// Rotas protegidas por papel
const MANAGER_ROUTES = ['/dashboard']
const COLLABORATOR_ROUTES = ['/home', '/trilha']

// O middleware verifica o JWT e o campo role na tabela users
// Redireciona para /login se não autenticado
// Redireciona para a rota correta se o papel não bater
```

### Sessão do Usuário
- O Supabase gerencia tokens JWT automaticamente
- O `company_id` e `role` do usuário são carregados uma vez e disponibilizados via Context API do React
- Nunca expor `SUPABASE_SERVICE_ROLE_KEY` no frontend

---

## 3. Separação de Contextos (Gestor vs Colaborador)

O produto tem **duas interfaces distintas** que coexistem no mesmo projeto:

| Contexto | URL Base | Quem acessa | Função |
|---|---|---|---|
| **Dashboard (Gestor)** | `/dashboard/*` | Managers | Criar trilhas, gerenciar colaboradores, ver relatórios |
| **Player (Colaborador)** | `/home/*`, `/trilha/*` | Collaborators | Fazer treinamentos, ver certificados |
| **Auth** | `/login`, `/register` | Todos | Autenticação |

Cada contexto tem seu próprio `layout.tsx` com navegação, sidebar e header diferentes.

---

## 4. White-Label

### Como Funciona
1. Quando o usuário faz login, carregamos o `brand_config` da empresa via Supabase
2. Os valores (cores, logo, nome) são injetados como **CSS Custom Properties** no `layout.tsx` raiz:

```typescript
// app/layout.tsx
const brandConfig = await getBrandConfig(company_id)

return (
  <html style={{
    '--color-primary': brandConfig.primary_color,
    '--color-secondary': brandConfig.secondary_color,
  }}>
    ...
  </html>
)
```

3. Todos os componentes usam `var(--color-primary)` em vez de cores hardcoded
4. O logo é carregado do Supabase Storage

### Limitação Atual
O domínio personalizado (ex: `treinamentos.minhaempresa.com.br`) é uma feature futura. Hoje o acesso é por `/empresa-slug`.

---

## 5. Upload de Conteúdo

### Vídeos e PDFs
- Upload direto para **Supabase Storage** via cliente
- Buckets organizados por empresa: `company-{company_id}/trails/{trail_id}/`
- Políticas de Storage espelham o RLS do banco
- Tamanho máximo: 500MB por arquivo (ajustável)

### Progresso de Vídeo
- O frontend rastreia quando o colaborador chega a **80% do vídeo** como "assistido"
- Quando atingido, faz um UPSERT na tabela `progress`

---

## 6. Cálculo de Progresso

### % de conclusão de uma Trilha
```
total_pills = COUNT de pills nas trilhas matriculadas
completed_pills = COUNT de progress WHERE completed = true
percentage = (completed_pills / total_pills) * 100
```

### Status da Matrícula
- `pending` → Nenhuma pílula iniciada
- `in_progress` → Pelo menos 1 pílula concluída
- `completed` → Todas as pílulas concluídas → dispara geração de certificado

---

## 7. Certificados

- Gerados automaticamente quando `enrollment.status` muda para `completed`
- Implementação inicial: PDF gerado no frontend com a biblioteca `jsPDF`
- O PDF é salvo no Supabase Storage e a URL é registrada em `certificates.certificate_url`
- O certificado inclui: nome do colaborador, nome da trilha, data de conclusão, logo da empresa

---

## 8. Convenções de Código

### Nomenclatura
- Componentes React: `PascalCase` → `TrailCard.tsx`
- Funções e variáveis: `camelCase` → `getUserProgress()`
- Arquivos de utilidade: `kebab-case` → `format-date.ts`
- Tabelas do banco: `snake_case` → `quiz_questions`

### Estrutura de Componentes
```typescript
// Sempre tipar props explicitamente
interface TrailCardProps {
  trail: Trail
  onSelect: (id: string) => void
}

export function TrailCard({ trail, onSelect }: TrailCardProps) {
  // ...
}
```

### Queries Supabase
- Sempre usar o **client server-side** em Server Components
- Usar o **client client-side** apenas em Client Components com interatividade
- Tratar erros de todas as queries

```typescript
// ✅ Correto
const { data, error } = await supabase
  .from('trails')
  .select('*')
  .eq('company_id', companyId)

if (error) throw error

// ❌ Evitar
const { data } = await supabase.from('trails').select('*') // sem filtro de empresa
```

### Tailwind CSS
- Preferir classes utilitárias diretas
- Criar componentes reutilizáveis para padrões repetidos (botões, cards, badges)
- Cores da marca SEMPRE via CSS custom properties, nunca hardcoded

---

## 9. Variáveis de Ambiente

| Variável | Onde usar | Descrição |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Frontend + Backend | URL do projeto Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Frontend | Chave anônima (pública) |
| `SUPABASE_SERVICE_ROLE_KEY` | Somente Backend/API Routes | Chave de serviço (secreta — nunca expor) |

---

## 10. Deploy e Ambientes

| Ambiente | Branch | URL |
|---|---|---|
| **Desenvolvimento** | `develop` | `localhost:3000` |
| **Staging** | `staging` | `evoluigente-staging.vercel.app` |
| **Produção** | `main` | `evoluigente.com.br` |

- Cada ambiente tem seu próprio projeto no Supabase
- Variáveis de ambiente configuradas no painel da Vercel por ambiente

---

*Documentação mantida pela equipe EvoluiGente. Última atualização: Junho 2026.*
