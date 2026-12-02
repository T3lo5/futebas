# Futebas

> Gestão simples. Times justos. Futebol organizado.

Aplicação web mobile-first para organizar o futebol semanal de um grupo de society. Documentação do produto em [`docs/`](./docs/).

## Status

**Fase 1 — Autenticação e jogadores** em implementação inicial. Fase 0 concluída.

## Stack

- React + Vite + TypeScript (strict)
- Tailwind CSS
- React Router
- TanStack Query
- React Hook Form + Zod
- Supabase (PostgreSQL, Auth, RLS)
- Vitest + Testing Library
- oxlint + Prettier

## Requisitos

- Node.js >= 24 (ver `.nvmrc`)
- pnpm >= 12
- Docker (para Supabase local)
- Supabase CLI

## Setup local

```bash
pnpm install
cp .env.example .env
supabase start
supabase db reset
pnpm dev
```

`supabase db reset` aplica migrações e seed local.

### Credenciais locais (dev seed)

- `admin1@futebas.dev` / `Futebas123!`
- `admin2@futebas.dev` / `Futebas123!`

Somente ambiente local. Não usar em produção.

## Scripts

| Comando             | Descrição                     |
| ------------------- | ----------------------------- |
| `pnpm dev`          | Servidor de desenvolvimento   |
| `pnpm build`        | Typecheck + build de produção |
| `pnpm preview`      | Preview do build              |
| `pnpm lint`         | Lint (oxlint)                 |
| `pnpm format`       | Formata com Prettier          |
| `pnpm format:check` | Verifica formatação           |
| `pnpm typecheck`    | TypeScript strict (`tsc -b`)  |
| `pnpm test`         | Testes (Vitest)               |

## Estrutura

```text
docs/                 # Produto, roadmap, design, spec, instruções para agentes
src/
  app/                # Router e providers
  components/         # UI e componentes compartilhados
  domain/             # Regras de negócio puras (sem React/Supabase)
  features/           # Módulos por domínio funcional
  lib/                # Auth, Supabase, validação, utilitários
  styles/             # Estilos globais/tokens
supabase/
  migrations/         # Migrações SQL versionadas
  seed.sql            # Seed local (dev only)
test/                 # Setup de testes
```

## Documentação

- [`docs/README.md`](./docs/README.md) — visão do produto
- [`docs/ROADMAP.md`](./docs/ROADMAP.md) — fases e critérios
- [`docs/DESIGN.md`](./docs/DESIGN.md) — UX/UI
- [`docs/SPEC.md`](./docs/SPEC.md) — requisitos e modelo
- [`docs/AGENTS.md`](./docs/AGENTS.md) — instruções para agentes

## Notas

- Planos gratuitos de Supabase/hospedagem têm limites e podem mudar. Verifique condições antes de deploy.
- Não tratar plano gratuito como backup. Estratégia de exportação/recuperação será documentada antes da publicação.
- `service_role` e segredos nunca vão para o frontend. `.env` é ignorado pelo git.
