// @ts-check
/**
 * The "how it works" narrative.
 *
 * The Pinocchio story is the frame because every builder step has a natural
 * counterpart in it, and the concept that is hardest to explain plainly,
 * Guard Rails, has the strongest image in the whole tale: the nose that grows
 * when he lies. A limit you cannot hide is easier to feel than to define.
 *
 * The LLM slide comes second on purpose. The opening one ends by saying that
 * what the user builds here is not the model, which immediately raises the
 * question of what the model is; answering it before step 1 is what makes the
 * nine steps read as configuration rather than as magic.
 *
 * That slide leans on the log that speaks before it is carved, which is in the
 * original tale: it already talks with no face, no name and no shape, and nobody
 * taught it. "Pre-trained" is exactly that, and the image says it without the
 * word. The alternative, a head that already knew the words, put the language
 * inside the puppet, which is where the user's own configuration goes.
 *
 * The production line comes straight after it, and is the brain slide made
 * physical: a belt of one company's models, Anthropic first, and a click that
 * fits the chosen one into his open head. It shows, before any list, that a
 * model is a part you pick and can swap, and that the puppet stays the same.
 *
 * Then the head is opened and the word is spelled out: what LLM stands for, its
 * translation, and what it is in one sentence. The belt already answered which
 * one to fit; this answers what the thing is.
 *
 * The LLM slide follows for the same reason. The LLM slide
 * ends on "você escolhe qual encaixar", which is a promise the track owed an
 * answer to and never paid: it is the first question anyone asks out loud, and
 * leaving it for a search afterwards sends them to a vendor's marketing page
 * instead of to a comparison. It is also the one slide here that is a thing to
 * use rather than a thing to read.
 *
 * Pure data. The presentation in ui/keynote.js decides how to render it.
 */

import { keynoteShelf } from './llm-vendors.js'

/**
 * @typedef {Object} KeynoteSlide
 * @property {string} id
 * @property {import('../ui/puppet.js').PuppetStage} stage Which figure to draw.
 * @property {string} [eyebrow] Small label above the title.
 * @property {string} title
 * @property {string} story The analogy.
 * @property {string} lesson What it means for the user's agent.
 * @property {string} term The industry name for this slide's subject, shown as a
 *   tag in the corner of every slide. Required, not optional: the whole value of
 *   it is being there every time, so that someone who followed the story always
 *   leaves with the word they would have to search for. The copy stays in
 *   Portuguese and explains the thing; the tag is what it is called out there.
 * @property {import('../agent/types.js').TopicId} [topic] The part of an agent
 *   this explains. Its eyebrow names the mission that holds it (data/journey.js).
 * @property {string} [lessonLabel] The heading of the takeaway card, when the
 *   default ("O que isso significa para o seu agente") does not fit the slide.
 * @property {boolean} [quote] The lesson is a definition to quote, set as a pull
 *   quote rather than as an explanation.
 * @property {ReadonlyArray<{ iconName: import('../icons.js').IconName, text: string }>} [points]
 *   Two or three short facts to leave with, under the takeaway. Fragments, not
 *   sentences: they repeat the lesson in the size of a flash card.
 * @property {ReadonlyArray<import('../ui/keynote-blocks.js').KeynoteBlock>} [blocks]
 *   Structured content beside the lesson. Almost none here: this track narrates,
 *   and a table would interrupt it, where the agentic track argues and argues in
 *   tables. The one exception is the shelf of models, which is not an argument
 *   either. It is a list nobody can hold in their head, and the only slide in the
 *   track that answers a question instead of telling a story. The production
 *   line before it is the other: a belt to click, not a text to read.
 */

