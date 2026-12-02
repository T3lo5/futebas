# Futebas — Especificação inicial do produto

**Versão:** 0.1  
**Status:** Base inicial para implementação  
**Idioma:** pt-BR

## 1. Resumo

Futebas é uma aplicação web mobile-first para administrar uma pelada semanal de futebol society. O público inicial é um grupo de aproximadamente 14 a 20 jogadores, organizado por dois administradores.

O problema central é montar equipes justas a cada fim de semana. Os jogadores possuem posições e notas técnicas de 1 a 5. O sistema deve considerar essas informações e o histórico de companheiros para minimizar repetições entre rodadas.

Além do sorteio, o produto gerencia presença, partidas, gols, artilharia, histórico e mensalidades.

## 2. Objetivos

- Centralizar a organização semanal.
- Reduzir trabalho manual dos administradores.
- Produzir equipes equilibradas e explicar limitações.
- Minimizar repetição de companheiros ao longo do tempo.
- Manter histórico esportivo e financeiro confiável.
- Ser simples para pessoas com pouca familiaridade digital.
- Operar inicialmente sem custo de infraestrutura, dentro dos limites dos planos gratuitos.

## 3. Não objetivos

Não fazem parte do MVP:
- Aplicativos nativos.
- Pagamento ou cobrança online.
- Integração automática com WhatsApp.
- Chat.
- IA para avaliação técnica.
- Campeonatos complexos.
- Notificações push.
- Sincronização offline de gravações.
- Integração bancária.

## 4. Usuários e permissões

### Administrador
Dois usuários administrativos, com permissões equivalentes, podem:
- Gerenciar jogadores.
- Criar rodadas e presenças.
- Gerar e ajustar sorteios.
- Registrar partidas e gols.
- Consultar estatísticas.
- Gerenciar cobranças e pagamentos.
- Alterar configurações.

### Visitante/jogador
Sem login no MVP, pode consultar somente dados esportivos publicados:
- Próxima rodada, quando autorizada.
- Equipes confirmadas, quando autorizadas.
- Resultados.
- Artilharia.
- Histórico público.

Não pode consultar:
- Mensalidades.
- Pagamentos.
- Dados de autenticação.
- Observações administrativas.
- Informações pessoais não necessárias.

## 5. Requisitos funcionais

### RF-01 — Autenticação administrativa
O sistema deve permitir autenticação dos administradores. A criação de novos administradores deve ser restrita.

### RF-02 — Cadastro de jogadores
O sistema deve permitir cadastrar, editar, ativar e inativar jogadores.

Campos:
- Nome obrigatório.
- Apelido opcional.
- Posição principal obrigatória.
- Posições secundárias opcionais.
- Nota técnica inteira de 1 a 5.
- Indicador de goleiro.
- Status ativo/inativo.
- Observações administrativas opcionais.

### RF-03 — Rodadas
O sistema deve permitir criar uma rodada com data, status e configurações de equipes.

### RF-04 — Presença
O sistema deve permitir marcar cada jogador como pendente, confirmado ou ausente. Um jogador não pode ter mais de um registro por rodada.

### RF-05 — Configuração do sorteio
O administrador deve poder definir quantidade de equipes, tamanho das equipes e tratamento de reservas. O sistema pode sugerir configurações, mas a decisão final é administrativa.

### RF-06 — Sorteio inteligente
O sistema deve gerar uma distribuição válida considerando:
- Jogadores confirmados.
- Tamanho de equipes.
- Notas técnicas.
- Posições principais e secundárias.
- Disponibilidade de goleiros.
- Histórico de companheiros.

O algoritmo deve reduzir a repetição de duplas e grupos, dando maior peso a ocorrências recentes.

### RF-07 — Avaliação do sorteio
O sistema deve apresentar indicadores compreensíveis:
- Quantidade de jogadores por equipe.
- Média técnica.
- Distribuição de posições.
- Distribuição de goleiros.
- Indicador de repetição histórica.
- Avisos sobre limitações.

Não deve afirmar que a solução é perfeitamente justa.

