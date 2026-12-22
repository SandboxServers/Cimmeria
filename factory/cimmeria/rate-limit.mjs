// GitHub rate limits (D-R4-36): what counts as one, how long to wait, and the two loops that wait. A client reads through
// limitGate. Every write goes through sendWrite, which waits first and runs its live check last, right before the send.
// The waits share the process budget of outage.mjs. A limit that needs more than what is left is thrown at once:
// asking again early can get the App banned.
import { reserve, spentSeconds, waitSeconds } from './outage.mjs';

export const LIMIT_RETRIES = 3;
export const WRITE_GAP_MS = 1000;
const MINUTE = 60;
const LOW_SHARE = 0.1;
const NAMES_LIMIT = /rate limit|abuse detection/i;

let random = Math.random;
let lastWrite = -Infinity;
const gates = new Map();
/** setRandom (tests): replaces the jitter source and forgets the last write and every gate; returns the previous source. */
export function setRandom(fn) { const previous = random; random = fn; lastWrite = -Infinity; gates.clear(); return previous; }

/** A header as a whole number, or null when it is missing or not one. */
function number(headers, name) {
  const raw = headers?.get?.(name);
  return /^\d+$/.test(String(raw ?? '').trim()) ? Number(raw) : null;
}

/** readLimits: the rate headers of one response. `reset` is a UTC epoch second. */
export const readLimits = (headers) => ({
  limit: number(headers, 'x-ratelimit-limit'),
  remaining: number(headers, 'x-ratelimit-remaining'),
  reset: number(headers, 'x-ratelimit-reset'),
  resource: headers?.get?.('x-ratelimit-resource') ?? 'core',
  retryAfter: number(headers, 'retry-after'),
});

/**
 * classify: the limit a refused response reports, as { kind, seconds }, or null when it is no limit. `strikes` is how many
 * limits this client met in a row. GitHub's rule: retry-after first; then the reset time when nothing remains; else one
 * minute, doubled each time. A permission refusal is a 403 too, and never a limit.
 */
export function classify({ status, message = '', limits, strikes = 0, nowMs }) {
  const text = String(message);
  if (status !== 429 && status !== 403) return null;
  if (status === 403) {
    if (/not accessible/i.test(text)) return null;
    if (limits.retryAfter === null && limits.remaining !== 0 && !NAMES_LIMIT.test(text)) return null;
  }
  const kind = limits.remaining === 0 ? 'primary' : 'secondary';
  if (limits.retryAfter !== null) return { kind, seconds: Math.max(1, limits.retryAfter) };
  if (limits.remaining === 0 && limits.reset !== null) return { kind, seconds: Math.max(1, Math.ceil(limits.reset - nowMs / 1000)) };
  return { kind, seconds: MINUTE * 2 ** strikes };
}

/** True for a GraphQL answer with HTTP 200 whose errors name the rate limit. */
export const graphqlLimited = (data) => Array.isArray(data?.errors)
  && data.errors.some((e) => e?.type === 'RATE_LIMITED' || NAMES_LIMIT.test(String(e?.message)));

