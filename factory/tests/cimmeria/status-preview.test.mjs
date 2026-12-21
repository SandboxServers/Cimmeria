import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync, spawnSync } from 'node:child_process';
import { previewFromOut, previewFromAdmission, publish, summaryText } from '../../cimmeria/status-preview.mjs';
import { checkHandoff } from '../../cimmeria/handoff.mjs';
import { FORM_REFUSALS, fieldOptions, loadMap } from '../../cimmeria/form-check.mjs';
import { WHY_TEXT } from '../../cimmeria/notice.mjs';

// SC-02a: the status preview runnable and its pure parts. The preview reads a run's out/ files and appends text to
// GITHUB_STEP_SUMMARY; it never writes into out/ and never makes a GitHub call.

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const script = resolve(root, 'factory/cimmeria/status-preview.mjs');
const source = readFileSync(script, 'utf8');
const FINISHED = { agent: 'triage', model: 'haiku', effort: 'low', hop: 1, outcome: 'result', model_calls: 1, num_turns: 1 };
const labeled = (login) => ({ action: 'labeled', sender: { login } });

test('previewFromOut: a finished run is finished with one done stage and its model calls', () => {
  const result = previewFromOut({ run: FINISHED, stop: null, hasResult: true }, { rejected: '' });
  assert.equal(result.view.state, 'finished');
  assert.equal(result.view.stages[0].state, 'done');
  assert.equal(result.view.stages[0].modelCalls, 1);
  assert.equal(result.view.stages[0].model, 'haiku');
});

test('previewFromOut: a stop reason is never rendered, only its code', () => {
  const stop = { reason: 'UNSUPPORTED_CAPABILITY: SECRET-REASON-TEXT' };
  const result = previewFromOut({ run: { outcome: 'blocked' }, stop, hasResult: false }, { rejected: '' });
  assert.equal(result.view.state, 'stopped');
  assert.equal(result.view.code, 'UNSUPPORTED_CAPABILITY');
  assert.equal(result.view.report.where, 'pre-model');
  assert.ok(!summaryText(result).includes('SECRET-REASON-TEXT'));
});

test('previewFromOut: a PAUSED rejection is a paused view', () => {
  const result = previewFromOut({ run: {}, stop: null, hasResult: false }, { rejected: 'PAUSED' });
  assert.equal(result.view.state, 'paused');
  assert.equal(result.view.code, 'PAUSED');
});

test('previewFromOut: a deferred stop reason gives a what that ends with (deferred)', () => {
  const stop = { reason: 'deferred: rate limit reached' };
  const result = previewFromOut({ run: { outcome: 'blocked' }, stop, hasResult: false }, { rejected: '' });
  assert.ok(result.view.stages[0].what.endsWith('(deferred)'));
});

test('previewFromOut: a deferred disposition in run.json gives a deferred what and a wait', () => {
  const run = { outcome: 'blocked', disposition: 'deferred', deferred_reason: 'API budget exhausted' };
  const { view } = previewFromOut({ run, stop: null, hasResult: false }, { rejected: '' });
  assert.equal(view.stages[0].what, 'blocked (deferred)');
  assert.equal(view.report.resume, 'wait');
});

test('previewFromOut: a missing run gives the silent line', () => {
  assert.deepEqual(previewFromOut({ run: null, stop: null, hasResult: false }, { rejected: '' }),
    { silent: 'No status preview: out/run.json is missing or unreadable.' });
});

test('previewFromAdmission: PAUSED by a maintainer is paused with a refused last event', () => {
  const result = previewFromAdmission({ rejected: 'PAUSED', count: '', event: labeled('fixture-maintainer') });
  assert.equal(result.view.state, 'paused');
  assert.deepEqual(result.view.lastEvent, { kind: 'labeled', actor: 'fixture-maintainer', verdict: 'refused', code: 'PAUSED' });
});

test('previewFromAdmission: UNAUTHORIZED_APPROVAL by an outsider renders the refused line', () => {
  const body = summaryText(previewFromAdmission({ rejected: 'UNAUTHORIZED_APPROVAL', count: '', event: labeled('fixture-outsider') }));
  assert.ok(body.includes('\u274C refused (`UNAUTHORIZED_APPROVAL`)'));
});

