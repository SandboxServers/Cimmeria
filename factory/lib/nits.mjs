/**
 * The bulk-fix issue: every non-blocking finding from a review, as one checklist per repository.
 *
 * The issue body holds a human checklist (grouped by area) and a hidden JSON state
 * (`<!-- cimmeria-factory:nits {...} -->`). The JSON is authoritative; the checkboxes let a person mark an
 * item done by hand, and `readNits` honours them. Writes are read-modify-write: the body is re-read
 * before and verified after each write, and retried if another writer got in between.
 *
 * Residual race: two applies can still interleave between the re-read and the PATCH. The verify step
 * catches a lost write for the items this run recorded and retries it; a write that lands in the gap
 * after the verify is not caught. Keep the nits issue to one writer at a time where that matters.
 */

import { createHash } from 'node:crypto';
import { LABELS } from './config.mjs';

export const NITS_TITLE = 'Non-blocking nits (bulk fix)';
const BODY_CAP = 60000;   // GitHub allows 65536 characters in an issue body
const REFS_CAP = 5;       // pull requests listed per item; the rest are counted
const TEXT_CAP = 600;     // characters shown per checklist line
const JSON_TEXT_CAP = 1000;
const MARK = /<!-- cimmeria-factory:nits ([\s\S]*?) -->/;
const CHECKBOX = /^- \[( |x)\][^\n]*?<!-- ni:([0-9a-f]{12}) -->/gim;

export const normText = (t) => String(t ?? '').toLowerCase().replace(/\s+/g, ' ').trim();

/** Same path, rule and wording: one item. Rewording makes a new item, which is the safe direction. */
export function itemKey({ path = '', rule = 'nit', text = '' } = {}) {
  return createHash('sha1').update(`${path}\n${rule}\n${normText(text)}`).digest('hex').slice(0, 12);
}

/** The area an item is grouped under: Source/<Module>, else the first folder, else 'general' or 'root'. */
export function areaOf(path = '') {
  const p = String(path).replace(/\\/g, '/');
  if (p.startsWith('(')) return 'general';
  const m = /^(Source\/[^/]+)\//.exec(p);
  if (m) return m[1];
  const parts = p.split('/');
  return parts.length > 1 ? parts[0] : 'root';
}

const emptyState = () => ({ v: 1, dropped: 0, items: [] });
const escapeHtml = (s) => s.replace(/</g, '&lt;').replace(/>/g, '&gt;');
const oneLine = (t, n) => escapeHtml(String(t ?? '').replace(/\s+/g, ' ').trim()).slice(0, n);

/** The hidden state, with a checkbox read back from the body: a person's tick is honoured. */
export function readNits(body = '') {
  const text = String(body ?? '');
  const m = MARK.exec(text);
  let state = emptyState();
  if (m) {
    try { state = JSON.parse(m[1]); } catch { throw new Error('the nits issue state is not valid JSON; fix the hidden marker before the factory writes it'); }
    if (!Array.isArray(state.items)) throw new Error('the nits issue state has no items list; fix the hidden marker before the factory writes it');
  }
  const ticks = new Map();
  for (const [, mark, key] of text.matchAll(CHECKBOX)) ticks.set(key, mark === 'x');
  const items = (state.items ?? []).map((i) => (ticks.has(i.key) ? { ...i, checked: ticks.get(i.key) } : i));
  return { v: 1, dropped: Number(state.dropped) || 0, items };
}

const refsText = (i) => {
  const refs = i.refs ?? [];
  const shown = refs.slice(-REFS_CAP).map((r) => `#${r.pr}`);
  const more = (i.count ?? refs.length) - shown.length;
  return `${shown.join(', ')}${more > 0 ? `, +${more} more` : ''}`;
};

