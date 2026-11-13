// Leitura dos tokens no formato do Design Tokens Community Group (DTCG 2025.10):
// achatar a árvore, validar o esquema e resolver os alias.
// Nada aqui lê disco: o carregamento fica em carregar.mjs.

export const TIPOS = ['color', 'dimension', 'fontFamily', 'fontWeight', 'number', 'shadow'];

const NOME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const ALIAS = /^\{([^{}]+)\}$/;
const HEX = /^#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;
const CHAVES_TOKEN = new Set(['$value', '$type', '$description', '$extensions', '$deprecated']);
const CHAVES_GRUPO = new Set(['$type', '$description', '$extensions']);
const PESOS = {
  thin: 100, hairline: 100, 'extra-light': 200, 'ultra-light': 200, light: 300,
  normal: 400, regular: 400, book: 400, medium: 500, 'semi-bold': 600, 'demi-bold': 600,
  bold: 700, 'extra-bold': 800, 'ultra-bold': 800, black: 900, heavy: 900,
  'extra-black': 950, 'ultra-black': 950,
};

export const ehAlias = v => typeof v === 'string' && ALIAS.test(v);
const alvoDoAlias = v => v.match(ALIAS)[1];

/** `cor.verde.500` → `--cor-verde-500` */
export const nomeCss = nome => '--' + nome.split('.').join('-');

const ehObjeto = v => v !== null && typeof v === 'object' && !Array.isArray(v);

function dimensaoValida(v) {
  return ehObjeto(v) && typeof v.value === 'number' && Number.isFinite(v.value) && (v.unit === 'px' || v.unit === 'rem');
}

function hexDeComponentes(c, alpha) {
  const p = x => Math.round(x * 255).toString(16).padStart(2, '0');
  const a = alpha === undefined || alpha === 1 ? '' : p(alpha);
  return '#' + c.map(p).join('') + a;
}

// Valida e normaliza um valor literal (ou alias) de um tipo. Devolve { valor } ou { erro }.
function normalizar(tipo, v) {
  if (ehAlias(v)) return { valor: v };
  switch (tipo) {
    case 'color': {
      if (typeof v === 'string' && HEX.test(v)) return { valor: v.toLowerCase() };
      if (ehObjeto(v) && v.colorSpace === 'srgb' && Array.isArray(v.components) && v.components.length === 3
        && v.components.every(x => typeof x === 'number' && x >= 0 && x <= 1)
        && (v.alpha === undefined || (typeof v.alpha === 'number' && v.alpha >= 0 && v.alpha <= 1))) {
        return { valor: hexDeComponentes(v.components, v.alpha) };
      }
      return { erro: `cor inválida (use "#rrggbb", "#rrggbbaa" ou { colorSpace: "srgb", components: [r, g, b] })` };
    }
    case 'dimension':
      return dimensaoValida(v) ? { valor: { value: v.value, unit: v.unit } } : { erro: 'dimensão inválida (use { "value": 16, "unit": "px" } ou "rem")' };
    case 'fontFamily': {
      const ok = (typeof v === 'string' && v.trim() !== '') || (Array.isArray(v) && v.length > 0 && v.every(x => typeof x === 'string' && x.trim() !== ''));
      return ok ? { valor: v } : { erro: 'família de fonte inválida (texto ou lista de textos, da preferida para a de reserva)' };
    }
    case 'fontWeight': {
      if (typeof v === 'number' && Number.isInteger(v) && v >= 1 && v <= 1000) return { valor: v };
      if (typeof v === 'string' && Object.hasOwn(PESOS, v)) return { valor: PESOS[v] };
      return { erro: 'peso de fonte inválido (número de 1 a 1000 ou nome como "bold")' };
    }
    case 'number':
      return typeof v === 'number' && Number.isFinite(v) ? { valor: v } : { erro: 'número inválido' };
    case 'shadow': {
      const lista = Array.isArray(v) ? v : [v];
      if (lista.length === 0) return { erro: 'sombra inválida (lista vazia)' };
      const saida = [];
      for (const s of lista) {
        if (ehAlias(s)) { saida.push(s); continue; }
        if (!ehObjeto(s)) return { erro: 'sombra inválida (objeto com color, offsetX, offsetY, blur e spread)' };
        const cor = normalizar('color', s.color);
        const dims = ['offsetX', 'offsetY', 'blur', 'spread'].map(k => [k, ehAlias(s[k]) || dimensaoValida(s[k])]);
        if (cor.erro || dims.some(([, ok]) => !ok)) return { erro: 'sombra inválida (objeto com color, offsetX, offsetY, blur e spread)' };
        const o = { color: cor.valor };
        for (const k of ['offsetX', 'offsetY', 'blur', 'spread']) o[k] = s[k];
        if (s.inset !== undefined) o.inset = Boolean(s.inset);
        saida.push(o);
      }
      return { valor: Array.isArray(v) ? saida : saida[0] };
    }
    default:
      return { erro: `$type "${tipo}" não suportado` };
  }
}

