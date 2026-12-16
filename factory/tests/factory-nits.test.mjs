import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BLOCKING_REASONS, ORIGINALITY_REASONS, judgeFinding, judgeFindings, findingCounts, demotionNote, ruleOf } from '../lib/policy.mjs';
import { itemKey, areaOf, readNits, renderNits, mergeNits, settleItems, openByArea, fixedMarker, fixedIds, recordNits, settleNits, NITS_TITLE } from '../lib/nits.mjs';
import { route, routeNits, ROSTER, NIT_GROUPS_MAX } from '../lib/routes.mjs';
import { planEffects, pushMode, dedupeComments } from '../lib/effects.mjs';
import { AGENT_LABEL_ALLOW, LABELS } from '../lib/config.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');

/** An in-memory stand-in for the GitHub client: one repository, issues by number. */
function fakeGh() {
  const issues = new Map();
  let clock = 0;
  const bump = () => `2026-12-15T00:00:${String(++clock).padStart(2, '0')}Z`;
  const gh = {
    writes: [],
    ignorePatch: false,
    beforeNextGet: null,
    issues,
    async paged(path) {
      if (!path.includes('labels=factory%3Anits') && !path.includes('labels=factory:nits')) return [];
      return [...issues.values()].filter((i) => i.state === 'open' && i.labels.some((l) => l.name === LABELS.nits)).map((i) => ({ ...i }));
    },
    async req(method, path, body) {
      if (method !== 'GET') gh.writes.push([method, path]);
      if (method === 'POST' && path === '/repos/{repo}/issues') {
        const made = { number: 7 + issues.size, title: body.title, body: body.body, labels: body.labels.map((name) => ({ name })), state: 'open', updated_at: bump() };
        issues.set(made.number, made);
        return { ...made };
      }
      const m = /^\/repos\/\{repo\}\/issues\/(\d+)$/.exec(path);
      if (!m) throw new Error(`unexpected ${method} ${path}`);
      const it = issues.get(Number(m[1]));
      if (method === 'GET') {
        if (gh.beforeNextGet) { const hook = gh.beforeNextGet; gh.beforeNextGet = null; hook(it); }
        return { ...it };
      }
      if (method === 'PATCH') {
        if (!gh.ignorePatch) { it.body = body.body; it.updated_at = bump(); }
        return { ...it };
      }
      throw new Error(`unexpected ${method} ${path}`);
    },
  };
  return gh;
}

const nit = (over = {}) => ({ path: 'Source/SkidPatrolCore/Save.cpp', line: 12, rule: 'correctness-bug', text: 'Save slot is never freed.', pr: 4, ...over });
const keyOf = (over) => itemKey(nit(over));

// ---- policy: what blocks a PR -------------------------------------------------------------

test('policy: the four reasons are the code-reviewer enum, and originality may block on one', () => {
  assert.deepEqual([...BLOCKING_REASONS], ['breaks-build-or-criteria', 'correctness-bug', 'breaks-repo-rule', 'hard-to-reverse']);
  assert.deepEqual([...ORIGINALITY_REASONS], ['breaks-repo-rule']);
  const schema = JSON.parse(read('factory/schemas/code-reviewer.json'));
  const enumVals = schema.properties.comments.items.properties.blocking_reason.enum;
  assert.deepEqual(enumVals.filter((v) => v !== null), [...BLOCKING_REASONS]);
});

test('policy: a blocking claim with no reason is demoted to a nit, and the reason is kept for the review', () => {
  const j = judgeFinding({ severity: 'blocking', blocking_reason: null, path: 'a.cpp', line: 1 });
  assert.equal(j.severity, 'nit');
  assert.equal(j.blocking_reason, null);
  assert.equal(j.demoted, 'no blocking reason named');
});

test('policy: a reason outside the reviewer\'s list is demoted', () => {
  const j = judgeFinding({ severity: 'blocking', blocking_reason: 'vibes' }, 'code-reviewer');
  assert.equal(j.severity, 'nit');
  assert.match(j.demoted, /"vibes" is not a reason code-reviewer may block on/);
  const o = judgeFinding({ severity: 'blocking', blocking_reason: 'hard-to-reverse' }, 'originality-reviewer');
  assert.equal(o.severity, 'nit', 'originality blocks on breaks-repo-rule only');
  assert.match(o.demoted, /originality-reviewer/);
});

