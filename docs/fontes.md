# Fontes da identidade de exemplo

Consulta feita em 12/11/2026. Do IFSul, a identidade de exemplo usa só **valores** (cores e família tipográfica). O logotipo, a assinatura e os arquivos de marca do IFSul não estão neste repositório: a marca pertence ao IFSul e se usa a partir dos arquivos oficiais, conforme as regras do próprio IFSul. A marca do exemplo é a do Agent Harness ([marca.md](marca.md)), e as fontes embutidas estão na seção "Fontes embutidas", abaixo.

## Fontes oficiais

1. **Manual de aplicação da marca IFSul**, versão 01 (arquivo "Manual de aplicação da marca IFSul DEZ23", PDF de 13/11/2023). Instituto Federal Sul-rio-grandense.
   Baixado do banco de arquivos de identidade visual do IFSul: <https://www.ifsul.edu.br/identidade-visual-banco-de-arquivos> (item "Manual de aplicação da marca IFSul": <https://www.ifsul.edu.br/identidade-visual-banco-de-arquivos/item/3002-manual-de-aplicacao-da-marca-ifsul>).
   - p. 24, "Cores": verde R50 G160 B65, HEX #2f9e41, C75 M0 Y100 K15, Pantone 362 C; vermelho R200 G25 B30, HEX #cd191e, C0 M100 Y100 K15, Pantone 187 C; preto R0 G0 B0, HEX #000000, Pantone Process Black C.
   - p. 26, "Tipografia": família Open Sans, bold e regular na marca; a família inteira (light a extrabold) pode ser usada em textos complementares.
2. **Manual de Aplicação da Marca Instituto Federal**, edição 2015, Secretaria de Educação Profissional e Tecnológica do MEC: <https://redefederal.mec.gov.br/images/pdf/manual.pdf>. Seções "Cores" e "Tipografia" (p. 15 e 16 do sumário): os mesmos valores e a mesma família do manual do IFSul. O manual do IFSul segue o da Rede Federal.

**Onde baixar a marca oficial:** no mesmo banco de arquivos do IFSul (marca em vetor, PDF e Corel; assinaturas setoriais; pacote por câmpus). A mesma página lista a Instrução Normativa nº 15, de 15/10/2024, com as diretrizes de uso da marca; ela não foi lida para este modelo, e quem for usar a marca deve lê-la.

## Valor a valor

| Token | Valor | Origem |
|---|---|---|
| `cor.verde.500` | `#2f9e41` | Oficial (IFSul p. 24; MEC 2015) |
| `cor.vermelho.500` | `#cd191e` | Oficial (IFSul p. 24; MEC 2015) |
| `cor.preto` | `#000000` | Oficial (IFSul p. 24; MEC 2015) |
| `cor.branco` | `#ffffff` | Do manual (versões negativas da marca), sem especificação própria |
| `cor.verde.*`, `cor.vermelho.*` fora do 500 | derivados | Escolha do modelo: mistura do oficial com branco ou preto |
| `cor.amarelo.*`, `cor.azul.*`, `cor.cinza.*` | | Escolha do modelo: o manual não define cores de aviso, informação, foco nem cinzas |
| `fonte.familia.base` | Open Sans e a pilha do sistema | Open Sans: oficial (IFSul p. 26). Pilha de reserva: escolha do modelo |
| `fonte.peso.regular`, `fonte.peso.bold` | 400, 700 | Oficial: regular e bold, os pesos da marca (IFSul p. 26) |
| `fonte.peso.semibold` | 600 | Escolha do modelo, dentro da família que o manual libera para textos complementares (IFSul p. 26) |
| `fonte.familia.mono` | Source Code Pro e a pilha do sistema | Escolha do modelo: o manual não define monoespaçada (decisão 23) |
| `fonte.tamanho.*`, `fonte.altura-linha.*`, `espaco.*`, `raio.*`, `sombra.*` | | Escolha do modelo: o manual não define |
| todos os semânticos | | Escolha do modelo, conferida pelo teste de contraste |

## Divergência no próprio manual

Os dois manuais dão RGB e HEX que não coincidem: R50 G160 B65 seria `#32a041`, e R200 G25 B30 seria `#c8191e`. O modelo usa o **HEX** escrito no manual (`#2f9e41` e `#cd191e`), porque é o formato que a web consome, e registra a diferença aqui. A diferença é pequena (no máximo 5 unidades num canal) e não aparece a olho nu.