/**
 * Achata a árvore DTCG em um Map nome → { nome, tipo, valor, descricao, origem }.
 * Os erros vêm como texto "<origem>: <nome>: <problema>"; não lança.
 */
export function achatar(arvore, origem) {
  const tokens = new Map();
  const erros = [];
  const erro = (caminho, msg) => erros.push(`${origem}: ${caminho.join('.') || '(raiz)'}: ${msg}`);

  function visitar(no, caminho, tipoHerdado) {
    if (!ehObjeto(no)) { erro(caminho, 'esperado um objeto (grupo ou token)'); return; }
    if (Object.hasOwn(no, '$value')) {
      for (const k of Object.keys(no)) {
        if (!CHAVES_TOKEN.has(k)) erro(caminho, `chave "${k}" não cabe num token (só ${[...CHAVES_TOKEN].join(', ')})`);
      }
      const tipo = no.$type ?? tipoHerdado;
      if (!tipo) { erro(caminho, 'sem $type (no token ou num grupo acima)'); return; }
      if (!TIPOS.includes(tipo)) { erro(caminho, `$type "${tipo}" não suportado (use ${TIPOS.join(', ')})`); return; }
      if (no.$description !== undefined && typeof no.$description !== 'string') erro(caminho, '$description precisa ser texto');
      const r = normalizar(tipo, no.$value);
      if (r.erro) { erro(caminho, r.erro); return; }
      const nome = caminho.join('.');
      tokens.set(nome, { nome, tipo, valor: r.valor, descricao: no.$description ?? '', origem });
      return;
    }
    if (no.$type !== undefined && !TIPOS.includes(no.$type)) { erro(caminho, `$type "${no.$type}" não suportado (use ${TIPOS.join(', ')})`); return; }
    for (const [k, filho] of Object.entries(no)) {
      if (k.startsWith('$')) {
        if (!CHAVES_GRUPO.has(k)) erro(caminho, `chave "${k}" não cabe num grupo`);
        continue;
      }
      if (!NOME.test(k)) { erro([...caminho, `"${k}"`], 'nome inválido (minúsculas, dígitos e hífen, sem acento)'); continue; }
      visitar(filho, [...caminho, k], no.$type ?? tipoHerdado);
    }
  }

  visitar(arvore, [], undefined);
  return { tokens, erros };
}

/**
 * Resolve os alias. Devolve { valores: Map nome → valor resolvido, erros }.
 * Ciclos são relatados com a cadeia inteira, para cada token que cai neles.
 */
export function resolver(tokens) {
  const valores = new Map();
  const erros = [];
  const falhou = new Set();

  // Resolve um alias a partir do token `dono`; devolve o valor ou undefined (com erro registrado).
  function seguir(dono, alias, tipoEsperado, pilha) {
    const alvo = alvoDoAlias(alias);
    if (!tokens.has(alvo)) { erros.push(`${dono}: alias {${alvo}} não existe`); return undefined; }
    if (pilha.includes(alvo)) {
      erros.push(`${pilha[0]}: ciclo: ${[...pilha.slice(pilha.indexOf(alvo)), alvo].join(' → ')}`);
      return undefined;
    }
    const t = tokens.get(alvo);
    if (t.tipo !== tipoEsperado) { erros.push(`${dono}: alias {${alvo}} é ${t.tipo}, esperado ${tipoEsperado}`); return undefined; }
    return valorDe(alvo, pilha);
  }

  function valorDe(nome, pilha = []) {
    if (valores.has(nome)) return valores.get(nome);
    if (falhou.has(nome)) return undefined;
    const t = tokens.get(nome);
    const p = [...pilha, nome];
    let v;
    if (ehAlias(t.valor)) {
      v = seguir(nome, t.valor, t.tipo, p);
    } else if (t.tipo === 'shadow') {
      const lista = Array.isArray(t.valor) ? t.valor : [t.valor];
      const saida = [];
      for (const s of lista) {
        if (ehAlias(s)) {
          const r = seguir(nome, s, 'shadow', p);
          if (r === undefined) { saida.length = 0; v = undefined; break; }
          saida.push(...(Array.isArray(r) ? r : [r]));
          continue;
        }
        const o = { ...s };
        for (const [k, tipo] of [['color', 'color'], ['offsetX', 'dimension'], ['offsetY', 'dimension'], ['blur', 'dimension'], ['spread', 'dimension']]) {
          if (ehAlias(o[k])) o[k] = seguir(nome, o[k], tipo, p);
        }
        if (Object.values(o).some(x => x === undefined)) { saida.length = 0; break; }
        saida.push(o);
      }
      v = saida.length === 0 ? undefined : (Array.isArray(t.valor) ? saida : saida[0]);
    } else {
      v = t.valor;
    }
    // só memoriza no nível de cima, para que cada token num ciclo relate o próprio ciclo
    if (pilha.length === 0) {
      if (v === undefined) falhou.add(nome); else valores.set(nome, v);
    }
    return v;
  }

  for (const nome of tokens.keys()) valorDe(nome);
  return { valores, erros: [...new Set(erros)] };
}
