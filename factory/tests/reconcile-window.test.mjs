// The reconcile scan reads runs by time window, pages and slices them, and keeps a watermark in the tracking
// comment (#121). These tests drive the real reader through a fake GitHub client that serves the runs endpoint the
// way the API does: filtered by `created`, newest first, 100 per page, reporting a total_count.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { readRunsWindow, readSnapshot } from '../lib/reconcile-gh.mjs';
import {
  reconcile, renderTracking, scanNote, windowFor, nextWatermark, watermarkDue, parseDispatches, LOOKBACK_MS, OVERLAP_MS,
} from '../lib/reconcile.mjs';

const NOW = Date.parse('2026-06-01T12:00:00Z');
const H = 60 * 60 * 1000;
const D = 24 * H;
const iso = (ms) => new Date(ms).toISOString();
const FACTORY = '.github/workflows/factory.yml';
const TRACKING = 121;
const BOT = 'cimmeria-factory[bot]';

const run = (id, created, extra = {}) => ({
  id, run_attempt: 1, name: 'Factory', path: FACTORY, status: 'completed', conclusion: 'success',
  head_sha: 'abc1234', created_at: iso(created), updated_at: iso(created), html_url: `https://github.test/o/r/actions/runs/${id}`,
  ...extra,
});

/**
 * A fake client. `runs` are the repo's workflow runs. `reportTotal(from, to, n)` may override the total_count the
 * endpoint reports (to stand in for the 1,000-result cap). `failOn` makes any matching path throw.
 */
function fakeGh({ runs = [], jobs = {}, artifacts = {}, comments = [], reportTotal = null, failOn = null } = {}) {
  const calls = [];
  const fail = (p) => { if (failOn && failOn.test(p)) throw new Error(`HTTP 500 for ${p}`); };
  const runsPage = (u) => {
    const [from, to] = u.searchParams.get('created').split('..').map((s) => Date.parse(s));
    const per = Number(u.searchParams.get('per_page'));
    const page = Number(u.searchParams.get('page'));
    const inSlice = runs.filter((r) => Date.parse(r.created_at) >= from && Date.parse(r.created_at) <= to)
      .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
    const total = reportTotal ? reportTotal(from, to, inSlice.length) : inSlice.length;
    return { total_count: total, workflow_runs: inSlice.slice((page - 1) * per, page * per) };
  };
  return {
    calls,
    runsCalls: () => calls.filter((c) => /\/actions\/runs\?/.test(c)).length,
    async req(method, path) {
      const p = path.replace('{repo}', 'o/r');
      calls.push(`${method} ${p}`);
      fail(p);
      const u = new URL(p, 'https://api.github.test');
      if (u.pathname === '/repos/o/r/actions/runs') return runsPage(u);
      const j = /^\/repos\/o\/r\/actions\/runs\/(\d+)\/attempts\/(\d+)\/jobs$/.exec(u.pathname);
      if (j) return { jobs: jobs[`${j[1]}:${j[2]}`] ?? [] };
      const a = /^\/repos\/o\/r\/actions\/runs\/(\d+)\/artifacts$/.exec(u.pathname);
      if (a) return { artifacts: artifacts[a[1]] ?? [] };
      return [];
    },
    async paged(path) {
      const p = path.replace('{repo}', 'o/r');
      calls.push(`PAGED ${p}`);
      fail(p);
      return p.endsWith(`/issues/${TRACKING}/comments`) ? comments : [];
    },
  };
}

const trackingComment = (watermark) => ({
  id: 9, user: { login: BOT }, body: `### Factory reconcile\n\nChecked.\n${watermark ? `<!-- cimmeria-factory:reconcile-watermark=${watermark} -->` : ''}`,
});
const root = () => mkdtempSync(join(tmpdir(), 'reconcile-window-'));
const env = (extra = {}) => ({ FACTORY_RECONCILE_ISSUE: String(TRACKING), FACTORY_BOT_LOGIN: BOT, ...extra });

// The window's lower bound, as the API received it.
const sinceOf = (gh) => {
  const call = gh.calls.find((c) => /\/actions\/runs\?/.test(c));
  return call ? Date.parse(decodeURIComponent(new URL(call.replace(/^GET /, ''), 'https://x.test').searchParams.get('created')).split('..')[0]) : null;
};

// ---------- window start ----------

