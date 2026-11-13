import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { classificar, salto, proxima } from '../ferramentas/mudanca.mjs';
import { criarModelo, node, editarJson, EXTRA } from './apoio/modelo.mjs';

const d = (primitivos, claro, escuro = claro) => ({ primitivos, temas: { claro, escuro } });

test('classificar: remover ou renomear é maior, acrescentar é menor, só valor é correção', () => {
  const base = d({ 'cor.a': '#000000', 'cor.b': '#ffffff' }, { 'fundo.base': '#ffffff' });
  assert.equal(classificar(base, base).nivel, 'nenhuma');
  const removido = classificar(base, d({ 'cor.a': '#000000' }, { 'fundo.base': '#ffffff' }));
  assert.equal(removido.nivel, 'maior');
  assert.deepEqual(removido.removidos, ['cor.b']);
  const renomeado = classificar(base, d({ 'cor.a': '#000000', 'cor.c': '#ffffff' }, { 'fundo.base': '#ffffff' }));
  assert.equal(renomeado.nivel, 'maior');
  assert.deepEqual(renomeado.adicionados, ['cor.c']);
  const novo = classificar(base, d({ 'cor.a': '#000000', 'cor.b': '#ffffff' }, { 'fundo.base': '#ffffff', 'fundo.alto': '#eeeeee' }));
  assert.equal(novo.nivel, 'menor');
  const valor = classificar(base, d({ 'cor.a': '#111111', 'cor.b': '#ffffff' }, { 'fundo.base': '#ffffff' }, { 'fundo.base': '#000000' }));
  assert.equal(valor.nivel, 'correcao');
  assert.deepEqual(valor.alterados, ['cor.a', 'escuro: fundo.base']);
});

test('salto e próxima versão seguem o semver', () => {
  assert.equal(salto('v1.2.3', 'v2.0.0'), 'maior');
  assert.equal(salto('v1.2.3', 'v1.3.0'), 'menor');
  assert.equal(salto('v1.2.3', 'v1.2.4'), 'correcao');
  assert.equal(salto('v1.2.3', 'v1.2.3'), undefined);
  assert.equal(salto('v1.2.3', 'v1.1.9'), undefined);
  assert.equal(proxima('v1.2.3', 'maior'), 'v2.0.0');
  assert.equal(proxima('v1.2.3', 'menor'), 'v1.3.0');
  assert.equal(proxima('v1.2.3', 'correcao'), 'v1.2.4');
});

let m;
before(() => { m = criarModelo(); });
after(() => m.limpar());
const mudanca = (...args) => node([path.join(m.raiz, 'ferramentas/mudanca.mjs'), ...args], m.raiz);

test('--tag aceita a v0.2.0 (acrescentou token, salto menor)', () => {
  const r = mudanca('--tag', 'v0.2.0');
  assert.equal(r.status, 0, r.erro);
  assert.match(r.saida, /v0\.1\.0 → v0\.2\.0: menor/);
});

test('sem argumento compara a última tag com os tokens atuais e sugere a versão', () => {
  for (const tema of ['claro', 'escuro']) {
    editarJson(path.join(m.raiz, `tokens/semanticos/${tema}.json`), x => { delete x[EXTRA.split('.')[0]]; });
  }
  const r = mudanca();
  assert.equal(r.status, 0, r.erro);
  assert.match(r.saida, /desde v0\.2\.0: maior/);
  assert.match(r.saida, new RegExp(`removidos: ${EXTRA.replace('.', '\\.')}`));
  assert.match(r.saida, /próxima versão: v1\.0\.0/);
});

test('--tag recusa remover token numa correção', () => {
  m.gerar();
  m.git(['commit', '-q', '-am', `remove ${EXTRA}`]);
  m.git(['tag', 'v0.2.1']);
  const r = mudanca('--tag', 'v0.2.1');
  assert.equal(r.status, 1);
  assert.match(r.erro, /v0\.2\.0 → v0\.2\.1 é correção, mas a mudança pede maior/);
});

test('fora de um clone git (modelo baixado em zip) diz o que fazer, sem pilha do Node', () => {
  const solto = path.join(m.base, 'sem-git');
  fs.cpSync(m.raiz, solto, { recursive: true, filter: f => path.basename(f) !== '.git' });
  const r = node([path.join(solto, 'ferramentas/mudanca.mjs')], solto);
  assert.equal(r.status, 2);
  assert.match(r.erro, /clone git do modelo/);
  assert.doesNotMatch(r.erro, /at .*node:internal/);
});
