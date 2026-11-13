#!/usr/bin/env node
// Gera dist/ a partir de tokens/.
//   node geradores/gerar.mjs                 escreve em dist/
//   node geradores/gerar.mjs --saida <pasta> escreve noutra pasta
//   node geradores/gerar.mjs --conferir      não escreve; sai com 1 se a pasta não corresponde aos tokens
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { fileURLToPath } from 'node:url';
import { carregar } from './lib/carregar.mjs';
import { gerarTudo } from './lib/gerar.mjs';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

let opcoes;
try {
  opcoes = parseArgs({ options: { saida: { type: 'string' }, conferir: { type: 'boolean' }, help: { type: 'boolean', short: 'h' } } }).values;
} catch (e) {
  console.error(e.message);
  process.exit(2);
}
if (opcoes.help) {
  console.log('uso: node geradores/gerar.mjs [--saida <pasta>] [--conferir]');
  process.exit(0);
}

const id = carregar(RAIZ);
if (id.erros.length > 0) {
  console.error('tokens com erro:\n  ' + id.erros.join('\n  '));
  process.exit(2);
}
const arquivos = gerarTudo(id);
const saida = path.resolve(opcoes.saida ?? path.join(RAIZ, 'dist'));
const rotulo = path.relative(process.cwd(), saida) || '.';

if (opcoes.conferir) {
  const problemas = [];
  for (const [nome, conteudo] of Object.entries(arquivos)) {
    const alvo = path.join(saida, nome);
    if (!fs.existsSync(alvo)) problemas.push(`${nome}: falta`);
    else if (fs.readFileSync(alvo, 'utf8') !== conteudo) problemas.push(`${nome}: diferente do que os tokens geram`);
  }
  if (fs.existsSync(saida)) {
    for (const nome of fs.readdirSync(saida)) if (!Object.hasOwn(arquivos, nome)) problemas.push(`${nome}: não é gerado (apague)`);
  }
  if (problemas.length > 0) {
    console.error(`${rotulo} fora de dia com tokens/ (rode npm run gerar):\n  ${problemas.join('\n  ')}`);
    process.exit(1);
  }
  console.log(`${rotulo} em dia com tokens/ (${Object.keys(arquivos).length} arquivos).`);
  process.exit(0);
}

fs.mkdirSync(saida, { recursive: true });
for (const [nome, conteudo] of Object.entries(arquivos)) fs.writeFileSync(path.join(saida, nome), conteudo);
console.log(`gerados em ${rotulo}: ${Object.keys(arquivos).join(', ')}`);
