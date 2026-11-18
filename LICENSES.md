# Licenças de terceiros

O My Agent Studio não carrega nenhuma biblioteca em tempo de execução. O único
material de terceiros incorporado ao código é a geometria dos ícones.

## Lucide

`js/icons.data.js` contém a geometria SVG de 76 ícones extraída do
`lucide-static` v1.31.0. Os dados foram convertidos de arquivos `.svg` para uma
estrutura de dados JavaScript, sem alteração das formas.

- Projeto: https://lucide.dev
- Repositório: https://github.com/lucide-icons/lucide
- Licença: ISC

```
ISC License

Copyright (c) for portions of Lucide are held by Cole Bemis 2013-2022 as part of
Feather (MIT). All other copyright (c) for Lucide are held by Lucide Contributors
2022.

Permission to use, copy, modify, and/or distribute this software for any purpose
with or without fee is hereby granted, provided that the above copyright notice
and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH
REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY AND
FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT,
INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM LOSS
OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR OTHER
TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR PERFORMANCE OF
THIS SOFTWARE.
```

## LobeHub Icons

`js/data/vendor-logos.js` contém a geometria SVG dos logotipos de Anthropic,
OpenAI, Google, Meta, xAI, DeepSeek, Mistral, Qwen (Alibaba), Kimi (Moonshot
AI), Nova (Amazon), Cohere, Zhipu (Z.ai), MiniMax, NVIDIA, Microsoft, ByteDance,
Hunyuan (Tencent), Baidu e StepFun, extraída do pacote
`@lobehub/icons-static-svg` v1.40.0, e de IBM e Liquid AI, da versão 1.104.0 do
mesmo pacote, que ainda não existiam na 1.40.0. Só os caminhos (`path`) foram
copiados, sem alteração das formas. Nos logos que o pacote só traz com degradê
ou com grupos (Qwen, Nova, MiniMax, ByteDance, Hunyuan e StepFun), foi usada a
versão de uma cor, pintada com a cor da marca.

- Projeto: https://github.com/lobehub/lobe-icons
- Licença: MIT

Os logotipos são marcas registradas das respectivas empresas e aparecem apenas
no seletor de modelo, para identificar cada uma. É uma exceção pedida
explicitamente à regra de não distribuir marcas de terceiros (SPEC 14/74), que
continua valendo no resto do app.

## Arte própria

Os oito robôs em pixel art (`assets/characters/*.png`, 12 poses cada) e a
paisagem do banner das missões (`assets/scenery/quest-landscape.png`) não são
material de terceiros: são do próprio projeto, gerados por
`tools/sprites/generate_assets.py` com Pillow. Para regenerar:

```bash
python tools/sprites/generate_assets.py
```

## Tipografia

Nenhuma fonte é distribuída ou baixada. A pilha declarada em `css/tokens.css`
usa Inter quando ela já estiver instalada no sistema e, caso contrário, recorre à
fonte de interface do sistema operacional.

## Marca

O nome, o símbolo (orb em gradiente), os avatares e todo o restante da identidade
visual do My Agent Studio são originais. Nenhum ativo, logotipo ou marca nominativa
de terceiros é utilizado.

O slide "Qual cérebro encaixar?" do keynote cita empresas e modelos de IA pelo
nome (`js/data/llm-vendors.js`). É uso nominativo, em texto corrido, para
identificar produtos de terceiros num material educativo: não há logotipo, marca
figurativa, cor de marca nem tipografia de marca de ninguém. A descrição de uma
linha de cada modelo é uma tradução da frase que a própria empresa publica na
documentação dela, citada de forma curta e para fins de comparação, e cada
prateleira indica a fonte de onde ela veio. Nenhuma das empresas
citadas patrocina ou endossa este projeto, e a indicação de "mais indicado" é
opinião de quem escreveu o material.
