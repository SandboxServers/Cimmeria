import assert from 'node:assert/strict';
import { appendFileSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { appendEvent, drain, restoreState, validateEvent } from '../outbox-lib.mjs';

const ok = (o) => validateEvent({ kind: 'merged', title: 'NC-12 merged', ...o });
const files = () => {
  const d = mkdtempSync(join(tmpdir(), 'outbox-'));
  return { outboxFile: join(d, 's', 'o.jsonl'), stateFile: join(d, 'state.json') };
};
const ev = (title) => ({ ts: 't', source: 's', kind: 'merged', title, detail: '', refs: '' });

test('valid events pass and carry a timestamp', () => {
  const r = ok({ detail: 'tests green', refs: 'PR 2100' });
  assert.equal(r.ok, true);
  assert.ok(Date.parse(r.event.ts));
});

test('kind, title and length caps are enforced', () => {
  assert.equal(validateEvent({ kind: 'nope', title: 'x' }).ok, false);
  assert.equal(validateEvent({ kind: 'merged', title: '' }).ok, false);
  assert.equal(ok({ title: 'a'.repeat(101) }).ok, false);
  assert.equal(ok({ detail: 'ab '.repeat(134) }).ok, false); // 402 chars
  assert.equal(ok({ detail: 'ab '.repeat(133) }).ok, true); // trimmed, 398 chars
});

test('secrets, IPs, internal hosts and non-GitHub URLs are rejected', () => {
  for (const detail of [
    'host 10.1.2.3 is down',
    'token=abc123',
    'password: hunter2',
    'Bearer abcdefghijklmnop1234',
    'ghp_abcdefghijklmnopqrstu',
    `${'a'.repeat(24)}.${'b'.repeat(6)}.${'c'.repeat(27)}`,
    'deadbeef'.repeat(6),
    'see http://box.internal/x',
    'see https://example.com/a',
    'ssh cimmeria-colo',
  ]) assert.equal(ok({ detail }).ok, false, detail);
  assert.equal(ok({ detail: 'see https://github.com/o/r/pull/9' }).ok, true);
});

test('drain returns each event once and tracks a byte offset', () => {
  const f = files();
  appendEvent(f.outboxFile, ev('one'));
  appendEvent(f.outboxFile, ev('two'));
  assert.deepEqual(drain(f).events.map((e) => e.title), ['one', 'two']);
  assert.deepEqual(drain(f).events, []);
  appendEvent(f.outboxFile, ev('three'));
  assert.deepEqual(drain(f).events.map((e) => e.title), ['three']);
});

test('a partial last line waits for its newline; a bad line is skipped', () => {
  const f = files();
  appendEvent(f.outboxFile, ev('one'));
  appendFileSync(f.outboxFile, 'not json\n{"title":"par');
  assert.deepEqual(drain(f).events.map((e) => e.title), ['one']);
  appendFileSync(f.outboxFile, 'tial"}\n');
  assert.deepEqual(drain(f).events.map((e) => e.title), ['partial']);
});

test('rate guard defers events past the hourly budget, then folds them in', () => {
  const f = files();
  const t0 = new Date('2026-01-01T00:00:00Z');
  appendEvent(f.outboxFile, ev('a'));
  assert.equal(drain({ ...f, maxPostsPerHour: 1, now: t0 }).events.length, 1);
  appendEvent(f.outboxFile, ev('b'));
  const held = drain({ ...f, maxPostsPerHour: 1, now: new Date(t0.getTime() + 60_000) });
  assert.deepEqual([held.events.length, held.deferred], [0, true]);
  appendEvent(f.outboxFile, ev('c'));
  const later = drain({ ...f, maxPostsPerHour: 1, now: new Date(t0.getTime() + 3_700_000) });
  assert.deepEqual(later.events.map((e) => e.title), ['b', 'c']);
});

test('a truncated outbox restarts from zero', () => {
  const f = files();
  appendEvent(f.outboxFile, ev('long-title-one'));
  drain(f);
  writeFileSync(f.outboxFile, `${JSON.stringify(ev('x'))}\n`);
  assert.deepEqual(drain(f).events.map((e) => e.title), ['x']);
  assert.ok(readFileSync(f.stateFile, 'utf8').includes('offset'));
});


test('restoreState makes a failed batch drain again', () => {
  const dir = mkdtempSync(join(tmpdir(), 'outbox-restore-'));
  const f = { outboxFile: join(dir, 'o.jsonl'), stateFile: join(dir, 's.json') };
  const ev = validateEvent({ kind: 'merged', title: 'one' }).event;
  appendEvent(f.outboxFile, ev);
  const first = drain(f);
  assert.equal(first.events.length, 1);
  assert.deepEqual(drain(f).events, []);
  restoreState(f.stateFile, first.previous);
  assert.equal(drain(f).events.length, 1);
});
