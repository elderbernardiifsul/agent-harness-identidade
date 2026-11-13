# Fontes da identidade de exemplo

Consulta feita em 12/11/2026. A identidade de exemplo usa só **valores** (cores e família tipográfica). Logotipo, assinatura e arquivos de marca não estão neste repositório: a marca pertence ao IFSul e se usa a partir dos arquivos oficiais, conforme as regras do próprio IFSul.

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
| `fonte.familia.mono`, `fonte.tamanho.*`, `fonte.altura-linha.*`, `espaco.*`, `raio.*`, `sombra.*` | | Escolha do modelo: o manual não define |
| todos os semânticos | | Escolha do modelo, conferida pelo teste de contraste |

## Divergência no próprio manual

Os dois manuais dão RGB e HEX que não coincidem: R50 G160 B65 seria `#32a041`, e R200 G25 B30 seria `#c8191e`. O modelo usa o **HEX** escrito no manual (`#2f9e41` e `#cd191e`), porque é o formato que a web consome, e registra a diferença aqui. A diferença é pequena (no máximo 5 unidades num canal) e não aparece a olho nu.

## Licença da fonte

Open Sans: SIL Open Font License 1.1 (<https://github.com/googlefonts/opensans/blob/main/OFL.txt>, "Copyright 2020 The Open Sans Project Authors"). O modelo não embute a fonte: a aplicação carrega a Open Sans (Google Fonts ou cópia própria) ou fica com a pilha do sistema.

## Normas e formato

- Design Tokens Format Module 2025.10, Design Tokens Community Group: <https://www.designtokens.org/tr/2025.10/format/>.
- WCAG 2.2, critérios 1.4.3 (contraste mínimo, 4,5:1 para texto) e 1.4.11 (contraste de elementos não textuais, 3:1): <https://www.w3.org/TR/WCAG22/>.
