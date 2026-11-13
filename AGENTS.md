# AGENTS.md

Repositório de identidade visual: tokens de design → geradores → `dist/` → aplicação por tag. Node 22+, ESM `.mjs`, sem dependências, testes com `node:test`. Português direto, com acentuação, em código, mensagens e documentos (nomes de token sem acento).

## Regras

1. **Os tokens são a fonte.** Toda mudança de cor, tipo, espaço, raio ou sombra é feita em `tokens/` (e o nome em `identidade.config.json`). Semânticos (`tokens/semanticos/`) apontam para primitivos por alias `{grupo.token}`; os temas `claro` e `escuro` têm os mesmos nomes.
2. **Nunca edite `dist/` à mão.** Rode `npm run gerar` e faça commit de `tokens/` e `dist/` juntos.
3. **Rode `npm test` antes de dizer que terminou**, e mostre a saída. Contraste abaixo do mínimo se resolve trocando o alvo do alias, não baixando o mínimo em `tokens/pares-de-contraste.json`.
4. **Token novo com `texto` no nome entra em `tokens/pares-de-contraste.json`.**
5. **Versão só por tag** `vMAIOR.MENOR.CORRECAO`. Renomear ou remover token = maior. Use `node ferramentas/mudanca.mjs` para saber o mínimo. Não mova nem apague tag publicada.
6. **Não traga logotipo nem arquivo de marca** para o repositório; valores oficiais citam a fonte no `$description` e em `docs/fontes.md`.
7. Decisão nova vai para `docs/decisoes.md`, com o porquê.

## Mapa

- `geradores/lib/tokens.mjs`: esquema DTCG, alias e ciclos. `carregar.mjs`: leitura do disco. `gerar.mjs`: CSS, JSON, módulo. `amostra.mjs`: a página.
- `ferramentas/instalar.mjs`: instalar e `--conferir` na aplicação (arquivo único, sem importar nada do repositório).
- `teste/`: um arquivo por peça; `teste/apoio/modelo.mjs` monta um modelo temporário com tags e a aplicação fictícia `loja`.
