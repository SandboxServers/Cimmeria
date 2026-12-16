import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { checkParity, exportNames, importBatch, recordLocal } from '../upstream/sync.mjs';
import { sha256, splitTests, t1, t2, t3, t4, t5, t7, transformText } from '../upstream/transforms.mjs';

// T7 uses a test-only hash so no real login appears in the repo.
const EXAMPLE = sha256('example-login');

test('T1 renames the donor product in the documented order', () => {
  assert.equal(t1('skid-patrol-factory skid-factory skid_factory'), 'cimmeria-factory cimmeria-factory cimmeria_factory');
});

test('T2 renames SKID_ only on a word boundary', () => {
  assert.equal(t2('SKID_TOKEN MY_SKID_X'), 'CIM_TOKEN MY_SKID_X');
});

test('T3 re-roots test paths one level deeper', () => {
  const src = [
    "import { a } from '../factory/lib/a.mjs';",
    "const R = new URL('..', import.meta.url);",
    "const D = join(fileURLToPath(import.meta.url), '..');",
    "const F = join(ROOT, 'tests/fixtures/x.json');",
  ].join('\n');
  assert.equal(t3(src), [
    "import { a } from '../lib/a.mjs';",
    "const R = new URL('../..', import.meta.url);",
    "const D = join(fileURLToPath(import.meta.url), '..', '..');",
    "const F = join(ROOT, 'factory/tests/fixtures/x.json');",
  ].join('\n'));
});

test('T4 skips a case exactly once and rejects a missing or ambiguous name', () => {
  const src = "test('a b', async () => {});\ntest(\"c\", () => {});\n";
  assert.equal(t4(src, [{ test: 'a b', why: "R3: it's live" }]),
    "test('a b', { skip: 'R3: it\\'s live' }, async () => {});\ntest(\"c\", () => {});\n");
  assert.throws(() => t4(src, [{ test: 'nope', why: 'x' }]), /found 0/);
  assert.throws(() => t4(`${src}${src}`, [{ test: 'c', why: 'x' }]), /found 2/);
});

test('T5 replaces exact text and errors when it is absent', () => {
  assert.equal(t5('a $& b', [{ from: '$&', to: '$1', why: 'literal' }]), 'a $1 b');
  assert.throws(() => t5('abc', [{ from: 'zzz', to: 'y', why: 'x' }]), /not found/);
  assert.throws(() => t5('abc', [{ from: 'a', to: 'b' }]), /no why/);
});

test('T6 splits a three-case file and keeps helpers with the case before', () => {
  const src = "import x from 'x';\nconst H = 1;\n\ntest('one', () => {});\nfunction helper() {}\ntest('two', () => {});\ntest('three', () => {});\n";
  const parts = splitTests(src, [
    { dest: 'p-1.test.mjs', first: 'one' }, { dest: 'p-2.test.mjs', first: 'two' }, { dest: 'p-3.test.mjs', first: 'three' },
  ]);
  const header = "import x from 'x';\nconst H = 1;\n\n";
  assert.deepEqual(parts.map((p) => p.text), [
    `${header}test('one', () => {});\nfunction helper() {}\n`,
    `${header}test('two', () => {});\n`,
    `${header}test('three', () => {});\n`,
  ]);
  assert.throws(() => splitTests(src, [{ dest: 'a', first: 'one' }, { dest: 'b', first: 'missing' }]), /found 0/);
});

test('T7 replaces only words whose hash is listed', () => {
  assert.equal(t7('hi Example-Login and example-login2', [EXAMPLE]), 'hi fixture-maintainer and example-login2');
  assert.equal(t7('unchanged', []), 'unchanged');
});

test('transformText applies T2-T4 to tests only', () => {
  const src = "SKID_X\ntest('a', () => {});\n";
  assert.equal(transformText('schema', src), src);
  assert.match(transformText('lib', src), /^CIM_X/);
  assert.match(transformText('test', src, { override: { skip: [{ test: 'a', why: 'w' }] } }), /skip: 'w'/);
});

test('exportNames reads declarations and export lists', () => {
  assert.deepEqual(exportNames('export function a() {}\nexport const b = 1;\nexport { c, d as e } from "./x";\nexport default 1;\n'),
    ['a', 'b', 'default', 'e', 'c'].sort());
});

test('the real tree has no parity problems', async () => {
  assert.deepEqual((await checkParity({})).problems, []);
});

// ---- temp trees ---------------------------------------------------------------------------
function writeAt(root, rel, text) {
  mkdirSync(dirname(join(root, rel)), { recursive: true });
  writeFileSync(join(root, rel), text);
}

