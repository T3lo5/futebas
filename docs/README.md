# Futebas

> Gestão simples. Times justos. Futebol organizado.

O **Futebas** é uma aplicação web mobile-first para organizar o futebol semanal de um grupo de society. O sistema centraliza cadastro de jogadores, presença, sorteio equilibrado de equipes, partidas, gols, artilharia, histórico e mensalidades.

O produto foi pensado para ser utilizado principalmente por dois administradores com pouca fricção, em smartphones. Os jogadores poderão consultar informações esportivas por uma página pública, sem acesso aos dados administrativos ou financeiros.

## Objetivos do MVP

- Cadastrar jogadores com posição, posições secundárias e nota técnica de 1 a 5.
- Criar rodadas e controlar presença.
- Gerar equipes equilibradas considerando tamanho, posição, habilidade e histórico de companheiros.
- Permitir ajustes manuais e confirmação do sorteio.
- Registrar partidas, placares e gols.
- Exibir artilharia e histórico.
- Controlar mensalidades e pagamentos.
- Oferecer consulta pública limitada a informações esportivas.

## Princípios

1. **Simplicidade primeiro:** tarefas frequentes devem exigir poucos passos.
2. **Justiça explicável:** o sorteio deve mostrar os critérios considerados e avisar quando não for possível atender a todas as condições.
3. **Histórico preservado:** alterações cadastrais não podem reescrever partidas anteriores.
4. **Privacidade por padrão:** dados financeiros e administrativos nunca são públicos.
5. **Custo operacional mínimo:** priorizar planos gratuitos, sem depender de serviços pagos para o fluxo principal.
6. **Sem complexidade prematura:** não incluir n8n, IA, pagamentos online ou aplicativo nativo no MVP.

## Escopo funcional

| Módulo | Responsabilidade |
|---|---|
| Dashboard | Resumo da rodada, atalhos e indicadores |
| Jogadores | Cadastro, status, posição e nível |
| Rodadas | Organização dos encontros semanais |
| Presença | Confirmação de participantes |
| Sorteio | Distribuição equilibrada de equipes |
| Partidas | Registro de confrontos e resultados |
| Estatísticas | Gols, artilharia, presença e desempenho |
| Financeiro | Mensalidades, cobranças e pagamentos |
| Consulta pública | Informações esportivas autorizadas |

## Stack inicial proposta

- React + Vite + TypeScript
- Tailwind CSS + shadcn/ui
- React Router
- TanStack Query
- React Hook Form + Zod
- Supabase: PostgreSQL, Auth e Row Level Security
- Vite PWA
- Cloudflare Pages

A stack é uma proposta inicial. Antes de instalar dependências ou criar infraestrutura, consulte `SPEC.md` e `AGENTS.md`.

## Documentação do projeto

- [`ROADMAP.md`](./ROADMAP.md): fases, entregáveis e critérios de conclusão.
- [`DESIGN.md`](./DESIGN.md): identidade visual, experiência e padrões de interface.
- [`SPEC.md`](./SPEC.md): requisitos funcionais, regras de negócio e arquitetura inicial.
- [`AGENTS.md`](./AGENTS.md): instruções para agentes de IA e colaboradores.

## Estado atual

**Etapa:** planejamento / pré-implementação.

Nenhuma funcionalidade deve ser considerada implementada apenas por estar descrita nesta documentação. Atualize o status do roadmap conforme entregas reais e testes executados.

## Princípios de desenvolvimento

- TypeScript em modo estrito.
- Componentes pequenos e reutilizáveis.
- Lógica de domínio independente da interface.
- Algoritmo de sorteio isolado e testável.
- Validação no cliente e no banco/backend quando aplicável.
- RLS habilitado em todas as tabelas expostas.
- Segredos apenas em variáveis de ambiente privadas.
- Testes para regras de negócio, principalmente sorteio, financeiro e permissões.
- Não introduzir dependências sem justificar o benefício.

## Aviso sobre serviços gratuitos

Os planos gratuitos de hospedagem e backend possuem limites, políticas de retenção, suspensão e disponibilidade que podem mudar. Verifique as condições vigentes antes do deploy. Planeje exportação e recuperação dos dados; não trate o plano gratuito como backup.
