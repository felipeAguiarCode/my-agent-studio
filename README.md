# My Agent Studio

Crie agentes de IA como você cria personagens.

Configure identidade, propósito, personalidade, regras, ferramentas e memória por
uma interface visual — e leve o resultado como Markdown pronto para usar no
Claude Code ou em qualquer outra ferramenta de agentes.

## O que é

Um aplicativo **100% estático**: HTML, CSS e JavaScript servidos como estão.

- **Sem build.** Os arquivos do repositório são exatamente os arquivos publicados.
- **Sem backend.** Nada é enviado para servidor nenhum.
- **Sem dependências de runtime.** Nem framework, nem biblioteca de ícones, nem
  gerador de ZIP — tudo é implementado sobre APIs nativas do navegador.

Seus agentes ficam no `localStorage` do seu navegador.

## Rodando localmente

O app usa ES modules nativos, que o navegador **não carrega via `file://`**
(bloqueio de CORS). É preciso servir por HTTP — qualquer servidor estático serve:

```bash
npx serve .          # http://localhost:3000
# ou
python -m http.server 8000
```

Não é necessário `npm install` para usar o aplicativo. As dependências de
desenvolvimento existem apenas para os testes e o type-check.

## Publicando no GitHub Pages

Como não há build, a publicação é direta:

```bash
git add .
git commit -m "..."
git push
```

O site está publicado em
**https://felipeaguiarcode.github.io/my-agent-studio/**, servido diretamente da
branch `main` (*Settings → Pages → Deploy from a branch* → `main` → `/ (root)`).

O arquivo `.nojekyll` já está no repositório. O roteamento usa hash
(`#/studio/new`), então links profundos funcionam sem nenhuma regra de rewrite
no servidor.

## Desenvolvimento

```bash
npm install          # apenas ferramentas de desenvolvimento
npm run dev          # servidor estático em http://localhost:4173
npm run typecheck    # TypeScript em modo strict sobre o JS anotado com JSDoc
npm run lint         # ESLint
npm test             # Vitest (unitários + componentes)
npm run test:e2e     # Playwright (requer: npx playwright install chromium)
npm run check        # typecheck + lint + testes
```

### Type-check sem TypeScript

O código é JavaScript puro, mas totalmente tipado por JSDoc. O `jsconfig.json`
liga `checkJs` com `strict`, então `npm run typecheck` faz a verificação
completa **sem emitir nada** — mantendo o rigor de tipos sem introduzir um passo
de build.

## Estrutura

```
index.html            Único HTML; todas as rotas vivem atrás do hash
css/                  tokens · base · layout · components · builder · journey · preview
js/
  main.js             Bootstrap: shell, rotas, autosave
  router.js           #/  #/studio  #/studio/new  #/studio/:id
  agent/              Modelo, defaults, validação, Markdown, arquivos, exportação
  data/               Catálogos: jornada, tons, traços, ferramentas, emojis...
  lib/                dom · store · storage · zip · debounce · uuid · logger
  stores/             Estado do builder, biblioteca de agentes, autosave
  ui/                 Primitivas: cards, chips, slider, toast, dialog, paleta
  components/         Header, trilho de missões, banner, ficha, regras, cards
  steps/              Os nove tópicos e a moldura das missões
  team/               Modelo do time, defaults, Markdown, exportação
  views/              Home, biblioteca, builder, times, escritório
tests/                unit · component · e2e
```

### Princípio central

O objeto `Agent` é a **única fonte de verdade**. Markdown, `config.json` e a
árvore de arquivos exportada são sempre derivados dele, nunca armazenados. É por
isso que o Markdown da ficha pode ser regenerado a cada tecla digitada sem
risco de divergir do que será exportado. O mesmo vale para a camada de jogo: XP,
nível, missões cumpridas e atributos são lidos do agente toda vez
(`js/agent/journey.js`) e nunca gravados.

## A jornada de criação

Criar um agente é criar um personagem de jogo. A tela tem três colunas:

- **Trilho de missões**, à esquerda: um ícone por missão, com a barra do quanto
  dela já foi feito e um selo quando está concluída, e o foguete do final.
- **A missão**, no centro: o robô guia num banner de paisagem pixel diz do que
  ela trata, e embaixo vêm as seções de sempre.
- **A ficha do personagem**, à direita: o emoji do agente flutuando num palco,
  com um dado que sorteia outro; ao lado, três ações rápidas em ícones (abrir o
  `AGENT.md`, ao vivo, num diálogo com copiar e baixar; salvar o arquivo do
  agente; e importar um); a fala do agente, montada com o nome, o objetivo e o
  tom; e o **Sumário**, uma linha por parte do agente, cada uma com o seu ícone e um lápis
  que leva à missão dela. Na linha de ferramentas, passar o mouse lista cada uma
  com ícone e permissão. O ponto no botão de salvar mostra o estado do autosave.

