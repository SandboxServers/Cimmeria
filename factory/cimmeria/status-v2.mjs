// SC-01b (status v2): the status renderer v2. It is pure: it reads no file, clock, environment or network and makes no
// model call. Every rendered string is a closed-set value or fixed text from status-steering.mjs, remedies.mjs or
// status-render.mjs. `report.why`, `report.evidence` and any other free text stay out of the body. v1 is unchanged.
// Line 1 carries the marker and a digest of lines 2 to the end, so an unchanged status is never rewritten.
import { createHash } from 'node:crypto';
import { REMEDIES } from './remedies.mjs';
import { RESUME_ACTIONS, STOP_WHERE } from './stop-report.mjs';
import { NEXT_TEXT, STATUS_MARKER } from './status-render.mjs';
import {
  REFUSAL_NOTICE_CODES,
  STAGE_STATES,
  STATE_HEAD,
  STATE_NEXT,
  STATUS_FOOTER,
  lastEventLine,
  remedyLines,
  steeringLine,
} from './status-steering.mjs';

/** STATUS_V2_STATES: the overall states of a v2 status, in the order the renderer knows them. */
export const STATUS_V2_STATES = Object.freeze(['not_started', 'queued', 'running', 'finished', 'stopped', 'paused', 'refused']);

/** STATUS_MAX_STAGES: the stage rows the table shows; any further stage is counted in one line. */
export const STATUS_MAX_STAGES = 12;

/** STATUS_MAX_CHARS: the largest body the renderer returns. */
export const STATUS_MAX_CHARS = 48000;

/** STATUS_HOP_MAX: the agent steps a chain may run without a human (MAX_HOPS in factory/lib/config.mjs). */
export const STATUS_HOP_MAX = 5;

/** AGENT: the closed set of stage agent names (lower-case, digits, dashes). */
export const AGENT = /^[a-z][a-z0-9-]*$/;
const WHAT = /^[a-z_]+( \(deferred\))?$/;
/** MODEL: the closed set of model names (lower-case, digits, dots, dashes; at most 64 characters). */
export const MODEL = /^[a-z0-9][a-z0-9.-]{0,63}$/;
/** EFFORTS: the reasoning-effort values a stage may carry. */
export const EFFORTS = Object.freeze(['low', 'medium', 'high', 'xhigh', 'max']);
const FIRST = new RegExp(`^<!-- ${STATUS_MARKER} v=([12]) digest=([0-9a-f]{16}) -->`);

/** check: throws a TypeError that names the field when a value is outside its closed set. */
function check(ok, field) {
  if (!ok) throw new TypeError(`status: ${field} is outside its closed set`);
}

/** isInt: an integer between `min` and `max`. */
const isInt = (value, min, max = Infinity) => Number.isInteger(value) && value >= min && value <= max;

/** checkStage: one row of the stage table. Every value is a closed set, `null` or a non-negative integer. */
function checkStage(stage, i) {
  const at = `stages[${i}]`;
  check(stage !== null && typeof stage === 'object', at);
  check(typeof stage.agent === 'string' && AGENT.test(stage.agent), `${at}.agent`);
  check(Object.hasOwn(STAGE_STATES, stage.state), `${at}.state`);
  check(stage.what === null || (typeof stage.what === 'string' && WHAT.test(stage.what)), `${at}.what`);
  check(stage.model === null || (typeof stage.model === 'string' && MODEL.test(stage.model)), `${at}.model`);
  check(stage.effort === null || EFFORTS.includes(stage.effort), `${at}.effort`);
  check(stage.modelCalls === null || isInt(stage.modelCalls, 0), `${at}.modelCalls`);
  check(stage.turns === null || isInt(stage.turns, 0), `${at}.turns`);
}

/** checkReport: `finished` and `stopped` carry a stopReport result whose `success` matches the state. */
function checkReport(state, report) {
  if (state !== 'finished' && state !== 'stopped') {
    check(report === null, 'report');
    return;
  }
  const valid = report !== null && typeof report === 'object' && typeof report.what === 'string' && WHAT.test(report.what)
    && STOP_WHERE.includes(report.where) && RESUME_ACTIONS.includes(report.resume) && typeof report.success === 'boolean';
  check(valid && report.success === (state === 'finished'), 'report');
}

