// Workflow guard helpers: a small evaluator for the subset of GitHub Actions
// expressions our workflows use, plus line-level readers for `runs-on:` and
// job `if:`. Tests use these to prove runner routing and comment guards
// without a runner. No dependencies; anything outside the subset throws, so a
// workflow edit that uses new syntax fails loudly instead of passing silently.

const FUNCS = {
  startsWith: (s, p) => str(s).toLowerCase().startsWith(str(p).toLowerCase()),
  contains: (s, p) => str(s).toLowerCase().includes(str(p).toLowerCase()),
  format: (f, ...a) => str(f).replace(/\{(\d+)\}/g, (_, i) => str(a[Number(i)])),
};

function str(v) {
  return v === null || v === undefined ? '' : String(v);
}

function num(v) {
  if (v === null || v === undefined || v === '') return 0;
  if (typeof v === 'boolean') return v ? 1 : 0;
  return Number(v);
}

const truthy = (v) => !(v === null || v === undefined || v === false || v === '' || v === 0);

// GitHub compares same-typed strings ignoring case; mixed types go through
// number coercion (null and '' are 0, an unparsable string is NaN).
function looseEq(a, b) {
  if (typeof a === 'string' && typeof b === 'string') return a.toLowerCase() === b.toLowerCase();
  if ((a === null || a === undefined) && (b === null || b === undefined)) return true;
  return num(a) === num(b);
}

function tokenize(expr) {
  const out = [];
  let i = 0;
  while (i < expr.length) {
    const c = expr[i];
    if (/\s/.test(c)) { i++; continue; }
    if (c === "'") {
      let s = '';
      i++;
      for (;;) {
        if (i >= expr.length) throw new Error(`unterminated string in: ${expr}`);
        if (expr[i] === "'") {
          if (expr[i + 1] === "'") { s += "'"; i += 2; continue; }
          i++;
          break;
        }
        s += expr[i++];
      }
      out.push({ t: 'str', v: s });
      continue;
    }
    const two = expr.slice(i, i + 2);
    if (['||', '&&', '==', '!='].includes(two)) { out.push({ t: 'op', v: two }); i += 2; continue; }
    if ('!(),'.includes(c)) { out.push({ t: 'op', v: c }); i++; continue; }
    const m = /^[A-Za-z_][\w-]*(\.[A-Za-z_][\w-]*)*/.exec(expr.slice(i)) || /^\d+(\.\d+)?/.exec(expr.slice(i));
    if (!m) throw new Error(`unsupported syntax at "${expr.slice(i, i + 12)}" in: ${expr}`);
    out.push({ t: /^\d/.test(m[0]) ? 'num' : 'id', v: m[0] });
    i += m[0].length;
  }
  return out;
}

export function evalExpr(expr, ctx) {
  const toks = tokenize(expr);
  let p = 0;
  const peek = () => toks[p];
  const isOp = (v) => peek() && peek().t === 'op' && peek().v === v;
  const expect = (v) => {
    if (!isOp(v)) throw new Error(`expected "${v}" in: ${expr}`);
    p++;
  };

  function path(name) {
    let cur = ctx;
    for (const seg of name.split('.')) {
      if (cur === null || cur === undefined || typeof cur !== 'object') return null;
      cur = cur[seg];
    }
    return cur === undefined ? null : cur;
  }

  function primary() {
    const tk = toks[p++];
    if (!tk) throw new Error(`unexpected end of expression: ${expr}`);
    if (tk.t === 'str') return tk.v;
    if (tk.t === 'num') return Number(tk.v);
    if (tk.t === 'op' && tk.v === '(') {
      const v = or();
      expect(')');
      return v;
    }
    if (tk.t === 'id') {
      if (tk.v === 'true') return true;
      if (tk.v === 'false') return false;
      if (tk.v === 'null') return null;
      if (isOp('(')) {
        const fn = FUNCS[tk.v];
        if (!fn) throw new Error(`unsupported function ${tk.v} in: ${expr}`);
        p++;
        const args = [];
        if (!isOp(')')) {
          do { args.push(or()); } while (isOp(',') && ++p);
        }
        expect(')');
        return fn(...args);
      }
      return path(tk.v);
    }
    throw new Error(`unexpected token ${tk.v} in: ${expr}`);
  }

  function not() {
    if (isOp('!')) { p++; return !truthy(not()); }
    return primary();
  }

  function eq() {
    let l = not();
    while (isOp('==') || isOp('!=')) {
      const op = toks[p++].v;
      const r = not();
      l = op === '==' ? looseEq(l, r) : !looseEq(l, r);
    }
    return l;
  }

  // Both operators return an operand, not a boolean: that is how
  // `cond && 'a' || needs.x.outputs.y || 'b'` picks a runner label.
  function and() {
    let l = eq();
    while (isOp('&&')) { p++; const r = eq(); l = truthy(l) ? r : l; }
    return l;
  }

  function or() {
    let l = and();
    while (isOp('||')) { p++; const r = and(); l = truthy(l) ? l : r; }
    return l;
  }

  const v = or();
  if (p < toks.length) throw new Error(`trailing tokens in: ${expr}`);
  return v;
}

const JOB_KEY = /^ {2}([A-Za-z0-9_-]+):\s*$/;

// Every single-line `runs-on: ${{ ... }}`, with its job key.
export function runsOnLines(yamlText) {
  const out = [];
  let job = null;
  yamlText.split(/\r?\n/).forEach((line, idx) => {
    const k = JOB_KEY.exec(line);
    if (k) job = k[1];
    const m = /^\s*runs-on:\s*\$\{\{(.*)\}\}\s*$/.exec(line);
    if (m) out.push({ line: idx + 1, job, expr: m[1].trim() });
  });
  return out;
}

// The job's `if:` text. `|` blocks join with newlines, `>`/`>-` with spaces.
export function jobIf(yamlText, job) {
  const lines = yamlText.split(/\r?\n/);
  let i = lines.findIndex((l) => l === `  ${job}:`);
  if (i < 0) return null;
  for (i++; i < lines.length && !JOB_KEY.test(lines[i]); i++) {
    const m = /^ {4}if:\s*(.*)$/.exec(lines[i]);
    if (!m) continue;
    let text = m[1];
    if (/^[|>][+-]?$/.test(text)) {
      const body = [];
      for (let j = i + 1; j < lines.length && (/^ {5,}/.test(lines[j]) || lines[j].trim() === ''); j++) {
        body.push(lines[j].trim());
      }
      text = body.filter(Boolean).join(text.startsWith('|') ? '\n' : ' ');
    }
    return text.replace(/^\$\{\{\s*([\s\S]*?)\s*\}\}$/, '$1');
  }
  return null;
}