As nove partes de um agente continuam as mesmas, agrupadas em cinco missões
(`js/data/journey.js`):

| Missão | O que tem dentro |
| --- | --- |
| 1. Identidade | Nome, descrição curta, o **cérebro** (empresa e modelo) e a dica **Precisa de um ponto de partida?** |
| 2. Objetivo | Objetivo, o **Workflow Process** em blocos, entregáveis, métricas de sucesso e Soul |
| 3. Conhecimento | Base de conhecimento e Memória |
| 4. Ferramentas | Catálogo com os produtos de mercado de cada ferramenta, abrindo nas **Principais**, e a configuração das equipadas |
| 5. Comportamento | Tom, estilo de resposta, traços, sliders, exemplos de fala e Guard Rails |
| Final | Exportar: um arquivo Markdown, ajustado para a ferramenta escolhida |

Cada missão vale 100 XP, divididos entre objetivos que só contam com uma escolha
de verdade: um agente novo começa em 0 XP, mesmo nascendo com as quatro regras
padrão. Concluir uma missão dá um toast, confete e o robô comemorando, e o
trilho marca a missão como concluída; com "reduzir movimento" ligado, só o toast
e a marca.
Nada disso trava nada: a ordem é livre e só nome e objetivo bloqueiam a
exportação.

A dica **Precisa de um ponto de partida?**, na primeira tela, abre uma janela com
os perfis de agente (ensinar, pesquisar, automatizar, variáveis…, de
`js/data/objective-suggestions.js`); escolher um preenche o objetivo com um
exemplo para editar na missão Objetivo.

O **Workflow Process** é um editor de nós minimalista, no espírito do n8n: blocos
empilhados num canvas pontilhado, ligados por uma linha, com um **+** em cada
junção que abre o seletor de blocos — gatilho, etapa, ferramenta, condição,
aprovação, memória e entrega (`js/data/flow-blocks.js`). Cada bloco se edita no
lugar, sobe, desce e sai; o gatilho oferece os jeitos de começar (mensagem,
agenda, webhook, evento, manual) e o bloco de ferramenta escolhe entre as
equipadas. É uma coluna de propósito: completa no teclado e lida de cima para
baixo no `AGENT.md` exatamente como aparece na tela. Os 66 modelos já chegam
com o seu fluxo, escrito para o trabalho de cada um, do gatilho à entrega
(`js/data/template-workflows.js`).

Na missão **Ferramentas**, escolher e configurar ficam separados. O catálogo é
uma grade de cartões, cada um com os produtos que a ferramenta cobre (GitHub e
GitLab, Slack e Teams, Gmail e Outlook…), e a busca encontra pelo nome do
produto. Acima dele, as equipadas em chips; abaixo, a seção **Configuração** só
com as equipadas: para que serve, a liberdade num seletor de três opções e os
cuidados.

O cérebro é escolhido em dois passos: a empresa (21 delas: Anthropic, OpenAI,
Google, Meta, xAI, DeepSeek, Mistral, Alibaba, Moonshot AI, Amazon, Cohere,
Z.ai, MiniMax, NVIDIA, Microsoft, ByteDance, Tencent, Baidu, IBM, StepFun e
Liquid AI, com "Sem modelo definido" como último cartão) e depois um dos
modelos dela, 78 ao todo: a geração atual primeiro, a anterior depois, o mais
indicado marcado e uma barrinha de nível de 1 a 5 em cada modelo. A prateleira
é a mesma do keynote (`js/data/llm-vendors.js`), que mostra só os quatro
primeiros de cada empresa e o mais indicado (`keynoteShelf`). Os modelos dos
templates são da geração atual de cada empresa. Passar o
mouse num modelo abre, acima do mouse, uma janela com os números dele
(`js/data/model-stats.js`): o custo médio por milhão de tokens (3 de entrada
para 1 de saída), entrada, saída e cache, quanto custa uma tarefa típica, o
contexto, a saída máxima e a velocidade, com a fonte e a data da conferência.
O que a empresa não publica aparece como "não publicado". Os mesmos números são
a descrição acessível de cada cartão, e o teclado abre a janela no cartão
focado. Cada empresa aparece com o seu logotipo oficial
(`js/data/vendor-logos.js`, do LobeHub Icons), a única exceção do app à regra
de não distribuir marcas de terceiros; ver `LICENSES.md`. O modelo escolhido
aparece no Sumário com o logo da empresa, e entra no `AGENT.md` (**Model**) e
no `config.json`.

