# Futebas — Roadmap

> Plano incremental de implementação do MVP.

## Objetivo

Entregar uma aplicação simples e confiável para administrar o futebol semanal, priorizando o sorteio equilibrado de equipes. O roadmap organiza o trabalho em entregas verificáveis; não representa funcionalidades já concluídas.

## Visão geral

| Fase | Entrega | Prioridade |
|---|---|---|
| 0 | Fundação técnica e documentação | Alta |
| 1 | Autenticação e gestão de jogadores | Alta |
| 2 | Rodadas, presença e sorteio inteligente | Crítica |
| 3 | Partidas, gols, artilharia e histórico | Alta |
| 4 | Mensalidades e pagamentos | Alta |
| 5 | Consulta pública, PWA, segurança e publicação | Alta |

---

## Fase 0 — Fundação

### Objetivo
Preparar uma base de projeto consistente, simples de manter e fácil de validar.

### Tarefas
- [ ] Criar repositório Git.
- [ ] Criar aplicação React + Vite + TypeScript.
- [ ] Habilitar TypeScript strict.
- [ ] Configurar lint, formatação e scripts de validação.
- [ ] Definir estrutura de pastas.
- [ ] Configurar Tailwind CSS e shadcn/ui.
- [ ] Configurar roteamento.
- [ ] Criar layout responsivo inicial.
- [ ] Criar projeto Supabase de desenvolvimento.
- [ ] Configurar variáveis de ambiente e `.env.example`.
- [ ] Criar migrações SQL versionadas.
- [ ] Definir estratégia de testes.
- [ ] Criar pipeline de validação no CI.

### Critérios de conclusão
- Aplicação executa localmente seguindo instruções do README.
- `typecheck`, lint e testes iniciais executam sem erros.
- Nenhuma chave privada está no repositório.
- Migrações podem ser aplicadas em um banco novo.

---

## Fase 1 — Autenticação e jogadores

### Objetivo
Permitir que os dois administradores acessem o sistema e mantenham o cadastro de jogadores.

### Tarefas
- [ ] Implementar autenticação administrativa.
- [ ] Definir autorização por papel administrativo.
- [ ] Restringir criação de novos administradores.
- [ ] Criar cadastro, edição e inativação de jogadores.
- [ ] Implementar posição principal e posições secundárias.
- [ ] Implementar nota técnica de 1 a 5.
- [ ] Implementar identificação de goleiro.
- [ ] Validar campos e duplicidades.
- [ ] Criar listagem com busca e filtros.
- [ ] Criar dashboard inicial.

### Critérios de conclusão
- Dois administradores autorizados conseguem entrar.
- Usuário não autorizado não consegue acessar operações administrativas.
- Jogador pode ser criado, editado e inativado.
- Jogadores com histórico não são excluídos fisicamente por operações comuns.
- Notas fora do intervalo 1–5 são rejeitadas.

---

## Fase 2 — Rodadas, presença e sorteio inteligente

### Objetivo
Resolver o principal problema do grupo: distribuir os presentes em equipes equilibradas e reduzir a repetição de companheiros.

### Tarefas — Rodadas e presença
- [ ] Criar e editar rodadas.
- [ ] Listar jogadores ativos para controle de presença.
- [ ] Implementar estados pendente, confirmado e ausente.
- [ ] Impedir presença duplicada por jogador/rodada.
- [ ] Permitir fechamento da lista antes do sorteio.
- [ ] Definir tamanho e quantidade de equipes por rodada.
- [ ] Permitir configuração de reservas quando necessário.

### Tarefas — Algoritmo
- [ ] Criar módulo de domínio independente da UI.
- [ ] Definir contrato de entrada e saída do algoritmo.
- [ ] Implementar validação de elegibilidade e tamanho das equipes.
- [ ] Implementar distribuição de goleiros.
- [ ] Implementar balanceamento de notas técnicas.
- [ ] Implementar distribuição de posições principais e secundárias.
- [ ] Implementar penalidade por duplas repetidas.
- [ ] Dar maior peso às repetições recentes.
- [ ] Gerar múltiplas soluções candidatas.
- [ ] Implementar melhoria local por trocas entre equipes.
- [ ] Registrar semente, parâmetros, versão do algoritmo e pontuação.
- [ ] Exibir métricas e avisos de limitações.
- [ ] Permitir bloqueio de jogadores em equipes.
- [ ] Permitir ajustes manuais.
- [ ] Preservar versões dos sorteios.
- [ ] Confirmar uma versão como formação oficial.

