// @ts-check
/**
 * A prateleira de cérebros.
 *
 * O slide do cérebro artificial diz que o LLM chega pronto e que você só escolhe
 * qual encaixar. Logo em seguida vem a pergunta óbvia, qual encaixar, e esta é a
 * lista que responde.
 *
 * Três decisões editoriais explicam o formato.
 *
 * A primeira é listar só a geração vigente. Uma lista completa, com tudo o que
 * cada empresa já lançou, envelhece mais rápido e ensina menos: quem está
 * começando não precisa saber que existiu um modelo aposentado, precisa saber
 * que existe uma escada de capacidade e preço e que dá para escolher o degrau.
 *
 * A segunda é que a descrição de cada modelo é a da própria empresa, traduzida e
 * não reescrita. É uma escolha que custa alguma elegância, porque as empresas não
 * descrevem os modelos delas no mesmo formato nem no mesmo tom, e a lista fica
 * visivelmente desparelha. Vale a pena assim mesmo: quem sair daqui e abrir a
 * documentação, ou rodar `/model` no Claude Code, vai encontrar exatamente estas
 * frases, e não uma paráfrase que soa parecida e diz outra coisa. Onde a empresa
 * não publica uma frase para um modelo, o modelo não entra na lista.
 *
 * A terceira é marcar exatamente um por empresa como o mais indicado. Uma lista
 * sem recomendação transfere a decisão de volta para quem veio justamente
 * perguntar, e o palpite de quem apresenta vale mais do que a indecisão. Essa
 * marca é a única coisa aqui que é opinião, e é de quem apresenta, não da
 * empresa.
 *
 * Os logotipos das empresas, usados só no seletor de modelo da criação, ficam em
 * data/vendor-logos.js, com a procedência anotada. `mark` e `color` são o selo
 * de reserva, para uma empresa que ainda não tenha logo ali. Ver LICENSES.md.
 *
 * MANUTENÇÃO: esta lista tem prazo de validade. Confira antes de apresentar e
 * atualize VENDORS_VERIFIED_ON junto. As fontes estão anotadas em cada empresa.
 *
 * Dado puro. A apresentação em ui/keynote-blocks.js decide como desenhar.
 */

/** Quando esta lista foi conferida pela última vez. Aparece no rodapé do bloco. */
export const VENDORS_VERIFIED_ON = '18 de novembro de 2026'

/**
 * @typedef {Object} VendorModel
 * @property {string} name
 * @property {string} use Para que serve, nas palavras da própria empresa.
 * @property {number} level Capacidade de 1 a 5, para a barrinha de nível do seletor
 *   de modelo. É uma régua só, entre todas as empresas, e é opinião de quem
 *   apresenta, como o `pick`: o topo de cada escada nem sempre está no mesmo
 *   degrau da escada vizinha.
 * @property {boolean} [pick] O mais indicado da prateleira. Exatamente um por
 *   empresa, o que um teste unitário verifica.
 */

/**
 * @typedef {Object} Vendor
 * @property {string} id
 * @property {string} name
 * @property {string} mark A inicial do selo da empresa no seletor de modelo.
 * @property {string} color A cor do selo.
 * @property {string} note Uma linha sobre a empresa, acima da lista.
 * @property {string} source De onde saíram as descrições dos modelos.
 * @property {ReadonlyArray<VendorModel>} models
 */