## Fontes embutidas

Consulta feita em 27/11/2026. As fontes de `dist/fontes/` vêm do repositório github.com/google/fonts, no commit `5026800714d07231937d92eb4cceabf06e05d74e` (o `main` daquela data), baixadas e preparadas por `node ferramentas/vendorizar-fontes.mjs` (decisão 26). O `dist/fontes/LEIA-ME.md` traz a tabela arquivo a arquivo.

| Família | Arquivo de origem no google/fonts | Em `dist/fontes/` | Licença |
|---|---|---|---|
| Open Sans | `ofl/opensans/OpenSans[wdth,wght].ttf` | instâncias 400, 600 e 700, com `wdth=100`, em subconjunto latino | SIL Open Font License 1.1, "Copyright 2020 The Open Sans Project Authors" (`dist/fontes/OFL-open-sans.txt`, de `ofl/opensans/OFL.txt`) |
| Source Code Pro | `ofl/sourcecodepro/SourceCodePro[wght].ttf` | a fonte variável inteira (`wght` de 200 a 900), sem modificação, em WOFF2 | SIL Open Font License 1.1, "Copyright 2010, 2012 Adobe Systems Incorporated", com o nome reservado "Source" (`dist/fontes/OFL-source-code-pro.txt`, de `ofl/sourcecodepro/OFL.txt`) |

**Open Sans:** cada WOFF2 é a instância estática do peso, com o subconjunto latino (o ASCII, o Latin-1 com as letras do português e a pontuação comum). A OFL permite embutir e redistribuir a fonte com o software, desde que a licença vá junto, e permite modificá-la. A Open Sans não declara nome reservado: a versão modificada pode manter o nome.

**Source Code Pro:** a OFL dela reserva o nome "Source", e uma versão modificada não pode usá-lo (a definição de "Modified Version" e a condição 3, em `dist/fontes/OFL-source-code-pro.txt`, o texto que vale). O OFL-FAQ (versão 1.1-update8, consultada em 27/11/2026, <https://openfontlicense.org/ofl-faq/>) diz, no item 2.6, que tirar partes da fonte servida na web, glifos ou recursos não usados, é modificação; nos itens 2.7 e 2.8, que a conversão de formato que mantém tudo o que a fonte original faz ("Functional Equivalence") pode manter o nome. Por isso ela vai sem modificação: `dist/fontes/source-code-pro.woff2` é a fonte variável `SourceCodePro[wght].ttf` do commit fixado, inteira, sem instância e sem subconjunto, só convertida para WOFF2 sem perda (`fontTools.ttLib.woff2`, sem a transformação do `glyf`), e mantém o nome. Cada tabela da origem está no WOFF2 com os mesmos bytes, salvo o que o formato exige: na `head`, o bit 11 de `flags` ("convertida sem perda") e o `checkSumAdjustment`; e o `DSIG` vazio, sem assinatura nenhuma, que todo codificador WOFF2 tira. O `teste/fontes.test.mjs` confere tabela a tabela contra o TTF do cache, com o número de glifos e a faixa do eixo `wght` (200 a 900, a do `font-weight` do `fontes.css`). O custo: 95,6 KB, contra 29,6 KB das duas instâncias de antes.

**O atlas da marca:** a palavra do logotipo e a sigla usam o contorno das duas fontes, extraído para `marca/fonte/glifos.json` (decisão 21). O atlas é obra derivada das fontes sob a OFL: leva, palavra por palavra, o aviso de copyright de cada uma, diz que é distribuído sob a SIL Open Font License 1.1, cujo texto está em `dist/fontes/`, e não usa o nome reservado; nele, a monoespaçada é a chave neutra `mono-600` (`marca/fonte/LEIA-ME.md`). O contorno da sigla vem da instância 600 da monoespaçada, tirada em memória só durante a extração, e é o mesmo de antes, unidade por unidade.

A aplicação copia `dist/fontes/` com o `dist/fontes.css` (os caminhos são relativos a ele), ou fica com a pilha do sistema, que continua no fim de cada família.

## Normas e formato

- Design Tokens Format Module 2025.10, Design Tokens Community Group: <https://www.designtokens.org/tr/2025.10/format/>.
- WCAG 2.2, critérios 1.4.3 (contraste mínimo, 4,5:1 para texto) e 1.4.11 (contraste de elementos não textuais, 3:1): <https://www.w3.org/TR/WCAG22/>.
