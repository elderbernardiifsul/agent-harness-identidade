# Trocar a identidade: passo a passo para o grupo

O modelo vem com a identidade do IFSul como exemplo. Siga na ordem; cada passo termina com um comando que diz se deu certo.

## 1. Clonar e rodar uma vez

```
git clone <url do modelo> identidade-<projeto>
cd identidade-<projeto>
npm test
```

Precisa do Node 22 ou mais novo. Não há `npm install`: o modelo não tem dependências. Abra `dist/amostra.html` no navegador para ver o ponto de partida.

Crie o repositório do grupo (GitHub) e aponte o `origin` para ele (`git remote set-url origin <url do grupo>`). Apague as tags que vieram do modelo, porque as versões do grupo começam do zero e a ferramenta de versão compara com a última tag:

```
git tag -l 'v*' | xargs git tag -d                     # bash, Git Bash, macOS
git tag -l "v*" | ForEach-Object { git tag -d $_ }    # PowerShell
```

(Criar pelo botão "Use this template" do GitHub já vem sem tags.)

## 2. Dar nome

Em `identidade.config.json`, troque `nome` e `descricao`. O nome aparece no cabeçalho do CSS e na amostra.

## 3. Trocar as cores primitivas

Em `tokens/primitivos/cor.json`:

- Troque o `$value` das cores da marca (o `500` de cada grupo é a cor-base). Formato: `"#rrggbb"` (ou `"#rrggbbaa"` com transparência).
- Os tons `50` a `900` do exemplo são a cor-base misturada com branco (claros) ou preto (escuros). Ajuste à mão, use uma ferramenta de paleta, ou apague os que não usar (antes de lançar a primeira versão).
- Renomeie grupos à vontade (`verde` → `laranja`): os semânticos apontam para eles, e o teste diz qual alias ficou sem alvo.
- Escreva no `$description` de onde veio cada valor ("manual da marca, p. 3" ou "escolha do grupo"). Se a marca do seu projeto tem manual, cite-o num `docs/fontes.md` como o deste exemplo.

## 4. Trocar a tipografia, o espaço, o raio e a sombra

- `tokens/primitivos/tipografia.json`: a família vem em lista, da preferida para a reserva. Mantenha uma reserva do sistema no fim (`system-ui`, `sans-serif`), para a tela não depender do carregamento da fonte. Prefira fonte de licença livre (OFL, Apache) e diga a licença no `$description`.
- `espaco.json`, `raio.json`, `sombra.json`: dimensões como `{ "value": 8, "unit": "px" }` (ou `"rem"`).

## 5. Ajustar os semânticos e os dois temas

`tokens/semanticos/claro.json` e `escuro.json` dão o **papel** de cada cor (fundo, texto, ação, estado). Em geral você só troca o **alvo** do alias (`"{cor.verde.700}"` → `"{cor.laranja.700}"`), não o nome. Regras que o teste confere:

- os dois temas têm exatamente os mesmos nomes;
- todo token com `texto` no nome está em `tokens/pares-de-contraste.json`;
- todo par tem contraste de pelo menos 4,5:1 (texto) ou 3:1 (contorno de foco), nos dois temas.

Se o contraste falhar, o teste diz o par e a razão, por exemplo `acao.primaria.texto sobre acao.primaria.fundo: 3.45 < 4.5`. Escureça o fundo (ou clareie, no tema escuro) usando um tom mais distante da escala. A cor oficial da marca muitas vezes não passa com texto branco: foi o que aconteceu com o verde do IFSul, por isso o botão do exemplo usa o `verde.700`.

## 6. Gerar, testar, olhar

```
npm run gerar
npm test
```

Abra `dist/amostra.html` e confira os dois temas pelos botões do topo. Nunca edite `dist/` à mão: o teste compara `dist/` com o que os tokens geram.

## 7. Apagar o que é do IFSul

- `docs/fontes.md`: troque pelas fontes da sua identidade, ou apague.
- `$description` que citam o manual do IFSul.
- O README: a seção "Identidade de exemplo".

Rode `npm run gerar` e confira com `git grep -i ifsul` (funciona em qualquer terminal). Sobram `docs/decisoes.md`, `docs/desenho.md` e este passo a passo, que falam do modelo; mantenha-os ou adapte.

## 8. Commit e primeira versão

```
git add -- identidade.config.json tokens dist docs README.md
git commit -m "Identidade do <projeto>"
git tag -a v0.1.0 -m "v0.1.0: primeira versão da identidade do <projeto>"
git push origin main v0.1.0
```

A CI testa e cria a release `v0.1.0` com o `dist/` anexado. Depois, na aplicação, siga "Como a aplicação consome" no README.

## Daqui para a frente

Toda mudança: tokens → `npm run gerar` → `npm test` → commit → `node ferramentas/mudanca.mjs` para saber a versão → tag. Regras em [versoes.md](versoes.md).
