# Futebas — Design System e UX

> Um aplicativo esportivo simples, legível e confiável para organizar o futebol semanal.

## 1. Direção de produto

O Futebas não deve parecer um ERP, um painel corporativo ou uma plataforma esportiva profissional cheia de estatísticas. Deve parecer uma ferramenta direta, acolhedora e fácil de usar.

### Princípios
- **Clareza acima de densidade:** mostrar primeiro o que a pessoa precisa fazer.
- **Poucos passos:** ações frequentes devem estar visíveis.
- **Legibilidade:** textos e controles confortáveis em smartphones.
- **Feedback explícito:** toda ação deve informar o que aconteceu.
- **Consistência:** mesmos padrões de navegação, botões e estados.
- **Tolerância a erros:** confirmar ações destrutivas e permitir correções auditáveis.
- **Acessibilidade:** não depender somente de cor, ícone ou posição para comunicar informação.

## 2. Público e contexto de uso

### Administradores
Dois responsáveis pelo futebol, utilizando principalmente celular. Podem ter pouca familiaridade com aplicativos complexos.

Necessidades:
- Marcar presença rapidamente.
- Fazer e revisar o sorteio.
- Entender por que os times foram montados daquela forma.
- Registrar placar e gols sem formulários longos.
- Consultar quem pagou e quem está pendente.

### Jogadores
Consultam resultados, equipes, histórico e artilharia. Não devem visualizar informações financeiras.

## 3. Identidade visual

### Conceito
- Esportivo, simples e amigável.
- Verde como cor de identidade, remetendo ao campo.
- Superfícies neutras para preservar contraste.
- Cores de equipes usadas como identificadores, sem depender apenas delas.
- Evitar excesso de gradientes, sombras e decoração.

### Paleta inicial

Os valores abaixo são tokens de partida e devem ser validados com contraste antes da implementação.

| Token | Valor | Uso |
|---|---|---|
| `brand` | `#176B45` | Ações principais e identidade |
| `brand-strong` | `#105638` | Hover/ênfase |
| `background` | `#F7F8F6` | Fundo claro |
| `surface` | `#FFFFFF` | Cards e formulários |
| `foreground` | `#17211B` | Texto principal |
| `muted` | `#66736A` | Texto secundário |
| `border` | `#DDE4DE` | Bordas |
| `success` | `#16834A` | Confirmações |
| `warning` | `#A76512` | Atenção |
| `danger` | `#B42318` | Erros e ações destrutivas |
| `team-blue` | `#2456A0` | Identificação de equipe |
| `team-green` | `#176B45` | Identificação de equipe |

Não usar cor como única indicação de status. Acompanhar sempre com texto ou ícone acessível.

## 4. Tipografia

Preferir fonte sans-serif legível, com fallback nativo do sistema. Uma família como Inter pode ser usada se o carregamento não prejudicar a performance.

Escala sugerida:
- Título de página: 24–28 px.
- Título de seção: 18–20 px.
- Corpo: 16 px.
- Texto auxiliar: mínimo de 14 px.
- Rótulos e metadados: 14 px.
- Números importantes: 24–32 px.

Evitar textos longos em caixa alta. Não reduzir fonte para encaixar conteúdo; reorganizar o layout.

## 5. Layout e navegação

### Mobile
- Prioridade para largura de 320–430 px.
- Navegação inferior com rótulos.
- Área de toque recomendada de pelo menos 44 × 44 px.
- Uma coluna como padrão.
- Ações primárias próximas ao contexto.
- Formulários divididos em etapas somente quando necessário.

Navegação administrativa sugerida:
1. Início
2. Rodada
3. Jogadores
4. Estatísticas
5. Mais (financeiro e configurações)

O financeiro pode ficar em “Mais” para reduzir a complexidade da navegação diária.

### Desktop
- Sidebar compacta ou navegação lateral.
- Conteúdo com largura máxima confortável.
- Tabelas podem ser utilizadas quando melhorarem a leitura.
- Não transformar a interface mobile em uma versão desktop comprimida.

## 6. Componentes e padrões

### Botões
- Primário: uma ação principal por contexto.
- Secundário: ações alternativas.
- Destrutivo: excluir, estornar ou reabrir, sempre com confirmação.
- Texto explícito: “Confirmar presença”, “Gerar times”, “Salvar resultado”.
- Evitar botões contendo apenas ícones, salvo ações universalmente reconhecíveis e com rótulo acessível.

