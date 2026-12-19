#!/usr/bin/env node
// Imports donor files into factory/ through the manifest transforms and checks that every
// donor-derived file still matches what the manifest says (work-packets.md § C2).
//   node factory/upstream/sync.mjs import --donor <path> --batch FR-NN [--force]
//   node factory/upstream/sync.mjs record-local --dest <path> [--dest ...] --id L<n> --why "<text>"
//   node factory/upstream/sync.mjs check [--donor <path>]
// Every subcommand exits 1 on any problem. Git runs through execFileSync, never a shell.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { sha256, splitTests, toLf, transformText } from './transforms.mjs';

const DEFAULT_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const SCANNED = ['factory/lib', 'factory/schemas', 'factory/commands', 'factory/tests'];
const SCANNED_FILES = ['factory/cli.mjs'];

const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));
const sortKeys = (o) => Object.fromEntries(Object.entries(o ?? {}).sort(([a], [b]) => (a < b ? -1 : 1)));
const writeJson = (p, o) => writeFileSync(p, `${JSON.stringify(o, null, 2)}\n`);
const isText = (buf) => !buf.includes(0);

const manifestPath = (root) => join(root, 'factory', 'upstream', 'manifest.json');
const batchPath = (root, id) => join(root, 'factory', 'upstream', 'batches', `${id}.json`);
const loadManifest = (root) => readJson(manifestPath(root));
const loadBatch = (root, id) => readJson(batchPath(root, id));

function saveBatch(root, b) {
  b.hashes = sortKeys(b.hashes);
  b.exports = sortKeys(b.exports);
  writeJson(batchPath(root, b.batch), b);
}

// ---- donor access ---------------------------------------------------------------------------
const git = (donor, args, opts = {}) => execFileSync('git', ['-C', donor, ...args], { maxBuffer: 1 << 26, ...opts });

function ensureCommit(donor, sha) {
  try {
    git(donor, ['cat-file', '-e', `${sha}^{commit}`], { stdio: 'ignore' });
  } catch {
    throw new Error(`donor ${donor} has no commit ${sha}`);
  }
}
const donorShow = (donor, sha, path) => git(donor, ['show', `${sha}:${path}`]);
const donorList = (donor, sha, dir) => git(donor, ['ls-tree', '-r', '--name-only', sha, '--', dir], { encoding: 'utf8' })
  .split('\n').filter(Boolean);

/** Bytes as they are hashed and written: text is LF, binary is untouched. */
const normalize = (buf) => (isText(buf) ? Buffer.from(toLf(buf.toString('utf8'))) : buf);
const hashFile = (abs) => sha256(normalize(readFileSync(abs)));

// ---- batch model ----------------------------------------------------------------------------
/** The destination of a donor test, before any split. */
const testDest = (n) => `factory/tests/${n}.test.mjs`;

function splitDests(b, dest) {
  return b.overrides?.[dest]?.split?.map((s) => s.dest) ?? null;
}

/** Every destination this batch claims, derivable without the donor. */
function expectedDests(b) {
  const out = new Set();
  for (const n of b.libs ?? []) out.add(`factory/lib/${n}.mjs`);
  for (const n of b.schemas ?? []) out.add(`factory/schemas/${n}.json`);
  for (const n of b.tests ?? []) {
    for (const d of splitDests(b, testDest(n)) ?? [testDest(n)]) out.add(d);
  }
  for (const h of b.hand ?? []) for (const d of h.into) out.add(d);
  for (const d of Object.keys(b.hashes ?? {})) out.add(d);
  return out;
}

/** The overrides key that owns `dest` (a split part belongs to its unsplit test). */
function overrideKey(b, dest) {
  for (const [k, o] of Object.entries(b.overrides ?? {})) {
    if (o.split?.some((s) => s.dest === dest)) return k;
  }
  return dest;
}

