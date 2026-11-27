import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { carregar } from '../geradores/lib/carregar.mjs';
import { FONTES, COMMIT_DAS_FONTES, FAIXA_LATINA, fontesCss } from '../geradores/fontes.mjs';
import { urlDe, comandos, faltando, interpretador, ambienteDoFontTools, cacheDaMaquina, noCache } from '../ferramentas/vendorizar-fontes.mjs';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const id = carregar(RAIZ);
const VENDORIZAR = path.join(RAIZ, 'ferramentas/vendorizar-fontes.mjs');

test('a lista das fontes: quatro arquivos, pesos que existem nos tokens, licença por família e commit fixado', () => {
  assert.deepEqual(FONTES.map(f => f.arquivo), ['open-sans-400.woff2', 'open-sans-600.woff2', 'open-sans-700.woff2', 'source-code-pro.woff2']);
  const pesos = ['regular', 'semibold', 'bold'].map(p => id.valores.primitivos.get(`fonte.peso.${p}`));
  for (const f of FONTES.filter(x => !x.inteira)) {
    assert.ok(pesos.includes(f.peso), `${f.arquivo}: peso ${f.peso} fora de fonte.peso.*`);
    assert.equal(f.eixos.wght, f.peso, `${f.arquivo}: a instância é a do peso`);
  }
  for (const f of FONTES) assert.match(f.origem, /^ofl\/[a-z]+\/[A-Za-z]+\[[a-z,]+\]\.ttf$/);
  assert.deepEqual([...new Set(FONTES.map(f => f.licenca))], ['OFL-open-sans.txt', 'OFL-source-code-pro.txt']);
  assert.match(COMMIT_DAS_FONTES, /^[0-9a-f]{40}$/);
  assert.match(FAIXA_LATINA, /^U\+0000-00FF,/);
});

// A OFL da Source Code Pro reserva o nome "Source": versão modificada (instância, subconjunto) não pode usá-lo
// (OFL-FAQ 2.6 a 2.8). Por isso ela vai inteira, a fonte variável do google/fonts só convertida para WOFF2.
test('a monoespaçada vai inteira: sem instância, sem subconjunto, com a faixa do eixo wght', () => {
  const inteiras = FONTES.filter(f => f.inteira);
  assert.deepEqual(inteiras.map(f => f.familia), ['Source Code Pro']);
  const [mono] = inteiras;
  assert.equal(mono.eixos, null, 'sem instância');
  assert.deepEqual(mono.faixa, [200, 900]);
  for (const p of ['regular', 'semibold', 'bold']) {
    const peso = id.valores.primitivos.get(`fonte.peso.${p}`);
    assert.ok(peso >= mono.faixa[0] && peso <= mono.faixa[1], `fonte.peso.${p} (${peso}) dentro da faixa`);
  }
  assert.ok(FONTES.filter(f => f.familia === 'Open Sans').every(f => !f.inteira), 'a Open Sans, sem nome reservado, segue em subconjunto');
});

test('fontes.css: um @font-face por fonte, com a família do primeiro nome de cada pilha e o caminho relativo', () => {
  const css = fontesCss(id);
  const blocos = css.match(/@font-face \{[^}]*\}/g);
  assert.equal(blocos.length, 4);
  const base = id.valores.primitivos.get('fonte.familia.base')[0];
  const mono = id.valores.primitivos.get('fonte.familia.mono')[0];
  assert.equal(mono, 'Source Code Pro', 'a mono começa pela Source Code Pro');
  for (const f of FONTES) {
    const bloco = blocos.find(b => b.includes(`url('./fontes/${f.arquivo}')`));
    assert.ok(bloco, f.arquivo);
    assert.match(bloco, new RegExp(`font-family: '${f.familia === base ? base : mono}';`));
    assert.match(bloco, /font-style: normal;/);
    assert.match(bloco, /font-display: swap;/);
    if (f.inteira) {
      assert.match(bloco, new RegExp(`font-weight: ${f.faixa[0]} ${f.faixa[1]};`), `${f.arquivo}: a faixa do eixo`);
      assert.doesNotMatch(bloco, /unicode-range/, `${f.arquivo}: a fonte inteira não se restringe à faixa latina`);
    } else {
      assert.match(bloco, new RegExp(`font-weight: ${f.peso};`));
      assert.ok(bloco.includes(`unicode-range: ${FAIXA_LATINA};`));
    }
  }
  assert.ok(css.includes("font-weight: 200 900;\n  font-display: swap;\n  src: url('./fontes/source-code-pro.woff2') format('woff2');"));
  assert.ok(css.endsWith('\n'));
});

