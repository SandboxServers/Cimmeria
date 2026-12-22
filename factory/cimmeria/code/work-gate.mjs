// Factory code lane work gate (R4-30): refuses an issue that is not ready to build, before any run starts.
// It reads the live issue and its dependency issues through the caller's `gh` (GET only) and writes nothing.
import { formGate, loadMap } from '../form-check.mjs';
import { parseRefs, parseSections, sectionValue } from '../sections.mjs';
import { authorCriteria } from './criteria.mjs';

/** The labels that stop a build before it starts, compared in any case. */
const NOT_READY_LABELS = new Set(['needs-spec', 'needs-info', 'duplicate']);
/** The gap keys that make a form too thin to build. */
const THIN_KEYS = new Set(['repro', 'behaviour', 'acceptance']);
/** The gap reasons that make a form too thin to build. */
const THIN_WHY = new Set(['questions-open', 'needs-decision']);
/** The keys whose repeated heading makes a form too thin: a second answer there can hide an open question or a client decision. */
const THIN_DUPLICATE_KEYS = new Set(['questions', 'decision', 'client', 'escalation']);
/** The most dependency references one packet may name. */
const MAX_DEPENDS = 20;
/** The advisor added to the advisors when a picked system has `authority`. */
const AUTHORITY_ADVISOR = 'server-authority-enforcer';

const refuse = (code, details) => ({ ok: false, code, details });

/** The first not-ready label on the issue, as the label name, or null. */
function notReadyLabel(issue) {
  const labels = Array.isArray(issue?.labels) ? issue.labels : [];
  for (const label of labels) {
    const name = typeof label === 'string' ? label : label?.name;
    if (typeof name === 'string' && NOT_READY_LABELS.has(name.toLowerCase())) return name;
  }
  return null;
}

/** The reason a form gate refused: the missing field keys when there are any, else its reason. */
function formDetail(gate) {
  if (Array.isArray(gate.missing) && gate.missing.length > 0) {
    return `Missing or invalid: ${gate.missing.map((m) => m.key).join(', ')}.`;
  }
  return gate.reason ?? '';
}

/**
 * The packet's dependencies: each named issue is read, and any that is not closed, or cannot be read, is listed.
 * Returns a refusal, or null when every dependency is closed.
 */
async function dependencyRefusal(gh, body) {
  const value = sectionValue(parseSections(body), 'Depends on');
  const { refs } = parseRefs(String(value ?? ''), gh.repo);
  if (refs.length > MAX_DEPENDS) {
    return refuse('FORM_INCOMPLETE', `The issue names more than ${MAX_DEPENDS} dependencies.`);
  }
  const open = [];
  for (const number of refs) {
    try {
      const dependency = await gh.req('GET', `/repos/{repo}/issues/${number}`);
      if (dependency?.state !== 'closed') open.push(number);
    } catch {
      open.push(number);
    }
  }
  if (open.length === 0) return null;
  return refuse('DEPENDENCY_OPEN', `Open or unreadable: ${open.map((number) => `#${number}`).join(', ')}.`);
}

/** The advisors of the picked systems, in map order, with the authority advisor added once when one is picked. */
function advisorsFor(picked, map) {
  const advisors = [];
  for (const [name, system] of Object.entries(map.systems)) {
    if (picked.includes(name) && system.advisor && !advisors.includes(system.advisor)) advisors.push(system.advisor);
  }
  const authority = picked.some((name) => map.systems[name]?.authority === true);
  if (authority && !advisors.includes(AUTHORITY_ADVISOR)) advisors.push(AUTHORITY_ADVISOR);
  return advisors;
}

/**
 * The work gate for one live issue. `forms` lists the form ids the code lane takes. The checks run in order and the
 * first failure wins. Returns `{ ok: true, form, kind, criteria, systems, advisors }` or `{ ok: false, code, details }`.
 */
export async function workGate({ gh, issue, forms }) {
  const label = notReadyLabel(issue);
  if (label !== null) return refuse('ISSUE_NOT_READY', `The issue has the ${label} label.`);
  const gate = await formGate({ issue, gh });
  if (!gate.ok) return refuse('FORM_INCOMPLETE', formDetail(gate));
  const { form } = gate;
  if (!forms.includes(form.form)) return refuse('FORM_INCOMPLETE', `The ${form.form} form is not one the code lane takes.`);
  if (typeof form.kind !== 'string') return refuse('FORM_INCOMPLETE', 'The form does not name a work kind.');
  const thin = form.gaps.filter((gap) => THIN_KEYS.has(gap.key) || THIN_WHY.has(gap.why)
    || (gap.why === 'duplicate' && THIN_DUPLICATE_KEYS.has(gap.key)));
  if (thin.length > 0) return refuse('FORM_INCOMPLETE', `Too thin to build: ${thin.map((gap) => gap.key).join(', ')}.`);
  let criteria;
  try {
    criteria = authorCriteria(issue.body);
  } catch (error) {
    return refuse('FORM_INCOMPLETE', error.message);
  }
  if (criteria.length === 0) return refuse('FORM_INCOMPLETE', 'The issue has no acceptance criteria.');
  if (form.form === 'packet') {
    const blocked = await dependencyRefusal(gh, issue.body);
    if (blocked !== null) return blocked;
  }
  const systems = form.fields.systems ?? [];
  return { ok: true, form: form.form, kind: form.kind, criteria, systems, advisors: advisorsFor(systems, loadMap()) };
}
