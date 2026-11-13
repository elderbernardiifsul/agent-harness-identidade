import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { carregar } from '../geradores/lib/carregar.mjs';
import { gerarTudo } from '../geradores/lib/gerar.mjs';
import { emCss } from '../geradores/lib/formato.mjs';
import { ehAlias, nomeCss } from '../geradores/lib/tokens.mjs';

// Estes testes valem para qualquer identidade: conferem a forma da saída a partir dos tokens
// do repositório, sem valores fixos do exemplo, para continuarem verdes depois da troca.
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const id = carregar(RAIZ);
const arquivos = gerarTudo(id);
const gerar = (...args) => spawnSync(process.execPath, [path.join(RAIZ, 'geradores/gerar.mjs'), ...args], { cwd: RAIZ, encoding: 'utf8' });
const json = JSON.parse(arquivos['identidade.json']);

test('gera os quatro arquivos e é determinístico', () => {
  assert.deepEqual(Object.keys(arquivos).sort(), ['amostra.html', 'identidade.css', 'identidade.json', 'identidade.mjs']);
  assert.deepEqual(gerarTudo(carregar(RAIZ)), arquivos);
  for (const [nome, conteudo] of Object.entries(arquivos)) {
    assert.ok(!conteudo.includes(RAIZ), `${nome} não pode ter caminho absoluto`);
    assert.ok(conteudo.endsWith('\n'), `${nome} termina com quebra de linha`);
  }
});

test('formato CSS de cada tipo: cor, dimensão, família, peso, número e sombra', () => {
  assert.equal(emCss('color', '#2f9e41'), '#2f9e41');
  assert.equal(emCss('dimension', { value: 1, unit: 'rem' }), '1rem');
  assert.equal(emCss('fontFamily', ['Open Sans', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif']), '"Open Sans", system-ui, -apple-system, "Segoe UI", sans-serif');
  assert.equal(emCss('fontFamily', 'Inter'), 'Inter');
  assert.equal(emCss('fontWeight', 700), 700);
  assert.equal(emCss('number', 1.5), 1.5);
  const px = value => ({ value, unit: 'px' });
  assert.equal(emCss('shadow', [
    { color: '#0000001a', offsetX: px(0), offsetY: px(4), blur: px(8), spread: px(-2) },
    { color: '#0000000f', offsetX: px(0), offsetY: px(2), blur: px(4), spread: px(-2), inset: true },
  ]), '0px 4px 8px -2px #0000001a, inset 0px 2px 4px -2px #0000000f');
});

test('CSS: primitivos e tema claro no :root, escuro por preferência e por data-tema, alias como var()', () => {
  const css = arquivos['identidade.css'];
  assert.match(css, /Não edite à mão/);
  assert.match(css, /color-scheme: light dark;/);
  const bloco = re => { const m = css.match(re); assert.ok(m, `bloco ${re} no CSS`); return m[1]; };
  const raiz = bloco(/^:root \{([^}]*)\}/m);
  const escuroPreferido = bloco(/@media \(prefers-color-scheme: dark\) \{\s*:root:not\(\[data-tema="claro"\]\) \{([^}]*)\}/);
  const escuroForcado = bloco(/:root\[data-tema="escuro"\] \{([^}]*)\}/);
  const linha = (t, resolvido) => `${nomeCss(t.nome)}: ${ehAlias(t.valor) ? `var(${nomeCss(t.valor.slice(1, -1))})` : resolvido};`;
  for (const t of id.primitivos.values()) assert.ok(raiz.includes(linha(t, json.primitivos[t.nome])), `:root sem ${t.nome}`);
  for (const t of id.temas.claro.values()) assert.ok(raiz.includes(linha(t, json.temas.claro[t.nome])), `:root sem ${t.nome} (claro)`);
  for (const t of id.temas.escuro.values()) {
    for (const b of [escuroPreferido, escuroForcado]) assert.ok(b.includes(linha(t, json.temas.escuro[t.nome])), `tema escuro sem ${t.nome}`);
  }
});

test('JSON e módulo JS: planos, resolvidos e iguais entre si', async () => {
  assert.equal(json.nome, id.config.nome);
  assert.deepEqual(Object.keys(json.primitivos), [...id.primitivos.keys()]);
  for (const tema of ['claro', 'escuro']) {
    assert.deepEqual(Object.keys(json.temas[tema]), [...id.temas[tema].keys()]);
    for (const [nome, v] of Object.entries(json.temas[tema])) assert.ok(!String(v).includes('{'), `${tema}: ${nome} resolvido`);
  }
  for (const t of id.primitivos.values()) if (t.tipo === 'color') assert.equal(json.primitivos[t.nome], id.valores.primitivos.get(t.nome));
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
  for (const nome of id.primitivos.keys()) {
    if (id.primitivos.get(nome).tipo === 'color' || nome.startsWith('fonte.tamanho.')) assert.ok(html.includes(nome), `amostra sem ${nome}`);
  }
  assert.match(html, /class="botao botao-primario"/);
  assert.match(html, /estado-erro/);
  for (const p of id.pares) assert.ok(html.includes(`${p.texto}</code> sobre <code>${p.fundo}`), `tabela de contraste sem ${p.texto} sobre ${p.fundo}`);
  assert.ok(!/<img|\.svg|\.png/.test(html), 'a amostra não traz marca nem imagem');
});

test('dist/ está em dia com tokens/ (rode npm run gerar se falhar)', () => {
  const noDisco = fs.readdirSync(path.join(RAIZ, 'dist')).sort();
  assert.deepEqual(noDisco, Object.keys(arquivos).sort(), 'arquivos de dist/');
  const desatualizados = Object.entries(arquivos)
    .filter(([nome, conteudo]) => fs.readFileSync(path.join(RAIZ, 'dist', nome), 'utf8') !== conteudo)
    .map(([nome]) => `dist/${nome}`);
  // sem comparar o texto inteiro no assert: a amostra tem dezenas de KB e esconderia a mensagem
  assert.deepEqual(desatualizados, [], `${desatualizados.join(', ')} fora de dia com tokens/: rode npm run gerar`);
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
