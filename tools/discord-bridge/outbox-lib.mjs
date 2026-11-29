// Outbox: orchestrator sessions append events (notify.mjs); the watcher drains them into one
// in-character Discord post. Only notify.mjs and the watcher touch the file. Events are DATA.
import { appendFileSync, closeSync, fstatSync, mkdirSync, openSync, readFileSync, readSync, renameSync, writeFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { dirname } from 'node:path';
import { snowflake } from './discord.mjs';
import { checkAttachments, MAX_TOTAL_ATTACHMENT_BYTES } from './attach-lib.mjs';
import { repoRoot } from './root-lib.mjs';

export const KINDS = [
  'merged', 'pr-opened', 'ci-red', 'ci-green', 'release', 'blocked',
  'decision-needed', 'campaign-milestone', 'uat-result', 'status-reply', 'research-result',
];
export const CAPS = { source: 80, title: 100, detail: 400, refs: 200 };
// A research-result carries the findings themselves, so its detail may be longer; Discord posts stop at 2000.
export const RESEARCH_DETAIL_CAP = 1900;
// A repo path (no URL, no spaces): where the full report lives.
const REPO_PATH = /^(?:docs|\.claude)[\\/][\w.\\/-]+$/;

// Anything that looks like a credential, an address or an internal host is refused outright.
export const SECRET_PATTERNS = [
  [/\b\d{1,3}(?:\.\d{1,3}){3}\b/, 'an IPv4 address'],
  [/\b[A-Za-z0-9_-]{23,28}\.[A-Za-z0-9_-]{6,7}\.[A-Za-z0-9_-]{27,}\b/, 'a token-shaped string'],
  [/\b(?:sk|pk|ghp|gho|ghs|xox[bap])[-_][A-Za-z0-9_-]{16,}/, 'an API key'],
  [/\b(?:bearer|basic)\s+[A-Za-z0-9._~+/-]{12,}/i, 'an auth header value'],
  [/\b(?:password|passwd|secret|token|api[_-]?key|credential)s?\s*[:=]/i, 'a credential assignment'],
  [/\b[A-Fa-f0-9]{40,}\b/, 'a long hex string'],
  [/\b[A-Za-z0-9+/]{40,}={0,2}(?![A-Za-z0-9+/])/, 'a long encoded string'],
  [/\.(?:local|internal|lan|corp)\b|\blocalhost\b|\bcimmeria-(?:colo|gw)\b/i, 'an internal host'],
];
const URL_RE = /\b[a-z][a-z0-9+.-]*:\/\/([^\s/]+)/gi;

export function validateEvent(input, { root } = {}) {
  const errors = [];
  const attach = Array.isArray(input.attach) ? input.attach : [];
  const ev = {
    ts: new Date().toISOString(),
    source: String(input.source ?? 'orchestrator'),
    kind: String(input.kind ?? ''),
    title: String(input.title ?? '').trim(),
    detail: String(input.detail ?? '').trim(),
    refs: String(input.refs ?? '').trim(),
    // The Discord message id of the request this event reports on; the follow-up replies to it.
    request: String(input.request ?? '').trim(),
  };
  if (ev.request && !snowflake.test(ev.request)) errors.push('request must be a Discord message id (17 to 20 digits)');
  if (!KINDS.includes(ev.kind)) errors.push(`kind must be one of ${KINDS.join('|')}`);
  // The orchestrator's answer to a queued status question; it must thread under that question.
  if (ev.kind === 'status-reply' && !ev.request) errors.push('status-reply needs --request <Discord message id of the status question>');
  // The orchestrator's full result of an investigation; it threads under the request and points at the report.
  if (ev.kind === 'research-result') {
    if (!ev.request) errors.push('research-result needs --request <Discord message id of the research request>');
    if (!REPO_PATH.test(ev.refs)) errors.push('research-result needs --refs <repo path of the full report, e.g. docs/analysis/<campaign>/...>');
  }
  if (!ev.title) errors.push('title is required');
  const caps = ev.kind === 'research-result' ? { ...CAPS, detail: RESEARCH_DETAIL_CAP } : CAPS;
  for (const [field, cap] of Object.entries(caps)) {
    if (ev[field].length > cap) errors.push(`${field} is over ${cap} characters`);
  }
  for (const field of ['source', 'title', 'detail', 'refs']) {
    for (const [re, what] of SECRET_PATTERNS) {
      if (re.test(ev[field])) errors.push(`${field} looks like ${what}`);
    }
    for (const m of ev[field].matchAll(URL_RE)) {
      if (!/^(?:www\.)?github\.com$/i.test(m[1])) errors.push(`${field} has a non-GitHub URL`);
    }
  }
  // Repo files to attach to the post (notify --attach): checked now and again when the poster sends them.
  if (attach.length) {
    const checked = checkAttachments(attach, root ?? repoRoot());
    errors.push(...checked.errors);
    if (checked.ok) {
      ev.attachments = checked.paths;
      ev.attachmentBytes = checked.bytes;
    }
  }
  return errors.length ? { ok: false, errors } : { ok: true, event: ev };
}

/** Most attachments one Discord post carries (the send_message limit). */
export const POST_ATTACHMENTS = 3;

/**
 * Splits one post's events into posts of at most POST_ATTACHMENTS attachments and MAX_TOTAL_ATTACHMENT_BYTES bytes;
 * an event's files stay together.
 */
function splitByAttachments(replyTo, events) {
  const posts = [];
  let current = [];
  let count = 0;
  let bytes = 0;
  for (const e of events) {
    const n = Array.isArray(e.attachments) ? e.attachments.length : 0;
    const b = e.attachmentBytes ?? 0;
    if (current.length && (count + n > POST_ATTACHMENTS || bytes + b > MAX_TOTAL_ATTACHMENT_BYTES)) {
      posts.push({ replyTo, events: current });
      current = [];
      count = 0;
      bytes = 0;
    }
    current.push(e);
    count += n;
    bytes += b;
  }
  posts.push({ replyTo, events: current });
  return posts;
}

/**
 * Groups a drained batch into posts. Events that name a request become one follow-up each, sent
 * as a reply to that message; everything else is one general post. More than `maxReplies`
 * distinct requests fold the extras into the general post so one drain never fans out unbounded.
 * A post never carries more than POST_ATTACHMENTS attachments: a longer group is split into
 * several posts with the same replyTo.
 */
export function planPosts(events, { maxReplies = 4 } = {}) {
  const byRequest = new Map();
  const general = [];
  for (const e of events) {
    const id = typeof e.request === 'string' && snowflake.test(e.request) ? e.request : null;
    if (!id) general.push(e);
    else if (byRequest.has(id) || byRequest.size < maxReplies) byRequest.set(id, [...(byRequest.get(id) ?? []), e]);
    else general.push(e);
  }
  const posts = [...byRequest].flatMap(([replyTo, evs]) => splitByAttachments(replyTo, evs));
  if (general.length) posts.push(...splitByAttachments(null, general));
  return posts;
}

/** One O_APPEND write of a single short line, so concurrent sessions do not interleave. */
export function appendEvent(file, event) {
  mkdirSync(dirname(file), { recursive: true });
  appendFileSync(file, `${JSON.stringify(event)}\n`);
}

/** A drained post waiting for delivery: { id, replyTo, events }. */
const isPendingPost = (p) => Boolean(p) && typeof p.id === 'string' && Array.isArray(p.events);

export function readState(file) {
  try {
    const s = JSON.parse(readFileSync(file, 'utf8'));
    return {
      offset: Number.isInteger(s.offset) && s.offset >= 0 ? s.offset : 0,
      posts: Array.isArray(s.posts) ? s.posts.filter((t) => Number.isFinite(Date.parse(t))) : [],
      pending: Array.isArray(s.pending) ? s.pending.filter(isPendingPost) : [],
    };
  } catch {
    return { offset: 0, posts: [], pending: [] };
  }
}

function writeState(file, state) {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(`${file}.tmp`, JSON.stringify(state));
  renameSync(`${file}.tmp`, file);
}

/**
 * Drain pending events into posts. The byte offset only moves past complete lines. The planned
 * posts are written to the state as `pending` in the same atomic write that moves the offset, so
 * a restart resumes them instead of losing them. A post leaves `pending` only through ackPost
 * (delivered). When the hourly post budget is spent no new batch is drained (the events fold into
 * the next one). Pending posts are returned either way. Each planned post counts against the
 * budget; the check runs before the batch, so one batch can overshoot by up to 4 posts, and by up to maxBatch - 1 when attachments split its groups.
 */
export function drain({ outboxFile, stateFile, maxPostsPerHour = 6, maxBatch = 20, now = new Date() }) {
  const state = readState(stateFile);
  const recent = state.posts.filter((t) => now - Date.parse(t) < 3_600_000);
  let buf = Buffer.alloc(0);
  try {
    const fd = openSync(outboxFile, 'r');
    try {
      const size = fstatSync(fd).size;
      if (state.offset > size) state.offset = 0; // file was truncated or replaced
      buf = Buffer.alloc(size - state.offset);
      readSync(fd, buf, 0, buf.length, state.offset);
    } finally {
      closeSync(fd);
    }
  } catch {
    return { events: [], deferred: false, posts: state.pending };
  }
  const text = buf.toString('utf8');
  const complete = text.slice(0, text.lastIndexOf('\n') + 1);
  if (!complete) return { events: [], deferred: false, posts: state.pending };
  if (recent.length >= maxPostsPerHour) {
    writeState(stateFile, { ...state, posts: recent });
    return { events: [], deferred: true, posts: state.pending };
  }
  const events = [];
  let consumed = 0;
  for (const line of complete.split('\n').slice(0, -1)) {
    if (events.length >= maxBatch) break;
    consumed += Buffer.byteLength(line) + 1;
    try {
      const e = JSON.parse(line);
      if (e && typeof e.title === 'string') events.push(e);
    } catch {} // a malformed line is skipped, never retried forever
  }
  const planned = planPosts(events).map((p) => ({ id: randomUUID(), ...p }));
  const pending = [...state.pending, ...planned];
  writeState(stateFile, { offset: state.offset + consumed, posts: [...recent, ...planned.map(() => now.toISOString())], pending });
  return { events, deferred: false, posts: pending };
}

/** Removes a delivered post from the pending list. An unknown id changes nothing. */
export function ackPost(file, id) {
  const state = readState(file);
  writeState(file, { ...state, pending: state.pending.filter((p) => p.id !== id) });
}

/**
 * True when a claude stream-json turn holds a send_message tool_use whose tool_result is not an
 * error. Only that counts as a delivered post; the agent's exit code alone does not.
 */
export function sendMessageDelivered(streamText) {
  const sent = new Set();
  const ok = new Set();
  for (const line of String(streamText).split(/\r?\n/)) {
    let msg;
    try {
      msg = JSON.parse(line);
    } catch {
      continue;
    }
    for (const b of msg?.message?.content ?? []) {
      if (!b || typeof b !== 'object') continue;
      if (msg.type === 'assistant' && b.type === 'tool_use' && /(?:^|__)send_message$/.test(String(b.name))) sent.add(String(b.id));
      if (msg.type === 'user' && b.type === 'tool_result' && b.is_error !== true) ok.add(String(b.tool_use_id));
    }
  }
  return [...sent].some((id) => ok.has(id));
}
