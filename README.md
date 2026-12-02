# Futebas

> Gestão simples. Times justos. Futebol organizado.

Aplicação web mobile-first para organizar o futebol semanal de um grupo de society. Documentação do produto em [`docs/`](./docs/).

## Status

**Fase 0 — Fundação** em andamento. Nenhuma funcionalidade de domínio implementada.

## Stack

- React + Vite + TypeScript (strict)
- Tailwind CSS
- React Router
- TanStack Query
- React Hook Form + Zod
- Supabase (PostgreSQL, Auth, RLS) — integração por fase
- Vitest + Testing Library
- oxlint + Prettier

## Requisitos

- Node.js >= 24 (ver `.nvmrc`)
- pnpm >= 12

## Setup

```bash
pnpm install
cp .env.example .env
pnpm dev
```

Ajuste as variáveis de `.env` para o ambiente local. Não commitar segredos.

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
  features/           # Módulos por domínio funcional
  domain/             # Regras de negócio puras (sem React/Supabase)
  lib/                # Infra, validação, utilitários
  styles/             # Estilos globais/tokens
test/                 # Setup de testes
supabase/             # Migrações e seed (local-first)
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
