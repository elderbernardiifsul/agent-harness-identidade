#!/usr/bin/env node
// Vendoriza as fontes da identidade: baixa do github.com/google/fonts, num commit fixado, as fontes variáveis da
// lista (geradores/fontes.mjs). Da Open Sans, tira a instância estática de cada peso e faz o subconjunto latino em
// WOFF2. A Source Code Pro vai inteira, só convertida para WOFF2 sem perda (o nome reservado "Source" não vale para
// versão modificada; docs/fontes.md). Copia as licenças OFL. Ferramenta de sistema, opcional: precisa do Python 3
// (python3, python ou py) com o fontTools e o brotli.
//   node ferramentas/vendorizar-fontes.mjs                 escreve em dist/fontes/
//   node ferramentas/vendorizar-fontes.mjs --saida <pasta> escreve noutra pasta
//   node ferramentas/vendorizar-fontes.mjs --cache <pasta> guarda os downloads noutra pasta
//
// A dor: fonte baixada de "main" muda sem aviso, e outra máquina gera outro arquivo. Aqui o commit é fixo e o
// download fica num cache; refazer dá as mesmas fontes de origem (os bytes do WOFF2 podem mudar com a versão do
// fontTools, por isso os WOFF2 ficam fora da comparação de bytes do gerar --conferir).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { parseArgs } from 'node:util';
import { fileURLToPath } from 'node:url';
import { FONTES, LICENCAS, COMMIT_DAS_FONTES, FAIXA_LATINA } from '../geradores/fontes.mjs';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const COMO_INSTALAR = 'Arch: sudo pacman -S python-fonttools python-brotli; '
  + 'Debian/Ubuntu: sudo apt install fonttools python3-brotli; '
  + 'macOS: brew install fonttools && pip3 install brotli; '
  + 'Windows: instale o Python 3 (python.org) e rode py -m pip install fonttools brotli';

/** O endereço "raw" de um arquivo do google/fonts num commit (colchetes do nome codificados). */
export function urlDe(origem, commit) {
  return `https://raw.githubusercontent.com/google/fonts/${commit}/${origem.replaceAll('[', '%5B').replaceAll(']', '%5D')}`;
}

// Os nomes do interpretador, na ordem de preferência: python3 (Linux e macOS), python (Windows e alguns Linux) e py
// (o lançador do Windows).
const PYTHONS = ['python3', 'python', 'py'];

/** O primeiro interpretador Python do PATH dado (o nome, sem .exe), ou null. É ele que roda o fontTools. */
export function interpretador(caminhos = process.env.PATH ?? '') {
  const dirs = caminhos.split(path.delimiter).filter(Boolean);
  return PYTHONS.find(nome => dirs.some(d => [nome, `${nome}.exe`].some(n => fs.existsSync(path.join(d, n))))) ?? null;
}

/** As ferramentas que faltam no PATH dado, com o como instalar. Só o Python: o resto são módulos dele. */
export function faltando(caminhos = process.env.PATH ?? '') {
  return interpretador(caminhos) ? [] : [{ ferramenta: 'python3', instalar: COMO_INSTALAR }];
}

/**
 * Os comandos de uma fonte, com o interpretador `python` que existe na máquina.
 *
 * Fonte inteira (fonte.inteira): um só, a conversão para WOFF2 do fontTools.ttLib.woff2, com --no-glyf-transform.
 * Escolhido no lugar do woff2_compress do Google, que sempre aplica a transformação do glyf e do loca: com a
 * transformação nula, as duas tabelas vão para o WOFF2 com os mesmos bytes, e o decodificador do navegador não as
 * reconstrói. O fontTools abre a fonte com recalcTimestamp=False e recalcBBoxes=False: nenhuma tabela é recompilada,
 * salvo o que o formato WOFF2 exige na head (o bit 11 de flags, "convertida sem perda", e o checkSumAdjustment) e o DSIG
 * vazio, sem assinatura, que todo codificador WOFF2 tira. O teste "sem modificação" confere tabela a tabela.
 *
 * Fonte em subconjunto: dois, a instância estática (fontTools.varLib.instancer, com os eixos de FONTES) e o
 * subconjunto latino em WOFF2 (fontTools.subset, mantendo o kerning e as demais features de layout).
 */
