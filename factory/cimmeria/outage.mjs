// GitHub outages (D-FW67): what counts as one, and the bounded retry of a read. Only GET and HEAD are retried. A
// write is never re-sent here: a 5xx on a write is ambiguous, because GitHub may have applied it.
import { apiOrigin } from './origin.mjs';

const STATUSES = new Set([500, 502, 503, 504]);
const CODES = new Set(['ECONNRESET', 'ECONNREFUSED', 'ETIMEDOUT', 'EAI_AGAIN', 'UND_ERR_SOCKET', 'UND_ERR_CONNECT_TIMEOUT']);
const TEXT = /-> 50[0234]\b|fetch failed|ECONNRESET|ECONNREFUSED|ETIMEDOUT|EAI_AGAIN/;
export const READ_WAITS = Object.freeze([2, 8, 20, 40, 60]);
export const READ_BUDGET_SECONDS = 180;

let waiter = (seconds) => new Promise((resolve) => { setTimeout(resolve, seconds * 1000); });
let spent = 0;

/** setWaiter (tests): replaces the real sleep and zeroes the spent budget; returns the previous waiter. */
export function setWaiter(fn) { const previous = waiter; waiter = fn; spent = 0; return previous; }

/** reserve: takes `seconds` from the process wait budget, shared by outages and rate limits. False when they do not fit. */
export function reserve(seconds) {
  if (spent + seconds > READ_BUDGET_SECONDS) return false;
  spent += seconds;
  return true;
}

/** spentSeconds: what the process has taken from the budget. It grows whenever a read had to wait. */
export const spentSeconds = () => spent;

/** waitSeconds: sleeps, except against the loopback test origin, where child-process tests must not wait. */
export async function waitSeconds(seconds) {
  if (seconds <= 0 || apiOrigin().startsWith('http://127.0.0.1:')) return;
  await waiter(seconds);
}

/** isOutage: true for a 5xx or a dropped connection. A known HTTP status decides alone; a rejection is read by its reason. */
export function isOutage(e) {
  if (Number.isInteger(e?.status)) return STATUSES.has(e.status);
  if (CODES.has(e?.cause?.code) || CODES.has(e?.code)) return true;
  return TEXT.test(`${e?.rejection?.reason ?? ''} ${e?.message ?? ''}`);
}

/** retryRead: runs `send`, again after each READ_WAITS step while a GET or HEAD meets an outage and the process has budget left. */
export async function retryRead(method, send) {
  const read = ['GET', 'HEAD'].includes(String(method).toUpperCase());
  for (let attempt = 0; ; attempt++) {
    try {
      return await send();
    } catch (e) {
      const wait = READ_WAITS[attempt];
      if (!read || !isOutage(e) || wait === undefined || !reserve(wait)) throw e;
      console.error(`factory: GitHub read failed, retry ${attempt + 1} of ${READ_WAITS.length} in ${wait} s`);
      await waitSeconds(wait);
    }
  }
}
