# EvoluiGente — Roadmap de Desenvolvimento

> Prioridade máxima: chegar ao MVP funcional com o mínimo de features para validar pagamento.

---

## Filosofia de Desenvolvimento

**Princípio:** Construir uma tela de cada vez, garantindo que funciona antes de avançar.

**Não construir** features complexas antes de validar as básicas. Cada fase deve resultar em algo utilizável.

---

## FASE 1 — Fundação (MVP Core)
*Objetivo: Uma empresa consegue criar uma trilha e um colaborador consegue assistir*

### 1.1 Setup do Projeto
- [ ] Criar repositório no GitHub
- [ ] Inicializar projeto Next.js 14 com App Router
- [ ] Configurar Tailwind CSS
- [ ] Configurar Supabase (projeto + variáveis de ambiente)
- [ ] Criar estrutura de pastas conforme documentação
- [ ] Deploy inicial na Vercel (mesmo vazio)

### 1.2 Banco de Dados
- [ ] Criar todas as tabelas conforme DATABASE.md
- [ ] Configurar RLS em todas as tabelas
- [ ] Criar índices recomendados
- [ ] Inserir dados de seed para desenvolvimento (empresa teste + usuários)

### 1.3 Autenticação
- [ ] Tela de Login (`/login`)
- [ ] Lógica de redirecionamento por role (manager → /dashboard, collaborator → /home)
- [ ] Middleware de proteção de rotas
- [ ] Logout

### 1.4 Dashboard do Gestor — Telas Básicas
- [ ] Layout do dashboard (sidebar + header)
- [ ] Página inicial do dashboard (resumo simples)
- [ ] Listagem de Trilhas
- [ ] Criar Trilha (título + descrição)
- [ ] Dentro de uma trilha: criar Módulo
- [ ] Dentro de um módulo: criar Pílula (apenas tipo "texto" por enquanto)
- [ ] Publicar trilha

### 1.5 Área do Colaborador — Telas Básicas
- [ ] Layout da área do colaborador
- [ ] Home com trilhas atribuídas
- [ ] Tela de trilha com lista de módulos/pílulas
- [ ] Visualização de pílula de texto
- [ ] Marcar pílula como concluída
- [ ] Ver % de progresso na trilha

### 1.6 Gestão de Colaboradores (básico)
- [ ] Listagem de colaboradores
- [ ] Convidar colaborador por e-mail
- [ ] Atribuir colaborador a uma trilha

**✅ Entrega da Fase 1:** Fluxo completo end-to-end funcionando, mesmo que sem design polido.

---

## FASE 2 — Conteúdo Rico
*Objetivo: Suportar vídeo e quiz, que são os formatos mais valiosos*

### 2.1 Pílula de Vídeo
- [ ] Upload de vídeo para Supabase Storage
- [ ] Player de vídeo no frontend
- [ ] Rastreamento de 80% assistido para marcar como concluído

### 2.2 Pílula de Quiz
- [ ] Criação de perguntas com múltipla escolha (gestor)
- [ ] Interface de quiz para o colaborador
- [ ] Registro de score na tabela `progress`

### 2.3 Pílula de PDF
- [ ] Upload de PDF para Storage
- [ ] Visualizador de PDF inline

**✅ Entrega da Fase 2:** Gestor pode criar trilhas ricas com vídeo, quiz e PDF.

---

## FASE 3 — White-Label e Relatórios
*Objetivo: Fazer o produto parecer "da empresa" do cliente e dar dados ao gestor*

### 3.1 Configuração White-Label
- [ ] Tela de configurações da empresa
- [ ] Upload de logo
- [ ] Seletor de cores primária e secundária
- [ ] Preview em tempo real
- [ ] Aplicação das cores como CSS custom properties

### 3.2 Certificados
- [ ] Geração de certificado PDF ao concluir trilha (jsPDF)
- [ ] Tela de certificados do colaborador
- [ ] Download do certificado
- [ ] Salvar no Supabase Storage

### 3.3 Relatórios do Gestor
- [ ] Painel com métricas gerais (colaboradores ativos, trilhas concluídas, % médio)
- [ ] Progresso por colaborador
- [ ] Progresso por trilha
- [ ] Exportar relatório em CSV

**✅ Entrega da Fase 3:** Produto visualmente white-label com dados para o gestor.

---

## FASE 4 — Monetização e Polimento
*Objetivo: Cobrar dos clientes e melhorar a experiência*

### 4.1 Gestão de Planos e Pagamento
- [ ] Integração com Stripe ou Pagar.me
- [ ] Tela de planos/upgrade
- [ ] Limite de usuários por plano (validação no backend)
- [ ] Página de billing

### 4.2 Onboarding
- [ ] Fluxo de cadastro de nova empresa (self-service)
- [ ] Wizard de setup inicial (nome, logo, cores, primeiro colaborador)
- [ ] E-mail de boas-vindas

### 4.3 UX e Polimento
- [ ] Design system consistente em todas as telas
- [ ] Estados de loading, erro e vazio em todas as listagens
- [ ] Notificações/toasts de feedback
- [ ] Responsividade mobile completa
- [ ] Testes básicos nas flows críticas

**✅ Entrega da Fase 4:** Produto pronto para aquisição de clientes pagantes.

---

## FASE 5 — Crescimento (Pós-validação)

- [ ] Domínio personalizado por empresa
- [ ] App mobile (React Native ou PWA)
- [ ] Importação de colaboradores via CSV
- [ ] Integração com Google Workspace / Microsoft 365
- [ ] Notificações por WhatsApp (lembrete de treinamentos pendentes)
- [ ] Marketplace de trilhas (templates prontos)
- [ ] API pública para integrações

---

## Prioridade Atual

> **Foco imediato:** Fase 1 completa.

A ordem das telas para implementar uma a uma:

1. Login
2. Dashboard layout + home vazio
3. Criar trilha + módulo + pílula (texto)
4. Área do colaborador: home + trilha + pílula
5. Convidar e atribuir colaborador
6. Marcar progresso

---

*Documentação mantida pela equipe EvoluiGente. Última atualização: Junho 2026.*
