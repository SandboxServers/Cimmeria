// Reference scan (FR-24). The real tree must have no findings after the allowlist is applied, and a temporary tree
// with one planted hit per rule must give each hit back under its rule id. The planted text is joined from fragments
// so that this file does not itself match the rules it tests.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { scan } from '../../cimmeria/reference-scan.mjs';

const REPO = fileURLToPath(new URL('../../../', import.meta.url));
const j = (...parts) => parts.join('');
const sha = (s) => createHash('sha256').update(s).digest('hex');

// One planted line per rule. Each entry names the file it lands in, the rule id it must raise and its text.
const PLANTS = [
  { rule: 'a', path: 'factory/lib/login.mjs', text: `const who = 'fixture-outsider';\n` },
  { rule: 'a', path: 'factory/lib/login2.mjs', text: `const v = 'x_fixture-outsider';\n` },
  { rule: 'a', path: 'factory/lib/login3.mjs', text: `// --fixture-outsider-fix\n` },
  { rule: 'b', path: 'factory/lib/client-use.mjs', text: `const c = ${j('cli', 'ent(')}3);\n` },
  { rule: 'c', path: 'factory/lib/run-gh.mjs', text: `${j('spawn', 'Sync(')}'gh', ['api']);\n` },
  { rule: 'c', path: 'factory/lib/push.mjs', text: `${j('git([', "'push'")}, 'origin']);\n` },
  { rule: 'd', path: 'factory/lib/old.mjs', text: `// ${j('skid', '-patrol')} notes\n` },
  { rule: 'e', path: 'docs/notes.md', text: `see ${j('tools', '/factory')}\n` },
  { rule: 'g', path: 'factory/lib/auth.mjs', text: `const h = { ${j('Author', 'ization')}: 'x' };\n` },
  { rule: 'h', path: 'factory/lib/net.mjs', text: `req('GET', '${j('https', '://api.example.invalid/x')}');\n` },
  { rule: 'i', path: 'factory/lib/transport.mjs', text: `${j('setTransport', 'Factory(')}() => null);\n` },
  { rule: 'j', path: 'factory/lib/env.mjs', text: `const o = process.env.${j('FACTORY_', 'TEST_ORIGIN')};\n` },
  { rule: 'j', path: '.github/workflows/origin.yml', text: `env:\n  X: \${{ ${j('FACTORY_', 'TEST_ORIGIN')} }}\n` },
  { rule: 'k', path: '.github/workflows/trigger.yml', text: `on:\n  ${j('workflow', '_run')}:\n    workflows: [ci]\n` },
  { rule: 'k', path: '.github/workflows/trigger2.yaml', text: `on:\n  ${j('workflow', '_run')}:\n    workflows: [ci]\n` },
  { rule: 'l', path: 'factory/lib/clock.mjs', text: `const t = process.env.${j('FACTORY', '_NOW')};\n` },
  { rule: 'm', path: 'factory/lib/marker.mjs', text: `const m = '<!-- ${j('cimmeria-factory', ':claim')} v=1 -->';\n` },
  { rule: 'n', path: 'factory/lib/capability.mjs', text: `await ${j('with', 'Capabilities')}(['windows-runner'], () => null);\n` },
];

// A temporary tree: planted files, a manifest with the hash of the placeholder login, and one stale allowlist row.
const buildTree = () => {
  const root = mkdtempSync(join(tmpdir(), 'fr24-scan-'));
  const put = (rel, text) => {
    mkdirSync(dirname(join(root, rel)), { recursive: true });
    writeFileSync(join(root, rel), text);
  };
  put('factory/upstream/manifest.json', JSON.stringify({ loginHashes: [sha('fixture-outsider')] }));
  put('factory/cimmeria/reference-allowlist.json', JSON.stringify([
    { path: 'factory/lib/stale.mjs', pattern: 'nothing here', count: 1, why: 'planted stale row for fixture-outsider' },
  ]));
  put('factory/lib/stale.mjs', 'const quiet = true;\n');
  for (const p of PLANTS) put(p.path, p.text);
  execFileSync('git', ['init', '-q'], { cwd: root });
  execFileSync('git', ['add', '-A'], { cwd: root });
  return root;
};

