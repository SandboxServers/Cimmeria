// The scorecard report's outputs: markdown for stdout, a workflow summary or an artifact, and JSON. Missing inputs
// (no load file, no summary file) are reported in the output, never as a failure.
import { readFileSync, appendFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve, relative, isAbsolute, sep } from 'node:path';
import { spawnSync } from 'node:child_process';
import { aggregate } from './scorecard-gh.mjs';
import { renderReport } from './scorecard.mjs';
import { lifecycle, renderMetrics, parseLoad } from './metrics.mjs';

export const REPORT_FILES = { md: 'factory-metrics.md', json: 'factory-metrics.json' };
export const DEFAULT_LOAD_CSV = 'C:\\actions-runner\\metrics\\load.csv';

/** The load file: --load, else $CIM_RUNNER_LOAD_CSV, else the runner's default path. */
export function loadPath(flag, env = process.env) {
  return typeof flag === 'string' && flag !== '' ? flag : (env.CIM_RUNNER_LOAD_CSV || DEFAULT_LOAD_CSV);
}

/** The parsed load file. A missing or unreadable file parses as "missing", an empty one as "empty". */
export function readLoad(path, read = (p) => readFileSync(p, 'utf8')) {
  let text = null;
  try { text = read(path); } catch { text = null; }
  return parseLoad(text);
}

/** Both outputs for a set of items: the markdown report (renderReport, then the lifecycle sections) and the JSON. */
export function reportOutputs(items, { load = null } = {}) {
  const agg = aggregate(items);
  const m = lifecycle(items, { load });
  return {
    md: `${renderReport(agg)}\n${renderMetrics(m)}`,
    json: JSON.stringify({ ...agg, lifecycle: m }, null, 2),
  };
}

/** Whether a path is inside the repository root. */
export function insideRepo(path, root) {
  const r = relative(resolve(root), resolve(path));
  return r === '' || (r !== '..' && !r.startsWith(`..${sep}`) && !isAbsolute(r));
}

/** `git check-ignore` for a path, as a predicate. */
export function ignoredIn(root) {
  return (path) => spawnSync('git', ['check-ignore', '-q', '--', path], { cwd: root, encoding: 'utf8' }).status === 0;
}

/**
 * Write exactly the two report files into `dir`. A directory inside the repository is refused unless both files
 * are git-ignored, so a report can never show up as a change to commit.
 */
export function writeReportFiles(dir, outputs, { root, isIgnored }) {
  const target = resolve(dir);
  const md = join(target, REPORT_FILES.md);
  const json = join(target, REPORT_FILES.json);
  if (insideRepo(target, root) && !(isIgnored(md) && isIgnored(json))) {
    throw new Error(`--out ${dir} is inside the repository and not git-ignored: choose a directory outside it, or add it to .gitignore`);
  }
  mkdirSync(target, { recursive: true });
  writeFileSync(md, outputs.md);
  writeFileSync(json, outputs.json);
  return [md, json];
}

/** Append markdown to the workflow summary. False when GITHUB_STEP_SUMMARY is unset: nothing is written then. */
export function appendSummary(md, env = process.env) {
  if (!env.GITHUB_STEP_SUMMARY) return false;
  appendFileSync(env.GITHUB_STEP_SUMMARY, `${md}\n`);
  return true;
}