function checklist(items, dropped) {
  const sorted = [...items].sort((a, b) => a.area.localeCompare(b.area) || a.rule.localeCompare(b.rule) || a.path.localeCompare(b.path) || (a.line ?? 0) - (b.line ?? 0));
  const lines = [];
  let area = null;
  for (const i of sorted) {
    if (i.area !== area) { area = i.area; lines.push('', `### \`${oneLine(area, 120)}\``); }
    const where = `${oneLine(i.path, 200)}${i.line ? `:${i.line}` : ''}`;
    lines.push(`- [${i.checked ? 'x' : ' '}] **${oneLine(i.rule, 60)}** \`${where}\` ${oneLine(i.text, TEXT_CAP)} (${refsText(i)}) <!-- ni:${i.key} -->`);
  }
  const open = items.filter((i) => !i.checked).length;
  const head = [
    `Non-blocking nits from pull request reviews. Nothing here blocks a PR. The nit-sweeper works them in bulk, one pull request per area, and each item is ticked when its pull request merges. Tick a box yourself to mark one done.`,
    '',
    `${open} open, ${items.length - open} done.${dropped ? ` ${dropped} checked item${dropped === 1 ? '' : 's'} dropped to fit this issue; they are in the pull requests that fixed them.` : ''}`,
  ];
  return [...head, ...lines.length ? lines : ['', '_Nothing open._'], ''].join('\n');
}

/**
 * The issue body for a state. Over the size cap, the oldest checked items leave the state first (their
 * pull requests keep the history), and the count of dropped items is kept in the state.
 */
export function renderNits(state) {
  let items = [...state.items];
  let dropped = Number(state.dropped) || 0;
  for (;;) {
    const json = JSON.stringify({ v: 1, dropped, items: items.map((i) => ({ ...i, text: String(i.text ?? '').slice(0, JSON_TEXT_CAP) })) })
      .replace(/</g, '\\u003c').replace(/>/g, '\\u003e');
    const body = `${checklist(items, dropped)}\n<!-- cimmeria-factory:nits ${json} -->\n<sub>cimmeria-factory · nits</sub>\n`;
    if (body.length <= BODY_CAP || !items.length) return { body, items, dropped };
    const drop = [...items].filter((i) => i.checked).sort((a, b) => String(a.first).localeCompare(String(b.first)))[0]
      ?? [...items].sort((a, b) => String(a.first).localeCompare(String(b.first)))[0];
    items = items.filter((i) => i !== drop);
    dropped += 1;
  }
}

/**
 * Merge incoming nits into a state. Same key: one item, with the pull request added to its refs (up to
 * REFS_CAP kept, the count of all occurrences kept). An item seen again after it was ticked is unticked:
 * the earlier fix did not hold.
 */
export function mergeNits(state, incoming = [], now = new Date().toISOString()) {
  const items = (state.items ?? []).map((i) => ({ ...i, refs: [...(i.refs ?? [])] }));
  const byKey = new Map(items.map((i) => [i.key, i]));
  for (const nit of incoming) {
    const key = itemKey(nit);
    const ref = { pr: nit.pr, line: nit.line ?? null };
    const had = byKey.get(key);
    if (had) {
      had.count = (had.count ?? had.refs.length) + 1;
      if (!had.refs.some((r) => r.pr === ref.pr && r.line === ref.line)) had.refs = [...had.refs, ref].slice(-REFS_CAP);
      had.checked = false;
      continue;
    }
    const item = { key, area: areaOf(nit.path), rule: nit.rule || 'nit', path: nit.path || '(general)', line: nit.line ?? null, text: String(nit.text ?? '').slice(0, JSON_TEXT_CAP), refs: [ref], count: 1, checked: false, first: now };
    items.push(item);
    byKey.set(key, item);
  }
  return { v: 1, dropped: state.dropped ?? 0, items };
}

/** Tick items that a merged nit-sweeper pull request fixed. Other items are untouched. */
export function settleItems(state, keys = [], pr) {
  const done = new Set(keys);
  return { ...state, items: state.items.map((i) => (done.has(i.key) ? { ...i, checked: true, fixed_by: pr } : i)) };
}

