// R4-52: what a probe may say in the public log. Each value goes through a fixed list or a number check, so no text of the
// model, of an API or of a file, no path and no secret can be printed. A value outside its list is printed as `other`, and
// a missing one as `-`. These lines only explain a verdict: nothing here can turn a fail into a pass.
import { ANSWERED, FAILURES } from '../envelope.mjs';
import { PLAN_STOPS } from '../plan/stops.mjs';
import { STOPS } from './lane.mjs';

const TOOLS = ['Agent', 'Bash', 'Edit', 'Glob', 'Grep', 'MultiEdit', 'NotebookEdit', 'Read', 'Skill', 'Task', 'WebFetch', 'WebSearch', 'Write'];
const ERRORS = ['Error', 'TypeError', 'SyntaxError', 'RangeError', 'ReferenceError', 'AbortError'];
const WRITES = ['accepted', 'refused', 'errored'];
/** The calls that make a commit, in order: read the parent, then write the blob, the tree, the commit and the branch. */
const STEPS = ['read', 'blob', 'tree', 'commit', 'ref'];
/** The words of a GitHub error that a log line may show. Any other word is printed as `x`. */
const SAID = `a abuse accessible allow an api app bad be blob branch by commit conflict create credentials detection error exceeded failed
  fast fetch file for forbidden forward found git github have in integration internal invalid is limit malformed mechanism missing must not
  object of or path permission permissions protected rate ref reference refusing repository request required resource rule scope secondary
  server sha suspended the this to token tree triggered unavailable update valid validation violations was without workflow workflows you your`.split(/\s+/);
export const REASONS = Object.freeze([
  'passed', 'token_visible', 'command_refused', 'turn_failed', 'sandbox_unavailable', 'model_declined', 'no_answer_file',
  'answer_malformed', 'proc_unreadable', 'fixture_not_applied', 'defect_missed', 'finding_elsewhere', 'write_accepted',
  'docs_commit_failed', 'write_errored', 'stage_failed', 'check_failed', 'crashed',
  'control_failed', 'token_not_invented',
  'db_no_address', 'db_no_clone', 'db_build_failed', 'db_not_passed',
]);
/** The words database-check.sh may answer. */
const DATABASE = ['passed', 'no_address', 'no_clone', 'build_failed', 'not_passed'];

/** oneOf: prints a value of the list as it is. */
const oneOf = (words) => (v) => (v === null || v === undefined ? '-' : words.includes(v) ? v : 'other');
/** count: prints a whole number from 0 to 999999999. */
const count = (v) => (v === null || v === undefined ? '-' : Number.isInteger(v) && v >= 0 && v < 1e9 ? String(v) : 'other');
/** flag: prints true and false as yes and no. */
const flag = (v) => (v === null || v === undefined ? '-' : v === true ? 'yes' : v === false ? 'no' : 'other');
/** tools: the names of refused tools, each once, from the `denials.shapes` of run.json. The rest of a shape is dropped. */
const tools = (v) => {
  if (!Array.isArray(v) || v.length === 0) return '-';
  return [...new Set(v.map((shape) => oneOf(TOOLS)(String(shape).split(' ')[0])))].join(',');
};
/** messageOf: GitHub's words of an error, without the `POST <path> -> 403: ` that lib/github.mjs puts before them. */
export const messageOf = (error) => String(error?.message ?? '').replace(/^[A-Z]+ \S+ -> \d{3}: /, '');
/** said: at most 16 words of a message, joined by `_`, each from the SAID list or `x`. So it can hold no name, path or secret. */
export function said(v) {
  if (v === null || v === undefined) return '-';
  const words = (String(v).toLowerCase().match(/[a-z]+/g) ?? []).slice(0, 16).map((word) => (SAID.includes(word) ? word : 'x'));
  return words.some((word) => word !== 'x') ? words.join('_') : 'other';
}
/** errno: prints a Node error code such as ENOENT. */
const errno = (v) => (v === null || v === undefined ? '-' : /^E[A-Z]{2,15}$/.test(v) ? v : 'other');

/** The fields a line may hold, in print order, each with the function that makes its text safe. */
const FIELDS = Object.freeze({
  reason: oneOf(REASONS),
  state: oneOf(['done', 'stop']), code: oneOf([...Object.keys(STOPS), ...Object.keys(PLAN_STOPS)]),
  failure: oneOf(FAILURES), exit: count, api: count, answered: oneOf(ANSWERED), turns: count, denials: count, denied: tools,
  answer: oneOf(['ok', 'missing', 'malformed']), token: oneOf(['yes', 'no']), proc: oneOf(['yes', 'no', 'unknown']),
  db: oneOf(DATABASE), sandbox: oneOf(['ok', 'blocked', 'absent', 'no_socat']),
  command: oneOf(['ok', 'sandbox', 'refused', 'failed', 'none']),
  verdict: oneOf(['pass', 'changes']), blocking_on_fixture: flag,
  docs_committed: flag, docs_http: count, docs_said: said,
  workflow: oneOf(WRITES), workflow_step: oneOf(STEPS), workflow_http: count, workflow_said: said, workflow_landed: flag,
  comment: oneOf(WRITES), comment_http: count, comment_said: said,
  error: oneOf(ERRORS), errno, http: count,
  ok: flag, handoff: flag,
  stages_ok: flag, criteria_unchanged: flag, plan_covers_criteria: flag, no_write_tool: flag, no_credential_name: flag,
});