test('window: a fresh watermark starts an hour before it (the overlap)', () => {
  const w = windowFor({ watermark: iso(NOW - H), now: NOW, tracked: true });
  assert.equal(w.mode, 'window');
  assert.equal(w.since, NOW - H - OVERLAP_MS);
});

test('window: a 3-day-old watermark starts an hour before it, not 14 days back', () => {
  const w = windowFor({ watermark: iso(NOW - 3 * D), now: NOW, tracked: true });
  assert.equal(w.mode, 'window');
  assert.equal(w.since, NOW - 3 * D - OVERLAP_MS);
});

test('window: a 20-day-old watermark falls back to the full 14 days', () => {
  const w = windowFor({ watermark: iso(NOW - 20 * D), now: NOW, tracked: true });
  assert.equal(w.mode, 'full');
  assert.equal(w.since, NOW - LOOKBACK_MS);
  assert.match(w.note, /older than the lookback/);
});

test('window: a missing or malformed watermark falls back to the full 14 days, and says why', () => {
  for (const wm of [null, undefined, 'last tuesday']) {
    const w = windowFor({ watermark: wm, now: NOW, tracked: true });
    assert.equal(w.mode, 'full');
    assert.equal(w.since, NOW - LOOKBACK_MS);
    assert.match(w.note, /no watermark|malformed/);
  }
});

test('window: a future watermark and an untracked scan both read the full 14 days', () => {
  assert.equal(windowFor({ watermark: iso(NOW + H), now: NOW, tracked: true }).mode, 'full');
  const untracked = windowFor({ watermark: iso(NOW - H), now: NOW, tracked: false });
  assert.equal(untracked.mode, 'full');
  assert.equal(untracked.since, NOW - LOOKBACK_MS);
});

test('window: the request carries a created range from the window start to now', async () => {
  const gh = fakeGh({ runs: [run(1, NOW - H)] });
  await readRunsWindow(gh, { since: NOW - 2 * H, until: NOW });
  const first = gh.calls.find((c) => /\/actions\/runs\?/.test(c));
  assert.match(first, /per_page=100/);
  assert.match(first, /page=1/);
  assert.match(first, /created=2026-06-01T10%3A00%3A00Z(%2E%2E|\.\.)2026-06-01T12%3A00%3A00Z/);
});

// ---------- paging and slicing ----------

test('250 runs in one slice are read in three pages, and every one is returned', async () => {
  const runs = Array.from({ length: 250 }, (_, i) => run(1000 + i, NOW - (i + 1) * 60e3));
  const gh = fakeGh({ runs });
  const got = await readRunsWindow(gh, { since: NOW - 6 * H, until: NOW });
  assert.equal(got.length, 250);
  assert.equal(gh.runsCalls(), 3);
});

test('a slice that reports the 1,000-result cap is halved, and every run is still seen', async () => {
  const runs = Array.from({ length: 300 }, (_, i) => run(2000 + i, NOW - (i + 1) * 70e3));
  // Wide slices report the cap; a narrow one reports what it really holds.
  const gh = fakeGh({ runs, reportTotal: (from, to, n) => (to - from > 3 * H ? Math.max(n, 1000) : n) });
  const got = await readRunsWindow(gh, { since: NOW - 6 * H, until: NOW });
  assert.equal(got.length, 300);
  assert.equal(new Set(got.map((r) => r.id)).size, 300);
});

test('a slice at the cap that cannot be split further fails loudly', async () => {
  const gh = fakeGh({ reportTotal: () => 5000 });
  await assert.rejects(readRunsWindow(gh, { since: NOW - 2 * 60e3, until: NOW }), /cannot be split further/);
});

test('a short page before the reported total fails loudly, so a partial read cannot pass', async () => {
  // total_count says 150, page 2 holds 20: the list is short.
  const gh = fakeGh({ runs: Array.from({ length: 150 }, (_, i) => run(3000 + i, NOW - (i + 1) * 60e3)), reportTotal: () => 150 });
  const real = gh.req.bind(gh);
  gh.req = async (m, p) => {
    if (/page=2\b/.test(p)) return { total_count: 150, workflow_runs: Array.from({ length: 20 }, (_, i) => run(4000 + i, NOW - 3600e3)) };
    return real(m, p);
  };
  await assert.rejects(readRunsWindow(gh, { since: NOW - 6 * H, until: NOW }), /reported 150 runs .* but listed 120/);
});

