// The code lane's status comment: one comment per factory:build generation, edited in place.
// The first line is a marker that carries the run state; the rest is text for a person.
// Model and issue text goes through cleanText before it reaches a comment or a pull request body.

export const STATES = ['running', 'ready', 'stopped'];

const TEXT_LIMIT = 4000;
const MARKER_PATTERN = new RegExp(
  '^<!-- cimmeria-factory:code v1 ' +
    'issue=(0|[1-9][0-9]*) gen=(0|[1-9][0-9]*) run=(0|[1-9][0-9]*) ' +
    `state=(${STATES.join('|')}) ` +
    'round=(0|[1-9][0-9]*) pr=(0|[1-9][0-9]*) -->$',
);
const CLOSING = /\b(close|closes|closed|fix|fixes|fixed|resolve|resolves|resolved)(\s*(?::\s*)?)(?=#[0-9]|[\w.-]+\/[\w.-]+#[0-9]|https?:\/\/\S+\/issues\/[0-9])/gi;

function isCount(value) {
  return Number.isSafeInteger(value) && value >= 0;
}

/**
 * Makes model or issue text safe for a comment or a pull request body.
 * Cuts to `max` characters, breaks mentions and comment markers, and defuses closing keywords.
 * @param {unknown} text
 * @param {number} max
 * @returns {string}
 */
export function cleanText(text, max) {
  const cut = String(text ?? '').slice(0, max).replace(/[\uD800-\uDBFF]$/, '');
  return cut
    .replace(/@/g, '@\u200B')
    .replace(/<!--/g, '&lt;!--')
    .replace(CLOSING, '$1$2\u200B');
}

// cleanText matches only a bare keyword before a plain reference. These catch a keyword followed by markup, the GH-n form and entities.
const LOOSE_CLOSING = /((?:close[sd]?|fix(?:es|ed)?|resolve[sd]?)(?:[\s:*_~`[\]()<>\\]|<\/?[a-z][^<>]*>|&(?:nbsp|ensp|emsp|thinsp|Tab|NewLine);)*)(?=#[0-9]|GH-[0-9]|[\w.-]+\/[\w.-]+#[0-9]|https?:\/\/\S+\/issues\/[0-9])/gi;
const ENTITY = /&(?=#[0-9]|#x[0-9a-f]|commat;|num;)/gi;

/** cleanText, then the forms it lets through. */
export function safeText(text, max) {
  return cleanText(text, max).replace(ENTITY, '&amp;').replace(LOOSE_CLOSING, '$1\u200B');
}

/**
 * Builds the marker line. Throws when a field is not a non-negative integer or the state is unknown.
 * @param {{ issue: number, gen: number, run: number, state: string, round: number, pr: number }} fields
 * @returns {string}
 */
export function formatStatus({ issue, gen, run, state, round, pr } = {}) {
  const counts = { issue, gen, run, round, pr };
  for (const [name, value] of Object.entries(counts)) {
    if (!isCount(value)) throw new TypeError(`status ${name} must be a non-negative integer`);
  }
  if (!STATES.includes(state)) throw new TypeError(`status state must be one of ${STATES.join(', ')}`);
  return `<!-- cimmeria-factory:code v1 issue=${issue} gen=${gen} run=${run} state=${state} round=${round} pr=${pr} -->`;
}

/**
 * Reads the marker from the first line of a comment body.
 * @param {unknown} body
 * @returns {{ issue: number, gen: number, run: number, state: string, round: number, pr: number } | null}
 */
export function parseStatus(body) {
  if (typeof body !== 'string') return null;
  const first = body.split('\n', 1)[0].replace(/\r$/, '');
  const match = MARKER_PATTERN.exec(first);
  if (!match) return null;
  const [issue, gen, run, round, pr] = [match[1], match[2], match[3], match[5], match[6]].map(Number);
  if (![issue, gen, run, round, pr].every(Number.isSafeInteger)) return null;
  return { issue, gen, run, state: match[4], round, pr };
}

/**
 * Finds the newest status comment written by the bot. Comments by other logins are ignored.
 * @param {unknown} comments
 * @param {string} botLogin
 * @returns {{ id: number, issue: number, gen: number, run: number, state: string, round: number, pr: number } | null}
 */
export function latestStatus(comments, botLogin) {
  const bot = typeof botLogin === 'string' ? botLogin.trim().toLowerCase() : '';
  if (!bot || !Array.isArray(comments)) return null;
  let best = null;
  for (const comment of comments) {
    const login = comment?.user?.login;
    if (typeof login !== 'string' || login.trim().toLowerCase() !== bot) continue;
    if (!Number.isSafeInteger(comment.id)) continue;
    const fields = parseStatus(comment.body);
    if (!fields) continue;
    if (!best || comment.id > best.id) best = { id: comment.id, ...fields };
  }
  return best;
}

function heading(fields) {
  if (fields.state === 'running') {
    return `Factory build: writing the change (round ${fields.round + 1} of 3).`;
  }
  if (fields.state === 'ready') return 'Factory build: the pull request is ready for a person to review.';
  return 'Factory build: stopped.';
}

/**
 * Renders the whole comment body: the marker, a blank line, the heading, the text and the links.
 * @param {{ issue: number, gen: number, run: number, state: string, round: number, pr: number }} fields
 * @param {{ text?: unknown, runUrl?: string, prUrl?: string, limit?: number }} [view]
 * @returns {string}
 */
export function renderStatus(fields, { text, runUrl, prUrl, limit = TEXT_LIMIT } = {}) {
  const lines = [formatStatus(fields), '', heading(fields)];
  if (text !== undefined && text !== null && text !== '') {
    lines.push('', cleanText(text, limit));
  }
  const links = [];
  if (runUrl) links.push(`Run log: ${runUrl}`);
  if (prUrl) links.push(`Pull request: ${prUrl}`);
  if (links.length) lines.push('', ...links);
  return lines.join('\n');
}
