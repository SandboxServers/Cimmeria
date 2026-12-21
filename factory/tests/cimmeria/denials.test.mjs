// D-FW64 (C12-FIX): a denied tool call reaches the run log as its shape only, never its text.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { denialShape } from '../../cimmeria/denials.mjs';
import { finishRun } from '../../commands/run.mjs';

test('denialShape gives the program names and the length, not the arguments', () => {
  assert.equal(denialShape({ tool_name: 'Bash', tool_input: { command: 'grep -n lane README.md | head -5' } }), 'Bash [grep, head] 32 chars');
  assert.equal(denialShape({ tool_name: 'Bash', tool_input: { command: 'ls | ls | ls | ls | ls | ls | cat x' } }), 'Bash [ls, ls, ls, ls, ls, ls] 35 chars');
  assert.equal(denialShape({ tool_name: 'Bash', tool_input: { command: '/bin/rm -rf x' } }), 'Bash [other] 13 chars');
});

test('denialShape drops a secret-like value, workflow commands and issue words', () => {
  const secret = 'sk-ant-api03-FAKEVALUE-0000';
  const line = denialShape({ tool_name: 'Bash', tool_input: { command: `echo ${secret} | grep ::error:: issue text` } });
  assert.equal(line, `Bash [echo, grep] ${`echo ${secret} | grep ::error:: issue text`.length} chars`);
  for (const text of [secret, '::error::', 'issue', 'FAKEVALUE']) assert.equal(line.includes(text), false, text);
});

test('denialShape names a tool that is not a plain word as unknown, and never throws', () => {
  assert.equal(denialShape({ tool_name: 'Bash\n::error::x', tool_input: { command: 'ls' } }).startsWith('unknown tool'), true);
  assert.equal(denialShape({ tool_name: 'Bash\n::error::x', tool_input: { command: 'ls' } }).includes('::error::'), false);
  assert.equal(denialShape(null), 'unknown tool');
  assert.equal(denialShape({ tool_name: 'Bash', tool_input: null }), 'Bash');
  assert.equal(denialShape({ tool_name: 'Bash', tool_input: { command: 42 } }), 'Bash');
});

test('finishRun logs one shape line per denial, at most five, then a count', () => {
  const dir = mkdtempSync(join(tmpdir(), 'denials-test-'));
  const lines = [];
  const log = console.error;
  console.error = (...a) => lines.push(a.join(' '));
  try {
    const denials = Array.from({ length: 7 }, () => ({ tool_name: 'Bash', tool_input: { command: 'grep -n SECRETARG README.md | head -5' } }));
    const stdout = JSON.stringify({ type: 'result', permission_denials: denials });
    assert.throws(() => finishRun({ status: 1, stdout, stderr: '' }, { schema: {}, agent: 'triage', outFile: join(dir, 'r.json'), transcriptDir: dir }), /claude exited 1/);
  } finally {
    console.error = log;
    rmSync(dir, { recursive: true, force: true });
  }
  assert.deepEqual(lines, [
    ...Array(5).fill('permission denied: Bash [grep, head] 37 chars'),
    'permission denied: 2 more',
  ]);
  assert.equal(lines.join('\n').includes('SECRETARG'), false);
});
