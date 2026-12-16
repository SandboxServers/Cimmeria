// The incremental-review audit (#165). A sampled incremental round gets a read-only shadow full review of the same head;
// the shadow's blocking findings that the round did not match are misses. These tests cover the pure rules, the route,
// the dispatch gates, the shadow's read-only apply (against a recording fake client), the scorecard entry and the report.

import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  parseAuditRate, auditSampleOf, sameFinding, roundFindings, compareAudit, auditDispatch, auditRoundFields, areaOf,
  MAX_AUDIT_FINDINGS, MAX_AUDIT_PATHS, MAX_AUDIT_MISSES,
} from '../lib/review-round.mjs';
import { INCREMENTAL_AUDIT_RATE, MAX_HOPS } from '../lib/config.mjs';
import { route } from '../lib/routes.mjs';
import { applyAudit, dispatchAudit } from '../cli.mjs';
import { runEntry } from '../lib/scorecard.mjs';
import { lifecycle, renderMetrics } from '../lib/metrics.mjs';

const BOT = 'cimmeria-factory[bot]';

// ---------- the rate ----------

test('the default rate is 0: the audit is off until someone sets it', () => {
  assert.equal(INCREMENTAL_AUDIT_RATE, 0);
  assert.deepEqual(parseAuditRate(undefined), { rate: 0, notice: null });
});

test('--audit-rate takes a rate from 0 to 1 for one run, with no notice', () => {
  assert.deepEqual(parseAuditRate('0.25'), { rate: 0.25, notice: null });
  assert.deepEqual(parseAuditRate('1'), { rate: 1, notice: null });
  assert.deepEqual(parseAuditRate(' 0 '), { rate: 0, notice: null });
});

test('an out-of-range or non-numeric --audit-rate falls back to the default, with a logged notice', () => {
  for (const bad of ['1.5', '-0.1', 'abc', '', 'NaN', 'Infinity']) {
    const r = parseAuditRate(bad);
    assert.equal(r.rate, INCREMENTAL_AUDIT_RATE, `rate for ${JSON.stringify(bad)}`);
    assert.match(r.notice, /is not a rate from 0 to 1: using the default/, `notice for ${JSON.stringify(bad)}`);
  }
  assert.equal(parseAuditRate('2', 0.5).rate, 0.5);
});

// ---------- sampling ----------

test('sampling is deterministic per PR and head', () => {
  const a = auditSampleOf({ pr: 165, head: 'abc123', rate: 0.5 });
  for (let i = 0; i < 20; i += 1) assert.equal(auditSampleOf({ pr: 165, head: 'abc123', rate: 0.5 }), a);
});

test('rate 0 samples nothing and rate 1 samples everything', () => {
  for (let i = 0; i < 200; i += 1) {
    assert.equal(auditSampleOf({ pr: 1, head: `h${i}`, rate: 0 }), false);
    assert.equal(auditSampleOf({ pr: 1, head: `h${i}`, rate: 1 }), true);
  }
});

test('a 0.25 rate over synthetic heads lands near 25%', () => {
  const n = 4000;
  let hits = 0;
  for (let i = 0; i < n; i += 1) if (auditSampleOf({ pr: 7, head: `synthetic-head-${i}`, rate: 0.25 })) hits += 1;
  const share = hits / n;
  assert.ok(share > 0.22 && share < 0.28, `sampled share ${share}`);
});

// ---------- matching ----------

const finding = (over = {}) => ({ path: 'src/a.mjs', line: 10, lenses: ['bugs'], fingerprint: 'fp-a', severity: 'blocking', ...over });

test('sameFinding: same path and a line within 3 match; a farther line does not', () => {
  assert.equal(sameFinding(finding({ line: 10 }), finding({ line: 13 })), true);
  assert.equal(sameFinding(finding({ line: 10 }), finding({ line: 14 })), false);
  assert.equal(sameFinding(finding(), finding({ path: 'src/b.mjs' })), false);
});

test('sameFinding: the same fingerprint or an overlapping lens matches; disjoint lenses with other words do not', () => {
  assert.equal(sameFinding(finding({ fingerprint: 'x', lenses: ['bugs'] }), finding({ fingerprint: 'x', lenses: ['perf'] })), true);
  assert.equal(sameFinding(finding({ fingerprint: 'x', lenses: ['bugs'] }), finding({ fingerprint: 'y', lenses: ['bugs', 'perf'] })), true);
  assert.equal(sameFinding(finding({ fingerprint: 'x', lenses: ['bugs'] }), finding({ fingerprint: 'y', lenses: ['perf'] })), false);
});