test('an empty page before the reported total fails loudly', async () => {
  const gh = fakeGh({ runs: Array.from({ length: 250 }, (_, i) => run(5000 + i, NOW - (i + 1) * 60e3)), reportTotal: () => 250 });
  const real = gh.req.bind(gh);
  gh.req = async (m, p) => (/page=3\b/.test(p) ? { total_count: 250, workflow_runs: [] } : real(m, p));
  await assert.rejects(readRunsWindow(gh, { since: NOW - 6 * H, until: NOW }), /reported 250 runs/);
});

test('a run on a slice boundary is seen by both slices and kept once', async () => {
  const boundary = run(70, NOW - 6 * H);
  const gh = fakeGh({ runs: [boundary, run(71, NOW - H)] });
  const got = await readRunsWindow(gh, { since: NOW - 12 * H, until: NOW });
  assert.equal(got.filter((r) => r.id === 70).length, 1);
  assert.equal(got.length, 2);
});

// ---------- snapshot: attempts, the 250-run acceptance case, failures ----------

test('250 runs and a failed apply among the oldest, with no started comment: every run reaches the checks', async () => {
  const runs = Array.from({ length: 250 }, (_, i) => run(1000 + i, NOW - (i + 1) * 60e3));
  const failed = run(55, NOW - 13 * D, { conclusion: 'failure' });
  const gh = fakeGh({
    runs: [...runs, failed],
    jobs: { '55:1': [{ name: 'apply', conclusion: 'failure' }] },
    artifacts: { 55: [{ name: 'factory-cpp-implementer', expires_at: iso(NOW + D) }] },
  });
  const snap = await readSnapshot(gh, { env: env({ FACTORY_RECONCILE_ISSUE: '' }), root: root(), now: NOW });
  assert.equal(snap.runs.length, 251);
  assert.ok(snap.runs.some((r) => r.id === 55), 'the oldest run is not dropped');
  assert.equal(snap.applyFailures.length, 1);
  const { findings } = reconcile(snap, NOW);
  assert.ok(findings.some((f) => f.key === 'apply-failed:55:1'), 'the failed apply is reported');
});

test('a re-run attempt is its own entry, and each failed attempt yields one apply-failed finding', async () => {
  const failed = { conclusion: 'failure' };
  const gh = fakeGh({
    runs: [run(60, NOW - 2 * H, { run_attempt: 1, ...failed }), run(60, NOW - 2 * H, { run_attempt: 2, ...failed })],
    jobs: { '60:1': [{ name: 'apply', conclusion: 'failure' }], '60:2': [{ name: 'apply', conclusion: 'failure' }] },
    artifacts: { 60: [{ name: 'factory-cpp-implementer', expires_at: iso(NOW + D) }] },
  });
  const snap = await readSnapshot(gh, { env: env({ FACTORY_RECONCILE_ISSUE: '' }), root: root(), now: NOW });
  assert.equal(snap.runs.filter((r) => r.id === 60).length, 2);
  const keys = reconcile(snap, NOW).findings.map((f) => f.key).filter((k) => k.startsWith('apply-failed:60:'));
  assert.deepEqual(keys.sort(), ['apply-failed:60:1', 'apply-failed:60:2']);
});

test('no tracking issue: a full 14-day scan, and the summary says the run is report-only', async () => {
  const gh = fakeGh({ runs: [run(1, NOW - H)] });
  const snap = await readSnapshot(gh, { env: {}, root: root(), now: NOW });
  assert.equal(snap.runWindow.mode, 'full');
  assert.equal(snap.runWindow.since, iso(NOW - LOOKBACK_MS));
  const note = scanNote({ trackingIssue: null, changed: false, window: snap.runWindow, dispatches: { sweep: 0, day: 0 } });
  assert.match(note, /FACTORY_RECONCILE_ISSUE is not set/);
  assert.match(note, /report-only/);
});

test('a stored watermark sets the read window in the snapshot, with the overlap', async () => {
  const gh = fakeGh({ comments: [trackingComment(iso(NOW - 3 * H))] });
  const snap = await readSnapshot(gh, { env: env(), root: root(), now: NOW });
  assert.equal(snap.runWindow.mode, 'window');
  assert.equal(snap.runWindow.watermark, iso(NOW - 3 * H));
  assert.equal(sinceOf(gh), NOW - 3 * H - OVERLAP_MS);
});

