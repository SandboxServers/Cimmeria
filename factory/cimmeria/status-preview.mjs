// SC-02a (status preview): the status comment the factory would post, written to the run summary. It reads the files
// of one run's out/ directory (or the admission event), renders them with the v2 renderer and appends the text to
// GITHUB_STEP_SUMMARY. It writes no file in out/, makes no GitHub write, makes no network call and never fails its job
// (D-SC6, D-SC8). Run it as `node factory/cimmeria/status-preview.mjs out <dir>` or `... admission`.
import { readFileSync, existsSync, appendFileSync, realpathSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { stopReport } from './stop-report.mjs';
import { REMEDIES } from './remedies.mjs';
import { EVENT_KINDS, REFUSAL_NOTICE_CODES, STATUS_LOGIN } from './status-steering.mjs';
import { AGENT, EFFORTS, MODEL, STATUS_HOP_MAX, renderStatusV2 } from './status-v2.mjs';
import { FORM_REFUSALS, identifyForm, loadMap, validateForm } from './form-check.mjs';
import { renderNotice } from './notice.mjs';
import { parseSections } from './sections.mjs';
import { loadPolicy } from './policy.mjs';

const HEADING = '### Factory status preview';
const NEEDS_INFO_HEADING = 'Needs-info comment (computed from the event payload; the notice job re-reads the live issue):';
const CODE_PREFIX = /^([A-Z_]+):/;

/** readJson: the parsed file, or null when it is missing or not JSON. Never throws. */
function readJson(path) {
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch {
    return null;
  }
}

/** readOut: the three files the preview reads from a run's out/ directory. Reads only; never throws. */
export function readOut(dir) {
  return {
    run: readJson(join(dir, 'run.json')),
    stop: readJson(join(dir, 'stop.json')),
    hasResult: existsSync(join(dir, 'result.json')),
  };
}

/** integerIn: the value when it is an integer from `min` to `max`, else null. */
const integerIn = (value, min, max = Infinity) => (Number.isInteger(value) && value >= min && value <= max ? value : null);

/** eventOf: `{ kind, actor }` for an admission event with a known action and a plausible login, else null. */
function eventOf(event) {
  const login = event?.sender?.login;
  if (!EVENT_KINDS.includes(event?.action) || typeof login !== 'string' || !STATUS_LOGIN.test(login)) return null;
  return { kind: event.action, actor: login };
}

/** The one stage of an admission view: the triage agent, with no run figures. */
function admittedStage(state) {
  return { agent: 'triage', state, what: null, model: null, effort: null, modelCalls: null, turns: null };
}

/** admissionView: a view with one stage and no report, for an admission outcome. */
function admissionView(state, stageState, code, lastEvent, where) {
  return { view: { state, generation: null, hop: null, stages: [admittedStage(stageState)], report: null, code, where, lastEvent } };
}

/**
 * previewFromOut: `{ view }` for one run's files, or `{ silent }` when there is no run to show. Pure: it reads nothing.
 * `rejected` is the REJECTED value (a code from the run's rejection list, or empty).
 */
export function previewFromOut({ run, stop, hasResult }, { rejected = '' } = {}) {
  if (run === null || typeof run !== 'object') {
    return { silent: 'No status preview: out/run.json is missing or unreadable.' };
  }
  const stopReason = typeof stop?.reason === 'string' ? stop.reason : null;
  // Mirrors deferredReason in factory/commands/record.mjs: run.json's disposition first, then a deferred stop.json.
  let deferred = null;
  if (run.disposition === 'deferred') deferred = run.deferred_reason ?? run.stop_reason ?? null;
  else if (stopReason?.startsWith('deferred:')) deferred = stopReason;
  const report = stopReport({
    outcome: run.outcome,
    deferred,
    publication: run.publication ?? null,
    stopReason,
    hasResult,
    halted: false,
    transient: null,
  });
  const prefix = stopReason?.match(CODE_PREFIX)?.[1];
  let code = null;
  if (Object.hasOwn(REMEDIES, rejected)) code = rejected;
  else if (prefix !== undefined && Object.hasOwn(REMEDIES, prefix)) code = prefix;
  let state = 'stopped';
  if (code === 'PAUSED') state = 'paused';
  else if (report.success) state = 'finished';
  const stageState = state === 'finished' ? 'done' : state === 'paused' ? 'waiting' : 'stopped';
  const agent = typeof run.agent === 'string' && AGENT.test(run.agent) ? run.agent : 'triage';
  const stage = {
    agent,
    state: stageState,
    what: report.what,
    model: typeof run.model === 'string' && MODEL.test(run.model) ? run.model : null,
    effort: EFFORTS.includes(run.effort) ? run.effort : null,
    modelCalls: integerIn(run.model_calls, 0),
    turns: integerIn(run.num_turns, 0),
  };
  const paused = state === 'paused';
  return {
    view: {
      state,
      generation: null,
      hop: integerIn(run.hop, 0, STATUS_HOP_MAX),
      stages: [stage],
      report: paused ? null : report,
      code: paused ? 'PAUSED' : state === 'stopped' ? code : null,
      where: paused ? report.where : null,
      lastEvent: null,
    },
  };
}

/**
 * needsInfoText: the needs-info comment the notice job would post for the event's issue, headed by its line. A failure
 * becomes one line and never throws. Pure: it reads only the bundled map and policy.
 */
function needsInfoText(event) {
  try {
    const issue = event?.issue;
    if (typeof issue?.body !== 'string') return 'Needs-info comment: unavailable (the event has no issue body).';
    const parsed = parseSections(issue.body);
    const map = loadMap();
    const { form } = identifyForm(parsed, issue, map);
    const { missing } = validateForm(form, parsed, map, { repo: event.repository?.full_name });
    if (missing.length === 0) return 'Needs-info comment: unavailable (the event payload body has no missing section).';
    const comment = renderNotice({ form, inputHash: 'preview', missing, optInLabel: loadPolicy().optInLabel });
    return `${NEEDS_INFO_HEADING}\n\n${comment}`;
  } catch (e) {
    return `Needs-info comment: unavailable (${e.name}).`;
  }
}

/**
 * previewFromAdmission: `{ view }` or `{ silent }` for the admission job. `rejected` is the REJECTED value, `count` the
 * COUNT value and `event` the parsed GitHub event (or null). A form refusal also gets `needsInfo`, the text of the
 * needs-info comment. Pure: it reads nothing.
 */
export function previewFromAdmission({ rejected = '', count = '', event = null } = {}) {
  const who = eventOf(event);
  const refused = (code) => (who ? { ...who, verdict: 'refused', code } : null);
  if (rejected !== '' && !Object.hasOwn(REMEDIES, rejected)) return { silent: 'No status comment: unknown code.' };
  if (rejected === 'PAUSED') return admissionView('paused', 'waiting', 'PAUSED', refused('PAUSED'), 'admission');
  if (REFUSAL_NOTICE_CODES.includes(rejected)) {
    const result = admissionView('refused', 'not_started', rejected, refused(rejected), 'admission');
    if (Object.values(FORM_REFUSALS).includes(rejected)) result.needsInfo = needsInfoText(event);
    return result;
  }
  if (rejected !== '') return { silent: `No status comment: ${rejected} stays silent (D-SC3).` };
  if (integerIn(Number(count), 1) !== null) {
    const accepted = who ? { ...who, verdict: 'accepted', code: null } : null;
    return admissionView('queued', 'queued', null, accepted, null);
  }
  return { silent: 'No status comment: nothing was admitted.' };
}

/** summaryText: the text the summary gets for a preview result. */
export function summaryText(result) {
  if (result.silent) return `${HEADING}\n\n${result.silent}`;
  const text = `${HEADING}\n\nThe status comment the factory would post from R3. R1.5 posts nothing.\n\n${renderStatusV2(result.view).body}`;
  return result.needsInfo === undefined ? text : `${text}\n\n${result.needsInfo}`;
}

/** publish: prints the text, and appends it with a newline to GITHUB_STEP_SUMMARY when that is set. Nothing else. */
export function publish(text, env = process.env) {
  console.log(text);
  if (typeof env.GITHUB_STEP_SUMMARY === 'string' && env.GITHUB_STEP_SUMMARY !== '') {
    appendFileSync(env.GITHUB_STEP_SUMMARY, text + '\n');
  }
}

/** readEvent: the parsed event file at GITHUB_EVENT_PATH, or null when it is unset or unreadable. */
function readEvent(path) {
  return typeof path === 'string' && path !== '' ? readJson(path) : null;
}

/** runPreview: builds and publishes the preview. A failure becomes a one-line notice; the job still passes. */
function runPreview(args, env) {
  let text;
  try {
    const rejected = env.REJECTED ?? '';
    const result = args[0] === 'out'
      ? previewFromOut(readOut(args[1]), { rejected })
      : previewFromAdmission({ rejected, count: env.COUNT ?? '', event: readEvent(env.GITHUB_EVENT_PATH) });
    text = summaryText(result);
  } catch (e) {
    text = `${HEADING}\n\nNo status preview: the renderer failed (${e.name}).`;
    console.error(e.message);
  }
  publish(text);
}

if (process.argv[1] && realpathSync(resolve(process.argv[1])) === realpathSync(fileURLToPath(import.meta.url))) {
  const args = process.argv.slice(2);
  if (args.length === 2 && args[0] === 'out') {
    runPreview(args, process.env);
  } else if (args.length === 1 && args[0] === 'admission') {
    runPreview(args, process.env);
  } else {
    console.error('usage: node factory/cimmeria/status-preview.mjs out <dir> | admission');
    process.exitCode = 2;
  }
}