### RF-08 — Ajuste manual
O administrador deve poder mover jogadores entre equipes, bloquear jogadores em equipes e gerar novas propostas. As métricas devem ser recalculadas.

### RF-09 — Versionamento de sorteios
Cada tentativa deve poder ser preservada. O sorteio confirmado deve ser identificado como formação oficial da rodada. Nenhuma nova tentativa deve sobrescrevê-lo silenciosamente.

### RF-10 — Partidas
Uma rodada pode conter uma ou mais partidas. Cada partida terá equipes participantes, data/horário, status e resultado.

### RF-11 — Gols
O administrador deve poder registrar gols por jogador. O jogador precisa pertencer a uma equipe participante da partida. Minuto e tipo de gol são opcionais.

### RF-12 — Estatísticas
O sistema deve calcular artilharia, partidas disputadas, presenças, média de gols, vitórias, empates e derrotas a partir dos registros originais.

### RF-13 — Histórico
O sistema deve permitir consultar rodadas, formações confirmadas, partidas e resultados anteriores.

### RF-14 — Mensalidades
O sistema deve permitir gerar cobranças mensais, com valor padrão e exceções individuais.

### RF-15 — Pagamentos
O sistema deve permitir pagamentos integrais e parciais, registrar forma e data de recebimento, e calcular saldo pendente.

### RF-16 — Consulta pública
O sistema deve expor somente informações esportivas selecionadas. Dados financeiros e administrativos nunca podem ser públicos.

## 6. Regras de negócio

### Jogadores
- Nota técnica é inteira e limitada a 1–5.
- Posição principal é obrigatória.
- Posições secundárias são opcionais.
- Indicador de goleiro pode coexistir com posição de linha.
- Inativos não entram em novas rodadas.
- Inativação preserva histórico.
- Alteração de posição ou nota não reescreve dados históricos.

### Rodadas e presença
- Um jogador tem no máximo uma presença por rodada.
- Somente confirmados entram no sorteio.
- Alterar presença após sorteio requer revisão explícita.
- Rodadas encerradas são protegidas contra edição comum.

### Equipes
- O número e tamanho de equipes são configuráveis por rodada.
- O sistema deve sugerir uma configuração a partir dos presentes.
- Por padrão, as equipes devem ter tamanhos iguais ou diferença máxima de um jogador.
- Reservas devem ser explícitas e não podem desaparecer da distribuição.
- A configuração final é aprovada pelo administrador.

### Sorteio
Separar restrições obrigatórias de objetivos de otimização.

Restrições obrigatórias:
- Nenhum jogador duplicado na mesma formação.
- Nenhum jogador inelegível incluído.
- Tamanho das equipes respeitado.
- Todos os confirmados alocados ou identificados como reservas.

Objetivos:
- Distribuir goleiros equilibradamente, quando possível.
- Aproximar médias técnicas.
- Distribuir posições.
- Reduzir repetição de duplas e grupos.
- Dar peso maior a repetições recentes.

Se não houver goleiros suficientes, jogadores suficientes de determinada posição ou outra condição necessária, o sorteio deve continuar quando possível e apresentar aviso claro.

### Histórico de companheiros
Para cada par de jogadores, contar quantas vezes estiveram na mesma equipe em formações oficiais anteriores. A penalidade deve considerar:
- Frequência total.
- Recência das ocorrências.
- Quantidade de oportunidades em que ambos estavam presentes.

O denominador de oportunidades é importante: uma dupla que esteve presente em poucas rodadas não deve ser comparada ingenuamente a uma dupla que esteve presente em todas.

### Partidas e gols
- Gols devem pertencer a uma partida.
- Autor do gol deve pertencer a uma equipe participante.
- Placar deve corresponder aos gols registrados.
- Alterações em gols devem atualizar estatísticas.
- Edição de partida encerrada deve exigir ação administrativa explícita e registro de auditoria.

### Financeiro
- Valores devem usar `NUMERIC` no banco.
- Uma cobrança pertence a jogador e competência.
- Uma competência não deve gerar cobranças duplicadas para o mesmo jogador.
- Pagamentos podem ser parciais.
- Saldo = valor cobrado + ajustes - pagamentos válidos.
- Estornos devem ser registrados, não apagados silenciosamente.
- Alterar valor padrão não modifica cobranças já existentes.
- Dados financeiros são privados.