/** A GET, a HEAD, or a GraphQL document that is plainly a query. Only these are sent again by the client itself. */
export function isRead(method, path, body) {
  if (['GET', 'HEAD'].includes(String(method).toUpperCase())) return true;
  const query = String(body?.query ?? '');
  return path === '/graphql' && /^\s*(?:query\b|\{)/.test(query) && !/\b(?:mutation|subscription)\b/.test(query);
}

// One entry per client and resource, printed at exit. Nothing is registered until a response carries the headers.
const budgets = new Set();
let armed = false;
let refusals = 0;
function reportAtExit() {
  for (const b of budgets) {
    console.error(`factory: GitHub budget ${b.resource}: ${b.remaining} of ${b.limit} left, resets ${new Date(b.reset * 1000).toISOString()}`);
  }
  console.error(`factory: GitHub limits: ${refusals} refusal(s), ${spentSeconds()} s of retry waits`);
}

/**
 * limitGate: the limit state of one token; a client gets it through gateFor. After a limit nothing is sent before its wait is over, whoever
 * asks. A read waits while the budget allows. A write never waits here, because its live check would go stale:
 * it is thrown back to sendWrite, unsent.
 */
export function limitGate() {
  let until = 0;
  // Reads and writes count apart: the live check reads between two tries of a write, and must not reset its count.
  const strikes = { read: 0, write: 0 };
  let sleeping = null;
  const mine = new Map();

  // The jitter keeps parallel jobs from coming back in the same second. It is only ever added to the wait.
  const block = (seconds) => {
    const jitter = Math.ceil(random() * Math.min(10, 1 + seconds / 10));
    until = Math.max(until, Date.now() + (seconds + jitter) * 1000);
  };

  /** Waits until the limit is over. False when the wait does not fit the budget. Parallel callers share one sleep. */
  async function hold() {
    if (sleeping) return sleeping;
    const target = until;
    const left = Math.ceil((target - Date.now()) / 1000);
    if (left <= 0) return true;
    if (!reserve(left)) return false;
    console.error(`factory: GitHub rate limit, waiting ${left} s`);
    sleeping = waitSeconds(left).then(() => {
      if (until === target) until = 0;
      return true;
    }).finally(() => { sleeping = null; });
    return sleeping;
  }

  const mark = (error) => Object.assign(error, { rateLimit: { seconds: Math.max(1, Math.ceil((until - Date.now()) / 1000)), hold } });

  /** seen: records the headers of every response, and closes the gate when nothing remains. */
  function seen(headers) {
    const limits = readLimits(headers);
    if (limits.limit === null || limits.remaining === null || limits.reset === null) return limits;
    let budget = mine.get(limits.resource);
    if (!budget) {
      budget = { resource: limits.resource, warned: false };
      mine.set(limits.resource, budget);
      budgets.add(budget);
      if (!armed) { armed = true; process.once('exit', reportAtExit); }
    }
    Object.assign(budget, { limit: limits.limit, remaining: limits.remaining, reset: limits.reset });
    if (!budget.warned && limits.remaining < limits.limit * LOW_SHARE) {
      budget.warned = true;
      console.error(`factory: GitHub budget ${limits.resource} is low: ${limits.remaining} of ${limits.limit} left`);
    }
    if (limits.remaining === 0) block(Math.max(1, Math.ceil(limits.reset - Date.now() / 1000)));
    return limits;
  }

  /** refused: the rate-limit form of `error`, or `error` unchanged when the response is no limit. */
  function refused(error, { status, message, limits, read }) {
    const side = read ? 'read' : 'write';
    const open = until <= Date.now();
    const limit = classify({ status, message, limits, strikes: strikes[side], nowMs: Date.now() });
    if (!limit) return error;
    refusals += 1;
    // Parallel reads that meet the same limit are one strike, and add no second wait.
    if (open || limits.retryAfter !== null) block(limit.seconds);
    if (open) strikes[side] += 1;
    if (!/rate limit/i.test(error.message)) error.message += ' (GitHub rate limit)';
    return mark(error);
  }

  /** run: one request. A read is repeated after a limit while the wait fits, at most LIMIT_RETRIES times. */
  async function run(method, path, body, send) {
    const read = isRead(method, path, body);
    for (let attempt = 0; ; attempt++) {
      while (until > Date.now()) {
        if (!read || !(await hold())) {
          throw mark(Object.assign(new Error(`${method} ${path} -> 429: not sent, GitHub rate limit until ${new Date(until).toISOString()}`), { status: 429 }));
        }
      }
      try {
        const answer = await send();
        strikes[read ? 'read' : 'write'] = 0;
        return answer;
      } catch (e) {
        if (!read || !e?.rateLimit || attempt >= LIMIT_RETRIES || !(await hold())) throw e;
      }
    }
  }

  return { seen, refused, run };
}

/** gateFor: the one limit gate of a token, so every client built with that token in this process keeps the same wait. */
export function gateFor(token) {
  let gate = gates.get(token);
  if (!gate) { gate = limitGate(); gates.set(token, gate); }
  return gate;
}

/**
 * sendWrite: one write, sent at least WRITE_GAP_MS after this process's last one. `check` throws to refuse it, and always
 * runs after every wait and right before `send`; when a read inside the check had to wait, the check runs again.
 * Only a rate limit is sent again (GitHub refused it, so nothing was applied), and only with `resend`. A 5xx or a
 * dropped connection may have landed, so it is thrown. `check` gets { again } true after the first time.
 */
export async function sendWrite({ check = async () => {}, send, resend = true }) {
  const once = async () => {
    try { return await send(); } finally { lastWrite = Date.now(); }
  };
  let again = false;
  for (let attempt = 0; ; attempt++) {
    const gap = lastWrite + WRITE_GAP_MS - Date.now();
    if (gap > 0) await waitSeconds(gap / 1000);
    let before;
    do {
      before = spentSeconds();
      await check({ again });
      again = true;
    } while (spentSeconds() !== before);
    try {
      return await once();
    } catch (e) {
      if (!resend || !e?.rateLimit || attempt >= LIMIT_RETRIES || !(await e.rateLimit.hold())) throw e;
    }
  }
}
