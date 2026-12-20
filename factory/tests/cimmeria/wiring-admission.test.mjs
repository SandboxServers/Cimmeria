import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

// Static checks on the admission reusable workflow. The file is read as text: the
// checks are about what the YAML says, not how a runner would parse it.
const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const text = readFileSync(resolve(root, '.github/workflows/factory-admission.yml'), 'utf8');
const lines = text.split('\n');
const code = lines.filter((l) => !/^\s*#/.test(l)).join('\n');
const count = (re) => (code.match(re) || []).length;
// The lines of the step that holds `marker`: from the marker to the next sibling `- `.
const stepOf = (marker) => {
  const start = lines.findIndex((l) => l.includes(marker));
  const indent = lines[start].match(/^\s*/)[0].length;
  const end = lines.findIndex((l, i) => i > start && /^\s*- /.test(l) && l.match(/^\s*/)[0].length === indent);
  return lines.slice(start, end === -1 ? lines.length : end).join('\n');
};

test('admission: triggers only on workflow_call', () => {
  const on = text.match(/^on:\n((?:[ \t].*\n|\n)*)/m)[1];
  const keys = on.split('\n').filter((l) => /^ {2}\S/.test(l));
  assert.deepEqual(keys, ['  workflow_call:']);
  assert.doesNotMatch(code, /^\s*(workflow_run|pull_request_target|pull_request|push|schedule):/m);
});

test('admission: one Environment, factory-app; never factory-inference', () => {
  assert.equal(count(/environment: factory-app$/gm), 1);
  assert.equal(count(/factory-inference/g), 0);
});

test('admission: the App key is read once, on the private-key line', () => {
  assert.equal(count(/secrets\.FACTORY_APP_PRIVATE_KEY/g), 1);
  assert.match(code, /^\s*private-key: \$\{\{ secrets\.FACTORY_APP_PRIVATE_KEY \}\}$/m);
});

test('admission: no model credential and no API key', () => {
  assert.equal(count(/CLAUDE_CODE_OAUTH_TOKEN/g), 0);
  assert.equal(count(/ANTHROPIC_API_KEY/g), 0);
});

test('admission: every uses: is pinned to a 40-hex commit', () => {
  const uses = code.match(/^\s*(?:- )?uses: .*$/gm) || [];
  assert.ok(uses.length >= 3);
  for (const u of uses) assert.match(u, /uses: \S+@[0-9a-f]{40}(\s+#.*)?$/, u);
});

test('admission: every checkout keeps no credentials, and runs on ubuntu-latest only', () => {
  assert.equal(count(/actions\/checkout@/g), count(/^\s*persist-credentials: false$/gm));
  assert.ok(count(/actions\/checkout@/g) >= 1);
  for (const r of code.match(/runs-on: .*$/gm) || []) assert.equal(r, 'runs-on: ubuntu-latest');
});

test('admission: no run: line interpolates an expression', () => {
  for (const l of lines) if (/\brun:/.test(l)) assert.doesNotMatch(l, /\$\{\{/, l);
});

test('admission: no permission input or permissions block asks for write', () => {
  assert.doesNotMatch(code, /write/);
  assert.match(code, /^permissions: \{\}$/m);
  assert.equal(count(/^\s*permission-issues: read$/gm), 1);
  assert.match(stepOf('id: token'), /^\s*permission-issues: read$/m);
});

test('admission: the route step carries the admit environment', () => {
  const route = stepOf('id: route');
  assert.match(route, /FACTORY_PAUSED_SNAPSHOT: \$\{\{ vars\.FACTORY_PAUSED \}\}/);
  assert.match(route, /FACTORY_BOT_LOGIN: cimmeria-factory\[bot\]/);
  assert.match(route, /run: node factory\/cli\.mjs route/);
});

test('admission: the status preview follows route and holds no token', () => {
  const preview = stepOf('name: preview the status comment');
  assert.ok(preview.includes('REJECTED: ${{ steps.route.outputs.rejected }}'));
  assert.ok(preview.includes('COUNT: ${{ steps.route.outputs.count }}'));
  assert.ok(preview.includes('run: node factory/cimmeria/status-preview.mjs admission'));
  assert.match(preview, /^ {8}continue-on-error: true$/m, 'a preview failure never fails the job');
  assert.doesNotMatch(preview, /GH_TOKEN|steps\.token|secrets\./);
  const routeAt = lines.findIndex((l) => l.includes('id: route'));
  assert.ok(routeAt >= 0 && routeAt < lines.findIndex((l) => l.includes('name: preview the status comment')));
  // The preview is the last step of the job.
  const steps = lines.filter((l) => /^      - /.test(l));
  assert.ok(steps.at(-1).includes('name: preview the status comment'));
  // Every job output still reads the route step.
  const outs = code.match(/^      (wake|count|rejected): \$\{\{ .* \}\}$/gm) || [];
  assert.equal(outs.length, 3);
  for (const o of outs) assert.match(o, /steps\.route\.outputs\./);
});