O emoji vai para o frontmatter do `AGENT.md`, e é o rosto do
agente na biblioteca, na bancada e no escritório do time. A home mostra a marca do
estúdio: o robô branco num disco em degradê roxo e rosa, dentro do anel animado
(`js/ui/studio-mark.js`). Agentes de
antes do emoji ganham 🤖. Os robôs pixel (`assets/characters`) são arte do
próprio projeto, gerada por `tools/sprites/generate_assets.py`.

## Começando um agente

**Criar novo agente** pergunta por onde começar:

- **Do zero**, com as cinco missões em branco.
- **A partir de um modelo**: são 66 agentes completos, do revisor de código ao
  roteirista de stories, passando por atividades de desenvolvimento (testes,
  refatoração, depuração, pull requests, dependências, migrações de banco),
  deploy (release, deploy gradual, CI/CD, Kubernetes), configuração (ambiente,
  infra como código, segredos, observabilidade, lint e formatação) e automações
  (relatório semanal, leads, planilhas, notas fiscais, onboarding, agenda).
  Completos quer dizer 500 XP de saída: objetivo, Soul, personalidade, Guard
  Rails, pelo menos três ferramentas, conhecimento e memória, o cérebro
  escolhido para o trabalho e o custo dele, entregáveis, métricas de sucesso,
  exemplos de fala e o workflow, o que `tests/unit/template-completeness.test.js`
  confere em cada um. A home mostra seis; **Ver todos os modelos** abre a
  galeria, paginada de seis em seis, com setas, teclado, arrastar e os
  pontinhos de sempre.
- **Importando um JSON** exportado daqui, de outro navegador ou de outra pessoa.

## Ferramentas e comportamento

A missão **Ferramentas** declara 26 ferramentas em seis categorias, com busca,
filtro por categoria e um alternador de "só as ativas". Cada uma que você liga
pergunta três coisas, nesta ordem: para que serve, **quanta liberdade tem**
(`Pergunta antes` · `Usa sozinho` · `Só leitura`) e o que evitar. A permissão é a
linha que um harness realmente obedece, então ela entra no documento exportado
antes dos cuidados de uso.

O que não está no catálogo você declara: **Adicionar ferramenta** cria uma
ferramenta sua, para um servidor MCP ou uma integração interna. Ela viaja no JSON
do agente como qualquer outra.

Um agente salvo antes de o catálogo crescer ganha as ferramentas novas
automaticamente, sem perder nada do que já estava configurado. Isso vive em um só
lugar, `js/agent/tool-catalogue.js`, usado tanto pela biblioteca quanto pela
importação.

A **Memória** (missão Conhecimento) separa dois eixos que costumam ser confundidos. *Quanto ele
deve lembrar* é a retenção: sem memória, de sessão, persistente ou seletiva.
*Tipos de memória* é a forma: **janela de contexto**, **episódica**, **semântica**,
**procedimental** e **busca em base**. A janela vem marcada e não sai, porque não é
uma escolha: é o único lugar em que o modelo lê, e as outras quatro são maneiras
de trazer a coisa certa de volta para dentro dela na hora certa.

Em **Comportamento** (missão de mesmo nome) são nove sliders, cinco perfis prontos
(Equilibrado, Criativo, Rigoroso, Executivo, Didático), um botão para voltar ao
padrão e uma frase que lê os nove de volta em português. Adicionar um slider é uma
entrada em `js/data/behavior-sliders.js`: defaults, validação, `config.json` e
importação leem todos de lá.

## Soul e conhecimento

A **Soul** (missão Objetivo) abre com sete **souls base** — Suporte Empático, Analista
Técnico, Tutor Socrático, Parceiro Criativo, Guardião Cauteloso, Consultor
Executivo, Construtor Pragmático. Um clique preenche missão, essência, filosofia e
valores, e tudo continua editável. É o mesmo gesto dos perfis de comportamento,
noutra missão, e vive em `js/data/soul-presets.js`. Um preset escreve só a Soul:
tom, traços e sliders continuam sendo escolha da missão Comportamento.

O **Conhecimento** é o material de consulta que viaja com o agente — vale
para toda conversa e, diferente da memória, não depende do que já foi dito. São
até 12 documentos em Markdown, escritos no editor com prévia ao lado, ou vindos do
catálogo de **12 boas práticas prontas** em quatro categorias
(`js/data/knowledge-library.js`): de "anatomia de um bom pedido" e "citar fonte e
datar" a "segredos e instruções embutidas" e "quando chamar uma pessoa".

