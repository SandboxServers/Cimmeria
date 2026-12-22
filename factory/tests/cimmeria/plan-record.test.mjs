// The stage record: round trip, hash coverage, the read gate, bot-only lookup, intake text, and the shape checks.
import test from 'node:test';
import assert from 'node:assert/strict';
import { safeText } from '../../cimmeria/code/status.mjs';
import {
  canonical,
  checkRecord,
  makeRecord,
  readable,
  readRecord,
  recordSha,
  renderRecord,
  stageComments,
} from '../../cimmeria/plan/record.mjs';

const BOT = 'cimmeria-factory[bot]';
const BASE = { issue: 2404, gen: 900, run: 456, base_sha: '1'.repeat(40), issue_hash: '2'.repeat(16) };
const HASH = { intake: 'a'.repeat(64), research: 'b'.repeat(64), refine: 'c'.repeat(64) };
const TRICKY = 'Ping @octo-cat <!-- marker --> ```js fence ``` </details> `tick` Fixes #12 and more';
const FROM = {
  research: [{ stage: 'intake', sha: HASH.intake }],
  refine: [
    { stage: 'intake', sha: HASH.intake },
    { stage: 'research', sha: HASH.research },
  ],
  plan: [
    { stage: 'intake', sha: HASH.intake },
    { stage: 'research', sha: HASH.research },
    { stage: 'refine', sha: HASH.refine },
  ],
};
const DATA = {
  research: {
    summary: `Plain summary. ${TRICKY}`,
    findings: [{ text: TRICKY, source: 'fixture/cimmeria/README.md' }],
    unsupported: [{ text: 'Not in a file', source: 'issue' }],
    files: [{ path: 'fixture/cimmeria/x.rs', why: TRICKY }],
    docs: ['docs/a.md'],
    risks: [TRICKY],
    questions: ['Which one?'],
  },
  refine: {
    summary: `Plain summary. ${TRICKY}`,
    criteria: [
      { id: '1', text: TRICKY, origin: 'issue', check: 'Run the test' },
      { id: '2', text: 'Added text', origin: 'added', check: 'Look' },
    ],
    out_of_scope: ['Nothing else'],
    risk: 'low',
    questions: [],
  },
  plan: {
    approach: `Plain summary. ${TRICKY}`,
    parts: [
      { id: 'p1', title: TRICKY, depends_on: [], criteria: ['1'], files: ['a.mjs'], steps: ['Write it'], tests: ['Run it'] },
    ],
    verify: ['node --test'],
    docs: [],
    estimate: { files: 2, lines: 40 },
    too_big: false,
    questions: ['Ok?'],
  },
};

const build = (stage, data = DATA[stage]) => makeRecord({ ...BASE, stage, from: FROM[stage], verdict: 'go', data });
const SAMPLES = { research: build('research'), refine: build('refine'), plan: build('plan') };

/** Paths to every string and number leaf of `data`. */
function leafPaths(value, path = []) {
  if (typeof value === 'string' || typeof value === 'number') return [path];
  if (Array.isArray(value)) return value.flatMap((item, i) => leafPaths(item, [...path, i]));
  if (value && typeof value === 'object') return Object.keys(value).flatMap((key) => leafPaths(value[key], [...path, key]));
  return [];
}

/** A copy of the record with one leaf of `data` changed. */
function withLeaf(record, path) {
  const copy = structuredClone(record);
  let node = copy.data;
  for (const key of path.slice(0, -1)) node = node[key];
  const last = path.at(-1);
  node[last] = typeof node[last] === 'number' ? node[last] + 1 : `${node[last]} changed`;
  return copy;
}

function reverseKeys(value) {
  if (Array.isArray(value)) return value.map((item) => reverseKeys(item));
  if (value && typeof value === 'object') {
    const out = {};
    for (const key of Object.keys(value).reverse()) out[key] = reverseKeys(value[key]);
    return out;
  }
  return value;
}

const bot = (id, body, extra = {}) => ({
  id,
  user: { login: BOT },
  body,
  created_at: '2026-12-01T00:00:00Z',
  updated_at: '2026-12-01T00:00:00Z',
  ...extra,
});

test('each posted stage reads back to the same record', () => {
  for (const [stage, record] of Object.entries(SAMPLES)) {
    const body = renderRecord(record);
    assert.equal(
      body.split('\n')[0],
      `<!-- cimmeria-factory:stage v1 stage=${stage} issue=2404 gen=900 run=456 sha=${recordSha(record)} -->`,
    );
    assert.deepEqual(readRecord(body), record);
    assert.equal(recordSha(readRecord(body)), recordSha(record));
  }
});

test('changing any field of data changes the readable part, the JSON and the hash', () => {
  for (const [stage, record] of Object.entries(SAMPLES)) {
    const body = renderRecord(record);
    const paths = leafPaths(record.data);
    assert.ok(paths.length > 5, `${stage} has leaves to change`);
    for (const path of paths) {
      const changed = withLeaf(record, path);
      assert.notEqual(recordSha(changed), recordSha(record), `${stage} ${path.join('.')} changes the hash`);
      assert.notEqual(renderRecord(changed), body, `${stage} ${path.join('.')} changes the body`);
    }
  }
});