test('policy: correctness-bug and ci_covered need evidence, or they are nits', () => {
  const noEvidence = judgeFinding({ severity: 'blocking', blocking_reason: 'correctness-bug', evidence: '  ' });
  assert.equal(noEvidence.severity, 'nit');
  assert.equal(noEvidence.demoted, 'correctness-bug without evidence');
  const withEvidence = judgeFinding({ severity: 'blocking', blocking_reason: 'correctness-bug', evidence: 'Load(0) returns garbage' });
  assert.equal(withEvidence.severity, 'blocking');
  const ci = judgeFinding({ severity: 'blocking', blocking_reason: 'breaks-build-or-criteria', ci_covered: true });
  assert.equal(ci.severity, 'nit');
  assert.match(ci.demoted, /CI already fails/);
  const ciEv = judgeFinding({ severity: 'blocking', blocking_reason: 'breaks-build-or-criteria', ci_covered: true, evidence: 'Factory CI: compile step' });
  assert.equal(ciEv.severity, 'blocking');
});

test('policy: a hard-to-reverse finding with a reason and no evidence still blocks', () => {
  const j = judgeFinding({ severity: 'blocking', blocking_reason: 'hard-to-reverse', evidence: '' });
  assert.equal(j.severity, 'blocking');
});

test('policy: originality blocks only on breaks-repo-rule; a close resemblance is a nit', () => {
  assert.equal(judgeFinding({ severity: 'blocking', blocking_reason: 'breaks-repo-rule' }, 'originality-reviewer').severity, 'blocking');
  assert.equal(judgeFinding({ severity: 'nit', blocking_reason: null }, 'originality-reviewer').severity, 'nit');
});

test('policy: counts and the demotion note describe what was judged', () => {
  const judged = judgeFindings([
    { severity: 'blocking', blocking_reason: 'correctness-bug', evidence: 'x' },
    { severity: 'blocking', blocking_reason: null },
    { severity: 'blocking', blocking_reason: 'correctness-bug', evidence: '' },
    { severity: 'nit', blocking_reason: null },
  ]);
  assert.deepEqual(findingCounts(judged), { blocking: 1, nits: 3, demoted: 2, reasons: { 'correctness-bug': 1 } });
  assert.equal(demotionNote(judged), '2 findings demoted to nits: no blocking reason named; correctness-bug without evidence.');
  assert.equal(demotionNote([]), '');
});

test('policy: a nit files under its first lens, else its reason, else nit', () => {
  assert.equal(ruleOf({ lenses: ['contract', 'bugs'] }), 'bugs');
  assert.equal(ruleOf({ blocking_reason: null }), 'nit');
  assert.equal(ruleOf({ lenses: [], blocking_reason: 'hard-to-reverse' }), 'hard-to-reverse');
});

// ---- reviews: nits never block, and the review says so --------------------------------------

test('a review of nits only passes: no inline comments, status success, no wake, nits recorded', () => {
  const out = {
    verdict: 'changes', summary_markdown: 'S', contract: [],
    comments: [{ path: 'Source/SkidPatrolCore/A.cpp', line: 4, body: 'Rename this.', severity: 'nit', blocking_reason: null, lenses: ['rules'] }],
  };
  const ctx = { hop: 2, subject: { type: 'pr', number: 9, headRef: 'factory/issue-9', headSha: 'sha9' } };
  const fx = planEffects('code-reviewer', out, ctx);
  const review = fx.find((f) => f.op === 'review');
  assert.equal(review.event, 'COMMENT', 'a pass is never requested as changes');
  assert.deepEqual(review.comments, []);
  assert.match(review.body, /1 nit recorded in the bulk-fix issue/);
  assert.match(review.body, /Nits never block a PR/);
  assert.equal(fx.find((f) => f.op === 'status').state, 'success');
  assert.equal(fx.some((f) => f.op === 'dispatch'), false, 'nits do not wake the implementer');
  const rec = fx.find((f) => f.op === 'recordNits');
  assert.equal(rec.items.length, 1);
  assert.deepEqual({ path: rec.items[0].path, rule: rec.items[0].rule, text: rec.items[0].text, pr: rec.items[0].pr }, { path: 'Source/SkidPatrolCore/A.cpp', rule: 'rules', text: 'Rename this.', pr: 9 });
});