Adicionar do catálogo faz uma **cópia editável**, não uma assinatura: o documento
passa a ser seu e a origem fica registrada apenas como procedência. Os documentos
entram no arquivo exportado numa seção `## 📚 Your Knowledge`, com os níveis de
título reajustados para aninhar corretamente.

## Exportar

A jornada termina num **arquivo Markdown só**, para levar para a IA. O final
pergunta para qual ferramenta ele vai e faz os ajustes leves que ela pede
(`js/agent/targets.js`); o corpo do documento é o mesmo em todas:

| Ferramenta | Onde salvar | O que muda |
| --- | --- | --- |
| **Qualquer IA** | `<nome>.md` | Nada: o formato agency-agents completo. |
| **Claude Code** | `.claude/agents/<nome>.md` | Subagente: `name` em minúsculas com hífen, `description` que diz quando usar, `model` pelo apelido (`opus`, `sonnet`…) se o cérebro for da Anthropic. |
| **Codex** | `AGENTS.md` | Sem frontmatter: o Codex lê Markdown puro. Avisa acima de 32 KiB. |
| **Antigravity** | `.agents/agents/<nome>.md` | Só `name`, `description` e `model` como `pro` ou `flash` para um Gemini. |
| **Cursor** | `.cursor/agents/<nome>.md` | `name` e `description`. |
| **GitHub Copilot** | `.github/agents/<nome>.agent.md` | `name` e `description`. Avisa acima de 30.000 caracteres. |
| **Gemini CLI** | `.gemini/agents/<nome>.md` | Só `name` e `description`: o esquema dele recusa qualquer campo a mais. |
| **Windsurf (Devin Desktop)** | `.devin/rules/<nome>.md` | Regra com `trigger: model_decision`. Avisa acima de 12.000 caracteres. |
| **OpenCode** | `.opencode/agents/<nome>.md` | `description`, `mode: subagent` e a cor em hex; o nome vem do arquivo. |

As convenções vêm da documentação de cada ferramenta, conferida em 18 de
novembro de 2026. A tela mostra o caminho, o que muda, como chamar o agente e o
arquivo exatamente como vai ser salvo, com **Baixar arquivo** e **Copiar
Markdown**.

O `AGENT.md` segue o formato de coleções abertas de agentes como a agency-agents
(o *api-platform-engineer* é o modelo): um frontmatter com `name`,
`description`, `color`, `emoji` e `vibe`; o nome do agente como único H1; um
parágrafo que fala com o agente ("Você é **Nome**: … Existe para…"); e as
seções, cada título com o seu emoji:

- *Your Identity & Memory*: Role, Personality, Memory, Experience e Model.
- *Your Core Mission*: tópicos, terminando no **Default requirement** (as
  Critical Rules valem acima de qualquer pedido).
- *Critical Rules You Must Follow*: uma lista numerada só, cada item abrindo
  em negrito, com as Guard Rails, os cuidados de cada ferramenta e o que a
  memória nunca guarda.
- *Your Technical Deliverables*: as entregas e a tabela de ferramentas
  (ferramenta, para quê, permissão).
- *Your Knowledge*.
- *Your Workflow Process*: uma lista numerada com o gatilho, cada bloco e a
  entrega.
- *Your Communication Style*: os exemplos de fala, e os sliders numa tabela.
- *Learning & Memory* e *Your Success Metrics*, em tópicos simples.

Seções sem conteúdo ficam de fora; os campos que as preenchem (entregáveis,
workflow, frases, métricas) são todos opcionais. A cor sai do emoji, entre as
cores de subagente do Claude Code, então sortear outro rosto pode mudar a cor e
nada mais muda.

### JSON do agente ≠ `config.json`

O final da jornada oferece o JSON do agente ao lado do Markdown; o `config.json`
continua saindo dos kits de time. Eles não são a mesma coisa:

| Arquivo | Para quê |
| --- | --- |
| `config.json` | Leitura por máquina: só as ferramentas ativas, regras como texto puro. |
| `<nome>.agent.json` | O estado editável inteiro, para reabrir no builder depois. |

Só o segundo volta sem perdas, e é ele que a importação aceita — além de tolerar
um `config.json` ou um agente cru, coagindo cada campo contra os catálogos do
app (`js/agent/transfer.js`). O botão fica disponível mesmo com o export ainda
bloqueado: um agente pela metade também merece backup.

## Times de agentes