/** @type {ReadonlyArray<Vendor>} */
export const LLM_VENDORS = Object.freeze([
  {
    id: 'anthropic',
    name: 'Anthropic',
    mark: 'A',
    color: '#C15F3C',
    note: 'A casa do Claude, e a referência deste estúdio nas cinco missões.',
    // As frases que o próprio Claude Code mostra no seletor do comando /model.
    source: 'Claude Code, comando /model',
    models: [
      {
        name: 'Claude Fable 5.2',
        level: 5,
        use: 'Para os seus desafios mais difíceis.',
      },
      {
        name: 'Claude Opus 5.5',
        level: 5,
        use: 'Para trabalho complexo e tarefas do dia a dia.',
        pick: true,
      },
      {
        name: 'Claude Sonnet 5.5',
        level: 5,
        use: 'O mais eficiente para tarefas mais simples.',
      },
      {
        name: 'Claude Haiku 5.5',
        level: 3,
        use: 'O mais rápido para respostas rápidas.',
      },
      {
        name: 'Claude Fable 5.1',
        level: 5,
        use: 'O mais capaz, para as tarefas mais difíceis e mais longas.',
      },
      {
        name: 'Claude Opus 5',
        level: 4,
        use: 'O melhor para o dia a dia e para tarefas complexas.',
      },
      {
        name: 'Claude Sonnet 5',
        level: 3,
        use: 'Eficiente em tarefas de rotina. Indicado para a maior parte do trabalho com código.',
      },
      {
        name: 'Claude Haiku 4.5',
        level: 2,
        use: 'O mais rápido para respostas rápidas. Custa menos e é menos capaz que o Sonnet 4.6.',
      },
    ],
  },
  {
    id: 'openai',
    name: 'OpenAI',
    mark: 'O',
    color: '#10A37F',
    note: 'A casa do GPT, com a escada de capacidade mais explícita.',
    source: 'developers.openai.com, página de modelos',
    models: [
      {
        name: 'GPT-6.2 Astra',
        level: 5,
        use: 'O modelo mais capaz da casa, para os projetos mais difíceis, do início ao fim.',
      },
      {
        name: 'GPT-6.2 Sol',
        level: 5,
        use: 'O modelo padrão da casa para o trabalho do dia a dia, do código a agentes em escala.',
        pick: true,
      },
      {
        name: 'GPT-6.1 Terra',
        level: 5,
        use: 'Um modelo rápido e eficiente para raciocínio visual, uso preciso do computador e escrita clara e natural.',
      },
      {
        name: 'GPT-6 Luna',
        level: 3,
        use: 'O modelo mais eficiente da casa, para tarefas focadas e de alto volume.',
      },
      {
        name: 'GPT-6 Astra',
        level: 5,
        use: 'O mais capaz da casa, feito para o trabalho mais difícil de ponta a ponta.',
      },
      {
        name: 'GPT-5.6 Sol',
        level: 4,
        use: 'O carro-chefe, para trabalho profissional complexo.',
      },
      {
        name: 'GPT-5.6 Terra',
        level: 3,
        use: 'O GPT-5.6 que equilibra inteligência e custo.',
      },
      {
        name: 'GPT-5.6 Luna',
        level: 2,
        use: 'O GPT-5.6 otimizado para cargas sensíveis a custo.',
      },
    ],
  },
  {
    id: 'google',
    name: 'Google',
    mark: 'G',
    color: '#4285F4',
    note: 'Pro e Flash andam em versões separadas: número maior nem sempre ganha.',
    source: 'ai.google.dev, página de modelos da Gemini API',
    models: [
      {
        name: 'Gemini 4 Carbon',
        level: 5,
        use: 'O modelo de raciocínio mais forte da casa, para engenharia de software complexa e raciocínio científico.',
      },
      {
        name: 'Gemini 4 Neon',
        level: 5,
        use: 'Inteligência de fronteira com conclusão rápida de tarefas em engenharia de software complexa e ciência.',
      },
      {
        name: 'Gemini 4 Hydrogen',
        level: 5,
        use: 'Inteligência de ponta para todos, com rapidez e eficiência para código e fluxos agênticos do dia a dia.',
        pick: true,
      },
      {
        name: 'Gemini 3.1 Pro',
        level: 4,
        use: 'Inteligência avançada, resolução de problemas complexos e forte capacidade agêntica e de código.',
      },
      {
        name: 'Gemini 3.8 Flash',
        level: 3,
        use: 'Feito para engenharia de software de longo prazo, agentes autônomos e fluxos corporativos complexos.',
      },
      {
        name: 'Gemini 3.5 Flash-Lite',
        level: 2,
        use: 'O 3.5 mais rápido e de melhor custo, para execução em alto volume.',
      },
    ],
  },
  {
    id: 'meta',
    name: 'Meta',
    mark: 'Me',
    color: '#0866FF',
    note: 'A família Muse sai pela API da própria Meta; o Llama 4 segue aberto.',
    source: 'developer.meta.com, Model API e página do Llama 4',
    models: [
      {
        name: 'Muse Wonder',
        level: 4,
        use: 'O mais capaz da Meta, para engenharia de software complexa e trabalho de agente de longo horizonte.',
      },
      {
        name: 'Muse Spark 1.3',
        level: 3,
        use: 'O modelo da Meta para agentes e código em escala, como ciclos de ferramentas em várias etapas.',
        pick: true,
      },
      {
        name: 'Muse Ember',
        level: 3,
        use: 'Modelo de execução eficiente da família Muse, feito para trabalho repetitivo e em grande volume.',
      },
      {
        name: 'Llama 4 Maverick',
        level: 3,
        use: 'Multimodal nativo líder do setor em imagem e texto, com respostas rápidas e de baixo custo.',
      },
      {
        name: 'Llama 4 Scout',
        level: 2,
        use: 'Multimodal nativo com contexto de 10M e eficiência de uma única GPU H100.',
      },
    ],
  },
  {
    id: 'xai',
    name: 'xAI',
    mark: 'x',
    color: '#1B1B1F',
    note: 'A casa do Grok, com foco declarado em código e agente longo.',
    source: 'docs.x.ai, notas de versão',
    models: [
      {
        name: 'Grok 4.7',
        level: 4,
        use: 'O modelo mais capaz que a casa já construiu.',
        pick: true,
      },
      {
        name: 'Grok Build 0.1',
        level: 3,
        use: 'O modelo de código inteligente da casa, para software agêntico, engenharia e fluxos de trabalho.',
      },
      {
        name: 'Grok 4.6',
        level: 4,
        use: 'O modelo de fronteira da casa para código, tarefas agênticas e trabalho de conhecimento.',
      },
      {
        name: 'Grok 4.5',
        level: 3,
        use: 'O modelo da casa para código, tarefas agênticas e trabalho de conhecimento.',
      },
    ],
  },
  {
    id: 'deepseek',
    name: 'DeepSeek',
    mark: 'D',
    color: '#4D6BFE',
    note: 'Peso aberto também, e a que puxou o preço da tabela para baixo.',
    source: 'api-docs.deepseek.com, anúncio do V4',
    models: [
      {
        name: 'DeepSeek V4 Pro',
        level: 4,
        use: 'Desempenho que rivaliza com os melhores modelos fechados do mundo.',
        pick: true,
      },
      {
        name: 'DeepSeek V4.1 Flash',
        level: 3,
        use: 'A escolha rápida, eficiente e econômica.',
      },
    ],
  },
  {
    id: 'mistral',
    name: 'Mistral',
    mark: 'Mi',
    color: '#FA520F',
    note: 'Francesa, e a que mais mistura modelo fechado com aberto.',
    source: 'docs.mistral.ai, visão geral dos modelos',
    models: [
      {
        name: 'Mistral Large 4',
        level: 4,
        use: 'Multimodal de uso geral, de peso aberto e estado da arte, com arquitetura Mixture-of-Experts granular.',
        pick: true,
      },
      {
        name: 'Codestral',
        level: 2,
        use: 'Modelo de linguagem de ponta para completar código.',
      },
      {
        name: 'Mistral Large 3',
        level: 4,
        use: 'Multimodal de uso geral, de peso aberto e estado da arte.',
      },
      {
        name: 'Mistral Medium 3.5',
        level: 3,
        use: 'Multimodal de classe de fronteira, otimizado para agentes e código.',
      },
      {
        name: 'Mistral Small 4',
        level: 2,
        use: 'Híbrido que une instrução, raciocínio e código num modelo só.',
      },
      {
        name: 'Ministral 3 8B',
        level: 1,
        use: 'Potente e eficiente, com texto e visão de primeira linha.',
      },
    ],
  },  {
    id: 'alibaba',
    name: 'Alibaba',
    mark: 'Q',
    color: '#615CED',
    note: 'A casa do Qwen, com a escada Max, Plus e Flash e parte da família aberta.',
    source: 'alibabacloud.com, Model Studio, página de modelos',
    models: [
      {
        name: 'Qwen4-Max',
        level: 4,
        use: 'Carro-chefe multimodal do Qwen, para programação, front-end e tarefas complexas de agente.',
      },
      {
        name: 'Qwen3.7-Plus',
        level: 3,
        use: 'Equilíbrio entre desempenho, velocidade e custo.',
        pick: true,
      },
      {
        name: 'Qwen3.8-Flash',
        level: 2,
        use: 'Rápido e com bom custo-benefício.',
      },
      {
        name: 'Qwen3.8-Omni-Flash',
        level: 2,
        use: 'Para entender áudio e vídeo e analisar conteúdo, com entrada de texto, imagem, áudio e vídeo.',
      },
      {
        name: 'Qwen3.8-27B',
        level: 2,
        use: 'Modelo denso nativo de visão e linguagem, com ganhos em código e produtividade de escritório.',
      },
    ],
  },
  {
    id: 'moonshot',
    name: 'Moonshot AI',
    mark: 'K',
    color: '#16191E',
    note: 'Chinesa, a casa do Kimi, que costuma abrir os pesos dos seus modelos gigantes.',
    source: 'platform.kimi.ai, documentação de modelos',
    models: [
      {
        name: 'Kimi K3.1 Pro',
        level: 4,
        use: 'O carro-chefe do Kimi, feito para código de longo prazo e trabalho de conhecimento de ponta a ponta.',
        pick: true,
      },
      {
        name: 'Kimi K3.1 Pro Highspeed',
        level: 4,
        use: 'A variante rápida do Kimi K3.1 Pro: mesma inteligência, cerca de 2 a 3 vezes mais rápida.',
      },
    ],
  },
  {
    id: 'amazon',
    name: 'Amazon',
    mark: 'N',
    color: '#FF9900',
    note: 'A Nova fica dentro da AWS: o acesso é pelo Amazon Bedrock.',
    source: 'aws.amazon.com, anúncio do Nova 2 e página de modelos',
    models: [
      {
        name: 'Nova 2 Pro',
        level: 3,
        use: 'O mais inteligente da Amazon, para tarefas complexas e de várias etapas (em prévia).',
      },
      {
        name: 'Nova 2 Lite',
        level: 2,
        use: 'Raciocínio rápido e econômico para a maioria das tarefas do dia a dia.',
        pick: true,
      },
      {
        name: 'Nova Micro',
        level: 1,
        use: 'O modelo só de texto mais rápido da Amazon, de baixo custo, para resumo, tradução e classificação.',
      },
    ],
  },
  {
    id: 'cohere',
    name: 'Cohere',
    mark: 'Co',
    color: '#39594D',
    note: 'Canadense e voltada para empresas, com modelos para rodar em servidor próprio.',
    source: 'docs.cohere.com, visão geral dos modelos',
    models: [
      {
        name: 'Command A+',
        level: 3,
        use: 'Corporativo e aberto, para raciocínio complexo e tarefas de agente multimodais e multilíngues.',
        pick: true,
      },
      {
        name: 'Command A Reasoning',
        level: 3,
        use: 'O modelo de raciocínio da Cohere: pensa antes de responder, em tarefas de agente em 23 idiomas.',
      },
      {
        name: 'North Mini Code',
        level: 2,
        use: 'Modelo pequeno de código aberto para geração de código, fluxos agênticos e tarefas no terminal.',
      },
      {
        name: 'Command R7B',
        level: 1,
        use: 'Pequeno e rápido, excelente em RAG, uso de ferramentas, agentes e tarefas de raciocínio em várias etapas.',
      },
    ],
  },
  {
    id: 'zai',
    name: 'Z.ai',
    mark: 'Z',
    color: '#3859FF',
    note: 'Chinesa, a antiga Zhipu, com a família GLM voltada para código e agente.',
    source: 'docs.z.ai, guias e notas de versão',
    models: [
      {
        name: 'GLM-5.3',
        level: 4,
        use: 'O carro-chefe da Z.ai, com avanços em engenharia de software complexa e em capacidade de agente.',
        pick: true,
      },
      {
        name: 'GLM-5.3-Flash',
        level: 3,
        use: 'Inteligência de fronteira a um custo radicalmente menor.',
      },
      {
        name: 'GLM-5.3-FlashX-Legal',
        level: 3,
        use: 'Otimizado para o trabalho jurídico: compreensão de documentos, raciocínio jurídico e execução de tarefas.',
      },
      {
        name: 'GLM-5.3-FlashX',
        level: 3,
        use: 'Velocidade de inferência de 200 tokens/s, para respostas mais rápidas e uma experiência mais fluida.',
      },
    ],
  },
  {
    id: 'minimax',
    name: 'MiniMax',
    mark: 'Mm',
    color: '#E2167E',
    note: 'Chinesa, com modelos de peso aberto pensados para agente e código.',
    source: 'platform.minimax.io, notas de versão dos modelos',
    models: [
      {
        name: 'MiniMax M3.1 Flash',
        level: 3,
        use: 'Modelo de peso aberto ultraeficiente para o trabalho do dia a dia.',
        pick: true,
      },
      {
        name: 'MiniMax M3',
        level: 3,
        use: 'Raciocínio de agente, uso de ferramentas, código, entrada multimodal e contexto longo.',
      },
    ],
  },
  {
    id: 'nvidia',
    name: 'NVIDIA',
    mark: 'Nv',
    color: '#76B900',
    note: 'A gigante dos chips de IA também lança modelos abertos: a família Nemotron.',
    source: 'build.nvidia.com, cartões dos modelos',
    models: [
      {
        name: 'Nemotron 3.5 Super VL',
        level: 2,
        use: 'Modelo de raciocínio em acesso antecipado para agentes, código, uso de ferramentas e tarefas multimodais.',
        pick: true,
      },
      {
        name: 'Nemotron 3 Ultra',
        level: 2,
        use: 'MoE híbrido Mamba-Transformer aberto e eficiente, 1M de contexto, forte em raciocínio de agente e código.',
      },
      {
        name: 'Nemotron 3.5 Lightning',
        level: 2,
        use: 'O MoE 30B A3B mais rápido, com precisão de ponta por domínio em tarefas de agente especializadas.',
      },
    ],
  },
  {
    id: 'microsoft',
    name: 'Microsoft',
    mark: 'Ms',
    color: '#00A4EF',
    note: 'Os modelos MAI ficam no Azure: o acesso é pelo Microsoft Foundry.',
    source: 'ai.azure.com e learn.microsoft.com, cartões dos modelos',
    models: [
      {
        name: 'MAI-Thinking-1',
        level: 3,
        use: 'Modelo de raciocínio da Microsoft, de ponta e com a melhor relação preço-desempenho da sua categoria.',
        pick: true,
      },
      {
        name: 'MAI-Code-1.1-Flash',
        level: 2,
        use: 'Modelo de código que lê texto e imagem, feito para ajuda rápida e eficiente no dia a dia do programador.',
      },
    ],
  },
  {
    id: 'bytedance',
    name: 'ByteDance',
    mark: 'Bd',
    color: '#3C8CFF',
    note: 'Chinesa, dona do TikTok, com a família Seed que move o assistente Doubao.',
    source: 'byteplus.com, ModelArk, lista de modelos e blog',
    models: [
      {
        name: 'Dola Seed 2.1 Turbo',
        level: 3,
        use: 'Para cargas de agente de uso geral, com raciocínio profundo, compreensão multimodal e uso de ferramentas.',
        pick: true,
      },
      {
        name: 'Dola Seed 2.0 Pro',
        level: 3,
        use: 'Carro-chefe, para raciocínio multimodal avançado e agentes corporativos.',
      },
      {
        name: 'Dola Seed 2.0 Lite',
        level: 2,
        use: 'Equilibrado: bom desempenho multimodal a um custo menor.',
      },
      {
        name: 'Dola Seed 2.0 Mini',
        level: 2,
        use: 'Modelo leve: velocidade e preço acessível.',
      },
    ],
  },
  {
    id: 'tencent',
    name: 'Tencent',
    mark: 'T',
    color: '#0052D9',
    note: 'Chinesa, dona do WeChat, com a família Hy (antiga Hunyuan) e pesos abertos.',
    source: 'tencent.com, comunicados; intl.cloud.tencent.com, TokenHub',
    models: [
      {
        name: 'Hy4',
        level: 3,
        use: 'Otimizado para tarefas de alta complexidade, como lógica de negócio intrincada e gestão de estado.',
        pick: true,
      },
      {
        name: 'Hy4 Flash',
        level: 2,
        use: 'Para tarefas do dia a dia: pesquisa profunda, documentos, slides, front-end simples e uso do computador.',
      },
    ],
  },
  {
    id: 'baidu',
    name: 'Baidu',
    mark: 'B',
    color: '#2932E1',
    note: 'Chinesa, dona do maior buscador da China, com a família de modelos ERNIE.',
    source: 'ernie.baidu.com, notas de lançamento; Qianfan internacional',
    models: [
      {
        name: 'ERNIE 5.1',
        level: 3,
        use: 'Lidera vários rankings: um modelo que escreve melhor e entende melhor você.',
        pick: true,
      },
      {
        name: 'ERNIE 5.5 Flash Preview',
        level: 3,
        use: 'Forte em programação, modelagem 3D, trabalho de conhecimento e criação de conteúdo.',
      },
    ],
  },
  {
    id: 'ibm',
    name: 'IBM',
    mark: 'I',
    color: '#0F62FE',
    note: 'Modelos abertos Granite, pequenos e pensados para uso em empresas.',
    source: 'huggingface.co/ibm-granite e watsonx, cartões dos modelos',
    models: [
      {
        name: 'Granite 4.2 8B',
        level: 2,
        use: 'O modelo de raciocínio de porte médio da família Granite 4.2, forte em tarefas que exigem raciocínio.',
        pick: true,
      },
      {
        name: 'Granite 4.0 H Small',
        level: 1,
        use: 'Modelo de instruções de 32B parâmetros para contexto longo, ajustado sobre o Granite-4.0-H-Small-Base.',
      },
    ],
  },
  {
    id: 'stepfun',
    name: 'StepFun',
    mark: 'S',
    color: '#000000',
    note: 'Chinesa de Xangai, com a família Step, feita para agentes e raciocínio visual.',
    source: 'platform.stepfun.ai, visão geral dos modelos',
    models: [
      {
        name: 'Step 5 Preview',
        level: 3,
        use: 'Carro-chefe da StepFun para trabalho de agente.',
        pick: true,
      },
      {
        name: 'Step 3.7 Flash',
        level: 2,
        use: 'Modelo de raciocínio multimodal, que entende imagens e vídeos sem um modelo auxiliar de visão.',
      },
    ],
  },
  {
    id: 'liquid',
    name: 'Liquid AI',
    mark: 'L',
    color: '#7B3AED',
    note: 'Nascida no MIT, faz modelos pequenos e de peso aberto para rodar no aparelho.',
    source: 'docs.liquid.ai, página de modelos de texto',
    models: [
      {
        name: 'LFM2.5-24B-A2B',
        level: 2,
        use: 'O maior modelo da Liquid. De raciocínio, feito para agentes rápidos e privados rodando no aparelho.',
        pick: true,
      },
      {
        name: 'LFM3-1.7B',
        level: 2,
        use: 'Modelo de texto para agentes locais e aplicações especializadas, com chamada de ferramentas nativa.',
      },
    ],
  },
])

