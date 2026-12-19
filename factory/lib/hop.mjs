// Hop counter: every factory write carries a hidden marker so the next event
// knows how many agent steps have run since a human last acted.

import { MAX_HOPS } from './config.mjs';

const MARKER_RE = /<!--\s*cimmeria-factory:hop=(\d+)(?:\s+agent=([\w-]+))?(?:\s+round=(\d+))?\s*-->/g;

/** Build the marker to embed in a comment, PR body or issue body. */
export function marker(hop, agent, round = 0) {
  if (!Number.isInteger(hop) || hop < 0) throw new Error(`bad hop: ${hop}`);
  return `<!-- cimmeria-factory:hop=${hop}${agent ? ` agent=${agent}` : ''}${round > 0 ? ` round=${round}` : ''} -->`;
}

/** All markers in one text, in order. */
export function parseMarkers(text) {
  const out = [];
  for (const m of String(text ?? '').matchAll(MARKER_RE)) {
    out.push({ hop: Number(m[1]), agent: m[2] ?? null, round: Number(m[3] ?? 0) });
  }
  return out;
}

/**
 * The hop of the most recent factory write in a thread.
 * `texts` must be chronological (issue/PR body first, then comments oldest→newest).
 * The latest marker wins, not the largest: a human gate restarts the count at 1.
 */
export function latestHop(texts) {
  let hop = 0;
  for (const t of texts) {
    const ms = parseMarkers(t);
    if (ms.length) hop = ms[ms.length - 1].hop;
  }
  return hop;
}

/**
 * Incoming hop for an event.
 * - A human acting restarts the chain (0).
 * - repository_dispatch carries the hop in client_payload.
 * - Otherwise the hop is the latest marker in the thread.
 */
export function incomingHop({ senderIsHuman, dispatchHop, threadTexts = [] }) {
  if (senderIsHuman) return 0;
  if (Number.isInteger(dispatchHop)) return dispatchHop;
  return latestHop(threadTexts);
}

/** The hop the woken agent's writes carry, or null if the chain must halt. */
export function nextHop(incoming) {
  const next = incoming + 1;
  return next > MAX_HOPS ? null : next;
}

/** The fix round of the most recent factory write in a thread (0 before any fix). */
export function latestRound(texts) {
  let round = 0;
  for (const t of texts) {
    const ms = parseMarkers(t);
    if (ms.length) round = ms[ms.length - 1].round;
  }
  return round;
}

/** Stamp the fix round onto every marker in a text that has none. */
export function withRound(text, round) {
  if (!(round > 0)) return text;
  return String(text).replace(/<!--\s*cimmeria-factory:hop=(\d+)(\s+agent=[\w-]+)?\s*-->/g, (_, h, a) => `<!-- cimmeria-factory:hop=${h}${a ?? ''} round=${round} -->`);
}
