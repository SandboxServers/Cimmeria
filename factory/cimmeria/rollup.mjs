// Factory parent rollup (campaign factory-issue-templates, IT-15): pure logic for wave and campaign parents (design § 4.2, § 4.3).
// Pure module: it does no I/O and imports only ./sections.mjs. It never throws on odd input, except assertBoxOnlyDiff, which throws by design.
import { headingText, normHeading } from './sections.mjs';

const MARKER = /<!-- cimmeria-factory:rollup v=1 parent=(\d+)( closed-by=factory)? -->/;
const TASK = /^(\s*[-*] )\[( |x|X)\](.*)$/;
const REF = /#(\d+)(?!\d)|\/issues\/(\d+)(?!\d)/g;
const VERDICT = /^wave-review: (ship|fix|decision)\b(.*)$/;
const REPORT_REF = /^[\w./:#-]{1,200}$/;
const BOX = /^(\s*[-*] )\[[ xX]\]/;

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
 * Ticks the task-list lines of a parent body whose first reference is a child. Only lines under the `### <section>` heading (up to
 * the next `### `) whose first reference is in `states` (Map of number to state) change: `done` gets `[x]`, every other
 * state gets `[ ]`. Every line keeps its own line ending, and a leading BOM is kept.
 */
export function tickBody(body, states, section) {
  const text = String(body ?? '');
  // A BOM would hide a heading on the first line (parseSections strips it too).
  const bom = text.startsWith('\uFEFF') ? '\uFEFF' : '';
  const target = normHeading(section);
  let inSection = false;
  let fence = null;
  const step = (line) => {
    if (fence !== null) {
      if (line.startsWith(fence)) fence = null;
      return line;
    }
    if (line.startsWith('```') || line.startsWith('~~~')) {
      fence = line.slice(0, 3);
      return line;
    }
    const heading = headingText(line);
    if (heading !== null) {
      inSection = normHeading(heading) === target;
      return line;
    }
    const task = inSection ? TASK.exec(line) : null;
    if (!task) return line;
    const child = childIn(task[3], states);
    if (child === undefined) return line;
    const checked = task[2] !== ' ';
    if (checked === (states.get(child) === 'done')) return line;
    return `${task[1]}[${checked ? ' ' : 'x'}]${task[3]}`;
  };
  // Endings are handled per line: a mixed body must not have any byte outside the boxes rewritten.
  return bom + text
    .slice(bom.length)
    .split('\n')
    .map((raw) => (raw.endsWith('\r') ? `${step(raw.slice(0, -1))}\r` : step(raw)))
    .join('\n');
}

/** The first `#N` or `/issues/N` in `text` when its number is a key of `states`, or undefined. */
function childIn(text, states) {
  // The form line is `- [ ] #N <title>`: only the first reference is the line's subject.
  const [match] = text.matchAll(REF);
  if (!match) return undefined;
  const number = Number(match[1] ?? match[2]);
  return states.has(number) ? number : undefined;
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
  return line.replace(BOX, '$1[ ]');
}

/**
 * The wave-review verdict (design § 4.3): the latest `wave-review: ship|fix|decision` line of an approver comment wins, outside
 * fenced code and HTML comments. A `ship` followed by anything but a report path does not count, and a `ship` is voided unless
 * every child is known not to have been reopened since. `ref` is the report path or null; `url` is the comment's `html_url` or null.
 * @param {{ author?: string, approver: boolean, body: string, created_at: string, html_url?: string }[]} comments
 * @param {{ number: number, reopened_at?: string | null }[]} children
 * @returns {{ verdict: 'ship' | 'fix' | 'decision', ref: string | null, url: string | null } | { verdict: 'pending' }}
 */
export function verdictOf(comments, children) {
  const approved = (Array.isArray(comments) ? comments : [])
    .filter((comment) => comment?.approver === true)
    .map((comment, index) => ({ comment, index, at: Date.parse(comment.created_at) }))
    .sort((x, y) => (x.at - y.at) || (x.index - y.index));
  let latest = null;
  for (const { comment, at } of approved) {
    for (const line of plainLines(comment.body)) {
      const match = VERDICT.exec(line);
      if (!match) continue;
      const rest = match[2].trim();
      // `ref` is copied into the bot's own comment, so it is limited to a path: free text could plant a rollup marker.
      const ref = REPORT_REF.test(rest) && /[./]/.test(rest) ? rest : null;
      const bad = rest !== '' && (ref === null || !/^[ \t]/.test(match[2]));
      latest = match[1] === 'ship' && bad ? null : { verdict: match[1], ref, url: comment.html_url ?? null, at };
    }
  }
  if (latest === null) return { verdict: 'pending' };
  if (latest.verdict === 'ship' && (Array.isArray(children) ? children : []).some((child) => reopenedAfter(child, latest.at))) {
    return { verdict: 'pending' };
  }
  const { verdict, ref, url } = latest;
  return { verdict, ref, url };
}

/** The lines of a comment outside fenced code and HTML comments. An unclosed one hides the rest. */
function plainLines(body) {
  let fence = null;
  let hidden = false;
  const lines = [];
  for (const line of String(body ?? '').split(/\r?\n/)) {
    if (fence !== null) {
      if (line.trimStart().startsWith(fence)) fence = null;
    } else if (hidden) {
      hidden = !line.includes('-->');
    } else if (/^[ \t]*(```|~~~)/.test(line)) {
      fence = line.trimStart().slice(0, 3);
    } else if (/^[ \t]*<!--/.test(line)) {
      hidden = !line.includes('-->');
    } else {
      lines.push(line);
    }
  }
  return lines;
}

// Fails closed: only an explicit null means "never reopened". An unreadable time or the same second counts as reopened.
function reopenedAfter(child, at) {
  if (child?.reopened_at === null) return false;
  return !(Date.parse(child?.reopened_at) < at);
}

/**
 * The time of the latest `reopened` event among GitHub issue events: null when there is none, undefined when that is unknown
 * (not an array, or a `reopened` event without a readable time).
 */
export function lastReopenedAt(events) {
  if (!Array.isArray(events)) return undefined;
  let latest = null;
  for (const event of events) {
    if (event?.event !== 'reopened') continue;
    const at = Date.parse(event.created_at);
    if (!Number.isFinite(at)) return undefined;
    if (latest === null || at > Date.parse(latest)) latest = event.created_at;
  }
  return latest;
}

/**
 * Where a parent stands (design § 4.2 step 4). `children` is [{ number, state }]. A wave is complete when it has children, all are
 * `done` and the verdict is `ship`; a campaign when it has children and all are `done`. Zero children is never complete.
 * An `unverified` child (D-IT21, set by the runner) is not `done`.
 * @returns {{ complete: boolean, blocking: number[], unverified: number[], done: number[], total: number }}
 */
export function parentState({ kind, children, verdict } = {}) {
  const list = Array.isArray(children) ? children : [];
  const done = list.filter((child) => child?.state === 'done').map((child) => child.number);
  const blocking = list.filter((child) => child?.state === 'blocking').map((child) => child.number);
  const unverified = list.filter((child) => child?.state === 'unverified').map((child) => child.number);
  const total = list.length;
  const allDone = total > 0 && done.length === total;
  const shipped = kind === 'campaign' || verdict?.verdict === 'ship';
  return { complete: allDone && shipped, blocking, unverified, done, total };
}

/**
 * The progress comment text (design § 4.2 step 6): a summary line, a `Blocked:` line per blocking child, then a `Not counted:`
 * line per unverified child (D-IT21).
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
  for (const number of state.unverified) {
    const again = campaign ? '' : ' Reopening it voids an earlier ship verdict, so the wave then needs a new one.';
    lines.push(`Not counted: #${number} was closed as completed, but its author is not known to have write access and no one else is known to have closed it. A maintainer resolves it by reopening it and closing it as completed (this does not help for an issue in another repo), removing it from the sub-issues, or closing this ${campaign ? 'campaign' : 'wave'} by hand.${again}`);
  }
  return lines.join('\n');
}

/** The closing comment line of a parent the factory closes (design § 4.2 step 7). */
export function closingText({ kind, state, verdict } = {}) {
  if (kind === 'campaign') return `Closed by the factory: all ${state.total} waves are done.`;
  const link = verdict?.url ? ` (${verdict.url})` : '';
  return `Closed by the factory: all ${state.total} packets are done and the wave review returned ship${link}.`;
}

function verdictLabel(verdict) {
  if (!verdict || verdict.verdict === 'pending') return 'pending';
  return verdict.ref ? `${verdict.verdict} (${verdict.ref})` : verdict.verdict;
}