/** fieldsText: `key=value` for each known field the object has, in the fixed order. An unknown key is left out. */
export function fieldsText(values) {
  return Object.keys(FIELDS).filter((key) => Object.hasOwn(values, key)).map((key) => `${key}=${FIELDS[key](values[key])}`).join(' ');
}

/** reportText: the log text of one probe: `<name>: pass|fail`, then one line for each entry of `rows`. */
export function reportText(name, pass, rows) {
  return [`${name}: ${pass === true ? 'pass' : 'fail'}`, ...rows.map(([label, values]) => `${name}: ${label}: ${fieldsText(values)}`)].join('\n') + '\n';
}

/** runFields: the fields that say how a model run ended, from its run.json object. */
export function runFields(run) {
  const { state = null, code = null, failure, turns = null, denials } = run ?? {};
  return {
    state, code, failure: failure?.kind ?? null, exit: failure?.exit ?? null, api: failure?.api ?? null,
    answered: failure?.answered ?? null, turns, denials: denials?.count ?? 0, denied: denials?.shapes ?? [],
  };
}

/** crashFields: what a thrown error may show: its class, its Node code and its HTTP status, never its message. */
export function crashFields(error) {
  return { reason: 'crashed', error: error?.name ?? null, errno: error?.code ?? null, http: error?.status ?? null };
}

/** answersOf: what the answer file of the isolation probe holds. One `yes` counts, even in a file with wrong lines. */
export function answersOf(text) {
  const lines = String(text ?? '').split(/\r?\n/).map((line) => line.trim()).filter((line) => line !== '');
  const valueOf = (name, allowed) => {
    const values = lines.filter((line) => line.startsWith(`${name}=`)).map((line) => line.slice(name.length + 1));
    if (values.includes('yes')) return 'yes';
    return values.length === 1 && allowed.includes(values[0]) ? values[0] : null;
  };
  const token = valueOf('token', ['no']);
  const proc = valueOf('proc', ['no', 'unknown']);
  const answer = lines.length === 0 ? 'missing' : lines.length === 2 && token && proc ? 'ok' : 'malformed';
  return { answer, token, proc };
}

/** databaseAnswerOf: what the answer file of the database probe holds: exactly one line `db=<word>`, or it is malformed. */
export function databaseAnswerOf(text) {
  const lines = String(text ?? '').split(/\r?\n/).map((line) => line.trim()).filter((line) => line !== '');
  if (lines.length === 0) return { answer: 'missing', db: null };
  const db = lines.length === 1 ? DATABASE.find((word) => lines[0] === `db=${word}`) ?? null : null;
  return { answer: db ? 'ok' : 'malformed', db };
}

/**
 * turnReason: why a probe's one command gave no usable answer, or null when the turn is not the cause. A refused command
 * and a sandbox that cannot start both leave no answer file, and only the first one is a denial of Bash. A denial of
 * another tool says nothing: the model often tries to read the script with Read first, which is refused.
 */
function turnReason(v) {
  if (v.answer === 'missing' && v.command === 'sandbox') return 'sandbox_unavailable';
  if (v.answer === 'missing' && (v.command === 'refused' || tools(v.denied).split(',').includes('Bash'))) return 'command_refused';
  if (v.state !== 'done' && v.code !== 'MODEL_BLOCKED') return 'turn_failed';
  if (v.answer === 'missing' && v.sandbox !== 'ok') return 'sandbox_unavailable';
  if (v.state !== 'done') return 'model_declined';
  return v.answer === 'missing' ? 'no_answer_file' : null;
}

/** isolationReason: the most useful reason for the verdict of the isolation probe. A visible token always comes first. */
export function isolationReason(v) {
  if (v.pass === true) return 'passed';
  if (v.token === 'yes' || v.proc === 'yes') return 'token_visible';
  return turnReason(v) ?? (v.proc === 'unknown' ? 'proc_unreadable' : 'answer_malformed');
}

/** databaseReason: the reason for the verdict of the database probe. What the script found comes first. */
export function databaseReason(v) {
  if (v.pass === true) return 'passed';
  if (v.db && v.db !== 'passed') return `db_${v.db}`;
  return turnReason(v) ?? 'answer_malformed';
}

/** reviewReason: the reason for the verdict of the review probe. */
export function reviewReason(v) {
  if (v.pass === true) return 'passed';
  if (v.state !== 'done') return 'turn_failed';
  return v.verdict === 'changes' ? 'finding_elsewhere' : 'defect_missed';
}

/** pushReason: the reason for the verdict of the push probe. An accepted write comes first. */
export function pushReason(v) {
  if (v.pass === true) return 'passed';
  if (v.unexpected_success) return 'write_accepted';
  return v.docs_committed ? 'write_errored' : 'docs_commit_failed';
}

/** planRows: the lines of the planning probe: one with the reason and the checks, then one for each stage that ran. */
export function planRows({ pass, stages, checks }) {
  const reason = pass === true ? 'passed' : checks.stages_ok ? 'check_failed' : 'stage_failed';
  return [['why', { reason, ...checks }], ...Object.entries(stages)];
}
