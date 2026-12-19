// Milestone discovery (check 6) reads brief-to-issue links from factory/milestone.json `items` and fetches each linked
// issue directly, so an old delivered issue outside the latest 100 is not reported as ready to open (#157). The slug
// search over the latest 100 issues remains the fallback for unlinked briefs. These tests drive the real reader
// through a fake GitHub client.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readSnapshot } from '../lib/reconcile-gh.mjs';
import { reconcile } from '../lib/reconcile.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const NOW = Date.parse('2026-06-01T12:00:00Z');
const ENV = { FACTORY_BOT_LOGIN: 'cimmeria-factory[bot]' };
const BRIEFS = {
  '01-test-course-map.md': 'Harborline test course: a game map the build boots into\n\nBody of brief one.\n',
  '02-flyable-skid.md': 'Make the patrol skid flyable\n\n**Needs:** issue 1\n\nBody of brief two.\n',
};

/** A fake client. `issues` maps a number to the issue GET returns; `fail` maps a number to an error tail. */
function fakeGh({ issues = {}, recent = [], fail = {} } = {}) {
  const calls = [];
  return {
    calls,
    async req(method, path) {
      const p = path.replace('{repo}', 'o/r');
      calls.push(`${method} ${p}`);
      const u = new URL(p, 'https://api.github.test');
      if (u.pathname === '/repos/o/r/issues') return recent;
      const m = /^\/repos\/o\/r\/issues\/(\d+)$/.exec(u.pathname);
      if (m) {
        const n = Number(m[1]);
        if (fail[n]) throw new Error(`${method} ${p} -> ${fail[n]}`);
        if (!(n in issues)) throw new Error(`${method} ${p} -> 404: Not Found`);
        return issues[n];
      }
      return [];
    },
    async paged(path) {
      calls.push(`PAGED ${path}`);
      return [];
    },
  };
}

/** A milestone root: factory/milestone.json with the given `items` (omitted when undefined), and the briefs. */
function repo({ items, raw, briefs = BRIEFS } = {}) {
  const root = mkdtempSync(join(tmpdir(), 'milestone-links-'));
  mkdirSync(join(root, 'factory'), { recursive: true });
  mkdirSync(join(root, 'docs', 'milestones', 'M1'), { recursive: true });
  const doc = { id: 'M1', name: 'Test', ...(items === undefined ? {} : { items }) };
  writeFileSync(join(root, 'factory', 'milestone.json'), raw ?? JSON.stringify(doc));
  for (const [f, text] of Object.entries(briefs)) writeFileSync(join(root, 'docs', 'milestones', 'M1', f), text);
  return root;
}

const issue = (number, state = 'open', extra = {}) => ({ number, state, title: `Issue ${number}`, body: '', ...extra });
const unrelated = (number) => issue(number, 'open', { title: 'Something else', body: 'Nothing to see' });
const scan = (gh, root, log = []) => readSnapshot(gh, { env: ENV, root, now: NOW, log: (m) => log.push(m) });
const byFile = (snap) => Object.fromEntries(snap.milestone.items.map((i) => [i.file, i]));
const readsOfIssues = (gh) => gh.calls.filter((c) => /\/issues\/\d+$/.test(c));

test('a delivered brief whose issue is old and absent from the latest 100 is not reported ready to open', async () => {
  const root = repo({ items: [{ file: '01-test-course-map.md', issue: 17 }] });
  const gh = fakeGh({ issues: { 17: issue(17, 'closed', { title: BRIEFS['01-test-course-map.md'].split('\n')[0] }) }, recent: [unrelated(200)] });
  const snap = await scan(gh, root);
  assert.deepEqual(byFile(snap)['01-test-course-map.md'], { file: '01-test-course-map.md', ordinal: 1, opened: true, merged: true, needs: [] });
  assert.ok(gh.calls.includes('GET /repos/o/r/issues/17'), 'the linked issue is read directly');
  const { findings } = reconcile(snap, NOW);
  assert.ok(!findings.some((f) => f.key === 'milestone-ready:01-test-course-map.md'), 'brief 01 is not reported');
  // Brief 02 has no link and is unopened, so its dependency decides: it is ready, as before.
  assert.deepEqual(findings.map((f) => f.key), ['milestone-ready:02-flyable-skid.md']);
});