/** @type {ReadonlyArray<KeynoteSlide>} */
export const KEYNOTE = Object.freeze([
  {
    id: 'intro',
    points: [
      { iconName: 'bot', text: 'Capaz, mas sem direção' },
      { iconName: 'wrench', text: 'Você monta o entorno, não o modelo' },
    ],
    term: 'AI agent',
    stage: 'wood',
    eyebrow: 'Antes de começar',
    title: 'O que é um agente?',
    story:
      'Gepeto esculpiu um boneco de madeira. Ali, parado na bancada, ele não sabia o que fazer, nem o que não fazer.',
    lesson:
      'Um agente de IA começa igual: capaz, mas sem direção. O que você vai montar aqui não é o modelo. É tudo o que diz a ele quem ser.',
  },
  {
    id: 'brain',
    points: [
      { iconName: 'brain', text: 'O LLM chega pronto' },
      { iconName: 'circle-slash', text: 'Você não o treina' },
      { iconName: 'layers', text: 'O que é seu é tudo em volta' },
    ],
    term: 'LLM',
    stage: 'brain',
    eyebrow: 'A matéria-prima',
    title: 'O cérebro artificial',
    story:
      'Gepeto não ensinou o boneco a pensar. Ele abriu a cabeça de madeira e encaixou ali dentro um cérebro que já vinha pronto, sabendo falar de tudo e não sabendo nada sobre aquela oficina. O boneco continuou o mesmo pedaço de pau; o que mudou foi o que passou a morar dentro dele.',
    lesson:
      'Esse cérebro é o LLM, e a parte que mais surpreende quem começa é que ele não é seu. Você não o treina nem o ensina a escrever: ele chega pronto, com o que aprendeu de muito texto, e você escolhe qual encaixar. O que é seu é tudo em volta. O mesmo cérebro dentro de dois bonecos diferentes dá dois agentes diferentes, e a diferença não está no modelo, está no nome, no objetivo, nas regras e nas ferramentas que você vai definir nas cinco missões. É por isso que trocar de modelo raramente resolve um agente ruim.',
  },
  {
    id: 'assembly',
    term: 'Foundation model',
    stage: 'assembly',
    eyebrow: 'A matéria-prima',
    title: 'A linha de produção',
    story:
      'Na fábrica, os cérebros saem da esteira um atrás do outro, todos da mesma família e cada um de um tamanho: um enorme e caprichoso, um médio para o dia a dia, um pequeno e ligeiro. Gepeto escolhe um, encaixa na cabeça aberta do boneco e, se não servir, tira e põe outro.',
    lesson:
      'Cada empresa fabrica os seus modelos em linha: a mesma família em tamanhos diferentes, do mais capaz e caro ao mais rápido e barato. Escolher o cérebro do agente é escolher um ponto dessa linha, e trocar depois é só encaixar outro: o nome, o objetivo, as regras e as ferramentas continuam os mesmos.',
    blocks: [
      {
        type: 'assembly',
        caption: 'Clique num cérebro para encaixar no boneco.',
        vendors: keynoteShelf(),
        vendor: 'anthropic',
      },
    ],
  },
  {
    id: 'llm',
    term: 'Large Language Model',
    stage: 'neural',
    eyebrow: 'Ainda a matéria-prima',
    title: 'O que é um LLM?',
    lessonLabel: 'Em uma frase',
    story:
      'Gepeto abriu a cabeça do boneco para ver o que tinha lá dentro. Nenhuma engrenagem, nenhuma regra escrita: só uma rede imensa de fios ligando palavra a palavra, tecida de tudo o que já se escreveu.',
    lesson:
      'Um LLM é um programa treinado com uma quantidade enorme de texto para prever, uma palavra de cada vez, o que vem a seguir, e é desse truque, repetido bilhões de vezes, que saem as respostas, os resumos, as traduções e o código.',
    blocks: [
      {
        type: 'acronym',
        caption: 'A sigla',
        words: ['Large', 'Language', 'Model'],
        lang: 'en',
        translation: 'modelo grande de linguagem',
      },
    ],
  },
  {
    id: 'automation',
    term: 'Agent vs automation',
    stage: 'crossroads',
    eyebrow: 'A pergunta que vem antes',
    title: 'Agente ou automação?',
    story:
      'Um trilho leva o vagão ao destino sem errar uma vez sequer, desde que alguém tenha assentado cada dormente antes. A raposa enganou o Pinóquio uma vez; na segunda, ele já sabia desviar. O trilho nunca aprendeu curva nenhuma.',
    lesson:
      'Automação percorre o caminho que você desenhou antes. Agente recebe o destino e escolhe o caminho na hora. A diferença não é qual dos dois é mais moderno, é quem decide os passos, e a resposta certa quase sempre é a mais simples que resolve. Se você consegue listar os passos de antemão, automação faz melhor, mais barato e sem surpresa. O agente só se paga quando o caminho depende do que aparecer no meio.',
    blocks: [
      {
        type: 'tradeoff',
        caption: 'O mesmo pedido, dos dois jeitos',
        columns: [
          {
            title: 'Automação',
            iconName: 'list-ordered',
            example: '"Toda sexta às 9h, envie a planilha Vendas.xlsx para o meu chefe."',
            pros: [
              'Faz sempre igual, e dá para conferir antes de soltar',
              'Custo e tempo são os mesmos toda vez',
              'Quando quebra, quebra numa linha que dá para achar',
            ],
            cons: [
              'Se o arquivo mudar de nome, para de funcionar',
              'Não faz nada que não esteja escrito',
              'Cada exceção nova vira mais uma regra para manter',
            ],
          },
          {
            title: 'Agente',
            iconName: 'compass',
            example: '"Toda sexta, me conte como foram as vendas da semana."',
            pros: [
              'Se vira quando o caminho muda debaixo dele',
              'Entende o pedido, e não só o comando',
              'Uma instrução cobre casos que você não listou',
            ],
            cons: [
              'Duas execuções iguais podem não dar no mesmo',
              'Custo e tempo só se conhecem no fim',
              'Erra com confiança, e achar onde errou dá trabalho',
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'identity',
    points: [
      { iconName: 'user-round', text: 'Um nome vira alguém' },
      { iconName: 'smile', text: 'Personagem, não formulário' },
    ],
    term: 'Persona',
    topic: 'identity',
    stage: 'named',
    eyebrow: 'Missão 1 · Identidade',
    title: 'Nome',
    story: 'A primeira coisa que Gepeto fez foi dar um nome: Pinóquio.',
    lesson:
      'Um nome transforma "um boneco" em "alguém". Por isso a primeira missão não é técnica: é nela que ele ganha um nome, e é ela que faz você tratar o agente como um personagem, e não como um formulário.',
  },
  {
    id: 'objective',
    points: [
      { iconName: 'target', text: 'O porquê de ele existir' },
      { iconName: 'compass', text: 'Toda resposta aponta para lá' },
    ],
    term: 'Goal',
    topic: 'objective',
    stage: 'purpose',
    eyebrow: 'Missão 2 · Objetivo',
    title: 'Objetivo',
    story: 'Gepeto não queria um boneco. Ele pediu, olhando para uma estrela, um filho.',
    lesson:
      'O objetivo é o desejo que explica por que o agente existe. Sem ele, cada resposta é uma decisão solta. Com ele, todas apontam para o mesmo lugar.',
  },
  {
    id: 'soul',
    points: [
      { iconName: 'heart', text: 'Age por princípio' },
      { iconName: 'sparkles', text: 'Vai junto em toda conversa' },
    ],
    term: 'System prompt',
    topic: 'soul',
    stage: 'soul',
    eyebrow: 'Missão 2 · Objetivo',
    title: 'Soul',
    story:
      'A Fada Azul não deu instruções ao boneco. Deu vida, e com ela a capacidade de escolher.',
    lesson:
      'A Soul é a diferença entre um agente que segue ordens e um que age por princípio. É o que ele leva para toda conversa, mesmo quando ninguém disse o que fazer.',
  },
  {
    id: 'personality',
    points: [
      { iconName: 'messages-square', text: 'O tom e o formato' },
      { iconName: 'palette', text: 'Quanto ele arrisca' },
    ],
    term: 'Tone & style',
    topic: 'personality',
    stage: 'personality',
    eyebrow: 'Missão 5 · Comportamento',
    title: 'Personalidade',
    story:
      'Pinóquio era curioso, impulsivo e fácil de convencer. Não era um defeito da magia: era quem ele era.',
    lesson:
      'Personalidade é como o agente fala e decide: o tom, o formato das respostas, quanto ele arrisca. Dois agentes com o mesmo objetivo entregam coisas diferentes por causa disso.',
  },
  {
    id: 'guardrails',
    points: [
      { iconName: 'shield-check', text: 'Valem sempre' },
      { iconName: 'alert-triangle', text: 'Não se negociam na conversa' },
    ],
    term: 'Guardrails',
    topic: 'rules',
    stage: 'guardrails',
    eyebrow: 'Missão 5 · Comportamento',
    title: 'Guard Rails',
    story:
      'O Grilo Falante ia no ombro dele como consciência. E quando Pinóquio mentia, o nariz crescia na frente de todo mundo.',
    lesson:
      'Guard Rails são os limites que não dão para esconder nem negociar. Diferente de preferências, eles valem mesmo quando é inconveniente, e mesmo quando alguém pede o contrário.',
  },
  {
    id: 'tools',
    points: [
      { iconName: 'globe', text: 'Buscar na web' },
      { iconName: 'file-text', text: 'Ler arquivos' },
      { iconName: 'terminal', text: 'Rodar código' },
    ],
    term: 'Tool use',
    topic: 'tools',
    stage: 'tools',
    eyebrow: 'Missão 4 · Ferramentas',
    title: 'Ferramentas',
    story:
      'Ele não nasceu sabendo nadar nem carregando uma lanterna. Sem isso, a barriga da baleia era o fim da linha.',
    lesson:
      'Aqui você declara o que o agente espera ter à mão: buscar na web, ler arquivos, rodar código. Boa vontade não substitui ferramenta.',
  },
  {
    id: 'knowledge',
    points: [
      { iconName: 'file-text', text: 'Guias, políticas e boas práticas' },
      { iconName: 'search', text: 'Consultado antes de responder' },
    ],
    term: 'RAG',
    topic: 'knowledge',
    stage: 'knowledge',
    eyebrow: 'Missão 3 · Conhecimento',
    title: 'Conhecimento',
    story:
      'Gepeto vendeu o próprio casaco para comprar o livro escolar de Pinóquio. No caminho da escola, ele trocou o livro por um ingresso de circo.',
    lesson:
      'Conhecimento é o material que o agente deveria consultar antes de responder: boas práticas, guia de estilo, política interna. Sem ele, o agente responde com o que aprendeu em geral, não com o que vale aqui. Diferente da memória, isso não depende do que já foi conversado.',
  },
  {
    id: 'memory',
    points: [
      { iconName: 'brain', text: 'O que ele guarda' },
      { iconName: 'lock', text: 'O que ele nunca guarda' },
    ],
    term: 'Memory',
    topic: 'memory',
    stage: 'memory',
    eyebrow: 'Missão 3 · Conhecimento',
    title: 'Memória',
    story: 'Cada aventura ensinou algo a Pinóquio. A raposa só funcionou porque era a primeira vez.',
    lesson:
      'Memória é o que separa um agente que recomeça do zero de um que continua de onde parou. Você escolhe o que ele guarda e, principalmente, o que ele nunca guarda.',
  },
  {
    id: 'export',
    points: [
      { iconName: 'package', text: 'Documentação pronta' },
      { iconName: 'rocket', text: 'Vai para o Claude Code ou outra ferramenta' },
    ],
    term: 'Agent spec',
    topic: 'export',
    stage: 'export',
    eyebrow: 'Fim da jornada',
    title: 'Exportar',
    story:
      'No fim, ele virou um menino de verdade. Cortou os fios e saiu pelo mundo, sem precisar mais da bancada.',
    lesson:
      'Exportar é isso: seu agente sai daqui como documentação pronta e vai trabalhar no Claude Code ou em qualquer outra ferramenta. Ele deixa de depender deste estúdio.',
  },
  {
    id: 'close',
    points: [
      { iconName: 'clock', text: 'Fica salvo neste navegador' },
      { iconName: 'eye', text: 'A ficha muda a cada escolha' },
    ],
    lessonLabel: 'Enquanto você monta',
    term: 'Agent design',
    stage: 'boy',
    eyebrow: 'É a sua vez',
    title: 'Agora esculpe o seu',
    story:
      'Cinco missões, na ordem que você quiser. Nada é obrigatório além de um nome e um objetivo.',
    lesson:
      'Tudo fica salvo neste navegador enquanto você monta, e a ficha do personagem se atualiza a cada escolha: ele sobe de nível, ganha atributos e o Markdown do AGENT.md vai se escrevendo enquanto você decide.',
  },
  {
    id: 'definition',
    points: [
      { iconName: 'eye', text: 'Percebe o ambiente' },
      { iconName: 'brain', text: 'Raciocina' },
      { iconName: 'zap', text: 'Age sozinho, rumo a um objetivo' },
    ],
    lessonLabel: 'Em uma frase',
    quote: true,
    term: 'AI agent',
    stage: 'busy',
    eyebrow: 'Para levar',
    title: 'Então, o que é um agente?',
    story:
      'Ninguém mais puxa os fios. Com quatro braços, o boneco olha pela lupa, tem uma ideia, martela e aperta o parafuso, tudo ao mesmo tempo, até terminar o que se propôs a fazer.',
    lesson:
      'Um agente de IA é um sistema de software inteligente capaz de perceber seu ambiente, raciocinar e agir de forma autônoma para alcançar um objetivo específico, exigindo pouca ou nenhuma intervenção humana direta durante a execução.',
  },
])