export function comandos(fonte, variavel, woff2, instancia, python = 'python3') {
  if (fonte.inteira) return [[python, '-m', 'fontTools.ttLib.woff2', 'compress', '--no-glyf-transform', '-o', woff2, variavel]];
  const eixos = Object.entries(fonte.eixos).map(([eixo, valor]) => `${eixo}=${valor}`);
  return [
    [python, '-m', 'fontTools.varLib.instancer', variavel, ...eixos, '--static', '-o', instancia],
    [python, '-m', 'fontTools.subset', instancia, `--unicodes=${FAIXA_LATINA}`, '--flavor=woff2',
      '--layout-features=*', '--name-IDs=*', '--notdef-outline', '--drop-tables+=DSIG', `--output-file=${woff2}`],
  ];
}

/**
 * O ambiente do fontTools: SOURCE_DATE_EPOCH fixa a data que ele grava na tabela head, na data do commit das fontes
 * (27/11/2026). Sem isso, cada rodada daria WOFF2 com bytes diferentes, e o git veria mudança onde não houve. Vale
 * para a instância e o subconjunto da Open Sans; a conversão da fonte inteira não regrava a data (fica a da origem).
 */
export function ambienteDoFontTools(env = process.env) {
  return { ...env, SOURCE_DATE_EPOCH: String(Date.parse('2026-11-27T00:00:00Z') / 1000) };
}

/** A pasta do cache dos downloads (o teste "sem modificação" lê dela a fonte de origem). */
export function cacheDaMaquina() {
  const base = process.env.XDG_CACHE_HOME || path.join(os.homedir(), '.cache');
  return path.join(base, 'agent-harness-identidade', 'fontes');
}

function parar(codigo, motivo, faca) {
  console.error(`${motivo}\nFaça: ${faca}`);
  process.exit(codigo);
}

function rodar(argv) {
  const r = spawnSync(argv[0], argv.slice(1), { encoding: 'utf8', env: ambienteDoFontTools() });
  if (r.status !== 0) parar(1, `${argv.slice(0, 3).join(' ')} falhou: ${(r.stderr || r.error?.message || '').trim().slice(-500)}`, 'confira a instalação do fontTools e rode de novo');
}

async function baixar(origem, destino) {
  if (fs.existsSync(destino) && fs.statSync(destino).size > 0) return 'do cache';
  const url = urlDe(origem, COMMIT_DAS_FONTES);
  let resposta;
  try { resposta = await fetch(url); } catch (e) {
    parar(1, `não consegui baixar ${url}: ${e.message}`, 'confira a conexão com a internet e rode de novo');
  }
  if (!resposta.ok) parar(1, `o google/fonts respondeu ${resposta.status} para ${url}`, `confira o commit ${COMMIT_DAS_FONTES} em geradores/fontes.mjs`);
  const dados = Buffer.from(await resposta.arrayBuffer());
  if (dados.length === 0) parar(1, `o download de ${url} veio vazio`, 'rode de novo');
  fs.writeFileSync(destino, dados);
  return 'baixado';
}

/**
 * O arquivo de uma origem do google/fonts no cache, com o prefixo do commit. O nome vem do caminho inteiro: as duas
 * licenças se chamam OFL.txt.
 */
export function noCache(cache, origem) {
  return path.join(cache, `${COMMIT_DAS_FONTES.slice(0, 12)}-${origem.replaceAll('/', '_')}`);
}

const kb = bytes => `${(bytes / 1024).toFixed(1)} KB`;

function leiaMe(tamanhos) {
  const peso = f => (f.inteira ? `${f.faixa[0]} a ${f.faixa[1]}` : f.peso);
  const instancia = f => (f.inteira ? 'nenhuma: a fonte variável inteira' : Object.entries(f.eixos).map(([e, v]) => `${e}=${v}`).join(', '));
  const linhas = FONTES.map(f => `| \`${f.arquivo}\` | ${f.familia} | ${peso(f)} | ${instancia(f)} | \`${f.origem}\` | ${kb(tamanhos[f.arquivo])} |`);
  return `# Fontes embutidas

Feitas por \`node ferramentas/vendorizar-fontes.mjs\`; não edite. Origem: github.com/google/fonts, commit \`${COMMIT_DAS_FONTES}\`.

| Arquivo | Família | Peso | Instância | Origem | Tamanho |
|---|---|---|---|---|---|
${linhas.join('\n')}

Licenças: ${Object.keys(LICENCAS).map(l => `\`${l}\``).join(' e ')} (SIL Open Font License 1.1), copiadas do mesmo commit.

