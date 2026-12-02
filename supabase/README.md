# Supabase

Estrutura local-first para migrações e seed de desenvolvimento.

## Convenções

- Migrações SQL versionadas em `migrations/`.
- Seed de desenvolvimento em `seed/` (sem dados reais/sensíveis).
- Nenhum segredo no repositório; usar variáveis de ambiente.
- RLS deny-by-default em tabelas expostas à API.

## Estado

- Projeto Supabase cloud: **não criado nesta Fase 0** (aguarda aprovação explícita).
- Migrações de domínio: serão criadas a partir da Fase 1, após validação do modelo.
