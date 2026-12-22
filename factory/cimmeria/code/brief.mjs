// The code lane brief: the input file of one code run (brief.json, artifact code-brief).
// makeBrief builds it from an admitted issue and checkBrief checks a parsed file the same way, so a job never acts on a
// brief it has not checked. The brief's text reaches a model only through the data blocks of prompt.mjs.

import { inputHash } from '../approval.mjs';
import { LANE } from './lane.mjs';

const SHA = /^[0-9a-f]{40}$/;
const BRANCH = /^factory\/([0-9]+)-[0-9]+$/;
const KIND = /^[a-z][a-z-]{0,31}$/;
const KEYS = [
  'version', 'issue', 'generation', 'title', 'body', 'input_hash', 'form', 'kind',
  'base_sha', 'branch', 'run_id', 'status_id', 'prior',
];

const isPositive = (value) => Number.isSafeInteger(value) && value > 0;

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
  if (typeof prior !== 'object' || Array.isArray(prior)) fail('prior', 'must be null or an object');
  if (prior.pr !== null && !isPositive(prior.pr)) fail('prior.pr', 'must be null or a positive integer');
  if (typeof prior.head_sha !== 'string' || !SHA.test(prior.head_sha)) fail('prior.head_sha', 'must be 40 lower-case hex characters');
  if (!Array.isArray(prior.comments)) fail('prior.comments', 'must be an array');
  for (const comment of prior.comments) {
    const ok = comment && typeof comment === 'object' && ['author', 'created_at', 'body'].every((k) => typeof comment[k] === 'string');
    if (!ok) fail('prior.comments', 'must hold { author, created_at, body } strings');
  }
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
  if (brief.version !== 1) fail('version', 'must be 1');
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
  return brief;
}

/**
 * Builds the brief.json object from the admitted issue and the run's ids. `branch` defaults to branchFor(issue, generation);
 * a continuation passes the branch it already has. The result is checked before it is returned.
 * @param {object} input
 * @returns {object}
 */
export function makeBrief(input) {
  const source = input ?? {};
  const { issue, generation, title, body, form, kind, base_sha: baseSha, run_id: runId, status_id: statusId } = source;
  return checkBrief({
    version: 1,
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
  });
}
