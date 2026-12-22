// R4-39: the runner for one planning model (research, refine or plan). It refuses to start unless the records it reads
// are the ones the earlier stages posted, runs the stage's agent through the same executor as the coder, and writes the
// model's answer and run.json. Its CLI sets the state and code outputs, logs how the run ended in fixed words and numbers,
// and posts nothing; a later step does that.
// The prompt and the transcript never reach a file or the log, nor does a denial's text.
import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { pathToFileURL } from 'node:url';
import { runArgs, extractStructured } from '../../commands/run.mjs';
import { setOutput } from '../../commands/shared.mjs';
import { validate } from '../../lib/validate.mjs';
import { failureOf } from '../envelope.mjs';
import { grantModelRun, modelKey, spawnModel } from '../executor.mjs';
import { loadPolicy } from '../policy.mjs';
import { startupRefusal } from '../startup.mjs';
import { denialShape } from '../denials.mjs';
import { codeEnv } from '../code/model-env.mjs';
import { LANE } from '../code/lane.mjs';
import { fieldsText, runFields } from '../code/probe-report.mjs';
import { exportHandoff } from '../code/workspace.mjs';
import { checkRecord, recordSha } from './record.mjs';
import { stagePrompt } from './stage-prompt.mjs';
import { PLAN_STOPS, planRefusal } from './stops.mjs';

/** The records each planning stage reads, as the stage contract gives them. Intake is read by every stage. */
export const READS = Object.freeze({
  research: ['intake'],
  refine: ['intake', 'research'],
  plan: ['intake', 'research', 'refine'],
});
const MAX_BUFFER = 256 * 1024 * 1024;
const DETAIL_MAX = 300;

/** The first line of a text, cut to 300 characters: the only part of an error that reaches run.json. */
const firstLine = (text) => String(text ?? '').split('\n')[0].slice(0, DETAIL_MAX);

/** The detail of a BAD_RESULT. A schema's extra-field error quotes the model's own key, so that case gets a fixed text. */
export const schemaDetail = (error) => (error.endsWith(': not allowed') ? 'the result has a field the schema does not allow' : error);

/** Removes the files a run writes, so a file the model planted (or a link at its name) is never read or kept. */
const clearOutputs = (stage, out) => {
  for (const name of [`${stage}.model.json`, 'run.json']) rmSync(join(out, name), { force: true, recursive: true });
};

/** refuseToken: throws a TypeError when a GitHub token is in the environment; the planning model never has one. */
function refuseToken(env) {
  if (env.GH_TOKEN !== undefined || env.GITHUB_TOKEN !== undefined) {
    throw new TypeError('a GitHub token is set in the environment, so planning will not start');
  }
}

/**
 * handoffDetail: why `records` are not the ones `stage` reads, or null when they are. Each one passes checkRecord, names
 * the stage it is, has the intake's issue, generation, base and issue hash, the run's id and the verdict go, and its
 * `from` hashes are the hashes of the records given. The intake is checked first, as every other record is compared to it.
 */
export function handoffDetail(stage, records, env) {
  const names = READS[stage];
  const given = records !== null && typeof records === 'object' ? Object.keys(records) : [];
  if (given.length !== names.length || names.some((name) => !Object.hasOwn(records, name))) {
    return 'the records are not the ones the stage reads';
  }
  const intake = records.intake;
  for (const name of names) {
    const record = records[name];
    try {
      checkRecord(record);
    } catch (e) {
      return firstLine(e.message);
    }
    if (record.stage !== name) return `record.stage must be ${name}`;
    for (const field of ['issue', 'gen', 'base_sha', 'issue_hash']) {
      if (record[field] !== intake[field]) return `record.${field} is not the intake's`;
    }
    if (record.run !== Number(env.GITHUB_RUN_ID)) return 'record.run is not this run';
    if (record.verdict !== 'go') return `the ${name} record's verdict is not go`;
    for (const entry of record.from) {
      if (entry.sha !== recordSha(records[entry.stage])) return `the ${name} record's hash for ${entry.stage} does not match`;
    }
  }
  return null;
}

