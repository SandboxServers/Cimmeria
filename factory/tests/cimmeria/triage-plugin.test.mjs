// The triage-only plugin (W3-02, D-FW31, D-FW37): the manifest, the agent file and the
// names the runner passes. Reads the files only; no process, no network.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve, dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROSTER } from '../../lib/routes.mjs';
import { STAGE_DEFAULTS } from '../../cimmeria/stage-models.mjs';
import { runArgs } from '../../commands/run.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..', '..', '..');
const pluginDir = resolve(root, 'plugins', 'cimmeria-factory');
const read = (...parts) => readFileSync(resolve(pluginDir, ...parts), 'utf8');

/** The `---` frontmatter lines of the agent file, without the fences. */
const frontmatter = (text) => {
  const lines = text.split('\n');
  assert.equal(lines[0], '---', 'the agent file opens with a frontmatter fence');
  const end = lines.indexOf('---', 1);
  assert.ok(end > 1, 'the frontmatter has a closing fence');
  return lines.slice(1, end);
};
const field = (lines, key) => {
  const hit = lines.find((l) => l.startsWith(`${key}:`));
  return hit === undefined ? undefined : hit.slice(key.length + 1).trim();
};

const args = runArgs('triage', ROSTER.triage, {}, '{}');
const flagValue = (flag) => args[args.indexOf(flag) + 1];

test('plugin.json: the name is the prefix runArgs passes to --agent, and the plugin dir is the one it loads', () => {
  const manifest = JSON.parse(read('.claude-plugin', 'plugin.json'));
  const agent = flagValue('--agent');
  assert.equal(agent, 'cimmeria-factory:triage');
  assert.equal(manifest.name, agent.split(':')[0]);
  assert.ok(flagValue('--plugin-dir').replace(/\\/g, '/').endsWith('plugins/cimmeria-factory'));
  for (const key of ['hooks', 'mcpServers', 'commands', 'agents']) {
    assert.equal(key in manifest, false, `plugin.json has no ${key} key`);
  }
});

test('agents/triage.md: frontmatter matches the stage defaults and sets no tools or turn limit', () => {
  const lines = frontmatter(read('agents', 'triage.md'));
  assert.equal(field(lines, 'name'), 'triage');
  assert.equal(field(lines, 'model'), STAGE_DEFAULTS.triage.model);
  assert.equal(field(lines, 'effort'), STAGE_DEFAULTS.triage.effort);
  assert.equal(lines.some((l) => l.startsWith('tools:')), false, 'no tools: line (D-FW30)');
  assert.equal(lines.some((l) => l.startsWith('maxTurns:')), false, 'no maxTurns: line (D-FW30)');
});

test('agents/triage.md: the kind line names only enum values, and all five appear', () => {
  const schema = JSON.parse(readFileSync(resolve(root, 'factory', 'schemas', 'triage.json'), 'utf8'));
  const kinds = schema.properties.kind.enum;
  const body = read('agents', 'triage.md');
  const kindLine = body.split('\n').find((l) => l.startsWith('`kind`:'));
  assert.ok(kindLine, 'the body has a kind line');
  // Only the text after the label's colon: the label itself is backticked too.
  const named = [...kindLine.slice(kindLine.indexOf(':')).matchAll(/`([a-z]+)`/g)].map((m) => m[1]);
  assert.ok(named.length > 0, 'the kind line names kinds');
  for (const k of named) assert.ok(kinds.includes(k), `${k} is in the triage.json kind enum`);
  for (const k of kinds) assert.ok(named.includes(k), `${k} is named in the kind line`);
});

test('the plugin folder holds exactly the manifest and the agent file', () => {
  const entries = readdirSync(pluginDir, { recursive: true, withFileTypes: true }).filter((d) => d.isFile());
  const files = entries.map((d) => relative(pluginDir, join(d.parentPath, d.name)).replace(/\\/g, '/')).sort();
  assert.deepEqual(files, [
    '.claude-plugin/plugin.json',
    'agents/change-planner.md',
    'agents/change-reviewer.md',
    'agents/criteria-refiner.md',
    'agents/issue-researcher.md',
    'agents/rust-implementer.md',
    'agents/triage.md',
    'rules/coding.md',
  ]);
});

test('neither plugin file mentions the donor plugin', () => {
  for (const parts of [['.claude-plugin', 'plugin.json'], ['agents', 'triage.md']]) {
    assert.equal(/skid/i.test(read(...parts)), false, `${parts.join('/')} has no donor name`);
  }
});