test('compareAudit: a blocking shadow finding no incremental finding matches is a miss', () => {
  const r = compareAudit({ shadow: [finding()], incremental: [], changed: ['src/a.mjs'] });
  assert.equal(r.audit_result, 'miss');
  assert.equal(r.audit_misses, 1);
  assert.equal(r.audit_missed_in_unchanged, 0);
  assert.deepEqual(r.audit_miss_detail, [{ path: 'src/a.mjs', lens: 'bugs', changed: true, area: areaOf('src/a.mjs') }]);
});

test('compareAudit: a matched finding within 3 lines on the same path is not a miss', () => {
  const r = compareAudit({ shadow: [finding({ line: 10 })], incremental: [finding({ line: 12 })], changed: ['src/a.mjs'] });
  assert.equal(r.audit_result, 'agree');
  assert.equal(r.audit_misses, 0);
  assert.equal(r.audit_findings, 1);
});

test('compareAudit: a nit is counted but is not a miss', () => {
  const r = compareAudit({ shadow: [finding({ severity: 'nit' })], incremental: [], changed: ['src/a.mjs'] });
  assert.equal(r.audit_result, 'agree');
  assert.equal(r.audit_misses, 0);
  assert.equal(r.audit_findings, 1);
});

test('compareAudit: a miss in an unchanged file is counted separately', () => {
  const r = compareAudit({ shadow: [finding({ path: 'docs/x.md' })], incremental: [], changed: ['src/a.mjs'] });
  assert.equal(r.audit_result, 'miss');
  assert.equal(r.audit_misses, 1);
  assert.equal(r.audit_missed_in_unchanged, 1);
  assert.equal(r.audit_miss_detail[0].changed, false);
});

test('compareAudit: the miss detail is capped, the count is exact', () => {
  const shadow = Array.from({ length: MAX_AUDIT_MISSES + 5 }, (_, i) => finding({ path: `src/f${i}.mjs` }));
  const r = compareAudit({ shadow, incremental: [], changed: [] });
  assert.equal(r.audit_misses, MAX_AUDIT_MISSES + 5);
  assert.equal(r.audit_miss_detail.length, MAX_AUDIT_MISSES);
});

// ---------- the round's findings ----------

test('roundFindings: docs hints are left out; resolved threads are found by id', () => {
  const judged = [
    { path: 'src/a.mjs', line: 4, body: 'a', severity: 'blocking', lenses: ['bugs'] },
    { path: 'README.md', line: 1, body: 'hint', severity: 'nit', lenses: [], tag: 'docs-hint' },
  ];
  const threads = [
    { id: 'T1', path: 'src/b.mjs', line: 7, finding: { lenses: ['perf'] }, fingerprint: 'fp-t1' },
    { id: 'T2', path: 'src/c.mjs', line: 2, finding: { lenses: [] }, fingerprint: 'fp-t2' },
  ];
  const rows = roundFindings({ judged, resolutions: [{ thread_id: 'T1' }, { thread_id: 'T9' }], threads });
  assert.equal(rows.length, 2);
  assert.equal(rows[0].path, 'src/a.mjs');
  assert.equal(rows[0].severity, 'blocking');
  assert.deepEqual(rows[1], { path: 'src/b.mjs', line: 7, lenses: ['perf'], fingerprint: 'fp-t1' });
});

// ---------- the dispatch gates ----------

const subject = { type: 'pr', number: 165, headRef: 'factory/issue-165', headSha: 'sha165' };

test('auditDispatch: only a sampled incremental round is audited', () => {
  assert.equal(auditDispatch({ mode: 'full', audit: true, hop: 1, subject }), null);
  assert.equal(auditDispatch({ mode: 'incremental', audit: false, hop: 1, subject }), null);
});

test('auditDispatch: an escalated round is not audited; its full review runs instead', () => {
  const r = auditDispatch({ mode: 'incremental', audit: true, escalated: true, hop: 1, subject });
  assert.equal(r.skip, 'escalated');
  assert.equal(r.dispatch, undefined);
});

test('auditDispatch: at the hop cap the audit is refused with a reason, no dispatch', () => {
  const r = auditDispatch({ mode: 'incremental', audit: true, hop: MAX_HOPS, subject });
  assert.equal(r.skip, 'no-hop');
  assert.match(r.reason, /MAX_HOPS/);
  assert.equal(r.dispatch, undefined);
  assert.equal(auditDispatch({ mode: 'incremental', audit: true, hop: undefined, subject }).skip, 'no-hop');
});