/** checkCode: the rejection or pause code each state may carry (null for the rest). */
function checkCode(state, code) {
  if (state === 'paused') check(code === 'PAUSED', 'code');
  else if (state === 'refused') check(REFUSAL_NOTICE_CODES.includes(code), 'code');
  else if (state === 'stopped') check(code === null || Object.hasOwn(REMEDIES, code), 'code');
  else check(code === null, 'code');
}

/** nextSentence: the Next line for each state. */
function nextSentence(state, report) {
  if (state === 'finished' || state === 'stopped') return NEXT_TEXT[report.resume];
  if (state === 'paused') return NEXT_TEXT.unpause;
  if (state === 'refused') return 'Read **To clear it** below.';
  return STATE_NEXT[state];
}

/** remedyBlock: the remedy block of a stopped, paused or refused status, or null for the other states. */
function remedyBlock(state, report, where, code) {
  if (state === 'stopped') return remedyLines({ what: report.what, where: report.where, code, resume: report.resume });
  if (state === 'paused') return remedyLines({ what: 'paused', where, code: 'PAUSED', resume: 'unpause' });
  if (state === 'refused') return remedyLines({ what: 'rejected', where, code, resume: 'reapprove' });
  return null;
}

/** stageRow: one row of the stage table; a null figure is shown as `-` (text) or `?` (a count, D-SC4). */
function stageRow(stage, i) {
  const dash = (value) => (value === null ? '-' : value);
  const query = (value) => (value === null ? '?' : String(value));
  return `| ${i + 1} | ${stage.agent} | ${STAGE_STATES[stage.state]} | ${dash(stage.what)} | ${dash(stage.model)} | `
    + `${dash(stage.effort)} | ${query(stage.modelCalls)} | ${query(stage.turns)} |`;
}

/**
 * renderStatusV2: `{ body, digest }` for a v2 status view. Every field is checked against its closed set first; a
 * value outside its set throws a TypeError that names the field. The body is line 1 (the marker), then the sections.
 */
export function renderStatusV2(view) {
  const { state, generation, hop, stages, report = null, code = null, where = null, lastEvent = null } = view ?? {};
  check(STATUS_V2_STATES.includes(state), 'state');
  check(generation === null || isInt(generation, 1), 'generation');
  check(hop === null || isInt(hop, 0, STATUS_HOP_MAX), 'hop');
  check(Array.isArray(stages) && stages.length >= 1, 'stages');
  for (let i = 0; i < stages.length; i += 1) checkStage(stages[i], i);
  checkReport(state, report);
  checkCode(state, code);
  if (state === 'paused' || state === 'refused') check(STOP_WHERE.includes(where), 'where');
  else check(where === null, 'where');
  const event = lastEventLine(lastEvent);
  const remedy = remedyBlock(state, report, where, code);
  const more = stages.length > STATUS_MAX_STAGES ? [`_${stages.length - STATUS_MAX_STAGES} more stages not shown._`] : [];
  const lines = [
    `**Factory status: ${STATE_HEAD[state]}**`,
    '',
    `Generation ${generation ?? '?'} \u00B7 hop ${hop ?? '?'}/${STATUS_HOP_MAX}`,
    '',
    '| # | Stage | Status | Detail | Model | Reasoning | Model calls | Turns |',
    '|---|---|---|---|---|---|---|---|',
    ...stages.slice(0, STATUS_MAX_STAGES).map(stageRow),
    ...more,
    '',
    `**Next:** ${nextSentence(state, report)}`,
    '',
    ...(remedy ? [...remedy, ''] : []),
    steeringLine(state),
    ...(event ? ['', event] : []),
    '',
    STATUS_FOOTER,
  ];
  const digest = createHash('sha256').update(lines.join('\n')).digest('hex').slice(0, 16);
  const body = [`<!-- ${STATUS_MARKER} v=2 digest=${digest} -->`, ...lines].join('\n');
  if (body.length > STATUS_MAX_CHARS) throw new RangeError('status: body exceeds STATUS_MAX_CHARS');
  return { body, digest };
}

/** statusVersion: the version and digest on the first line of a status body, or null when it has no status marker. */
export function statusVersion(body) {
  const match = typeof body === 'string' ? FIRST.exec(body) : null;
  return match ? { version: Number(match[1]), digest: match[2] } : null;
}