### Critérios de conclusão
- Nenhum jogador confirmado aparece em mais de uma equipe na mesma formação.
- Todos os jogadores elegíveis são alocados ou identificados explicitamente como reserva.
- Tamanhos respeitam a configuração e as regras de diferença máxima.
- O sistema informa quando não há goleiros suficientes ou quando uma restrição não pode ser atendida.
- O histórico influencia os sorteios seguintes.
- Mesma entrada, mesma versão do algoritmo e mesma semente reproduzem o resultado.
- Ajustes manuais recalculam as métricas.
- Sorteios anteriores continuam consultáveis.

### Validação com usuários
Antes de avançar, testar com dados fictícios e depois com o cadastro real, sob supervisão dos administradores. Comparar os resultados com a percepção de justiça do grupo.

---

## Fase 3 — Partidas e estatísticas

### Objetivo
Registrar o que aconteceu em cada rodada e produzir estatísticas consistentes.

### Tarefas
- [ ] Criar partidas vinculadas a uma rodada.
- [ ] Vincular equipes participantes.
- [ ] Implementar estados de partida.
- [ ] Registrar gols por jogador.
- [ ] Validar que o autor do gol participou da partida.
- [ ] Derivar placar a partir dos gols ou manter placar com validação transacional.
- [ ] Implementar encerramento e reabertura controlada.
- [ ] Criar artilharia geral e por período.
- [ ] Criar estatísticas de presença e desempenho.
- [ ] Criar histórico cronológico de rodadas e partidas.

### Critérios de conclusão
- Gols e placares permanecem consistentes.
- Alterações em gols atualizam estatísticas.
- Jogadores que não participaram não podem receber gols naquela partida.
- Histórico preserva equipes e participantes originais.

---

## Fase 4 — Mensalidades e pagamentos

### Objetivo
Permitir controle financeiro simples, sem processamento bancário.

### Tarefas
- [ ] Configurar valor padrão da mensalidade.
- [ ] Gerar cobranças por jogador e competência.
- [ ] Permitir exceção de valor individual.
- [ ] Registrar pagamentos integrais e parciais.
- [ ] Implementar isenção, estorno e ajustes auditáveis.
- [ ] Calcular saldo pendente.
- [ ] Criar visão mensal de recebidos e pendentes.
- [ ] Criar histórico financeiro individual.
- [ ] Garantir isolamento dos dados financeiros por RLS.

### Critérios de conclusão
- Valores usam tipo decimal no banco.
- Pagamentos não geram saldo negativo indevido.
- Alterar o valor padrão não altera cobranças já emitidas.
- Apenas administradores autorizados consultam dados financeiros.
- Ajustes e estornos ficam registrados.

---

## Fase 5 — Consulta pública, PWA e publicação

### Objetivo
Disponibilizar consulta simples aos jogadores e publicar uma versão estável.

### Tarefas
- [ ] Criar página pública de consulta.
- [ ] Expor apenas dados esportivos autorizados.
- [ ] Ocultar informações financeiras e dados pessoais desnecessários.
- [ ] Configurar PWA e ícones.
- [ ] Configurar cache apenas para recursos adequados.
- [ ] Exibir estado de conexão e falhas de sincronização.
- [ ] Revisar RLS e permissões.
- [ ] Executar testes ponta a ponta dos fluxos críticos.
- [ ] Configurar deploy.
- [ ] Documentar backup, exportação e recuperação.
- [ ] Validar em aparelhos reais com os administradores.
- [ ] Corrigir problemas encontrados antes da adoção.

### Critérios de conclusão
- Página pública não expõe dados privados.
- Aplicação funciona em navegadores móveis atuais.
- Fluxos críticos passam nos testes.
- Deploy e recuperação estão documentados.
- Administradores conseguem executar uma rodada sem assistência técnica.

---

## Priorização e controle de escopo

### Obrigatório no MVP
- Administração de jogadores.
- Presença.
- Sorteio equilibrado e histórico de combinações.
- Ajustes manuais.
- Partidas e gols.
- Artilharia e histórico.
- Mensalidades e pagamentos.
- Segurança e consulta pública limitada.

### Fora do MVP
- App nativo Android/iOS.
- WhatsApp automatizado.
- Cobrança e pagamento via PIX.
- Chat.
- IA para avaliar jogadores.
- Campeonatos complexos.
- Notificações push.
- Sincronização offline de operações.

## Estratégia de entrega

Cada fase deve terminar com:
1. Código funcional.
2. Testes automatizados pertinentes.
3. Revisão de segurança quando envolver dados ou permissões.
4. Documentação atualizada.
5. Demonstração do fluxo completo.
6. Critérios de aceite verificados.

Não marcar tarefas como concluídas apenas porque o código foi gerado. Exigir execução e evidência de validação.
