// SC-01b: the status renderer v2. The digest goldens and the two full bodies pin the layout; a revert of the digest
// (line 2 only) or of the omitted-stages line fails them. The fixtures use only fixture logins and closed-set values.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MAX_HOPS } from '../../lib/config.mjs';
import { renderStatus } from '../../cimmeria/status-render.mjs';
import { stopReport } from '../../cimmeria/stop-report.mjs';
import {
  STATUS_HOP_MAX,
  STATUS_MAX_CHARS,
  STATUS_MAX_STAGES,
  STATUS_V2_STATES,
  renderStatusV2,
  statusVersion,
} from '../../cimmeria/status-v2.mjs';

const SOURCE = readFileSync(new URL('../../cimmeria/status-v2.mjs', import.meta.url), 'utf8');

/** assertClosed: the call throws the shared closed-set TypeError that names the field. */
function assertClosed(fn, field) {
  assert.throws(fn, (error) => error instanceof TypeError
    && error.message === `status: ${field} is outside its closed set`);
}

/** stage: one stage row with fixture values. */
const stage = (over = {}) => ({ agent: 'implementer', state: 'running', what: null, model: 'claude-sonnet-5', effort: 'high', modelCalls: 2, turns: null, ...over });

const FINISHED = stopReport({ outcome: 'result', hasResult: true });
const STOPPED = stopReport({ outcome: 'stopped', stopReason: 'UNSUPPORTED_CAPABILITY: x' });
const REFUSED_EVENT = { kind: 'labeled', actor: 'fixture-outsider', verdict: 'refused', code: 'UNAUTHORIZED_APPROVAL' };
const MANY = Array.from({ length: 13 }, (_, i) => stage({ agent: `agent-${i}`, state: 'queued', model: null, effort: null, modelCalls: null }));

/** VIEWS: one view per state, plus a running view with 13 stages. */
const VIEWS = {
  not_started: { state: 'not_started', generation: 1, hop: 0, stages: [stage({ agent: 'spec-writer', state: 'not_started', model: null, effort: null, modelCalls: null })] },
  queued: { state: 'queued', generation: 1, hop: 0, stages: [stage({ agent: 'spec-writer', state: 'queued', modelCalls: null })] },
  running: { state: 'running', generation: 1, hop: 1, stages: [stage({ agent: 'spec-writer', state: 'done', what: 'result', modelCalls: 1, turns: 4 }), stage({ state: 'running' })] },
  running13: { state: 'running', generation: 2, hop: 3, stages: MANY },
  finished: { state: 'finished', generation: 1, hop: 2, stages: [stage({ state: 'done', turns: 7 })], report: FINISHED },
  stopped: { state: 'stopped', generation: 1, hop: 2, stages: [stage({ state: 'stopped', what: 'unsupported_capability' })], report: STOPPED, code: 'UNSUPPORTED_CAPABILITY' },
  paused: { state: 'paused', generation: 1, hop: 1, stages: [stage({ state: 'queued' })], code: 'PAUSED', where: 'admission' },
  refused: { state: 'refused', generation: 1, hop: 0, stages: [stage({ agent: 'spec-writer', state: 'needs_person' })], code: 'UNAUTHORIZED_APPROVAL', where: 'admission', lastEvent: REFUSED_EVENT },
};

/** DIGESTS: the committed digest of each view (the first 16 hex characters of the sha256 of lines 2 to the end). */
const DIGESTS = {
  not_started: 'e482a3b2e7bac25d',
  queued: 'edc15eaaf690df95',
  running: '2f55ff99102af836',
  running13: '6a74d583896e4e6f',
  finished: '118f38525394bb15',
  stopped: 'cd14ad45ff975ebb',
  paused: '6642b4e2cebe750e',
  refused: '38d695d92e61ed6c',
};