## 7. Especificação do algoritmo de sorteio

### Entradas
- Lista de jogadores confirmados.
- ID e atributos de cada jogador.
- Posição principal.
- Posições secundárias.
- Nota técnica de 1 a 5.
- Indicador de goleiro.
- Configuração de equipes.
- Histórico de formações oficiais.
- Semente aleatória.
- Versão e parâmetros do algoritmo.

### Saídas
- Equipes e seus jogadores.
- Reservas, se houver.
- Métricas por equipe.
- Pontuação global e por critério.
- Avisos e restrições não satisfeitas.
- Semente, versão e parâmetros usados.

### Função objetivo inicial

Usar uma função ponderada de custo:

`cost = w_skill * skill_imbalance + w_position * position_imbalance + w_goalkeeper * goalkeeper_penalty + w_history * repetition_penalty`

Os pesos devem ser configuráveis no domínio e documentados. Não expor pesos técnicos na interface do usuário.

### Métricas sugeridas

**Desequilíbrio técnico:** diferença entre médias ou dispersão das notas das equipes. Considerar também a soma das notas quando os tamanhos forem diferentes.

**Desequilíbrio posicional:** penalidade por falta ou excesso de jogadores de uma posição em relação à distribuição possível. Posições secundárias podem contar como flexibilidade, sem duplicar um jogador.

**Goleiros:** penalizar equipes sem goleiro quando houver goleiros suficientes para distribuição. Se houver um único goleiro, informar que a distribuição perfeitamente equilibrada não é possível.

**Repetição histórica:** para cada dupla na mesma equipe, aplicar penalidade proporcional à frequência e recência das ocorrências, normalizada pelas rodadas em que ambos estavam presentes.

### Estratégia de busca
Para 14–20 jogadores:
1. Gerar várias distribuições iniciais com semente controlada.
2. Avaliar cada distribuição.
3. Melhorar por trocas de jogadores entre equipes.
4. Manter a melhor solução válida.
5. Parar após limite configurado de iterações ou ausência de melhoria.
6. Retornar métricas e avisos.

O algoritmo deve ser determinístico para a mesma entrada, versão e semente. A implementação precisa ter limites de tempo e testes de desempenho.

### Testes do algoritmo
- 14, 16, 18 e 20 jogadores.
- Quantidade ímpar de jogadores.
- Zero, um ou vários goleiros.
- Concentração de posições.
- Notas iguais.
- Notas muito diferentes.
- Histórico vazio.
- Histórico com duplas repetidas.
- Jogadores bloqueados.
- Reservas.
- Impossibilidade de cumprir uma restrição.
- Reprodutibilidade com mesma semente.

## 8. Requisitos não funcionais

- Interface mobile-first.
- Idioma pt-BR.
- Tipografia legível e alvos de toque grandes.
- Carregamento leve.
- TypeScript strict.
- Validação de dados no cliente e servidor/banco.
- RLS em todas as tabelas expostas.
- Segredos nunca enviados ao navegador.
- Estados de loading, vazio, erro e sucesso.
- Histórico preservado.
- Exportação e procedimento de recuperação de dados.
- Operações críticas transacionais.
- PWA sem prometer gravação offline no MVP.

## 9. Arquitetura técnica inicial

### Frontend
- React + Vite + TypeScript.
- Tailwind CSS.
- shadcn/ui.
- React Router.
- TanStack Query.
- React Hook Form + Zod.
- Vite PWA.

### Backend gerenciado
- Supabase Auth.
- PostgreSQL.
- Row Level Security.
- Funções SQL/RPC para operações transacionais e operações privilegiadas.

### Hospedagem
- Cloudflare Pages ou serviço equivalente no plano gratuito, após validar limites e compatibilidade.

### Organização sugerida

