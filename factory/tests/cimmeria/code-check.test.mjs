// The coder's last check (R4-52): which crates a change needs, the commands it runs and the environment each one gets.
// Offline: the crate graph is made up, and git, cargo and the printer are replaced, so no process starts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkSteps, excludedCrates, liveDbCrates, planCheck, runCheck } from '../../cimmeria/code/check.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');

/** One crate of the made-up graph. A dependency written `dev:name` is a dev-dependency. */
const crate = (name, folder, deps = []) => ({
  name,
  manifest_path: `/w/${folder}/Cargo.toml`,
  dependencies: deps.map((dep) => (dep.startsWith('dev:') ? { name: dep.slice(4), kind: 'dev' } : { name: dep, kind: null })),
});
// base <- mid <- top, tests-mid uses mid in its tests only, over uses tests-mid, app is excluded, inner sits inside base.
const GRAPH = {
  workspace_root: '/w',
  packages: [
    crate('base', 'crates/base'),
    crate('inner', 'crates/base/inner'),
    crate('mid', 'crates/mid', ['base', 'serde']),
    crate('top', 'crates/top', ['mid']),
    crate('tests-mid', 'crates/tests-mid', ['dev:mid']),
    crate('over', 'crates/over', ['tests-mid']),
    crate('app', 'src-app', ['base']),
  ],
};
const plan = (paths, extra = {}) => planCheck({ paths, metadata: GRAPH, excluded: ['app'], live: ['mid', 'top'], ...extra });
const EXCLUDES = '--exclude app';

/** Runs the check with replaced git, cargo and printer. `fails` names the step command text that exits non-zero. */
function run(paths, { fails = null } = {}) {
  const calls = [];
  const lines = [];
  const ok = runCheck({
    workspace: root,
    env: { WORKSPACE_EXCLUDES: EXCLUDES, DATABASE_URL: 'postgres://example', PATH: 'p' },
    io: {
      paths: () => paths,
      metadata: () => GRAPH,
      step: (step, workspace, env) => {
        const text = `${step.cmd} ${step.args.join(' ')}`;
        calls.push({ text, env });
        return fails === null || !text.includes(fails);
      },
      log: (line) => lines.push(line),
    },
  });
  return { ok, calls, lines };
}

test('a changed crate brings every crate above it, and one level of crates that only test with it', () => {
  const got = plan(['crates/base/src/lib.rs']);
  assert.deepEqual(got.changed, ['base']);
  assert.deepEqual(got.dependents, ['mid', 'tests-mid', 'top']);
});

test('a crate nothing uses brings no other crate', () => {
  const got = plan(['crates/top/src/lib.rs', 'crates/top/tests/it.rs']);
  assert.deepEqual(got.changed, ['top']);
  assert.deepEqual(got.dependents, []);
});

test('a file belongs to the innermost crate folder', () => {
  assert.deepEqual(plan(['crates/base/inner/src/lib.rs']).changed, ['inner']);
});

test('an excluded crate is reported and never built', () => {
  const got = plan(['src-app/src/main.rs']);
  assert.deepEqual(got.changed, []);
  assert.deepEqual(got.notBuilt, ['app']);
  assert.deepEqual(checkSteps(got).map((step) => step.name), ['format']);
});

test('documents, seeds and tools build nothing', () => {
  const { ok, calls, lines } = run(['docs/a.md', 'db/resources/a.sql', 'tools/a.py', 'crates/base/README.md']);
  assert.equal(ok, true);
  assert.deepEqual(calls, []);
  assert.ok(lines.includes('check result: no crate of this workspace changed: nothing to build'));
  assert.ok(lines.some((line) => line.includes('db/ changed: run the live-DB test')));
});

test('a Rust file outside the workspace is named, not passed over', () => {
  const { calls, lines } = run(['crates/launcher/shell/src/main.rs']);
  assert.deepEqual(calls, []);
  assert.ok(lines.some((line) => line.includes('outside this workspace: crates/launcher/shell/src/main.rs')));
});

test('only a root manifest, the lock file or the workspace-hack crate widens the lint, and never the tests', () => {
  for (const path of ['Cargo.toml', 'Cargo.lock', 'crates/workspace-hack/Cargo.toml']) {
    const got = plan([path, 'crates/top/src/lib.rs']);
    assert.equal(got.wide, true, path);
    const text = checkSteps(got, ['app']).map((step) => step.args.join(' '));
    assert.ok(text.includes('clippy --workspace --exclude app --all-targets -- -D warnings'), path);
    assert.ok(text.includes('nextest run --profile=ci --no-tests=pass -p top'), path);
  }
  assert.equal(plan(['crates/base/Cargo.toml', 'crates/base/build.rs']).wide, false);
});

test('the steps lint the changed and dependent crates, and test only the changed ones', () => {
  const { ok, calls } = run(['crates/mid/src/lib.rs']);
  assert.equal(ok, true);
  assert.deepEqual(calls.map((call) => call.text), [
    'cargo fmt --all',
    'cargo clippy -p mid -p tests-mid -p top --all-targets -- -D warnings',
    'cargo nextest run --profile=ci --no-tests=pass -p mid',
  ]);
  for (const call of calls) assert.doesNotMatch(call.text, /--workspace/);
});

test('the live-DB step names only changed crates of the live list and is the only step with DATABASE_URL', () => {
  const step = checkSteps(plan(['crates/mid/src/lib.rs'])).at(-1);
  assert.equal(`${step.cmd} ${step.args.join(' ')}`, 'bash tools/test-live-db.sh --db-only --skip-slow --crate mid --no-tests=pass');
  const graph = { workspace_root: '/w', packages: [crate('cimmeria-names', 'crates/names')] };
  const envs = [];
  runCheck({
    workspace: root,
    env: { DATABASE_URL: 'postgres://example' },
    io: {
      paths: () => ['crates/names/src/lib.rs'], metadata: () => graph, log: () => {},
      step: (one, workspace, env) => { envs.push([one.cmd, env.DATABASE_URL]); return true; },
    },
  });
  assert.deepEqual(envs, [['cargo', undefined], ['cargo', undefined], ['cargo', undefined], ['bash', 'postgres://example']]);
});

test('the first failed step stops the run, and the result lines say what did not run', () => {
  const { ok, calls, lines } = run(['crates/mid/src/lib.rs'], { fails: 'clippy' });
  assert.equal(ok, false);
  assert.equal(calls.length, 2);
  assert.ok(lines.some((line) => line.startsWith('check result: FAILED: lint 1 changed and 2 dependent crates')));
  assert.ok(lines.includes('check result: not run: test mid'));
});

test('the exclude list and the live-DB list are read from their own sources', () => {
  assert.deepEqual(excludedCrates('--exclude a --exclude b'), ['a', 'b']);
  assert.deepEqual(excludedCrates(undefined), []);
  const live = liveDbCrates(readFileSync(resolve(root, 'tools/test-live-db.sh'), 'utf8'));
  assert.ok(live.includes('cimmeria-names'));
  assert.ok(live.every((name) => /^cimmeria-[a-z-]+$/.test(name)));
  assert.throws(() => liveDbCrates('nothing'), /no LIVE_DB_CRATES block/);
});
