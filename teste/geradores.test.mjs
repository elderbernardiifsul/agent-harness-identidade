import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { carregar } from '../geradores/lib/carregar.mjs';
import { gerarTudo } from '../geradores/lib/gerar.mjs';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const id = carregar(RAIZ);
const arquivos = gerarTudo(id);
const gerar = (...args) => spawnSync(process.execPath, [path.join(RAIZ, 'geradores/gerar.mjs'), ...args], { cwd: RAIZ, encoding: 'utf8' });

test('gera os quatro arquivos e é determinístico', () => {
  assert.deepEqual(Object.keys(arquivos).sort(), ['amostra.html', 'identidade.css', 'identidade.json', 'identidade.mjs']);
  assert.deepEqual(gerarTudo(carregar(RAIZ)), arquivos);
  for (const [nome, conteudo] of Object.entries(arquivos)) {
    assert.ok(!conteudo.includes(RAIZ), `${nome} não pode ter caminho absoluto`);
    assert.ok(conteudo.endsWith('\n'), `${nome} termina com quebra de linha`);
  }
});

test('CSS: primitivos e tema claro no :root, escuro por preferência e por data-tema, alias como var()', () => {
  const css = arquivos['identidade.css'];
  assert.match(css, /Não edite à mão/);
  assert.match(css, /:root \{[^}]*--cor-verde-500: #2f9e41;/);
  assert.match(css, /--fundo-base: var\(--cor-cinza-50\);/);
  assert.match(css, /--fonte-familia-base: "Open Sans", system-ui, -apple-system, "Segoe UI"/);
  assert.match(css, /--espaco-4: 1rem;/);
  assert.match(css, /--sombra-media: 0px 4px 8px -2px #0000001a, 0px 2px 4px -2px #0000000f;/);
  assert.match(css, /@media \(prefers-color-scheme: dark\) \{\s*:root:not\(\[data-tema="claro"\]\) \{[^}]*--fundo-base: var\(--cor-cinza-950\);/);
  assert.match(css, /:root\[data-tema="escuro"\] \{[^}]*--fundo-base: var\(--cor-cinza-950\);/);
  assert.match(css, /color-scheme: light dark;/);
});

test('JSON e módulo JS: planos, resolvidos e iguais entre si', async () => {
  const json = JSON.parse(arquivos['identidade.json']);
  assert.equal(json.nome, 'IFSul');
  assert.equal(json.primitivos['cor.verde.500'], '#2f9e41');
  assert.equal(json.primitivos['fonte.tamanho.300'], '1rem');
  assert.equal(json.primitivos['fonte.peso.bold'], 700);
  assert.equal(json.temas.claro['acao.primaria.fundo'], '#1f682b');
  assert.equal(json.temas.escuro['fundo.base'], '#111312');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'identidade-'));
  try {
    fs.writeFileSync(path.join(tmp, 'identidade.mjs'), arquivos['identidade.mjs']);
    const mod = await import(pathToFileURL(path.join(tmp, 'identidade.mjs')).href);
    assert.deepEqual({ nome: mod.nome, primitivos: mod.primitivos, temas: mod.temas }, { nome: json.nome, primitivos: json.primitivos, temas: json.temas });
    assert.deepEqual(mod.default.temas, json.temas);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('amostra: usa o CSS gerado, mostra paleta, tipos, componentes e contraste', () => {
  const html = arquivos['amostra.html'];
  assert.match(html, /<html lang="pt-BR">/);
  assert.match(html, /<link rel="stylesheet" href="identidade\.css">/);
  for (const nome of id.primitivos.keys()) if (nome.startsWith('cor.')) assert.ok(html.includes(nome), `paleta sem ${nome}`);
  assert.match(html, /fonte\.tamanho\.700/);
  assert.match(html, /class="botao botao-primario"/);
  assert.match(html, /estado-erro/);
  assert.match(html, /texto\.principal<\/code> sobre <code>fundo\.base/);
  assert.ok(!/<img|\.svg|\.png/.test(html), 'a amostra não traz marca nem imagem');
});

test('dist/ está em dia com tokens/ (rode npm run gerar se falhar)', () => {
  const noDisco = fs.readdirSync(path.join(RAIZ, 'dist')).sort();
  assert.deepEqual(noDisco, Object.keys(arquivos).sort(), 'arquivos de dist/');
  for (const [nome, conteudo] of Object.entries(arquivos)) {
    assert.equal(fs.readFileSync(path.join(RAIZ, 'dist', nome), 'utf8'), conteudo, `dist/${nome} desatualizado`);
  }
  const r = gerar('--conferir');
  assert.equal(r.status, 0, r.stderr);
});

test('gerar --saida escreve noutra pasta; --conferir falha e diz o arquivo quando diverge', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'identidade-'));
  try {
    let r = gerar('--saida', tmp);
    assert.equal(r.status, 0, r.stderr);
    fs.appendFileSync(path.join(tmp, 'identidade.css'), '/* à mão */\n');
    fs.writeFileSync(path.join(tmp, 'sobra.txt'), 'x');
    r = gerar('--saida', tmp, '--conferir');
    assert.equal(r.status, 1);
    assert.match(r.stderr, /identidade\.css: diferente/);
    assert.match(r.stderr, /sobra\.txt: não é gerado/);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
