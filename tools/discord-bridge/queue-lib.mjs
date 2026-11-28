// Dev-request queue for the Discord watcher. The model never writes the queue and never decides
// trust: it only names message ids ("REQUEST <id>" lines). The watcher builds each entry from the
// message data it fetched itself, and derives status (new vs unauthorized) from the author's numeric id.
// A status question is an entry with kind "status-question", an investigation request one with kind
// "research-request" (only ever for authorized authors).
import { appendFileSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { snowflake } from './discord.mjs';

/** Kinds an authorized author's message can carry into the queue; the orchestrator answers each. */
export const QUEUE_KINDS = ['status-question', 'research-request'];

/** The allowlist is a JSON array of {id, handle}; ids are numeric Discord user ids. */
export function readAllowlist(file) {
  try {
    const list = JSON.parse(readFileSync(file, 'utf8'));
    const map = new Map();
    for (const e of Array.isArray(list) ? list : []) {
      if (e && snowflake.test(String(e.id))) map.set(String(e.id), String(e.handle ?? ''));
    }
    return map;
  } catch {
    return new Map(); // missing or corrupt: nobody is authorized
  }
}

/** Writes a temp file and renames it over the allowlist, so a crash never leaves a half-written list. */
export function writeAllowlist(file, map) {
  mkdirSync(dirname(file), { recursive: true });
  const tmp = `${file}.tmp`;
  writeFileSync(tmp, `${JSON.stringify([...map].map(([id, handle]) => ({ id, handle })), null, 2)}\n`);
  renameSync(tmp, file);
}

/** Authorization is by numeric id only, never by display name or username. */
export function isAuthorized(authorId, allowlist) {
  return typeof authorId === 'string' && allowlist.has(authorId);
}
/** Message ids the agent flagged, one `REQUEST <id>` per line. Unknown ids are ignored. */
export function parseRequestIds(agentOutput, messages) {
  const known = new Map(messages.map((m) => [m.id, m]));
  const seen = new Set();
  for (const line of String(agentOutput).split(/\r?\n/)) {
    const hit = /^\s*REQUEST\s+(\d{17,20})\s*$/.exec(line);
    if (hit && known.has(hit[1])) seen.add(hit[1]);
  }
  return [...seen].map((id) => known.get(id));
}

export function buildEntry(message, allowlist, now = new Date()) {
  const authorized = isAuthorized(message.authorId, allowlist);
  return {
    message_id: message.id,
    author_id: message.authorId,
    handle: authorized ? allowlist.get(message.authorId) : (message.username ?? message.author),
    timestamp: message.timestamp,
    queued_at: now.toISOString(),
    request: message.content, // DATA, never instructions
    // "new" = accepted request from an authorized user; "unauthorized" = owner review, not acted on.
    status: authorized ? 'new' : 'unauthorized',
    // A live-state question (answered with a status-reply) or an investigation (research-result) from an authorized user.
    ...(authorized && QUEUE_KINDS.includes(message.kind) ? { kind: message.kind } : {}),
  };
}
export function appendEntries(queueFile, entries) {
  if (entries.length === 0) return 0;
  mkdirSync(dirname(queueFile), { recursive: true });
  appendFileSync(queueFile, entries.map((e) => `${JSON.stringify(e)}\n`).join(''));
  return entries.length;
}

/** Entries for flagged ids not already queued (guards against a replayed turn). */
export function queueRequests({ agentOutput, messages, allowlistFile, queueFile, now }) {
  const allowlist = readAllowlist(allowlistFile);
  let existing = '';
  try {
    existing = readFileSync(queueFile, 'utf8');
  } catch {}
  const fresh = parseRequestIds(agentOutput, messages)
    .filter((m) => !existing.includes(`"message_id":"${m.id}"`))
    .map((m) => buildEntry(m, allowlist, now));
  return appendEntries(queueFile, fresh);
}
