# identidade-modelo

Repositório-modelo de identidade visual para a disciplina de Programação Agêntica (IFSul): tokens de design, geradores, CI, versão por tag e a peça que leva a identidade para a aplicação. Cada grupo clona o modelo, troca os valores pela identidade do seu projeto e faz a aplicação consumir uma versão fixada por tag. Requer Node 22 ou mais novo e não tem dependências.

```
tokens/        a fonte única (JSON no formato do Design Tokens Community Group)
geradores/     leem tokens/ e escrevem dist/
dist/          gerado e versionado: identidade.css, identidade.json, identidade.mjs, amostra.html
ferramentas/   instalar.mjs (leva dist/ de uma tag para a aplicação) e mudanca.mjs (que versão a mudança pede)
teste/         node --test
docs/          desenho, decisões, fontes, versões, passo a passo para trocar a identidade
```

## Começar em 5 minutos

```
git clone <url do modelo> identidade
cd identidade
npm test               # esquema, alias, contraste, dist/ em dia, instalador ponta a ponta
npm run gerar          # reescreve dist/ a partir de tokens/
```

Abra `dist/amostra.html` no navegador: paleta, tipos, espaço, raio, sombra, componentes e a tabela de contraste, com botões para os temas claro e escuro.

Troque uma cor para ver o ciclo: em `tokens/semanticos/claro.json`, mude `acao.primaria.fundo` de `{cor.verde.700}` para `{cor.verde.500}`, rode `npm run gerar` e `npm test`. O teste de contraste falha e diz o par, a razão e o que fazer (`acao.primaria.texto sobre acao.primaria.fundo: 3.45 < 4.5`). Desfaça com `git checkout -- tokens dist`. (Sem o `npm run gerar`, falha também o teste que confere se `dist/` está em dia.)

## Como trocar a identidade

Passo a passo em [docs/trocar-a-identidade.md](docs/trocar-a-identidade.md). Em resumo: `identidade.config.json` (nome), `tokens/primitivos/` (valores), `tokens/semanticos/` (papéis nos dois temas, por alias), `npm run gerar`, `npm test`. Nunca edite `dist/` à mão.

## Como lançar uma versão

A versão é a tag do git, `vMAIOR.MENOR.CORRECAO`. Remover ou renomear token é maior; acrescentar é menor; consertar valor é correção ([docs/versoes.md](docs/versoes.md)).

```
npm test
node ferramentas/mudanca.mjs            # diz o mínimo que a mudança pede e sugere a próxima versão
git tag -a v0.2.0 -m "v0.2.0: <o que mudou>"
git push origin main v0.2.0
```

A CI ([.github/workflows/ci.yml](.github/workflows/ci.yml)) roda os testes e a geração em todo push e PR; numa tag `v*`, confere se a tag sobe o bastante e cria a release com o `dist/` anexado.

## Como a aplicação consome

Na pasta da aplicação, com um clone do modelo (do grupo) ao lado:

```
node ../identidade/ferramentas/instalar.mjs . --versao v0.1.0
```

Isso copia o `dist/` da tag `v0.1.0` para `identidade/` e grava `identidade.trava.json` (versão, commit da tag, sha256 de cada arquivo). Faça commit dos dois na aplicação. A aplicação não precisa ser repositório git, e o caminho pode ser relativo ou ter espaço (entre aspas). Opções: `--destino <pasta>` (padrão `identidade`), `--origem <clone ou URL do git>` (padrão: o clone do modelo onde o instalador está; se você copiou o `instalar.mjs` para dentro da aplicação, `--origem` é obrigatório), `--forcar` (sobrescreve arquivo alterado à mão ou trava ilegível).

Uso na aplicação:

```html
<link rel="stylesheet" href="identidade/identidade.css">
<button style="background: var(--acao-primaria-fundo); color: var(--acao-primaria-texto)">Salvar</button>
```

```js
import { temas } from './identidade/identidade.mjs';
temas.claro['texto.principal']; // '#1a1d1b'
```

Tema escuro: segue a preferência do sistema; para forçar, `<html data-tema="escuro">` (ou `"claro"`).

Atualizar: o mesmo comando com a nova tag. Ele recusa se alguém editou os arquivos da identidade na aplicação; a mudança tem de ir para os tokens do modelo.

Na CI da aplicação, para falhar se a identidade estiver fora da versão travada ou com arquivo alterado à mão:

```yaml
- run: git clone --quiet --depth 1 --branch v0.1.0 <url do modelo> "$RUNNER_TEMP/identidade"
- run: node "$RUNNER_TEMP/identidade/ferramentas/instalar.mjs" . --conferir --versao v0.1.0
```

O `--conferir` sai com 1 se falta, sobra ou mudou um arquivo, se a trava não corresponde à tag (trava mexida à mão ou tag movida) ou se a versão travada não é a do `--versao`.

## Identidade de exemplo

O modelo vem com as cores e a tipografia do manual de aplicação da marca do IFSul (verde `#2f9e41`, vermelho `#cd191e`, preto, família Open Sans); o resto é escolha do modelo, marcada como tal. Fontes, página e data da consulta em [docs/fontes.md](docs/fontes.md). O repositório não traz logotipo nem arquivo de marca: a marca pertence ao IFSul, e os arquivos oficiais estão no banco de arquivos de identidade visual do IFSul (<https://www.ifsul.edu.br/identidade-visual-banco-de-arquivos>).

## Referência

- [docs/desenho.md](docs/desenho.md): as peças e o fluxo, em uma página.
- [docs/decisoes.md](docs/decisoes.md): o que foi decidido e por quê.
- [AGENTS.md](AGENTS.md): regras para agentes de código.

Testes: `npm test` (o mesmo que `node --test "teste/*.test.mjs"`; no Node 22, `node --test teste/` não acha os arquivos).

Licença: MIT, em [LICENSE](LICENSE).
