// The stage record: what one planning stage read and wrote, its hash, and the comment a person reads.
// The comment holds a readable part and the whole record as JSON. A comment is accepted only when it
// renders again to exactly the same text, so one changed character stops the build.
// Text from the issue (intake) stays exact. Posted stages lose only invisible characters; safeText runs when the readable part is rendered.
import { createHash } from 'node:crypto';
import { safeText } from '../code/status.mjs';

/** The four stages, in the order they run. */
export const STAGES = ['intake', 'research', 'refine', 'plan'];
const POSTED = ['research', 'refine', 'plan'];
const KEYS = ['version', 'stage', 'issue', 'gen', 'run', 'base_sha', 'issue_hash', 'from', 'verdict', 'data'];
const VERDICTS = ['go', 'stop'];
const FROM_STAGES = {
  intake: [],
  research: ['intake'],
  refine: ['intake', 'research'],
  plan: ['intake', 'research', 'refine'],
};
const TEXT_LIMIT = 4000;
const BODY_LIMIT = 60000;
const MARKER_PATTERN = new RegExp(
  `^<!-- cimmeria-factory:stage v1 stage=(${STAGES.join('|')}) issue=[0-9]+ gen=[0-9]+ run=[0-9]+ sha=([0-9a-f]{64}) -->$`,
);
const FENCE_OPEN = '\n```json\n';
const FENCE_CLOSE = '\n```\n\n</details>';

function isPlainObject(value) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function isHex(value, length) {
  return typeof value === 'string' && value.length === length && /^[0-9a-f]+$/.test(value);
}

/** Copies a value with every object's keys sorted. Throws on undefined, a function, or a number that is not finite. */
function sortKeys(value) {
  if (value === undefined || typeof value === 'function' || typeof value === 'symbol' || typeof value === 'bigint') {
    throw new TypeError(`canonical cannot encode a ${typeof value}`);
  }
  if (typeof value === 'number' && !Number.isFinite(value)) {
    throw new TypeError('canonical cannot encode a number that is not finite');
  }
  if (value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map((item) => sortKeys(item));
  return Object.fromEntries(Object.keys(value).sort().map((key) => [key, sortKeys(value[key])]));
}

/**
 * JSON with sorted object keys and no spaces. The same value always gives the same text.
 * @param {unknown} value
 * @returns {string}
 */
export function canonical(value) {
  return JSON.stringify(sortKeys(value));
}

/**
 * The hash of a record: SHA-256 of its canonical JSON, as 64 lower-case hex characters.
 * @param {unknown} record
 * @returns {string}
 */
export function recordSha(record) {
  return createHash('sha256').update(canonical(record), 'utf8').digest('hex');
}

/**
 * Removes invisible format characters (tag characters, bidirectional controls, zero-width marks, variation
 * selectors), so a hidden instruction cannot reach the coder unseen.
 */
const INVISIBLE = /[\p{Cf}\p{Default_Ignorable_Code_Point}]/gu;

/** Removes invisible characters from every string in a value, nested values included. Throws a RangeError for a text over the limit. */
function cleanData(value) {
  if (typeof value === 'string') {
    const text = value.replace(INVISIBLE, '');
    if (text.length > TEXT_LIMIT) throw new RangeError(`a text in record.data is over ${TEXT_LIMIT} characters`);
    return text;
  }
  if (Array.isArray(value)) return value.map((item) => cleanData(item));
  if (isPlainObject(value)) {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, cleanData(item)]));
  }
  return value;
}

function deepFreeze(value) {
  if (value !== null && typeof value === 'object') {
    for (const item of Object.values(value)) deepFreeze(item);
    Object.freeze(value);
  }
  return value;
}

/**
 * Checks the shape of a record. Throws a TypeError that names the field that is wrong.
 * @param {unknown} record
 * @returns {object} the same record
 */
