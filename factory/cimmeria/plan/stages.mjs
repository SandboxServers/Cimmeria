// The checks code runs on each model stage's output after its schema passed. No model is called here.
// Each function returns { ok: true, verdict, data } or { ok: false, code, details }. No text is cut to make it fit.
import { PROTECTED } from '../code/change-gate.mjs';
import { topoOrder } from '../../lib/packages.mjs';

const MAX_ITEMS = 40;
const MAX_TEXT = 2000;
const MAX_CRITERIA = 30;
const MAX_PATH = 300;
const NO_CHECK = 'No check was given. A person must check it.';
const NO_REASON = 'The model stopped without saying why.';
const NO_DOC_TEXT = 'Named as a doc';
const REPO_PATH = /^[A-Za-z0-9._/-]+$/;
const LINE_SUFFIX = /^(.+):\d+$/;
const REFUSED = [...PROTECTED.owner, ...PROTECTED.extra].map((p) => new RegExp(p, 'i'));

/**
 * isRepoPath: true for a relative path of letters, digits, `._-` and forward slashes, at most 300 characters,
 * with no empty, `.` or `..` part.
 * @param {unknown} text
 * @returns {boolean}
 */
export function isRepoPath(text) {
  return (
    typeof text === 'string' &&
    text.length > 0 &&
    text.length <= MAX_PATH &&
    REPO_PATH.test(text) &&
    text.split('/').every((part) => part !== '' && part !== '.' && part !== '..')
  );
}

/** The first list over 40 items or text over 2,000 characters in `value`, as a plain sentence, or null. */
function overLimit(value) {
  if (typeof value === 'string') return value.length > MAX_TEXT ? 'A text is longer than 2,000 characters.' : null;
  const items = Array.isArray(value) ? value : value && typeof value === 'object' ? Object.values(value) : [];
  if (Array.isArray(value) && value.length > MAX_ITEMS) return 'A list has more than 40 items.';
  for (const item of items) {
    const why = overLimit(item);
    if (why) return why;
  }
  return null;
}

/** The verdict and its questions: `stop` when the model says so or a question is open, and a stop always has a question. */
function settle(output) {
  const questions = [...output.questions];
  if (output.verdict === 'stop' && questions.length === 0) questions.push(NO_REASON);
  const verdict = output.verdict === 'stop' || questions.length > 0 ? 'stop' : 'go';
  return { verdict, questions };
}

const bad = (details) => ({ ok: false, code: 'BAD_RESULT', details });

/**
 * researchData: keeps the findings, files and docs that name a real file, and moves the rest to `unsupported`.
 * @param {object} output the model's research output, already checked against its schema
 * @param {{ exists: (path: string) => boolean }} options `exists` answers for the checked-out commit
 */
export function researchData(output, { exists }) {
  const limit = overLimit(output);
  if (limit) return bad(limit);
  const { verdict, questions } = settle(output);
  const real = (path) => isRepoPath(path) && exists(path);
  const findings = [];
  const files = [];
  const docs = [];
  const unsupported = [];

  for (const finding of output.findings) {
    const match = LINE_SUFFIX.exec(finding.source);
    const entry = { text: finding.text, source: finding.source };
    if (real(match ? match[1] : finding.source)) findings.push(entry);
    else unsupported.push(entry);
  }
  for (const file of output.files) {
    if (real(file.path)) files.push({ path: file.path, why: file.why });
    else unsupported.push({ text: file.why || NO_DOC_TEXT, source: file.path });
  }
  for (const doc of output.docs) {
    if (real(doc)) docs.push(doc);
    else unsupported.push({ text: NO_DOC_TEXT, source: doc });
  }
  if (verdict === 'go' && findings.length === 0) {
    return bad('No finding is backed by a file in the repository.');
  }

  const data = { summary: output.summary, findings, unsupported, files, docs, risks: output.risks, questions };
  return { ok: true, verdict, data };
}

/**
 * criteriaData: every author criterion comes first, with its check, then each added one as the next AC number.
 * @param {object} output the model's criteria output, already checked against its schema
 * @param {{ criteria: Array<{ id: string, text: string, origin: string }> }} options the author's criteria from the intake
 */
