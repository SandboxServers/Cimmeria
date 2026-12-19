// C30 (FR-54, D-FR45, Borrow): the transient classifier. It is pure: it reads no file, clock or network and makes no
// model call. A failure is classified by its text, status and phase, and a decision says whether to retry, hold or ask
// a person. The Claude signatures (rows 2 to 4) are provisional until R2 (E-R2-7); the rows are data, so that
// correction is a table edit. The GitHub rate-limit test is pause.mjs's isRateLimit.
import { isRateLimit } from './pause.mjs';

export const TRANSIENT_CLASSES = Object.freeze(['github_unavailable', 'github_rate_limited', 'claude_unavailable',
  'subscription_exhausted', 'claude_auth_expired', 'checkout_failed', 'dependency_install_failed',
  'artifact_transfer_failed', 'unknown']);
export const MAX_TRANSIENT_ATTEMPTS = 3;
export const BACKOFF_SECONDS = Object.freeze([60, 300]);

/**
 * SIGNATURES: rows 1 to 8 of C30, in precedence order (row 9, `unknown`, is the fallback). `phases` null means any
 * phase. `status` lists the HTTP statuses that match, `rateLimit` asks isRateLimit, and `re` is the text signature.
 * Row 2 comes before row 3 and row 3 before row 4, so an expired login is never a usage limit and an exhausted
 * subscription is never an outage.
 */
export const SIGNATURES = Object.freeze([
  Object.freeze({ cls: 'github_rate_limited', phases: null, status: Object.freeze([429]), rateLimit: true, re: null }),
  Object.freeze({ cls: 'claude_auth_expired', phases: Object.freeze(['model']), status: null, rateLimit: false,
    re: /not logged in|please run \/login|login (has )?expired|oauth token (has )?expired|invalid api key|authentication_error/i }),
  Object.freeze({ cls: 'subscription_exhausted', phases: Object.freeze(['model']), status: null, rateLimit: false,
    re: /usage limit|limit reached|quota|credit balance|subscription/i }),
  Object.freeze({ cls: 'claude_unavailable', phases: Object.freeze(['model']), status: null, rateLimit: false,
    re: /overloaded|\b529\b|api error: 5\d\d|service unavailable|ECONNRESET|ETIMEDOUT|EAI_AGAIN/i }),
  Object.freeze({ cls: 'github_unavailable', phases: Object.freeze(['github', null]),
    status: Object.freeze([500, 501, 502, 503, 504]), rateLimit: false,
    re: /-> (500|502|503|504):|ECONNRESET|ETIMEDOUT|EAI_AGAIN|socket hang up/i }),
  Object.freeze({ cls: 'checkout_failed', phases: Object.freeze(['checkout']), status: null, rateLimit: false,
    re: /unable to access|could not read from remote|early EOF|RPC failed|ECONNRESET|ETIMEDOUT/i }),
  Object.freeze({ cls: 'dependency_install_failed', phases: Object.freeze(['install']), status: null, rateLimit: false,
    re: /ECONNRESET|ETIMEDOUT|EAI_AGAIN|ERR_SOCKET_TIMEOUT|npm ERR! network|503 Service Unavailable/i }),
  Object.freeze({ cls: 'artifact_transfer_failed', phases: Object.freeze(['artifact']), status: null, rateLimit: false,
    re: /ECONNRESET|ETIMEDOUT|unable to (upload|download) artifact|-> 5\d\d:/i }),
]);

/** matchesRow: one SIGNATURES row against a failure ({ text, status, phase }). */
function matchesRow(row, { text, status, phase }) {
  if (row.phases !== null && !row.phases.includes(phase)) return false;
  if (row.rateLimit && isRateLimit({ message: text })) return true;
  if (row.status !== null && row.status.includes(status)) return true;
  return row.re !== null && row.re.test(text);
}

/** classifyFailure: the class of the first matching SIGNATURES row, or `unknown` (C30 row 9, which needs a human). */
export function classifyFailure({ text = '', status = null, phase = null } = {}) {
  const failure = { text: String(text), status, phase };
  const row = SIGNATURES.find((r) => matchesRow(r, failure));
  return row ? row.cls : 'unknown';
}

/**
 * mayHaveWritten (Borrow): the write gate's input. True when nothing is known (both null), when the guard's write log
 * is not empty, or when the publication record sent anything. Otherwise false.
 */
export function mayHaveWritten({ writes = null, publication = null } = {}) {
  if (writes === null && publication === null) return true;
  if (Array.isArray(writes) && writes.length > 0) return true;
  return publication !== null && publication.sent !== 0;
}

/**
 * transientDecision: the action for one class at one attempt, with no model call. A `retry` needs `written === false`
 * (Borrow write gate); otherwise it becomes `human`. `release` is 'time' only for a GitHub rate limit, 'human' for other holds.
 */
export function transientDecision({ cls, attempt = 1, written = true }) {
  if (!TRANSIENT_CLASSES.includes(cls)) throw new TypeError(`unknown transient class: ${cls}`);
  if (!Number.isInteger(attempt) || attempt < 1) throw new TypeError(`attempt must be an integer of 1 or more: ${attempt}`);
  const decide = (action, retryAfterSeconds, release) => ({ cls, action, attempt, maxAttempts: MAX_TRANSIENT_ATTEMPTS,
    retryAfterSeconds, release, modelCalls: 0 });
  if (cls === 'github_rate_limited') return decide('hold', null, 'time');
  if (cls === 'subscription_exhausted' || cls === 'claude_auth_expired') return decide('hold', null, 'human');
  if (cls === 'unknown') return decide('human', null, null);
  const outage = cls === 'github_unavailable' || cls === 'claude_unavailable';
  if (attempt >= MAX_TRANSIENT_ATTEMPTS) return outage ? decide('hold', null, 'human') : decide('human', null, null);
  if (written === false) return decide('retry', BACKOFF_SECONDS[attempt - 1], null);
  return decide('human', null, null);
}