### Cards
Utilizar para:
- Resumo da rodada.
- Equipes.
- Indicadores financeiros.
- Ranking de artilharia.
- Resumo de jogador.

Evitar transformar cada campo de formulário em um card.

### Formulários
- Rótulo persistente acima do campo.
- Ajuda curta quando necessária.
- Erros próximos ao campo.
- Valores padrão sensatos.
- Não apagar o conteúdo em caso de erro.
- Máscaras somente quando realmente úteis.

### Estados
Toda tela assíncrona deve contemplar:
- Carregando.
- Vazio.
- Erro.
- Sucesso.
- Sem conexão, quando aplicável.
- Permissão insuficiente.

Mensagens devem explicar o problema e indicar o próximo passo. Exemplo: “Não foi possível salvar a presença. Verifique sua conexão e tente novamente.”

## 7. Fluxos prioritários

### Fluxo de rodada
1. Abrir “Rodada”.
2. Criar ou selecionar a rodada.
3. Marcar presentes e ausentes.
4. Conferir quantidade de participantes.
5. Configurar equipes e reservas.
6. Gerar sorteio.
7. Revisar equilíbrio, posições e histórico.
8. Ajustar manualmente, se necessário.
9. Confirmar equipes.
10. Registrar partidas e resultados.

### Fluxo de gols
1. Abrir partida.
2. Selecionar “Registrar gol”.
3. Selecionar jogador da partida.
4. Salvar.
5. Atualizar placar e estatísticas.

### Fluxo de pagamento
1. Abrir financeiro.
2. Selecionar competência.
3. Encontrar jogador.
4. Registrar valor e forma de pagamento.
5. Confirmar saldo atualizado.

## 8. Sorteio: visualização e explicabilidade

O sorteio é a funcionalidade mais importante. A interface deve ajudar o administrador a confiar no resultado.

Exibir:
- Equipes e respectivos jogadores.
- Posição de cada jogador.
- Nota técnica, com cuidado para que a informação não vire exposição pública indesejada.
- Média técnica por equipe.
- Distribuição posicional.
- Quantidade de goleiros.
- Indicador de repetição histórica.
- Avisos sobre restrições não satisfeitas.

Não apresentar um selo genérico de “100% justo”. Usar métricas concretas e explicações simples, como “médias técnicas próximas” ou “há apenas um goleiro confirmado”.

Ajustes manuais devem atualizar os indicadores antes da confirmação.

## 9. Acessibilidade

- Contraste WCAG AA como meta.
- Navegação por teclado nas telas administrativas.
- Foco visível.
- Rótulos associados aos campos.
- Mensagens de erro anunciáveis.
- Não usar somente vermelho/verde para status.
- Alvos de toque grandes.
- Respeitar preferência de redução de movimento.
- Não depender de animações para transmitir informação.

## 10. Performance e comportamento

- Evitar imagens decorativas pesadas.
- Carregar listas longas de forma paginada ou incremental.
- Evitar animações desnecessárias.
- Priorizar feedback imediato em ações.
- Não armazenar informações financeiras em cache público.
- Não fazer cache de respostas autenticadas em service worker sem estratégia explícita de privacidade.
- Informar quando uma ação depende de conexão.

## 11. Conteúdo e linguagem

Idioma: português brasileiro.

Tom:
- Direto.
- Amigável.
- Familiar, sem infantilizar.
- Sem jargão técnico para administradores e jogadores.

Exemplos:
- “Quem vai jogar?”
- “Gerar times”
- “Conferir equilíbrio”
- “Confirmar equipes”
- “Registrar resultado”
- “Mensalidade pendente”

Evitar:
- “Executar operação”.
- “Entidade”.
- “Payload”.
- “Otimização combinatória” na interface do usuário.

## 12. Critérios de validação visual

Antes de considerar uma tela pronta:
- Validar em viewport móvel estreita e em desktop.
- Verificar hierarquia visual.
- Testar textos longos e nomes extensos.
- Verificar estados vazios e erros.
- Verificar contraste e foco.
- Confirmar que ações principais são fáceis de encontrar.
- Testar com pelo menos um usuário que não participou do desenvolvimento.

A interface não deve ser aprovada somente por captura de tela estática: testar os fluxos reais.