Depois do segundo agente vem sempre a mesma pergunta: quem faz o quê, e quem
coordena. **Times de agentes** (`#/times`) é a tela onde ela é respondida. Um
time tem nome, objetivo e um escritório: os agentes que você já criou sentam em
mesas, cada um com o seu boneco pulando no próprio compasso sobre o piso
quadriculado. Os agentes entram pelo banco de **Agentes recentes**, logo abaixo
da sala, a um clique.

São **quatro formas de trabalhar**, e são as quatro que a trilha *Sistemas
agênticos* ensina:

| Modo | O que é |
| --- | --- |
| **Ordens diretas** | Você decide quem faz o quê antes de começar, e cada mesa ganha a sua ordem. É a paralelização. |
| **Linha de montagem** | A saída de cada mesa é a entrada da próxima, na ordem das mesas. É o encadeamento. |
| **Dupla de revisão** | Uns produzem, um avalia e devolve, e roda de novo até passar. É o avaliador-otimizador. |
| **Time com gerente** | Um agente recebe o objetivo, divide o trabalho e responde pelo resultado. É o orquestrador-trabalhador. |

A diferença é visível na tela, não só no rótulo, e cada modo é desenhado com a
figura que o explica.

**Ordens diretas** e **time com gerente** são uma sala: mesas sobre o piso
quadriculado, e no modo com gerente a mesa dele sozinha na cabeceira, com uma
linha descendo até as outras. Em ordens diretas cada boneco pula no seu compasso;
com gerente, **todos pulam juntos**.

**Linha de montagem** e **dupla de revisão** viram um fluxo, porque ali o trabalho
viaja de um agente para o outro e uma grade de mesas diria a coisa errada. O piso
vira uma malha de pontos, cada agente vira um nó com pontos de conexão nos dois
lados, e as setas entre eles carregam a palavra: `Entrada → começa em → 1 →
entrega para → 2 → … → pronto → Entregue`. Na dupla de revisão a seta que importa
é a de volta, tracejada por baixo da fileira: **devolve para corrigir**. É o laço
de feedback desenhado, não descrito.

A linha de montagem ainda numera as mesas e dá botões para reordenar, porque ali
a ordem das mesas é a ordem do trabalho.

No código esse papel se chama `leadId`, e não `managerId`, porque um avaliador não
gerencia ninguém: ele lê o que voltou e devolve.

Trocar de modo não apaga nada: o texto de cada mesa continua lá, só muda de
rótulo, de "Ordem" para "Etapa deste agente", "O que este agente produz" ou
"Especialidade no time". E ele começa **dobrado**, mostrando o que foi escrito
como uma linha, porque oito campos de texto abertos transformam uma sala num
formulário. Tirar o gerente do time deixa a cadeira vazia e bloqueia a exportação
com a razão escrita na tela, em vez de exportar um documento que mente.

### Times prontos

Para não começar de uma tela em branco, existem **três times prontos**, um por
formato que vale ver funcionando:

- **Time de Marketing** (com gerente): uma **Gerente de Marketing** na cabeceira,
  com **Social Media**, **Copywriter de Conversão** e **Editor de SEO** sentados.
- **Plantão de Qualidade** (linha de montagem): **Triador de Bugs**, **Analista de
  QA**, **Revisor de Código** e **Companheiro de Plantão**, nessa ordem.
- **Mesa de Revisão** (dupla de revisão): **Redator Técnico** e **Editor de SEO**
  produzem, **Guardião da Marca** avalia e devolve.
- **Time de Dados** (linha de montagem): **Mapeador de Dados**, **Engenheiro de
  Dados**, **Analista de Dados** e **Designer de Dashboards**. Da base que chegou
  ao painel, sem pular a conferência.
- **Time de Contabilidade** (linha de montagem): **Analista Contábil**, **Analista
  de Dados** e **Controller**. Do lançamento ao fechamento explicado.
- **Time Fiscal** (dupla de revisão): **Analista Fiscal** apura e **Revisor de
  Contratos** aponta o que gera obrigação; **Auditor Tributário** confere contra a
  norma e devolve.
- **Time de Acompanhamento no Mounjaro** (ordens diretas): **Apoio
  Endocrinológico**, **Nutricionista de Apoio** e **Personal Trainer**. É o único
  em ordens diretas de propósito: quem coordena um tratamento é o médico da
  pessoa, e um agente na cabeceira seria a imagem errada. Nenhum dos três
  prescreve, sugere dose ou substitui profissional, e nenhum guarda dado de
  saúde. O papel do apoio endócrino é registrar o que aconteceu, explicar o que o
  médico já orientou, preparar as perguntas da consulta e reconhecer o que precisa
  de atendimento imediato.

