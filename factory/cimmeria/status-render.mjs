// C37 (FR-66, Borrow): the status block. It is pure: it reads no file, clock or network and makes no model call.
// Line 1 carries the marker and a digest of lines 2 to 6, so an unchanged status is never rewritten (sameStatus).
// `why` and `evidence` are never rendered: free text stays in run.json.
import { createHash } from 'node:crypto';
import { RESUME_ACTIONS, STOP_WHERE } from './stop-report.mjs';

export const STATUS_MARKER = 'cimmeria-factory:status';

/** NEXT_TEXT: one fixed sentence per resume action (C37). */
export const NEXT_TEXT = Object.freeze({
  none: 'Nothing to do.',
  wait: 'Wait. The factory may act again once the limit or the running claim ends.',
  retry: 'An automatic retry is allowed: nothing was written.',
  unpause: 'A maintainer clears the factory pause.',
  reapprove: 'A person with an approver role re-applies the opt-in label.',
  recover: 'A later event can publish the saved result.',
  rerun: 'A person re-applies the opt-in label to run it again.',
  human: 'A maintainer reads the run log and decides.',
});

const AGENT = /^[a-z][a-z0-9-]*$/;
const WHAT = /^[a-z_]+( \(deferred\))?$/;
const FIRST = new RegExp(`^<!-- ${STATUS_MARKER} v=1 digest=([0-9a-f]{16}) -->`);

/** digestOf: the first 16 hex characters of the sha256 of lines 2 to 6, joined with a newline. */
const digestOf = (lines) => createHash('sha256').update(lines.join('\n')).digest('hex').slice(0, 16);

/** check: throws a TypeError that names the field when a value is outside its closed set. */
function check(ok, field) {
  if (!ok) throw new TypeError(`status: ${field} is outside its closed set`);
}

/**
 * renderStatus: `{ body, digest }` for a stop report and the agent's name. Every field the status shows is checked
 * against its closed set first, so a free-text value cannot reach the body.
 */
export function renderStatus(report, { agent } = {}) {
  const { what, where, resume, success, modelCall } = report ?? {};
  check(typeof agent === 'string' && AGENT.test(agent), 'agent');
  check(typeof what === 'string' && WHAT.test(what), 'what');
  check(STOP_WHERE.includes(where), 'where');
  check(RESUME_ACTIONS.includes(resume), 'resume');
  check(typeof success === 'boolean', 'success');
  check(typeof modelCall === 'boolean', 'modelCall');
  const rest = [
    `**Factory ${agent}: ${success ? 'finished' : 'stopped'}**`,
    `What: ${what}`,
    `Where: ${where}`,
    `Next: ${NEXT_TEXT[resume]}`,
    `Model call to resume: ${modelCall ? 'yes' : 'no'}`,
  ];
  const digest = digestOf(rest);
  return { body: [`<!-- ${STATUS_MARKER} v=1 digest=${digest} -->`, ...rest].join('\n'), digest };
}

/** statusDigest: the digest on the first line of `body`, or null when the body has no status marker. */
export function statusDigest(body) {
  const match = typeof body === 'string' ? FIRST.exec(body) : null;
  return match ? match[1] : null;
}

/** sameStatus: true when the existing body on the issue carries the digest of the rendered status. */
export function sameStatus(existingBody, rendered) {
  return statusDigest(existingBody) === rendered.digest;
}