/** Open items grouped by area, for the nit-sweeper's wake. */
export function openByArea(state) {
  const groups = new Map();
  for (const i of state.items) {
    if (i.checked) continue;
    if (!groups.has(i.area)) groups.set(i.area, []);
    groups.get(i.area).push(i);
  }
  return groups;
}

/** The hidden line a nit-sweeper pull request carries: the item keys it fixes. Settled when it merges. */
export const fixedMarker = (keys) => `<!-- cimmeria-factory:nits-fixed ${JSON.stringify(keys)} -->`;
const FIXED = /<!-- cimmeria-factory:nits-fixed (\[[^\]]*\]) -->/;

/** The item keys a sweeper pull request body fixes (only well-formed keys; anything else is ignored). */
export function fixedIds(prBody = '') {
  const m = FIXED.exec(String(prBody ?? ''));
  if (!m) return [];
  try {
    const ids = JSON.parse(m[1]);
    return Array.isArray(ids) ? ids.filter((k) => /^[0-9a-f]{12}$/.test(k)) : [];
  } catch {
    return [];
  }
}

/** The nits issue: the oldest open issue with the label, or null. */
export async function findNitsIssue(gh) {
  const open = await gh.paged(`/repos/{repo}/issues?state=open&labels=${encodeURIComponent(LABELS.nits)}&sort=created&direction=asc`);
  return open.find((i) => !i.pull_request && (i.labels ?? []).some((l) => (typeof l === 'string' ? l : l.name) === LABELS.nits)) ?? null;
}

/**
 * Read-modify-write with a re-read before the write and a verify after it. `check` lists the keys that
 * must be present after the write; if one is missing, another writer overwrote us, so the write is
 * repeated from a fresh read (three attempts).
 */
async function writeNits(gh, mutate, { create, check = [] }) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    const issue = await findNitsIssue(gh);
    if (!issue) {
      if (!create) return null;
      const made = await gh.req('POST', '/repos/{repo}/issues', { title: NITS_TITLE, body: renderNits(mutate(emptyState())).body, labels: [LABELS.nits] });
      // Two writers can both find no issue and both POST. Re-list: if an older one exists, close ours (best effort)
      // and merge into the oldest through the normal read-modify-write path on the next attempt.
      const oldest = await findNitsIssue(gh);
      if (oldest && oldest.number !== made.number && oldest.number < made.number) {
        await gh.req('PATCH', `/repos/{repo}/issues/${made.number}`, { state: 'closed' }).catch(() => {});
        continue;
      }
      return { number: made.number, created: true };
    }
    // Compare the body, not updated_at: GitHub stamps updated_at to the second, so a same-second write is invisible to it.
    const read = issue.body;
    const { body } = renderNits(mutate(readNits(issue.body)));
    const fresh = await gh.req('GET', `/repos/{repo}/issues/${issue.number}`);
    if (fresh.body !== read) continue;
    await gh.req('PATCH', `/repos/{repo}/issues/${issue.number}`, { body });
    const after = await gh.req('GET', `/repos/{repo}/issues/${issue.number}`);
    const have = new Set(readNits(after.body).items.map((i) => i.key));
    if (check.every((k) => have.has(k))) return { number: issue.number, created: false };
  }
  throw new Error('the nits issue kept changing under this write; the nits were not recorded this time');
}

/** File non-blocking findings from a review. Creates the issue on first use. */
export function recordNits(gh, incoming, { now } = {}) {
  return writeNits(gh, (s) => mergeNits(s, incoming, now), { create: true, check: incoming.map((n) => itemKey(n)) });
}

/** Tick the items a merged nit-sweeper pull request fixed. */
export function settleNits(gh, keys, pr) {
  return writeNits(gh, (s) => settleItems(s, keys, pr), { create: false });
}
