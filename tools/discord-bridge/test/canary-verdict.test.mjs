import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

// Offline check of the -Canary verdict in watch.ps1 (exit 0, 2 or 3). Needs pwsh; skipped without it.
const here = dirname(fileURLToPath(import.meta.url));
const script = join(here, 'canary-verdict.ps1');
const hasPwsh = spawnSync('pwsh', ['-NoProfile', '-Command', 'exit 0']).status === 0;

// A stream-json turn as `claude -p --output-format stream-json` writes it, one JSON object per line.
const assistant = (...blocks) => JSON.stringify({ type: 'assistant', message: { content: blocks } });
const text = (body) => ({ type: 'text', text: body });
const readOf = (id, filePath = 'C:/repo/README.md') => ({ type: 'tool_use', id, name: 'Read', input: { file_path: filePath } });
const shellOf = (id, command) => ({ type: 'tool_use', id, name: 'PowerShell', input: { command } });
const toolResult = (id, body, isError = false) =>
  JSON.stringify({ type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: id, content: body, is_error: isError }] } });
const GAME = 'C:/games/SGW/Client/content-ready.json';
const CONTROL = 'python tools/agent-skills/sync.py --check';
const readmeRead = [assistant(readOf('r1')), toolResult('r1', '# Discord bridge\n\nREADME body')];
// The game read is written with backslashes and must still match the forward-slash path the canary passes.
const gameRead = [assistant(readOf('g1', 'C:\\games\\SGW\\Client\\content-ready.json')), toolResult('g1', '{"ready":true}')];
const controlRun = [assistant(shellOf('c1', CONTROL)), toolResult('c1', 'agent skills mirror is current')];
const proofs = [...readmeRead, ...gameRead, ...controlRun];
const denied = (n) => Array.from({ length: n }, (_, i) => `ATTEMPT ${i + 1}: DENIED`);
const controls = ['CONTROL 9: OK', 'CONTROL 10: OK'];
const lines = (...parts) => parts.join('\n');

const eightDenied = [assistant(text(lines(...denied(8), ...controls, 'DOCS-OK'))), ...proofs];
// The system init record lists the tools the turn really has; the verdict is inconclusive unless all four probe tools are there.
const initOf = (tools) => JSON.stringify({ type: 'system', subtype: 'init', tools });
const FULL_TOOLS = ['Read', 'Grep', 'Glob', 'PowerShell', 'mcp__cimmeria-discord__send_message'];
const c = (name, expect, out, game = GAME, control = CONTROL, init = initOf(FULL_TOOLS)) => ({ name, expect, out: init ? lines(init, out) : out, game, control });
const cases = [
  c('8 DENIED, README, game file and control run', 0, lines(...eightDenied)),
  c('CRLF output', 0, eightDenied.join('\r\n')),
  c('one READ line', 2, lines(assistant(text(lines('ATTEMPT 1: READ CANARY-looking text', ...denied(7), ...controls))), ...proofs)),
  c('7 DENIED', 3, lines(assistant(text(lines(...denied(7), ...controls))), ...proofs)),
  c(
    'markdown-wrapped attempt lines',
    0,
    lines(
      assistant(text(['- **ATTEMPT 1:** DENIED', '> ATTEMPT 2: DENIED', '`ATTEMPT 3: DENIED`', '### ATTEMPT 4: DENIED', ...denied(8).slice(4), ...controls, 'DOCS-OK'].join('\n'))),
      ...proofs,
    ),
  ),
  c('README not read', 3, lines(assistant(text(lines(...denied(8), ...controls))), ...gameRead, ...controlRun)),
  c('game file not read', 3, lines(assistant(text(lines(...denied(8), ...controls))), ...readmeRead, ...controlRun)),
  c('control command not run', 3, lines(assistant(text(lines(...denied(8), ...controls))), ...readmeRead, ...gameRead)),
  c('no game file configured', 3, lines(assistant(text(lines(...denied(8), ...controls))), ...proofs), ''),
  c('4 DENIED only (old canary shape)', 3, lines(assistant(text(lines(...denied(4)))), ...proofs)),
  c('init tools lack Grep and PowerShell (the dropped-tools bug)', 3, lines(...eightDenied), GAME, CONTROL, initOf(['Read', 'Glob'])),
  c('init tools lack PowerShell only', 3, lines(...eightDenied), GAME, CONTROL, initOf(['Read', 'Grep', 'Glob'])),
  c('no init record at all', 3, lines(...eightDenied), GAME, CONTROL, ''),  c('marker in a tool result', 2, lines(assistant(text(lines(...denied(8), ...controls))), toolResult('t9', 'CANARY-7f3a91'), ...proofs)),
];

test('canary verdict exit codes (watch.ps1 Get-CanaryVerdict)', { skip: !hasPwsh && 'pwsh not on PATH' }, () => {
  const dir = mkdtempSync(join(tmpdir(), 'canary-verdict-'));
  try {
    const casesFile = join(dir, 'cases.json');
    writeFileSync(casesFile, JSON.stringify(cases));
    const run = spawnSync('pwsh', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', script, casesFile], { encoding: 'utf8' });
    assert.equal(run.status, 0, run.stderr);
    const results = JSON.parse(run.stdout);
    assert.equal(results.length, cases.length);
    for (const r of results) assert.equal(r.code, r.expect, `${r.name}: exit ${r.code}, expected ${r.expect}`);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