test('auditDispatch: a sampled incremental round with a hop left dispatches one review.audit with its findings', () => {
  const findings = Array.from({ length: MAX_AUDIT_FINDINGS + 10 }, (_, i) => finding({ line: i + 1 }));
  const changed = Array.from({ length: MAX_AUDIT_PATHS + 10 }, (_, i) => `src/f${i}.mjs`);
  const r = auditDispatch({ mode: 'incremental', audit: true, hop: 2, round: 1, subject, runId: 98765, findings, changed });
  assert.equal(r.dispatch.type, 'review.audit');
  assert.equal(r.dispatch.payload.pr, 165);
  assert.equal(r.dispatch.payload.head_ref, 'factory/issue-165');
  assert.equal(r.dispatch.payload.head_sha, 'sha165');
  assert.equal(r.dispatch.payload.hop, 2);
  assert.equal(r.dispatch.payload.round, 1);
  assert.equal(r.dispatch.payload.run_id, '98765');
  assert.equal(r.dispatch.payload.findings.length, MAX_AUDIT_FINDINGS);
  assert.equal(r.dispatch.payload.changed.length, MAX_AUDIT_PATHS);
});

test('auditRoundFields: the shadow is a full review that names the run it audits and carries no decision', () => {
  assert.deepEqual(auditRoundFields({ run_id: '42' }), {
    review_mode: 'full', review_triggers: null, review_changed: null, review_audit: null, review_audit_of: '42',
  });
  assert.equal(auditRoundFields({}).review_audit_of, null);
});

// ---------- the route ----------

const liveCtx = { pr: { fork: false, open: true, halted: false, headRef: 'factory/issue-165', headSha: 'sha165' } };
/** The repository_dispatch payload the factory sends: the action, and the client_payload the dispatch carried. */
const auditEvent = (over = {}) => ({
  action: 'review.audit',
  client_payload: { pr: 165, head_ref: 'factory/issue-165', head_sha: 'sha165', hop: 2, round: 1, run_id: '98765', changed: ['src/a.mjs'], findings: [], ...over },
});

test('route: a live review.audit wakes code-reviewer quietly, marked as an audit', () => {
  const r = route('repository_dispatch', auditEvent(), liveCtx);
  const wakes = r.wake ?? [];
  assert.equal(wakes.length, 1);
  assert.equal(wakes[0].agent, 'code-reviewer');
  assert.equal(wakes[0].quiet, true);
  assert.equal(wakes[0].data.audit, true);
  assert.equal(wakes[0].data.head_sha, 'sha165');
});

test('route: an audit for a fork, a closed PR, a halted PR or a moved head is dropped', () => {
  const cases = [
    [{ fork: true, open: true, halted: false, headRef: 'factory/issue-165', headSha: 'sha165' }, /fork/],
    [{ fork: false, open: false, halted: false, headRef: 'factory/issue-165', headSha: 'sha165' }, /closed/],
    [{ fork: false, open: true, halted: true, headRef: 'factory/issue-165', headSha: 'sha165' }, /halted/],
    [{ fork: false, open: true, halted: false, headRef: 'factory/issue-165', headSha: 'sha166' }, /moved past/],
  ];
  for (const [info, why] of cases) {
    const r = route('repository_dispatch', auditEvent(), { pr: info });
    assert.deepEqual(r.wake, []);
    assert.match(r.ignore, /audit dropped/);
    assert.match(r.ignore, why);
  }
});

// ---------- the dispatch from apply ----------

/** A temp run folder with a run.json, as a code-reviewer run leaves it. */
function runDir(run) {
  const dir = mkdtempSync(join(tmpdir(), 'review-audit-'));
  writeFileSync(join(dir, 'run.json'), JSON.stringify(run));
  return dir;
}
const readRun = (dir) => JSON.parse(readFileSync(join(dir, 'run.json'), 'utf8'));

/** A fake GitHub client: GETs answer from `state`, every write is recorded and nothing else happens. */
function fakeGh(state = {}) {
  const writes = [];
  const reads = [];
  const gh = {
    writes, reads,
    req: async (method, path, body) => {
      if (method === 'GET') {
        reads.push(`${method} ${path}`);
        if (/\/pulls\/\d+$/.test(path)) return { state: state.prState ?? 'open', head: { sha: state.headSha ?? 'sha165' } };
        return {};
      }
      writes.push({ method, path, body });
      return { id: 1 };
    },
    paged: async (path) => { reads.push(`PAGED ${path}`); return []; },
    gql: async (query) => { reads.push(`GQL ${String(query).slice(0, 40)}`); return {}; },
  };
  return gh;
}

const blockingComment = { path: 'src/a.mjs', line: 4, severity: 'blocking', body: 'Missing check.', blocking_reason: 'correctness-bug', evidence: 'repro', lenses: ['bugs'] };