function localIds(b, dest) {
  const ids = new Set(b.overrides?.[overrideKey(b, dest)]?.local ?? []);
  for (const h of b.hand ?? []) if (h.into.includes(dest)) for (const id of h.local ?? []) ids.add(id);
  return ids;
}

/** Names a module exports, read from its text (enough for the shapes the donor uses). */
export function exportNames(text) {
  const names = new Set();
  for (const m of text.matchAll(/^export\s+(?:async\s+)?(?:function\*?|class|const|let|var)\s+([\w$]+)/gm)) names.add(m[1]);
  for (const m of text.matchAll(/^export\s*\{([^}]*)\}/gm)) {
    for (const part of m[1].split(',')) {
      const name = part.trim().split(/\s+as\s+/).pop();
      if (name) names.add(name);
    }
  }
  if (/^export\s+default\b/m.test(text)) names.add('default');
  return [...names].sort();
}

/** Re-derive every file of a batch from the donor: [{ dest, key, buf, source, rawSha, hand }]. */
function derive(donor, sha, b, loginHashes) {
  const specs = [];
  for (const n of b.libs ?? []) specs.push({ kind: 'lib', src: `factory/lib/${n}.mjs`, dest: `factory/lib/${n}.mjs` });
  for (const n of b.schemas ?? []) specs.push({ kind: 'schema', src: `factory/schemas/${n}.json`, dest: `factory/schemas/${n}.json` });
  for (const n of b.tests ?? []) specs.push({ kind: 'test', src: `tests/${n}.test.mjs`, dest: testDest(n) });
  for (const d of b.fixtures ?? []) {
    for (const src of donorList(donor, sha, `tests/fixtures/${d}/`)) {
      specs.push({ kind: 'fixture', src, dest: `factory/${src}` });
    }
  }
  for (const h of b.hand ?? []) {
    if (h.into.includes(h.source)) specs.push({ kind: 'lib', src: h.source, dest: h.source, hand: true });
  }
  const items = [];
  for (const s of specs) {
    const raw = normalize(donorShow(donor, sha, s.src));
    const base = { source: s.src, rawSha: sha256(raw), hand: !!s.hand };
    if (!isText(raw)) {
      items.push({ ...base, dest: s.dest, key: s.dest, buf: raw });
      continue;
    }
    const override = b.overrides?.[s.dest] ?? {};
    const text = transformText(s.kind, raw.toString('utf8'), { loginHashes, override });
    if (override.split) {
      for (const part of splitTests(text, override.split)) {
        items.push({ ...base, dest: part.dest, key: s.dest, buf: Buffer.from(part.text) });
      }
    } else {
      items.push({ ...base, dest: s.dest, key: s.dest, buf: Buffer.from(text) });
    }
  }
  return items;
}

// ---- import ---------------------------------------------------------------------------------
export function importBatch({ root = DEFAULT_ROOT, donor, batch, force = false }) {
  const m = loadManifest(root);
  if (!m.batches.includes(batch)) throw new Error(`unknown batch ${batch}`);
  ensureCommit(donor, m.donor.sha);
  const b = loadBatch(root, batch);
  const items = derive(donor, m.donor.sha, b, m.loginHashes);
  b.hashes ??= {};

  const refused = [];
  for (const it of items) {
    const abs = join(root, it.dest);
    const rec = b.hashes[it.dest];
    if (!force && rec && existsSync(abs) && localIds(b, it.dest).size && hashFile(abs) !== rec.base) {
      refused.push(it.dest);
    }
  }
  if (refused.length) {
    throw new Error(`refusing to overwrite local changes (use --force): ${refused.join(', ')}`);
  }

  for (const it of items) {
    const abs = join(root, it.dest);
    mkdirSync(dirname(abs), { recursive: true });
    writeFileSync(abs, it.buf);
    const h = sha256(it.buf);
    b.hashes[it.dest] = { source: it.rawSha, dest: h, base: h };
    if (it.hand) {
      b.exports ??= {};
      b.exports[it.dest] = exportNames(it.buf.toString('utf8'));
    }
  }
  b.imported = true;
  saveBatch(root, b);
  return items.map((i) => i.dest);
}

