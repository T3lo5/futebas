# AGENTS.md — Instruções para agentes de IA

Este arquivo define como agentes de programação devem trabalhar neste repositório. Estas instruções complementam `README.md`, `ROADMAP.md`, `DESIGN.md` e `SPEC.md`.

## 1. Missão

Construir o Futebas: uma aplicação web simples para gestão de futebol society semanal, com foco em presença, sorteio equilibrado de equipes, partidas, estatísticas e mensalidades.

O produto deve ser fácil de usar por administradores com pouca familiaridade tecnológica. Não adicionar complexidade sem necessidade demonstrável.

## 2. Antes de começar

1. Leia `README.md`, `ROADMAP.md`, `DESIGN.md` e `SPEC.md`.
2. Inspecione a estrutura atual do repositório antes de propor alterações.
3. Identifique o que já existe e o que está realmente implementado.
4. Não sobrescreva trabalho existente sem entender sua finalidade.
5. Se houver ambiguidade que altere regras de negócio, faça uma pergunta objetiva antes de assumir.
6. Para tarefas bem delimitadas e reversíveis, adote a solução mais simples consistente com a documentação.

## 3. Regras de colaboração

- Explique brevemente o plano antes de mudanças amplas.
- Trabalhe em entregas pequenas.
- Não implemente fases futuras sem solicitação.
- Não marque itens do roadmap como concluídos sem executar as validações pertinentes.
- Ao final, informe arquivos alterados, decisões, testes executados e limitações.
- Não afirme que um comando, teste, deploy ou integração funcionou sem ter executado e verificado.
- Solicite aprovação antes de operações destrutivas, mudanças de infraestrutura, alterações de segurança ou custos.
- Não faça commits, pushes, publicação ou migrações em produção sem autorização explícita.

## 4. Regras técnicas

- TypeScript strict.
- Evitar `any`; justificar exceções.
- Preferir funções pequenas e tipos explícitos.
- Separar UI, domínio, infraestrutura e acesso a dados.
- Não colocar regras de negócio complexas dentro de componentes React.
- Manter o algoritmo de sorteio independente de React e Supabase.
- Validar dados de entrada com schemas.
- Tratar erros de rede e estados de carregamento.
- Não duplicar estado derivável.
- Evitar dependências novas sem necessidade.
- Não introduzir backend próprio ou n8n no MVP sem decisão explícita.
- Manter migrações SQL versionadas e revisáveis.

## 5. Segurança obrigatória

- Nunca colocar `service_role`, senha, token privado ou segredo no frontend.
- Não confiar em validação exclusivamente client-side.
- Aplicar RLS a todas as tabelas acessíveis pela API.
- Negar por padrão e liberar somente o necessário.
- Não usar `user_metadata` editável pelo próprio usuário como fonte de autorização.
- Restringir operações administrativas a perfis autorizados, validados no banco.
- Não expor pagamentos, cobranças ou observações privadas em endpoints/views públicas.
- Não registrar segredos ou dados pessoais desnecessários em logs.
- Usar operações transacionais para alterações que precisam manter consistência.
- Revisar políticas RLS e funções SQL antes de publicar.

## 6. Regras do domínio

### Jogadores
- Nota técnica inteira entre 1 e 5.
- Posição principal obrigatória.
- Posições secundárias opcionais.
- Goleiro é uma característica que pode coexistir com posição de linha.
- Jogadores inativos não entram em novas rodadas.
- Preservar histórico ao inativar ou alterar cadastro.

### Presença e rodadas
- Um jogador pode ter somente um registro de presença por rodada.
- Somente confirmados entram no sorteio.
- Mudanças após o sorteio exigem revisão explícita.
- Rodadas e sorteios confirmados devem manter histórico.