/** STOPPED_BODY: the whole stopped status, line by line (the layout of SC-01b). */
const STOPPED_BODY = [
  '<!-- cimmeria-factory:status v=2 digest=cd14ad45ff975ebb -->',
  '**Factory status: \u26D4 Stopped**',
  '',
  'Generation 1 \u00B7 hop 2/5',
  '',
  '| # | Stage | Status | Detail | Model | Reasoning | Model calls | Turns |',
  '|---|---|---|---|---|---|---|---|',
  '| 1 | implementer | \u26D4 Stopped | unsupported_capability | claude-sonnet-5 | high | 2 | ? |',
  '',
  '**Next:** A maintainer reads the run log and decides.',
  '',
  '- **What:** blocked',
  '- **Where:** pre-model',
  '- **Why:** The agent needs a capability that is not available (see below).',
  '- **To clear it:** The owner makes the capability available; that is a policy change.',
  '- *Last resort:* Ask a maintainer on the thread.',
  '',
  '**Steering:** Follow **To clear it**, then a person with an approver role re-applies the `factory:opt-in` label.',
  '',
  '_The factory updates this comment at every stage; edits to it are overwritten._',
].join('\n');

/** REFUSED_BODY: the whole refused status, line by line, with its Last event line. */
const REFUSED_BODY = [
  '<!-- cimmeria-factory:status v=2 digest=38d695d92e61ed6c -->',
  '**Factory status: \u274C Refused**',
  '',
  'Generation 1 \u00B7 hop 0/5',
  '',
  '| # | Stage | Status | Detail | Model | Reasoning | Model calls | Turns |',
  '|---|---|---|---|---|---|---|---|',
  '| 1 | spec-writer | \u26A0\uFE0F Needs a person | - | claude-sonnet-5 | high | 2 | ? |',
  '',
  '**Next:** Read **To clear it** below.',
  '',
  '- **What:** rejected',
  '- **Where:** admission',
  '- **Why:** The approver does not hold an approver role.',
  '- **To clear it:** A person with an approver role re-applies the opt-in label.',
  '- *Last resort:* Ask a maintainer on the thread.',
  '',
  '**Steering:** Follow **To clear it**; the factory acts on the next `factory:opt-in` label.',
  '',
  'Last event: `labeled` by `fixture-outsider`: \u274C refused (`UNAUTHORIZED_APPROVAL`)',
  '',
  '_The factory updates this comment at every stage; edits to it are overwritten._',
].join('\n');

test('SC-01b every state renders with its golden digest and a v2 marker', () => {
  for (const [name, digest] of Object.entries(DIGESTS)) {
    const rendered = renderStatusV2(VIEWS[name]);
    assert.equal(rendered.digest, digest, `${name} digest`);
    assert.equal(rendered.body.split('\n')[0], `<!-- cimmeria-factory:status v=2 digest=${digest} -->`, `${name} marker`);
    assert.deepEqual(statusVersion(rendered.body), { version: 2, digest }, `${name} version`);
  }
});

test('SC-01b the stopped and refused bodies match the layout line by line', () => {
  assert.equal(renderStatusV2(VIEWS.stopped).body, STOPPED_BODY);
  assert.equal(renderStatusV2(VIEWS.refused).body, REFUSED_BODY);
});

test('SC-01b a 13-stage status shows 12 rows and the omission line', () => {
  const { body } = renderStatusV2(VIEWS.running13);
  const rows = body.split('\n').filter((line) => /^\| \d+ \| /.test(line));
  assert.equal(rows.length, STATUS_MAX_STAGES);
  assert.equal(rows.at(-1), '| 12 | agent-11 | \u23F3 Queued | - | - | - | ? | ? |');
  assert.ok(body.includes('\n_1 more stages not shown._\n'));
  assert.equal(body.includes('| 13 |'), false);
});

test('SC-01b free text (report.why) never reaches the stopped body', () => {
  const { body } = renderStatusV2({ ...VIEWS.stopped, report: { ...STOPPED, why: 'SECRET-WHY-TEXT' } });
  assert.equal(body.includes('SECRET-WHY-TEXT'), false);
  assert.equal(body, STOPPED_BODY);
});