Nenhum é maquete: os agentes são criados de verdade na sua biblioteca, editáveis
nas cinco missões como qualquer outro, e o time guarda referências a eles. Pedir um
exemplo duas vezes dá duas cópias independentes, do mesmo jeito que pedir um
modelo de agente duas vezes dá dois agentes.

O time guarda **referências** aos agentes, nunca cópias, porque o agente continua
sendo a única fonte de verdade. Isso tem uma consequência visível: se você
excluir um agente que estava sentado, a mesa dele vira uma **cadeira vazia** em
vez de sumir. Apagar a mesa apagaria junto a ordem que você escreveu ali, sem
avisar.

### Levar o time

A exportação principal é o **kit para Claude Code**: não uma descrição do time,
mas o time. É a pasta que você solta num projeto e abre:

```
time-de-conteudo/
  CLAUDE.md                    objetivo, elenco, o laço e a condição de parada
  .claude/agents/
    pesquisadora.md            um subagente por integrante, com front matter
    redator.md
    editora.md
  TEAM.md                      o time como documento único
  team.json                    a mesma configuração legível por máquina
  agents/*.json                o config de cada agente, para desmontar o time depois
```

Cada arquivo em `.claude/agents/` é um subagente de verdade, endereçável pelo
`name` do front matter: o documento completo do agente, mais uma seção **Role in
the team** que diz o que ele foi mandado fazer ali e a quem responde.

O `CLAUDE.md` é o que transforma um elenco em algo que roda. Ele traz o objetivo,
os passos de cada iteração e, principalmente, **quem decide parar**: no modo
gerente é o gerente, no modo de ordens é o fim da lista. O teto de 12 iterações
está lá como rede de segurança contra laço infinito e queima de token, e o
documento diz isso com todas as letras, porque tratar o teto como mecanismo de
parada é exatamente o erro que a trilha agêntica passa um slide desfazendo.

Também dá para levar o time como texto: **Copiar prompt** (pronto para colar) ou
**Copiar Markdown**. Nos dois, os agentes entram por referência: cada um já tem o
próprio documento, e embutir oito deles enterraria justamente aquilo que o
documento do time existe para dizer.

O botão **Pausar animação** existe porque a WCAG 2.2.2 pede uma forma de parar
movimento que começa sozinho e não termina. Quem tem "reduzir movimento" ligado
no sistema já encontra a sala parada.

## Como funciona (no app)

O botão **Como funciona?** na home abre um menu de duas trilhas. Escolher uma
faz o boneco do cartão voar para o palco: o FLIP é medido na figura do cartão,
então a escolha parece levantar o boneco de dentro dele. O botão **Trilhas** no
rodapé faz o caminho de volta, com o mesmo morph invertido.

