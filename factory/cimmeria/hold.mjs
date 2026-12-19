// C34 (FR-62, Borrow, E-R3-9): upstream holds. It is pure: it reads no file, clock or network and never sets or clears
// the pause flag. A `hold` decision becomes a marker in the issue comment. A `human` hold is released only by a newer
// command from a person once the upstream is clear, never by a timer; a `time` hold (a GitHub rate limit) is released
// when the limit clears. Writing the marker and the command syntax are E-R3-9.
import { TRANSIENT_CLASSES } from './transient.mjs';

export const HOLD_MARKER = 'cimmeria-factory:hold';
const AGENT_RE = /^[a-z][a-z0-9-]*$/;
const MARKER_RE = /<!-- cimmeria-factory:hold v=1 cls=([a-z_]+) release=(time|human) issue=(\d+) gen=(\S+) agent=([a-z][a-z0-9-]*) since=(\S+) -->/;

/**
 * holdFor: the hold for one transient decision, or null unless the decision is a `hold`. The hold is frozen and keeps
 * `generation` as a string. It throws TypeError for a bad `since`, `issue`, `generation`, `agent` or `release`.
 */
export function holdFor(decision, { since, issue, generation, agent } = {}) {
  if (decision?.action !== 'hold') return null;
  if (typeof since !== 'string' || /\s/.test(since) || Number.isNaN(Date.parse(since))) {
    throw new TypeError('hold since must be a date string without spaces');
  }
  if (!Number.isInteger(issue) || issue < 1) throw new TypeError('hold issue must be a positive integer');
  const gen = String(generation);
  if (gen === '' || /\s/.test(gen)) throw new TypeError('hold generation must be one word');
  if (typeof agent !== 'string' || !AGENT_RE.test(agent)) throw new TypeError('hold agent is not a slug');
  if (decision.release !== 'time' && decision.release !== 'human') throw new TypeError('hold release must be time or human');
  return Object.freeze({ cls: decision.cls, release: decision.release, since, issue, generation: gen, agent });
}

/** holdMarker: the hidden HTML comment that records a hold in an issue comment. */
export function holdMarker(hold) {
  return `<!-- ${HOLD_MARKER} v=1 cls=${hold.cls} release=${hold.release} issue=${hold.issue} gen=${hold.generation} ` +
    `agent=${hold.agent} since=${hold.since} -->`;
}

/** parseHold: the first hold marker in the text, or null when there is none or its class is unknown. */
export function parseHold(text) {
  const match = MARKER_RE.exec(String(text));
  if (!match || !TRANSIENT_CLASSES.includes(match[1])) return null;
  return Object.freeze({ cls: match[1], release: match[2], since: match[6], issue: Number(match[3]),
    generation: match[4], agent: match[5] });
}

/**
 * releaseHold: whether a hold is released now. The first rule that applies decides. `command` is the newest command
 * on the issue (or null) and `clear` says whether the upstream is clear.
 */
export function releaseHold(hold, { command = null, clear = false } = {}) {
  if (hold == null) return { released: true, why: 'no hold' };
  if (clear !== true) return { released: false, why: 'upstream not clear' };
  if (hold.release === 'time') return { released: true, why: 'limit cleared' };
  if (command == null) return { released: false, why: 'held until a person acts' };
  if (command.human !== true) return { released: false, why: 'command not from a person' };
  if (command.issue !== hold.issue || String(command.generation) !== hold.generation) {
    return { released: false, why: 'command for another issue or generation' };
  }
  if (!(Date.parse(command.createdAt) > Date.parse(hold.since))) return { released: false, why: 'command older than the hold' };
  return { released: true, why: 'released by a person' };
}
