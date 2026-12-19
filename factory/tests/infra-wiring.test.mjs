// Workflow wiring and script guarantees for the runner check (#93): Stage 0 runs before checkout, the preflight runs
// before any model call, compile or package step, a corrupt checkout is cleaned, re-checked and only then deleted, and
// the scripts never start or kill anything they should not.

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { DISK_FLOOR_WORKSPACE_GB, PROBE_TIMEOUT_S, PREFLIGHT_BUDGET_S, PREFLIGHT_KILL_S } from '../lib/config.mjs';
import { runnerSlot } from '../lib/infra.mjs';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const idx = (text, needle) => { const i = text.indexOf(needle); assert.ok(i >= 0, `missing: ${needle}`); return i; };
const code = (text) => text.split('\n').filter((l) => !l.trim().startsWith('#')).join('\n');

// The job slices the tests read. Each starts at its job key and ends before the next job.
const agentWindows = () => { const wf = read('.github/workflows/factory.yml'); return wf.slice(wf.indexOf('  agent-windows:'), wf.indexOf('  republish:')); };
const ciUnreal = () => { const wf = read('.github/workflows/factory-ci.yml'); return wf.slice(wf.indexOf('  unreal:'), wf.indexOf('  report-failure:')); };
const releasePackage = () => read('.github/workflows/release.yml');

