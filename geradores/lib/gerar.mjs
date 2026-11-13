// Monta o conteúdo de cada arquivo de dist/ a partir da identidade carregada.
// Funções puras: recebem o resultado de carregar() e devolvem texto.
import { ehAlias, nomeCss } from './tokens.mjs';
import { emCss, AVISO } from './formato.mjs';
import { amostra } from './amostra.mjs';

export { AVISO };

const declaracao = (t, valorResolvido) => {
  const v = ehAlias(t.valor) ? `var(${nomeCss(t.valor.slice(1, -1))})` : emCss(t.tipo, valorResolvido);
  return `  ${nomeCss(t.nome)}: ${v};`;
};

const bloco = (tokens, valores) => [...tokens.values()].map(t => declaracao(t, valores.get(t.nome))).join('\n');

export function css(id) {
  const escuro = bloco(id.temas.escuro, id.valores.escuro);
  const recuado = escuro.split('\n').map(l => '  ' + l).join('\n');
  return `/* ${id.config.nome}: variáveis de design. ${AVISO} */

:root {
  color-scheme: light dark;
${bloco(id.primitivos, id.valores.primitivos)}

${bloco(id.temas.claro, id.valores.claro)}
}

@media (prefers-color-scheme: dark) {
  :root:not([data-tema="claro"]) {
    color-scheme: dark;
${recuado}
  }
}

:root[data-tema="escuro"] {
  color-scheme: dark;
${escuro}
}

:root[data-tema="claro"] {
  color-scheme: light;
}
`;
}

const plano = (tokens, valores) => Object.fromEntries([...tokens.values()].map(t => [t.nome, emCss(t.tipo, valores.get(t.nome))]));

export function dados(id) {
  return {
    nome: id.config.nome,
    aviso: AVISO,
    primitivos: plano(id.primitivos, id.valores.primitivos),
    temas: { claro: plano(id.temas.claro, id.valores.claro), escuro: plano(id.temas.escuro, id.valores.escuro) },
  };
}

export function json(id) {
  return JSON.stringify(dados(id), null, 2) + '\n';
}

export function modulo(id) {
  const d = dados(id);
  return `// ${AVISO}
export const nome = ${JSON.stringify(d.nome)};
export const primitivos = ${JSON.stringify(d.primitivos, null, 2)};
export const temas = ${JSON.stringify(d.temas, null, 2)};
export default { nome, primitivos, temas };
`;
}

/** { 'identidade.css': texto, ... } — tudo o que vai para dist/. */
export function gerarTudo(id) {
  if (id.erros.length > 0) throw new Error('tokens com erro:\n' + id.erros.join('\n'));
  return {
    'amostra.html': amostra(id, dados(id)),
    'identidade.css': css(id),
    'identidade.json': json(id),
    'identidade.mjs': modulo(id),
  };
}
