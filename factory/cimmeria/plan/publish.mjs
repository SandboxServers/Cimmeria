// R4-40: posts one planning stage's result on the issue as a hashed comment, after checking it again. The model has no
// GitHub token; this step has one and trusts nothing the model wrote. The records, the output, the live issue and every
// repository path are read again here. Each stop moves the planning status comment to `stopped` with its sentence.
// The CLI reads the folders the runner wrote and sets the outputs `verdict` and `code`.
import { lstatSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { isAbsolute, join, relative, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { validate } from '../../lib/validate.mjs';
import { args, readJson, runUrlOf, setOutput } from '../../commands/shared.mjs';
import { codeClient, rawClient } from '../code/client.mjs';
import { orStop } from '../code/live.mjs';
import { LANE } from '../code/lane.mjs';
import { inputHash } from '../approval.mjs';
import { loadPolicy } from '../policy.mjs';
import { makeRecord, readRecord, recordSha, renderRecord } from './record.mjs';
import { handoffDetail, readRecords, READS, schemaDetail } from './stage-run.mjs';
import { criteriaData, planData, researchData } from './stages.mjs';
import { latestPlanStatus, parsePlanStatus, renderPlanStatus } from './status.mjs';
import { PLAN_STOPS, planRefusal, planStopText } from './stops.mjs';

const NEXT = Object.freeze({ research: 'refine', refine: 'plan' });
const TOO_BIG = 'The plan is bigger than one build may be. Split the issue into smaller ones, using the parts above.';
const DETAIL_MAX = 1000;

/**
 * exists: true when `path` is a normal file or folder under `workspace`, with no symbolic link on the way and never
 * outside the workspace. A link at the end of the path does not count either.
 * @param {string} workspace the checkout of the base commit
 * @param {string} path a repository path, already checked by isRepoPath
 * @returns {boolean}
 */
export function exists(workspace, path) {
  const root = resolve(workspace);
  const full = resolve(root, path);
  const rel = relative(root, full);
  if (rel === '' || isAbsolute(rel) || rel === '..' || rel.startsWith(`..${sep}`)) return false;
  if (rel.split(sep).some((part) => part.toLowerCase() === '.git')) return false;
  let at = root;
  for (const part of rel.split(sep)) {
    at = join(at, part);
    try {
      if (lstatSync(at).isSymbolicLink()) return false;
    } catch {
      return false;
    }
  }
  try {
    const found = lstatSync(full);
    return found.isFile() || found.isDirectory();
  } catch {
    return false;
  }
}

/**
 * ownStatus: reads the status comment and throws unless it is the bot's own planning status for this issue,
 * generation and run. Nothing is patched when it throws.
 */
async function ownStatus(gh, statusId, intake, runNo, botLogin) {
  const comment = await gh.req('GET', `/repos/{repo}/issues/comments/${statusId}`);
  const fields = parsePlanStatus(comment?.body);
  const login = String(comment?.user?.login ?? '').trim().toLowerCase();
  const bot = String(botLogin ?? '').trim().toLowerCase();
  if (!fields || login === '' || login !== bot || fields.issue !== intake?.issue || fields.gen !== intake?.gen || fields.run !== runNo) {
    throw new Error('the status comment is not the planning status of this issue and run');
  }
  return fields;
}

/**
 * publishStage: checks one stage's result again and, when it passes, posts its record as a new comment, reads the
 * comment back and moves the status comment on. Returns { verdict, code } where verdict is `go` when the next step may run.
 * @param {{ gh: object, stage: 'research'|'refine'|'plan', records: object, output: object|undefined, run: object|null,
 *   statusId: number, workspace: string, outDir: string, lane?: object, env?: object, botLogin: string, runUrl?: string }} input
 * @returns {Promise<{ verdict: 'go' | 'stop', code: string | null }>}
 */
async function publishRun({ gh, stage, records, output, run, statusId, workspace, outDir, lane = LANE, env = process.env, botLogin, runUrl }) {
  if (!Object.hasOwn(READS, stage)) throw new TypeError(`unknown planning stage: ${String(stage)}`);
  const runNo = Number(env.GITHUB_RUN_ID);
  const intake = records?.intake;
  await ownStatus(gh, statusId, intake, runNo, botLogin);
  const patch = (state, next, text, planUrl) => gh.req('PATCH', `/repos/{repo}/issues/comments/${statusId}`, {
    body: renderPlanStatus({ issue: intake.issue, gen: intake.gen, run: runNo, state, stage: next }, { text, runUrl, planUrl }),
  });
  const stop = async (code, detail = null) => {
    const quoted = String(detail).replace(/[\s\u2028\u2029]+/g, ' ').replace(/`/g, "'").slice(0, DETAIL_MAX);
    const text = detail ? `${planStopText(code)}\n\n\`${quoted}\`` : planStopText(code);
    await patch('stopped', stage, text);
    return { verdict: 'stop', code };
  };

  // 1. The planning switch, then the run's own state and its output.
  const refused = planRefusal(env, lane);
  // A paused or switched-off factory writes nothing, not even the reason. The sweep corrects the status later.
  if (refused) {
    console.error(`publish: ${refused.code} (${refused.reason})`);
    return { verdict: 'stop', code: refused.code };
  }
  if (run?.state === 'stop') {
    return stop(typeof run.code === 'string' && Object.hasOwn(PLAN_STOPS, run.code) ? run.code : 'MODEL_FAILED', run.detail);
  }
  if (output === undefined || output === null) return stop('MODEL_FAILED');

  // 2. The records are the ones the runner reads, and the output has the stage's shape.
  const mismatch = handoffDetail(stage, records, env);
  if (mismatch) return stop('BAD_HANDOFF', mismatch);
  const schemaText = readFileSync(new URL(`./schemas/${stage}.json`, import.meta.url), 'utf8');
  const errors = validate(JSON.parse(schemaText), output);
  if (errors.length) return stop('BAD_RESULT', schemaDetail(errors[0]));

  // 3. The live issue is open and still the one that was admitted.
  const issue = await gh.req('GET', `/repos/{repo}/issues/${intake.issue}`);
  if (issue?.state === 'closed' || inputHash(issue?.body, issue?.title) !== intake.issue_hash) return stop('ISSUE_CHANGED');

  // 4. The stage's own checks on the output. Each one names the repository paths it found missing.
  let checked;
  if (stage === 'research') checked = researchData(output, { exists: (path) => exists(workspace, path) });
  else if (stage === 'refine') checked = criteriaData(output, { criteria: intake.data.criteria });
  else checked = planData(output, { criteria: records.refine.data.criteria, caps: lane.caps });
  if (!checked.ok) return stop(checked.code, [].concat(checked.details).join(' '));
  const tooBig = stage === 'plan' && checked.data.too_big === true;
  const verdict = tooBig ? 'stop' : checked.verdict;

  // 5. Build the record, post it, and read the comment back: it must be the same record.
  const from = READS[stage].map((name) => ({ stage: name, sha: recordSha(records[name]) }));
  let record;
  let body;
  try {
    record = makeRecord({
      stage, issue: intake.issue, gen: intake.gen, run: runNo, base_sha: intake.base_sha, issue_hash: intake.issue_hash,
      from, verdict, data: checked.data,
    });
    body = renderRecord(record);
  } catch (e) {
    if (e instanceof RangeError) return stop('BAD_RESULT', e.message);
    throw e;
  }
  const answer = await gh.req('POST', `/repos/{repo}/issues/${intake.issue}/comments`, { body });
  const back = readRecord(answer?.body);
  if (!back || recordSha(back) !== recordSha(record)) return stop('BAD_RESULT', 'the posted comment does not read back as the record');

  // 6. The status comment moves on: the next stage, the plan's link, or a stop.
  const code = verdict === 'stop' && !tooBig ? 'PLAN_QUESTIONS' : null;
  if (verdict === 'stop') {
    await patch('stopped', stage, tooBig ? TOO_BIG : planStopText(code));
  } else if (stage === 'plan') {
    await patch('done', 'plan', undefined, answer.html_url);
  } else {
    await patch('running', NEXT[stage]);
  }

  // 7. The record is kept for the next step, exactly as the model's text was given.
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, `${stage}.json`), `${JSON.stringify(record, null, 2)}\n`);
  return { verdict, code };
}

/** publishRun, where a pause or a lane switched off during the write ends it with no further write. */
export const publishStage = (input) => orStop(() => publishRun(input), (stop) => {
  console.error(`publish: ${stop.message}`);
  return { verdict: 'stop', code: stop.code };
});

/**
 * recordsForPublish: the records the CLI publishes with. When a later record cannot be read, only the intake comes back,
 * so publishStage stops as BAD_HANDOFF on the issue. An unreadable intake throws.
 */
export function recordsForPublish(folder, stage) {
  const read = readRecords(folder, stage);
  const { records } = read.records ? read : readRecords(folder, 'research');
  if (!records) throw new TypeError(read.handoffError);
  return records;
}

/** The optional file, or null when it is missing or not JSON. */
const optionalJson = (path) => {
  try {
    return readJson(path);
  } catch {
    return null;
  }
};

/**
 * The run in the model folder: run.json, else the export's stop.json code as a stopped run, else null.
 * A refused export leaves only stop.json, so the issue gets the reason and not MODEL_FAILED.
 */
export function modelRun(folder) {
  const run = optionalJson(join(folder, 'run.json'));
  if (run !== null) return run;
  const code = optionalJson(join(folder, 'stop.json'))?.code;
  return typeof code === 'string' ? { state: 'stop', code } : null;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  (async () => {
    const a = args(process.argv.slice(2));
    const stage = a._[0];
    if (!a.records || !a.model || !a.out || !a.workspace) {
      throw new TypeError('usage: publish.mjs <stage> --records <folder> --model <folder> --out <folder> --workspace <folder>');
    }
    const env = process.env;
    const policy = loadPolicy(env);
    const records = recordsForPublish(a.records, stage);
    const raw = rawClient();
    const gh = codeClient(raw, 'plan', { issue: records.intake.issue });
    const status = latestPlanStatus(await gh.paged(`/repos/{repo}/issues/${records.intake.issue}/comments`), policy.botLogin);
    if (!status) throw new TypeError('no planning status comment is on the issue');
    const bound = gh.bind({ statusId: status.id });
    const outcome = await publishStage({
      gh: bound, stage, records, output: optionalJson(join(a.model, `${stage}.model.json`)), run: modelRun(a.model),
      statusId: status.id, workspace: a.workspace, outDir: a.out, lane: LANE, env, botLogin: policy.botLogin, runUrl: runUrlOf(),
    });
    setOutput('verdict', outcome.verdict);
    setOutput('code', outcome.code ?? '');
  })().catch((err) => {
    console.error(err?.message ?? err);
    process.exitCode = 1;
  });
}