// ---- record-local ---------------------------------------------------------------------------
export function recordLocal({ root = DEFAULT_ROOT, dests, id, why }) {
  const m = loadManifest(root);
  if (!m.localChanges?.[id]) throw new Error(`${id} is not in manifest localChanges`);
  if (!why?.trim()) throw new Error('record-local needs --why');
  if (!dests?.length) throw new Error('record-local needs --dest');
  for (const dest of dests) {
    const abs = join(root, dest);
    if (!existsSync(abs)) throw new Error(`${dest} does not exist`);
    const owner = m.batches.map((n) => loadBatch(root, n)).find((x) => expectedDests(x).has(dest));
    if (!owner) throw new Error(`${dest} belongs to no batch`);
    const h = hashFile(abs);
    owner.hashes ??= {};
    const handFor = owner.hand?.find((x) => x.into.includes(dest));
    const rec = owner.hashes[dest] ?? { source: owner.hashes[handFor?.source]?.source ?? null, base: h };
    owner.hashes[dest] = { ...rec, dest: h };
    // The donor's export list is a contract: never shrink it. A new hand-made file gets its own.
    owner.exports ??= {};
    if (handFor && !owner.exports[dest]) owner.exports[dest] = exportNames(readFileSync(abs, 'utf8'));
    const key = overrideKey(owner, dest);
    const o = (owner.overrides ??= {})[key] ??= {};
    o.local = [...new Set([...(o.local ?? []), id])];
    o.localWhy = { ...o.localWhy, [id]: why };
    saveBatch(root, owner);
  }
}

// ---- check ----------------------------------------------------------------------------------
const isOwned = (owned, f) => owned.some((p) => (p.endsWith('/**') ? f.startsWith(p.slice(0, -2)) : f === p));

function walk(root, rel, out = []) {
  const abs = join(root, rel);
  if (!existsSync(abs)) return out;
  for (const e of readdirSync(abs, { withFileTypes: true })) {
    if (e.isDirectory()) walk(root, `${rel}/${e.name}`, out);
    else out.push(`${rel}/${e.name}`);
  }
  return out;
}

