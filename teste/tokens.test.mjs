// Confere os tokens do repositório: esquema, alias, temas, nomes e contraste.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { carregar } from '../geradores/lib/carregar.mjs';
import { contraste } from '../geradores/lib/cor.mjs';
import { nomeCss } from '../geradores/lib/tokens.mjs';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const id = carregar(RAIZ);

test('contraste segue a fórmula da WCAG 2.x', () => {
  assert.equal(contraste('#000000', '#ffffff'), 21);
  assert.equal(contraste('#ffffff', '#ffffff'), 1);
  assert.equal(contraste('#ffffff', '#767676').toFixed(2), '4.54');
});

test('os tokens do repositório carregam sem erro (esquema, alias resolvidos, sem ciclo)', () => {
  assert.deepEqual(id.erros, []);
  assert.ok(id.primitivos.size > 0);
  for (const tema of ['claro', 'escuro']) {
    assert.equal(id.valores[tema].size, id.temas[tema].size, `tema ${tema}: todo semântico resolvido`);
  }
});

test('os dois temas têm exatamente os mesmos nomes', () => {
  assert.deepEqual([...id.temas.claro.keys()].sort(), [...id.temas.escuro.keys()].sort());
});

test('nomes CSS não colidem entre primitivos e semânticos', () => {
  const vistos = new Map();
  for (const nome of [...id.primitivos.keys(), ...id.temas.claro.keys()]) {
    const css = nomeCss(nome);
    assert.ok(!vistos.has(css), `${nome} e ${vistos.get(css)} viram ${css}`);
    vistos.set(css, nome);
  }
});

test('todo token de texto aparece em pelo menos um par de contraste', () => {
  const comPar = new Set(id.pares.map(p => p.texto));
  const deTexto = [...id.temas.claro.keys()].filter(n => n.split('.').includes('texto'));
  assert.ok(deTexto.length > 0);
  for (const n of deTexto) assert.ok(comPar.has(n), `${n} não está em tokens/pares-de-contraste.json`);
});

for (const tema of ['claro', 'escuro']) {
  test(`contraste WCAG AA dos pares no tema ${tema}`, () => {
    const falhas = [];
    for (const p of id.pares) {
      const r = contraste(id.valores[tema].get(p.texto), id.valores[tema].get(p.fundo));
      if (r < p.minimo) falhas.push(`${p.texto} sobre ${p.fundo}: ${r.toFixed(2)} < ${p.minimo}`);
    }
    assert.ok(falhas.length === 0, `contraste abaixo do mínimo no tema ${tema}:\n  ${falhas.join('\n  ')}\n`
      + `troque o alvo do alias em tokens/semanticos/${tema}.json por um tom mais distante (não baixe o mínimo)`);
  });
}

test('carregar aponta o arquivo com JSON quebrado, tema faltando e par com token inexistente', () => {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'identidade-'));
  try {
    fs.mkdirSync(path.join(raiz, 'tokens/primitivos'), { recursive: true });
    fs.mkdirSync(path.join(raiz, 'tokens/semanticos'), { recursive: true });
    fs.writeFileSync(path.join(raiz, 'tokens/primitivos/cor.json'), '{ "cor": ');
    fs.writeFileSync(path.join(raiz, 'tokens/semanticos/claro.json'), JSON.stringify({ fundo: { $type: 'color', base: { $value: '#ffffff' } } }));
    fs.writeFileSync(path.join(raiz, 'tokens/pares-de-contraste.json'), JSON.stringify({ pares: [{ texto: 'texto.x', fundo: 'fundo.base' }] }));
    fs.writeFileSync(path.join(raiz, 'identidade.config.json'), JSON.stringify({ nome: 'T' }));
    const r = carregar(raiz);
    const texto = r.erros.join('\n');
    assert.match(texto, /tokens\/primitivos\/cor\.json: JSON inválido/);
    assert.match(texto, /tokens\/semanticos\/escuro\.json: tema obrigatório não encontrado/);
    assert.match(texto, /par de contraste: texto\.x não existe no tema claro/);
  } finally {
    fs.rmSync(raiz, { recursive: true, force: true });
  }
});

test('semântico com o mesmo nome de um primitivo é erro', () => {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'identidade-'));
  try {
    fs.mkdirSync(path.join(raiz, 'tokens/primitivos'), { recursive: true });
    fs.mkdirSync(path.join(raiz, 'tokens/semanticos'), { recursive: true });
    const cor = { cor: { $type: 'color', preto: { $value: '#000000' } } };
    fs.writeFileSync(path.join(raiz, 'tokens/primitivos/cor.json'), JSON.stringify(cor));
    for (const t of ['claro', 'escuro']) fs.writeFileSync(path.join(raiz, `tokens/semanticos/${t}.json`), JSON.stringify(cor));
    fs.writeFileSync(path.join(raiz, 'tokens/pares-de-contraste.json'), JSON.stringify({ pares: [] }));
    fs.writeFileSync(path.join(raiz, 'identidade.config.json'), JSON.stringify({ nome: 'T' }));
    assert.match(carregar(raiz).erros.join('\n'), /claro\.json: cor\.preto: já existe nos primitivos/);
  } finally {
    fs.rmSync(raiz, { recursive: true, force: true });
  }
});

test('nomes que viram a mesma variável CSS são erro no carregamento (o gerador recusa)', () => {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'identidade-'));
  try {
    fs.mkdirSync(path.join(raiz, 'tokens/primitivos'), { recursive: true });
    fs.mkdirSync(path.join(raiz, 'tokens/semanticos'), { recursive: true });
    fs.writeFileSync(path.join(raiz, 'tokens/primitivos/cor.json'), JSON.stringify({
      cor: { $type: 'color', 'x-y': { $value: '#000000' }, x: { y: { $value: '#ffffff' } } },
    }));
    for (const t of ['claro', 'escuro']) {
      fs.writeFileSync(path.join(raiz, `tokens/semanticos/${t}.json`), JSON.stringify({ 'cor-x': { y: { $type: 'color', $value: '{cor.x.y}' } } }));
    }
    fs.writeFileSync(path.join(raiz, 'tokens/pares-de-contraste.json'), JSON.stringify({ pares: [] }));
    fs.writeFileSync(path.join(raiz, 'identidade.config.json'), JSON.stringify({ nome: 'T' }));
    const texto = carregar(raiz).erros.join('\n');
    assert.match(texto, /cor\.x\.y: vira --cor-x-y, como cor\.x-y/);
    assert.match(texto, /claro\.json: cor-x\.y: vira --cor-x-y, como cor\.x-y/);
  } finally {
    fs.rmSync(raiz, { recursive: true, force: true });
  }
});