```text
src/
  app/
    router/
    providers/
  components/
    ui/
    shared/
  features/
    dashboard/
    players/
    rounds/
    attendance/
    draw/
    matches/
    statistics/
    finance/
    public/
  domain/
    draw/
    players/
    rounds/
    matches/
    finance/
  lib/
    supabase/
    validation/
    utils/
  styles/
  test/
supabase/
  migrations/
  seed/
docs/
```

A estrutura pode ser adaptada se o projeto já tiver convenções estabelecidas.

## 10. Modelo de dados inicial

Entidades previstas:
- `profiles`: usuários autenticados e papel administrativo.
- `players`: cadastro de jogadores.
- `player_positions`: posições secundárias.
- `rounds`: rodadas.
- `attendance`: presença por rodada.
- `round_draws`: tentativas/versionamento do sorteio.
- `round_draw_assignments`: alocação por versão.
- `teams`: equipes da rodada.
- `team_players`: jogadores por equipe.
- `matches`: partidas.
- `match_teams`: equipes participantes da partida.
- `goals`: gols registrados.
- `monthly_fees`: cobranças por competência.
- `payments`: pagamentos.
- `app_settings`: configurações.
- `audit_logs`: operações administrativas relevantes.

### Integridade
- UUID como identificador.
- Foreign keys explícitas.
- Restrições únicas para presença por jogador/rodada.
- Restrições únicas para jogador/equipe por formação.
- Valores financeiros em `NUMERIC`.
- Exclusão lógica ou restrita para dados com histórico.
- Timestamps consistentes.
- Índices para consultas por rodada, jogador, competência e data.

O esquema SQL final deverá ser elaborado em migrações revisáveis. Este documento não substitui a validação do modelo relacional antes da implementação.

## 11. Segurança e privacidade

- RLS habilitado em todas as tabelas expostas.
- Administradores identificados por autorização confiável no banco.
- Não confiar em metadados editáveis pelo próprio usuário para conceder papel.
- Dados financeiros somente para administradores.
- Página pública baseada em views ou funções que retornem campos explicitamente permitidos.
- Chave `service_role` somente em ambiente seguro de servidor.
- Operações sensíveis registradas em auditoria.
- Não coletar CPF, endereço ou telefone no MVP sem necessidade demonstrada.
- Não armazenar dados financeiros em cache público.

## 12. Critérios de aceite do MVP

O MVP será aceito quando:
1. Dois administradores conseguirem autenticar.
2. Jogadores puderem ser cadastrados, editados e inativados.
3. Posição principal, posições secundárias, nota e goleiro forem gerenciados.
4. Rodadas e presenças puderem ser criadas e consultadas.
5. Sorteio produzir equipes válidas.
6. Sorteio considerar habilidade, posição, goleiros e histórico.
7. Limitações forem comunicadas claramente.
8. Ajustes manuais atualizarem as métricas.
9. Formações oficiais forem preservadas.
10. Partidas e gols puderem ser registrados.
11. Artilharia e histórico forem calculados corretamente.
12. Mensalidades e pagamentos integrais/parciais funcionarem.
13. Dados financeiros estiverem protegidos.
14. Página pública expuser somente informações autorizadas.
15. Testes críticos, build e revisão de segurança passarem.

## 13. Questões que exigem decisão antes da implementação

Estas decisões ainda não devem ser assumidas pelo agente:

1. **Tamanho das equipes:** o administrador configura por rodada; o sistema pode sugerir.
2. **Posições:** cada jogador terá uma posição principal e poderá ter posições secundárias.
3. **Consulta pública:** página pública sem login foi a proposta inicial; confirmar quais dados esportivos podem aparecer.
4. **Mensalidade:** proposta inicial de valor mensal padrão para todos; confirmar exceções individuais.
5. **Distribuição de reservas:** definir como tratar presentes que excedam o tamanho escolhido.
6. **Regras de goleiro:** confirmar se todos os goleiros podem atuar na linha e se há preferência por goleiro fixo.
7. **Pesos do sorteio:** calibrar com administradores após simulações; não tratar pesos iniciais como definitivos.

## 14. Referências internas

- `README.md`
- `ROADMAP.md`
- `DESIGN.md`
- `AGENTS.md`
