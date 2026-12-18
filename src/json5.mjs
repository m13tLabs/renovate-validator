// Minimal JSON5 parser (no dependencies): comments, unquoted/single-quoted keys and strings,
// trailing commas, hex/signed/Infinity/NaN numbers, line continuations.
const ESC = { b: '\b', f: '\f', n: '\n', r: '\r', t: '\t', v: '\v', 0: '\0' };

export function parseJson5(src) {
  let i = 0;
  const fail = (msg) => {
    const line = src.slice(0, i).split('\n').length;
    throw new SyntaxError(`JSON5: ${msg} at line ${line}`);
  };

  function ws() {
    for (;;) {
      const c = src[i];
      if (c === undefined) return;
      if (/\s/.test(c) || c === '\ufeff') i++;
      else if (c === '/' && src[i + 1] === '/') while (i < src.length && src[i] !== '\n') i++;
      else if (c === '/' && src[i + 1] === '*') {
        const end = src.indexOf('*/', i + 2);
        if (end < 0) fail('unterminated comment');
        i = end + 2;
      } else return;
    }
  }

  function str() {
    const q = src[i++];
    let out = '';
    for (;;) {
      const c = src[i++];
      if (c === undefined) fail('unterminated string');
      if (c === q) return out;
      if (c !== '\\') { out += c; continue; }
      const e = src[i++];
      if (e === 'x') { out += String.fromCharCode(parseInt(src.substr(i, 2), 16)); i += 2; }
      else if (e === 'u') { out += String.fromCharCode(parseInt(src.substr(i, 4), 16)); i += 4; }
      else if (e === '\n') { /* line continuation */ }
      else if (e === '\r') { if (src[i] === '\n') i++; }
      else out += e in ESC ? ESC[e] : e;
    }
  }

  function ident() {
    const m = /^[A-Za-z_$][\w$]*/.exec(src.slice(i));
    if (!m) fail('invalid key');
    i += m[0].length;
    return m[0];
  }

  function value() {
    ws();
    const c = src[i];
    if (c === '{') {
      i++;
      const obj = {};
      for (;;) {
        ws();
        if (src[i] === '}') { i++; return obj; }
        const key = src[i] === '"' || src[i] === "'" ? str() : ident();
        ws();
        if (src[i++] !== ':') fail("expected ':'");
        obj[key] = value();
        ws();
        if (src[i] === ',') i++;
        else if (src[i] !== '}') fail("expected ',' or '}'");
      }
    }
    if (c === '[') {
      i++;
      const arr = [];
      for (;;) {
        ws();
        if (src[i] === ']') { i++; return arr; }
        arr.push(value());
        ws();
        if (src[i] === ',') i++;
        else if (src[i] !== ']') fail("expected ',' or ']'");
      }
    }
    if (c === '"' || c === "'") return str();
    const m = /^(?:[+-]?(?:Infinity|NaN)|[+-]?0[xX][\da-fA-F]+|[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?|true|false|null)/.exec(src.slice(i));
    if (!m) fail(`unexpected ${c === undefined ? 'end of input' : `'${c}'`}`);
    i += m[0].length;
    const t = m[0];
    if (t === 'true') return true;
    if (t === 'false') return false;
    if (t === 'null') return null;
    return Number(t);
  }

  const v = value();
  ws();
  if (i < src.length) fail('unexpected trailing content');
  return v;
}