/** Offline checks 1-3 plus export parity; with `donor`, check 4 as well. Returns { problems }. */
export async function checkParity({ root = DEFAULT_ROOT, donor } = {}) {
  const problems = [];
  const m = loadManifest(root);
  const batches = [];
  for (const id of m.batches) {
    if (existsSync(batchPath(root, id))) batches.push(loadBatch(root, id));
    else problems.push(`batch file for ${id} is missing`);
  }
  const claims = new Map();
  const listed = new Set();

  for (const b of batches) {
    for (const [dest, o] of Object.entries(b.overrides ?? {})) {
      for (const s of o.skip ?? []) if (!s.why?.trim()) problems.push(`${b.batch}: skip "${s.test}" in ${dest} has no why`);
      for (const r of o.replace ?? []) if (!r.why?.trim()) problems.push(`${b.batch}: replace in ${dest} has no why`);
      for (const id of o.local ?? []) if (!m.localChanges?.[id]) problems.push(`${b.batch}: ${dest} cites unknown local change ${id}`);
    }
    for (const h of b.hand ?? []) {
      for (const id of h.local ?? []) if (!m.localChanges?.[id]) problems.push(`${b.batch}: hand ${h.source} cites unknown local change ${id}`);
    }
    for (const n of b.libs ?? []) listed.add(`factory/lib/${n}.mjs`);
    for (const n of b.tests ?? []) listed.add(`tests/${n}.test.mjs`);
    for (const h of b.hand ?? []) listed.add(h.source);
    if (!b.imported) continue;

    for (const dest of expectedDests(b)) {
      claims.set(dest, [...(claims.get(dest) ?? []), b.batch]);
      const rec = b.hashes?.[dest];
      if (!existsSync(join(root, dest))) problems.push(`${b.batch}: ${dest} is missing`);
      else if (!rec) problems.push(`${b.batch}: ${dest} has no recorded hash`);
      else if (hashFile(join(root, dest)) !== rec.dest) problems.push(`${b.batch}: ${dest} changed without record-local`);
    }
    for (const d of b.fixtures ?? []) {
      if (!Object.keys(b.hashes ?? {}).some((k) => k.startsWith(`factory/tests/fixtures/${d}/`))) {
        problems.push(`${b.batch}: fixture directory ${d} has no files`);
      }
    }
  }
  for (const d of [...m.dropped ?? [], ...m.deferred ?? []]) {
    if (listed.has(d.source)) problems.push(`${d.source} is both ${d.release ? 'deferred' : 'dropped'} and in a batch`);
  }

  const files = [...SCANNED.flatMap((d) => walk(root, d)), ...SCANNED_FILES.filter((f) => existsSync(join(root, f)))];
  for (const f of files) {
    if (isOwned(m.cimmeriaOwned, f)) continue;
    const by = claims.get(f) ?? [];
    if (by.length === 0) problems.push(`${f} is claimed by no imported batch`);
    if (by.length > 1) problems.push(`${f} is claimed by ${by.join(', ')}`);
  }

  if (donor) {
    try {
      ensureCommit(donor, m.donor.sha);
      for (const b of batches.filter((x) => x.imported)) {
        for (const it of derive(donor, m.donor.sha, b, m.loginHashes)) {
          const rec = b.hashes?.[it.dest];
          if (!rec) continue;
          const want = localIds(b, it.dest).size ? rec.base : rec.dest;
          if (sha256(it.buf) !== want) problems.push(`${b.batch}: ${it.dest} no longer re-derives from the donor`);
          if (rec.source !== it.rawSha) problems.push(`${b.batch}: ${it.dest} source hash differs from the donor`);
        }
      }
    } catch (e) {
      problems.push(`donor check failed: ${e.message}`);
    }
  }

  for (const b of batches.filter((x) => x.imported)) {
    for (const [file, names] of Object.entries(b.exports ?? {})) {
      if (!existsSync(join(root, file))) continue; // reported above
      try {
        const mod = await import(pathToFileURL(join(root, file)).href);
        for (const n of names) if (!(n in mod)) problems.push(`${b.batch}: ${file} no longer exports ${n}`);
      } catch (e) {
        problems.push(`${b.batch}: ${file} fails to import: ${e.message}`);
      }
    }
  }
  return { problems };
}

// ---- CLI ------------------------------------------------------------------------------------
async function main(argv) {
  const { positionals, values } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      donor: { type: 'string' }, batch: { type: 'string' }, force: { type: 'boolean' },
      dest: { type: 'string', multiple: true }, id: { type: 'string' }, why: { type: 'string' },
    },
  });
  const [cmd] = positionals;
  if (cmd === 'import') {
    if (!values.donor || !values.batch) throw new Error('usage: import --donor <path> --batch FR-NN [--force]');
    const done = importBatch({ donor: values.donor, batch: values.batch, force: values.force });
    console.log(`${values.batch}: imported ${done.length} files`);
  } else if (cmd === 'record-local') {
    recordLocal({ dests: values.dest, id: values.id, why: values.why });
    console.log(`recorded ${values.id} on ${values.dest.join(', ')}`);
  } else if (cmd === 'check') {
    const { problems } = await checkParity({ donor: values.donor });
    for (const p of problems) console.error(p);
    if (problems.length) throw new Error(`${problems.length} upstream problem(s)`);
    console.log('upstream manifest: ok');
  } else {
    throw new Error('usage: sync.mjs import | record-local | check');
  }
}

if (process.argv[1] && realpathSync(resolve(process.argv[1])) === realpathSync(fileURLToPath(import.meta.url))) {
  main(process.argv.slice(2)).catch((e) => {
    console.error(e.message);
    process.exit(1);
  });
}