test('the real tree has no findings after the allowlist', () => {
  const findings = scan(REPO);
  assert.deepEqual(findings, [], findings.map((f) => `${f.rule} ${f.path}:${f.line} ${f.text}`).join('\n'));
});

test('a planted hit for every rule is found under its rule id', () => {
  const root = buildTree();
  try {
    const found = scan(root);
    for (const p of PLANTS) {
      assert.ok(found.some((f) => f.rule === p.rule && f.path === p.path),
        `rule ${p.rule} missed ${p.path}; findings: ${JSON.stringify(found)}`);
    }
    assert.ok(found.some((f) => f.rule === 'a' && f.path === 'factory/cimmeria/reference-allowlist.json'), JSON.stringify(found));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('AR3.1 reference scan refuses withCapabilities outside tests', () => {
  const root = buildTree();
  try {
    const found = scan(root).filter((f) => f.rule === 'n');
    assert.deepEqual(found.map((f) => f.path), ['factory/lib/capability.mjs'], JSON.stringify(found));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('a stale allowlist row (count mismatch) fails rule f', () => {
  const root = buildTree();
  try {
    const found = scan(root);
    assert.ok(found.some((f) => f.rule === 'f' && f.path === 'factory/lib/stale.mjs'), JSON.stringify(found));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('an allowlist row covers its hit; deleting the row fails rule c again', () => {
  const root = buildTree();
  const allowlist = join(root, 'factory/cimmeria/reference-allowlist.json');
  const stale = JSON.parse(readFileSync(allowlist, 'utf8'));
  try {
    const row = { path: 'factory/lib/push.mjs', pattern: j('git([', "'push'"), count: 1, why: 'planted allowed push' };
    writeFileSync(allowlist, JSON.stringify([...stale, row]));
    const covered = scan(root);
    assert.ok(!covered.some((f) => f.rule === 'c' && f.path === 'factory/lib/push.mjs'), JSON.stringify(covered));
    writeFileSync(allowlist, JSON.stringify(stale));
    const uncovered = scan(root);
    assert.ok(uncovered.some((f) => f.rule === 'c' && f.path === 'factory/lib/push.mjs'), JSON.stringify(uncovered));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('the exempt paths give no findings', () => {
  const root = mkdtempSync(join(tmpdir(), 'fr24-exempt-'));
  const exempt = [
    { path: 'factory/commands/shared.mjs', text: `const c = ${j('cli', 'ent(')}3);\n` },
    { path: 'factory/upstream/x.mjs', text: `// ${j('skid', '-patrol')}\n` },
    { path: 'docs/analysis/factory-replacement/n.md', text: `see ${j('tools', '/factory')}\n` },
    { path: 'factory/tests/t.test.mjs', text: `const h = ${j('Author', 'ization')};\n` },
    { path: 'factory/cimmeria/claim.mjs', text: `const n = ${j('FACTORY', '_NOW')};\nconst m = '${j('cimmeria-factory', ':claim')}';\n` },
    { path: 'factory/cimmeria/origin.mjs', text: `const o = ${j('FACTORY_', 'TEST_ORIGIN')};\n` },
    { path: '.github/workflows/c.yml', text: `# ${j('workflow', '_run')}\non: push\n` },
  ];
  try {
    for (const p of exempt) {
      mkdirSync(dirname(join(root, p.path)), { recursive: true });
      writeFileSync(join(root, p.path), p.text);
    }
    execFileSync('git', ['init', '-q'], { cwd: root });
    execFileSync('git', ['add', '-A'], { cwd: root });
    const findings = scan(root);
    assert.deepEqual(findings, [], JSON.stringify(findings));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