test('a demoted claim in a review shows its reason and does not hold the PR', () => {
  const out = {
    verdict: 'changes', summary_markdown: 'S', contract: [],
    comments: [{ path: 'a.cpp', line: 2, body: 'Probably a leak.', severity: 'blocking', blocking_reason: 'correctness-bug', lenses: ['bugs'] }],
  };
  const fx = planEffects('code-reviewer', out, { hop: 2, subject: { type: 'pr', number: 9, headRef: 'steve/feature', headSha: 'sha9' } });
  const review = fx.find((f) => f.op === 'review');
  assert.equal(review.event, 'COMMENT');
  assert.match(review.body, /1 finding demoted to nits: correctness-bug without evidence/);
});

test('an unknown blocking reason reaches planEffects directly and is demoted, not posted as a blocker', () => {
  const out = {
    verdict: 'changes', summary_markdown: 'S', contract: [],
    comments: [{ path: 'a.cpp', line: 2, body: 'Odd.', severity: 'blocking', blocking_reason: 'vibes', evidence: 'x', lenses: ['bugs'] }],
  };
  const fx = planEffects('code-reviewer', out, { hop: 2, subject: { type: 'pr', number: 9, headRef: 'factory/issue-9', headSha: 'sha9' } });
  assert.deepEqual(fx.find((f) => f.op === 'review').comments, []);
  assert.equal(fx.find((f) => f.op === 'status').state, 'success');
  assert.equal(fx.some((f) => f.op === 'dispatch'), false);
});

test('dedupeComments: same line merges, and any blocking finding makes the merged comment blocking', () => {
  const merged = dedupeComments([
    { path: 'a.cpp', line: 3, body: 'Nit one.', severity: 'nit', blocking_reason: null, lenses: ['rules'] },
    { path: 'a.cpp', line: 3, body: 'Real bug.', severity: 'blocking', blocking_reason: 'correctness-bug', evidence: 'Load(0)', lenses: ['bugs'] },
    { path: 'a.cpp', line: 3, body: 'Nit one.', severity: 'nit', blocking_reason: null, lenses: ['contract'] },
    { path: 'b.cpp', line: 1, body: 'Only nit.', severity: 'nit', blocking_reason: null, lenses: [] },
  ]);
  assert.equal(merged.length, 2);
  const a = merged.find((c) => c.path === 'a.cpp');
  assert.equal(a.severity, 'blocking');
  assert.equal(a.blocking_reason, 'correctness-bug');
  assert.equal(a.evidence, 'Load(0)');
  assert.deepEqual([...a.lenses].sort(), ['bugs', 'contract', 'rules']);
  assert.equal(a.body, 'Nit one.\n\n---\n\nReal bug.', 'bodies join in arrival order; a repeated body is written once');
  assert.equal(merged.find((c) => c.path === 'b.cpp').severity, 'nit');
});

test('originality review: a close resemblance is a nit and the review passes', () => {
  const out = { verdict: 'block', summary_markdown: 'S', findings: [{ path: 'Content/Data/Story/D.csv', line: 2, too_close_to: 'a sequence', why: 'similar pacing', suggestion: 'change the order', severity: 'nit', blocking_reason: null }] };
  const fx = planEffects('originality-reviewer', out, { hop: 1, subject: { type: 'pr', number: 9, headRef: 'steve/story', headSha: 'sha9' } });
  assert.equal(fx.find((f) => f.op === 'review').event, 'COMMENT');
  assert.equal(fx.find((f) => f.op === 'status').state, 'success');
  assert.equal(fx.some((f) => f.op === 'dispatch'), false);
  assert.equal(fx.find((f) => f.op === 'recordNits').items.length, 1);
});

// ---- the bulk-fix issue: checklist, state and writes ----------------------------------------

test('itemKey ignores case and spacing, and a reworded nit is a new item', () => {
  assert.equal(keyOf({ text: 'Save  slot is never freed.' }), keyOf({ text: 'save slot is never freed.' }));
  assert.notEqual(keyOf({ text: 'Save slot is never freed.' }), keyOf({ text: 'Save slot leaks.' }));
  assert.match(keyOf(), /^[0-9a-f]{12}$/);
});

