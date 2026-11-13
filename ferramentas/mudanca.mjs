#!/usr/bin/env node
// Que tipo de versão uma mudança nos tokens pede (ver docs/versoes.md).
//
//   node ferramentas/mudanca.mjs              compara a última tag com os tokens atuais e sugere a próxima versão
//   node ferramentas/mudanca.mjs --tag vX.Y.Z confere se a tag subiu o bastante em relação à tag anterior (usado na CI)
//
// Saída: 0 ok; 1 a tag não sobe o que a mudança pede; 2 uso errado.
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { parseArgs } from 'node:util';
import { fileURLToPath } from 'node:url';

const NIVEIS = ['nenhuma', 'correcao', 'menor', 'maior'];
const VERSAO = /^v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
const partes = v => v.match(VERSAO).slice(1).map(Number);

const comoMapa = dados => {
  const m = new Map();
  for (const [n, v] of Object.entries(dados.primitivos)) m.set(n, v);
  for (const [tema, tokens] of Object.entries(dados.temas)) for (const [n, v] of Object.entries(tokens)) m.set(`${tema}: ${n}`, v);
  return m;
};
const nomes = dados => new Set([...Object.keys(dados.primitivos), ...Object.values(dados.temas).flatMap(Object.keys)]);

/** Compara dois identidade.json ({ primitivos, temas }). */
export function classificar(antigo, novo) {
  const na = nomes(antigo);
  const nn = nomes(novo);
  const removidos = [...na].filter(n => !nn.has(n)).sort();
  const adicionados = [...nn].filter(n => !na.has(n)).sort();
  const va = comoMapa(antigo);
  const vn = comoMapa(novo);
  const alterados = [...va.keys()].filter(k => vn.has(k) && JSON.stringify(va.get(k)) !== JSON.stringify(vn.get(k))).sort();
  const nivel = removidos.length > 0 ? 'maior' : adicionados.length > 0 ? 'menor' : alterados.length > 0 ? 'correcao' : 'nenhuma';
  return { nivel, removidos, adicionados, alterados };
}

/** Tipo de salto entre duas versões, ou undefined se não sobe. */
export function salto(de, para) {
  const [a, b] = [partes(de), partes(para)];
  if (b[0] > a[0]) return 'maior';
  if (b[0] < a[0]) return undefined;
  if (b[1] > a[1]) return 'menor';
  if (b[1] < a[1]) return undefined;
  return b[2] > a[2] ? 'correcao' : undefined;
}

export function proxima(v, nivel) {
  const [x, y, z] = partes(v);
  if (nivel === 'maior') return `v${x + 1}.0.0`;
  if (nivel === 'menor') return `v${x}.${y + 1}.0`;
  return `v${x}.${y}.${z + 1}`;
}

const ROTULO = { nenhuma: 'nenhuma', correcao: 'correção', menor: 'menor', maior: 'maior' };

function relatorio(r) {
  const linhas = [];
  if (r.removidos.length) linhas.push(`  removidos: ${r.removidos.join(', ')}`);
  if (r.adicionados.length) linhas.push(`  acrescentados: ${r.adicionados.join(', ')}`);
  if (r.alterados.length) linhas.push(`  valores alterados: ${r.alterados.join(', ')}`);
  return linhas.join('\n');
}

async function principal() {
  const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const git = args => execFileSync('git', args, { cwd: RAIZ, stdio: ['ignore', 'pipe', 'pipe'] }).toString();
  let tags;
  try {
    tags = git(['tag', '--list', 'v*', '--sort=v:refname']).split('\n').filter(t => VERSAO.test(t));
  } catch (e) {
    console.error(`a ferramenta precisa de um clone git do modelo, com as tags (${RAIZ}): ${String(e.stderr || e.message).trim()}`);
    return 2;
  }
  const naTag = t => {
    try {
      return JSON.parse(git(['show', `${t}:dist/identidade.json`]));
    } catch {
      throw new Error(`a tag ${t} não tem um dist/identidade.json legível`);
    }
  };

  let o;
  try {
    o = parseArgs({ options: { tag: { type: 'string' }, help: { type: 'boolean', short: 'h' } } }).values;
  } catch (e) {
    console.error(e.message);
    return 2;
  }
  if (o.help) { console.log('uso: node ferramentas/mudanca.mjs [--tag vX.Y.Z]'); return 0; }

  if (o.tag) {
    if (!VERSAO.test(o.tag)) { console.error(`tag fora do semver: ${o.tag} (use vMAIOR.MENOR.CORRECAO)`); return 2; }
    if (!tags.includes(o.tag)) { console.error(`a tag ${o.tag} não existe`); return 2; }
    const anteriores = tags.filter(t => salto(t, o.tag) !== undefined);
    if (anteriores.length === 0) { console.log(`${o.tag}: primeira versão`); return 0; }
    const ant = anteriores.at(-1);
    const r = classificar(naTag(ant), naTag(o.tag));
    const s = salto(ant, o.tag);
    const det = relatorio(r);
    if (NIVEIS.indexOf(s) < NIVEIS.indexOf(r.nivel)) {
      console.error(`${ant} → ${o.tag} é ${ROTULO[s]}, mas a mudança pede ${ROTULO[r.nivel]} (use ${proxima(ant, r.nivel)})${det ? '\n' + det : ''}`);
      return 1;
    }
    console.log(`${ant} → ${o.tag}: ${ROTULO[r.nivel]} (salto ${ROTULO[s]})${det ? '\n' + det : ''}`);
    return 0;
  }

  const { carregar } = await import('../geradores/lib/carregar.mjs');
  const { dados } = await import('../geradores/lib/gerar.mjs');
  const id = carregar(RAIZ);
  if (id.erros.length) { console.error('tokens com erro:\n  ' + id.erros.join('\n  ')); return 2; }
  if (tags.length === 0) { console.log('nenhuma tag ainda: a primeira versão é v0.1.0 (ou v1.0.0, se já for estável)'); return 0; }
  const ultima = tags.at(-1);
  const r = classificar(naTag(ultima), dados(id));
  const det = relatorio(r);
  console.log(`desde ${ultima}: ${ROTULO[r.nivel]}${det ? '\n' + det : ''}`);
  if (r.nivel === 'nenhuma') return 0;
  console.log(`próxima versão: ${proxima(ultima, r.nivel)}`);
  if (r.nivel === 'correcao') console.log(`(se a mudança altera a aparência de propósito, prefira menor: ${proxima(ultima, 'menor')})`);
  return 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    process.exitCode = await principal();
  } catch (e) {
    console.error(e.message);
    process.exitCode = 2;
  }
}
