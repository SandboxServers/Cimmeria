// The code lane brief: the input file of one code run (brief.json, artifact code-brief).
// makeBrief builds it from an admitted issue and checkBrief checks a parsed file the same way, so a job never acts on a
// brief it has not checked. The brief's text reaches a model only through the data blocks of prompt.mjs.

import { inputHash } from '../approval.mjs';
import { LANE } from './lane.mjs';
import { authorCriteria } from './criteria.mjs';

const SHA = /^[0-9a-f]{40}$/;
const HASH = /^[0-9a-f]{64}$/;
const BRANCH = /^factory\/([0-9]+)-[0-9]+$/;
const KIND = /^[a-z][a-z-]{0,31}$/;
const KEYS = [
  'version', 'issue', 'generation', 'title', 'body', 'input_hash', 'form', 'kind',
  'base_sha', 'branch', 'run_id', 'status_id', 'prior', 'criteria', 'comments', 'systems', 'advisors', 'research', 'plan',
];
const PRIOR_KEYS = ['pr', 'head_sha'];
const RESEARCH_KEYS = ['sha', 'data'];
const PLAN_KEYS = ['sha', 'data', 'base_sha', 'comment_id', 'checks'];
const CHECK_KEYS = ['id', 'check'];
const ORIGINS = ['author', 'added'];

const isPositive = (value) => Number.isSafeInteger(value) && value > 0;
const isPlainObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

/**
 * The branch of an issue's generation: `factory/<issue>-<generation>`. Both numbers must be positive integers.
 * @param {number} issue
 * @param {number} generation
 * @returns {string}
 */
export const branchFor = (issue, generation) => {
  if (!isPositive(issue) || !isPositive(generation)) {
    throw new TypeError('branchFor needs a positive integer issue and generation');
  }
  return `factory/${issue}-${generation}`;
};

function fail(field, why) {
  throw new TypeError(`brief ${field} ${why}`);
}

function checkPrior(prior) {
  if (prior === null) return;
  if (!isPlainObject(prior)) fail('prior', 'must be null or an object');
  const extra = Object.keys(prior).filter((key) => !PRIOR_KEYS.includes(key));
  if (extra.length > 0) fail(`prior.${extra[0]}`, 'is not a prior field');
  if (prior.pr !== null && !isPositive(prior.pr)) fail('prior.pr', 'must be null or a positive integer');
  if (typeof prior.head_sha !== 'string' || !SHA.test(prior.head_sha)) fail('prior.head_sha', 'must be 40 lower-case hex characters');
}

function checkCriteria(criteria) {
  if (!Array.isArray(criteria)) fail('criteria', 'must be an array');
  criteria.forEach((criterion, index) => {
    const id = `AC${index + 1}`;
    if (!isPlainObject(criterion) || Object.keys(criterion).some((key) => !['id', 'text', 'origin'].includes(key))) {
      fail('criteria', 'must hold { id, text, origin } objects');
    }
    if (criterion.id !== id) fail('criteria', `must be numbered in order; expected ${id}`);
    if (typeof criterion.text !== 'string' || criterion.text.trim() === '') fail('criteria', `${id} text must be a non-empty string`);
    if (!ORIGINS.includes(criterion.origin)) fail('criteria', `${id} origin must be ${ORIGINS.join(' or ')}`);
  });
}

function checkComments(comments) {
  if (!Array.isArray(comments)) fail('comments', 'must be an array');
  for (const comment of comments) {
    const ok = isPlainObject(comment) && ['author', 'created_at', 'body'].every((k) => typeof comment[k] === 'string');
    if (!ok) fail('comments', 'must hold { author, created_at, body } strings');
  }
}

/** True when `value` has exactly the keys in `keys`, no more and no fewer. */
const hasExactKeys = (value, keys) => Object.keys(value).length === keys.length && keys.every((key) => key in value);

/** The research of an approved plan, or null for a probe: { sha, data }. */
function checkResearch(research) {
  if (research === null) return;
  if (!isPlainObject(research)) fail('research', 'must be null or an object');
  if (!hasExactKeys(research, RESEARCH_KEYS)) fail('research', 'must hold exactly sha and data');
  if (typeof research.sha !== 'string' || !HASH.test(research.sha)) fail('research.sha', 'must be 64 lower-case hex characters');
  if (!isPlainObject(research.data)) fail('research.data', 'must be an object');
}