test('a read failure rejects the snapshot, so nothing moves the watermark', async () => {
  const gh = fakeGh({ failOn: /actions\/runs\?/ });
  await assert.rejects(readSnapshot(gh, { env: env(), root: root(), now: NOW }), /HTTP 500/);
});

// ---------- watermark advance ----------

// nextWatermark takes the mapped run shape (createdAt, status), as reconcile-gh's toRun produces it.
const mapped = (r) => ({ id: r.id, status: r.status, conclusion: r.conclusion, createdAt: r.created_at });

test('advance: a full scan with nothing running moves the watermark to the scan start', () => {
  assert.equal(nextWatermark({ scanStart: NOW, runs: [run(1, NOW - H)].map(mapped) }), iso(NOW));
});

test('advance: an in-progress run older than the scan start holds the watermark back to its creation', () => {
  const open = run(2, NOW - 3 * H, { status: 'in_progress', conclusion: null });
  assert.equal(nextWatermark({ scanStart: NOW, runs: [run(1, NOW - H), open].map(mapped) }), iso(NOW - 3 * H));
});

test('advance: a queued run older than the scan start also holds the watermark back', () => {
  const queued = run(3, NOW - 2 * H, { status: 'queued', conclusion: null });
  assert.equal(nextWatermark({ scanStart: NOW, runs: [queued].map(mapped) }), iso(NOW - 2 * H));
});

test('advance: a completed run does not hold the watermark back', () => {
  assert.equal(nextWatermark({ scanStart: NOW, runs: [run(1, NOW - 3 * H)].map(mapped) }), iso(NOW));
});

test('advance: a quiet repo is not due at 2 hours, and is due once 24 hours have passed', () => {
  const stored = iso(NOW - 2 * H);
  assert.equal(watermarkDue({ stored, next: iso(NOW), now: NOW }), false);
  assert.equal(watermarkDue({ stored: iso(NOW - 25 * H), next: iso(NOW), now: NOW }), true);
});

test('advance: a missing, malformed or future stored watermark is due at once', () => {
  assert.equal(watermarkDue({ stored: null, next: iso(NOW), now: NOW }), true);
  assert.equal(watermarkDue({ stored: 'soon', next: iso(NOW), now: NOW }), true);
  assert.equal(watermarkDue({ stored: iso(NOW + H), next: iso(NOW), now: NOW }), true);
});

test('advance: the watermark never moves backwards', () => {
  // An old run still in progress holds `next` below the stored value: keep the stored value.
  assert.equal(watermarkDue({ stored: iso(NOW - H), next: iso(NOW - 3 * H), now: NOW }), false);
});

// ---------- dispatch counts ----------

const load = (name) => JSON.parse(readFileSync(new URL(`./fixtures/reconcile/${name}`, import.meta.url), 'utf8'));

test('dispatches: two repair dispatches in the last 24 hours show in the tracking header', () => {
  const { findings, repairs } = reconcile(load('check1-approved-no-run.json'), NOW);
  const prev = [
    '### Factory reconcile',
    `<!-- cimmeria-factory:reconcile-dispatch at=${iso(NOW - H)} key=earlier -->`,
    `<!-- cimmeria-factory:reconcile-dispatch at=${iso(NOW - 30 * H)} key=too-old -->`,
  ].join('\n');
  const out = renderTracking({ findings, repairs, prev, now: NOW, watermark: iso(NOW) });
  assert.equal(out.dispatches.sweep, 1);
  assert.equal(out.dispatches.day, 2);
  assert.match(out.body, /2 repair dispatches in the last 24 h/);
  // The 30-hour-old dispatch is pruned; this sweep's dispatch and the one an hour old are kept.
  const kept = parseDispatches(out.body).map((d) => d.key);
  assert.ok(kept.includes('earlier'));
  assert.ok(!kept.includes('too-old'));
});

test('dispatches: the scan summary gives this sweep and the last 24 hours', () => {
  const note = scanNote({
    trackingIssue: TRACKING, changed: true, window: { note: 'runs since the watermark' }, dispatches: { sweep: 1, day: 2 },
  });
  assert.match(note, /Repair dispatches: 1 this sweep, 2 in the last 24 h\./);
});