/** How many models of a company fit the keynote's shelf (css/keynote-blocks.css). */
export const SHELF_SIZE = 4

/**
 * The keynote's shelf and its production line: up to four models per company,
 * the current generation first (each company's list starts with it), and always
 * the recommended one. The builder's brain picker shows every model; a slide
 * has a height budget and a row more than it holds would scroll it.
 *
 * @param {ReadonlyArray<Vendor>} [vendors]
 * @returns {ReadonlyArray<Vendor>}
 */
export function keynoteShelf(vendors = LLM_VENDORS) {
  return vendors.map((vendor) => {
    const first = vendor.models.slice(0, SHELF_SIZE)
    const pick = vendor.models.find((model) => model.pick)
    const models = pick && !first.includes(pick) ? [...first.slice(0, SHELF_SIZE - 1), pick] : first
    return { ...vendor, models }
  })
}

/**
 * @param {string | undefined} id
 * @returns {Vendor | undefined}
 */
export function getVendor(id) {
  return LLM_VENDORS.find((vendor) => vendor.id === id)
}

/**
 * The model an agent runs on, as stored: a company from this shelf and one of
 * its models, by name. Anything else (an old file, a model that has since left
 * the shelf, a typo) reads as "not chosen yet" rather than as a broken agent.
 *
 * @param {unknown} value
 * @returns {import('../agent/types.js').AgentModel | null}
 */
export function coerceModel(value) {
  if (typeof value !== 'object' || value === null) return null
  const record = /** @type {Record<string, unknown>} */ (value)
  const vendor = getVendor(typeof record.vendor === 'string' ? record.vendor : undefined)
  if (!vendor) return null
  const model = vendor.models.find((candidate) => candidate.name === record.name)
  return model ? { vendor: vendor.id, name: model.name } : null
}

/**
 * "Claude Sonnet 5 (Anthropic)", for the summary and the documents.
 * @param {import('../agent/types.js').AgentModel | null | undefined} model
 * @returns {string}
 */
export function modelLabel(model) {
  const vendor = getVendor(model?.vendor)
  return model && vendor ? `${model.name} (${vendor.name})` : ''
}