test('fontes.css recusa quando uma fonte da lista não é o primeiro nome de nenhuma pilha', () => {
  const trocado = { ...id, valores: { ...id.valores, primitivos: new Map(id.valores.primitivos) } };
  trocado.valores.primitivos.set('fonte.familia.mono', ['Outra Mono', 'monospace']);
  assert.throws(() => fontesCss(trocado), /Source Code Pro.*fonte\.familia\.mono/s);
});

test('vendorizar: URL com colchetes codificados, comandos do instancer e do subconjunto', () => {
  assert.equal(urlDe('ofl/opensans/OpenSans[wdth,wght].ttf', 'abc'),
    'https://raw.githubusercontent.com/google/fonts/abc/ofl/opensans/OpenSans%5Bwdth,wght%5D.ttf');
  const f = FONTES.find(x => x.arquivo === 'open-sans-700.woff2');
  const [instancia, subconjunto] = comandos(f, '/c/OpenSans.ttf', '/s/open-sans-700.woff2', '/c/open-sans-700.ttf');
  assert.deepEqual(instancia.slice(0, 4), ['python3', '-m', 'fontTools.varLib.instancer', '/c/OpenSans.ttf']);
  assert.ok(instancia.includes('wght=700') && instancia.includes('wdth=100'));
  assert.deepEqual(subconjunto.slice(0, 4), ['python3', '-m', 'fontTools.subset', '/c/open-sans-700.ttf']);
  for (const opcao of ['--flavor=woff2', `--unicodes=${FAIXA_LATINA}`, '--layout-features=*', '--output-file=/s/open-sans-700.woff2']) {
    assert.ok(subconjunto.includes(opcao), opcao);
  }
});

test('vendorizar: a monoespaçada só passa para WOFF2, sem instância, sem subconjunto e sem transformar o glyf', () => {
  const mono = FONTES.find(x => x.inteira);
  const argvs = comandos(mono, '/c/SourceCodePro.ttf', '/s/source-code-pro.woff2', '/c/nao-usado.ttf');
  assert.deepEqual(argvs, [['python3', '-m', 'fontTools.ttLib.woff2', 'compress', '--no-glyf-transform', '-o', '/s/source-code-pro.woff2', '/c/SourceCodePro.ttf']]);
  assert.ok(argvs.flat().every(a => !/instancer|subset/.test(a)));
});

test('vendorizar: o interpretador é o que existe no PATH (python3, python ou py), e os comandos o usam', () => {
  const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'python-'));
  try {
    const criar = nome => fs.writeFileSync(path.join(pasta, nome), '', { mode: 0o755 });
    assert.equal(interpretador(pasta), null);
    criar('py');
    assert.equal(interpretador(pasta), 'py');
    criar('python');
    assert.equal(interpretador(pasta), 'python');
    criar('python3');
    assert.equal(interpretador(pasta), 'python3');
  } finally {
    fs.rmSync(pasta, { recursive: true, force: true });
  }
  const f = FONTES.find(x => x.arquivo === 'open-sans-700.woff2');
  for (const argv of comandos(f, '/c/OpenSans.ttf', '/s/open-sans-700.woff2', '/c/open-sans-700.ttf', 'py')) assert.equal(argv[0], 'py');
});

test('vendorizar com só "python" no PATH: é ele que confere os módulos, e a mensagem diz o nome dele', { skip: process.platform === 'win32' && 'script de shell' }, () => {
  const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'python-'));
  try {
    fs.writeFileSync(path.join(pasta, 'python'), '#!/bin/sh\necho "python falso: $*" >&2\nexit 1\n', { mode: 0o755 });
    const r = spawnSync(process.execPath, [VENDORIZAR, '--saida', path.join(pasta, 'saida')], { encoding: 'utf8', env: { PATH: pasta } });
    assert.equal(r.status, 2, r.stderr);
    assert.match(r.stderr, /o python não tem o fontTools com o brotli \(python falso: -c import fontTools/);
  } finally {
    fs.rmSync(pasta, { recursive: true, force: true });
  }
});

