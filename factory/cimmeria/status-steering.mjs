// SC-01a (status v2): the pure sections of the v2 status (SC-01). It is pure: it reads no file, clock, environment or
// network. It imports only from remedies.mjs, stop-report.mjs and status-render.mjs. Free text never reaches it: every
// value is checked against a closed set, and a `why` comes only from the fixed remedy catalogue.
import { LAST_RESORT, REMEDIES, remedyFor } from './remedies.mjs';
import { RESUME_ACTIONS, STOP_WHERE } from './stop-report.mjs';
import { NEXT_TEXT } from './status-render.mjs';

/** STATE_HEAD: the bold head of the status for each overall state. */
export const STATE_HEAD = Object.freeze({
  not_started: '\u2B1C Not started',
  queued: '\u23F3 Queued',
  running: '\u{1F504} Running',
  finished: '\u2705 Finished',
  stopped: '\u26D4 Stopped',
  paused: '\u23F8\uFE0F Paused by an operator',
  refused: '\u274C Refused',
});

/** STATE_NEXT: the Next sentence for the states that need no remedy block. */
export const STATE_NEXT = Object.freeze({
  not_started: 'Nothing has started.',
  queued: 'Nothing to do. The factory starts the next stage.',
  running: 'Nothing to do. The factory is working.',
});

/** STEERING: the steering line for each overall state (labels only; commands arrive in R3, D-SC1). */
export const STEERING = Object.freeze({
  not_started: 'A maintainer adds the `factory:opt-in` label to start.',
  queued: 'A maintainer sets the factory pause to stop new work.',
  running: 'A maintainer sets the factory pause to stop new work.',
  finished: 'A person with an approver role re-applies the `factory:opt-in` label to run it again.',
  stopped: 'Follow **To clear it**, then a person with an approver role re-applies the `factory:opt-in` label.',
  paused: 'Only a maintainer clears the pause; the factory acts on no label while it is set.',
  refused: 'Follow **To clear it**; the factory acts on the next `factory:opt-in` label.',
});

/** STAGE_STATES: the cell text of each stage's state in the stage table. */
export const STAGE_STATES = Object.freeze({
  not_started: '\u2B1C Not started',
  skipped: '\u23ED\uFE0F Skipped',
  queued: '\u23F3 Queued',
  running: '\u{1F504} Running',
  done: '\u2705 Done',
  needs_clarification: '\u2753 Needs clarification',
  failed: '\u274C Failed',
  stopped: '\u26D4 Stopped',
  waiting: '\u23F8\uFE0F Waiting for an operator',
  invalidated: '\u26A0\uFE0F Invalidated',
  needs_person: '\u26A0\uFE0F Needs a person',
});

/** REFUSAL_NOTICE_CODES: the refusals of a human opt-in label that get a notice in the Last event line (SC-04). */
export const REFUSAL_NOTICE_CODES = Object.freeze(['UNAUTHORIZED_APPROVAL', 'STALE_APPROVAL', 'INCOMPLETE_PACKET', 'UNSUPPORTED_KIND',
  'PACKET_FORM_INCOMPLETE', 'RESEARCH_FORM_INCOMPLETE', 'DOCS_FORM_INCOMPLETE', 'CHORE_FORM_INCOMPLETE']);

/** EVENT_KINDS: the issue events the factory reacts to. */
export const EVENT_KINDS = Object.freeze(['opened', 'labeled', 'reopened', 'edited']);

/** STATUS_LOGIN: a GitHub login (or a bot login) that is safe to render in a line. */
export const STATUS_LOGIN = /^[A-Za-z0-9][A-Za-z0-9-]{0,38}(?:\[bot\])?$/;

/** STATUS_FOOTER: the last line of every v2 status. */
export const STATUS_FOOTER = '_The factory updates this comment at every stage; edits to it are overwritten._';

const WHAT = /^[a-z_]+( \(deferred\))?$/;

/** check: throws a TypeError that names the field when a value is outside its closed set. */
function check(ok, field) {
  if (!ok) throw new TypeError(`status: ${field} is outside its closed set`);
}

/** withPeriod: the sentence with a full stop added unless it already ends with one. */
const withPeriod = (text) => (text.endsWith('.') ? text : `${text}.`);

/**
 * remedyLines: the five lines of a remedy block. With a rejection `code` the Why and To clear lines come from the
 * catalogue; with `code` null they come from the resume action. A `why` is never taken from the input.
 */
export function remedyLines({ what, where, code, resume }) {
  check(typeof what === 'string' && WHAT.test(what), 'what');
  check(STOP_WHERE.includes(where), 'where');
  check(code === null || Object.hasOwn(REMEDIES, code), 'code');
  if (code === null) check(RESUME_ACTIONS.includes(resume), 'resume');
  const why = code === null ? 'See the run log.' : withPeriod(remedyFor(code).why);
  const toClear = code === null ? NEXT_TEXT[resume] : remedyFor(code).toClear;
  return [
    `- **What:** ${what}`,
    `- **Where:** ${where}`,
    `- **Why:** ${why}`,
    `- **To clear it:** ${toClear}`,
    `- *Last resort:* ${LAST_RESORT}`,
  ];
}

/** steeringLine: the steering line for an overall state. */
export function steeringLine(state) {
  check(Object.hasOwn(STEERING, state), 'state');
  return `**Steering:** ${STEERING[state]}`;
}

/** lastEventLine: the Last event line for an issue event and its verdict, or null when there is no event. */
export function lastEventLine(event) {
  if (event === null) return null;
  const { kind, actor, verdict, code } = event;
  check(EVENT_KINDS.includes(kind), 'lastEvent.kind');
  check(typeof actor === 'string' && STATUS_LOGIN.test(actor), 'lastEvent.actor');
  if (verdict === 'accepted') {
    check(code === null, 'lastEvent.verdict');
    return `Last event: \`${kind}\` by \`${actor}\`: \u2705 accepted`;
  }
  check(verdict === 'refused' && Object.hasOwn(REMEDIES, code), 'lastEvent.verdict');
  return `Last event: \`${kind}\` by \`${actor}\`: \u274C refused (\`${code}\`)`;
}