test('Stage 0 runs before checkout in every self-hosted job (agent-windows, CI unreal, release package)', { skip: 'R3: reads .github/workflows/factory*.yml and plugin scripts' }, () => {
  for (const [name, job] of [['agent-windows', agentWindows()], ['CI unreal', ciUnreal()], ['release package', releasePackage()]]) {
    const stage0 = idx(job, 'Stage 0 runner check');
    const checkout = idx(job, 'actions/checkout@v4');
    assert.ok(stage0 < checkout, `${name}: Stage 0 must come before actions/checkout`);
    const s0 = job.slice(stage0, checkout);
    assert.match(s0, /\$floorGb = 40|-ge 40/, `${name}: Stage 0 checks the 40 GB disk floor`);
    assert.match(s0, /-gt 5/, `${name}: Stage 0 keeps its 5 s budget`);
    assert.match(s0, /exit 2/, `${name}: Stage 0 fails with exit 2`);
    assert.doesNotMatch(s0, /scripts\//, `${name}: Stage 0 runs no repository file`);
  }
});

test('agent-windows runs the preflight through run-preflight.ps1 before the lore sync, the model call and Mark start', { skip: 'R3: reads .github/workflows/factory*.yml and plugin scripts' }, () => {
  const win = agentWindows();
  const p = idx(win, 'run-preflight.ps1');
  assert.ok(p < idx(win, 'Run agent (read-only token)'));
  assert.ok(p < idx(win, 'scripts/lore/sync-content.ps1'));
  assert.ok(p < idx(win, 'Mark start'));
  assert.ok(idx(win, 'actions/checkout@v4') < p, 'the preflight runs after checkout');
});

test('agent-windows passes the editor flag only to editor jobs (content-builder, verify, perf-sentinel)', { skip: 'R3: reads .github/workflows/factory*.yml and plugin scripts' }, () => {
  const win = agentWindows();
  assert.match(win, /EDITOR_JOB: \$\{\{ contains\(fromJSON\('\["content-builder","verify","perf-sentinel"\]'\), matrix\.wake\.agent\) \}\}/);
  assert.match(win, /if \(\$env:EDITOR_JOB -eq 'true'\) \{ \$p\.EditorJob = \$true \}/);
});

test('a corrupt checkout is cleaned, re-checked, and deleted last only if it is still corrupt', { skip: 'R3: reads .github/workflows/factory*.yml and plugin scripts' }, () => {
  const win = agentWindows();
  const clean = idx(win, 'Clean a corrupt checkout');
  const recheck = idx(win, 'Re-check after the clean');
  const classify = idx(win, 'Classify a failed preflight');
  const del = idx(win, 'Delete a checkout that stayed corrupt');
  assert.ok(clean < recheck, 'clean before re-check');
  assert.ok(recheck < classify, 're-check before classification');
  assert.ok(win.indexOf('Re-check after the clean') < del && classify < del, 'the delete runs after the classification and the artifacts');
  const deleteStep = win.slice(del, win.indexOf('\n  # Human-only', del));
  assert.match(deleteStep, /steps\.preflight\.outcome == 'failure' && steps\.recheck\.outcome == 'failure'/);
  assert.match(deleteStep, /-Delete/);
  assert.ok(win.lastIndexOf('actions/upload-artifact@v4', del) >= 0, 'artifacts upload before the delete');
});

test('a re-check that passes after the clean goes on on the same runner: no classification, and it is stamped cleaned', { skip: 'R3: reads .github/workflows/factory*.yml and plugin scripts' }, () => {
  const win = agentWindows();
  const classify = win.slice(idx(win, 'Classify a failed preflight'), idx(win, 'Record a healthy runner'));
  assert.match(classify, /steps\.preflight\.outcome == 'failure' && steps\.recheck\.outcome != 'success'/);
  const cleaned = win.slice(idx(win, 'Record a runner that passed after the clean'), idx(win, 'Lore content'));
  assert.match(cleaned, /steps\.preflight\.outcome == 'failure' && steps\.recheck\.outcome == 'success'/);
  assert.match(cleaned, /preflight-recheck\.txt/);
  assert.match(cleaned, /--cleaned-from/);
  assert.match(cleaned, /CLEAN_OUTCOME: \$\{\{ steps\.clean\.outcome \}\}/);
  assert.ok(idx(win, 'Record a runner that passed after the clean') < idx(win, 'Lore content'), 'recorded before the Lore sync and the model call');
});

test('the infra CLI stamps a pass after a clean as recovery cleaned only for a workspace_corrupt first failure', () => {
  const dir = mkdtempSync(join(tmpdir(), 'infra-clean-'));
  const cli = fileURLToPath(new URL('../cli.mjs', import.meta.url));
  const first = join(dir, 'first.txt');
  writeFileSync(first, 'CHECK workspace ok\nCHECK git fail fatal: not a git repository\n{"ok":false}\nREASON: git\n');
  const again = join(dir, 'again.txt');
  writeFileSync(again, 'CHECK git ok\n{"ok":true}\nREASON: healthy\n');
  const diskFirst = join(dir, 'disk.txt');
  writeFileSync(diskFirst, 'CHECK disk fail 1 GB free\n{"ok":false}\nREASON: disk\n');
  const a = spawnSync('node', ['--import', new URL('./setup.mjs', import.meta.url).href, cli, 'infra', '--text', again, '--cleaned-from', first, '--out', join(dir, 'a'), '--runner', 'editor-5', '--attempt', '1'], { encoding: 'utf8' });
  assert.equal(a.status, 0);
  assert.equal(JSON.parse(readFileSync(join(dir, 'a', 'runner.json'), 'utf8')).recovery, 'cleaned');
  const b = spawnSync('node', ['--import', new URL('./setup.mjs', import.meta.url).href, cli, 'infra', '--text', again, '--cleaned-from', diskFirst, '--out', join(dir, 'b'), '--runner', 'editor-5'], { encoding: 'utf8' });
  assert.equal(b.status, 0);
  assert.equal(JSON.parse(readFileSync(join(dir, 'b', 'runner.json'), 'utf8')).recovery, null);
  assert.throws(() => readFileSync(join(dir, 'a', 'infra.json')), 'a pass after the clean writes no infra.json, so nothing retries');
});

test('the CI unreal job runs the preflight before any compile and exposes the Stage 0 or preflight failure as one output', { skip: 'R3: reads .github/workflows/factory*.yml and plugin scripts' }, () => {
  const ci = ciUnreal();
  assert.ok(idx(ci, 'run-preflight.ps1') < idx(ci, 'scripts/unreal/build.ps1'));
  assert.match(ci, /infra: \$\{\{ steps\.stage0\.outputs\.infra \|\| steps\.infra\.outputs\.infra \}\}/);
});

test('the CI unreal job probes the Lore dependency first, and a waiting PR skips the preflight (the wait is the probe\'s)', { skip: 'R3: reads .github/workflows/factory*.yml and plugin scripts' }, () => {
  const ci = ciUnreal();
  const dep = idx(ci, '- id: dep');
  const pre = idx(ci, 'id: preflight');
  assert.ok(dep < pre, 'the dependency probe runs before the preflight');
  const preStep = ci.slice(pre, idx(ci, 'Classify a failed preflight'));
  assert.match(preStep, /if: steps\.dep\.outputs\.waiting != 'true'/, 'a waiting PR does not run the preflight');
  assert.ok(idx(ci, 'Waiting on a dependency') < pre, 'the waiting notice is part of the probe\'s path');
  assert.ok(pre < idx(ci, 'Lore content'), 'the preflight still runs before the Lore sync and any compile');
});

test('the release job runs the preflight before packaging', { skip: 'R3: reads .github/workflows/factory*.yml and plugin scripts' }, () => {
  const wf = releasePackage();
  assert.ok(idx(wf, 'run-preflight.ps1') < idx(wf, 'scripts/unreal/package.ps1'));
});

test('CI does not send build.failed when the runner failed its preflight, but a real harness failure still does', { skip: 'R3: reads .github/workflows/factory*.yml and plugin scripts' }, () => {
  const wf = read('.github/workflows/factory-ci.yml');
  const report = wf.slice(wf.indexOf('  report-failure:'));
  const ifLine = /^\s+if: (.*)$/m.exec(report.slice(report.indexOf('name: Dispatch build.failed')))[1];
  // The harness job runs on ubuntu, in parallel with unreal: its failure is never hidden by an unreal infra flag.
  assert.match(ifLine, /needs\.harness\.result == 'failure' \|\| \(/);
  assert.match(ifLine, /needs\.unreal\.outputs\.infra != 'true'/);
  assert.match(ifLine, /steps\.classify\.outputs\.infra != 'true'/);
  assert.ok(ifLine.indexOf("needs.harness.result == 'failure'") < ifLine.indexOf("needs.unreal.outputs.infra"), 'the harness alternative is not behind the unreal gate');
});

test('runnerSlot resolves --slot, then CIM_RUNNER_SLOT, then CIM_MCP_PORT - 8000, and is null otherwise', () => {
  assert.equal(runnerSlot('3', { CIM_RUNNER_SLOT: '2', CIM_MCP_PORT: '8004' }), '3', 'the flag wins');
  assert.equal(runnerSlot(undefined, { CIM_RUNNER_SLOT: '2', CIM_MCP_PORT: '8004' }), '2', 'the runner env is next');
  assert.equal(runnerSlot(undefined, { CIM_MCP_PORT: '8002' }), '2', 'a runner registered before CIM_RUNNER_SLOT existed');
  assert.equal(runnerSlot(undefined, { CIM_MCP_PORT: '8000' }), '0', 'the workstation editor port is slot 0');
  assert.equal(runnerSlot(undefined, {}), null, 'a build runner with no editor port has no slot');
  assert.equal(runnerSlot(undefined, { CIM_MCP_PORT: 'nope' }), null);
  assert.equal(runnerSlot(true, {}), null, 'a bare --slot with no value is not a slot');
});

test('the infra CLI resolves the slot from the runner env, so a failed preflight and a healthy stamp both record it', () => {
  const dir = mkdtempSync(join(tmpdir(), 'infra-slot-'));
  const bad = join(dir, 'bad.txt');
  writeFileSync(bad, 'CHECK git fail fatal: not a git repository\n{"ok":false}\n');
  const good = join(dir, 'good.txt');
  writeFileSync(good, 'CHECK git ok\n{"ok":true}\n');
  const cli = fileURLToPath(new URL('../cli.mjs', import.meta.url));
  const env = { ...process.env, CIM_MCP_PORT: '8002' };
  delete env.CIM_RUNNER_SLOT;
  spawnSync('node', ['--import', new URL('./setup.mjs', import.meta.url).href, cli, 'infra', '--text', bad, '--out', join(dir, 'f'), '--runner', 'editor-2'], { encoding: 'utf8', env });
  assert.equal(JSON.parse(readFileSync(join(dir, 'f', 'infra.json'), 'utf8')).slot, '2');
  spawnSync('node', ['--import', new URL('./setup.mjs', import.meta.url).href, cli, 'infra', '--text', good, '--out', join(dir, 'h'), '--runner', 'editor-2'], { encoding: 'utf8', env });
  assert.equal(JSON.parse(readFileSync(join(dir, 'h', 'runner.json'), 'utf8')).slot, '2');
  const envRunner = { ...env, CIM_RUNNER_SLOT: '5' };
  spawnSync('node', ['--import', new URL('./setup.mjs', import.meta.url).href, cli, 'infra', '--text', good, '--out', join(dir, 'e'), '--runner', 'editor-5'], { encoding: 'utf8', env: envRunner });
  assert.equal(JSON.parse(readFileSync(join(dir, 'e', 'runner.json'), 'utf8')).slot, '5', 'CIM_RUNNER_SLOT beats the port');
});

test('register-runner.ps1 writes CIM_RUNNER_SLOT next to CIM_MCP_PORT for an editor runner', { skip: 'R3: reads .github/workflows/factory*.yml and plugin scripts' }, () => {
  const ps = read('scripts/setup/register-runner.ps1');
  assert.match(ps, /CIM_MCP_PORT=\$\(8000 \+ \$Slot\)/);
  assert.match(ps, /CIM_RUNNER_SLOT=\$Slot/);
});

test('the editor we started is stopped only after Mark start, so a job that failed earlier never stops one', { skip: 'R3: reads .github/workflows/factory*.yml and plugin scripts' }, () => {
  const win = agentWindows();
  const stop = win.slice(idx(win, 'Stop the editor we started'), idx(win, 'Collect binary assets for Lore'));
  assert.match(stop, /steps\.start\.outcome == 'success'/);
});

test('preflight.ps1 is read-only: it never starts, stops, kills or deletes anything', { skip: 'R3: reads .github/workflows/factory*.yml and plugin scripts' }, () => {
  const ps = code(read('scripts/setup/preflight.ps1'));
  for (const bad of [
    /Start-Process/i,
    /Stop-Process/i,
    /\bkill\b/i,
    /\.Kill\(/,
    /git\s+(clean|reset|checkout|gc)\b/i,
    /ensure-mcp\.ps1\s+(?!-Probe)/i,
    /&\s*["']?[^\n]*UnrealEditor(-Cmd)?\.exe/i,
  ]) {
    assert.doesNotMatch(ps, bad);
  }
  assert.match(ps, /exit 2/);
  assert.match(ps, /REASON:/);
});

test('only the run-preflight wrapper stops a process, and only at its hang limit', { skip: 'R3: reads .github/workflows/factory*.yml and plugin scripts' }, () => {
  const wrapper = code(read('scripts/setup/run-preflight.ps1'));
  assert.match(wrapper, /\.Kill\(\$true\)/);
  assert.match(wrapper, /WaitForExit\(\$HangSeconds \* 1000\)/);
  assert.match(wrapper, /\[int\]\$HangSeconds = 60/);
});

test('clean-workspace.ps1 uses git clean -ffdx with the Lore binary excludes and refuses Lore and non-_work deletes', { skip: 'R3: reads .github/workflows/factory*.yml and plugin scripts' }, () => {
  const cw = code(read('scripts/setup/clean-workspace.ps1'));
  assert.match(cw, /git -C \$root clean -ffdx -e '\*\.uasset' -e '\*\.umap'/);
  assert.doesNotMatch(cw, /clean -ffd\b(?!x)/);
  assert.match(cw, /\.lore/);
  assert.match(cw, /CIM_LORE_WORKSPACE/);
  assert.match(cw, /'_work'/);
  assert.match(cw, /\[switch\]\$Delete/);
});

test('clean-workspace.ps1 does nothing when the preflight text shows no corrupt workspace or git check', { skip: 'R3: reads .github/workflows/factory*.yml and plugin scripts' }, () => {
  const dir = mkdtempSync(join(tmpdir(), 'clean-ws-'));
  const text = join(dir, 'pre.txt');
  writeFileSync(text, 'CHECK disk fail 1 GB free\nREASON: disk failed: 1 GB free\n');
  const script = fileURLToPath(new URL('../scripts/setup/clean-workspace.ps1', import.meta.url));
  const pwsh = spawnSync('pwsh', ['-NoProfile', '-File', script, '-WorkRoot', dir, '-PreflightText', text], { encoding: 'utf8' });
  if (pwsh.error) return; // pwsh is not on this machine; the static checks above still hold.
  assert.equal(pwsh.status, 0);
  assert.match(pwsh.stdout, /nothing to clean/);
});

test('the infra CLI exits 2 and writes infra.json for a failed preflight, and writes runner.json when healthy', () => {
  const dir = mkdtempSync(join(tmpdir(), 'infra-cli-'));
  const bad = join(dir, 'bad.txt');
  writeFileSync(bad, 'CHECK workspace ok\nCHECK git fail fatal: not a git repository\n{"ok":false}\nREASON: git\n');
  const good = join(dir, 'good.txt');
  writeFileSync(good, 'CHECK git ok\n{"ok":true}\nREASON: healthy\n');
  const cli = fileURLToPath(new URL('../cli.mjs', import.meta.url));
  const r1 = spawnSync('node', ['--import', new URL('./setup.mjs', import.meta.url).href, cli, 'infra', '--text', bad, '--out', join(dir, 'o1'), '--runner', 'editor-5'], { encoding: 'utf8' });
  assert.equal(r1.status, 2);
  const info = JSON.parse(readFileSync(join(dir, 'o1', 'infra.json'), 'utf8'));
  assert.equal(info.class, 'workspace_corrupt');
  assert.equal(info.check, 'git');
  const r2 = spawnSync('node', ['--import', new URL('./setup.mjs', import.meta.url).href, cli, 'infra', '--text', good, '--out', join(dir, 'o2'), '--runner', 'editor-5', '--attempt', '2'], { encoding: 'utf8' });
  assert.equal(r2.status, 0);
  assert.throws(() => readFileSync(join(dir, 'o2', 'infra.json')));
  const stamp = JSON.parse(readFileSync(join(dir, 'o2', 'runner.json'), 'utf8'));
  assert.equal(stamp.ok, true);
  assert.equal(stamp.runner, 'editor-5');
  assert.equal(stamp.infra_attempt, 2);
});

test('the timing constants in config.mjs match the workflows and the preflight scripts', { skip: 'R3: reads .github/workflows/factory*.yml and plugin scripts' }, () => {
  const win = agentWindows();
  const ci = ciUnreal();
  assert.equal(DISK_FLOOR_WORKSPACE_GB, 40);
  assert.equal(PROBE_TIMEOUT_S, 5);
  assert.equal(PREFLIGHT_BUDGET_S, 30);
  assert.equal(PREFLIGHT_KILL_S, 60);
  assert.match(win, /\$floorGb = 40/);
  assert.match(ci, /\$floorGb = 40/);
  assert.match(read('scripts/setup/preflight.ps1'), /\$BudgetSeconds = 30/);
  assert.match(read('scripts/setup/run-preflight.ps1'), /\[int\]\$HangSeconds = 60/);
  assert.match(read('scripts/setup/preflight.ps1'), /\[int\]\$DiskFloorGb = 40/);
});

// A parse error in Stage 0 fails the job with exit 1 before any check runs (it did on #112: `"$Id: $clean"` reads
// `$Id:` as a scope-qualified variable). Parse every inline Stage 0 and preflight step with PowerShell's own parser.
test('every inline Stage 0 and preflight step in the workflows parses as PowerShell', { skip: 'R3: reads .github/workflows/factory*.yml and plugin scripts' }, () => {
  const dir = mkdtempSync(join(tmpdir(), 'ps-parse-'));
  let checked = 0;
  for (const f of ['.github/workflows/factory.yml', '.github/workflows/factory-ci.yml', '.github/workflows/release.yml']) {
    const lines = read(f).split('\n');
    for (let i = 0; i < lines.length; i++) {
      const m = lines[i].match(/^(\s*)run: \|\s*$/);
      if (!m) continue;
      const ind = m[1].length;
      const body = [];
      for (let j = i + 1; j < lines.length && (lines[j].trim() === '' || lines[j].search(/\S/) > ind); j++) body.push(lines[j].slice(ind + 2));
      const src = body.join('\n');
      if (!/Test-Stage0|CHECK \$|run-preflight/.test(src)) continue;
      const file = join(dir, `step-${checked++}.ps1`);
      writeFileSync(file, src);
      const probe = '$e=$null; [void][System.Management.Automation.Language.Parser]::ParseFile($env:PARSE_TARGET,[ref]$null,[ref]$e); $e | ForEach-Object { $_.Message }';
      const r = spawnSync('pwsh', ['-NoProfile', '-Command', probe], { encoding: 'utf8', env: { ...process.env, PARSE_TARGET: file } });
      if (r.error) return; // pwsh is not on this machine; CI's Windows runner parses them for real.
      assert.equal(r.stdout.trim(), '', `${f} line ${i + 1}: ${r.stdout}`);
    }
  }
  assert.ok(checked >= 3, 'found the Stage 0 and preflight steps');
});
