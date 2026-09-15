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
 * The shelf slide comes straight after it for the same reason. The LLM slide
 * ends on "você escolhe qual encaixar", which is a promise the track owed an
 * answer to and never paid: it is the first question anyone asks out loud, and
 * leaving it for a search afterwards sends them to a vendor's marketing page
 * instead of to a comparison. It is also the one slide here that is a thing to
 * use rather than a thing to read.
 *
 * Pure data. The presentation in ui/keynote.js decides how to render it.
 */

import { LLM_VENDORS, VENDORS_VERIFIED_ON } from './llm-vendors.js'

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
 * @property {import('../agent/types.js').StepId} [step] The step this explains.
 * @property {ReadonlyArray<import('../ui/keynote-blocks.js').KeynoteBlock>} [blocks]
 *   Structured content beside the lesson. Almost none here: this track narrates,
 *   and a table would interrupt it, where the agentic track argues and argues in
 *   tables. The one exception is the shelf of models, which is not an argument
 *   either. It is a list nobody can hold in their head, and the only slide in the
 *   track that answers a question instead of telling a story.
 */

/** @type {ReadonlyArray<KeynoteSlide>} */
export const KEYNOTE = Object.freeze([
  {
    id: 'intro',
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
    term: 'LLM',
    stage: 'brain',
    eyebrow: 'A matéria-prima',
    title: 'O cérebro artificial',
    story:
      'Gepeto não ensinou o boneco a pensar. Ele abriu a cabeça de madeira e encaixou ali dentro um cérebro que já vinha pronto, sabendo falar de tudo e não sabendo nada sobre aquela oficina. O boneco continuou o mesmo pedaço de pau; o que mudou foi o que passou a morar dentro dele.',
    lesson:
      'Esse cérebro é o LLM, e a parte que mais surpreende quem começa é que ele não é seu. Você não o treina nem o ensina a escrever: ele chega pronto, com o que aprendeu de muito texto, e você escolhe qual encaixar. O que é seu é tudo em volta. O mesmo cérebro dentro de dois bonecos diferentes dá dois agentes diferentes, e a diferença não está no modelo, está no nome, no objetivo, nas regras e nas ferramentas que você vai definir nas nove etapas. É por isso que trocar de modelo raramente resolve um agente ruim.',
  },
  {
    id: 'models',
    term: 'Model selection',
    stage: 'neural',
    eyebrow: 'Ainda a matéria-prima',
    title: 'Qual cérebro encaixar?',
    story:
      'Se Gepeto tivesse ido à loja comprar o cérebro, teria encontrado uma prateleira inteira. Cérebros de fabricantes diferentes, uns caros e demorados para pensar, outros baratos e rápidos no gatilho, e nenhum deles feito para aquela oficina.',
    lesson:
      'LLM é a sigla de Large Language Model, modelo grande de linguagem. Grande pelo tanto de texto que leu, de linguagem porque a única coisa que ele faz é calcular qual pedaço de texto vem depois, e modelo porque é um arquivo de números treinado uma vez e congelado. A escolha entre eles é de custo e de dificuldade da tarefa: o mais caro não conserta um agente mal definido, e o mais barato dá conta da maior parte do que você vai pedir.',
    blocks: [
      {
        type: 'picker',
        caption: 'Escolha a empresa e veja a prateleira dela.',
        vendors: LLM_VENDORS,
        footnote: `Prateleira conferida em ${VENDORS_VERIFIED_ON}. Muda rápido.`,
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
    term: 'Persona',
    step: 'identity',
    stage: 'named',
    eyebrow: 'Etapa 1',
    title: 'Nome',
    story: 'A primeira coisa que Gepeto fez foi dar um nome: Pinóquio.',
    lesson:
      'Um nome transforma "um boneco" em "alguém". Por isso a primeira etapa não é técnica. Ela é o que faz você tratar o agente como um personagem, e não como um formulário.',
  },
  {
    id: 'objective',
    term: 'Goal',
    step: 'objective',
    stage: 'purpose',
    eyebrow: 'Etapa 2',
    title: 'Objetivo',
    story: 'Gepeto não queria um boneco. Ele pediu, olhando para uma estrela, um filho.',
    lesson:
      'O objetivo é o desejo que explica por que o agente existe. Sem ele, cada resposta é uma decisão solta. Com ele, todas apontam para o mesmo lugar.',
  },
  {
    id: 'soul',
    term: 'System prompt',
    step: 'soul',
    stage: 'soul',
    eyebrow: 'Etapa 3',
    title: 'Soul',
    story:
      'A Fada Azul não deu instruções ao boneco. Deu vida, e com ela a capacidade de escolher.',
    lesson:
      'A Soul é a diferença entre um agente que segue ordens e um que age por princípio. É o que ele leva para toda conversa, mesmo quando ninguém disse o que fazer.',
  },
  {
    id: 'personality',
    term: 'Tone & style',
    step: 'personality',
    stage: 'personality',
    eyebrow: 'Etapa 4',
    title: 'Personalidade',
    story:
      'Pinóquio era curioso, impulsivo e fácil de convencer. Não era um defeito da magia: era quem ele era.',
    lesson:
      'Personalidade é como o agente fala e decide: o tom, o formato das respostas, quanto ele arrisca. Dois agentes com o mesmo objetivo entregam coisas diferentes por causa disso.',
  },
  {
    id: 'guardrails',
    term: 'Guardrails',
    step: 'rules',
    stage: 'guardrails',
    eyebrow: 'Etapa 5',
    title: 'Guard Rails',
    story:
      'O Grilo Falante ia no ombro dele como consciência. E quando Pinóquio mentia, o nariz crescia na frente de todo mundo.',
    lesson:
      'Guard Rails são os limites que não dão para esconder nem negociar. Diferente de preferências, eles valem mesmo quando é inconveniente, e mesmo quando alguém pede o contrário.',
  },
  {
    id: 'tools',
    term: 'Tool use',
    step: 'tools',
    stage: 'tools',
    eyebrow: 'Etapa 6',
    title: 'Ferramentas',
    story:
      'Ele não nasceu sabendo nadar nem carregando uma lanterna. Sem isso, a barriga da baleia era o fim da linha.',
    lesson:
      'Aqui você declara o que o agente espera ter à mão: buscar na web, ler arquivos, rodar código. Boa vontade não substitui ferramenta.',
  },
  {
    id: 'knowledge',
    term: 'RAG',
    step: 'knowledge',
    stage: 'knowledge',
    eyebrow: 'Etapa 7',
    title: 'Conhecimento',
    story:
      'Gepeto vendeu o próprio casaco para comprar o livro escolar de Pinóquio. No caminho da escola, ele trocou o livro por um ingresso de circo.',
    lesson:
      'Conhecimento é o material que o agente deveria consultar antes de responder: boas práticas, guia de estilo, política interna. Sem ele, o agente responde com o que aprendeu em geral, não com o que vale aqui. Diferente da memória, isso não depende do que já foi conversado.',
  },
  {
    id: 'memory',
    term: 'Memory',
    step: 'memory',
    stage: 'memory',
    eyebrow: 'Etapa 8',
    title: 'Memória',
    story: 'Cada aventura ensinou algo a Pinóquio. A raposa só funcionou porque era a primeira vez.',
    lesson:
      'Memória é o que separa um agente que recomeça do zero de um que continua de onde parou. Você escolhe o que ele guarda e, principalmente, o que ele nunca guarda.',
  },
  {
    id: 'export',
    term: 'Agent spec',
    step: 'export',
    stage: 'export',
    eyebrow: 'Etapa 9',
    title: 'Exportar',
    story:
      'No fim, ele virou um menino de verdade. Cortou os fios e saiu pelo mundo, sem precisar mais da bancada.',
    lesson:
      'Exportar é isso: seu agente sai daqui como documentação pronta e vai trabalhar no Claude Code ou em qualquer outra ferramenta. Ele deixa de depender deste estúdio.',
  },
  {
    id: 'close',
    term: 'Agent design',
    stage: 'boy',
    eyebrow: 'É a sua vez',
    title: 'Agora esculpe o seu',
    story:
      'Nove etapas, na ordem que você quiser. Nada é obrigatório além de um nome e um objetivo.',
    lesson:
      'Tudo fica salvo neste navegador enquanto você monta, e o Markdown do painel lateral se atualiza a cada escolha, então você vê o agente nascendo enquanto decide.',
  },
])