export function criteriaData(output, { criteria }) {
  const limit = overLimit(output);
  if (limit) return bad(limit);
  const { verdict, questions } = settle(output);
  const authorIds = new Set(criteria.map((c) => c.id));
  const seen = new Set();
  for (const { id } of output.checks) {
    if (!authorIds.has(id)) return bad(`The checks name ${id}, which the issue does not have.`);
    if (seen.has(id)) return bad(`The checks give ${id} twice.`);
    seen.add(id);
  }

  const checkOf = new Map(output.checks.map((c) => [c.id, c.check]));
  const result = criteria.map((c) => ({ id: c.id, text: c.text, origin: c.origin, check: checkOf.get(c.id) || NO_CHECK }));
  let next = Math.max(0, ...result.map((c) => Number(/^AC(\d+)$/.exec(c.id)?.[1] ?? 0))) + 1;
  for (const added of output.added) {
    result.push({
      id: `AC${next++}`,
      text: `${added.text} (Added because: ${added.why})`,
      origin: 'added',
      check: added.check || NO_CHECK,
    });
  }
  if (result.length > MAX_CRITERIA) return bad('There are more than 30 criteria.');

  const data = { summary: output.summary, criteria: result, out_of_scope: output.out_of_scope, risk: output.risk, questions };
  return { ok: true, verdict, data };
}

/** True when a repository path is refused for a plan: owner and extra patterns refuse, sensitive ones are allowed. */
const refusedPath = (path) => REFUSED.some((re) => re.test(path));

/**
 * planData: a plan is invalid when its parts do not hold together. Every reason is listed in `details`.
 * `too_big` is set by code: it is true when the estimate or the parts go over `caps`. A cap of `null` is no limit.
 * @param {object} output the model's plan output, already checked against its schema
 * @param {{ criteria: Array<{ id: string }>, caps: { files: number|null, lines: number|null } }} options
 */
export function planData(output, { criteria, caps }) {
  const limit = overLimit(output);
  if (limit) return bad(limit);
  const { verdict, questions } = settle(output);
  const { parts } = output;
  const reasons = [];

  if (parts.length === 0 && verdict === 'go') reasons.push('The plan has no part.');
  if (parts.some((p, i) => p.id !== `WP${i + 1}`)) reasons.push('The part ids must be WP1, WP2, ... in order.');

  const ids = new Set(parts.map((p) => p.id));
  const deps = new Map();
  for (const p of parts) {
    deps.set(p.id, p.depends_on.filter((dep) => ids.has(dep)));
    for (const dep of p.depends_on) {
      if (!ids.has(dep)) reasons.push(`Part ${p.id} depends on ${dep}, which is not a part.`);
    }
  }
  if (topoOrder([...ids], deps) === null) reasons.push('The parts depend on each other in a circle.');

  const known = new Set(criteria.map((c) => c.id));
  const covered = new Set();
  for (const p of parts) {
    for (const id of p.criteria) {
      if (known.has(id)) covered.add(id);
      else reasons.push(`Part ${p.id} names ${id}, which is not a criterion.`);
    }
  }
  if (verdict === 'go') {
    for (const id of known) if (!covered.has(id)) reasons.push(`Criterion ${id} is in no part.`);
  }

  const files = new Set(parts.flatMap((p) => p.files));
  for (const file of files) {
    if (!isRepoPath(file)) reasons.push(`${file} is not a repository path.`);
    else if (refusedPath(file)) reasons.push(`${file} is a protected file, so a plan may not change it.`);
  }

  if (reasons.length > 0) return { ok: false, code: 'PLAN_INVALID', details: reasons };
  const { estimate } = output;
  // A null cap is no limit, so it never makes a plan too big.
  const over = (count, cap) => cap !== null && count > cap;
  const tooBig = over(estimate.files, caps.files) || over(estimate.lines, caps.lines) || over(files.size, caps.files);
  const data = { approach: output.approach, parts, verify: output.verify, docs: output.docs, estimate, too_big: tooBig, questions };
  return { ok: true, verdict, data };
}