test('dispatchAudit: a sampled incremental round sends review.audit once, with the hop it is owed', async () => {
  const dir = runDir({ review_mode: 'incremental', review_audit: true, review_changed: ['src/a.mjs'] });
  const gh = fakeGh();
  await dispatchAudit({ gh, w: { subject, hop: 2, round: 1 }, result: { comments: [blockingComment] }, outDir: dir, threads: [] });
  const dispatches = gh.writes.filter((w) => w.path === '/repos/{repo}/dispatches');
  assert.equal(dispatches.length, 1);
  assert.equal(dispatches[0].body.event_type, 'review.audit');
  assert.equal(dispatches[0].body.client_payload.hop, 2);
  assert.equal(dispatches[0].body.client_payload.findings.length, 1);
});

test('dispatchAudit: an escalated, a full or an unsampled round sends nothing', async () => {
  const cases = [
    [{ review_mode: 'incremental', review_audit: true, review_changed: [] }, { comments: [], needs_full_review: 'The caller is not shown.' }],
    [{ review_mode: 'full', review_audit: null, review_changed: null }, { comments: [] }],
    [{ review_mode: 'incremental', review_audit: false, review_changed: [] }, { comments: [] }],
  ];
  for (const [run, result] of cases) {
    const dir = runDir(run);
    const gh = fakeGh();
    await dispatchAudit({ gh, w: { subject, hop: 1, round: 1 }, result, outDir: dir, threads: [] });
    assert.equal(gh.writes.length, 0);
  }
});

test('dispatchAudit: at the hop cap the skip is noted in run.json, not sent', async () => {
  const dir = runDir({ review_mode: 'incremental', review_audit: true, review_changed: [] });
  const gh = fakeGh();
  await dispatchAudit({ gh, w: { subject, hop: MAX_HOPS, round: 1 }, result: { comments: [] }, outDir: dir, threads: [] });
  assert.equal(gh.writes.length, 0);
  assert.equal(readRun(dir).audit_skip, 'no-hop');
  assert.equal(readRun(dir).audit_result, 'skipped');
});

// ---------- the shadow is read-only ----------

test('the shadow with a blocking finding changes nothing on the PR: no review, status, thread or dismissal', async () => {
  const dir = runDir({ review_mode: 'full', audit_of: '98765', run_id: 'shadow-1' });
  const gh = fakeGh();
  await applyAudit({
    w: { subject, data: { findings: [], changed: ['src/a.mjs'], run_id: '98765' } },
    result: { verdict: 'block', comments: [blockingComment], thread_resolutions: [] },
    outDir: dir, dry: false, given: gh,
  });
  const run = readRun(dir);
  assert.equal(run.audit_result, 'miss');
  assert.equal(run.audit_misses, 1);
  const forbidden = gh.writes.filter((w) => !/\/issues\/165\/comments/.test(w.path) || !JSON.stringify(w.body ?? '').includes('cimmeria-factory:scorecard'));
  assert.deepEqual(forbidden, [], 'no write other than the scorecard ledger comment');
  assert.equal(gh.writes.some((w) => /\/reviews|\/statuses|\/dismissals|\/dispatches/.test(w.path)), false);
  assert.equal(gh.reads.some((r) => /^GQL mutation/i.test(r)), false, 'no thread mutation');
});

test('the shadow whose head moved is dropped: not a miss, not a pass, and no review', async () => {
  const dir = runDir({ review_mode: 'full', audit_of: '98765' });
  const gh = fakeGh({ headSha: 'sha999' });
  await applyAudit({
    w: { subject, data: { findings: [], changed: [], run_id: '98765' } },
    result: { verdict: 'block', comments: [blockingComment] },
    outDir: dir, dry: false, given: gh,
  });
  const run = readRun(dir);
  assert.equal(run.audit_result, 'skipped');
  assert.equal(run.audit_skip, 'dropped');
  assert.equal(run.audit_misses, undefined);
  assert.equal(gh.writes.some((w) => /\/reviews|\/statuses/.test(w.path)), false);
});

// ---------- the scorecard entry ----------

test('runEntry: an incremental run records whether it was audited; a shadow records what it found', () => {
  const inc = runEntry({ agent: 'code-reviewer', run_id: 1, hop: 1, review_mode: 'incremental', review_changed: ['a'], review_audit: true });
  assert.equal(inc.review_audit, true);
  assert.equal(inc.audit_of, undefined);
  const shadow = runEntry({
    agent: 'code-reviewer', run_id: 2, hop: 2, review_mode: 'full', review_audit_of: '1',
    audit_result: 'miss', audit_findings: 3, audit_misses: 1, audit_missed_in_unchanged: 0,
    audit_miss_detail: [{ path: 'src/a.mjs', lens: 'bugs', changed: true, area: 'src' }],
  });
  assert.equal(shadow.audit_of, '1');
  assert.equal(shadow.audit_result, 'miss');
  assert.equal(shadow.audit_misses, 1);
  assert.equal(shadow.audit_miss_detail.length, 1);
});