Open Sans: cada WOFF2 é a instância estática do peso, tirada da fonte variável, com o subconjunto latino (\`unicode-range\` do \`fontes.css\`). A OFL dela não declara nome reservado.

Source Code Pro: a fonte variável do google/fonts sem modificação, sem instância e sem subconjunto, só convertida para WOFF2 sem perda (\`fontTools.ttLib.woff2 compress --no-glyf-transform\`); por isso mantém o nome: a licença reserva "Source", e só a fonte sem modificação pode usá-lo (OFL-FAQ 1.1-update8, itens 2.7 e 2.8). Cada tabela da origem está no WOFF2 com os mesmos bytes, salvo o que o formato exige: na \`head\`, o bit 11 de \`flags\` (convertida sem perda) e o \`checkSumAdjustment\`; e o \`DSIG\` vazio, sem assinatura, que todo codificador WOFF2 tira. O \`teste/fontes.test.mjs\` confere.

Os bytes podem mudar com a versão do fontTools e do brotli; por isso o \`gerar --conferir\` não compara estes arquivos byte a byte, só confere que existem (\`geradores/binarios.json\`).
`;
}

async function principal() {
  let opcoes;
  try {
    opcoes = parseArgs({ options: { saida: { type: 'string' }, cache: { type: 'string' }, help: { type: 'boolean', short: 'h' } } }).values;
  } catch (e) {
    parar(2, e.message, 'use node ferramentas/vendorizar-fontes.mjs [--saida <pasta>] [--cache <pasta>]');
  }
  if (opcoes.help) {
    console.log('uso: node ferramentas/vendorizar-fontes.mjs [--saida <pasta>] [--cache <pasta>]');
    return;
  }
  for (const f of faltando()) parar(2, `falta ${f.ferramenta} para vendorizar as fontes`, f.instalar);
  const python = interpretador();
  const modulos = spawnSync(python, ['-c', 'import fontTools.subset, fontTools.varLib.instancer, fontTools.ttLib.woff2, brotli'], { encoding: 'utf8' });
  if (modulos.status !== 0) parar(2, `o ${python} não tem o fontTools com o brotli (${(modulos.stderr || modulos.error?.message || '').trim().split('\n').at(-1)})`, COMO_INSTALAR);

  const saida = path.resolve(opcoes.saida ?? path.join(RAIZ, 'dist', 'fontes'));
  const cache = path.resolve(opcoes.cache ?? cacheDaMaquina());
  fs.mkdirSync(saida, { recursive: true });
  fs.mkdirSync(cache, { recursive: true });
  const prefixo = COMMIT_DAS_FONTES.slice(0, 12);

  for (const origem of new Set([...FONTES.map(f => f.origem), ...Object.values(LICENCAS)])) {
    console.log(`${origem}: ${await baixar(origem, noCache(cache, origem))}`);
  }
  const tamanhos = {};
  for (const f of FONTES) {
    const instancia = path.join(cache, `${prefixo}-${f.arquivo.replace(/\.woff2$/, '.ttf')}`);
    const woff2 = path.join(saida, f.arquivo);
    for (const argv of comandos(f, noCache(cache, f.origem), woff2, instancia, python)) rodar(argv);
    tamanhos[f.arquivo] = fs.statSync(woff2).size;
    console.log(`${f.arquivo}: ${kb(tamanhos[f.arquivo])}`);
  }
  // As licenças com fim de linha LF: a da Source Code Pro vem com CRLF, e o git a gravaria diferente do disco.
  for (const [arquivo, origem] of Object.entries(LICENCAS)) {
    fs.writeFileSync(path.join(saida, arquivo), fs.readFileSync(noCache(cache, origem), 'utf8').replaceAll('\r\n', '\n'));
  }
  fs.writeFileSync(path.join(saida, 'LEIA-ME.md'), leiaMe(tamanhos));
  console.log(`fontes em ${path.relative(process.cwd(), saida) || '.'}: ${FONTES.length} WOFF2, ${Object.keys(LICENCAS).length} licenças e o LEIA-ME.md.`);
}

// Chamada direta, também por um caminho com link simbólico (no macOS, /var é link para /private/var).
const chamadaDireta = () => { try { return fs.realpathSync.native(process.argv[1]) === fs.realpathSync.native(fileURLToPath(import.meta.url)); } catch { return false; } };
if (process.argv[1] && chamadaDireta()) await principal();
