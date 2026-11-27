# Fontes embutidas

Feitas por `node ferramentas/vendorizar-fontes.mjs`; não edite. Origem: github.com/google/fonts, commit `5026800714d07231937d92eb4cceabf06e05d74e`.

| Arquivo | Família | Peso | Instância | Origem | Tamanho |
|---|---|---|---|---|---|
| `open-sans-400.woff2` | Open Sans | 400 | wght=400, wdth=100 | `ofl/opensans/OpenSans[wdth,wght].ttf` | 20.1 KB |
| `open-sans-600.woff2` | Open Sans | 600 | wght=600, wdth=100 | `ofl/opensans/OpenSans[wdth,wght].ttf` | 20.0 KB |
| `open-sans-700.woff2` | Open Sans | 700 | wght=700, wdth=100 | `ofl/opensans/OpenSans[wdth,wght].ttf` | 19.7 KB |
| `source-code-pro.woff2` | Source Code Pro | 200 a 900 | nenhuma: a fonte variável inteira | `ofl/sourcecodepro/SourceCodePro[wght].ttf` | 95.6 KB |

Licenças: `OFL-open-sans.txt` e `OFL-source-code-pro.txt` (SIL Open Font License 1.1), copiadas do mesmo commit.

Open Sans: cada WOFF2 é a instância estática do peso, tirada da fonte variável, com o subconjunto latino (`unicode-range` do `fontes.css`). A OFL dela não declara nome reservado.

Source Code Pro: a fonte variável do google/fonts sem modificação, sem instância e sem subconjunto, só convertida para WOFF2 sem perda (`fontTools.ttLib.woff2 compress --no-glyf-transform`); por isso mantém o nome: a licença reserva "Source", e só a fonte sem modificação pode usá-lo (OFL-FAQ 1.1-update8, itens 2.7 e 2.8). Cada tabela da origem está no WOFF2 com os mesmos bytes, salvo o que o formato exige: na `head`, o bit 11 de `flags` (convertida sem perda) e o `checkSumAdjustment`; e o `DSIG` vazio, sem assinatura, que todo codificador WOFF2 tira. O `teste/fontes.test.mjs` confere.

Os bytes podem mudar com a versão do fontTools e do brotli; por isso o `gerar --conferir` não compara estes arquivos byte a byte, só confere que existem (`geradores/binarios.json`).
