// The coder and reviewer agents of the code plugin (R4-04): their schemas, their
// coding rules file and their front matter. Reads the files only; no process, no network.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validate } from '../../lib/validate.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..', '..', '..');
const pluginDir = resolve(root, 'plugins', 'cimmeria-factory');
const codeDir = resolve(root, 'factory', 'cimmeria', 'code');
const readPlugin = (...parts) => readFileSync(resolve(pluginDir, ...parts), 'utf8');
const readSchema = (name) => JSON.parse(readFileSync(resolve(codeDir, 'schemas', name), 'utf8'));

const AGENTS = ['rust-implementer', 'change-reviewer'];
const RULES = readPlugin('rules', 'coding.md');

/** The `---` frontmatter lines of an agent file, without the fences. */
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

const goodResult = () => ({
  status: 'ready',
  title: 'fix(server): correct the ability cooldown',
  body_markdown: 'The cooldown was read twice.',
  tests_run: ['cargo nextest run -p server'],
  remaining_criteria: [],
  criteria: [],
  revert_proof: [],
  docs_checked: [],
  open_decisions: [],
  facts: ['the cooldown lives in the ability table'],
  blocked_reason: '',
});

const goodReview = () => ({
  verdict: 'pass',
  summary_markdown: 'The change does what the issue asks.',
  contract: [{ id: 'AC1', status: 'met', evidence: 'one read in ability.rs' }],
  comments: [{ path: 'crates/server/src/ability.rs', line: 12, severity: 'nit', body: 'Name the variable.' }],
});

test('result.json accepts one good value and refuses a missing field, an extra field and a bad enum', () => {
  const schema = readSchema('result.json');
  assert.deepEqual(validate(schema, goodResult()), []);
  const missing = goodResult();
  delete missing.title;
  assert.ok(validate(schema, missing).some((e) => e.includes('title: required')));
  for (const field of ['criteria', 'revert_proof', 'docs_checked']) {
    const without = goodResult();
    delete without[field];
    assert.ok(validate(schema, without).some((e) => e.includes(`${field}: required`)), `${field} is required`);
  }
  assert.ok(validate(schema, { ...goodResult(), criteria: [{ id: 'AC1' }] }).length > 0, 'a criterion needs its how');
  assert.ok(validate(schema, { ...goodResult(), extra: 'x' }).some((e) => e.includes('extra: not allowed')));
  assert.ok(validate(schema, { ...goodResult(), status: 'done' }).some((e) => e.includes('not one of')));
});

test('review.json accepts one good value and refuses a missing field, an extra field and a bad enum', () => {
  const schema = readSchema('review.json');
  assert.deepEqual(validate(schema, goodReview()), []);
  const missing = goodReview();
  delete missing.summary_markdown;
  assert.ok(validate(schema, missing).some((e) => e.includes('summary_markdown: required')));
  assert.ok(validate(schema, { ...goodReview(), extra: 'x' }).some((e) => e.includes('extra: not allowed')));
  assert.ok(validate(schema, { ...goodReview(), verdict: 'fail' }).some((e) => e.includes('not one of')));
});

test('review.json takes one status per numbered criterion and refuses a met flag, a missing id and an unknown status', () => {
  const schema = readSchema('review.json');
  const withRow = (row) => ({ ...goodReview(), contract: [row] });
  assert.deepEqual(validate(schema, withRow({ id: 'AC1', status: 'met', evidence: 'x' })), []);
  assert.ok(validate(schema, withRow({ id: 'AC1', met: true, evidence: 'x' })).some((e) => e.includes('met: not allowed')));
  assert.ok(validate(schema, withRow({ status: 'met', evidence: 'x' })).some((e) => e.includes('contract[0].id: required')));
  assert.ok(validate(schema, withRow({ id: 'AC1', status: 'maybe', evidence: 'x' })).some((e) => e.includes('not one of')));
});

test('the change-reviewer agent names the three status words and says a number left out counts as not met', () => {
  const text = readPlugin('agents', 'change-reviewer.md');
  for (const word of ['met', 'not_met', 'cannot_check']) assert.ok(text.includes(`\`${word}\``), `${word} is named`);
  assert.match(text, /leave out counts as not met/);
});

test('the rules file names only repository paths that exist', () => {
  const paths = [...RULES.matchAll(/`([^`\s]+)`/g)].map((m) => m[1]);
  const checked = paths.filter((p) => /^(docs\/|tools\/|crates\/README\.md$|TESTING\.md$)/.test(p));
  assert.ok(checked.length > 0, 'the rules file names repository paths');
  for (const p of checked) {
    if (p.includes('*') || p.includes('<')) continue;
    assert.ok(existsSync(resolve(root, p)), `${p} exists`);
  }
});

test('the rules file names every protected file and folder it may not change', () => {
  const protectedNames = [
    'factory/', 'plugins/', '.github/', '.claude/', 'CLAUDE.md', 'CLAUDE.local.md', 'AGENTS.md',
    'AGENTS.override.md', '.agents/', '.codex/', '.opencode/', '.mcp.json', '.mcp.*.json',
    '.mcp.json.example', '.templates/', '.coderabbit.yaml',
    'docs/agents/', 'TESTING.md',
    'tools/ci-runners/', 'tools/docs-gen/', 'tools/build-lane/', 'tools/agent-skills/', 'tools/main-red/',
    'tools/test-live-db.sh', 'tools/live-db-schema-load.sh', 'package.json', 'package-lock.json', '.nvmrc',
    '.config/', '.cargo/', 'rust-toolchain.toml', '.gitattributes', '.gitmodules', 'codecov.yml', 'clippy.toml',
    'db/scripts/', 'external/', 'game/', 'release/', 'releases/',
  ];
  const start = RULES.indexOf('## What you may change');
  const end = RULES.indexOf('- Keep the change small');
  assert.ok(start >= 0 && end > start, 'the rules file has the protected list');
  const list = RULES.slice(start, end);
  for (const name of protectedNames) {
    assert.ok(list.includes(`\`${name}\``), `the rules file names \`${name}\``);
  }
});

test('the rules build one crate at a time without the shared database, and the reviewer builds nothing by default', () => {
  assert.ok(RULES.includes('env -u DATABASE_URL cargo nextest run -p <crate>'), 'a single test runs without DATABASE_URL');
  assert.ok(RULES.includes('`tools/test-live-db.sh --crate <crate> '), 'a live-DB test names its crate');
  assert.ok(RULES.includes('run the check command from the prompt'), 'the last check is the program');
  assert.doesNotMatch(RULES, /cargo (build|check|clippy|test|nextest run)[^\n`]*--workspace|cargo clippy/, 'no lint or workspace command');
  assert.ok(readPlugin('agents', 'change-reviewer.md').includes('Do not build, lint or repeat the coder'), 'the reviewer does not build');
});

test('each agent front matter name equals its file name', () => {
  for (const agent of AGENTS) {
    const lines = frontmatter(readPlugin('agents', `${agent}.md`));
    assert.equal(field(lines, 'name'), agent);
  }
});

test('no plugin file matches the donor or the lane-cargo pattern', () => {
  const files = [['.claude-plugin', 'plugin.json'], ['agents', 'rust-implementer.md'], ['agents', 'change-reviewer.md'], ['rules', 'coding.md']];
  for (const parts of files) {
    assert.equal(/skid|unreal|lane\.ps1 cargo/i.test(readPlugin(...parts)), false, `${parts.join('/')} is clean`);
  }
});
