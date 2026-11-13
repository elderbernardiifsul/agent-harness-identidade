// Ponta a ponta: uma aplicação fictícia "loja" consome o modelo por tag.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { criarModelo, node, editarJson } from './apoio/modelo.mjs';

let m;
before(() => { m = criarModelo(); });
after(() => m.limpar());

const instalar = (...args) => node([path.join(m.raiz, 'ferramentas/instalar.mjs'), ...args], m.app);
const trava = () => JSON.parse(fs.readFileSync(path.join(m.app, 'identidade.trava.json'), 'utf8'));
const sha = f => 'sha256-' + crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const arq = nome => path.join(m.app, 'identidade', nome);

test('instala a v0.1.0 a partir da aplicação, com trava de versão, commit e hash', () => {
  const r = instalar('.', '--versao', 'v0.1.0');
  assert.equal(r.status, 0, r.erro);
  assert.match(r.saida, /v0\.1\.0/);
  const t = trava();
  assert.equal(t.versao, 'v0.1.0');
  assert.equal(t.commit, m.git(['rev-parse', 'v0.1.0^{commit}']).trim());
  assert.equal(t.destino, 'identidade');
  assert.deepEqual(Object.keys(t.arquivos), ['amostra.html', 'identidade.css', 'identidade.json', 'identidade.mjs']);
  for (const [nome, h] of Object.entries(t.arquivos)) assert.equal(sha(arq(nome)), h);
  assert.equal(fs.readFileSync(arq('identidade.css'), 'utf8'), m.git(['show', 'v0.1.0:dist/identidade.css']));
  assert.ok(!fs.readFileSync(arq('identidade.css'), 'utf8').includes('--fundo-destaque'));
});

test('--conferir passa com a aplicação em dia e com a versão esperada', () => {
  const r = instalar('--conferir', '--versao', 'v0.1.0');
  assert.equal(r.status, 0, r.erro);
  assert.match(r.saida, /em dia/);
});

test('--conferir falha com arquivo alterado à mão, apagado ou sobrando', () => {
  const original = fs.readFileSync(arq('identidade.css'));
  fs.appendFileSync(arq('identidade.css'), ':root { --cor-verde-500: red; }\n');
  fs.rmSync(arq('identidade.mjs'));
  fs.writeFileSync(arq('meu.css'), 'x');
  const r = instalar('--conferir');
  assert.equal(r.status, 1);
  assert.match(r.erro, /identidade\.css: alterado à mão/);
  assert.match(r.erro, /identidade\.mjs: falta/);
  assert.match(r.erro, /meu\.css: não veio da identidade/);
  fs.writeFileSync(arq('identidade.css'), original);
  fs.rmSync(arq('meu.css'));
});

test('atualizar recusa sobrescrever arquivo alterado à mão, a não ser com --forcar', () => {
  // identidade.mjs ainda falta do teste anterior
  let r = instalar('.', '--versao', 'v0.2.0');
  assert.equal(r.status, 1);
  assert.match(r.erro, /identidade\.mjs: falta/);
  assert.match(r.erro, /--forcar/);
  assert.equal(trava().versao, 'v0.1.0');
  r = instalar('.', '--versao', 'v0.2.0', '--forcar');
  assert.equal(r.status, 0, r.erro);
  assert.equal(trava().versao, 'v0.2.0');
  assert.match(fs.readFileSync(arq('identidade.css'), 'utf8'), /--fundo-destaque/);
  assert.equal(instalar('--conferir').status, 0);
});

test('--conferir falha quando a trava foi mexida para outra versão ou espera outra versão', () => {
  let r = instalar('--conferir', '--versao', 'v0.1.0');
  assert.equal(r.status, 1);
  assert.match(r.erro, /travada em v0\.2\.0, esperada v0\.1\.0/);

  const antes = fs.readFileSync(path.join(m.app, 'identidade.trava.json'), 'utf8');
  editarJson(path.join(m.app, 'identidade.trava.json'), t => { t.versao = 'v0.1.0'; });
  r = instalar('--conferir');
  assert.equal(r.status, 1);
  assert.match(r.erro, /não corresponde à tag v0\.1\.0/);
  fs.writeFileSync(path.join(m.app, 'identidade.trava.json'), antes);
});

test('versão inexistente lista as tags; versão mal escrita e destino fora da aplicação são recusados', () => {
  let r = instalar('.', '--versao', 'v9.9.9');
  assert.equal(r.status, 1);
  assert.match(r.erro, /v9\.9\.9 não existe.*v0\.1\.0, v0\.2\.0/s);
  r = instalar('.', '--versao', '1.0');
  assert.equal(r.status, 2);
  assert.match(r.erro, /vMAIOR\.MENOR\.CORRECAO/);
  r = instalar('.', '--versao', 'v0.1.0', '--destino', '../fora');
  assert.equal(r.status, 2);
  assert.match(r.erro, /dentro da aplicação/);
  r = instalar('.');
  assert.equal(r.status, 2);
});

test('sem trava, --conferir falha e diz como instalar', () => {
  const outra = path.join(m.base, 'outra');
  fs.mkdirSync(outra);
  const r = node([path.join(m.raiz, 'ferramentas/instalar.mjs'), outra, '--conferir'], m.base);
  assert.equal(r.status, 1);
  assert.match(r.erro, /sem identidade\.trava\.json/);
});

test('origem por URL do git: clona a tag, grava a origem na trava e confere por ela', () => {
  const app2 = path.join(m.base, 'loja-url');
  fs.mkdirSync(app2);
  const url = pathToFileURL(m.raiz).href;
  // roda uma cópia do instalador fora do modelo, como na CI da aplicação
  const copia = path.join(m.base, 'instalar.mjs');
  fs.copyFileSync(path.join(m.raiz, 'ferramentas/instalar.mjs'), copia);
  let r = node([copia, app2, '--versao', 'v0.1.0', '--origem', url, '--destino', 'estilo/marca'], m.base);
  assert.equal(r.status, 0, r.erro);
  const t = JSON.parse(fs.readFileSync(path.join(app2, 'identidade.trava.json'), 'utf8'));
  assert.equal(t.origem, url);
  assert.equal(t.destino, 'estilo/marca');
  assert.ok(fs.existsSync(path.join(app2, 'estilo/marca/identidade.css')));
  r = node([copia, app2, '--conferir'], m.base);
  assert.equal(r.status, 0, r.erro);
});
