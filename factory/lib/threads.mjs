// Review threads: the factory's findings as GitHub conversations.
//
// Pure. What a comment can anchor to, how a thread is read, whether a new finding is already open, who may
// close a thread, and what the scorecard counts. GitHub reads and writes live in github.mjs; the decisions
// live here so they can be tested without a network.
//
// Lifecycle: a reviewer opens a thread per finding (anchored to a diff line); the fixer answers in the
// thread with the fix commit; the reviewer that raised it resolves it once it sees the fix. Only bot-authored
// threads are ever resolved by the factory, and a thread is blocking when its first comment says so.

import { createHash } from 'node:crypto';
import { factoryBotLogin } from './config.mjs';

/** The reviewers that open threads and may resolve their own. */
export const REVIEW_AGENTS = ['code-reviewer', 'originality-reviewer'];

/** A new finding within this many lines of an open thread on the same path is a candidate duplicate. */
export const DUPLICATE_LINE_WINDOW = 3;

/** Marker text for a thread's owner and lenses, kept in the comment body where people do not see it. */
export const FINDING_MARKER_RE = /<!--\s*cimmeria-factory:finding\s+agent=([\w-]+)(?:\s+lenses=([\w,-]*))?\s*-->/;
export const REOPENED_MARKER = '<!-- cimmeria-factory:reopened -->';

const digest = (s) => createHash('sha256').update(s).digest('hex').slice(0, 16);

/** REST reports a bot as "name[bot]", GraphQL as "name": the same actor. */
export const loginKey = (login) => String(login ?? '').trim().toLowerCase().replace(/\[bot\]$/, '');
export const isFactoryLogin = (login, bot = factoryBotLogin()) => Boolean(login) && loginKey(login) === loginKey(bot);

// ---------- anchoring: which lines of the diff a comment can sit on ----------

/** The RIGHT-side (new file) line ranges of one file's patch, one per hunk. Added and context lines both count. */
export function hunksOf(patch) {
  const out = [];
  for (const m of String(patch ?? '').matchAll(/^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@/gm)) {
    const from = Number(m[1]);
    const count = m[2] === undefined ? 1 : Number(m[2]);
    if (count > 0) out.push({ from, to: from + count - 1 });
  }
  return out;
}

/** path -> hunks, from the PR's files (GET /pulls/N/files). A file with no patch (binary, too large) has none. */
export function diffIndex(files = []) {
  const index = new Map();
  for (const f of files) index.set(f.filename, hunksOf(f.patch));
  return index;
}

/**
 * Can this comment be posted inline? Its path must be in the diff, its line inside a hunk, and for a range
 * both ends must sit in the same hunk. A start_line after line is never anchorable.
 */
export function anchorable(index, c) {
  const hunks = index.get(c.path);
  if (!hunks?.length || !Number.isInteger(c.line)) return false;
  const start = c.start_line ?? c.line;
  if (!Number.isInteger(start) || start > c.line) return false;
  const hunkOf = (n) => hunks.findIndex((h) => n >= h.from && n <= h.to);
  const at = hunkOf(c.line);
  return at >= 0 && hunkOf(start) === at;
}

export function partitionComments(comments = [], index) {
  const inline = [];
  const folded = [];
  for (const c of comments) (anchorable(index, c) ? inline : folded).push(c);
  return { inline, folded };
}