/**
 * runStage: one planning model run. `records` is an object keyed by stage name, holding exactly the records the stage
 * reads. Returns { state: 'done', result } or { state: 'stop', code, detail }. Writes run.json into `out` on every outcome,
 * and `<stage>.model.json` when the model gave an answer that passes the schema.
 * `handoffError` is set by the CLI when a record file could not be read; the run then stops as BAD_HANDOFF.
 * `workspace` is the folder the model runs in (the repository checkout).
 * @param {{ stage: 'research'|'refine'|'plan', records: object, out: string, env?: object, lane?: object,
 *   workspace?: string, handoffError?: string|null }} input
 */
export function runStage({ stage, records, out, env = process.env, lane = LANE, workspace = process.cwd(), handoffError = null }) {
  if (!Object.hasOwn(READS, stage)) throw new TypeError(`unknown planning stage: ${String(stage)}`);
  refuseToken(env);
  mkdirSync(out, { recursive: true });
  clearOutputs(stage, out);
  const config = lane.plan?.stages?.[stage] ?? {};
  const run = {
    role: stage, model: config.model ?? null, effort: config.effort ?? null, duration_ms: null, turns: null, usage: null,
    denials: { count: 0, shapes: [] }, failure: null, state: 'stop', code: null, detail: null, inputs: [],
  };
  const finish = (state, code = null, detail = null, result = null) => {
    Object.assign(run, { state, code, detail: detail === null ? null : firstLine(detail) });
    writeFileSync(join(out, 'run.json'), JSON.stringify(run, null, 2));
    return state === 'done' ? { state, result } : { state, code, detail: run.detail };
  };

  if (handoffError) return finish('stop', 'BAD_HANDOFF', handoffError);
  const startup = startupRefusal('run', env);
  if (startup) {
    run.failure = { kind: 'startup', exit: null, api: null };
    return finish('stop', 'MODEL_FAILED', startup);
  }
  const refused = planRefusal(env, lane);
  if (refused) return finish('stop', refused.code, refused.reason);
  const mismatch = handoffDetail(stage, records, env);
  if (mismatch) return finish('stop', 'BAD_HANDOFF', mismatch);
  run.inputs = READS[stage].map((name) => ({ stage: name, sha: recordSha(records[name]) }));

  let prompt;
  let schemaText;
  try {
    const nonce = randomBytes(8).toString('hex');
    prompt = stagePrompt({
      stage, intake: records.intake, research: records.research ?? null, refine: records.refine ?? null,
      caps: lane.caps, nonce,
    });
    schemaText = readFileSync(new URL(`./schemas/${stage}.json`, import.meta.url), 'utf8');
  } catch (e) {
    return finish('stop', 'BAD_HANDOFF', e.message);
  }

  const args = runArgs(config.agent, {}, { model: config.model, effort: config.effort, 'max-turns': config.maxTurns }, schemaText);
  const key = modelKey(config.agent, { type: 'issue', number: records.intake.issue, generation: { id: records.intake.gen } });
  grantModelRun(key);
  const r = spawnModel(key, args, {
    cwd: workspace, env: codeEnv(env, config.agent), input: prompt, encoding: 'utf8', maxBuffer: MAX_BUFFER,
    shell: false, allowDenials: true,
  }, loadPolicy(env));
  // The model runs as this user and may have written here; nothing it left is read or kept after this point.
  clearOutputs(stage, out);

  // The envelope's counts and timings only, kept before the status checks so a failed run still records its counts.
  let output;
  try { output = JSON.parse(String(r.stdout ?? '')); } catch { output = undefined; }
  const final = (Array.isArray(output) ? output.findLast((e) => e?.type === 'result') : output) ?? {};
  const denials = Array.isArray(final.permission_denials) ? final.permission_denials : [];
  Object.assign(run, {
    duration_ms: final.duration_ms ?? null,
    turns: final.num_turns ?? null,
    usage: final.usage ?? null,
    denials: { count: denials.length, shapes: denials.slice(0, 5).map(denialShape) },
  });

  if (r.refused || r.error || r.status !== 0) run.failure = failureOf(r, final);
  if (r.refused || r.error) return finish('stop', 'MODEL_FAILED', r.refused?.reason ?? 'the model did not start');
  if (r.status !== 0) return finish('stop', 'MODEL_FAILED', `the model run exited with status ${r.status}`);

  let result;
  try {
    result = extractStructured(output);
  } catch (e) {
    run.failure = failureOf(r, final);
    return finish('stop', 'MODEL_FAILED', e.message);
  }
  const errors = validate(JSON.parse(schemaText), result);
  if (errors.length) return finish('stop', 'BAD_RESULT', schemaDetail(errors[0]));
  writeFileSync(join(out, `${stage}.model.json`), JSON.stringify(result, null, 2));
  return finish('done', null, null, result);
}