test('SC-01b rendering the same view twice gives the same body', () => {
  assert.equal(renderStatusV2(VIEWS.refused).body, renderStatusV2(VIEWS.refused).body);
});

test('SC-01b a change of lastEvent verdict changes the digest', () => {
  const accepted = { kind: 'labeled', actor: 'fixture-outsider', verdict: 'accepted', code: null };
  const a = renderStatusV2({ ...VIEWS.queued, lastEvent: accepted }).digest;
  const b = renderStatusV2({ ...VIEWS.queued, lastEvent: REFUSED_EVENT }).digest;
  assert.notEqual(a, b);
  assert.ok(renderStatusV2({ ...VIEWS.queued, lastEvent: accepted }).body.includes('\u2705 accepted'));
  assert.ok(renderStatusV2({ ...VIEWS.queued, lastEvent: REFUSED_EVENT }).body.includes('\u274C refused (`UNAUTHORIZED_APPROVAL`)'));
});

test('SC-01b unknown generation and hop show a question mark; a state with no remedy has no remedy lines', () => {
  const { body } = renderStatusV2({ ...VIEWS.queued, generation: null, hop: null });
  assert.ok(body.includes('Generation ? \u00B7 hop ?/5'));
  assert.equal(body.includes('- **What:**'), false);
});

test('SC-01b each closed-set value that is outside its set throws a TypeError that names its field', () => {
  assertClosed(() => renderStatusV2({ ...VIEWS.queued, state: 'bogus' }), 'state');
  assertClosed(() => renderStatusV2({ ...VIEWS.refused, code: 'BOT_LOOP' }), 'code');
  assertClosed(() => renderStatusV2({ ...VIEWS.paused, code: null }), 'code');
  assertClosed(() => renderStatusV2({ ...VIEWS.finished, report: { ...FINISHED, success: false } }), 'report');
  assertClosed(() => renderStatusV2({ ...VIEWS.queued, stages: [stage({ effort: 'ultra' })] }), 'stages[0].effort');
  assertClosed(() => renderStatusV2({ ...VIEWS.queued, generation: 0 }), 'generation');
  assertClosed(() => renderStatusV2({ ...VIEWS.queued, hop: 6 }), 'hop');
  assertClosed(() => renderStatusV2({ ...VIEWS.queued, stages: [] }), 'stages');
  assertClosed(() => renderStatusV2({ ...VIEWS.queued, stages: new Array(1) }), 'stages[0]');
});

test('SC-01b a body over STATUS_MAX_CHARS throws a RangeError', () => {
  const view = { ...VIEWS.queued, stages: [stage({ state: 'queued', what: 'a'.repeat(STATUS_MAX_CHARS) })] };
  assert.throws(() => renderStatusV2(view), (error) => error instanceof RangeError
    && error.message === 'status: body exceeds STATUS_MAX_CHARS');
});

test('SC-01b statusVersion reads v1 and v2 bodies and gives null for anything else', () => {
  const v1 = renderStatus({ what: 'blocked', where: 'pre-model', resume: 'human', success: false, modelCall: false }, { agent: 'implementer' });
  assert.deepEqual(statusVersion(v1.body), { version: 1, digest: v1.digest });
  assert.equal(statusVersion('hello'), null);
  assert.equal(statusVersion(null), null);
});

test('SC-01b the hop cap and the state list match the chain and the contract', () => {
  assert.equal(STATUS_HOP_MAX, MAX_HOPS);
  assert.equal(STATUS_MAX_STAGES, 12);
  assert.equal(STATUS_MAX_CHARS, 48000);
  assert.deepEqual(STATUS_V2_STATES, ['not_started', 'queued', 'running', 'finished', 'stopped', 'paused', 'refused']);
});

test('SC-01b the module reads no file, clock, environment or network', () => {
  for (const token of ['node:fs', 'node:child_process', 'node:http', 'fetch(', 'FACTORY_NOW', 'Date.now', 'process.env']) {
    assert.equal(SOURCE.includes(token), false, `status-v2.mjs must not use ${token}`);
  }
});
