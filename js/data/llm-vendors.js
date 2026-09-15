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
 * não reescrita. É uma escolha que custa alguma elegância, porque as sete não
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
 * Nada aqui é logotipo nem marca figurativa de terceiros: cada empresa aparece
 * pelo nome, em texto corrido. Ver LICENSES.md.
 *
 * MANUTENÇÃO: esta lista tem prazo de validade. Confira antes de apresentar e
 * atualize VENDORS_VERIFIED_ON junto. As fontes estão anotadas em cada empresa.
 *
 * Dado puro. A apresentação em ui/keynote-blocks.js decide como desenhar.
 */

/** Quando esta lista foi conferida pela última vez. Aparece no rodapé do bloco. */
export const VENDORS_VERIFIED_ON = '14 de setembro de 2026'

/**
 * @typedef {Object} VendorModel
 * @property {string} name
 * @property {string} use Para que serve, nas palavras da própria empresa.
 * @property {boolean} [pick] O mais indicado da prateleira. Exatamente um por
 *   empresa, o que um teste unitário verifica.
 */

/**
 * @typedef {Object} Vendor
 * @property {string} id
 * @property {string} name
 * @property {string} note Uma linha sobre a empresa, acima da lista.
 * @property {string} source De onde saíram as descrições dos modelos.
 * @property {ReadonlyArray<VendorModel>} models
 */

/** @type {ReadonlyArray<Vendor>} */
export const LLM_VENDORS = Object.freeze([
  {
    id: 'anthropic',
    name: 'Anthropic',
    note: 'A casa do Claude, e a referência deste estúdio nas nove etapas.',
    // As frases que o próprio Claude Code mostra no seletor do comando /model.
    source: 'Claude Code, comando /model',
    models: [
      {
        name: 'Claude Fable 5.1',
        use: 'O mais capaz, para as tarefas mais difíceis e mais longas.',
      },
      {
        name: 'Claude Opus 5',
        use: 'O melhor para o dia a dia e para tarefas complexas.',
        pick: true,
      },
      {
        name: 'Claude Sonnet 5',
        use: 'Eficiente em tarefas de rotina. Indicado para a maior parte do trabalho com código.',
      },
      {
        name: 'Claude Haiku 4.5',
        use: 'O mais rápido para respostas rápidas. Custa menos e é menos capaz que o Sonnet 4.6.',
      },
    ],
  },
  {
    id: 'openai',
    name: 'OpenAI',
    note: 'A casa do GPT, com a escada de capacidade mais explícita.',
    source: 'developers.openai.com, página de modelos',
    models: [
      {
        name: 'GPT-6 Astra',
        use: 'O mais capaz da casa, feito para o trabalho mais difícil de ponta a ponta.',
      },
      {
        name: 'GPT-5.6 Sol',
        use: 'O carro-chefe, para trabalho profissional complexo.',
        pick: true,
      },
      {
        name: 'GPT-5.6 Terra',
        use: 'O GPT-5.6 que equilibra inteligência e custo.',
      },
      {
        name: 'GPT-5.6 Luna',
        use: 'O GPT-5.6 otimizado para cargas sensíveis a custo.',
      },
    ],
  },
  {
    id: 'google',
    name: 'Google',
    note: 'Pro e Flash andam em versões separadas: número maior nem sempre ganha.',
    source: 'ai.google.dev, página de modelos da Gemini API',
    models: [
      {
        name: 'Gemini 3.1 Pro',
        use: 'Inteligência avançada, resolução de problemas complexos e forte capacidade agêntica e de código.',
      },
      {
        name: 'Gemini 3.8 Flash',
        use: 'Feito para engenharia de software de longo prazo, agentes autônomos e fluxos corporativos complexos.',
        pick: true,
      },
      {
        name: 'Gemini 3.5 Flash-Lite',
        use: 'O 3.5 mais rápido e de melhor custo, para execução em alto volume.',
      },
    ],
  },
  {
    id: 'meta',
    name: 'Meta',
    note: 'Peso aberto: dá para baixar o arquivo e rodar na sua máquina.',
    source: 'developer.meta.com, página do Llama 4',
    models: [
      {
        name: 'Llama 4 Maverick',
        use: 'Multimodal nativo líder do setor em imagem e texto, com respostas rápidas e de baixo custo.',
        pick: true,
      },
      {
        name: 'Llama 4 Scout',
        use: 'Multimodal nativo com contexto de 10M e eficiência de uma única GPU H100.',
      },
    ],
  },
  {
    id: 'xai',
    name: 'xAI',
    note: 'A casa do Grok, com foco declarado em código e agente longo.',
    source: 'docs.x.ai, notas de versão',
    models: [
      {
        name: 'Grok 4.6',
        use: 'O modelo de fronteira da casa para código, tarefas agênticas e trabalho de conhecimento.',
        pick: true,
      },
      {
        name: 'Grok 4.5',
        use: 'O modelo da casa para código, tarefas agênticas e trabalho de conhecimento.',
      },
    ],
  },
  {
    id: 'deepseek',
    name: 'DeepSeek',
    note: 'Peso aberto também, e a que puxou o preço da tabela para baixo.',
    source: 'api-docs.deepseek.com, anúncio do V4',
    models: [
      {
        name: 'DeepSeek V4 Pro',
        use: 'Desempenho que rivaliza com os melhores modelos fechados do mundo.',
        pick: true,
      },
      {
        // A tabela de preços serve este como "DeepSeek-V4.1-Flash"; a frase é a
        // do anúncio da família, que é onde a DeepSeek diz para que ele serve.
        name: 'DeepSeek V4.1 Flash',
        use: 'A escolha rápida, eficiente e econômica.',
      },
    ],
  },
  {
    id: 'mistral',
    name: 'Mistral',
    note: 'Francesa, e a que mais mistura modelo fechado com aberto.',
    source: 'docs.mistral.ai, visão geral dos modelos',
    models: [
      {
        name: 'Mistral Large 3',
        use: 'Multimodal de uso geral, de peso aberto e estado da arte.',
        pick: true,
      },
      {
        name: 'Mistral Medium 3.5',
        use: 'Multimodal de classe de fronteira, otimizado para agentes e código.',
      },
      {
        name: 'Mistral Small 4',
        use: 'Híbrido que une instrução, raciocínio e código num modelo só.',
      },
      {
        name: 'Ministral 3 8B',
        use: 'Potente e eficiente, com texto e visão de primeira linha.',
      },
    ],
  },
])