/**
 * readRecords: the records a stage reads, from `<name>.json` in `folder`, keyed by stage name. A file that cannot be read
 * or parsed gives back only a handoffError: the parser's text quotes the input, so it is never used.
 */
export function readRecords(folder, stage) {
  if (!Object.hasOwn(READS, stage)) throw new TypeError(`unknown planning stage: ${String(stage)}`);
  const records = {};
  try {
    for (const name of READS[stage]) records[name] = JSON.parse(readFileSync(join(folder, `${name}.json`), 'utf8'));
  } catch {
    return { handoffError: 'could not read the records' };
  }
  return { records };
}

/** readRun: the run.json object in `folder`, or null when it is missing or not an object. */
function readRun(folder) {
  try {
    const parsed = JSON.parse(readFileSync(join(folder, 'run.json'), 'utf8'));
    return parsed !== null && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

/** writeStop: to/stop.json holding only the code, so the artifact upload always has a file. */
const writeStop = (to, code) => {
  if (existsSync(to)) return;
  mkdirSync(to, { recursive: true });
  writeFileSync(join(to, 'stop.json'), `${JSON.stringify({ code })}\n`, { flag: 'wx' });
};

/**
 * exportStage: copies a stage's run to `to` through exportHandoff, with its answer only when the run is done. Returns the
 * state and code the workflow reads: a run that stopped keeps its own code, or MODEL_FAILED when that code is unknown.
 * @returns {{ state: 'done' | 'stop', code: string }}
 */
export function exportStage({ stage, from, to }) {
  if (!Object.hasOwn(READS, stage)) throw new TypeError(`unknown planning stage: ${String(stage)}`);
  const run = readRun(from);
  const names = run?.state === 'done' ? ['run.json', `${stage}.model.json`] : ['run.json'];
  const handoff = exportHandoff({ from, to, names, maxBytes: LANE.caps.patchBytes });
  if (!handoff.ok) {
    console.error(handoff.detail);
    const code = handoff.detail === 'run.json: missing' ? 'MODEL_FAILED' : handoff.code;
    writeStop(to, code);
    return { state: 'stop', code };
  }
  if (run === null) return { state: 'stop', code: 'MODEL_FAILED' };
  if (typeof run.code === 'string' && run.code !== '') {
    return { state: 'stop', code: Object.hasOwn(PLAN_STOPS, run.code) ? run.code : 'MODEL_FAILED' };
  }
  return run.state === 'done' ? { state: 'done', code: '' } : { state: 'stop', code: 'MODEL_FAILED' };
}

/** The CLI's options; the stage is the second positional argument. */
function parseCli(argv) {
  const { values, positionals } = parseArgs({
    args: argv,
    options: { records: { type: 'string' }, out: { type: 'string' }, from: { type: 'string' }, to: { type: 'string' } },
    allowPositionals: true,
    strict: true,
  });
  const [command, stage] = positionals;
  return { command, stage, values };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    refuseToken(process.env);
    const { command, stage, values: v } = parseCli(process.argv.slice(2));
    let outcome;
    if (command === 'run') {
      if (!v.records || !v.out) throw new TypeError('run needs --records and --out');
      outcome = runStage({ stage, out: v.out, ...readRecords(v.records, stage) });
      console.log(`plan-run ${stage}: ${fieldsText(runFields(readRun(v.out)))}`);
    } else if (command === 'export') {
      if (!v.from || !v.to) throw new TypeError('export needs --from and --to');
      outcome = exportStage({ stage, from: v.from, to: v.to });
    } else {
      throw new TypeError('the command must be run or export');
    }
    setOutput('state', outcome.state);
    setOutput('code', outcome.code ?? '');
  } catch (e) {
    console.error(`factory: plan-run: ${firstLine(e.message)}`);
    process.exit(1);
  }
}