test('areaOf groups by module, then folder, with general and root for the rest', () => {
  assert.equal(areaOf('Source/SkidPatrolCore/Save.cpp'), 'Source/SkidPatrolCore');
  assert.equal(areaOf('docs/factory.md'), 'docs');
  assert.equal(areaOf('README.md'), 'root');
  assert.equal(areaOf('(summary)'), 'general');
  assert.equal(areaOf('Source\\SkidPatrolAI\\Drone.h'), 'Source/SkidPatrolAI');
});

test('a merged nit repeated on later pull requests keeps one item with the last refs and a count', () => {
  let state = { v: 1, dropped: 0, items: [] };
  for (let pr = 1; pr <= 7; pr++) state = mergeNits(state, [nit({ pr })], '2026-12-15T00:00:00Z');
  assert.equal(state.items.length, 1);
  const [item] = state.items;
  assert.equal(item.count, 7);
  assert.equal(item.refs.length, 5, 'refs are capped');
  assert.deepEqual(item.refs.map((r) => r.pr), [3, 4, 5, 6, 7]);
  const { body } = renderNits(state);
  assert.match(body, /\(#3, #4, #5, #6, #7, \+2 more\)/);
});

test('a ticked nit that comes back is reopened: the earlier fix did not hold', () => {
  let state = mergeNits({ v: 1, dropped: 0, items: [] }, [nit({ pr: 1 })]);
  state = settleItems(state, [state.items[0].key], 12);
  assert.equal(state.items[0].checked, true);
  state = mergeNits(state, [nit({ pr: 2 })]);
  assert.equal(state.items[0].checked, false);
});

test('the checklist groups open items by area and the JSON state round-trips', () => {
  let state = mergeNits({ v: 1, dropped: 0, items: [] }, [
    nit({ path: 'docs/factory.md', line: 3, rule: 'rules', text: 'Say what it means.', pr: 1 }),
    nit({ pr: 1 }),
    nit({ path: 'Source/SkidPatrolAI/Drone.h', line: 9, rule: 'bugs', text: 'Null check.', pr: 2 }),
  ]);
  state = settleItems(state, [itemKey(nit({ pr: 1 }))], 30);
  const { body } = renderNits(state);
  const headers = body.match(/^### .*$/gm);
  assert.deepEqual(headers, ['### `docs`', '### `Source/SkidPatrolAI`', '### `Source/SkidPatrolCore`']);
  assert.match(body, /- \[x\] \*\*correctness-bug\*\* `Source\/SkidPatrolCore\/Save\.cpp:12`/);
  assert.match(body, /2 open, 1 done\./);
  const back = readNits(body);
  assert.equal(back.items.length, 3);
  assert.equal(back.items.find((i) => i.key === itemKey(nit({ pr: 1 }))).checked, true);
});

test('a person ticking a checkbox by hand marks the item done', () => {
  const state = mergeNits({ v: 1, dropped: 0, items: [] }, [nit({ pr: 1 })]);
  const body = renderNits(state).body.replace('- [ ]', '- [x]');
  const back = readNits(body);
  assert.equal(back.items[0].checked, true);
});

test('state text cannot break out of the hidden marker', () => {
  const state = mergeNits({ v: 1, dropped: 0, items: [] }, [nit({ text: 'hi --> <script>x</script>', pr: 1 })]);
  const { body } = renderNits(state);
  assert.doesNotMatch(body, /<script>/);
  assert.equal(readNits(body).items[0].text, 'hi --> <script>x</script>'.slice(0, 1000));
});

test('a checklist over the size cap drops checked items first and counts them; open items stay', () => {
  const long = 'x'.repeat(300);
  let state = { v: 1, dropped: 0, items: [] };
  const now = '2026-12-15T00:00:00Z';
  state = mergeNits(state, Array.from({ length: 300 }, (_, i) => nit({ text: `${long} done ${i}`, pr: 1, line: i + 1 })), now);
  state = settleItems(state, state.items.slice(0, 300).map((i) => i.key), 9);
  state = mergeNits(state, Array.from({ length: 50 }, (_, i) => nit({ text: `${long} open ${i}`, pr: 2, line: i + 1, rule: 'rules' })), now);
  const { body, items, dropped } = renderNits(state);
  assert.ok(body.length <= 60000, `body is ${body.length}`);
  assert.ok(dropped > 0);
  assert.equal(items.filter((i) => !i.checked).length, 50, 'every open item survives');
  assert.match(body, /dropped to fit this issue/);
});

test('a corrupt hidden state is refused rather than overwritten', () => {
  assert.throws(() => readNits('<!-- cimmeria-factory:nits {not json} -->'), /not valid JSON/);
  assert.throws(() => readNits('<!-- cimmeria-factory:nits {"items":"x"} -->'), /no items list/);
});

test('openByArea lists only unticked items under their area', () => {
  let state = mergeNits({ v: 1, dropped: 0, items: [] }, [nit({ pr: 1 }), nit({ path: 'docs/x.md', text: 'd', pr: 1 })]);
  state = settleItems(state, [itemKey(nit({ pr: 1 }))], 3);
  const groups = openByArea(state);
  assert.deepEqual([...groups.keys()], ['docs']);
});

test('fixedMarker and fixedIds round-trip, and malformed keys are ignored', () => {
  const keys = ['0123456789ab', 'ffffffffffff'];
  assert.deepEqual(fixedIds(`text\n${fixedMarker(keys)}\n`), keys);
  assert.deepEqual(fixedIds(`${fixedMarker(['0123456789ab', 'NOPE'])}`), ['0123456789ab']);
  assert.deepEqual(fixedIds('no marker here'), []);
});

test('recordNits creates the bulk-fix issue on first use and labels it factory:nits', async () => {
  const gh = fakeGh();
  const r = await recordNits(gh, [nit({ pr: 4 })], { now: '2026-12-15T00:00:00Z' });
  assert.equal(r.created, true);
  const created = gh.issues.get(r.number);
  assert.equal(created.title, NITS_TITLE);
  assert.deepEqual(created.labels.map((l) => l.name), [LABELS.nits]);
  assert.equal(readNits(created.body).items.length, 1);
});

test('recordNits on the second call edits the same issue and keeps the first nit', async () => {
  const gh = fakeGh();
  await recordNits(gh, [nit({ pr: 4 })], { now: '2026-12-15T00:00:00Z' });
  const second = await recordNits(gh, [nit({ path: 'docs/factory.md', rule: 'rules', text: 'Say it.', pr: 5 })], { now: '2026-12-15T00:00:00Z' });
  assert.equal(second.created, false);
  assert.equal(gh.issues.size, 1);
  const keys = readNits(gh.issues.get(second.number).body).items.map((i) => i.key).sort();
  assert.deepEqual(keys, [itemKey(nit()), itemKey({ path: 'docs/factory.md', rule: 'rules', text: 'Say it.' })].sort());
});

test('a write that another writer overtakes is retried from a fresh read, and no nit is lost', async () => {
  const gh = fakeGh();
  await recordNits(gh, [nit({ pr: 4 })], { now: '2026-12-15T00:00:00Z' });
  const other = nit({ path: 'docs/x.md', rule: 'rules', text: 'Another writer.', pr: 6 });
  gh.beforeNextGet = (it) => { it.body = renderNits(mergeNits(readNits(it.body), [other], '2026-12-15T00:00:01Z')).body; it.updated_at = '2026-12-15T00:00:09Z'; };
  const mine = nit({ path: 'docs/y.md', rule: 'rules', text: 'Mine.', pr: 7 });
  const r = await recordNits(gh, [mine], { now: '2026-12-15T00:00:02Z' });
  const keys = readNits(gh.issues.get(r.number).body).items.map((i) => i.key);
  for (const k of [itemKey(nit()), itemKey(other), itemKey(mine)]) assert.ok(keys.includes(k), `missing ${k}`);
});

test('a write overtaken within the same second is still retried (updated_at is only one-second granular)', async () => {
  const gh = fakeGh();
  await recordNits(gh, [nit({ pr: 4 })], { now: '2026-12-15T00:00:00Z' });
  const other = nit({ path: 'docs/same.md', rule: 'rules', text: 'Same second.', pr: 9 });
  // The other writer's edit lands with the same updated_at the reader saw: only the body shows the change.
  gh.beforeNextGet = (it) => { it.body = renderNits(mergeNits(readNits(it.body), [other], '2026-12-15T00:00:01Z')).body; };
  const mine = nit({ path: 'docs/mine.md', rule: 'rules', text: 'Mine too.', pr: 10 });
  const r = await recordNits(gh, [mine], { now: '2026-12-15T00:00:02Z' });
  const keys = readNits(gh.issues.get(r.number).body).items.map((i) => i.key);
  for (const k of [itemKey(nit()), itemKey(other), itemKey(mine)]) assert.ok(keys.includes(k), `missing ${k}`);
});

test('a write that never verifies gives up after three attempts instead of reporting success', async () => {
  const gh = fakeGh();
  await recordNits(gh, [nit({ pr: 4 })], { now: '2026-12-15T00:00:00Z' });
  gh.ignorePatch = true;
  await assert.rejects(recordNits(gh, [nit({ path: 'docs/z.md', rule: 'rules', text: 'Lost.', pr: 8 })], { now: '2026-12-15T00:00:03Z' }), /kept changing|not recorded/);
  assert.equal(gh.writes.filter(([m]) => m === 'PATCH').length, 3, 'three attempts, each verified and failed');
});

test('settleNits ticks only the keys a merged sweep fixed', async () => {
  const gh = fakeGh();
  const a = nit({ pr: 1 });
  const b = nit({ path: 'docs/x.md', rule: 'rules', text: 'Keep me open.', pr: 1 });
  const r = await recordNits(gh, [a, b], { now: '2026-12-15T00:00:00Z' });
  await settleNits(gh, [itemKey(a)], 42);
  const items = readNits(gh.issues.get(r.number).body).items;
  assert.equal(items.find((i) => i.key === itemKey(a)).checked, true);
  assert.equal(items.find((i) => i.key === itemKey(b)).checked, false);
});

test('settleNits retries when another writer overtakes it within the same second', async () => {
  const gh = fakeGh();
  const a = nit({ pr: 1 });
  const b = nit({ path: 'docs/x.md', rule: 'rules', text: 'Second.', pr: 1 });
  const r = await recordNits(gh, [a, b], { now: '2026-12-15T00:00:00Z' });
  const late = nit({ path: 'docs/late.md', rule: 'rules', text: 'Arrived mid-settle.', pr: 5 });
  gh.beforeNextGet = (it) => { it.body = renderNits(mergeNits(readNits(it.body), [late], '2026-12-15T00:00:01Z')).body; };
  await settleNits(gh, [itemKey(a)], 42);
  const items = readNits(gh.issues.get(r.number).body).items;
  assert.equal(items.find((i) => i.key === itemKey(a)).checked, true);
  assert.ok(items.some((i) => i.key === itemKey(late)), 'the overtaking writer item survives');
});

test('settleNits does nothing when there is no nits issue', async () => {
  const gh = fakeGh();
  assert.equal(await settleNits(gh, [itemKey(nit())], 3), null);
  assert.equal(gh.issues.size, 0);
});

// ---- routing and push mode ------------------------------------------------------------------

const openItem = (over = {}) => ({ key: itemKey(nit(over)), area: areaOf(over.path ?? nit().path), path: nit().path, line: 12, rule: 'correctness-bug', text: 'x', ...over });

test('routeNits ignores an empty checklist and a missing issue', () => {
  assert.match(routeNits({}).ignore, /no bulk-fix nits issue/);
  assert.match(routeNits({ nits: { number: 3, open: [] } }).ignore, /no open items/);
});

test('routeNits wakes one sweep for a small checklist, on the windows lane when it touches Source/', () => {
  const r = routeNits({ nits: { number: 50, open: [openItem(), openItem({ path: 'docs/x.md', text: 'd' })] } });
  assert.equal(r.wake.length, 1);
  const [w] = r.wake;
  assert.equal(w.agent, 'nit-sweeper');
  assert.equal(w.subject.type, 'nits');
  assert.equal(w.subject.number, 50);
  assert.equal(w.subject.area, 'all');
  assert.equal(w.subject.items.length, 2);
  assert.equal(w.lane, 'windows');
  assert.equal(w.data.items.length, 2);
});

test('routeNits splits a long checklist by area and notes the groups that wait', () => {
  const areas = ['Source/SkidPatrolCore', 'Source/SkidPatrolAI', 'Source/SkidPatrolSkid', 'docs', 'tests', 'plugins', 'factory'];
  const open = areas.flatMap((a, ai) => Array.from({ length: 2 }, (_, i) => openItem({ path: `${a}/f${i}.x`, text: `t${ai}${i}` })));
  const r = routeNits({ nits: { number: 50, open } });
  assert.equal(r.wake.length, NIT_GROUPS_MAX);
  assert.match(r.notice, /1 more area/);
  assert.equal(r.wake.every((w) => w.subject.area !== 'all'), true);
});

test('route sends schedule and manual dispatch to the sweep, and nothing else', () => {
  const ctx = { nits: { number: 50, open: [openItem()] } };
  assert.equal(route('schedule', {}, ctx).wake[0].agent, 'nit-sweeper');
  assert.equal(route('workflow_dispatch', {}, ctx).wake[0].agent, 'nit-sweeper');
});

test('nit-sweeper is on the roster and its prompt file agrees with it', { skip: 'R3: reads plugins/cimmeria-factory/agents/nit-sweeper.md' }, () => {
  assert.deepEqual({ lane: ROSTER['nit-sweeper'].lane, model: ROSTER['nit-sweeper'].model, effort: ROSTER['nit-sweeper'].effort }, { lane: 'hosted', model: 'haiku', effort: 'medium' });
  const md = read('plugins/cimmeria-factory/agents/nit-sweeper.md');
  assert.match(md, /^model: haiku$/m);
  assert.match(md, /^effort: medium$/m);
});

test('pushMode: the sweeper and every pull request fast-forward; an issue branch leases', () => {
  assert.equal(pushMode('nit-sweeper', { type: 'nits' }), 'ff');
  assert.equal(pushMode('cpp-implementer', { type: 'pr' }), 'ff');
  assert.equal(pushMode('cpp-implementer', { type: 'issue' }), 'lease');
});

test('labels: factory:nits is never agent-applicable', () => {
  assert.equal(LABELS.nits, 'factory:nits');
  assert.equal(AGENT_LABEL_ALLOW.some((re) => re.test(LABELS.nits)), false);
});

// ---- the sweeper's effects ------------------------------------------------------------------

const K1 = itemKey(nit({ pr: 1 }));
const K2 = itemKey({ path: 'docs/x.md', rule: 'rules', text: 'Second.' });
const sweepSubject = { type: 'nits', number: 50, area: 'Source/SkidPatrolCore', items: [K1, K2] };

test('a sweep that fixed offered items opens one pull request carrying the fixed marker', () => {
  const out = {
    status: 'ready', branch: 'factory/nits-core-2026-12-15', title: 'Nits: core', body_markdown: 'Tidied.',
    items_fixed: [K1, 'aaaaaaaaaaaa'],
  };
  const fx = planEffects('nit-sweeper', out, { hop: 1, subject: sweepSubject, defaultBranch: 'main', pushed: true });
  const pr = fx.find((f) => f.op === 'createPr');
  assert.equal(pr.head, 'factory/nits-core-2026-12-15');
  assert.equal(pr.base, 'main');
  assert.ok(pr.body.includes(fixedMarker([K1])), 'the marker lists the fixed keys');
  assert.doesNotMatch(pr.body, /aaaaaaaaaaaa/, 'a key the sweep was not offered is dropped');
  assert.deepEqual(fixedIds(pr.body), [K1]);
});

test('a sweep that is blocked comments on the nits issue and opens nothing', () => {
  const out = { status: 'blocked', branch: 'factory/nits-core-2026-12-15', title: 'Nits', body_markdown: 'No tests to run.', items_fixed: [] };
  const fx = planEffects('nit-sweeper', out, { hop: 1, subject: sweepSubject, defaultBranch: 'main' });
  assert.equal(fx.some((f) => f.op === 'createPr'), false);
  const c = fx.find((f) => f.op === 'comment');
  assert.equal(c.issue, 50);
  assert.match(c.body, /Sweep blocked/);
});

test('a ready sweep with no new commits, or none of the offered items, is reported, not opened', () => {
  const out = { status: 'ready', branch: 'factory/nits-core-2026-12-15', title: 'Nits', body_markdown: 'b', items_fixed: [K1] };
  const noPush = planEffects('nit-sweeper', out, { hop: 1, subject: sweepSubject, defaultBranch: 'main', pushed: false });
  assert.equal(noPush.some((f) => f.op === 'createPr'), false);
  assert.match(noPush.find((f) => f.op === 'comment').body, /no new commits/);
  const none = planEffects('nit-sweeper', { ...out, items_fixed: ['aaaaaaaaaaaa'] }, { hop: 1, subject: sweepSubject, defaultBranch: 'main', pushed: true });
  assert.equal(none.some((f) => f.op === 'createPr'), false);
  assert.match(none.find((f) => f.op === 'comment').body, /fixed none of the listed items/);
});

test('a sweep must work on a factory/nits- branch', () => {
  const out = { status: 'ready', branch: 'feature/nits', title: 'Nits', body_markdown: 'b', items_fixed: [K1] };
  assert.throws(() => planEffects('nit-sweeper', out, { hop: 1, subject: sweepSubject, defaultBranch: 'main', pushed: true }), /not a factory\/nits- branch/);
});

test('the bulk-fix nits issue never wakes triage when the factory opens it', () => {
  const env = { FACTORY_BOT_LOGIN: 'cimmeria-factory[bot]' };
  const issue = { number: 80, title: 'Non-blocking nits (bulk fix)', labels: [{ name: LABELS.nits }] };
  const r = route('issues', { action: 'opened', sender: { login: 'cimmeria-factory[bot]', type: 'Bot' }, issue }, { env });
  assert.deepEqual(r.wake, []);
  assert.match(r.ignore, /nits issue/);
  assert.equal(route('issues', { action: 'opened', sender: { login: 'cimmeria-factory[bot]', type: 'Bot' }, issue: { ...issue, labels: [] } }, { env }).wake[0].agent, 'triage');
});

// ---- the nits issue is created by one writer only (#105) ----------------------------------

test('nits create race: a second writer that also POSTed closes its own issue and merges into the older one', async () => {
  const gh = fakeGh();
  const real = gh.req.bind(gh);
  gh.req = async (method, path, body) => {
    if (method === 'PATCH' && body?.state === 'closed') {
      gh.writes.push([method, path]);
      const n = Number(/(\d+)$/.exec(path)[1]);
      gh.issues.get(n).state = 'closed';
      return { ...gh.issues.get(n) };
    }
    if (method === 'POST' && path === '/repos/{repo}/issues' && !gh.raced) {
      // The other writer's POST lands while ours is in flight: its issue is older (#3) and ours is #7.
      gh.raced = true;
      const made = await real(method, path, body);
      gh.issues.get(made.number).created_at = '2026-12-15T00:00:02Z';
      gh.issues.set(3, { number: 3, title: NITS_TITLE, body: renderNits(mergeNits({ v: 1, dropped: 0, items: [] }, [nit({ text: 'The older writer item.' })])).body, labels: [{ name: LABELS.nits }], state: 'open', created_at: '2026-12-15T00:00:01Z', updated_at: '2026-12-15T00:00:01Z' });
      // The fake lists in insertion order; GitHub lists sort=created, so put #3 first.
      const ordered = [...gh.issues].sort((x, y) => x[0] - y[0]);
      gh.issues.clear();
      for (const [n, it] of ordered) gh.issues.set(n, it);
      return made;
    }
    return real(method, path, body);
  };
  await recordNits(gh, [nit({ text: 'Our item.' })], { now: '2026-12-15T00:00:03Z' });
  const open = [...gh.issues.values()].filter((i) => i.state === 'open');
  assert.deepEqual(open.map((i) => i.number), [3], 'exactly one open nits issue, the oldest');
  assert.equal(gh.issues.get(7).state, 'closed', 'our own duplicate is closed');
  const texts = readNits(gh.issues.get(3).body).items.map((i) => i.text).sort();
  assert.deepEqual(texts, ['Our item.', 'The older writer item.'], 'both items end up on the surviving issue');
});