### Sorteio
- Respeitar tamanho de equipe e configuração da rodada.
- Distribuir goleiros de forma equilibrada quando houver disponibilidade.
- Balancear nota técnica.
- Balancear posições, considerando principal e secundárias.
- Reduzir repetição de duplas e grupos, com peso maior para ocorrências recentes.
- Nunca prometer justiça perfeita.
- Exibir avisos quando as restrições forem incompatíveis.
- Registrar versão do algoritmo, semente e parâmetros.
- Mesma entrada, versão e semente devem produzir resultado reproduzível.
- Alterações manuais devem recalcular indicadores.
- Não sobrescrever sorteio confirmado silenciosamente.

### Partidas e estatísticas
- Jogador que recebe gol deve pertencer a uma equipe participante da partida.
- Placar e gols precisam permanecer consistentes.
- Estatísticas devem derivar dos registros originais.
- Alterações devem atualizar resultados e rankings.

### Financeiro
- Valores monetários devem usar `NUMERIC` no PostgreSQL e representação decimal segura na aplicação.
- Não usar `float` para dinheiro.
- Pagamentos parciais devem ser suportados.
- Estornos e ajustes devem ser auditáveis.
- Alterar valor padrão não pode modificar cobranças existentes.
- Dados financeiros são administrativos e privados.

## 7. Algoritmo de sorteio

Tratar como módulo de domínio crítico.

Antes de implementar:
1. Formalizar restrições obrigatórias e critérios de otimização.
2. Definir como posições secundárias são consideradas.
3. Definir cálculo de repetição histórica.
4. Definir tratamento de reservas.
5. Criar fixtures determinísticas.
6. Definir métricas de qualidade.

Não confundir:
- **Restrição:** condição que uma solução válida precisa cumprir.
- **Objetivo:** característica que deve ser minimizada, mas pode não atingir zero.

Evitar pesos arbitrários sem documentação. Criar testes com casos extremos e comparar soluções. Não utilizar machine learning no MVP.

## 8. UX e design

Seguir `DESIGN.md`.

- Mobile-first.
- Textos em português brasileiro.
- Fonte legível e botões grandes.
- Rótulos explícitos.
- Estados de loading, vazio, erro e sucesso.
- Contraste adequado.
- Cor nunca deve ser o único indicador.
- Evitar tabelas complexas em telas estreitas.
- Não expor nota técnica ou informação privada na página pública sem decisão explícita.
- Não criar controles decorativos sem funcionalidade.

## 9. Testes e validação

Executar os comandos existentes no projeto. No mínimo, quando configurados:
- Typecheck.
- Lint.
- Testes unitários.
- Testes de integração para regras críticas.
- Build de produção.

Adicionar testes para:
- Algoritmo de sorteio e reprodutibilidade.
- Presença duplicada.
- Permissões administrativas.
- Privacidade financeira.
- Consistência de gols e placares.
- Pagamentos parciais e estornos.

Não remover ou enfraquecer testes para fazer uma implementação passar.

## 10. Documentação

Atualizar documentação quando mudanças afetarem:
- Regras de negócio.
- Arquitetura.
- Modelo de dados.
- Segurança.
- Fluxos de usuário.
- Roadmap ou escopo.

Manter `README.md` conciso. Regras detalhadas pertencem a `SPEC.md`; padrões visuais pertencem a `DESIGN.md`.

## 11. Formato esperado ao concluir uma tarefa

Apresente:
1. **Resumo:** o que foi implementado.
2. **Arquivos:** principais arquivos criados ou alterados.
3. **Decisões:** escolhas relevantes e alternativas descartadas.
4. **Validação:** comandos executados e resultados reais.
5. **Pendências:** riscos, limitações ou decisões necessárias.
6. **Documentação:** arquivos atualizados.

## 12. Não fazer

- Não inventar requisitos ou dados de jogadores.
- Não adicionar funcionalidades fora do escopo por iniciativa própria.
- Não criar dados financeiros reais fictícios.
- Não publicar dados privados em páginas públicas.
- Não declarar backup, offline ou sincronização como suportados sem implementação e teste.
- Não adicionar analytics, publicidade ou rastreamento sem autorização.
- Não trocar a stack sem justificar e pedir aprovação.