test('vendorizar sem python3 no PATH: diz o que instalar e sai com 2, sem pilha do Node', () => {
  const ausentes = faltando('');
  assert.deepEqual(ausentes.map(a => a.ferramenta), ['python3']);
  assert.match(ausentes[0].instalar, /pacman/);
  assert.match(ausentes[0].instalar, /apt/);
  assert.match(ausentes[0].instalar, /brew/);
  const r = spawnSync(process.execPath, [VENDORIZAR, '--saida', path.join(RAIZ, 'nao-existe')], { encoding: 'utf8', env: { PATH: '' } });
  assert.equal(r.status, 2, r.stderr);
  assert.match(r.stderr, /python3/);
  assert.match(r.stderr, /Faça: /);
  assert.doesNotMatch(r.stderr, /\n\s+at /);
});

test('vendorizar: a data gravada pelo fontTools é fixa, para o WOFF2 sair igual a cada rodada', () => {
  assert.equal(ambienteDoFontTools({ PATH: '/x' }).SOURCE_DATE_EPOCH, '1795737600');
  assert.equal(ambienteDoFontTools({ PATH: '/x' }).PATH, '/x');
});

// A prova de que a monoespaçada não foi modificada: descomprimir o WOFF2 e comparar cada tabela com o TTF de origem do
// cache. O WOFF2 tem três diferenças que a conversão exige e que não mudam o que a fonte faz: o DSIG vazio (sem
// assinatura nenhuma) cai, porque todo codificador WOFF2 o tira; a tabela head ganha o bit 11 de flags ("lossless",
// convertida) e o checkSumAdjustment recalculado, sem o DSIG. Sem o fontTools ou sem o cache, pula.
const COMPARAR = `
import json, struct, sys
from fontTools.ttLib import TTFont
orig, conv = TTFont(sys.argv[1]), TTFont(sys.argv[2])
o, c = orig.reader, conv.reader
ho, hc = bytes(o["head"]), bytes(c["head"])
flags = lambda h: struct.unpack(">H", h[16:18])[0]
print(json.dumps({
  "flavor": conv.flavor,
  "faltam": sorted(set(o.keys()) - set(c.keys())),
  "sobram": sorted(set(c.keys()) - set(o.keys())),
  "diferentes": sorted(t for t in o.keys() if t in c.keys() and t != "head" and o[t] != c[t]),
  "headFora": ho[:8] + ho[12:16] + ho[18:] == hc[:8] + hc[12:16] + hc[18:],
  "flagsOrig": flags(ho), "flagsConv": flags(hc),
  "assinaturas": orig["DSIG"].usNumSigs if "DSIG" in orig else None,
  "transformacoes": {t: c.tables[t].transformVersion for t in ("glyf", "loca", "hmtx")},
  "glifos": [orig["maxp"].numGlyphs, conv["maxp"].numGlyphs],
  "eixos": [[a.axisTag, a.minValue, a.defaultValue, a.maxValue] for a in conv["fvar"].axes],
}))
`;

test('a monoespaçada de dist/fontes é a fonte de origem sem modificação: cada tabela igual, byte a byte', t => {
  const mono = FONTES.find(x => x.inteira);
  const origem = noCache(cacheDaMaquina(), mono.origem);
  if (!fs.existsSync(origem)) return t.skip(`sem ${origem}: rode node ferramentas/vendorizar-fontes.mjs`);
  const python = interpretador();
  if (!python || spawnSync(python, ['-c', 'import fontTools.ttLib.woff2, brotli']).status !== 0) {
    return t.skip('sem Python com o fontTools e o brotli: rode este teste numa máquina com a ferramenta');
  }
  const r = spawnSync(python, ['-I', '-c', COMPARAR, origem, path.join(RAIZ, 'dist/fontes', mono.arquivo)], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  const v = JSON.parse(r.stdout);
  assert.equal(v.flavor, 'woff2');
  assert.deepEqual(v.diferentes, [], 'toda tabela, fora a head, com os mesmos bytes');
  assert.deepEqual(v.sobram, []);
  assert.deepEqual(v.faltam, v.assinaturas === 0 ? ['DSIG'] : [], 'só o DSIG vazio cai');
  assert.ok(v.headFora, 'head igual, fora o checkSumAdjustment e as flags');
  assert.equal(v.flagsConv, v.flagsOrig | (1 << 11), 'flags: só o bit 11 (convertida sem perda)');
  assert.deepEqual(v.transformacoes, { glyf: 3, loca: 3, hmtx: 0 }, 'glyf e loca guardados como estão (transformação nula)');
  assert.equal(v.glifos[0], v.glifos[1]);
  assert.deepEqual(v.eixos.map(([eixo, min, , max]) => [eixo, min, max]), [['wght', ...mono.faixa]], 'a faixa de FONTES é a do fvar');
});
