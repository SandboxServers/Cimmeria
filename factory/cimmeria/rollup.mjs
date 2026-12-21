// Factory parent rollup (campaign factory-issue-templates, IT-15): pure logic for wave and campaign parents (design § 4.2, § 4.3).
// Pure module: it does no I/O and imports only ./sections.mjs. It never throws on odd input, except assertBoxOnlyDiff, which throws by design.
import { normHeading } from './sections.mjs';

const MARKER = /<!-- cimmeria-factory:rollup v=1 parent=(\d+)( closed-by=factory)? -->/;
const HEADING = /^###[ \t]+(.+?)(?:[ \t]+#+)?[ \t]*$/;
const TASK = /^(\s*[-*] )\[( |x|X)\](.*)$/;
const REF = /#(\d+)(?!\d)|\/issues\/(\d+)(?!\d)/g;
const VERDICT = /^wave-review: (ship|fix|decision)\b(.*)$/;
const BOX = /\[[ xX]\]/g;

/** The progress-comment marker of a parent (design § 4.2 step 6). `closed-by=factory` is added once the factory closes the parent. */
export const ROLLUP_MARKER = ({ parent, closedBy }) => `<!-- cimmeria-factory:rollup v=1 parent=${parent}${closedBy ? ' closed-by=factory' : ''} -->`;

/** The marker found in a comment body as { parent, closedBy }, or null when there is none. */
export function parseRollupMarker(body) {
  const match = MARKER.exec(String(body ?? ''));
  if (!match) return null;
  const parent = Number(match[1]);
  if (!(parent > 0)) return null;
  return { parent, closedBy: match[2] !== undefined };
}

/** A child's state: 'open', 'done' (closed as completed) or 'blocking' (closed any other way, D-IT11). */
export function childState(issue) {
  if (issue?.state !== 'closed') return 'open';
  return issue.state_reason === 'completed' ? 'done' : 'blocking';
}

/**
 * Ticks the task-list lines of a parent body that reference a child. Only lines under the `### <section>` heading (up to the
 * next `### `) that reference a child in `states` (Map of number to state) change: `done` gets `[x]`, `open` and `blocking` get `[ ]`.
 * CRLF input gives CRLF output.
 */
export function tickBody(body, states, section) {
  const text = String(body ?? '');
  const crlf = text.includes('\r\n');
  const target = normHeading(section);
  let inSection = false;
  let fence = null;
  const out = text.replace(/\r\n/g, '\n').split('\n').map((line) => {
    if (fence !== null) {
      if (line.startsWith(fence)) fence = null;
      return line;
    }
    if (line.startsWith('```') || line.startsWith('~~~')) {
      fence = line.slice(0, 3);
      return line;
    }
    const heading = HEADING.exec(line);
    if (heading) {
      inSection = normHeading(heading[1]) === target;
      return line;
    }
    const task = inSection ? TASK.exec(line) : null;
    if (!task) return line;
    const child = childIn(task[3], states);
    if (child === undefined) return line;
    const checked = task[2] !== ' ';
    if (checked === (states.get(child) === 'done')) return line;
    return `${task[1]}[${checked ? ' ' : 'x'}]${task[3]}`;
  });
  const joined = out.join('\n');
  return crlf ? joined.replace(/\n/g, '\r\n') : joined;
}

/** The first `#N` or `/issues/N` in `text` whose number is a key of `states`, or undefined. */
function childIn(text, states) {
  for (const match of text.matchAll(REF)) {
    const number = Number(match[1] ?? match[2]);
    if (states.has(number)) return number;
  }
  return undefined;
}

/** Throws unless `after` differs from `before` only in task-box characters (`[ ]`, `[x]`, `[X]`), with the same lines. */
export function assertBoxOnlyDiff(before, after) {
  const a = String(before ?? '').split('\n');
  const b = String(after ?? '').split('\n');
  if (a.length !== b.length || a.some((line, index) => maskBoxes(line) !== maskBoxes(b[index]))) {
    throw new Error('rollup: the body changed outside its task-list boxes');
  }
}

function maskBoxes(line) {
  return line.replace(BOX, '[ ]');
}

/**
 * The wave-review verdict (design § 4.3): the latest `wave-review: ship|fix|decision` line of an approver comment wins.
 * A `ship` is voided when a child was reopened after that comment. `ref` is the report path after the verdict, or null.
 * @param {{ author?: string, approver: boolean, body: string, created_at: string }[]} comments
 * @param {{ number: number, reopened_at?: string | null }[]} children
 * @returns {{ verdict: 'ship' | 'fix' | 'decision', ref: string | null } | { verdict: 'pending' }}
 */
export function verdictOf(comments, children) {
  const approved = (Array.isArray(comments) ? comments : [])
    .filter((comment) => comment?.approver === true)
    .map((comment, index) => ({ comment, index, at: Date.parse(comment.created_at) }))
    .sort((x, y) => (x.at - y.at) || (x.index - y.index));
  let latest = null;
  for (const { comment, at } of approved) {
    for (const line of String(comment.body ?? '').split(/\r?\n/)) {
      const match = VERDICT.exec(line);
      if (match) latest = { verdict: match[1], ref: match[2].trim() || null, at };
    }
  }
  if (latest === null) return { verdict: 'pending' };
  if (latest.verdict === 'ship' && (Array.isArray(children) ? children : []).some((child) => reopenedAfter(child, latest.at))) {
    return { verdict: 'pending' };
  }
  return { verdict: latest.verdict, ref: latest.ref };
}

function reopenedAfter(child, at) {
  const reopened = Date.parse(child?.reopened_at);
  return Number.isFinite(reopened) && reopened > at;
}

/**
 * Where a parent stands (design § 4.2 step 4). `children` is [{ number, state }]. A wave is complete when it has children, all are
 * `done` and the verdict is `ship`; a campaign when it has children and all are `done`. Zero children is never complete.
 * @returns {{ complete: boolean, blocking: number[], done: number[], total: number }}
 */
export function parentState({ kind, children, verdict } = {}) {
  const list = Array.isArray(children) ? children : [];
  const done = list.filter((child) => child?.state === 'done').map((child) => child.number);
  const blocking = list.filter((child) => child?.state === 'blocking').map((child) => child.number);
  const total = list.length;
  const allDone = total > 0 && done.length === total;
  const shipped = kind === 'campaign' || verdict?.verdict === 'ship';
  return { complete: allDone && shipped, blocking, done, total };
}

/**
 * The progress comment text (design § 4.2 step 6): a summary line, then a `Blocked:` line per blocking child.
 * `state` is the parentState result. The verdict clause appears on waves only.
 */
export function progressText({ kind, state, verdict } = {}) {
  const campaign = kind === 'campaign';
  const noun = campaign ? 'waves' : 'packets';
  const names = state.done.length > 0 ? ` (${state.done.map((number) => `#${number}`).join(', ')})` : '';
  const summary = `${state.done.length} of ${state.total} ${noun} done${names}`;
  const lines = [campaign ? `${summary}.` : `${summary}; review verdict: ${verdictLabel(verdict)}.`];
  for (const number of state.blocking) {
    lines.push(`Blocked: #${number} was closed as not planned. A maintainer resolves it by removing it from the sub-issues, reopening it and closing it as completed, or closing this ${campaign ? 'campaign' : 'wave'} by hand.`);
  }
  return lines.join('\n');
}

function verdictLabel(verdict) {
  if (!verdict || verdict.verdict === 'pending') return 'pending';
  return verdict.ref ? `${verdict.verdict} (${verdict.ref})` : verdict.verdict;
}
