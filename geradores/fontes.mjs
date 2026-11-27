// As fontes que a identidade embute: a lista (um lugar só, lida também por ferramentas/vendorizar-fontes.mjs)
// e o dist/fontes.css com os @font-face.
//
// A dor: sem a fonte embutida, cada aplicação baixa a Open Sans de um lugar diferente (ou fica com a do sistema),
// e a monoespaçada nem existe no manual. Com os WOFF2 no dist/, a aplicação copia a pasta e usa o fontes.css.
// Os WOFF2 são feitos por ferramenta de sistema (fontTools), a partir do repositório google/fonts num commit fixado;
// este arquivo só descreve o que existe e gera o CSS, em Node.

/** Commit do github.com/google/fonts de onde as fontes vieram (o main de 27/11/2026). */
export const COMMIT_DAS_FONTES = '5026800714d07231937d92eb4cceabf06e05d74e';

/**
 * A faixa "latin" do Google Fonts: o ASCII, o Latin-1 (com as letras acentuadas do português) e a pontuação comum.
 * Vale para o subconjunto da Open Sans (vendorizar-fontes.mjs) e para o unicode-range dela no CSS.
 */
export const FAIXA_LATINA = 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,'
  + 'U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD';

// O google/fonts só publica as duas famílias como fontes variáveis. A Open Sans vai em instâncias estáticas (o peso no
// eixo wght e a largura normal, wdth=100), com o subconjunto latino: a OFL dela não declara nome reservado. A Source
// Code Pro vai inteira: a OFL dela reserva o nome "Source", e instância ou subconjunto é versão modificada, que não
// pode usar o nome (OFL-FAQ 2.6 a 2.8). A fonte variável só é convertida para WOFF2, sem perda, e mantém o nome.
const openSans = peso => ({
  familia: 'Open Sans', peso, arquivo: `open-sans-${peso}.woff2`,
  origem: 'ofl/opensans/OpenSans[wdth,wght].ttf', eixos: { wght: peso, wdth: 100 }, licenca: 'OFL-open-sans.txt',
});
/** inteira: sem instância (eixos null) e sem subconjunto; faixa é a do eixo wght, lida do fvar da fonte. */
const sourceCodePro = {
  familia: 'Source Code Pro', inteira: true, faixa: [200, 900], arquivo: 'source-code-pro.woff2',
  origem: 'ofl/sourcecodepro/SourceCodePro[wght].ttf', eixos: null, licenca: 'OFL-source-code-pro.txt',
};

/** As fontes de dist/fontes/: texto em Open Sans, dado e código na Source Code Pro. */
export const FONTES = [openSans(400), openSans(600), openSans(700), sourceCodePro];

/** O caminho de cada licença no google/fonts. */
export const LICENCAS = { 'OFL-open-sans.txt': 'ofl/opensans/OFL.txt', 'OFL-source-code-pro.txt': 'ofl/sourcecodepro/OFL.txt' };

/** dist/fontes.css: um @font-face por fonte, com a família igual ao primeiro nome da pilha de fonte.familia.*. */
export function fontesCss(id) {
  const pilhas = { base: id.valores.primitivos.get('fonte.familia.base'), mono: id.valores.primitivos.get('fonte.familia.mono') };
  const primeiros = new Set(Object.values(pilhas).map(p => p?.[0]));
  for (const familia of new Set(FONTES.map(f => f.familia))) {
    if (!primeiros.has(familia)) {
      throw new Error(`a fonte ${familia} está em geradores/fontes.mjs, mas não é o primeiro nome de fonte.familia.base `
        + `nem de fonte.familia.mono (${pilhas.base?.[0]}, ${pilhas.mono?.[0]}). `
        + `Faça: ponha "${familia}" no começo da pilha em tokens/primitivos/tipografia.json, ou tire-a de FONTES`);
    }
  }
  // A fonte inteira declara a faixa de pesos do eixo e não tem unicode-range: ela cobre tudo o que a origem cobre.
  const blocos = FONTES.map(f => [
    '@font-face {',
    `  font-family: '${f.familia}';`,
    '  font-style: normal;',
    `  font-weight: ${f.inteira ? f.faixa.join(' ') : f.peso};`,
    '  font-display: swap;',
    `  src: url('./fontes/${f.arquivo}') format('woff2');`,
    ...(f.inteira ? [] : [`  unicode-range: ${FAIXA_LATINA};`]),
    '}',
  ].join('\n'));
  return `/* ${id.config.nome}: fontes embutidas (Open Sans em subconjunto latino; a monoespaçada inteira, variável).
   Gerado por geradores/fontes.mjs; não edite. Copie a pasta fontes/ junto com este arquivo: os caminhos são relativos
   a ele. As famílias entram na interface pelas variáveis --fonte-familia-base e --fonte-familia-mono do identidade.css. */

${blocos.join('\n\n')}
`;
}

/** O gerador do registro de saídas (geradores/lib/saidas.mjs, frente motor). */
export function fontes(id) {
  return { 'fontes.css': fontesCss(id) };
}
