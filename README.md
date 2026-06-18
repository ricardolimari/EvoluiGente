# EvolueGente — Documentação do Projeto

> Plataforma B2B de microlearning white-label para pequenas e médias empresas brasileiras.

---

## Índice

1. [Visão Geral](#1-visão-geral)
2. [Problema que Resolve](#2-problema-que-resolve)
3. [Público-Alvo](#3-público-alvo)
4. [Proposta de Valor](#4-proposta-de-valor)
5. [Stack Tecnológica](#5-stack-tecnológica)
6. [Estrutura de Repositório](#6-estrutura-de-repositório)
7. [Fluxo de Funcionamento](#7-fluxo-de-funcionamento)
8. [Módulos do Produto](#8-módulos-do-produto)
9. [Modelo de Negócio](#9-modelo-de-negócio)
10. [Como Começar (Setup Local)](#10-como-começar-setup-local)
11. [Links Importantes](#11-links-importantes)

---

## 1. Visão Geral

O **EvolueGente** é um SaaS B2B de microlearning com arquitetura **white-label**. Empresas contratantes (clientes B2B) recebem uma plataforma de treinamento com a própria marca, onde cadastram colaboradores e criam ou consomem trilhas de aprendizado em formato de pílulas curtas (microlearning).

O produto é especialmente desenhado para **PMEs brasileiras** que não possuem RH estruturado, mas precisam capacitar equipes de forma rápida, barata e rastreável.

---

## 2. Problema que Resolve

Pequenas e médias empresas enfrentam:

- **Falta de orçamento** para LMS corporativos tradicionais (Moodle, Docebo, TalentLMS)
- **Falta de tempo** dos colaboradores para treinamentos longos
- **Ausência de RH estruturado** para gerenciar capacitação
- **Alta rotatividade** que exige onboarding rápido e padronizado
- **Nenhum dado** sobre engajamento e evolução dos funcionários

O EvolueGente resolve isso com pílulas de 3–5 minutos, acesso mobile-first, e painel simples para o gestor acompanhar tudo.

---

## 3. Público-Alvo

### Cliente Direto (B2B — quem paga)
- Micro e pequenas empresas (5–200 funcionários)
- Setores: varejo, clínicas, salões, imobiliárias, escritórios de serviços, franquias
- Perfil do decisor: dono do negócio ou gerente operacional, não TI

### Usuário Final (quem usa no dia a dia)
- Colaborador da empresa contratante
- Perfil: baixa familiaridade com tecnologia, acessa pelo celular
- Motivação: cumprir treinamentos obrigatórios, receber certificados

---

## 4. Proposta de Valor

| Para o Gestor | Para o Colaborador |
|---|---|
| Plataforma com a marca da empresa | Treinamentos rápidos (3–5 min) |
| Painel com relatórios de progresso | Acesso pelo celular |
| Criação fácil de trilhas | Certificados ao concluir |
| Onboarding de novos colaboradores | Interface simples e intuitiva |
| Preço acessível para PME | — |

**Diferencial competitivo:** White-label real (logo, cores, domínio próprio), preço de PME, setup em minutos, sem necessidade de TI.

---

## 5. Stack Tecnológica

| Camada | Tecnologia | Justificativa |
|---|---|---|
| **Frontend** | Next.js 14 (App Router) | SSR, performance, SEO, ecossistema React |
| **Estilização** | Tailwind CSS | Agilidade, consistência, responsividade |
| **Backend/BaaS** | Supabase | Auth, banco, storage, realtime — tudo integrado |
| **Banco de Dados** | PostgreSQL (via Supabase) | Relacional, robusto, RLS nativo |
| **Autenticação** | Supabase Auth | Magic link, email/senha, Google OAuth |
| **Storage** | Supabase Storage | Upload de vídeos, imagens, PDFs dos cursos |
| **Hospedagem** | Vercel | Deploy automático, integração com Next.js |
| **Gerenciamento de código** | GitHub | Versionamento, colaboração |

---

## 6. Estrutura de Repositório

```
evoluegente/
├── app/                        # Next.js App Router
│   ├── (auth)/                 # Rotas de autenticação
│   │   ├── login/
│   │   └── register/
│   ├── (dashboard)/            # Área do gestor
│   │   ├── layout.tsx
│   │   ├── page.tsx            # Dashboard principal
│   │   ├── colaboradores/
│   │   ├── trilhas/
│   │   ├── relatorios/
│   │   └── configuracoes/
│   ├── (player)/               # Área do colaborador
│   │   ├── layout.tsx
│   │   ├── home/
│   │   ├── trilha/[id]/
│   │   └── certificados/
│   └── api/                    # API Routes (se necessário)
├── components/
│   ├── ui/                     # Componentes reutilizáveis (botões, inputs, modais)
│   ├── dashboard/              # Componentes específicos do painel gestor
│   └── player/                 # Componentes específicos da área do aluno
├── lib/
│   ├── supabase/
│   │   ├── client.ts           # Client-side Supabase
│   │   └── server.ts           # Server-side Supabase
│   ├── utils.ts
│   └── types.ts                # Tipagens TypeScript do projeto
├── hooks/                      # Custom hooks React
├── public/                     # Assets estáticos
├── styles/
│   └── globals.css
├── supabase/
│   ├── migrations/             # Migrações SQL do banco
│   └── seed.sql                # Dados iniciais para dev
├── .env.local.example
├── next.config.js
├── tailwind.config.js
└── package.json
```

---

## 7. Fluxo de Funcionamento

```
[Empresa (Admin)] → Cadastra empresa → Configura white-label (logo, cores)
       ↓
[Gestor] → Cria trilhas de aprendizado → Publica módulos/pílulas
       ↓
[Gestor] → Cadastra colaboradores → Atribui trilhas
       ↓
[Colaborador] → Recebe acesso → Faz login → Assiste pílulas → Conclui trilha
       ↓
[Gestor] → Vê relatório de progresso por colaborador/trilha
```

---

## 8. Módulos do Produto

### 8.1 Módulo de Empresas (Multi-tenant)
Gerencia o isolamento de dados entre empresas diferentes na mesma instância do produto.

### 8.2 Módulo White-Label
Permite que cada empresa configure:
- Logo
- Cores primária e secundária
- Nome da plataforma
- (Futuro) Domínio personalizado

### 8.3 Módulo de Usuários
- Gestores (admin da empresa)
- Colaboradores (usuários finais)
- Convite por e-mail

### 8.4 Módulo de Conteúdo
- Criação de **Trilhas** (agrupamento de módulos)
- Criação de **Módulos** (agrupamento de pílulas)
- Criação de **Pílulas** (unidade mínima: vídeo, texto, quiz)

### 8.5 Módulo de Progresso
- Rastreia pílulas assistidas por colaborador
- Calcula % de conclusão de trilha
- Gera certificado ao completar trilha

### 8.6 Módulo de Relatórios
- Painel do gestor com visão geral
- Progresso por colaborador
- Engajamento por trilha

---

## 9. Modelo de Negócio

| Plano | Colaboradores | Trilhas | Preço/mês |
|---|---|---|---|
| **Starter** | até 10 | ilimitadas | R$ 97 |
| **Growth** | até 50 | ilimitadas | R$ 247 |
| **Pro** | até 200 | ilimitadas | R$ 497 |
| **Enterprise** | sob consulta | sob consulta | sob consulta |

- Cobrança mensal ou anual (desconto de 20% anual)
- Trial gratuito de 14 dias sem cartão
- Setup incluso em todos os planos

---

## 10. Como Começar (Setup Local)

```bash
# 1. Clonar o repositório
git clone https://github.com/seu-usuario/evoluegente.git
cd evoluegente

# 2. Instalar dependências
npm install

# 3. Configurar variáveis de ambiente
cp .env.local.example .env.local
# Editar .env.local com suas credenciais do Supabase

# 4. Rodar as migrações no Supabase
# (usar o painel do Supabase ou Supabase CLI)

# 5. Iniciar servidor de desenvolvimento
npm run dev
```

### Variáveis de Ambiente Necessárias

```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=xxxx
SUPABASE_SERVICE_ROLE_KEY=xxxx
```

---

## 11. Links Importantes

- [Documentação Next.js](https://nextjs.org/docs)
- [Documentação Supabase](https://supabase.com/docs)
- [Documentação Tailwind CSS](https://tailwindcss.com/docs)
- [Painel Supabase](https://app.supabase.com)
- [Deploy Vercel](https://vercel.com)

---

*Documentação mantida pela equipe EvolueGente. Última atualização: Junho 2026.*