export function checkRecord(record) {
  if (!isPlainObject(record)) throw new TypeError('record must be a plain object');
  const extra = Object.keys(record).find((key) => !KEYS.includes(key));
  if (extra !== undefined) throw new TypeError(`record.${extra} is not a known field`);
  const missing = KEYS.find((key) => !Object.hasOwn(record, key));
  if (missing !== undefined) throw new TypeError(`record.${missing} is missing`);
  if (record.version !== 1) throw new TypeError('record.version must be 1');
  if (!STAGES.includes(record.stage)) throw new TypeError('record.stage is not a known stage');
  for (const field of ['issue', 'gen', 'run']) {
    if (!Number.isSafeInteger(record[field]) || record[field] <= 0) {
      throw new TypeError(`record.${field} must be a positive whole number`);
    }
  }
  if (!isHex(record.base_sha, 40)) throw new TypeError('record.base_sha must be 40 hex characters');
  if (!isHex(record.issue_hash, 16)) throw new TypeError('record.issue_hash must be 16 hex characters');
  const expected = FROM_STAGES[record.stage];
  if (!Array.isArray(record.from) || record.from.length !== expected.length) {
    throw new TypeError('record.from must name exactly the earlier stages');
  }
  record.from.forEach((entry, index) => {
    if (!isPlainObject(entry) || Object.keys(entry).sort().join() !== 'sha,stage') {
      throw new TypeError(`record.from[${index}] must have stage and sha`);
    }
    if (entry.stage !== expected[index]) throw new TypeError(`record.from[${index}].stage must be ${expected[index]}`);
    if (!isHex(entry.sha, 64)) throw new TypeError(`record.from[${index}].sha must be 64 hex characters`);
  });
  if (!VERDICTS.includes(record.verdict)) throw new TypeError('record.verdict must be go or stop');
  if (!isPlainObject(record.data)) throw new TypeError('record.data must be a plain object');
  return record;
}

/**
 * Builds a checked, frozen record. Every string in `data` loses its invisible characters, except for intake,
 * whose text stays exact. Throws a RangeError for a text over 4,000 characters.
 * @param {object} fields the envelope fields and `data`
 * @returns {Readonly<object>}
 */
export function makeRecord({ stage, issue, gen, run, base_sha, issue_hash, from, verdict, data } = {}) {
  const record = {
    version: 1,
    stage,
    issue,
    gen,
    run,
    base_sha,
    issue_hash,
    from,
    verdict,
    data: stage === 'intake' ? data : cleanData(data),
  };
  checkRecord(record);
  canonical(record);
  return deepFreeze(record);
}