test('one changed character in the readable part, the JSON or the marker reads as null', () => {
  const body = renderRecord(SAMPLES.research);
  const readableEdit = body.replace('Plain summary.', 'Plain summery.');
  const jsonEdit = body.replace('"gen": 900', '"gen": 901');
  const markerEdit = body.replace('gen=900 run', 'gen=900  run');
  for (const edited of [readableEdit, jsonEdit, markerEdit]) {
    assert.notEqual(edited, body);
    assert.equal(readRecord(edited), null);
  }
  assert.deepEqual(readRecord(body.replace(/\n/g, '\r\n')), SAMPLES.research);
  assert.deepEqual(readRecord(`${body}\n\n`), SAMPLES.research);
});

test('a comment by another login is ignored', () => {
  const body = renderRecord(SAMPLES.research);
  const found = stageComments([bot(5, body, { user: { login: 'someone-else' } })], BOT);
  assert.equal(found.research, null);
  assert.equal(found.refine, null);
  assert.equal(found.plan, null);
});

test('a newer broken comment gives record null and never the older good one', () => {
  const body = renderRecord(SAMPLES.research);
  const broken = body.replace('"gen": 900', '"gen": 901');
  const found = stageComments([bot(10, body), bot(20, broken)], BOT.toUpperCase());
  assert.equal(found.research.id, 20);
  assert.equal(found.research.record, null);
  assert.equal(found.research.sha, recordSha(SAMPLES.research));
});

test('stageComments reads the newest good comment and marks an edited one', () => {
  const body = renderRecord(SAMPLES.refine);
  const edited = bot(30, body, { updated_at: '2026-12-02T00:00:00Z' });
  const found = stageComments([bot(12, body), edited], BOT);
  assert.equal(found.refine.id, 30);
  assert.equal(found.refine.edited, true);
  assert.deepEqual(found.refine.record, SAMPLES.refine);
  assert.equal(stageComments([bot(12, body)], BOT).refine.edited, false);
  assert.equal(stageComments([bot(12, 'not a stage comment')], BOT).refine, null);
});

test('intake text stays exact and research text is cleaned', () => {
  const raw = 'Issue @octo ```x``` Fixes #3 &amp; <!-- a -->';
  const intake = makeRecord({
    ...BASE,
    stage: 'intake',
    from: [],
    verdict: 'go',
    data: {
      title: raw,
      body: raw,
      form: 'feature',
      kind: 'bug',
      criteria: [],
      systems: [],
      advisors: [],
      comments: [],
      triage: '',
    },
  });
  assert.equal(intake.data.body, raw);
  assert.equal(SAMPLES.research.data.summary, safeText(`Plain summary. ${TRICKY}`, 4000));
  assert.notEqual(SAMPLES.research.data.summary, `Plain summary. ${TRICKY}`);
});

test('a wrong from chain, an extra key and a body over 60,000 characters throw', () => {
  assert.throws(
    () => makeRecord({ ...BASE, stage: 'refine', from: [...FROM.refine].reverse(), verdict: 'go', data: DATA.refine }),
    TypeError,
  );
  assert.throws(() => checkRecord({ ...SAMPLES.research, extra: 1 }), TypeError);
  const findings = Array.from({ length: 16 }, (_, i) => ({ text: `${'x'.repeat(3900)}${i}`, source: 's' }));
  const big = build('research', { ...DATA.research, findings });
  assert.throws(() => renderRecord(big), RangeError);
});

test('key order does not change the hash', () => {
  const reordered = reverseKeys(SAMPLES.plan);
  assert.equal(canonical(reordered), canonical(SAMPLES.plan));
  assert.equal(recordSha(reordered), recordSha(SAMPLES.plan));
  assert.equal(renderRecord(reordered), renderRecord(SAMPLES.plan));
  assert.match(recordSha(SAMPLES.plan), /^[0-9a-f]{64}$/);
});

test('canonical throws on undefined, a function and a number that is not finite', () => {
  assert.throws(() => canonical({ a: undefined }), TypeError);
  assert.throws(() => canonical([() => 1]), TypeError);
  assert.throws(() => canonical({ a: Number.NaN }), TypeError);
  assert.throws(() => canonical({ a: Number.POSITIVE_INFINITY }), TypeError);
});

test('empty lists leave their headings out', () => {
  const text = readable(SAMPLES.refine);
  assert.match(text, /^## Acceptance criteria/);
  assert.doesNotMatch(text, /### Questions for a person/);
  assert.match(text, /Risk: low/);
  const plain = build('research', {
    summary: '',
    findings: [],
    unsupported: [],
    files: [],
    docs: [],
    risks: [],
    questions: [],
  });
  assert.equal(readable(plain), '## Research');
});