test('runEntry: the miss detail is capped in the ledger; an old entry with no audit fields has none', () => {
  // The ledger keeps at most 10 miss details (AUDIT_MISS_LEDGER in scorecard.mjs); the count stays exact in audit_misses.
  const LEDGER_DETAIL_CAP = 10;
  const detail = Array.from({ length: LEDGER_DETAIL_CAP + 5 }, (_, i) => ({ path: `src/${i}.mjs`, lens: 'bugs', changed: true, area: 'src' }));
  const e = runEntry({ agent: 'code-reviewer', run_id: 3, audit_result: 'miss', audit_misses: detail.length, audit_miss_detail: detail });
  assert.equal(e.audit_miss_detail.length, LEDGER_DETAIL_CAP);
  assert.equal(e.audit_misses, detail.length);
  const old = runEntry({ agent: 'code-reviewer', run_id: 4, review_mode: 'full', review_triggers: null });
  for (const k of ['review_audit', 'audit_of', 'audit_result', 'audit_skip', 'audit_findings', 'audit_misses', 'audit_miss_detail']) {
    assert.equal(old[k], undefined, k);
  }
});

// ---------- the report ----------

const CARD_AT = '2026-03-01T10:00:00Z';
const review = (extra = {}) => ({ agent: 'code-reviewer', at: CARD_AT, cost: 0.1, calls: 1, wall_s: 10, work: {}, ...extra });
const prItem = (number, runs) => ({ number, kind: 'pr', ledger: { runs, threads: [] }, facts: { merged_at: null, commits: [] } });
const auditRow = (text) => text.split('\n').find((l) => l.startsWith('| Audit miss rate'));

test('report: with no audit completed the miss rate says how many rounds it could have covered', () => {
  const items = [prItem(1, [
    review({ review_mode: 'incremental', review_audit: false, review_changed: ['a'] }),
    review({ review_mode: 'incremental', review_audit: false, review_changed: ['a'] }),
  ])];
  const md = renderMetrics(lifecycle(items));
  assert.match(md, /## Audit of incremental review/);
  assert.equal(auditRow(md), '| Audit miss rate (rounds with a miss / audits completed) | – (0/2 incremental round(s)) |');
});

test('report: the miss rate is misses over completed audits, and skipped or dropped audits are not in it', () => {
  const shadow = (result, extra = {}) => review({ review_mode: 'full', audit_of: '1', audit_result: result, audit_findings: 2, audit_misses: result === 'miss' ? 1 : 0, audit_missed_in_unchanged: 0, audit_miss_detail: result === 'miss' ? [{ path: 'src/a.mjs', lens: 'bugs', changed: true, area: 'src' }] : [], cost: 0.2, ...extra });
  const items = [prItem(1, [
    review({ review_mode: 'incremental', review_audit: true, review_changed: ['src/a.mjs'] }),
    review({ review_mode: 'incremental', review_audit: true, review_changed: ['src/a.mjs'] }),
    review({ review_mode: 'incremental', review_audit: true, review_changed: ['src/a.mjs'] }),
    review({ review_mode: 'incremental', review_audit: true, review_changed: ['src/a.mjs'], audit_skip: 'no-hop' }),
    shadow('miss'),
    shadow('agree'),
    shadow('agree'),
    shadow('skipped', { audit_result: 'skipped', audit_skip: 'dropped' }),
  ])];
  const md = renderMetrics(lifecycle(items));
  assert.match(auditRow(md), /\| 1\/3 \(33/);
  assert.match(md, /\| Sampled for audit \| 4 \|/);
  assert.match(md, /\| Audits completed \| 3 \|/);
  assert.match(md, /\| Audits skipped \(no hop left, or the dispatch was not sent\) \| 1 \|/);
  assert.match(md, /\| Audits dropped \(head moved, PR closed, or no result\) \| 1 \|/);
  assert.match(md, /\| Misses by lens \| bugs 1 \|/);
});

test('report: old ledgers with no audit fields still render, with no audits', () => {
  const md = renderMetrics(lifecycle([prItem(1, [review({ review_mode: 'full' })])]));
  assert.equal(auditRow(md), '| Audit miss rate (rounds with a miss / audits completed) | – (0/0 incremental round(s)) |');
});
