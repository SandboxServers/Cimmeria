// R4-52 (D-R4-27): the coder's last check. It works out from the changed files which crates to build, so the model
// never chooses the scope and never builds the whole workspace. It runs from the control copy, as the coder, inside the
// workspace. CI on the pull request stays the proof: this check only finds the common failures before the push.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gitPlain } from './tree.mjs';

const LIVE_SCRIPT = 'tools/test-live-db.sh';
/** Files that every crate depends on: the lint then covers the whole workspace. */
const WIDE = [/^Cargo\.(toml|lock)$/, /^crates\/workspace-hack\//];
/** Test output that lists failures only, so the result stays readable for the model. */
const QUIET = { NEXTEST_STATUS_LEVEL: 'fail', NEXTEST_FINAL_STATUS_LEVEL: 'fail' };

const posix = (path) => path.replace(/\\/g, '/');
const byName = (a, b) => (a < b ? -1 : 1);
const pick = (names) => names.flatMap((name) => ['-p', name]);

/** excludedCrates: the crate names of a `--exclude a --exclude b` list. */
export function excludedCrates(text = '') {
  return [...text.matchAll(/--exclude[ =](\S+)/g)].map((match) => match[1]);
}

/** liveDbCrates: the crate names of the script's LIVE_DB_CRATES=( ... ) block. */
export function liveDbCrates(script) {
  const block = script.match(/^LIVE_DB_CRATES=\(\r?\n([\s\S]*?)^\)/m);
  if (!block) throw new Error(`${LIVE_SCRIPT} has no LIVE_DB_CRATES block`);
  return block[1].split('\n').map((line) => line.trim()).filter((line) => line !== '' && !line.startsWith('#'));
}

/**
 * planCheck: the crates one change needs. `changed` holds the crates with a changed file, `dependents` every other crate
 * that uses one of them: through any chain of normal and build dependencies, plus the crates whose tests use one of
 * those. Markdown inside a crate counts as documentation. `wide` is true when a file every crate depends on changed.
 * `outside` holds the Rust files that belong to no crate of this workspace, such as the launcher's own workspace.
 * @param {{ paths: string[], metadata: object, excluded?: string[], live?: string[] }} input
 */
export function planCheck({ paths, metadata, excluded = [], live = [] }) {
  const root = `${posix(metadata.workspace_root)}/`;
  const folders = metadata.packages
    .map((pkg) => ({ name: pkg.name, folder: `${posix(dirname(pkg.manifest_path))}/`.slice(root.length) }))
    .sort((a, b) => b.folder.length - a.folder.length);
  const touched = new Set();
  for (const path of paths) {
    const owner = path.endsWith('.md') ? undefined : folders.find(({ folder }) => folder !== '' && path.startsWith(folder));
    if (owner) touched.add(owner.name);
  }
  const usedBy = (names, withDev) => metadata.packages
    .filter((pkg) => pkg.dependencies.some((dep) => names.has(dep.name) && (withDev || dep.kind !== 'dev')))
    .map((pkg) => pkg.name);
  const reached = new Set(touched);
  for (let size = -1; size !== reached.size;) {
    size = reached.size;
    for (const name of usedBy(reached, false)) reached.add(name);
  }
  for (const name of usedBy(new Set(reached), true)) reached.add(name);
  const built = (name) => !excluded.includes(name);
  return {
    changed: [...touched].filter(built).sort(byName),
    dependents: [...reached].filter((name) => built(name) && !touched.has(name)).sort(byName),
    notBuilt: [...touched].filter((name) => !built(name)).sort(byName),
    live: live.filter((name) => touched.has(name) && built(name)),
    wide: paths.some((path) => WIDE.some((re) => re.test(path))),
    seeds: paths.some((path) => path.startsWith('db/')),
    outside: paths.filter((path) => /(\.rs|\/Cargo\.toml)$/.test(path) && !folders.some(({ folder }) => folder !== '' && path.startsWith(folder))),
  };
}

/** checkSteps: the commands of a plan, in order. A step with `database` gets DATABASE_URL; every other step runs without it. */
export function checkSteps(plan, excluded = []) {
  const { changed, dependents, live, wide } = plan;
  if (changed.length === 0 && plan.notBuilt.length === 0 && !wide) return [];
  const steps = [{ name: 'format', cmd: 'cargo', args: ['fmt', '--all'] }];
  const lint = (scope) => ['clippy', ...scope, '--all-targets', '--', '-D', 'warnings'];
  if (wide) steps.push({ name: 'lint the workspace', cmd: 'cargo', args: lint(['--workspace', ...excluded.flatMap((name) => ['--exclude', name])]) });
  else if (changed.length > 0) steps.push({ name: `lint ${changed.length} changed and ${dependents.length} dependent crates`, cmd: 'cargo', args: lint(pick([...changed, ...dependents])) });
  if (changed.length > 0) steps.push({ name: `test ${changed.join(', ')}`, cmd: 'cargo', args: ['nextest', 'run', '--profile=ci', '--no-tests=pass', ...pick(changed)] });
  if (live.length > 0) {
    steps.push({
      name: `live-DB tests of ${live.join(', ')}`,
      cmd: 'bash',
      args: [LIVE_SCRIPT, '--db-only', '--skip-slow', ...live.flatMap((name) => ['--crate', name]), '--no-tests=pass'],
      database: true,
    });
  }
  return steps;
}

/** changedPaths: every path of the working tree that differs from the base commit, new files included. */
export function changedPaths(workspace) {
  const list = (args) => gitPlain(workspace, args).split('\0').filter((path) => path !== '');
  return [...new Set([
    ...list(['diff', '--name-only', '--no-renames', '-z', 'HEAD']),
    ...list(['ls-files', '--others', '--exclude-standard', '-z']),
  ])];
}

/** readMetadata: the workspace's crate graph. `--no-deps` reads the manifests only, so it needs no network and builds nothing. */
function readMetadata(workspace, env) {
  const run = spawnSync('cargo', ['metadata', '--no-deps', '--offline', '--format-version', '1'], {
    cwd: workspace, env, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024,
  });
  if (run.status !== 0) throw new Error(`cargo metadata failed: ${run.stderr ?? run.error?.message ?? ''}`);
  return JSON.parse(run.stdout);
}

/** runStep: one command with its output passed through; true when it exits 0. */
const runStep = (step, workspace, env) => spawnSync(step.cmd, step.args, { cwd: workspace, env, stdio: 'inherit' }).status === 0;

/**
 * runCheck: plans the check, prints the plan, runs the steps until one fails, and prints one result line a step.
 * Returns true when every step passed. `io` replaces git, cargo and the printer in the tests.
 */
export function runCheck({ workspace, env = process.env, io = {} }) {
  const { paths = changedPaths, metadata = readMetadata, step: run = runStep, log = console.log } = io;
  const excluded = excludedCrates(env.WORKSPACE_EXCLUDES);
  let plan;
  try {
    const live = liveDbCrates(readFileSync(join(workspace, LIVE_SCRIPT), 'utf8'));
    plan = planCheck({ paths: paths(workspace), metadata: metadata(workspace, env), excluded, live });
  } catch (error) {
    log(`check result: FAILED: could not plan the check: ${error.message}`);
    return false;
  }
  const steps = checkSteps(plan, excluded);
  const results = [];
  if (steps.length === 0) results.push('no crate of this workspace changed: nothing to build');
  if (plan.notBuilt.length > 0) results.push(`not built here: ${plan.notBuilt.join(', ')} (this runner cannot build them; say so in the result)`);
  if (plan.outside.length > 0) results.push(`not checked here, outside this workspace: ${plan.outside.join(', ')}`);
  if (plan.seeds) results.push('db/ changed: run the live-DB test that covers it, by name; CI runs them all');
  let ok = true;
  for (const step of steps) {
    if (!ok) {
      results.push(`not run: ${step.name}`);
      continue;
    }
    const { DATABASE_URL: url, ...rest } = { ...env, ...QUIET };
    const stepEnv = step.database && url !== undefined ? { ...rest, DATABASE_URL: url } : rest;
    log(`check: ${step.cmd} ${step.args.join(' ')}`);
    const start = Date.now();
    ok = run(step, workspace, stepEnv);
    results.push(`${ok ? 'ok' : 'FAILED'}: ${step.name} (${Math.round((Date.now() - start) / 1000)} s)`);
  }
  for (const line of results) log(`check result: ${line}`);
  return ok;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = runCheck({ workspace: process.cwd() }) ? 0 : 1;
}
