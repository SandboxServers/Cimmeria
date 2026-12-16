// Pure text transforms T1-T7 for importing donor files (work-packets.md § C2).
// No I/O here: sync.mjs feeds these strings in and writes the result out.
import { createHash } from 'node:crypto';

export const sha256 = (text) => createHash('sha256').update(text).digest('hex');

/** T1: donor product names -> cimmeria-factory, in this order (the longer name first). */
export function t1(text) {
  return text
    .replaceAll('skid-patrol-factory', 'cimmeria-factory')
    .replaceAll('skid-factory', 'cimmeria-factory')
    .replaceAll('skid_factory', 'cimmeria_factory');
}

/** T2: SKID_* environment variables -> CIM_*. */
export function t2(text) {
  return text.replace(/\bSKID_/g, 'CIM_');
}

/**
 * T3: re-root test paths. The donor tests live in tests/ beside factory/; here they live in
 * factory/tests/, so every "up one" path gains a level and ROOT is the repo root again.
 */
export function t3(text) {
  const out = text
    .replaceAll("'../factory/", "'../")
    .replaceAll("new URL('..', import.meta.url)", "new URL('../..', import.meta.url)")
    .split('\n')
    .map((line) => (line.includes('fileURLToPath(import.meta.url)')
      ? line.replace(/, '\.\.'\)(?=[);,\s]*$)/, ", '..', '..')")
      : line))
    .join('\n');
  return out.replaceAll("'tests/fixtures/", "'factory/tests/fixtures/");
}

const QUOTES = ["'", '"', '`'];
const quoteSingle = (s) => `'${s.replaceAll('\\', '\\\\').replaceAll("'", "\\'")}'`;

/**
 * T4: mark donor cases as skipped. The name must occur exactly once as `test(<q>name<q>,`,
 * otherwise the manifest entry is stale and the import must fail loudly.
 */
export function t4(text, skips = []) {
  let out = text;
  for (const { test, why } of skips) {
    if (!why) throw new Error(`T4: skip "${test}" has no why`);
    const needles = QUOTES.map((q) => `test(${q}${test}${q},`);
    const hits = needles.map((n) => out.split(n).length - 1);
    const total = hits.reduce((a, b) => a + b, 0);
    if (total !== 1) throw new Error(`T4: expected exactly one test("${test}", found ${total}`);
    const needle = needles[hits.findIndex((h) => h === 1)];
    const repl = `${needle} { skip: ${quoteSingle(why)} },`;
    out = out.replace(needle, () => repl);
  }
  return out;
}

/** T5: exact string replacements. A `from` that is absent is an error. */
export function t5(text, replaces = []) {
  let out = text;
  for (const { from, to, why } of replaces) {
    if (!why) throw new Error(`T5: replace of "${String(from).slice(0, 40)}" has no why`);
    if (!out.includes(from)) throw new Error(`T5: text not found: ${JSON.stringify(from)}`);
    out = out.replaceAll(from, () => to);
  }
  return out;
}

export const applySkips = t4;
export const applyReplaces = t5;

const CASE_START = /^test\(/m;

/** The name in `test('name',`, or null for a segment that is not a case. */
function caseName(segment) {
  const m = /^test\((['"`])((?:\\.|(?!\1).)*)\1\s*,/.exec(segment);
  return m ? m[2] : null;
}

/**
 * T6: cut a test file at column-0 `test(` lines. Every part gets the header (text before the first
 * case) plus its cases; helper code between two cases stays with the case before it.
 * `splits` is [{ dest, first }]; returns [{ dest, text }] in the same order.
 */
export function splitTests(text, splits) {
  const starts = [];
  const re = /^test\(/gm;
  for (let m = re.exec(text); m; m = re.exec(text)) starts.push(m.index);
  if (!starts.length) throw new Error('T6: no column-0 test( in file');
  const header = text.slice(0, starts[0]);
  const segs = starts.map((s, i) => text.slice(s, starts[i + 1] ?? text.length));
  const names = segs.map(caseName);
  const cuts = splits.map(({ first }) => {
    const hits = names.flatMap((n, i) => (n === first ? [i] : []));
    if (hits.length !== 1) throw new Error(`T6: case "${first}" found ${hits.length} times`);
    return hits[0];
  });
  cuts.forEach((c, i) => {
    if (i > 0 && c <= cuts[i - 1]) throw new Error(`T6: split "${splits[i].first}" is out of order`);
  });
  if (cuts[0] !== 0) throw new Error(`T6: first part must start at the first case, not "${splits[0].first}"`);
  return splits.map(({ dest }, i) => ({
    dest,
    text: header + segs.slice(cuts[i], cuts[i + 1] ?? segs.length).join(''),
  }));
}
export const t6 = splitTests;

/** T7: replace a donor maintainer login (known only by sha256 of its lowercase form). */
export function t7(text, loginHashes = []) {
  if (!loginHashes.length) return text;
  const known = new Set(loginHashes);
  return text.replace(/[A-Za-z0-9-]+/g, (w) => (known.has(sha256(w.toLowerCase())) ? 'fixture-maintainer' : w));
}

/**
 * Apply T1-T5 and T7 to one donor file. `kind` is lib | test | schema | fixture; T2 covers libs and
 * tests, T3-T4 tests only. `override` is the batch's overrides entry for this destination.
 */
export function transformText(kind, text, { loginHashes = [], override = {} } = {}) {
  let out = t1(text);
  if (kind === 'lib' || kind === 'test') out = t2(out);
  if (kind === 'test') out = t4(t3(out), override.skip);
  out = t5(out, override.replace);
  return t7(out, loginHashes);
}

/** Text -> LF with a stable trailing form, so hashes agree across platforms. */
export const toLf = (text) => text.replaceAll('\r\n', '\n');