**Meu primeiro agente** (16 slides) explica o que é um agente, o que é o LLM que
serve de cérebro a ele e cada parte do agente, com a missão em que ela mora,
usando a história do Pinóquio: de bloco de madeira a menino de verdade. O último
slide, **Então, o que é um agente?**, fecha com a definição em destaque, como
citação ("Um agente de IA é um sistema de software inteligente capaz de
perceber seu ambiente, raciocinar e agir de forma autônoma…"), e o boneco sem
fios, trabalhando com quatro braços, um para cada parte da frase: a lupa
percebe, a lâmpada raciocina, o martelo e a chave agem, e o alvo na bancada é
o objetivo. Cada braço tem o seu ritmo, e o martelo desce de verdade na tábua.

A primeira trilha é um livro ilustrado. Cada slide tem o cenário da sua parte da
história: a oficina, a noite do desejo, a Fada Azul, a barriga da baleia, a
escola, a estrada. A narrativa vai num balão preso à figura, a lição num cartão
"O que isso significa para o seu agente" e dois ou três pontos curtos fecham a
nota. A trilha agêntica continua em colunas, porque argumenta em tabelas.

Antes da primeira missão vêm quatro slides que respondem as perguntas que
aparecem nessa ordem na cabeça de quem está começando: **o que é o cérebro**,
**a linha de produção** (qual encaixar), **o que é um LLM** (a sigla e o que ele
é em uma frase) e **por que isso não é uma automação**.

A **linha de produção** é o slide do cérebro em forma de fábrica: o boneco de
cabeça aberta, com um encaixe vazio, numa esteira de onde saem cérebros. Ao
lado, a esteira de verdade, um cérebro por modelo, a Anthropic primeiro, e um
dropdown para trocar de empresa. Clicar num cérebro faz ele voar até a cabeça
do boneco e acender lá dentro na cor da empresa (`assembly` em
`js/ui/keynote-blocks.js`, que acha o encaixe pelo atributo
`data-brain-slot` desenhado em `js/ui/puppet.js`). Os cérebros não andam na
esteira, porque botão que se mexe ninguém consegue clicar: quem anda é a
superfície da esteira, e ela para com "reduzir movimento". A escolha é
anunciada numa região viva.

O slide da automação põe o mesmo pedido nas duas formas, "toda sexta envie a
planilha" contra "toda sexta me conte como foram as vendas", numa caixa de cada
lado, e lista o que cada um dá e o que cada um cobra. Entre as duas caixas corre
um canal com um pulso descendo e setas que acendem apontando para os dois lados,
que é a frase da legenda desenhada: é o mesmo pedido, e ele vai pelos dois
caminhos. A conclusão é que a resposta certa quase sempre é a
mais simples que resolve, e que muitas vezes ela não é um agente.

Depois da linha de produção vem **O que é um LLM?**. O boneco aparece de cabeça
aberta, com a rede lá dentro. Ao lado, a sigla soletrada: cada inicial grande
sobre a sua palavra (**L**arge, **L**anguage, **M**odel), lida pelos leitores de
tela em inglês, e a tradução embaixo, pequena e discreta: modelo grande de
linguagem (bloco `acronym` em `js/ui/keynote-blocks.js`). O cartão "Em uma
frase" diz o que ele é: um programa treinado com muito texto para prever o que
vem a seguir, uma palavra de cada vez. A escolha de empresa e de modelo ficou
toda na linha de produção, que usa a mesma lista do construtor
(`js/data/llm-vendors.js`, quatro cérebros por empresa no keynote).

**Sistemas agênticos** (14 slides) sobe um nível e conta o que separa um modelo
que responde de um agente que executa: o modelo sem estado, o LLM aumentado, os
workflows, o laço e quem decide parar, os quatro passos de cada iteração, as
quatro decisões por turno, o ReAct, os guardrails nas três fronteiras e os três
custos reais da autonomia. É um resumo do artigo *The Agent Loop* (ByteByteGo,
jul/2026) mais a documentação da Anthropic e da OpenAI, com as fontes no último
slide. A marionete continua sendo a imagem: a virada para agente é o momento em
que o boneco tira a cruzeta da mão de Gepeto.

Em todo slide das duas trilhas, uma tag no canto superior direito diz o nome
técnico do assunto: `LLM`, `RAG`, `System prompt`, `Agent loop`, `ReAct`,
`Compounding error`, `Agent harness`. A história continua sendo o Pinóquio; a tag
é a palavra que a pessoa vai digitar numa busca depois.

O boneco tem vida própria em todas as cenas, com um repouso que espicha e
achata ao estilo Scribblenauts, e a trilha agêntica acrescenta doze cenários
próprios em `js/ui/puppet-scenes.js`: o trilho pintado, os três portões, a ponte
de tábuas, a bancada, a bifurcação, a escada. As transições usam FLIP sobre a
Web Animations API, então o efeito é idêntico em todos os navegadores.

O boneco e cada objeto em volta dele são **adesivos**: borda branca recortada
na silhueta e uma sombra leve, como se tivessem sido destacados de uma cartela e
colados no slide (`js/ui/sticker.js`). O que só explica alguma coisa fica
desenhado direto no papel, sem borda: os fios, as trilhas tracejadas, a órbita,
as cordas, o mar e as luzes que correm por eles. Cada slide se monta à moda de
Paper Mario e Scribblenauts. O boneco chega girando como um cartão de papel e
pousa achatando nos pés. Os objetos surgem num *pop* com uma nuvenzinha de
fumaça, e o que é plano (folhas, tábuas, degraus, a bancada) é colado na página
de cima para baixo. Os olhos piscam. Todo adesivo se mexe, nem que seja um
balanço de papel, com duas exceções de propósito: o caixote vazio da cena sem
estado, que é a única coisa parada do deck, e o chão sob os pés dele na bancada
e na escada. A borda e a sombra são cópias geométricas da peça desenhadas embaixo
dela, e não um filtro SVG: um filtro é recalculado a cada quadro de qualquer
animação dentro dele, e com as cenas sempre em movimento isso derrubava o
keynote para poucos quadros por segundo. Assim cada slide roda a 60 fps. Os ids
dos filtros que restam (o brilho) são numerados por figura, então dois bonecos do
mesmo estágio na tela nunca disputam a mesma definição.

Todos os slides da segunda trilha e dois da primeira carregam blocos estruturados
(`js/ui/keynote-blocks.js`): tabela, traço ReAct, pseudocódigo do laço, barras de
confiabilidade, comparação, escada, fontes, o balanço de prós e contras e a
prateleira de modelos. Cada um
entra em cascata; o que repete para sempre é animação CSS, e não
`element.animate()`, para que a regra global de `prefers-reduced-motion` alcance
e nada fique preso invisível.

A prateleira é o único bloco que responde ao clique, e por isso se marca com
`data-interactive`. Essa marca resolve dois conflitos com o deck em volta. O
palco avança o slide em qualquer clique que não seja num controle, então sem ela
errar o dropdown por três pixels custaria o lugar na apresentação. E as setas do
teclado navegam o deck, mas também são de quem está com a lista aberta: enquanto
o foco está dentro do bloco, as setas e o Home/End ficam com o controle, e voltam
para o deck assim que o foco sai, que é um Tab.

Um slide que precisa de rolagem não é um slide, então os blocos ficam numa
terceira coluna ao lado do texto, e não embaixo dele: **figura, prosa,
estrutura**. A modal se dimensiona por trilha, não por slide, então nada
redimensiona no meio do caminho: um único slide com blocos já compra o quadro
maior para a trilha inteira, e hoje as duas usam 1240x880. Os slides sem blocos
ganham com isso um palco mais folgado, e o texto continua com medida de leitura
porque a coluna de prosa é limitada a 62ch em qualquer composição. Nenhum dos 28
slides rola de 1024x700 para cima, e um teste e2e trava isso, porque a regressão
aqui é editorial: ninguém quebra nada ao acrescentar duas frases num parágrafo, o
deck só começa a rolar de novo. Abaixo de 1000px de largura tudo empilha numa
coluna, e aí a rolagem é o comportamento honesto.

## Dicionário do agente

O ícone de capelo, no canto direito da top bar, abre um dicionário para quem
está começando: **LLM, token, prompt, contexto, harness, ferramentas, RBAC, base
de conhecimento, agente, agente ou automação e alucinação**. Cada verbete diz a
mesma coisa três vezes, em três registros: a definição sem jargão, a analogia
com o Pinóquio e onde aquilo aparece numa tarde de uso real. As figuras e a
animação são as mesmas do keynote, e o `harness` ganhou a cruzeta da marionete,
que é exatamente o que ele é: o que transforma intenção em movimento.

## A entrada da home

A página inicial não aparece de uma vez: cada seção entra quando alcança a tela.
O que já está visível no primeiro quadro entra em cascata, e a faixa de
compatibilidade, os modelos e os agentes recentes entram conforme a rolagem. É
um `IntersectionObserver` só (`js/ui/reveal.js`), e a animação é a mesma
`playEnter` do keynote — nenhuma curva nova, nenhum keyframe novo.

Cada bloco revela **uma vez**. Rolar de volta para cima não reanima nada, que é
o comportamento que não incomoda em leitura repetida.

Duas decisões valem registro, porque são a razão de o módulo ter o tamanho que
tem. A primeira é que **nenhuma folha de estilo esconde conteúdo da home**: o
`opacity: 0` inicial é estilo inline escrito pelo JS, e só depois de confirmar
que o navegador tem `IntersectionObserver`, tem `element.animate()` e que
ninguém pediu menos movimento. Sem JS, com JS quebrado ou em navegador antigo, a
home nasce legível — e um temporizador devolve o conteúdo mesmo assim, se a
revelação nunca chegar. É a mesma regra que mantém `view-enter` sem
`animation-fill-mode` em `css/builder.css`.

A segunda é que o documento não rola: `#app` ocupa a viewport e quem rola é
`.page`. O observer resolve esse container no quadro seguinte à montagem, que é
quando a árvore já está no documento.

## Acessibilidade

Meta: WCAG 2.1 AA.

Toda a aplicação é operável por teclado, incluindo a reordenação das Guard Rails:
foque a alça, **Espaço** para pegar, **setas** para mover, **Espaço** para
soltar, **Esc** para cancelar. Cada movimento é anunciado por uma live region.

No keynote, no dicionário e na galeria de modelos, as setas ← → navegam,
`Home`/`End` vão para as pontas e `Esc` fecha. Na galeria, as páginas fora de vista ficam `inert`, para
o Tab não parar em um card que ninguém está vendo.

Quem tem "reduzir movimento" ligado no sistema recebe os slides sem o morph, o
boneco parado (ainda recortado como adesivo, só que sem giro, *pop* nem fumaça)
e a home inteira de uma vez, sem revelação por rolagem, e os menus sem animação de entrada — nada chega a ser
escondido.

Atalhos: `Ctrl/Cmd + K` abre a busca.

## Licenças

A geometria dos ícones vem do [Lucide](https://lucide.dev) (ISC). Veja
[LICENSES.md](LICENSES.md).