test('previewFromAdmission: codes that must stay silent give their exact line', () => {
  for (const code of ['BOT_LOOP', 'UNTRUSTED_ACTOR', 'UNSUPPORTED_ROUTE', 'NOT_OPTED_IN', 'MODE_OFF']) {
    assert.deepEqual(previewFromAdmission({ rejected: code, count: '', event: null }),
      { silent: `No status comment: ${code} stays silent (D-SC3).` });
  }
});

test('previewFromAdmission: an unknown code gives the unknown line and never echoes the value', () => {
  assert.deepEqual(previewFromAdmission({ rejected: 'NOT_A_CODE', count: '', event: null }),
    { silent: 'No status comment: unknown code.' });
});

test('previewFromAdmission: an admitted count gives a queued view with an accepted last event', () => {
  const result = previewFromAdmission({ rejected: '', count: '1', event: labeled('fixture-maintainer') });
  assert.equal(result.view.state, 'queued');
  assert.deepEqual(result.view.lastEvent, { kind: 'labeled', actor: 'fixture-maintainer', verdict: 'accepted', code: null });
});

test('previewFromAdmission: a zero count gives the nothing-admitted line', () => {
  assert.deepEqual(previewFromAdmission({ rejected: '', count: '0', event: null }),
    { silent: 'No status comment: nothing was admitted.' });
});

test('previewFromAdmission: a login with a space gives no last event', () => {
  const result = previewFromAdmission({ rejected: '', count: '1', event: labeled('fixture maintainer') });
  assert.equal(result.view.lastEvent, null);
});

const NEEDS_INFO = 'Needs-info comment (computed from the event payload; the notice job re-reads the live issue):';

/** fieldValue: a valid value for one field of a form: its first option, or a plain sentence for a text field. */
function fieldValue(field, map) {
  if (field.type === 'dropdown') return fieldOptions(field, map)[0];
  if (field.type === 'checkboxes') return `- [x] ${fieldOptions(field, map)[0]}`;
  return 'A valid value for the form.';
}

/** formBody: an issue body of `formId` with every field valid, except the field labelled `blank`, which is empty. */
function formBody(formId, blank) {
  const map = loadMap();
  return map.forms[formId].fields.map((field) => `### ${field.label}\n\n${field.label === blank ? '' : fieldValue(field, map)}\n\n`).join('');
}

test('previewFromAdmission: each form refusal shows the needs-info comment with the empty field sentence', () => {
  const map = loadMap();
  for (const [formId, code] of Object.entries(FORM_REFUSALS)) {
    const blank = map.forms[formId].fields.find((field) => field.type !== 'dropdown' && field.type !== 'checkboxes').label;
    const event = { action: 'labeled', sender: { login: 'fixture-maintainer' }, issue: { body: formBody(formId, blank) } };
    const text = summaryText(previewFromAdmission({ rejected: code, count: '', event }));
    assert.ok(text.includes(`${NEEDS_INFO}\n\n`), code);
    assert.ok(text.includes(`- **${blank}**: ${WHY_TEXT.empty}`), code);
  }
});

test('previewFromAdmission: a form refusal with no issue body prints one error line and does not throw', () => {
  const text = summaryText(previewFromAdmission({ rejected: 'PACKET_FORM_INCOMPLETE', count: '', event: labeled('fixture-maintainer') }));
  assert.ok(text.includes('Needs-info comment: unavailable (the event has no issue body).'));
  assert.ok(!text.includes(NEEDS_INFO));
});

test('previewFromAdmission: a non-form refusal shows no needs-info comment even with a freeform body', () => {
  for (const code of ['UNAUTHORIZED_APPROVAL', 'STALE_APPROVAL', 'INCOMPLETE_PACKET', 'UNSUPPORTED_KIND']) {
    const event = { ...labeled('fixture-maintainer'), issue: { body: 'A freeform body.' } };
    const result = previewFromAdmission({ rejected: code, count: '', event });
    assert.equal(result.needsInfo, undefined, code);
    assert.ok(!summaryText(result).includes('Needs-info comment'), code);
  }
});

test('previewFromAdmission: the needs-info comment counts a repository reference on the same repo as valid', () => {
  const body = formBody('packet', 'Evidence and sources').replace('### Part of\n\nA valid value for the form.', '### Part of\n\nhttps://github.com/fixture/cimmeria/issues/5');
  const event = { ...labeled('fixture-maintainer'), repository: { full_name: 'fixture/cimmeria' }, issue: { body } };
  const text = summaryText(previewFromAdmission({ rejected: 'PACKET_FORM_INCOMPLETE', count: '', event }));
  assert.ok(text.includes('- **Evidence and sources**:'));
  assert.ok(!text.includes('- **Part of**:'));
});