function makeRoot(donorSha, batch) {
  const root = mkdtempSync(join(tmpdir(), 'fr06-root-'));
  const manifest = {
    donor: { repo: 'x/y', sha: donorSha },
    transforms: {}, localChanges: { L1: 'a local change' }, loginHashes: [EXAMPLE],
    cimmeriaOwned: ['factory/upstream/**'], batches: ['FR-90'], dropped: [], deferred: [],
  };
  writeAt(root, 'factory/upstream/manifest.json', `${JSON.stringify(manifest)}\n`);
  writeAt(root, 'factory/upstream/batches/FR-90.json', `${JSON.stringify(batch)}\n`);
  return root;
}

const emptyBatch = { batch: 'FR-90', imported: false, libs: [], tests: [], schemas: [], fixtures: [], hand: [], overrides: {}, hashes: {}, exports: {} };

test('checkParity reports a wrong hash, a stray file and a missing local id', async () => {
  const root = makeRoot('0'.repeat(40), {
    ...emptyBatch, imported: true, libs: ['a'],
    hashes: { 'factory/lib/a.mjs': { source: 's', dest: 'deadbeef', base: 'deadbeef' } },
    overrides: { 'factory/lib/a.mjs': { local: ['L9'] } },
  });
  writeAt(root, 'factory/lib/a.mjs', 'export const a = 1;\n');
  writeAt(root, 'factory/lib/stray.mjs', 'export {};\n');
  const { problems } = await checkParity({ root });
  assert.ok(problems.some((p) => /factory\/lib\/a\.mjs changed without record-local/.test(p)), problems.join('\n'));
  assert.ok(problems.some((p) => /stray\.mjs is claimed by no imported batch/.test(p)));
  assert.ok(problems.some((p) => /unknown local change L9/.test(p)));
});

test('import, record-local and the donor re-derive round-trip against a real git donor', async () => {
  const donor = mkdtempSync(join(tmpdir(), 'fr06-donor-'));
  const run = (...a) => execFileSync('git', ['-C', donor, '-c', 'user.name=t', '-c', 'user.email=t@example.invalid', '-c', 'commit.gpgsign=false', ...a], { stdio: 'pipe' });
  run('init', '-q');
  writeAt(donor, 'factory/lib/a.mjs', "export const a = 'skid-factory';\r\nexport function f() {}\r\n");
  writeAt(donor, 'tests/a.test.mjs', "import test from 'node:test';\ntest('one', () => {});\ntest('two', () => {});\n");
  run('add', '-A');
  run('commit', '-q', '-m', 'donor');
  const sha = run('rev-parse', 'HEAD').toString().trim();

  const root = makeRoot(sha, {
    ...emptyBatch, libs: ['a'], tests: ['a'],
    overrides: { 'factory/tests/a.test.mjs': { split: [
      { dest: 'factory/tests/a-1.test.mjs', first: 'one' }, { dest: 'factory/tests/a-2.test.mjs', first: 'two' }] } },
  });
  const done = importBatch({ root, donor, batch: 'FR-90' });
  assert.deepEqual(done.sort(), ['factory/lib/a.mjs', 'factory/tests/a-1.test.mjs', 'factory/tests/a-2.test.mjs']);
  assert.equal(readFileSync(join(root, 'factory/lib/a.mjs'), 'utf8'), "export const a = 'cimmeria-factory';\nexport function f() {}\n");
  assert.deepEqual((await checkParity({ root, donor })).problems, []);

  const before = readFileSync(join(root, 'factory/upstream/batches/FR-90.json'), 'utf8');
  importBatch({ root, donor, batch: 'FR-90' });
  assert.equal(readFileSync(join(root, 'factory/upstream/batches/FR-90.json'), 'utf8'), before, 'import is idempotent');

  // A hand edit without record-local fails; with it, the base still re-derives from the donor.
  writeAt(root, 'factory/lib/a.mjs', "export const a = 'edited';\nexport function f() {}\n");
  assert.ok((await checkParity({ root })).problems.some((p) => /changed without record-local/.test(p)));
  recordLocal({ root, dests: ['factory/lib/a.mjs'], id: 'L1', why: 'test edit' });
  assert.deepEqual((await checkParity({ root, donor })).problems, []);
  assert.throws(() => recordLocal({ root, dests: ['factory/lib/a.mjs'], id: 'L7', why: 'x' }), /not in manifest/);

  assert.throws(() => importBatch({ root, donor, batch: 'FR-90' }), /refusing to overwrite/);
  importBatch({ root, donor, batch: 'FR-90', force: true });
  assert.equal(readFileSync(join(root, 'factory/lib/a.mjs'), 'utf8'), "export const a = 'cimmeria-factory';\nexport function f() {}\n");
});

test('sync.mjs runs its entry point through a junction and still exits 1', () => {
  const link = join(mkdtempSync(join(tmpdir(), 'fr06-link-')), 'upstream');
  symlinkSync(dirname(fileURLToPath(new URL('../upstream/sync.mjs', import.meta.url))), link, 'junction');
  const r = spawnSync(process.execPath, [join(link, 'sync.mjs'), 'bogus'], { encoding: 'utf8' });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /usage/);
});
