// D-FW15, D-FW33: the paid-run caps count marker artifacts per issue and per UTC day, refuse a re-run and fail closed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { checkPaidCaps, countToday, DAY_MARKER, issueMarker, PAID_CAPS, paidCapRefusal } from '../../cimmeria/paid-cap.mjs';
import { ghClient, setTransportFactory } from '../../commands/shared.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const NOW = new Date('2026-12-20T12:00:00Z');
const TODAY = '2026-12-20T08:15:00Z';
const YESTERDAY = '2026-12-19T23:59:00Z';

// A fake gh: `req` answers the artifact list and records every call.
function fakeGh(answer) {
  const calls = [];
  return { calls, req: async (method, path) => { calls.push([method, path]); return typeof answer === 'function' ? answer(path) : answer; } };
}

test('paidCapRefusal: a re-run is refused, the first attempt passes the counts', () => {
  assert.match(paidCapRefusal({ attempt: '2', issueCount: 0, dayCount: 0 }), /run attempt 2 is not 1/);
  assert.equal(paidCapRefusal({ attempt: '1', issueCount: 0, dayCount: 0 }), null);
  assert.equal(paidCapRefusal({ attempt: 1, issueCount: 0, dayCount: 0 }), null);
});

test('paidCapRefusal: the per-issue cap refuses at 2 and allows 1', () => {
  assert.equal(PAID_CAPS.perIssuePerDay, 2);
  assert.match(paidCapRefusal({ attempt: '1', issueCount: 2, dayCount: 0 }), /this issue already had 2 paid runs today \(cap 2\)/);
  assert.equal(paidCapRefusal({ attempt: '1', issueCount: 1, dayCount: 0 }), null);
});

test('paidCapRefusal: the per-day cap refuses at 20 and allows 19', () => {
  assert.equal(PAID_CAPS.perDay, 20);
  assert.match(paidCapRefusal({ attempt: '1', issueCount: 0, dayCount: 20 }), /^20 paid runs today \(cap 20\)$/);
  assert.equal(paidCapRefusal({ attempt: '1', issueCount: 0, dayCount: 19 }), null);
});

test('countToday: counts only exact-name artifacts created on the UTC day', async () => {
  const gh = fakeGh({
    total_count: 4,
    artifacts: [
      { name: DAY_MARKER, created_at: TODAY },
      { name: DAY_MARKER, created_at: YESTERDAY },
      { name: 'factory-paid-day-old', created_at: TODAY },
      { name: DAY_MARKER, created_at: TODAY },
    ],
  });
  assert.equal(await countToday(gh, DAY_MARKER, NOW), 2);
});

test('countToday: the UTC day starts at 00:00:00Z and ends before 00:00:00Z the next day', async () => {
  const gh = fakeGh({
    total_count: 4,
    artifacts: [
      { name: DAY_MARKER, created_at: '2026-12-19T23:59:59Z' },
      { name: DAY_MARKER, created_at: '2026-12-20T00:00:00Z' },
      { name: DAY_MARKER, created_at: '2026-12-20T23:59:59Z' },
      { name: DAY_MARKER, created_at: '2026-12-21T00:00:00Z' },
    ],
  });
  assert.equal(await countToday(gh, DAY_MARKER, new Date('2026-12-20T23:59:59Z')), 2);
});

test('countToday: the request names the artifact and asks for 100 per page', async () => {
  const gh = fakeGh({ total_count: 0, artifacts: [] });
  assert.equal(await countToday(gh, DAY_MARKER, NOW), 0);
  assert.equal(gh.calls.length, 1);
  assert.equal(gh.calls[0][0], 'GET');
  assert.match(gh.calls[0][1], /name=factory-paid-day/);
  assert.match(gh.calls[0][1], /per_page=100/);
});

test('countToday: throws on more than 100 artifacts and on an unreadable answer', async () => {
  assert.equal(await countToday(fakeGh({ total_count: 100, artifacts: [] }), DAY_MARKER, NOW), 0);
  await assert.rejects(countToday(fakeGh({ total_count: 101, artifacts: [] }), DAY_MARKER, NOW), /more than 100 factory-paid-day artifacts/);
  await assert.rejects(countToday(fakeGh(null), DAY_MARKER, NOW), /artifact list unreadable/);
  await assert.rejects(countToday(fakeGh({ total_count: '3', artifacts: [] }), DAY_MARKER, NOW), /artifact list unreadable/);
});

