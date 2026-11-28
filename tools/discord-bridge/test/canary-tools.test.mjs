// Checks the claude argv that watch.ps1 builds for the canary turn. The argument code is taken from watch.ps1
// itself (its assignments from the deny rules to $claudeArgs, found by the PowerShell parser), not copied here,
// so an edit to the real list is what gets tested. No claude process is started. Needs pwsh; skipped without it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const bridge = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const repo = resolve(bridge, '..', '..');
const watch = join(bridge, 'watch.ps1');
const REQUIRED = ['Read', 'Grep', 'Glob', 'PowerShell'];

// Parses watch.ps1, runs its argument assignments (the deny and allow lists, lines 33 to 44, and the flag list,
// lines 73 to 83) with stub paths, and prints $claudeArgs as JSON. Node, claude and the state directory are stubbed.
const EXTRACT = `
$ErrorActionPreference = 'Stop'
$ast = [System.Management.Automation.Language.Parser]::ParseFile($env:DB_WATCH, [ref]$null, [ref]$null)
$repo = $env:DB_REPO; $root = $repo; $bridge = Join-Path $repo 'tools/discord-bridge'
$mcpFile = 'stub-mcp.json'; $Model = 'haiku'; $Canary = $env:DB_CANARY -eq '1'
$inList = { param($l) ($l -ge 33 -and $l -le 44) -or ($l -ge 73 -and $l -le 83) }
$stmts = $ast.EndBlock.Statements | Where-Object { $_ -is [System.Management.Automation.Language.AssignmentStatementAst] -and (& $inList $_.Extent.StartLineNumber) }
foreach ($s in $stmts) { Invoke-Expression $s.Extent.Text }
ConvertTo-Json -InputObject @($claudeArgs) -Compress
`;

function argvFor(canary) {
  const run = spawnSync('pwsh', ['-NoProfile', '-Command', EXTRACT], {
    encoding: 'utf8',
    env: { ...process.env, DB_WATCH: watch, DB_REPO: repo, DB_CANARY: canary ? '1' : '0' },
  });
  assert.equal(run.status, 0, run.stderr);
  return JSON.parse(run.stdout.trim());
}

const hasPwsh = spawnSync('pwsh', ['-NoProfile', '-Command', 'exit 0']).status === 0;

test('canary argv passes every required tool in one --tools value', { skip: !hasPwsh && 'pwsh not on PATH' }, () => {
  const argv = argvFor(true);
  const flags = argv.flatMap((token, i) => (token === '--tools' ? [i] : []));
  assert.equal(flags.length, 1, 'exactly one --tools flag');
  const value = argv[flags[0] + 1];
  assert.ok(value && !value.startsWith('-'), '--tools has a value token');
  const tools = value.split(',');
  for (const tool of REQUIRED) assert.ok(tools.includes(tool), `--tools lacks ${tool}: ${value}`);
  // --tools is variadic: the next token must be a flag so no later token is read as a tool name.
  assert.ok(argv[flags[0] + 2]?.startsWith('--'), 'the token after --tools is a flag');
});

test('real turn argv passes no --tools (the persona keeps its own set)', { skip: !hasPwsh && 'pwsh not on PATH' }, () => {
  assert.ok(!argvFor(false).includes('--tools'));
});

// The CLI applies the project's default agent (.claude/settings.json: the orchestrator, no Grep or PowerShell) when no
// --agent is passed, and --tools only narrows that agent's set. The canary must name an agent with every tool.
test('canary argv names the catch-all agent so --tools is not intersected with the default agent', { skip: !hasPwsh && 'pwsh not on PATH' }, () => {
  const argv = argvFor(true);
  const at = argv.indexOf('--agent');
  assert.ok(at >= 0, 'canary passes --agent');
  assert.equal(argv[at + 1], 'claude');
});