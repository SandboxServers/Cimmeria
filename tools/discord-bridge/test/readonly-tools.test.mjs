import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

// Checks the read-only tool allowlist that watch.ps1 turns into --allowedTools entries, and the deny and allow
// rules watch.ps1 builds around it. Exact command lines only: no metacharacters, no bare interpreter, no `..`,
// every script path must exist under tools/ and match one fixed form.
const bridge = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const repo = resolve(bridge, '..', '..');
const list = JSON.parse(readFileSync(join(bridge, 'readonly-tools.json'), 'utf8'));
const watch = readFileSync(join(bridge, 'watch.ps1'), 'utf8');
const SHELL_META = /[;&|<>`\r\n$*(){}'"]/;
const PYTHON_FLAGS = ['--check', '--skip-crate-graph'];
const INTERPRETER_FORMS = {
  // python tools/<dir>/<script>.py, then only the listed flags, and --check must be one of them.
  python: { script: 1, shape: (tokens) => tokens.length >= 3 && /^tools\/.+\.py$/.test(tokens[1]) && tokens.slice(2).every((t) => PYTHON_FLAGS.includes(t)) && tokens.includes('--check') },
  // pwsh -NoProfile -File tools/<dir>/<script>.ps1, nothing after the script.
  pwsh: { script: 3, shape: (tokens) => tokens.length === 4 && tokens[1] === '-NoProfile' && tokens[2] === '-File' && /^tools\/.+\.ps1$/.test(tokens[3]) },
};
// The lines of watch.ps1 that build the deny and allow rules, found by their assignment prefix.
const lineOf = (prefix) => watch.split(/\r?\n/).find((l) => l.startsWith(prefix));
const DENY_ABS_GLOBS = ['.env*', '.discord-watch/**', '.claude/state/**', '.git/**', '*.pem', '*.pfx', '*.key', '*secret*', '*token*', '*vault*'];
const GAME_DENY_GLOBS = [
  '**/.env*', '**/*.pem', '**/*.pfx', '**/*.key', '**/*secret*', '**/*token*', '**/*vault*', '**/.git/**',
  '**/sessions/**', '**/*session*', '**/*.log', '**/.cimmeria-install.json', '**/content-ready.json', '**/launcher-installed.json', '**/*credential*', '**/*password*',
];

test('readonly-tools.json lists exact, reasoned entries', () => {
  assert.ok(Array.isArray(list.tools) && list.tools.length > 0, 'tools must be a non-empty array');
  const seen = new Set();
  for (const entry of list.tools) {
    assert.equal(typeof entry.command, 'string', 'command must be a string');
    assert.ok(entry.reason && entry.reason.trim().length > 20, `${entry.command}: needs a reason`);
    assert.ok(!seen.has(entry.command), `${entry.command}: duplicate entry`);
    seen.add(entry.command);
  }
});

test('no entry contains shell metacharacters or a parent-directory step', () => {
  for (const entry of list.tools) {
    assert.doesNotMatch(entry.command, SHELL_META, `${entry.command}: shell metacharacter`);
    assert.equal(entry.command, entry.command.trim(), `${entry.command}: stray whitespace`);
    assert.ok(!entry.command.includes('..'), `${entry.command}: parent-directory step`);
  }
});

test('every entry is an exact script form and its script exists', () => {
  for (const entry of list.tools) {
    const tokens = entry.command.split(/\s+/);
    const form = INTERPRETER_FORMS[tokens[0]];
    assert.ok(form, `${entry.command}: interpreter must be python or pwsh`);
    assert.ok(form.shape(tokens), `${entry.command}: not a fixed script form`);
    const script = tokens[form.script];
    assert.ok(existsSync(join(repo, script)), `${entry.command}: ${script} does not exist`);
  }
});

test('the canary control command is on the allowlist', () => {
  const control = 'python tools/agent-skills/sync.py --check';
  assert.ok(list.tools.some((entry) => entry.command === control), 'canary control is missing from the allowlist');
  assert.ok(watch.includes(control), 'watch.ps1 names the canary control command');
});

test('watch.ps1 reads the allowlist file instead of a copy', () => {
  assert.ok(watch.includes('readonly-tools.json'), 'watch.ps1 must read readonly-tools.json');
});

test('the turn arguments include the allowlist rules, and the canary shares them', () => {
  const claudeArgs = lineOf('$claudeArgs = ');
  assert.ok(claudeArgs, 'watch.ps1 builds $claudeArgs');
  assert.ok(claudeArgs.includes('+ $readOnlyRules'), '$claudeArgs must include $readOnlyRules');
  assert.ok(claudeArgs.includes('@($denyAbs)'), '$claudeArgs must include $denyAbs');
  assert.ok(claudeArgs.includes('@($gameDeny)'), '$claudeArgs must include $gameDeny');
});

test('watch.ps1 keeps the repo and game deny rules', () => {
  const denyAbs = lineOf('$denyAbs = ');
  const gameDeny = lineOf('$gameDeny = ');
  assert.ok(denyAbs && gameDeny, 'watch.ps1 builds $denyAbs and $gameDeny');
  for (const glob of DENY_ABS_GLOBS) assert.ok(denyAbs.includes(glob), `$denyAbs lacks ${glob}`);
  for (const glob of GAME_DENY_GLOBS) assert.ok(gameDeny.includes(`'${glob}'`), `$gameDeny lacks ${glob}`);
});

test('the canary control moved to a file that exists in the game directory', () => {
  assert.ok(watch.includes('DefaultGame.ini'), 'watch.ps1 must control-read DefaultGame.ini');
});

test('no bare PowerShell allow: only the allowlist builder names a PowerShell rule', () => {
  // Scoped to the argument lines (the deny and allow assignments through $claudeArgs): the verdict code also names PowerShell.
  const argLines = watch.split('\n').slice(32, 87).join('\n');
  assert.ok(!argLines.includes("'PowerShell'"), "watch.ps1 must not allow the bare 'PowerShell' tool");
  assert.doesNotMatch(watch, /PowerShell\(\*/, 'watch.ps1 must not allow every PowerShell command');
  assert.equal(argLines.split('PowerShell(').length - 1, 1, 'PowerShell(...) rules come only from readonly-tools.json');
});

test('no wildcard Read allow', () => {
  assert.doesNotMatch(watch, /Read\(\*/, 'watch.ps1 must not allow Read(*)');
});

test('the Python child writes no bytecode into the repo', () => {
  assert.ok(watch.includes("$env:PYTHONDONTWRITEBYTECODE = '1'"), 'watch.ps1 must set PYTHONDONTWRITEBYTECODE');
});

test('the persona tools line equals the canary --tools list (minus Agent and MCP entries)', () => {
  const persona = readFileSync(join(repo, '.claude', 'agents', 'discord-daniel.md'), 'utf8');
  const toolsLine = persona.match(/^tools:\s*(.+)$/m);
  assert.ok(toolsLine, 'discord-daniel.md has a tools: line');
  const personaTools = toolsLine[1].split(',').map((t) => t.trim()).filter((t) => !t.startsWith('Agent(') && !t.startsWith('mcp__'));
  const canaryTools = watch.match(/'--tools',\s*'([^']+)'/);
  assert.ok(canaryTools, 'watch.ps1 passes --tools to the canary');
  assert.deepEqual(personaTools, canaryTools[1].split(','));
  for (const banned of ['Write', 'Edit', 'NotebookEdit', 'Bash']) {
    assert.ok(!personaTools.includes(banned), `persona must not have ${banned}`);
    assert.ok(!canaryTools[1].split(',').includes(banned), `canary must not have ${banned}`);
  }
});