test('checkPaidCaps: a malformed issue is refused with no request', async () => {
  for (const issue of ['0', 'abc', undefined, '12345678901', '-3']) {
    const gh = fakeGh({ total_count: 0, artifacts: [] });
    const r = await checkPaidCaps({ gh, issue, attempt: '1', now: NOW });
    assert.deepEqual(r, { refusal: 'issue number missing or malformed', issueCount: null, dayCount: null });
    assert.deepEqual(gh.calls, [], `no request for issue ${issue}`);
  }
});

test('checkPaidCaps: counts both markers and passes below the caps', async () => {
  const gh = fakeGh((path) => (path.includes(encodeURIComponent(issueMarker('7')))
    ? { total_count: 1, artifacts: [{ name: issueMarker('7'), created_at: TODAY }] }
    : { total_count: 3, artifacts: [{ name: DAY_MARKER, created_at: TODAY }] }));
  const r = await checkPaidCaps({ gh, issue: '7', attempt: '1', now: NOW });
  assert.deepEqual(r, { refusal: null, issueCount: 1, dayCount: 1 });
  assert.equal(gh.calls.length, 2);
});

test('checkPaidCaps: refuses at each cap and on a re-run, through the counts', async () => {
  const at = (n, name) => ({ total_count: n, artifacts: Array.from({ length: n }, () => ({ name, created_at: TODAY })) });
  const answer = (issueN, dayN, issue) => (path) => (path.includes(encodeURIComponent(issueMarker(issue))) ? at(issueN, issueMarker(issue)) : at(dayN, DAY_MARKER));
  const perIssue = await checkPaidCaps({ gh: fakeGh(answer(2, 0, '7')), issue: '7', attempt: '1', now: NOW });
  assert.deepEqual(perIssue, { refusal: 'this issue already had 2 paid runs today (cap 2)', issueCount: 2, dayCount: 0 });
  const perDay = await checkPaidCaps({ gh: fakeGh(answer(1, 20, '7')), issue: '7', attempt: '1', now: NOW });
  assert.deepEqual(perDay, { refusal: '20 paid runs today (cap 20)', issueCount: 1, dayCount: 20 });
  const rerun = await checkPaidCaps({ gh: fakeGh(answer(0, 0, '7')), issue: '7', attempt: '2', now: NOW });
  assert.match(rerun.refusal, /run attempt 2 is not 1/);
});

test('ghClient in shadow: the artifact GET passes the guard and reaches the raw transport', async () => {
  const saved = { mode: process.env.FACTORY_MODE, bot: process.env.FACTORY_BOT_LOGIN, repo: process.env.GITHUB_REPOSITORY };
  const sent = [];
  const raw = {
    repo: 'o/r',
    req: async (m, p) => { sent.push([m, p]); return { total_count: 0, artifacts: [] }; },
  };
  Object.assign(process.env, { FACTORY_MODE: 'shadow', FACTORY_BOT_LOGIN: 'cimmeria-factory[bot]', GITHUB_REPOSITORY: 'o/r' });
  setTransportFactory(() => raw);
  try {
    const gh = ghClient();
    assert.equal(await countToday(gh, DAY_MARKER, NOW), 0);
    assert.equal(sent.length, 1);
    assert.equal(sent[0][0], 'GET');
  } finally {
    setTransportFactory(null);
    for (const [k, v] of [['FACTORY_MODE', saved.mode], ['FACTORY_BOT_LOGIN', saved.bot], ['GITHUB_REPOSITORY', saved.repo]]) {
      if (v === undefined) delete process.env[k]; else process.env[k] = v;
    }
  }
});

test('script: a re-run is refused on stderr, exits 1 and writes no marker', () => {
  const r = spawnSync(process.execPath, ['factory/cimmeria/paid-cap.mjs'], {
    cwd: root,
    encoding: 'utf8',
    env: {
      ...process.env,
      FACTORY_MODE: 'shadow',
      FACTORY_BOT_LOGIN: 'cimmeria-factory[bot]',
      ISSUE_NUMBER: '7',
      GITHUB_RUN_ATTEMPT: '2',
      GH_TOKEN: '',
      GITHUB_TOKEN: '',
    },
  });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /paid-run cap/);
  assert.equal(existsSync(join(root, 'paid', 'marker.json')), false);
});
