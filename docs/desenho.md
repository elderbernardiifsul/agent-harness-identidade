# Desenho

Uma página, escrita antes do código. As decisões e os porquês ficam em [decisoes.md](decisoes.md).

## Problema

Cada grupo da disciplina tem uma aplicação e precisa de uma identidade visual que a aplicação consuma sem copiar cores à mão. A identidade muda ao longo do semestre; a aplicação tem de saber exatamente qual versão usa e perceber quando alguém editou um arquivo gerado.

## Peças

```
tokens/            fonte única (JSON no formato do DTCG)
  primitivos/      valores crus: cor, tipografia, espaço, raio, sombra
  semanticos/      papéis por tema: claro.json e escuro.json, com alias para os primitivos
  pares-de-contraste.json   pares texto/fundo que o teste confere (WCAG AA)
geradores/         lê tokens/ e escreve dist/
dist/              gerado e versionado: identidade.css, identidade.json, identidade.mjs, amostra.html
ferramentas/       instalar.mjs (a peça que leva dist/ de uma tag para a aplicação) e mudanca.mjs (que tipo de versão uma mudança pede)
teste/             node --test
.github/workflows/ CI em push e PR; release com dist/ anexado em tag v*
```

## Fluxo

1. O grupo edita `tokens/` (e o nome em `identidade.config.json`).
2. `npm run gerar` reescreve `dist/`. `npm test` confere esquema, alias, ciclos, contraste e que `dist/` corresponde a `tokens/`.
3. Commit, tag `vX.Y.Z` (semver; `node ferramentas/mudanca.mjs` diz o mínimo). A CI anexa `dist/` à release.
4. Na aplicação: `node <clone do modelo>/ferramentas/instalar.mjs <pasta da aplicação> --versao vX.Y.Z` copia `dist/` daquela tag para `<aplicação>/identidade/` e grava `identidade.trava.json` (versão, commit, sha256 de cada arquivo).
5. Na CI da aplicação: o mesmo comando com `--conferir` falha se um arquivo mudou à mão, falta, sobra, ou não corresponde à tag travada.

## Leitura dos tokens

- Cada token é um objeto com `$value`; `$type` vem do próprio token ou do grupo mais próximo. Sem tipo, o token é inválido.
- Alias: `{grupo.token}`. Resolve-se recursivamente; ciclo e alvo inexistente são erro com a cadeia no texto.
- Semânticos enxergam os primitivos; os dois temas precisam ter exatamente os mesmos nomes.
- Nomes: minúsculas, dígitos e hífen, sem acento (viram nomes de variável CSS); o nome CSS é o caminho unido por hífen (`cor.verde.500` → `--cor-verde-500`), e o leitor recusa colisões (`a.b-c` e `a-b.c`), então o gerador não escreve variável repetida.

## Saídas

- `identidade.css`: `:root` com primitivos e o tema claro; tema escuro em `@media (prefers-color-scheme: dark)` (salvo `data-tema="claro"`) e em `[data-tema="escuro"]`. Semânticos apontam para primitivos com `var()`.
- `identidade.json` e `identidade.mjs`: valores resolvidos e planos, `{ primitivos, temas: { claro, escuro } }`.
- `amostra.html`: paleta, tipos, espaço, raio, sombra, componentes básicos e a tabela de contraste, nos dois temas.

Geração determinística: mesma entrada, mesmos bytes (sem data, sem caminho absoluto).

## Fora do escopo

Logotipo e arquivos de marca (pertencem ao IFSul; o README diz onde baixar), fontes embutidas, publicação em npm, plataformas nativas (Android/iOS).
