# Fonte da marca

As peças de onde `geradores/marca.mjs` compõe a marca (`docs/marca.md`):

- `cantos.svg`, `pessoa.svg`, `agente.svg`, `moldura.svg`, `colchetes.svg`: as partes do símbolo, escritas à mão na grade 16 × 16. São do modelo, sob a licença do repositório.
- `glifos.json`: o atlas de glifos da palavra do logotipo e da sigla, extraído por `python3 ferramentas/extrair-glifos.py`; não edite.

## Licença do atlas

Os contornos, os avanços e as métricas de `glifos.json` são derivados da Open Sans e da fonte monoespaçada de `dist/fontes/`, e o atlas é distribuído sob a SIL Open Font License 1.1, cujo texto está em `dist/fontes/` (`OFL-open-sans.txt` e `OFL-source-code-pro.txt`). É obra derivada das fontes, não uma fonte, e não usa o nome reservado da monoespaçada: no atlas, ela é a chave neutra `mono-600`. A instância do peso 600, de onde vem o contorno da sigla, só existe em memória durante a extração.

Os avisos de copyright das duas fontes, como os autores os escreveram (também no campo `licenca.avisos` do atlas):

- Copyright 2020 The Open Sans Project Authors (https://github.com/googlefonts/opensans)
- Copyright 2010, 2012 Adobe Systems Incorporated (http://www.adobe.com/), with Reserved Font Name 'Source'. All Rights Reserved. Source is a trademark of Adobe Systems Incorporated in the United States and/or other countries.

Os SVG de `dist/marca/` que levam a palavra ou a sigla (logotipo e sigla) usam esse contorno. O porquê está em `docs/fontes.md` e nas decisões 21 e 26 de `docs/decisoes.md`.