test('previewFromAdmission: a form refusal whose body has nothing missing prints the unavailable line, not the comment', () => {
  const event = { ...labeled('fixture-maintainer'), issue: { body: 'A freeform body.' } };
  const text = summaryText(previewFromAdmission({ rejected: 'PACKET_FORM_INCOMPLETE', count: '', event }));
  assert.ok(text.includes('Needs-info comment: unavailable (the event payload body has no missing section).'));
  assert.ok(!text.includes(NEEDS_INFO));
});

test('publish: appends the text and a newline only when GITHUB_STEP_SUMMARY is set', () => {
  const dir = mkdtempSync(join(tmpdir(), 'sc02a-publish-'));
  const file = join(dir, 'summary.md');
  writeFileSync(file, 'head\n');
  const log = console.log;
  console.log = () => {};
  try {
    publish('line', { GITHUB_STEP_SUMMARY: file });
    publish('other', {});
  } finally {
    console.log = log;
  }
  assert.equal(readFileSync(file, 'utf8'), 'head\nline\n');
  assert.deepEqual(readdirSync(dir), ['summary.md']);
});

test('runnable: the out mode appends the preview, writes no file into out/ and passes the handoff check', () => {
  const base = mkdtempSync(join(tmpdir(), 'sc02a-run-'));
  const out = join(base, 'out');
  const summary = join(base, 'summary.md');
  mkdirSync(out);
  writeFileSync(join(out, 'run.json'), '{}');
  writeFileSync(join(out, 'stop.json'), JSON.stringify({ reason: 'PAUSED: snapshot' }));
  const before = readdirSync(out).sort();
  execFileSync(process.execPath, [script, 'out', out], {
    env: { ...process.env, GITHUB_STEP_SUMMARY: summary, REJECTED: 'PAUSED', COUNT: '' },
  });
  const text = readFileSync(summary, 'utf8');
  assert.ok(text.includes('cimmeria-factory:status v=2'));
  assert.ok(text.includes('Paused by an operator'));
  assert.deepEqual(readdirSync(out).sort(), before);
  assert.equal(checkHandoff(out, 'triage').ok, true);
});

test('runnable: an unknown argument prints usage and exits 2', () => {
  const result = spawnSync(process.execPath, [script, 'nope'], { encoding: 'utf8' });
  assert.equal(result.status, 2);
});

test('source: the preview has no GitHub transport, network, child process, file write or credential', () => {
  for (const word of ['github.mjs', 'commands/shared.mjs', 'fetch(', 'node:http', 'child_process', 'writeFileSync',
    'GH_TOKEN', 'GITHUB_TOKEN', 'CLAUDE_CODE_OAUTH_TOKEN']) {
    assert.ok(!source.includes(word), `source has no ${word}`);
  }
  assert.ok(!new RegExp('auth' + 'orization', 'i').test(source));
});

test('previewFromOut: free text and out-of-range figures in run.json never reach a stage', () => {
  const run = { agent: 'Bad Agent', model: 'Bad Model!', effort: 'ultra', hop: 9, outcome: 'result', model_calls: -1, num_turns: 1.5 };
  const { view } = previewFromOut({ run, stop: null, hasResult: true }, { rejected: '' });
  assert.equal(view.hop, null);
  assert.deepEqual(view.stages[0], { agent: 'triage', state: 'done', what: 'completed', model: null, effort: null, modelCalls: null, turns: null });
  assert.ok(summaryText({ view }).includes('| 1 | triage |'));
});

test('runnable: a renderer error prints a notice, exits 0 and still appends it to the summary', () => {
  const base = mkdtempSync(join(tmpdir(), 'sc02a-fail-'));
  const out = join(base, 'out');
  const summary = join(base, 'summary.md');
  mkdirSync(out);
  writeFileSync(join(out, 'run.json'), JSON.stringify({ outcome: 'result', publication: { stoppedAt: 'completion', reason: 5 } }));
  const result = spawnSync(process.execPath, [script, 'out', out], {
    encoding: 'utf8',
    env: { ...process.env, GITHUB_STEP_SUMMARY: summary, REJECTED: '', COUNT: '' },
  });
  assert.equal(result.status, 0);
  assert.ok(readFileSync(summary, 'utf8').includes('No status preview: the renderer failed (TypeError).'));
  assert.ok(!readFileSync(summary, 'utf8').includes('includes is not a function'));
});
