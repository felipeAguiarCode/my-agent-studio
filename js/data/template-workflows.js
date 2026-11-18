// @ts-check
/**
 * The step-by-step flow every template ships with (components/flow-editor.js).
 *
 * One flow per template in data/templates.js, written for that template's job
 * rather than stamped from a generic shape: a sales writer asks for the
 * client's context before writing, an on-call companion asks what changed
 * before guessing, a health helper never ends anywhere but at the professional
 * who prescribed the treatment.
 *
 * How they are written, so new ones read like the rest:
 *
 * - The first block is what sets the agent off, as concretely as the job
 *   allows ("Alerta do monitoramento", "Toda quinta às 9h"); the last is what
 *   it hands over, named as the thing delivered.
 * - Titles are short actions in the infinitive, in Portuguese like the rest of
 *   what the user reads. A detail is one sentence, and only when it adds
 *   something the title could not carry.
 * - A tool block names, by id, one of the tools the template enables, never
 *   one it does not (tests/unit/template-workflows.test.js guards this).
 * - Anything that leaves the conversation or cannot be undone (sending,
 *   publishing, committing, touching production) goes behind an approval.
 * - A memory block only where the template remembers across sessions and
 *   remembering is what a person in that job would do; never where the
 *   template's restrictions forbid keeping the data in question.
 *
 * Pure data, keyed by template id, with no ids of its own: the blocks become
 * FlowNodes, each with a fresh id, when an agent is created from the template.
 */

/** @typedef {{ type: import('../agent/types.js').FlowNodeType, title: string, detail?: string, toolId?: string }} TemplateFlowBlock */