/** The approved plan, or null for a probe: { sha, data, base_sha, comment_id, checks }, checks being { id, check }. */
function checkPlan(plan) {
  if (plan === null) return;
  if (!isPlainObject(plan)) fail('plan', 'must be null or an object');
  if (!hasExactKeys(plan, PLAN_KEYS)) fail('plan', 'must hold exactly sha, data, base_sha, comment_id and checks');
  if (typeof plan.sha !== 'string' || !HASH.test(plan.sha)) fail('plan.sha', 'must be 64 lower-case hex characters');
  if (!isPlainObject(plan.data)) fail('plan.data', 'must be an object');
  if (typeof plan.base_sha !== 'string' || !SHA.test(plan.base_sha)) fail('plan.base_sha', 'must be 40 lower-case hex characters');
  if (!isPositive(plan.comment_id)) fail('plan.comment_id', 'must be a positive integer');
  const checkOk = (check) => isPlainObject(check) && hasExactKeys(check, CHECK_KEYS)
    && typeof check.id === 'string' && typeof check.check === 'string';
  if (!Array.isArray(plan.checks) || !plan.checks.every(checkOk)) fail('plan.checks', 'must hold { id, check } strings');
}

function checkStrings(field, list) {
  if (!Array.isArray(list) || list.some((item) => typeof item !== 'string')) fail(field, 'must be an array of strings');
}

/**
 * Checks a parsed brief.json and returns it. Throws a TypeError naming the first bad field.
 * `input_hash` is computed again from the body and title, so an edited body is refused.
 * @param {unknown} brief
 * @returns {object}
 */
export function checkBrief(brief) {
  if (!brief || typeof brief !== 'object' || Array.isArray(brief)) fail('', 'must be an object');
  const extra = Object.keys(brief).filter((key) => !KEYS.includes(key));
  if (extra.length > 0) fail(extra[0], 'is not a brief field');
  for (const key of KEYS) {
    if (!(key in brief)) fail(key, 'is missing');
  }
  if (brief.version !== 2) fail('version', 'must be 2');
  if (!isPositive(brief.issue)) fail('issue', 'must be a positive integer');
  if (!isPositive(brief.generation)) fail('generation', 'must be a positive integer');
  if (typeof brief.title !== 'string' || brief.title.trim() === '') fail('title', 'must be a non-empty string');
  if (typeof brief.body !== 'string') fail('body', 'must be a string');
  if (brief.input_hash !== inputHash(brief.body, brief.title)) fail('input_hash', 'does not match the body and title');
  if (!LANE.forms.includes(brief.form)) fail('form', `must be one of ${LANE.forms.join(', ')}`);
  if (typeof brief.kind !== 'string' || !KIND.test(brief.kind)) fail('kind', 'must be a lower-case work kind');
  if (typeof brief.base_sha !== 'string' || !SHA.test(brief.base_sha)) fail('base_sha', 'must be 40 lower-case hex characters');
  const match = typeof brief.branch === 'string' ? BRANCH.exec(brief.branch) : null;
  if (!match) fail('branch', 'must look like factory/<issue>-<generation>');
  if (Number(match[1]) !== brief.issue) fail('branch', 'belongs to another issue');
  if (!isPositive(brief.run_id)) fail('run_id', 'must be a positive integer');
  if (!isPositive(brief.status_id)) fail('status_id', 'must be a positive integer');
  checkPrior(brief.prior);
  checkCriteria(brief.criteria);
  checkComments(brief.comments);
  checkStrings('systems', brief.systems);
  checkStrings('advisors', brief.advisors);
  checkResearch(brief.research);
  checkPlan(brief.plan);
  return brief;
}

/**
 * Builds the brief.json object from the admitted issue and the run's ids. `branch` defaults to branchFor(issue, generation);
 * a continuation passes the branch it already has. `criteria` defaults to the criteria of the body. The result is checked
 * before it is returned.
 * @param {object} input
 * @returns {object}
 */
export function makeBrief(input) {
  const source = input ?? {};
  const { issue, generation, title, body, form, kind, base_sha: baseSha, run_id: runId, status_id: statusId } = source;
  return checkBrief({
    version: 2,
    issue,
    generation,
    title,
    body,
    input_hash: inputHash(body, title),
    form,
    kind,
    base_sha: baseSha,
    branch: source.branch ?? branchFor(issue, generation),
    run_id: runId,
    status_id: statusId,
    prior: source.prior ?? null,
    criteria: source.criteria ?? authorCriteria(typeof body === 'string' ? body : ''),
    comments: source.comments ?? [],
    systems: source.systems ?? [],
    advisors: source.advisors ?? [],
    research: source.research ?? null,
    plan: source.plan ?? null,
  });
}
