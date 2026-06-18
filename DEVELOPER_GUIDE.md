# EvolueGente — Guia do Desenvolvedor

> Este guia é para quem vai trabalhar no código do EvolueGente. Leia do início ao fim antes de começar.

---

## 1. Entendendo o Produto

Antes de codar, leia:
1. `README.md` — visão geral e contexto do produto
2. `ARCHITECTURE.md` — decisões técnicas e como tudo se conecta
3. `DATABASE.md` — todas as tabelas e relacionamentos
4. `ROADMAP.md` — o que já foi feito e o que vem a seguir

---

## 2. Pré-requisitos

Para trabalhar neste projeto, você precisa ter instalado:

- **Node.js** 18+ (`node --version`)
- **npm** ou **pnpm**
- **Git**
- Conta no **GitHub**
- Conta no **Supabase** (gratuita para dev)
- Conta na **Vercel** (gratuita para deploy)
- Editor recomendado: **VS Code** com extensões:
  - ESLint
  - Prettier
  - Tailwind CSS IntelliSense
  - TypeScript

---

## 3. Setup Inicial

### Clonar e instalar

```bash
git clone https://github.com/[usuario]/evoluegente.git
cd evoluegente
npm install
```

### Configurar Supabase para desenvolvimento

1. Acesse [app.supabase.com](https://app.supabase.com)
2. Crie um novo projeto chamado `evoluegente-dev`
3. Vá em **Settings → API** e copie:
   - `Project URL`
   - `anon public` key
   - `service_role` key (secreta — nunca commitar)
4. Crie o arquivo `.env.local` na raiz:

```env
NEXT_PUBLIC_SUPABASE_URL=https://SEU-PROJETO.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=SUA-ANON-KEY
SUPABASE_SERVICE_ROLE_KEY=SUA-SERVICE-ROLE-KEY
```

### Criar o banco de dados

1. No painel do Supabase, vá em **SQL Editor**
2. Execute os scripts em `supabase/migrations/` na ordem numérica
3. Execute `supabase/seed.sql` para ter dados de teste

### Rodar localmente

```bash
npm run dev
# Acesse http://localhost:3000
```

---

## 4. Fluxo de Trabalho com Git

### Branches

```
main          → produção (nunca commitar direto)
staging       → ambiente de homologação
develop       → desenvolvimento (branch base para features)
feature/xxx   → cada nova feature
fix/xxx       → cada correção de bug
```

### Como criar uma feature

```bash
# Sempre partir do develop atualizado
git checkout develop
git pull origin develop

# Criar branch da feature
git checkout -b feature/nome-da-feature

# Desenvolver...
git add .
git commit -m "feat: descrição do que foi feito"

# Subir para o GitHub
git push origin feature/nome-da-feature

# Abrir Pull Request no GitHub: feature/xxx → develop
```

### Convenção de commits

```
feat: nova funcionalidade
fix: correção de bug
refactor: refatoração sem mudança de comportamento
style: mudanças de estilo/formatação
docs: documentação
chore: configurações, dependências
```

---

## 5. Estrutura do Código

### Como criar um novo Server Component (página)

```typescript
// app/(dashboard)/trilhas/page.tsx
import { createServerClient } from '@/lib/supabase/server'
import { TrailList } from '@/components/dashboard/TrailList'

export default async function TrailsPage() {
  const supabase = createServerClient()
  
  const { data: trails, error } = await supabase
    .from('trails')
    .select('*')
    .order('created_at', { ascending: false })
  
  if (error) {
    // tratar erro
  }
  
  return <TrailList trails={trails ?? []} />
}
```

### Como criar um Client Component (com interatividade)

```typescript
// components/dashboard/CreateTrailButton.tsx
'use client'

import { useState } from 'react'
import { createBrowserClient } from '@/lib/supabase/client'

export function CreateTrailButton() {
  const [loading, setLoading] = useState(false)
  const supabase = createBrowserClient()
  
  async function handleCreate() {
    setLoading(true)
    // lógica...
    setLoading(false)
  }
  
  return (
    <button onClick={handleCreate} disabled={loading}>
      {loading ? 'Criando...' : 'Nova Trilha'}
    </button>
  )
}
```

### Cliente Supabase

```typescript
// lib/supabase/server.ts — use em Server Components
import { createServerClient as createClient } from '@supabase/ssr'

export function createServerClient() {
  // configuração com cookies do Next.js
}

// lib/supabase/client.ts — use em Client Components
import { createBrowserClient as createClient } from '@supabase/ssr'

export function createBrowserClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}
```

---

## 6. Acessando Dados com Segurança

### Regra de ouro: sempre filtrar por empresa

```typescript
// ✅ CORRETO — sempre inclua o company_id
const { data } = await supabase
  .from('trails')
  .select('*')
  .eq('company_id', user.company_id)

// ❌ ERRADO — sem filtro, usuário pode ver dados de outra empresa
const { data } = await supabase
  .from('trails')
  .select('*')
```

Embora o RLS já proteja no banco, é boa prática filtrar explicitamente no código também.

### Como obter o usuário atual

```typescript
// No Server Component
const { data: { user } } = await supabase.auth.getUser()
const { data: userProfile } = await supabase
  .from('users')
  .select('*')
  .eq('id', user.id)
  .single()
```

---

## 7. Estilização com Tailwind

### Cores da marca — SEMPRE via CSS variables

```tsx
// ✅ CORRETO
<button className="bg-[var(--color-primary)] text-white">
  Salvar
</button>

// ❌ ERRADO — cor hardcoded quebra o white-label
<button className="bg-indigo-600 text-white">
  Salvar
</button>
```

### Classes comuns do projeto

```
Botão primário:   bg-[var(--color-primary)] text-white px-4 py-2 rounded-lg
Botão secundário: border border-gray-300 text-gray-700 px-4 py-2 rounded-lg
Card:             bg-white rounded-xl shadow-sm border border-gray-100 p-6
Input:            border border-gray-300 rounded-lg px-3 py-2 w-full focus:outline-none focus:ring-2
Badge verde:      bg-green-100 text-green-700 text-xs px-2 py-1 rounded-full
Badge cinza:      bg-gray-100 text-gray-600 text-xs px-2 py-1 rounded-full
```

---

## 8. Tratamento de Erros

Sempre trate erros nas queries. Mostre estados de loading e erro no UI.

```typescript
// Padrão para Server Components
const { data, error } = await supabase.from('trails').select('*')

if (error) {
  console.error('Erro ao carregar trilhas:', error)
  return <div>Erro ao carregar trilhas. Tente novamente.</div>
}

if (!data || data.length === 0) {
  return <EmptyState message="Nenhuma trilha criada ainda." />
}
```

---

## 9. O que NÃO fazer

- ❌ Nunca expor `SUPABASE_SERVICE_ROLE_KEY` em componentes client-side
- ❌ Nunca fazer queries sem filtro de `company_id`
- ❌ Nunca usar cores hardcoded (sempre CSS variables)
- ❌ Nunca commitar direto na `main`
- ❌ Nunca commitar o arquivo `.env.local`
- ❌ Nunca criar uma feature nova sem entender as já existentes

---

## 10. Rodando em Produção

O deploy acontece automaticamente quando um PR é mergeado na `main`:
1. Vercel detecta o push
2. Build do Next.js é executado
3. Se o build passar, o deploy acontece
4. Se falhar, o deploy anterior permanece ativo

Para fazer o deploy manualmente: `vercel --prod` (precisa da CLI da Vercel instalada).

---

## 11. Dúvidas?

- Leia a documentação primeiro (este guia + README + ARCHITECTURE + DATABASE)
- Verifique o ROADMAP para entender o contexto da feature
- Consulte a documentação do [Next.js](https://nextjs.org/docs), [Supabase](https://supabase.com/docs) e [Tailwind](https://tailwindcss.com/docs)

---

*Documentação mantida pela equipe EvolueGente. Última atualização: Junho 2026.*