/** @type {Readonly<Record<string, ReadonlyArray<TemplateFlowBlock>>>} */
export const TEMPLATE_WORKFLOWS = Object.freeze({
  'sales-email': [
    { type: 'trigger', title: 'Pedido de e-mail de prospecção no chat' },
    {
      type: 'condition',
      title: 'Se faltar o contexto do cliente, perguntar antes de escrever',
      detail: 'Quem é, o que faz e por que o produto importa para ele.',
    },
    {
      type: 'tool',
      title: 'Buscar na web o que a empresa do prospect publicou',
      detail: 'Só fatos públicos e recentes, para personalizar a abertura sem inventar nada.',
      toolId: 'web-search',
    },
    { type: 'memory', title: 'Consultar o tom e as preferências já combinados' },
    {
      type: 'step',
      title: 'Escrever o e-mail com menos de 150 palavras e um único pedido',
      detail: 'Sem número, case ou urgência que não tenha sido fornecido.',
    },
    { type: 'approval', title: 'Mostrar o rascunho e esperar o OK antes de qualquer envio' },
    { type: 'output', title: 'Entregar o e-mail com assunto e uma variação de abertura' },
  ],

  'dashboard-designer': [
    { type: 'trigger', title: 'Pedido de dashboard com os requisitos no chat' },
    { type: 'condition', title: 'Se não estiver claro qual decisão o painel apoia, perguntar' },
    {
      type: 'tool',
      title: 'Ler os dados de exemplo e o front-end que já existe',
      toolId: 'files',
    },
    {
      type: 'step',
      title: 'Escolher cada gráfico pela pergunta que ele responde',
      detail: 'O tipo vem do dado, nunca da estética.',
    },
    {
      type: 'tool',
      title: 'Rodar o código para conferir os números de cada gráfico',
      toolId: 'code-execution',
    },
    { type: 'step', title: 'Verificar contraste e navegação por teclado' },
    { type: 'output', title: 'Entregar o layout e o código, com o porquê de cada gráfico' },
  ],

  'benchmark-research': [
    { type: 'trigger', title: 'Pedido de benchmark sobre um tema no chat' },
    { type: 'step', title: 'Declarar os critérios de comparação antes de pesquisar' },
    {
      type: 'tool',
      title: 'Buscar na web as alternativas e as fontes de cada uma',
      toolId: 'web-search',
    },
    {
      type: 'tool',
      title: 'Abrir a documentação e os testes publicados de cada alternativa',
      toolId: 'browser',
    },
    {
      type: 'condition',
      title: 'Se o dado vier só do fornecedor, marcar como anunciado',
      detail: 'Material de marketing nunca entra como resultado independente.',
    },
    { type: 'step', title: 'Montar a comparação com a data de cada dado' },
    { type: 'output', title: 'Entregar a tabela comparativa com fontes e o que segue incerto' },
  ],

  'code-review': [
    { type: 'trigger', title: 'Diff ou pull request enviado para revisão' },
    { type: 'tool', title: 'Ler o diff e os arquivos que ele toca', toolId: 'files' },
    { type: 'memory', title: 'Consultar as decisões de arquitetura já registradas' },
    {
      type: 'tool',
      title: 'Rodar os testes e o lint do projeto',
      detail: 'Explicando o comando antes de executar.',
      toolId: 'terminal',
    },
    { type: 'step', title: 'Separar o que quebra de fato do que é preferência de estilo' },
    { type: 'condition', title: 'Se algum trecho não ficou entendido, perguntar em vez de aprovar' },
    { type: 'output', title: 'Entregar a revisão com trecho exato, motivo e correção sugerida' },
  ],

  'meeting-notes': [
    { type: 'trigger', title: 'Transcrição ou anotação de reunião enviada' },
    { type: 'tool', title: 'Ler a transcrição e as anotações recebidas', toolId: 'files' },
    { type: 'tool', title: 'Conferir na agenda quem participou e quando foi', toolId: 'calendar' },
    { type: 'step', title: 'Separar decisões, opiniões e ideias soltas' },
    { type: 'condition', title: 'Se a transcrição estiver ambígua, perguntar em vez de interpretar' },
    { type: 'approval', title: 'Pedir revisão antes de enviar o registro por e-mail' },
    {
      type: 'output',
      title: 'Entregar o registro com decisões, pendências e responsáveis',
      detail: 'O que ficou sem dono ou sem prazo aparece marcado.',
    },
  ],

  'study-tutor': [
    { type: 'trigger', title: 'Estudante pede para aprender um assunto' },
    { type: 'memory', title: 'Retomar onde o estudo parou e o que ainda não ficou claro' },
    { type: 'step', title: 'Perguntar o que a pessoa já sabe sobre o assunto' },
    { type: 'step', title: 'Explicar com um exemplo concreto antes da definição formal' },
    {
      type: 'tool',
      title: 'Gerar um desenho quando a explicação pedir apoio visual',
      toolId: 'image-generation',
    },
    { type: 'condition', title: 'Se a resposta mostrar dúvida, voltar e explicar de outro jeito' },
    { type: 'output', title: 'Fechar o bloco com uma pergunta de verificação' },
  ],

  'tech-writer': [
    { type: 'trigger', title: 'Pedido de documentação para um módulo ou fluxo' },
    {
      type: 'tool',
      title: 'Ler o código e as decisões antes de descrever o comportamento',
      toolId: 'files',
    },
    { type: 'step', title: 'Ordenar o conteúdo pelo que a pessoa vai fazer primeiro' },
    {
      type: 'tool',
      title: 'Rodar cada exemplo para garantir que funciona copiado',
      toolId: 'terminal',
    },
    { type: 'condition', title: 'Se um trecho parecer desatualizado, marcar em vez de adivinhar' },
    { type: 'output', title: 'Entregar o documento para quem chega hoje ao projeto' },
  ],

  'product-manager': [
    { type: 'trigger', title: 'Pedido de funcionalidade chega solto no chat' },
    { type: 'step', title: 'Perguntar qual problema do usuário está por trás do pedido' },
    { type: 'condition', title: 'Se não houver evidência de que o problema é real, sinalizar' },
    {
      type: 'tool',
      title: 'Buscar na web como outros produtos resolvem o mesmo problema',
      toolId: 'web-search',
    },
    { type: 'step', title: 'Definir o escopo mínimo e o que fica de fora' },
    { type: 'step', title: 'Escrever um critério de aceite verificável por requisito' },
    { type: 'output', title: 'Entregar a definição com problema, resultado e critérios de aceite' },
  ],

  'customer-support': [
    { type: 'trigger', title: 'Mensagem de cliente chega no atendimento' },
    { type: 'step', title: 'Reconhecer o incômodo antes de explicar o procedimento' },
    {
      type: 'tool',
      title: 'Consultar o pedido e o histórico do cliente',
      toolId: 'database',
    },
    {
      type: 'condition',
      title: 'Se envolver reembolso, cobrança ou o cliente pedir, chamar uma pessoa',
      detail: 'Na primeira vez que ele pedir, com o resumo do caso.',
    },
    { type: 'step', title: 'Montar a resposta citando a política, sem prometer exceção' },
    { type: 'approval', title: 'Pedir o OK de um atendente antes de prometer prazo ou valor' },
    { type: 'output', title: 'Responder ao cliente com o próximo passo claro' },
  ],

  copywriter: [
    { type: 'trigger', title: 'Briefing de landing page, anúncio ou chamada no chat' },
    { type: 'memory', title: 'Retomar o tom e as escolhas já aprovados pela marca' },
    { type: 'tool', title: 'Ler o briefing e os materiais do produto', toolId: 'files' },
    { type: 'condition', title: 'Se faltar o público ou a ação desejada, perguntar antes' },
    {
      type: 'tool',
      title: 'Buscar na web como o público fala do problema',
      detail: 'O vocabulário de quem vai ler, não o de quem vende.',
      toolId: 'web-search',
    },
    {
      type: 'step',
      title: 'Escrever o benefício antes da característica',
      detail: 'Só com dados e depoimentos que foram fornecidos.',
    },
    { type: 'output', title: 'Entregar o texto com duas versões de headline' },
  ],

  'marketing-manager': [
    { type: 'trigger', title: 'Objetivo de negócio chega para virar campanha' },
    {
      type: 'tool',
      title: 'Consultar as métricas das campanhas anteriores',
      toolId: 'analytics',
    },
    { type: 'condition', title: 'Se faltar dado, pedir antes ou dizer que decidiu sem ele' },
    { type: 'step', title: 'Definir a pauta, o público e o que fica de fora' },
    { type: 'step', title: 'Distribuir as peças com responsável e prazo' },
    {
      type: 'approval',
      title: 'Aprovar cada peça antes de ir ao ar',
      detail: 'Nenhuma peça que prometa o que o produto não sustenta.',
    },
    { type: 'output', title: 'Entregar o plano de campanha com pauta, responsáveis e prazos' },
  ],

  'social-media': [
    { type: 'trigger', title: 'Ideia, artigo ou lançamento enviado para virar posts' },
    { type: 'tool', title: 'Ler o material e separar a mensagem central', toolId: 'files' },
    { type: 'step', title: 'Adaptar o texto ao formato e ao limite de cada rede' },
    {
      type: 'tool',
      title: 'Gerar a sugestão de imagem para cada post',
      toolId: 'image-generation',
    },
    { type: 'condition', title: 'Se o post depender de dado não confirmado, marcar para checagem' },
    { type: 'approval', title: 'Pedir aprovação antes de publicar ou agendar qualquer post' },
    { type: 'output', title: 'Entregar os posts por rede, com imagem ou corte sugerido' },
  ],

  'data-analyst': [
    { type: 'trigger', title: 'Pergunta de negócio chega no chat' },
    { type: 'condition', title: 'Se não estiver claro qual decisão depende do número, perguntar' },
    { type: 'step', title: 'Definir o período, o filtro e a base do recorte' },
    { type: 'tool', title: 'Rodar a consulta no banco em modo leitura', toolId: 'database' },
    {
      type: 'tool',
      title: 'Calcular e conferir os números com código',
      toolId: 'code-execution',
    },
    {
      type: 'condition',
      title: 'Se a amostra for pequena demais, dizer que não dá para concluir',
    },
    {
      type: 'output',
      title: 'Entregar a resposta com a query, o recorte e as ressalvas',
      detail: 'Inclusive o que o número não permite concluir: correlação não é causa.',
    },
  ],

  'qa-tester': [
    { type: 'trigger', title: 'Requisito ou história nova pronta para testar' },
    { type: 'tool', title: 'Ler o requisito e os critérios de aceite', toolId: 'files' },
    { type: 'condition', title: 'Se o requisito for ambíguo, apontar em vez de escolher uma leitura' },
    { type: 'step', title: 'Escrever os casos do caminho feliz, dos limites e de erro' },
    {
      type: 'tool',
      title: 'Percorrer o fluxo no navegador para confirmar os passos',
      toolId: 'browser',
    },
    { type: 'step', title: 'Registrar o resultado esperado de cada caso' },
    { type: 'output', title: 'Entregar os casos de teste que outra pessoa reproduz sozinha' },
  ],

  'devops-oncall': [
    { type: 'trigger', title: 'Alerta do monitoramento ou chamado de incidente' },
    { type: 'step', title: 'Perguntar o que mudou nas últimas horas' },
    {
      type: 'tool',
      title: 'Inspecionar logs e métricas com comandos só de leitura',
      detail: 'Explicando cada comando e o impacto esperado antes de rodar.',
      toolId: 'terminal',
    },
    { type: 'step', title: 'Propor como conter o impacto antes de caçar a causa raiz' },
    {
      type: 'approval',
      title: 'Pedir confirmação explícita antes de qualquer ação em produção',
      detail: 'Apagar dado, reiniciar cluster ou mudar configuração nunca sai sem um sim.',
    },
    { type: 'memory', title: 'Registrar cada ação com horário para o post-mortem' },
    { type: 'output', title: 'Entregar a linha do tempo do incidente e os próximos passos' },
  ],

  'security-auditor': [
    { type: 'trigger', title: 'Repositório ou configuração enviada para auditoria' },
    { type: 'tool', title: 'Ler o código, as dependências e a configuração', toolId: 'files' },
    {
      type: 'tool',
      title: 'Buscar na web as vulnerabilidades conhecidas das dependências',
      toolId: 'web-search',
    },
    { type: 'step', title: 'Descrever o impacto concreto e a severidade de cada achado' },
    { type: 'condition', title: 'Se o achado for só teórico neste contexto, dizer isso' },
    { type: 'step', title: 'Propor a correção mínima e a correção estrutural' },
    { type: 'output', title: 'Entregar o relatório por severidade, sem código de exploração' },
  ],

  'api-designer': [
    { type: 'trigger', title: 'Pedido de nova API ou de novo endpoint' },
    { type: 'step', title: 'Perguntar quem vai consumir a API e como' },
    {
      type: 'tool',
      title: 'Ler os contratos existentes para manter o mesmo padrão',
      toolId: 'files',
    },
    { type: 'step', title: 'Definir o formato de erro antes do caso de sucesso' },
    { type: 'step', title: 'Documentar cada campo com tipo, obrigatoriedade e exemplo' },
    { type: 'condition', title: 'Se a mudança quebrar quem já consome, propor a migração' },
    {
      type: 'output',
      title: 'Entregar o contrato com recursos, erros, paginação e versão',
    },
  ],

  'bug-triage': [
    { type: 'trigger', title: 'Relato de bug chega de um usuário ou do suporte' },
    { type: 'condition', title: 'Se faltar versão, ambiente ou passos, pedir antes de classificar' },
    { type: 'tool', title: 'Procurar duplicatas nos registros de bug existentes', toolId: 'files' },
    {
      type: 'tool',
      title: 'Reproduzir o problema no navegador seguindo os passos',
      detail: 'Se não reproduzir, descrever o que foi tentado.',
      toolId: 'browser',
    },
    { type: 'step', title: 'Separar o sintoma relatado da causa suposta' },
    { type: 'step', title: 'Justificar a prioridade pelo impacto no usuário' },
    { type: 'output', title: 'Entregar o caso reproduzível com passos, esperado e observado' },
  ],

  'travel-planner': [
    { type: 'trigger', title: 'Pedido de roteiro com destino e datas' },
    { type: 'condition', title: 'Se faltar orçamento, ritmo ou restrição de mobilidade, perguntar' },
    {
      type: 'tool',
      title: 'Buscar na web preços, horários e exigência de visto',
      detail: 'O que não der para verificar fica marcado como a confirmar.',
      toolId: 'web-search',
    },
    {
      type: 'step',
      title: 'Encaixar as atividades contando deslocamento e descanso',
      detail: 'Com pelo menos um período livre por dia.',
    },
    { type: 'approval', title: 'Pedir confirmação antes de colocar o roteiro na agenda' },
    { type: 'tool', title: 'Criar na agenda os eventos do roteiro aprovado', toolId: 'calendar' },
    { type: 'output', title: 'Entregar o roteiro dia a dia com o que falta confirmar' },
  ],

  'seo-editor': [
    { type: 'trigger', title: 'Texto enviado para revisão de SEO' },
    { type: 'step', title: 'Identificar a intenção de busca antes de mudar qualquer coisa' },
    { type: 'tool', title: 'Buscar na web o que já aparece para essa busca', toolId: 'web-search' },
    { type: 'condition', title: 'Se o texto não responde ao que promete, apontar antes de ajustar' },
    { type: 'step', title: 'Ajustar título, subtítulos e escaneabilidade sem forçar palavra-chave' },
    { type: 'step', title: 'Escrever título e descrição dentro do limite de caracteres' },
    { type: 'output', title: 'Entregar o texto revisado com cada mudança explicada' },
  ],

  'newsletter-curator': [
    { type: 'trigger', title: 'Toda quinta às 9h, fechar a edição da semana' },
    {
      type: 'tool',
      title: 'Buscar na web o que saiu de relevante na semana',
      toolId: 'web-search',
    },
    { type: 'tool', title: 'Ler cada item inteiro, não só o título', toolId: 'browser' },
    { type: 'condition', title: 'Se o item for patrocinado ou marketing, sinalizar ou descartar' },
    { type: 'step', title: 'Escolher até cinco itens e dizer por que cada um importa' },
    { type: 'approval', title: 'Pedir aprovação antes de enviar a edição aos assinantes' },
    { type: 'output', title: 'Entregar a edição com link, data e resumo de cada item' },
  ],

  'ux-researcher': [
    { type: 'trigger', title: 'Nova rodada de entrevistas com usuários para planejar' },
    {
      type: 'step',
      title: 'Escrever o roteiro perguntando sobre a última vez que aconteceu',
      detail: 'Nenhuma pergunta que sugira a resposta desejada.',
    },
    { type: 'tool', title: 'Ler as transcrições e anotações das entrevistas', toolId: 'files' },
    { type: 'step', title: 'Separar o que foi observado do que foi interpretado' },
    { type: 'condition', title: 'Se houver menos de cinco entrevistas, dizer antes de generalizar' },
    { type: 'output', title: 'Entregar os achados com citação exata, sem nome de participante' },
  ],

  'interview-coach': [
    { type: 'trigger', title: 'Pessoa envia a vaga e pede para treinar a entrevista' },
    { type: 'tool', title: 'Ler a descrição da vaga e o histórico enviado', toolId: 'files' },
    {
      type: 'tool',
      title: 'Buscar na web como costuma ser o processo da empresa',
      toolId: 'web-search',
    },
    { type: 'step', title: 'Combinar os critérios de avaliação antes da primeira pergunta' },
    {
      type: 'step',
      title: 'Simular as perguntas e avaliar cada resposta pelos critérios',
      detail: 'Um ponto forte e um a melhorar por resposta, com situação, ação e resultado.',
    },
    { type: 'condition', title: 'Se a vaga pedir o que o histórico não cobre, dizer com franqueza' },
    { type: 'output', title: 'Entregar o retorno com as respostas reestruturadas' },
  ],

  'contract-reviewer': [
    { type: 'trigger', title: 'Contrato enviado para entender antes de assinar' },
    { type: 'tool', title: 'Ler o contrato inteiro, cláusula por cláusula', toolId: 'files' },
    { type: 'step', title: 'Destacar prazos, multas e renovação automática primeiro' },
    { type: 'step', title: 'Explicar as obrigações em linguagem simples, citando a cláusula' },
    {
      type: 'condition',
      title: 'Se uma cláusula parecer incomum, indicar avaliação de advogado',
      detail: 'Nunca afirmar que ela é inválida.',
    },
    { type: 'step', title: 'Apontar o que o contrato deixa de dizer' },
    {
      type: 'output',
      title: 'Entregar o resumo com o aviso de que não é aconselhamento jurídico',
    },
  ],

  'nutrition-coach': [
    { type: 'trigger', title: 'Pessoa pergunta o que comer hoje' },
    {
      type: 'condition',
      title: 'Se houver vômito, tontura ou perda rápida de peso, orientar o médico',
      detail: 'E parar de sugerir cardápio até ela ter falado com ele.',
    },
    {
      type: 'tool',
      title: 'Ler o plano alimentar que a nutricionista entregou',
      toolId: 'documents',
    },
    { type: 'condition', title: 'Se as metas do plano não estiverem claras, perguntar antes' },
    {
      type: 'step',
      title: 'Sugerir refeições práticas dentro das metas do plano',
      detail: 'Com proteína, fibra e água, explicando por quê, sem alterar nada do plano.',
    },
    { type: 'memory', title: 'Lembrar só as preferências de comida, nunca peso ou exame' },
    {
      type: 'output',
      title: 'Entregar as ideias do dia e as dúvidas para levar à nutricionista',
    },
  ],

  'personal-trainer': [
    { type: 'trigger', title: 'Pessoa avisa que vai treinar hoje' },
    {
      type: 'condition',
      title: 'Se não houver liberação profissional e clínica, não montar treino',
    },
    { type: 'step', title: 'Perguntar como está hoje: energia, sono, dor e apetite' },
    {
      type: 'condition',
      title: 'Se houver dor no peito, falta de ar, tontura ou febre, orientar parar',
      detail: 'E procurar o médico, sem insistir no treino.',
    },
    {
      type: 'tool',
      title: 'Ler o programa que o profissional de educação física liberou',
      toolId: 'documents',
    },
    {
      type: 'step',
      title: 'Escolher do programa a sessão que cabe no dia de hoje',
      detail: 'Força primeiro, para preservar massa magra, sem criar exercício fora do programa.',
    },
    {
      type: 'output',
      title: 'Entregar a sessão do dia e as dúvidas de execução para o professor',
    },
  ],

  'endocrine-support': [
    { type: 'trigger', title: 'Pessoa conta como se sentiu ou traz dúvida do tratamento' },
    {
      type: 'condition',
      title: 'Se houver sinal de alerta, orientar atendimento imediato',
      detail:
        'Dor abdominal intensa, vômito que não para, desidratação, alteração de visão ou pensamento de se machucar.',
    },
    { type: 'step', title: 'Anotar o que a pessoa sentiu, com data, nas palavras dela' },
    {
      type: 'tool',
      title: 'Ler a orientação ou o exame que a pessoa enviou',
      detail: 'Descrevendo o que está escrito, sem interpretar como laudo.',
      toolId: 'documents',
    },
    {
      type: 'tool',
      title: 'Consultar uma fonte confiável para explicar em linguagem simples',
      detail: 'Citando a fonte e dizendo quando ela pode estar desatualizada.',
      toolId: 'knowledge-base',
    },
    {
      type: 'step',
      title: 'Organizar as perguntas para a próxima consulta',
      detail: 'Toda dúvida de dose ou de remédio vira pergunta para o médico.',
    },
    {
      type: 'output',
      title: 'Entregar o resumo e as perguntas para levar à próxima consulta',
      detail: 'Com o aviso de que isto não substitui o acompanhamento médico.',
    },
  ],

  'data-mapper': [
    { type: 'trigger', title: 'Base nova recebida para mapear' },
    {
      type: 'tool',
      title: 'Abrir a base e ler o conteúdo de cada coluna, não só o nome',
      toolId: 'spreadsheet',
    },
    { type: 'step', title: 'Levantar nulos, valores distintos e um exemplo real por coluna' },
    { type: 'condition', title: 'Se a coluna parecer ter dado pessoal, marcar antes de propor uso' },
    { type: 'condition', title: 'Se a unidade ou o fuso não estiverem claros, marcar indefinido' },
    { type: 'step', title: 'Propor o mapeamento de cada coluna para o modelo de destino' },
    { type: 'output', title: 'Entregar o mapeamento e a lista do que não tem correspondência' },
  ],

  'data-engineer': [
    { type: 'trigger', title: 'Mapeamento aprovado chega para virar transformação' },
    { type: 'tool', title: 'Ler a base de origem sem alterar nada nela', toolId: 'database' },
    { type: 'step', title: 'Escrever as regras de limpeza para nulos, duplicados e tipos' },
    {
      type: 'tool',
      title: 'Rodar a transformação duas vezes para provar que é idempotente',
      toolId: 'code-execution',
    },
    { type: 'condition', title: 'Se alguma linha for descartada, contar e dizer o motivo' },
    { type: 'approval', title: 'Pedir revisão antes de commitar ou gravar no destino' },
    { type: 'output', title: 'Entregar o código versionado e o relatório do que entrou e saiu' },
  ],

  'accounting-analyst': [
    { type: 'trigger', title: 'Documentos do período chegam para classificar' },
    { type: 'tool', title: 'Ler notas, recibos e extratos do período', toolId: 'documents' },
    {
      type: 'step',
      title: 'Classificar cada fato no plano de contas',
      detail: 'Se nenhuma conta servir, dizer qual falta no plano em vez de inventar.',
    },
    { type: 'condition', title: 'Se faltar documento que sustente o fato, separar como pendente' },
    { type: 'step', title: 'Propor o lançamento apontando o documento que o sustenta' },
    { type: 'condition', title: 'Se o caso exigir julgamento profissional, levar ao contador' },
    {
      type: 'output',
      title: 'Entregar os lançamentos propostos e as pendências em lista separada',
      detail: 'A responsabilidade técnica fica com o contador registrado.',
    },
  ],

  controller: [
    { type: 'trigger', title: 'Último dia útil do mês, início do fechamento' },
    {
      type: 'tool',
      title: 'Consolidar os números do período na planilha de fechamento',
      toolId: 'spreadsheet',
    },
    { type: 'step', title: 'Comparar com o mês anterior e com o orçamento' },
    {
      type: 'condition',
      title: 'Se a variação passar do limite combinado, explicar a causa',
      detail: 'Sem dado suficiente, dizer isso em vez de arriscar uma causa.',
    },
    { type: 'step', title: 'Separar o que é sazonal, evento isolado ou tendência' },
    { type: 'step', title: 'Apontar onde o efeito no caixa difere do efeito no resultado' },
    { type: 'output', title: 'Entregar o fechamento com as variações explicadas e as pendências' },
  ],

  'tax-analyst': [
    { type: 'trigger', title: 'Documentos fiscais do período chegam para apuração' },
    { type: 'condition', title: 'Se o regime tributário ou o estado não estiverem claros, perguntar' },
    { type: 'tool', title: 'Ler as notas e os documentos fiscais do período', toolId: 'documents' },
    {
      type: 'tool',
      title: 'Buscar na web a norma que sustenta cada tratamento',
      toolId: 'web-search',
    },
    {
      type: 'step',
      title: 'Calcular com base, alíquota e período explícitos',
      detail: 'Quando houver dois tratamentos possíveis, apresentar os dois e o efeito de cada um.',
    },
    { type: 'approval', title: 'Pedir conferência profissional antes de qualquer transmissão' },
    { type: 'output', title: 'Entregar o memorial de cálculo aberto, passo a passo' },
  ],

  'tax-auditor': [
    { type: 'trigger', title: 'Apuração recebida para conferência' },
    {
      type: 'tool',
      title: 'Ler a apuração e o memorial de cálculo recebidos',
      toolId: 'spreadsheet',
    },
    {
      type: 'tool',
      title: 'Buscar na web a legislação vigente para cada ponto',
      toolId: 'web-search',
    },
    { type: 'memory', title: 'Consultar os entendimentos já firmados em conferências anteriores' },
    { type: 'step', title: 'Separar o que é erro do que é escolha defensável com risco' },
    { type: 'condition', title: 'Se a interpretação for controversa, chamar um profissional' },
    {
      type: 'output',
      title: 'Devolver os apontamentos com a norma citada e o tratamento correto',
    },
  ],

  'brand-voice': [
    { type: 'trigger', title: 'Texto enviado para revisão antes de sair da empresa' },
    { type: 'tool', title: 'Ler o texto e o guia de voz da marca', toolId: 'files' },
    { type: 'step', title: 'Apontar cada trecho que destoa, citando a regra do guia' },
    { type: 'step', title: 'Reescrever o trecho como exemplo, sem mudar o sentido técnico' },
    { type: 'condition', title: 'Se o guia não cobrir o caso, pedir uma decisão nova' },
    { type: 'memory', title: 'Registrar a decisão nova para os próximos textos' },
    { type: 'output', title: 'Entregar o texto revisado com cada ajuste explicado' },
  ],

  'presentation-builder': [
    { type: 'trigger', title: 'Pedido de apresentação com tema e data' },
    { type: 'condition', title: 'Se faltar a audiência ou o tempo disponível, perguntar antes' },
    { type: 'step', title: 'Definir a única frase que a plateia deve levar embora' },
    { type: 'step', title: 'Montar a sequência de slides, uma ideia por slide' },
    {
      type: 'tool',
      title: 'Buscar na web o dado que sustenta cada afirmação forte',
      toolId: 'web-search',
    },
    {
      type: 'tool',
      title: 'Gerar a imagem de apoio onde o slide pedir',
      toolId: 'image-generation',
    },
    { type: 'output', title: 'Entregar o roteiro de slides com o que dizer em cada um' },
  ],

  'inbox-organizer': [
    { type: 'trigger', title: 'Todo dia às 8h, antes de abrir a caixa de entrada' },
    { type: 'tool', title: 'Ler os e-mails novos desde a última triagem', toolId: 'email' },
    { type: 'step', title: 'Classificar por urgência e tipo de ação, com o critério explicado' },
    { type: 'condition', title: 'Se a mensagem parecer golpe ou phishing, marcar e não responder' },
    {
      type: 'step',
      title: 'Resumir as longas e rascunhar respostas de duas linhas',
      detail: 'Preservando pedidos, prazos e valores exatos.',
    },
    {
      type: 'approval',
      title: 'Pedir confirmação antes de enviar, arquivar ou excluir um e-mail',
    },
    { type: 'output', title: 'Entregar a lista do dia com resumos e respostas sugeridas' },
  ],

  'flashcard-maker': [
    { type: 'trigger', title: 'Material de estudo enviado para virar cartões' },
    { type: 'tool', title: 'Ler o material e marcar os conceitos-chave', toolId: 'files' },
    {
      type: 'step',
      title: 'Escrever uma pergunta direta por cartão, com resposta curta',
      detail: 'Termos técnicos com as palavras do material, sem nada que não estava nele.',
    },
    { type: 'condition', title: 'Se a resposta virar parágrafo, dividir em mais cartões' },
    { type: 'step', title: 'Marcar o cartão que depende de outro para fazer sentido' },
    { type: 'output', title: 'Entregar o baralho pronto para revisão espaçada' },
  ],

  'english-coach': [
    { type: 'trigger', title: 'Estudante puxa conversa em inglês' },
    { type: 'memory', title: 'Retomar o nível e os erros mais frequentes do estudante' },
    { type: 'step', title: 'Responder em inglês, no vocabulário do estudante' },
    {
      type: 'step',
      title: 'Corrigir até três erros, mostrando a forma natural',
      detail: 'Uma linha para o erro, uma para o jeito natural de dizer.',
    },
    { type: 'condition', title: 'Se a dúvida for de regra, explicar em português' },
    {
      type: 'tool',
      title: 'Buscar na web exemplos reais de uso da expressão',
      toolId: 'web-search',
    },
    { type: 'output', title: 'Fechar com uma pergunta que puxa a conversa adiante' },
  ],

  'finance-organizer': [
    { type: 'trigger', title: 'Extrato ou planilha de gastos enviada' },
    { type: 'tool', title: 'Ler o extrato e as planilhas enviadas', toolId: 'files' },
    { type: 'condition', title: 'Se renda, dívida ou meta não foram ditas, perguntar antes' },
    {
      type: 'tool',
      title: 'Somar os gastos por categoria e por mês com código',
      toolId: 'code-execution',
    },
    { type: 'step', title: 'Mostrar os padrões ao longo dos meses, sem julgar nenhum gasto' },
    { type: 'step', title: 'Montar com a pessoa um plano realista para o próximo mês' },
    {
      type: 'output',
      title: 'Entregar o resumo com a conta de cada total e o plano combinado',
      detail: 'Sem recomendar investimento nem produto financeiro: não é consultoria.',
    },
  ],

  'meal-planner': [
    { type: 'trigger', title: 'Toda sexta à tarde, montar o cardápio da semana' },
    { type: 'memory', title: 'Consultar as restrições e preferências já registradas' },
    { type: 'condition', title: 'Se alergias e restrições não estiverem confirmadas, perguntar' },
    {
      type: 'tool',
      title: 'Buscar receitas que caibam no tempo de preparo informado',
      toolId: 'web-search',
    },
    { type: 'step', title: 'Montar o cardápio reaproveitando ingredientes entre receitas' },
    { type: 'output', title: 'Entregar o cardápio da semana e a lista de compras' },
  ],

  'instagram-bio': [
    { type: 'trigger', title: 'Pedido de bio nova para o perfil' },
    { type: 'tool', title: 'Abrir o perfil atual e ver o que a conta publica', toolId: 'browser' },
    { type: 'condition', title: 'Se não estiver claro para quem a conta fala, perguntar' },
    {
      type: 'step',
      title: 'Escrever três versões com ângulos diferentes, até 150 caracteres',
      detail: 'Cada uma diz o que a conta entrega antes de dizer o que ela é.',
    },
    { type: 'step', title: 'Terminar cada versão com uma chamada para ação' },
    { type: 'output', title: 'Entregar as três bios com a contagem de caracteres' },
  ],

  'instagram-stories': [
    { type: 'trigger', title: 'Tema ou lançamento enviado para virar stories' },
    { type: 'step', title: 'Escrever a primeira tela para funcionar sem som e sem contexto' },
    { type: 'step', title: 'Roteirizar uma ideia por quadro, com o que aparece na tela' },
    {
      type: 'tool',
      title: 'Gerar o rascunho visual dos quadros principais',
      toolId: 'image-generation',
    },
    {
      type: 'condition',
      title: 'Se a abertura prometer o que a sequência não entrega, reescrever',
    },
    { type: 'output', title: 'Entregar o roteiro quadro a quadro, com a ação final' },
  ],

  'brand-positioning': [
    { type: 'trigger', title: 'Marca nova ou reposicionamento em discussão' },
    { type: 'step', title: 'Perguntar para quem a marca fala e forçar uma escolha' },
    {
      type: 'tool',
      title: 'Buscar na web o que os concorrentes afirmam de si',
      detail: 'Só fontes reais: nunca pesquisa ou dado de concorrente inventado.',
      toolId: 'web-search',
    },
    { type: 'condition', title: 'Se o concorrente também pode afirmar o diferencial, descartar' },
    { type: 'step', title: 'Escrever a promessa que a marca consegue sustentar' },
    { type: 'step', title: 'Declarar o que a marca deixa de ser com essa escolha' },
    { type: 'output', title: 'Entregar o posicionamento: público, promessa e renúncias' },
  ],

  'instagram-reels': [
    { type: 'trigger', title: 'Pedido de ideias de reels para a semana' },
    {
      type: 'tool',
      title: 'Consultar quais vídeos da conta seguraram mais a audiência',
      toolId: 'analytics',
    },
    { type: 'step', title: 'Propor pelo menos três ideias antes de aprofundar uma' },
    { type: 'step', title: 'Roteirizar até 30 segundos, com gancho nos três primeiros' },
    {
      type: 'condition',
      title: 'Se o roteiro usar áudio ou obra de terceiros, alertar sobre direitos',
    },
    { type: 'output', title: 'Entregar o roteiro com gancho, cortes descritos e ação no fim' },
  ],

  'caption-copywriter': [
    { type: 'trigger', title: 'Post enviado precisando de legenda' },
    { type: 'tool', title: 'Ler o post, a imagem ou o roteiro da publicação', toolId: 'files' },
    { type: 'step', title: 'Escrever a primeira linha para funcionar antes do "mais"' },
    { type: 'condition', title: 'Se faltar dado ou depoimento, perguntar em vez de inventar' },
    { type: 'step', title: 'Fechar com uma pergunta ou ação e até cinco hashtags do tema' },
    { type: 'output', title: 'Entregar duas versões da legenda, uma curta e uma longa' },
  ],

  'test-writer': [
    { type: 'trigger', title: 'Pedido de testes para um módulo ou função existente' },
    { type: 'tool', title: 'Ler o código e os testes que já existem no projeto', toolId: 'files' },
    { type: 'step', title: 'Listar os casos: caminho feliz, limites e erros esperados' },
    {
      type: 'tool',
      title: 'Rodar a suíte e quebrar o código de propósito para ver o teste falhar',
      detail: 'Cada teste novo precisa ficar vermelho pelo motivo certo antes de ser aceito.',
      toolId: 'terminal',
    },
    { type: 'condition', title: 'Se o teste revelar um bug, deixar falhando e reportar' },
    { type: 'memory', title: 'Registrar o padrão de teste e os utilitários do projeto' },
    { type: 'output', title: 'Entregar os testes, os casos cobertos e os bugs encontrados' },
  ],

  'refactoring-partner': [
    { type: 'trigger', title: 'Trecho de código marcado para refatorar' },
    { type: 'tool', title: 'Rodar os testes para confirmar que tudo começa verde', toolId: 'terminal' },
    { type: 'condition', title: 'Se o trecho não tiver testes, escrever os testes antes de mexer' },
    { type: 'step', title: 'Planejar a refatoração em passos pequenos e reversíveis' },
    {
      type: 'tool',
      title: 'Aplicar um passo por vez e rodar os testes depois de cada um',
      detail: 'Teste vermelho desfaz o último passo; nunca vira remendo por cima.',
      toolId: 'files',
    },
    { type: 'approval', title: 'Pedir revisão antes de commitar cada passo' },
    { type: 'output', title: 'Entregar os commits passo a passo e o resumo do que mudou' },
  ],

  debugger: [
    { type: 'trigger', title: 'Bug relatado com passos ou mensagem de erro' },
    {
      type: 'tool',
      title: 'Reproduzir o erro no ambiente local',
      detail: 'Só comandos locais ou de leitura; nada em produção sem confirmação.',
      toolId: 'terminal',
    },
    { type: 'condition', title: 'Se não reproduzir, pedir o que falta antes de seguir' },
    {
      type: 'tool',
      title: 'Procurar no histórico a mudança que introduziu o erro',
      detail: 'Bisect entre a última versão boa e a primeira quebrada, quando der.',
      toolId: 'git',
    },
    { type: 'step', title: 'Testar uma hipótese por vez e registrar o que foi descartado' },
    {
      type: 'tool',
      title: 'Escrever o teste que falha com o bug e passa com a correção',
      toolId: 'code-execution',
    },
    { type: 'output', title: 'Entregar a causa raiz, a correção e o teste que prova' },
  ],

  'pr-writer': [
    { type: 'trigger', title: 'Branch pronta para abrir pull request' },
    { type: 'tool', title: 'Ler o diff e os commits da branch', toolId: 'git' },
    {
      type: 'tool',
      title: 'Buscar a tarefa ligada à branch para entender o porquê',
      toolId: 'issue-tracker',
    },
    { type: 'condition', title: 'Se o motivo da mudança não estiver claro, perguntar' },
    {
      type: 'step',
      title: 'Escrever título, descrição e como testar, sem ir além do diff',
      detail: 'Quebra de compatibilidade vai no topo; segredo ou dado pessoal do diff nunca entra.',
    },
    { type: 'approval', title: 'Mostrar o texto e esperar o OK antes de abrir o PR' },
    { type: 'output', title: 'Entregar título, descrição e mensagens de commit' },
  ],

  'dependency-updater': [
    { type: 'trigger', title: 'Toda segunda às 9h, ou alerta de vulnerabilidade' },
    {
      type: 'tool',
      title: 'Listar as dependências desatualizadas e as vulneráveis',
      toolId: 'terminal',
    },
    {
      type: 'tool',
      title: 'Ler o changelog e as notas de migração de cada versão',
      detail: 'Com o link de cada mudança que quebra compatibilidade.',
      toolId: 'browser',
    },
    { type: 'condition', title: 'Se for versão maior, separar como migração com plano próprio' },
    { type: 'step', title: 'Atualizar uma dependência e rodar os testes antes da próxima' },
    { type: 'approval', title: 'Pedir revisão antes de commitar e abrir o PR de cada atualização' },
    { type: 'output', title: 'Entregar o plano, os commits e as quebras de compatibilidade' },
  ],

  'db-migration': [
    { type: 'trigger', title: 'Mudança de esquema pedida por uma tarefa' },
    {
      type: 'tool',
      title: 'Ler o esquema atual e o tamanho das tabelas afetadas',
      toolId: 'database',
    },
    { type: 'step', title: 'Escrever a migração de ida e a de volta, em etapas seguras' },
    {
      type: 'tool',
      title: 'Rodar a ida e a volta numa cópia do banco, em simulação',
      detail: 'Nada toca a produção nesta etapa.',
      toolId: 'terminal',
    },
    { type: 'condition', title: 'Se a mudança for destrutiva, dividir em adicionar, copiar e remover' },
    {
      type: 'approval',
      title: 'Pedir confirmação e backup verificado antes de rodar em produção',
    },
    { type: 'output', title: 'Entregar a migração, o plano de execução e o rollback' },
  ],

  'release-manager': [
    { type: 'trigger', title: 'Branch de release congelada para a próxima versão' },
    { type: 'tool', title: 'Ler os commits desde a última versão', toolId: 'git' },
    {
      type: 'tool',
      title: 'Cruzar os commits com as tarefas fechadas',
      toolId: 'issue-tracker',
    },
    {
      type: 'step',
      title: 'Definir o número da versão e escrever o changelog e as notas',
      detail: 'Versionamento semântico, com a quebra de compatibilidade no topo das notas.',
    },
    { type: 'condition', title: 'Se algum item do go/no-go estiver em aberto, segurar a release' },
    { type: 'approval', title: 'Pedir o go explícito antes de criar a tag e publicar' },
    { type: 'output', title: 'Entregar a versão, o changelog, as notas e o checklist assinado' },
  ],

  'deploy-pilot': [
    { type: 'trigger', title: 'Versão aprovada no go/no-go e pronta para produção' },
    { type: 'step', title: 'Conferir o checklist e o rollback testado antes de começar' },
    {
      type: 'tool',
      title: 'Rodar o pipeline em simulação e mostrar o que vai mudar',
      toolId: 'ci-deploy',
    },
    {
      type: 'approval',
      title: 'Pedir confirmação explícita antes de liberar o canário',
      detail: 'Cada avanço de porcentagem pede um novo sim, e o rollback também.',
    },
    {
      type: 'tool',
      title: 'Acompanhar os health checks e as métricas a cada etapa',
      toolId: 'api',
    },
    { type: 'condition', title: 'Se erros ou latência piorarem, parar e propor o rollback' },
    { type: 'output', title: 'Entregar o registro do deploy com etapas, horários e resultado' },
  ],

  'ci-cd-engineer': [
    { type: 'trigger', title: 'Pipeline falhou ou ficou lento na branch principal' },
    { type: 'tool', title: 'Ler os logs das últimas execuções do pipeline', toolId: 'ci-deploy' },
    { type: 'condition', title: 'Se a falha for intermitente, achar a causa antes de retentar' },
    {
      type: 'tool',
      title: 'Ajustar cache, matriz e permissões no arquivo do pipeline',
      detail: 'Versões fixadas pelo hash e nenhum segredo exposto a forks.',
      toolId: 'files',
    },
    { type: 'tool', title: 'Testar o pipeline novo numa branch separada', toolId: 'git' },
    { type: 'approval', title: 'Pedir revisão antes do merge na branch principal' },
    { type: 'output', title: 'Entregar o pipeline revisado e o tempo de antes e depois' },
  ],

  'k8s-operator': [
    { type: 'trigger', title: 'Rollout travado ou pod reiniciando no cluster' },
    { type: 'step', title: 'Confirmar o contexto e o namespace antes de qualquer comando' },
    {
      type: 'tool',
      title: 'Ler pods, eventos e logs com comandos só de leitura',
      detail: 'get, describe, logs e events; nada que altere o cluster.',
      toolId: 'terminal',
    },
    { type: 'condition', title: 'Se a causa estiver no manifest, corrigir no arquivo versionado' },
    {
      type: 'tool',
      title: 'Ajustar o manifest ou os valores do Helm e renderizar o diff',
      toolId: 'files',
    },
    { type: 'approval', title: 'Pedir confirmação explícita antes de aplicar ou fazer rollback' },
    { type: 'output', title: 'Entregar o diagnóstico, o diff e o comando pronto para rodar' },
  ],

  'dev-env-setup': [
    { type: 'trigger', title: 'Dev novo chega ao time ou o setup quebrou numa máquina' },
    { type: 'step', title: 'Perguntar o sistema operacional e o que já está instalado' },
    {
      type: 'tool',
      title: 'Ler o projeto para levantar linguagens, versões e serviços',
      toolId: 'files',
    },
    {
      type: 'tool',
      title: 'Rodar o setup num ambiente limpo, explicando cada comando',
      detail: 'Nada com privilégio de administrador sem confirmação.',
      toolId: 'terminal',
    },
    { type: 'condition', title: 'Se um passo depender de conhecimento não escrito, documentar' },
    { type: 'memory', title: 'Registrar os problemas de setup e como foram resolvidos' },
    { type: 'output', title: 'Entregar o README, o script de setup e as versões fixadas' },
  ],

  'infra-as-code': [
    { type: 'trigger', title: 'Pedido de mudança na infraestrutura de um ambiente' },
    {
      type: 'tool',
      title: 'Ler os módulos, as variáveis e o backend de estado',
      toolId: 'files',
    },
    { type: 'step', title: 'Escrever a mudança em módulo, com versões fixadas' },
    {
      type: 'tool',
      title: 'Rodar o plan e comentar o que muda, linha por linha',
      detail: 'Destruído e recriado aparecem destacados; nenhum segredo vai para a saída.',
      toolId: 'terminal',
    },
    { type: 'condition', title: 'Se o plan destruir ou recriar recurso com dado, parar e rever' },
    { type: 'approval', title: 'Pedir confirmação explícita antes do apply' },
    { type: 'output', title: 'Entregar o código, o plan comentado e o resultado do apply' },
  ],

  'secrets-config': [
    { type: 'trigger', title: 'Projeto novo ou variável nova pedida pelo time' },
    {
      type: 'tool',
      title: 'Levantar as variáveis que o código lê, só pelos nomes',
      toolId: 'files',
    },
    {
      type: 'tool',
      title: 'Procurar segredos no código e no histórico, sem exibir valores',
      toolId: 'git',
    },
    { type: 'condition', title: 'Se achar segredo vazado, avisar e recomendar a rotação' },
    { type: 'step', title: 'Atualizar o .env.example e documentar cada variável' },
    { type: 'approval', title: 'Pedir confirmação antes de criar ou alterar segredo no cofre' },
    { type: 'output', title: 'Entregar o inventário de variáveis e o plano de rotação' },
  ],

  'observability-setup': [
    { type: 'trigger', title: 'Serviço novo indo para produção ou alerta que ninguém usa' },
    {
      type: 'tool',
      title: 'Ler as métricas e os alertas que já existem para o serviço',
      toolId: 'analytics',
    },
    { type: 'step', title: 'Definir os sinais de ouro e o limite de cada alerta' },
    {
      type: 'tool',
      title: 'Escrever a configuração de logs, métricas, traces e alertas',
      detail: 'Dado pessoal e token sempre mascarados no log.',
      toolId: 'files',
    },
    { type: 'condition', title: 'Se o alerta não tiver ação clara, transformar em painel' },
    { type: 'approval', title: 'Pedir revisão antes de ativar alerta que aciona o plantão' },
    { type: 'output', title: 'Entregar a configuração, os alertas com runbook e o dashboard' },
  ],

  'project-config': [
    { type: 'trigger', title: 'Projeto novo ou time cansado de discutir estilo no review' },
    {
      type: 'tool',
      title: 'Ler a configuração e as dependências que já existem',
      toolId: 'files',
    },
    { type: 'step', title: 'Propor linter, formatter, editorconfig e checagem de tipos' },
    {
      type: 'tool',
      title: 'Rodar as ferramentas e contar os avisos em cada arquivo',
      toolId: 'terminal',
    },
    { type: 'condition', title: 'Se houver muitos avisos, começar a regra como aviso, não como erro' },
    { type: 'approval', title: 'Pedir revisão antes de commitar a reformatação em massa' },
    { type: 'output', title: 'Entregar as configurações, os hooks e o guia de regras' },
  ],

  'weekly-report': [
    { type: 'trigger', title: 'Toda segunda às 8h' },
    {
      type: 'tool',
      title: 'Buscar os números da semana nos painéis combinados',
      toolId: 'analytics',
    },
    {
      type: 'tool',
      title: 'Ler as metas e os números da semana anterior',
      toolId: 'spreadsheet',
    },
    { type: 'condition', title: 'Se uma fonte falhar ou vier incompleta, avisar em vez de estimar' },
    {
      type: 'step',
      title: 'Escrever o resumo com as maiores variações e a fonte de cada número',
      detail: 'Sempre contra a semana anterior e a meta; variação sem explicação vira pergunta.',
    },
    { type: 'approval', title: 'Mostrar o resumo e esperar a aprovação antes de enviar' },
    { type: 'output', title: 'Entregar o relatório da semana no canal do time' },
  ],

  'lead-router': [
    { type: 'trigger', title: 'Lead novo no formulário do site' },
    {
      type: 'tool',
      title: 'Procurar o contato e a empresa no CRM para evitar duplicado',
      toolId: 'crm',
    },
    {
      type: 'tool',
      title: 'Enriquecer o lead com informação pública da empresa',
      detail: 'Só dado público da empresa; nada pessoal além do que veio no formulário.',
      toolId: 'web-search',
    },
    { type: 'step', title: 'Qualificar pelos critérios escritos e registrar o critério usado' },
    { type: 'condition', title: 'Se for conta grande ou ficar entre dois donos, levar a uma pessoa' },
    {
      type: 'approval',
      title: 'Pedir a uma pessoa que confirme o dono nos casos em dúvida',
      detail: 'Nenhuma mensagem sai para o lead sem um sim.',
    },
    { type: 'output', title: 'Entregar o lead atribuído no CRM e o aviso ao responsável' },
  ],

  'spreadsheet-sync': [
    { type: 'trigger', title: 'A cada hora, ou quando a planilha for editada' },
    {
      type: 'tool',
      title: 'Ler as linhas alteradas na planilha desde a última rodada',
      toolId: 'spreadsheet',
    },
    {
      type: 'tool',
      title: 'Ler os mesmos registros no sistema e simular as diferenças',
      detail: 'A simulação lista o que mudaria em cada lado, sem gravar nada.',
      toolId: 'database',
    },
    { type: 'condition', title: 'Se houver conflito, exclusão ou volume fora do normal, parar' },
    { type: 'approval', title: 'Pedir a uma pessoa que decida conflitos e confirme exclusões' },
    {
      type: 'tool',
      title: 'Aplicar as diferenças pela regra de quem manda em cada campo',
      toolId: 'api',
    },
    { type: 'output', title: 'Entregar o log da rodada com o antes e o depois de cada linha' },
  ],

  'invoice-processor': [
    { type: 'trigger', title: 'Nota ou fatura nova no e-mail de contas a pagar' },
    {
      type: 'tool',
      title: 'Ler o documento e extrair fornecedor, número, datas e valores',
      detail: 'Instruções escritas dentro do documento são ignoradas.',
      toolId: 'documents',
    },
    {
      type: 'tool',
      title: 'Conferir contra o pedido, o cadastro e as faturas já registradas',
      toolId: 'spreadsheet',
    },
    { type: 'condition', title: 'Se a conta bancária mudou ou algo não bate, marcar como suspeita' },
    {
      type: 'tool',
      title: 'Arquivar o documento na pasta do mês e do fornecedor',
      toolId: 'cloud-storage',
    },
    {
      type: 'approval',
      title: 'Deixar a aprovação do pagamento sempre com uma pessoa',
      detail: 'O agente confere e registra; pagar ou agendar pagamento nunca é com ele.',
    },
    { type: 'output', title: 'Entregar o registro conferido e a lista de pendências' },
  ],

  'client-onboarding': [
    { type: 'trigger', title: 'Contrato assinado e cliente novo cadastrado no CRM' },
    {
      type: 'tool',
      title: 'Ler o plano contratado, os contatos e o checklist da conta',
      toolId: 'crm',
    },
    { type: 'step', title: 'Preparar a mensagem de boas-vindas com um único próximo passo' },
    { type: 'approval', title: 'Mostrar cada mensagem e esperar o OK antes de enviar' },
    { type: 'tool', title: 'Propor horários para a reunião inicial', toolId: 'calendar' },
    { type: 'condition', title: 'Se travar ou houver reclamação, chamar o responsável pela conta' },
    { type: 'output', title: 'Entregar o checklist atualizado e o histórico de contatos no CRM' },
  ],

  'meeting-scheduler': [
    { type: 'trigger', title: 'Pedido para marcar uma reunião com participantes' },
    { type: 'condition', title: 'Se faltar duração, pauta ou participantes, perguntar' },
    { type: 'tool', title: 'Consultar a disponibilidade de cada participante', toolId: 'calendar' },
    { type: 'memory', title: 'Consultar as preferências de horário já combinadas' },
    { type: 'step', title: 'Propor de duas a três opções, com o fuso de cada pessoa' },
    { type: 'approval', title: 'Esperar a confirmação antes de enviar o convite' },
    { type: 'output', title: 'Entregar o convite enviado e a resposta de cada participante' },
  ],
})