test('without a link, a brief whose slug is in a recent issue is opened, and merged when that issue is closed', async () => {
  const root = repo();
  const gh = fakeGh({
    recent: [
      issue(5, 'closed', { title: 'Harborline', body: 'Brief: 01-test-course-map' }),
      issue(6, 'open', { title: 'Flyable', body: 'See 02-flyable-skid' }),
    ],
  });
  const snap = await scan(gh, root);
  const items = byFile(snap);
  assert.equal(items['01-test-course-map.md'].opened, true);
  assert.equal(items['01-test-course-map.md'].merged, true);
  assert.equal(items['02-flyable-skid.md'].opened, true);
  assert.equal(items['02-flyable-skid.md'].merged, false);
  assert.ok(gh.calls.some((c) => c.includes('/repos/o/r/issues?state=all')), 'the latest 100 are searched for unlinked briefs');
});

test('a linked open issue gives opened: true, merged: false', async () => {
  const root = repo({ items: [{ file: '01-test-course-map.md', issue: 17 }] });
  const gh = fakeGh({ issues: { 17: issue(17, 'open') } });
  const item = byFile(await scan(gh, root))['01-test-course-map.md'];
  assert.equal(item.opened, true);
  assert.equal(item.merged, false);
});

test('a link to a pull request is logged and that brief falls back to the slug search', async () => {
  const root = repo({ items: [{ file: '01-test-course-map.md', issue: 17 }] });
  const gh = fakeGh({
    issues: { 17: issue(17, 'open', { pull_request: { url: 'https://api.github.test/pulls/17' } }) },
    recent: [issue(40, 'open', { title: 'Follow-up', body: '01-test-course-map' })],
  });
  const log = [];
  const snap = await scan(gh, root, log);
  assert.equal(byFile(snap)['01-test-course-map.md'].opened, true, 'the slug search finds the brief');
  assert.equal(byFile(snap)['01-test-course-map.md'].merged, false);
  assert.ok(log.some((m) => /#17 is a pull request/.test(m)), `logged: ${log}`);
});

test('a link to a number that returns 404 is logged and that brief falls back to the slug search', async () => {
  const root = repo({ items: [{ file: '01-test-course-map.md', issue: 99 }] });
  const gh = fakeGh({ recent: [issue(7, 'closed', { title: 'Old', body: '01-test-course-map' })] });
  const log = [];
  const snap = await scan(gh, root, log);
  assert.equal(byFile(snap)['01-test-course-map.md'].opened, true);
  assert.equal(byFile(snap)['01-test-course-map.md'].merged, true);
  assert.ok(log.some((m) => /#99 was not found/.test(m)), `logged: ${log}`);
});

test('a link to a number that returns 404 and matches no recent issue leaves the brief unopened, without a crash', async () => {
  const root = repo({ items: [{ file: '01-test-course-map.md', issue: 99 }] });
  const snap = await scan(fakeGh({ recent: [unrelated(3)] }), root, []);
  assert.equal(byFile(snap)['01-test-course-map.md'].opened, false);
});

test('a non-404 read error on a linked issue throws, so the scan (and its watermark) does not complete', async () => {
  const root = repo({ items: [{ file: '01-test-course-map.md', issue: 17 }] });
  const gh = fakeGh({ fail: { 17: '500: boom' } });
  await assert.rejects(scan(gh, root), /500: boom/);
});

test('malformed items (not an array) are ignored without throwing, and every brief uses the slug search', async () => {
  const root = repo({ items: 'nope' });
  const gh = fakeGh({ recent: [issue(7, 'closed', { title: 'Old', body: '01-test-course-map' })] });
  const log = [];
  const snap = await scan(gh, root, log);
  assert.equal(byFile(snap)['01-test-course-map.md'].merged, true);
  assert.equal(readsOfIssues(gh).length, 0);
  assert.ok(log.some((m) => /not an array/.test(m)));
});

test('malformed entries (bad issue, unknown file, zero, non-object) are ignored without throwing', async () => {
  const root = repo({
    items: [
      null,
      { file: '01-test-course-map.md', issue: 'x' },
      { file: '01-test-course-map.md', issue: 0 },
      { file: '01-test-course-map.md', issue: 1.5 },
      { file: '99-not-a-brief.md', issue: 3 },
      { issue: 4 },
      'items are strings',
    ],
  });
  const gh = fakeGh({ recent: [] });
  const log = [];
  const snap = await scan(gh, root, log);
  assert.equal(byFile(snap)['01-test-course-map.md'].opened, false);
  assert.equal(readsOfIssues(gh).length, 0, 'no entry is fetched');
  assert.ok(log.length >= 5, `each bad entry is logged: ${log}`);
});

test('a duplicate file keeps the first entry, warns on the rest, and does not fetch the second', async () => {
  const root = repo({ items: [{ file: '01-test-course-map.md', issue: 17 }, { file: '01-test-course-map.md', issue: 18 }] });
  const gh = fakeGh({ issues: { 17: issue(17, 'open'), 18: issue(18, 'closed') } });
  const log = [];
  const snap = await scan(gh, root, log);
  assert.deepEqual(readsOfIssues(gh), ['GET /repos/o/r/issues/17']);
  assert.equal(byFile(snap)['01-test-course-map.md'].merged, false);
  assert.ok(log.some((m) => /linked twice/.test(m)));
});

test('when every brief is linked, the latest 100 issues are not fetched', async () => {
  const root = repo({ items: [{ file: '01-test-course-map.md', issue: 17 }, { file: '02-flyable-skid.md', issue: 32 }] });
  const gh = fakeGh({ issues: { 17: issue(17, 'closed'), 32: issue(32, 'closed') } });
  const snap = await scan(gh, root);
  assert.ok(Object.values(byFile(snap)).every((i) => i.opened && i.merged));
  assert.ok(!gh.calls.some((c) => c.includes('state=all')), 'no recent-issue list read');
});

test('a milestone.json with no items reads briefs by slug, as before', async () => {
  const root = repo();
  const gh = fakeGh({ recent: [] });
  const snap = await scan(gh, root, []);
  assert.deepEqual(Object.values(byFile(snap)).map((i) => [i.opened, i.merged]), [[false, false], [false, false]]);
  assert.equal(readsOfIssues(gh).length, 0);
});

test('the repo milestone.json links the delivered M1 briefs, and each link names a brief in docs/milestones/M1', { skip: 'Skid-only: factory/milestone.json' }, async () => {
  const raw = JSON.parse((await import('node:fs')).readFileSync(join(ROOT, 'factory', 'milestone.json'), 'utf8'));
  const files = (await import('node:fs')).readdirSync(join(ROOT, 'docs', 'milestones', 'M1')).filter((f) => /^\d\d-.*\.md$/.test(f));
  const want = new Map([
    ['01-test-course-map.md', 17], ['02-flyable-skid.md', 32], ['03-classic-vs-modern.md', 42], ['04-practice-drone.md', 43],
    ['05-intercept.md', 57], ['06-e1m01-story.md', 18], ['07-packaged-story.md', 152],
  ]);
  const got = new Map(raw.items.map((i) => [i.file, i.issue]));
  assert.deepEqual([...got].sort(), [...want].sort());
  for (const f of got.keys()) assert.ok(files.includes(f), `${f} is a brief`);
});

test('the repo milestone.json reads as delivered: every linked brief is opened, and brief 08 (not yet opened) is not', { skip: 'Skid-only: factory/milestone.json' }, async () => {
  const linked = JSON.parse((await import('node:fs')).readFileSync(join(ROOT, 'factory', 'milestone.json'), 'utf8')).items;
  const issues = Object.fromEntries(linked.map((i) => [i.issue, issue(i.issue, 'closed')]));
  const snap = await readSnapshot(fakeGh({ issues, recent: [] }), { env: ENV, root: ROOT, now: NOW, log: () => {} });
  const items = byFile(snap);
  for (const i of linked) assert.deepEqual([items[i.file].opened, items[i.file].merged], [true, true], i.file);
  assert.deepEqual([items['08-playtest-build.md'].opened, items['08-playtest-build.md'].merged], [false, false]);
});

test('docs describe the milestone link step, and milestone.json keeps the keys other readers use', { skip: 'Skid-only: factory/milestone.json' }, async () => {
  const fs = await import('node:fs');
  const factoryDoc = fs.readFileSync(join(ROOT, 'docs', 'factory.md'), 'utf8');
  const m1 = fs.readFileSync(join(ROOT, 'docs', 'milestones', 'M1.md'), 'utf8');
  assert.match(factoryDoc, /milestone\.json/);
  assert.match(factoryDoc, /items/);
  assert.match(m1, /milestone\.json/);
  assert.match(m1, /items|link/i);
  const ms = JSON.parse(fs.readFileSync(join(ROOT, 'factory', 'milestone.json'), 'utf8'));
  assert.equal(typeof ms.id, 'string');
  assert.equal(typeof ms.name, 'string');
  assert.ok(Array.isArray(ms.items));
});
