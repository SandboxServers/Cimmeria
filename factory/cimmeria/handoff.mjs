// The inference handoff check (FW-02): the directory `run` leaves in out/ for the effects job. The effects job reads it
// before anything it holds is acted on, so it must hold only the files `run` writes, each small, schema-valid and free
// of credentials. Run it as `node factory/cimmeria/handoff.mjs <dir> <agent>`.
import { readdirSync, lstatSync, readFileSync, existsSync, statSync, realpathSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validate, readyErrors } from '../lib/validate.mjs';

// The files `cmdRun` (factory/commands/run.mjs) writes into the directory of its --out file, from the line numbers
// it writes them on: wake.json (126), pins.json (127, 203), perf.json (34, 42, 53; perf-sentinel only), stop.json (146),
// result.json (153, 219, 405; the --out name, default result.json), run-end.json (332), run.json (142; also merged by
// mergeRunJson in commands/shared.mjs).
export const HANDOFF_FILES = ['result.json', 'run.json', 'wake.json', 'pins.json', 'stop.json', 'run-end.json', 'perf.json'];

/** The largest file the handoff may hold, in bytes. */
export const HANDOFF_MAX_BYTES = 1048576;

/** Credential shapes that must never reach the handoff. An error names the index of the pattern, never the text it matched. */
export const CREDENTIAL_PATTERNS = [
  /sk-ant-[A-Za-z0-9_-]{8,}/,
  /gh[pousr]_[A-Za-z0-9]{20,}/,
  /github_pat_[A-Za-z0-9_]{20,}/,
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
];

const TRIAGE_SCHEMA = new URL('../schemas/triage.json', import.meta.url);

/**
 * checkHandoff: the handoff in `dir` for `agent`, or every reason it fails. Only the top level of `dir` is read; a
 * subdirectory, a symlink or an unknown name is an error. Either `result.json` must parse and pass the agent's schema,
 * or (a stop before the model, D-FW24) `stop.json` must be a JSON object with a non-empty string `reason` and
 * `result.json` must be absent. Both present, or neither, is an error.
 * @returns {{ ok: true, result: object } | { ok: true, stop: object } | { ok: false, errors: string[] }}
 */
export function checkHandoff(dir, agent) {
  const errors = [];
  if (agent !== 'triage') errors.push(`unsupported agent ${JSON.stringify(String(agent))}: only triage has a handoff check`);
  if (!existsSync(dir) || !statSync(dir).isDirectory()) return { ok: false, errors: [...errors, `${dir}: handoff directory does not exist`] };
  const names = new Set();
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const st = lstatSync(join(dir, e.name));
    if (st.isSymbolicLink()) { errors.push(`${e.name}: symbolic link is not allowed`); continue; }
    if (!st.isFile()) { errors.push(`${e.name}: directory or special entry is not allowed`); continue; }
    if (!HANDOFF_FILES.includes(e.name)) { errors.push(`${e.name}: unknown file name`); continue; }
    if (st.size > HANDOFF_MAX_BYTES) { errors.push(`${e.name}: larger than ${HANDOFF_MAX_BYTES} bytes`); continue; }
    names.add(e.name);
    const text = readFileSync(join(dir, e.name), 'utf8');
    CREDENTIAL_PATTERNS.forEach((re, i) => { if (re.test(text)) errors.push(`${e.name}: matches credential pattern ${i}`); });
  }
  const hasResult = names.has('result.json');
  const hasStop = names.has('stop.json');
  if (hasResult && hasStop) errors.push('result.json and stop.json: both present');
  if (!hasResult && !hasStop) errors.push('result.json: missing');
  let result;
  if (hasResult) {
    try { result = JSON.parse(readFileSync(join(dir, 'result.json'), 'utf8')); }
    catch { errors.push('result.json: not valid JSON'); }
    if (result !== undefined) {
      const schema = JSON.parse(readFileSync(TRIAGE_SCHEMA, 'utf8'));
      for (const err of [...validate(schema, result), ...readyErrors(agent, result)]) errors.push(`result.json ${err}`);
    }
  }
  let stop;
  if (hasStop && !hasResult) {
    try { stop = JSON.parse(readFileSync(join(dir, 'stop.json'), 'utf8')); }
    catch { errors.push('stop.json: not valid JSON'); }
    if (stop !== undefined && !hasStopReason(stop)) errors.push('stop.json: no string reason');
  }
  if (errors.length) return { ok: false, errors };
  return hasResult ? { ok: true, result } : { ok: true, stop };
}

/** True when a parsed stop.json is an object with a non-empty string `reason`. */
function hasStopReason(stop) {
  return stop !== null && typeof stop === 'object' && !Array.isArray(stop) && typeof stop.reason === 'string' && stop.reason !== '';
}

if (process.argv[1] && realpathSync(resolve(process.argv[1])) === realpathSync(fileURLToPath(import.meta.url))) {
  const r = checkHandoff(process.argv[2], process.argv[3]);
  if (r.ok) { console.log('handoff ok'); process.exit(0); }
  for (const e of r.errors) console.error(e);
  process.exit(1);
}
