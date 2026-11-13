# Decisões

Cada decisão com o porquê. Quem mudar uma delas registra aqui a nova, com data.

## 1. `dist/` versionado no git (12/11/2026)

`dist/` entra no commit e o teste falha se não corresponde a `tokens/`. A CI também regenera e roda `git diff --exit-code -- dist/`.

Por quê: a tag passa a conter os arquivos prontos, e o instalador lê direto do git (`git show <tag>:dist/...`), sem rede, sem build e sem depender da release do GitHub existir. O diff de um PR mostra o efeito da mudança no CSS. O custo (arquivo gerado no histórico) é pequeno: quatro arquivos de texto. A release da tag também recebe o `dist/`, para quem preferir baixar.

## 2. Formato DTCG 2025.10, com cor em texto hex (12/11/2026)

Os tokens seguem o Design Tokens Format Module 2025.10: `$value`, `$type`, herança de `$type` pelo grupo, alias `{grupo.token}`, ciclos proibidos, dimensão como `{ "value", "unit" }`, sombra como objeto ou lista.

Desvio consciente: a cor fica como texto `"#2f9e41"`, a forma dos rascunhos anteriores do DTCG que a maioria das ferramentas lê. O 2025.10 pede objeto (`{ "colorSpace": "srgb", "components": [...] }`), que é mais difícil de editar à mão. O leitor aceita as duas formas e normaliza para hex; um grupo pode migrar sem mexer no gerador.

Tipos suportados: `color`, `dimension`, `fontFamily`, `fontWeight`, `number`, `shadow`. Tipo fora da lista é erro, para o grupo saber na hora que o gerador não o conhece (acrescentar um tipo = acrescentar validação em `tokens.mjs` e formato em `formato.mjs`).

## 3. Duas camadas e dois temas em arquivos separados (12/11/2026)

`tokens/primitivos/` (valores sem papel) e `tokens/semanticos/claro.json` e `escuro.json` (papéis, sempre por alias). O DTCG 2025.10 não define modos/temas; arquivos por tema com os mesmos nomes é o jeito mais simples, e o teste confere que os nomes coincidem. Um semântico não pode ter o nome de um primitivo.

## 4. Nomes sem acento, unidos por hífen no CSS (12/11/2026)

Segmentos com minúsculas, dígitos e hífen (`medio`, `pilula`, `secundario`). Viram nomes de variável CSS e chaves de JS, onde acento atrapalha a digitação e a busca. O nome CSS é o caminho unido por hífen (`acao.primaria.fundo-hover` → `--acao-primaria-fundo-hover`); o leitor recusa colisões (`a.b-c` e `a-b.c` virariam a mesma variável), e o gerador para com o erro.

## 5. Contraste conferido por lista explícita de pares (12/11/2026)

`tokens/pares-de-contraste.json` diz quais pares texto/fundo conferir, com mínimo 4,5:1 (WCAG 2.2 AA, texto normal) ou 3:1 (contorno de foco, critério 1.4.11). Testar todas as combinações daria falsos alarmes (texto de alerta sobre fundo de botão nunca acontece). Para a lista não ficar para trás, todo token com `texto` no nome precisa estar nela.

Consequência no exemplo: o verde oficial (`#2f9e41`) tem 3,45:1 com branco e não serve de fundo de botão com texto branco; a ação primária usa o `verde.700`. A cor oficial fica no primitivo e na paleta.

## 6. Escalas derivadas por mistura simples (12/11/2026)

Os tons 50 a 900 do verde e do vermelho são a cor oficial misturada em sRGB com branco ou preto, em proporções fixas (registradas no `$description` de cada tom). É reproduzível e fácil de explicar; uma escala perceptual (OKLCH) seria mais uniforme, mas pede código ou ferramenta externa. Amarelo, azul e cinza são escolhas do modelo, porque o manual não define cores de aviso, informação nem neutros.

## 7. Saídas: CSS com `var()`, JSON e módulo planos e resolvidos (12/11/2026)

- No CSS, o semântico aponta para o primitivo com `var()`: o inspetor do navegador mostra de onde a cor vem.
- O tema escuro vale por `prefers-color-scheme` e pode ser forçado com `data-tema="escuro"` (ou desligado com `data-tema="claro"`) no `<html>`.
- JSON e `.mjs` são planos (`"cor.verde.500": "#2f9e41"`) e resolvidos, com dimensões e sombras já em texto CSS. Serve para JS na web, gráficos e testes; uma plataforma nativa precisaria de outro gerador.
- A amostra usa o próprio `identidade.css`, para provar que o CSS gerado basta.

## 8. A peça de integração: instalador com trava (12/11/2026)

`ferramentas/instalar.mjs` é um arquivo só, sem dependências, que lê a tag do modelo por git (clone local ou URL) e copia o `dist/` para `<aplicação>/identidade/`. Grava `identidade.trava.json` com versão, commit da tag e sha256 de cada arquivo. `--conferir` falha (saída 1) se: falta, sobra ou foi alterado um arquivo; a trava não corresponde à tag (trava mexida ou tag movida); ou a versão travada não é a esperada (`--versao`).

Alternativas descartadas: pacote npm (exige registro e publicação, fora do escopo da disciplina), submódulo git (traz o repositório inteiro e é fácil de esquecer de atualizar), baixar a release por HTTP (exige rede e o GitHub, e não funciona antes do primeiro push).

Atualizar por cima de arquivo alterado à mão é recusado, salvo com `--forcar`: a mudança tem de voltar para os tokens do modelo.

Acréscimos de 12/11/2026, depois da revisão:

- Sem `--origem`, o instalador só usa o repositório onde está se ele for mesmo o modelo (`<raiz>/ferramentas/instalar.mjs`, com `geradores/`). Uma cópia dentro da aplicação apontaria para o git da aplicação, cujas tags e `dist/` não são da identidade; agora ela pede `--origem`. Instalar no próprio modelo também é recusado.
- O hash confere o arquivo como está ou com CRLF trocado por LF: no Windows, o git com `core.autocrlf=true` devolve os arquivos da identidade com CRLF, e isso não é edição à mão.

## 9. Versão só pela tag (12/11/2026)

Não há `version` no `package.json`: duas fontes de versão divergem. `ferramentas/mudanca.mjs` diz o mínimo que a mudança pede, e a CI recusa a release de uma tag que sobe menos que isso. Regras em [versoes.md](versoes.md).

## 10. HEX do manual quando RGB e HEX divergem (12/11/2026)

O manual dá R50 G160 B65 e HEX #2f9e41 para o mesmo verde (e algo parecido para o vermelho). O modelo usa o HEX. Detalhes em [fontes.md](fontes.md).

## 11. Sem fonte embutida e sem marca (12/11/2026)

A Open Sans é livre, mas embutir arquivos de fonte aumentaria o `dist/` e decidiria pelo grupo como servi-la. A família vem com uma pilha do sistema de reserva. Logotipo e arquivos de marca ficam fora: pertencem ao IFSul; o `docs/fontes.md` diz onde baixar os oficiais.

## 12. CI em três sistemas (12/11/2026)

Os alunos usam Linux, macOS e Windows; o workflow roda os testes nos três, com `bash` em todos (no Windows, o `pwsh` padrão só confere o código de saída do último comando de um bloco). Permissão padrão só de leitura; o job da release pede `contents: write`. Localmente, só o Linux foi exercitado (Node 22 e 26); macOS e Windows dependem da primeira execução no GitHub.
