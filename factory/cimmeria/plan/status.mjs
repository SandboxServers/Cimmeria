// The planning status comment: one comment per factory:plan generation, edited in place.
// The first line is a marker that carries the run state; the rest is text for a person.
// Model and issue text goes through cleanText before it reaches a comment.
import { cleanText } from '../code/status.mjs';

export const PLAN_STATES = ['running', 'done', 'stopped'];
export const PLAN_STAGES = ['research', 'refine', 'plan'];

const TEXT_LIMIT = 4000;
const MARKER_PATTERN = new RegExp(
  '^<!-- cimmeria-factory:plan v1 ' +
    'issue=(0|[1-9][0-9]*) gen=(0|[1-9][0-9]*) run=(0|[1-9][0-9]*) ' +
    `state=(${PLAN_STATES.join('|')}) ` +
    `stage=(${PLAN_STAGES.join('|')}) -->$`,
);

const STAGE_HEADINGS = {
  research: 'working on the research (step 1 of 3)',
  refine: 'working on the acceptance criteria (step 2 of 3)',
  plan: 'working on the plan (step 3 of 3)',
};

function isCount(value) {
  return Number.isSafeInteger(value) && value >= 0;
}

/**
 * Builds the marker line. Throws when a count is not a non-negative integer, or the state or stage is unknown.
 * @param {{ issue: number, gen: number, run: number, state: string, stage: string }} fields
 * @returns {string}
 */
export function formatPlanStatus({ issue, gen, run, state, stage } = {}) {
  const counts = { issue, gen, run };
  for (const [name, value] of Object.entries(counts)) {
    if (!isCount(value)) throw new TypeError(`planning status ${name} must be a non-negative integer`);
  }
  if (!PLAN_STATES.includes(state)) throw new TypeError(`planning status state must be one of ${PLAN_STATES.join(', ')}`);
  if (!PLAN_STAGES.includes(stage)) throw new TypeError(`planning status stage must be one of ${PLAN_STAGES.join(', ')}`);
  return `<!-- cimmeria-factory:plan v1 issue=${issue} gen=${gen} run=${run} state=${state} stage=${stage} -->`;
}

/**
 * Reads the marker from the first line of a comment body.
 * @param {unknown} body
 * @returns {{ issue: number, gen: number, run: number, state: string, stage: string } | null}
 */
export function parsePlanStatus(body) {
  if (typeof body !== 'string') return null;
  const first = body.split('\n', 1)[0].replace(/\r$/, '');
  const match = MARKER_PATTERN.exec(first);
  if (!match) return null;
  const [issue, gen, run] = [match[1], match[2], match[3]].map(Number);
  if (![issue, gen, run].every(Number.isSafeInteger)) return null;
  return { issue, gen, run, state: match[4], stage: match[5] };
}

/**
 * Finds the newest planning status comment written by the bot. Comments by other logins are ignored.
 * @param {unknown} comments
 * @param {string} botLogin
 * @returns {{ id: number, issue: number, gen: number, run: number, state: string, stage: string } | null}
 */
export function latestPlanStatus(comments, botLogin) {
  const bot = typeof botLogin === 'string' ? botLogin.trim().toLowerCase() : '';
  if (!bot || !Array.isArray(comments)) return null;
  let best = null;
  for (const comment of comments) {
    const login = comment?.user?.login;
    if (typeof login !== 'string' || login.trim().toLowerCase() !== bot) continue;
    if (!Number.isSafeInteger(comment.id)) continue;
    const fields = parsePlanStatus(comment.body);
    if (!fields) continue;
    if (!best || comment.id > best.id) best = { id: comment.id, ...fields };
  }
  return best;
}

function heading(fields) {
  if (fields.state === 'running') return `Factory planning: ${STAGE_HEADINGS[fields.stage]}.`;
  if (fields.state === 'done') return 'Factory planning: done. Read the plan, then add factory:build to approve it.';
  return 'Factory planning: stopped.';
}

/**
 * Renders the whole comment body: the marker, a blank line, the heading, the text and the links.
 * @param {{ issue: number, gen: number, run: number, state: string, stage: string }} fields
 * @param {{ text?: unknown, runUrl?: string, planUrl?: string }} [view]
 * @returns {string}
 */
export function renderPlanStatus(fields, { text, runUrl, planUrl } = {}) {
  const lines = [formatPlanStatus(fields), '', heading(fields)];
  if (text !== undefined && text !== null && text !== '') {
    lines.push('', cleanText(text, TEXT_LIMIT));
  }
  const links = [];
  if (runUrl) links.push(`Run log: ${runUrl}`);
  if (planUrl) links.push(`Plan: ${planUrl}`);
  if (links.length) lines.push('', ...links);
  return lines.join('\n');
}