/** Text as it may appear in the readable part: one line, no tag, link or code fence that could hide or fake text. */
const inert = (text) =>
  text
    .replace(/\s*[\r\n\u2028\u2029]+\s*/g, ' ')
    .replace(/</g, '&lt;')
    .replace(/(\\*)\[/g, (_, slashes) => `${slashes}${slashes.length % 2 ? '' : '\\'}[`)
    .replace(/```+|~~~+/g, '\\$&')
    .replace(/\$/g, '\uFF04');
// safeText runs here, uncut: the record keeps the text and only the readable part is made safe.
const str = (value) => {
  if (value === undefined || value === null) return '';
  return inert(safeText(typeof value === 'object' ? JSON.stringify(value) : String(value), Infinity));
};
const items = (value) => {
  if (Array.isArray(value)) return value;
  return value === undefined || value === null || value === '' ? [] : [value];
};
const cite = (source) => (str(source) ? ` (source: ${str(source)})` : '');
const section = (heading, values) => (values.length ? [`### ${heading}`, ...values.map((v) => `- ${v}`)] : []);
const summary = (value) => (str(value) ? [str(value)] : []);

function researchBlocks(d) {
  return [
    ['## Research'],
    summary(d.summary),
    section(
      'What was found',
      items(d.findings).map((f) => `${str(f.text)}${cite(f.source)}`),
    ),
    section(
      'Not backed by a file',
      items(d.unsupported).map((f) => `${str(f.text)}${cite(f.source)}`),
    ),
    section(
      'Files',
      items(d.files).map((f) => `${str(f.path)}: ${str(f.why)}`),
    ),
    section(
      'Docs',
      items(d.docs).map((v) => str(v)),
    ),
    section(
      'Risks',
      items(d.risks).map((v) => str(v)),
    ),
    section(
      'Questions for a person',
      items(d.questions).map((v) => str(v)),
    ),
  ];
}

function refineBlocks(d) {
  const criteria = items(d.criteria).map(
    (c) =>
      `- ${str(c.id)} (${c.origin === 'author' ? 'from the issue' : 'added'}): ${str(c.text)}. How to check it: ${str(c.check)}`,
  );
  return [
    ['## Acceptance criteria'],
    summary(d.summary),
    criteria,
    section(
      'Out of scope',
      items(d.out_of_scope).map((v) => str(v)),
    ),
    [`Risk: ${str(d.risk)}`],
    section(
      'Questions for a person',
      items(d.questions).map((v) => str(v)),
    ),
  ];
}

function partLines(part) {
  const p = part ?? {};
  const out = [`- ${str(p.id)}: ${str(p.title)}`];
  const fields = [
    ['Needs', p.depends_on],
    ['Criteria', p.criteria],
    ['Files', p.files],
    ['Steps', p.steps],
    ['Tests', p.tests],
  ];
  for (const [label, values] of fields) {
    const names = items(values).map((v) => str(v));
    if (names.length) out.push(`  - ${label}: ${names.join('; ')}`);
  }
  return out;
}

function planBlocks(d) {
  const estimate = d.estimate ?? {};
  const parts = items(d.parts).flatMap((part) => partLines(part));
  return [
    ['## Plan'],
    summary(d.approach),
    parts.length ? ['### Parts', ...parts] : [],
    section(
      'How to check it',
      items(d.verify).map((v) => str(v)),
    ),
    section(
      'Docs',
      items(d.docs).map((v) => str(v)),
    ),
    [`Estimate: ${str(estimate.files ?? 0)} files, ${str(estimate.lines ?? 0)} lines`],
    d.too_big === true ? ['Too big: this plan is too large for one run.'] : [],
    section(
      'Questions for a person',
      items(d.questions).map((v) => str(v)),
    ),
  ];
}

/**
 * The readable part of a posted stage: what a person reads before approving. A pure function of the record.
 * Intake is not posted, so it has no readable part and throws.
 * @param {object} record a checked record
 * @returns {string} markdown with LF line ends
 */
export function readable(record) {
  const d = record.data;
  let blocks;
  if (record.stage === 'research') blocks = researchBlocks(d);
  else if (record.stage === 'refine') blocks = refineBlocks(d);
  else if (record.stage === 'plan') blocks = planBlocks(d);
  else throw new TypeError(`${record.stage} is not posted, so it has no readable part`);
  return blocks
    .filter((block) => block.length > 0)
    .map((block) => block.join('\n'))
    .join('\n\n')
    .replace(/\r\n?/g, '\n');
}

/**
 * The whole comment body for a record. Throws a RangeError when it is over 60,000 characters.
 * @param {object} record
 * @returns {string} the body with LF line ends
 */
export function renderRecord(record) {
  checkRecord(record);
  const sha = recordSha(record);
  const json = JSON.stringify(sortKeys(record), null, 2)
    .split('\n')
    .map((line) => `  ${line}`)
    .join('\n')
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/@/g, '\\u0040')
    .replace(/#/g, '\\u0023')
    .replace(/`/g, '\\u0060');
  const text = [
    `<!-- cimmeria-factory:stage v1 stage=${record.stage} issue=${record.issue} gen=${record.gen} run=${record.run} sha=${sha} -->`,
    '',
    readable(record),
    '',
    `<details><summary>The full record (${sha.slice(0, 12)})</summary>`,
    '',
    '```json',
    json,
    '```',
    '',
    '</details>',
  ].join('\n');
  if (text.length > BODY_LIMIT) throw new RangeError(`stage comment is over ${BODY_LIMIT} characters`);
  return text;
}

/**
 * Reads a stage comment body. Returns the record only when rendering it again gives the same text.
 * @param {unknown} body
 * @returns {object | null}
 */
export function readRecord(body) {
  if (typeof body !== 'string') return null;
  const text = body.replace(/\r/g, '').replace(/\s+$/, '');
  const start = text.lastIndexOf(FENCE_OPEN);
  const end = text.lastIndexOf(FENCE_CLOSE);
  if (start < 0 || end < start) return null;
  try {
    const record = JSON.parse(text.slice(start + FENCE_OPEN.length, end));
    return renderRecord(record) === text ? record : null;
  } catch {
    return null;
  }
}

function parseMarker(body) {
  const first = body.split('\n', 1)[0].replace(/\r$/, '');
  const match = MARKER_PATTERN.exec(first);
  return match ? { stage: match[1], sha: match[2] } : null;
}

/**
 * The newest stage comment for each posted stage, by the bot only. A newer comment that does not read
 * gives `record: null`; an older good one is never used instead.
 * @param {unknown} comments
 * @param {string} botLogin
 * @returns {Record<'research' | 'refine' | 'plan', { id: number, created_at: string, edited: boolean, sha: string, record: object | null } | null>}
 */
export function stageComments(comments, botLogin) {
  const found = Object.fromEntries(POSTED.map((stage) => [stage, null]));
  const bot = typeof botLogin === 'string' ? botLogin.trim().toLowerCase() : '';
  if (!bot || !Array.isArray(comments)) return found;
  const newest = {};
  for (const comment of comments) {
    const login = comment?.user?.login;
    if (typeof login !== 'string' || login.trim().toLowerCase() !== bot) continue;
    if (!Number.isSafeInteger(comment.id) || typeof comment.body !== 'string') continue;
    const marker = parseMarker(comment.body);
    if (!marker || !POSTED.includes(marker.stage)) continue;
    const best = newest[marker.stage];
    if (!best || comment.id > best.comment.id) newest[marker.stage] = { comment, sha: marker.sha };
  }
  for (const [stage, { comment, sha }] of Object.entries(newest)) {
    found[stage] = {
      id: comment.id,
      created_at: comment.created_at,
      edited: comment.updated_at !== comment.created_at,
      sha,
      record: readRecord(comment.body),
    };
  }
  return found;
}
