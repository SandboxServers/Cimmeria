import { test } from 'node:test';
import assert from 'node:assert/strict';
import { planEffects } from '../lib/effects.mjs';
import { execute } from '../lib/github.mjs';
import { playtestFindingMarker, reportKey, findingHash } from '../lib/playtest-findings.mjs';
import { LABELS } from '../lib/config.mjs';

/** An in-memory stand-in for the GitHub client: issues by number, with a hook that runs before the next POST. */
function fakeGh({ firstNumber = 41 } = {}) {
  const issues = new Map();
  let next = firstNumber;
  const gh = {
    writes: [],
    failSearch: false,
    beforePost: null,
    issues,
    async paged(path) {
      if (gh.failSearch) throw new Error('search unavailable');
      if (!path.includes(`labels=${LABELS.playtest}`)) return [];
      return [...issues.values()].filter((i) => i.labels.some((l) => l.name === LABELS.playtest)).map((i) => ({ ...i }));
    },
    async req(method, path, body) {
      if (method === 'POST' && path === '/repos/{repo}/issues') {
        if (gh.beforePost) { const hook = gh.beforePost; gh.beforePost = null; hook(gh); }
        const made = { number: next++, title: body.title, body: body.body, labels: body.labels.map((name) => ({ name })), state: 'open' };
        issues.set(made.number, made);
        gh.writes.push([method, path]);
        return { ...made };
      }
      const m = /^\/repos\/\{repo\}\/issues\/(\d+)$/.exec(path);
      if (method === 'PATCH' && m) {
        const it = issues.get(Number(m[1]));
        if (body.state) it.state = body.state;
        gh.writes.push([method, path]);
        return { ...it };
      }
      throw new Error(`unexpected ${method} ${path}`);
    },
  };
  return gh;
}

const DATA = { build: 'b-17', notes: 'The dock camera drifts left after the second turn.', report_id: 'report-17' };
const OUT = { findings: [{ title: 'Dock camera drifts', body_markdown: 'It drifts left after the second turn.', kind: 'bug', severity: 'minor' }] };
const plan = (data = DATA, out = OUT) => planEffects('playtest-analyst', out, { hop: 1, subject: { type: 'issue', number: 3 }, data });
const markedIssues = (gh, marker) => [...gh.issues.values()].filter((i) => i.body.includes(marker));
const openMarked = (gh, marker) => markedIssues(gh, marker).filter((i) => i.state === 'open');

test('playtest: a finding’s issue carries its marker in the body and as the dedupe key', () => {
  const [fx] = plan();
  assert.equal(fx.op, 'createIssue');
  assert.match(fx.dedupe, /^<!-- cimmeria-factory:playtest-finding report=[0-9a-f]{16} hash=[0-9a-f]{16} -->$/);
  assert.ok(fx.body.includes(fx.dedupe), 'the body must carry the marker the search looks for');
});

test('playtest: the marker is stable for the same report and finding, and differs across findings and reports', () => {
  const [a] = plan();
  const [again] = plan();
  assert.equal(again.dedupe, a.dedupe, 'a replay of the same output names the same finding');
  const two = plan(DATA, { findings: [OUT.findings[0], { ...OUT.findings[0], title: 'Boost cuts out' }] });
  assert.notEqual(two[0].dedupe, two[1].dedupe, 'two findings in one report stay apart');
  const other = plan({ ...DATA, report_id: 'report-18' });
  assert.notEqual(other[0].dedupe, a.dedupe, 'the same finding in another report is a different finding');
  assert.equal(reportKey({ build: 'b', notes: 'n' }), reportKey({ build: 'b', notes: 'n' }));
  assert.equal(findingHash(OUT.findings[0]), findingHash({ ...OUT.findings[0] }));
  assert.equal(playtestFindingMarker(reportKey(DATA), OUT.findings[0]), a.dedupe);
});

test('playtest: running the same effect twice for the same finding creates one issue', async () => {
  const gh = fakeGh();
  const [fx] = plan();
  await execute(gh, [fx]);
  const [replay] = plan();
  const log = await execute(gh, [replay]);
  assert.equal(gh.writes.filter(([m, p]) => m === 'POST' && p === '/repos/{repo}/issues').length, 1, 'one POST for two runs');
  assert.equal(openMarked(gh, fx.dedupe).length, 1);
  assert.equal(log[0].skipped, 'duplicate', 'the replay reports the finding as already filed');
});

test('playtest: a second writer filing the same finding between our search and our POST leaves one open issue', async () => {
  const gh = fakeGh({ firstNumber: 41 });
  const [fx] = plan();
  // The other writer searched before us, found nothing, and posted after our search: its issue is #40, ours will be #41.
  gh.beforePost = (g) => g.issues.set(40, {
    number: 40, title: fx.title, body: fx.body, labels: [{ name: LABELS.playtest }], state: 'open',
  });
  const log = await execute(gh, [fx]);
  assert.deepEqual(openMarked(gh, fx.dedupe).map((i) => i.number), [40], 'the oldest stays open');
  assert.equal(gh.issues.get(41).state, 'closed', 'our later copy is closed as a duplicate');
  assert.equal(log[0].result.number, 40, 'the effect reports the issue that stayed open');
});

test('playtest: a failed search throws before any POST, so no unseen copy is filed', async () => {
  const gh = fakeGh();
  const [fx] = plan();
  gh.failSearch = true;
  await assert.rejects(() => execute(gh, [fx]), /search unavailable/);
  assert.equal(gh.writes.length, 0);
});