/** A fenced block whose fence is longer than any backtick run inside, so the text cannot close it. */
export function fence(text, info = '') {
  const body = String(text ?? '').replace(/\n+$/, '');
  const longest = Math.max(0, ...(body.match(/`+/g) ?? []).map((r) => r.length));
  const ticks = '`'.repeat(Math.max(3, longest + 1));
  return `${ticks}${info}\n${body}\n${ticks}`;
}

/** The comment as GitHub takes it inline: a ```suggestion block last, when the comment carries one. */
export function inlineComment(c) {
  const body = c.suggestion ? `${c.body}\n\n${fence(c.suggestion, 'suggestion')}` : c.body;
  const o = { path: c.path, line: c.line, side: 'RIGHT', body };
  if (c.start_line != null && c.start_line < c.line) Object.assign(o, { start_line: c.start_line, start_side: 'RIGHT' });
  return o;
}

const rangeOf = (c) => (c.start_line != null && c.start_line < c.line ? `${c.start_line}-${c.line}` : `${c.line}`);
const indent = (text) => String(text).split('\n').join('\n  ');

/** One unanchorable comment, as a bullet. Its suggestion, if any, stays in the fold as plain code. */
export function foldedBullet(c) {
  const head = `- \`${c.path}:${rangeOf(c)}\` ${indent(c.body)}`;
  return c.suggestion ? `${head}\n\n  ${indent(fence(c.suggestion))}` : head;
}

/** The fold appended to a review body. Empty when every comment anchored. */
export function foldSection(folded = []) {
  if (!folded.length) return '';
  return `\n\n<details><summary>Could not anchor to the diff (${folded.length})</summary>\n\n${folded.map(foldedBullet).join('\n')}\n\n</details>`;
}

// ---------- findings: what a thread says, and who opened it ----------

/** Text compared for "the same finding": case, punctuation and spacing do not count. */
export const normalizeBody = (text) => String(text ?? '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

/** A comment's words without the factory's decoration: markers, blocking prefix, footers and suggestions. */
export function plainBody(text) {
  return String(text ?? '')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/<sub>[\s\S]*?<\/sub>/g, ' ')
    .replace(/\*\*Blocking:\*\*/g, ' ')
    .trim();
}

/** Same path and same words: the fingerprint a finding keeps across rounds. */
export const fingerprint = (path, body) => digest(`${path}\n${normalizeBody(plainBody(body))}`);

export const isBlockingBody = (body) => /^\s*(?:<!--[\s\S]*?-->\s*)*\*\*Blocking:\*\*/.test(body ?? '');
export const isReopenedBody = (body) => String(body ?? '').includes(REOPENED_MARKER);

/** The finding marker a reviewer wrote into its thread: which agent owns it and under which lenses. */
export function parseFinding(body) {
  const m = FINDING_MARKER_RE.exec(String(body ?? ''));
  return m ? { agent: m[1], lenses: m[2] ? m[2].split(',').filter(Boolean) : [] } : null;
}

export const findingMarker = (agent, lenses = []) => `<!-- cimmeria-factory:finding agent=${agent} lenses=${lenses.join(',')} -->`;

/**
 * The reviewer that opened a thread. Threads from before the marker existed are recognised by the text the
 * reviewer wrote: a "Found by" footer is code-reviewer, a "Too close to" line is originality-reviewer.
 */
export function ownerOf(t) {
  if (t.finding?.agent) return t.finding.agent;
  if (/\*\*Too close to:\*\*/.test(t.firstBody ?? '')) return 'originality-reviewer';
  if (/<sub>Found by: /.test(t.firstBody ?? '')) return 'code-reviewer';
  return null;
}

// ---------- reading threads ----------

/** A GraphQL reviewThreads node, as the factory uses it. */
export function normalizeThread(node, bot = factoryBotLogin()) {
  const comments = (node.comments?.nodes ?? []).map((c) => ({
    id: c.databaseId ?? null, author: c.author?.login ?? '', association: c.authorAssociation ?? '',
    body: c.body ?? '', at: c.createdAt ?? null, sha: c.commit?.oid ?? null,
  }));
  const first = comments[0] ?? { id: null, author: '', body: '' };
  const factory = isFactoryLogin(first.author, bot);
  const path = node.path ?? '';
  return {
    id: node.id,
    resolved: Boolean(node.isResolved),
    outdated: Boolean(node.isOutdated),
    path,
    // A thread that is outdated has no current line: its original is where the finding was made.
    line: node.line ?? node.originalLine ?? null,
    startLine: node.startLine ?? node.originalStartLine ?? null,
    factory,
    firstCommentId: first.id,
    firstBody: first.body,
    blocking: factory && isBlockingBody(first.body),
    reopened: factory && isReopenedBody(first.body),
    finding: factory ? parseFinding(first.body) : null,
    fingerprint: fingerprint(path, first.body),
    comments,
  };
}

/** Factory threads still open. Human threads are never in this list. */
export const openFactory = (threads) => threads.filter((t) => t.factory && !t.resolved);

/** Open factory threads that block the PR. Nits (non-blocking) never hold it. */
export const blockingOpen = (threads, resolvedNow = new Set()) => threads.filter((t) => t.factory && !t.resolved && t.blocking && !resolvedNow.has(t.id));

/** Only the reviewer that opened a thread may close it, and only a factory thread. */
export function resolvable(t, agent) {
  return REVIEW_AGENTS.includes(agent) && t.factory && !t.resolved && ownerOf(t) === agent;
}

// ---------- duplicates and regressions ----------

const near = (a, b) => Number.isInteger(a) && Number.isInteger(b) && Math.abs(a - b) <= DUPLICATE_LINE_WINDOW;
/** Lenses are compared when both sides know them; a thread from before lenses were recorded matches on text. */
const lensesOverlap = (a = [], b = []) => !a.length || !b.length || a.some((l) => b.includes(l));

/**
 * An open factory thread that already says this finding: same path, a line within the window (the thread's
 * current line, or the original when outdated), the same normalised words, and an overlapping lens.
 */
export function findDuplicate(threads, c) {
  const fp = fingerprint(c.path, c.body);
  return threads.find((t) => t.factory && !t.resolved && t.path === c.path && near(t.line, c.line) && t.fingerprint === fp && lensesOverlap(t.finding?.lenses, c.lenses));
}

/** A resolved thread this reviewer closed earlier with the same finding: a new thread for it is a regression. */
export function reopenedFrom(threads, agent, c) {
  const fp = fingerprint(c.path, c.body);
  return threads.find((t) => t.factory && t.resolved && ownerOf(t) === agent && t.path === c.path && t.fingerprint === fp);
}

// ---------- events for the scorecard ----------

/**
 * What one apply run did to the PR's threads, from the snapshot before and after: factory threads opened,
 * and factory threads resolved. Human threads are not the factory's to count.
 */
export function threadEvents(before, after, { round = 0, mode = null } = {}) {
  const was = new Map(before.map((t) => [t.id, t]));
  const events = [];
  for (const t of after) {
    if (!t.factory) continue;
    const prev = was.get(t.id);
    // The path and fingerprint say which finding this is across rounds; the mode says which kind of review opened it (#122).
    if (!prev) events.push({ type: 'opened', id: t.id, agent: ownerOf(t), round, reopened: t.reopened, blocking: t.blocking, path: t.path ?? null, fingerprint: t.fingerprint ?? null, mode });
    else if (!prev.resolved && t.resolved) events.push({ type: 'resolved', id: t.id, round, agent: ownerOf(t) });
  }
  return events;
}

/** The text of a comment without the factory's markers: what the fixer is shown and what a fold quotes. */
export const threadText = (t) => plainBody(t.firstBody).replace(/\n{3,}/g, '\n\n');
