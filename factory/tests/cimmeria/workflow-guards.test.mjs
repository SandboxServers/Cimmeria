import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { evalExpr, runsOnLines, jobIf } from '../../cimmeria/workflow-guards.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const wfDir = resolve(root, '.github/workflows');
const read = (f) => readFileSync(resolve(wfDir, f), 'utf8');
const workflows = readdirSync(wfDir).filter((f) => f.endsWith('.yml'));

// Jobs whose runs-on has no fork/factory clause on purpose: they run only on
// main or on a schedule, never for a PR head.
const EXEMPT = {
  'pr-container.yml:report': 'runs only for pushes and dispatches on main',
  'test.yml:nightly-report': 'runs only on schedule or a main dispatch',
};

test('evaluator: operands, negation, case, functions', () => {
  assert.equal(evalExpr("'' || 'b'", {}), 'b');
  assert.equal(evalExpr("'a' && 'b'", {}), 'b');
  assert.equal(evalExpr("null && 'b' || 'c'", {}), 'c');
  assert.equal(evalExpr("'' && 'b'", {}), '');
  assert.equal(evalExpr("null && 'b'", {}), null);
  assert.equal(evalExpr("'a' || 'b'", {}), 'a');
  assert.equal(evalExpr('!a.b', { a: { b: false } }), true);
  assert.equal(evalExpr("a == 'HOSTED'", { a: 'hosted' }), true);
  assert.equal(evalExpr("a != 'x'", { a: 'y' }), true);
  assert.equal(evalExpr("startsWith(a, 'FACTORY/')", { a: 'factory/x' }), true);
  assert.equal(evalExpr("contains(format(',{0},', a), ',lint,')", { a: 'lint,fmt' }), true);
  assert.equal(evalExpr("contains(format(',{0},', a), ',lint,')", { a: 'fmt' }), false);
  assert.equal(evalExpr("contains(format(',{0},', a), ',lint,')", { a: ',lint,' }), true);
  assert.equal(evalExpr("format(',{0},', '')", {}), ',,');
  assert.equal(evalExpr('a.b.c', {}), null);
});

test('evaluator: unknown syntax throws', () => {
  assert.throws(() => evalExpr('a ? b : c', {}));
  assert.throws(() => evalExpr("fromJSON('1')", {}));
  assert.throws(() => evalExpr("'open", {}));
  assert.throws(() => evalExpr('a &&', {}));
});

const base = (o) => ({
  github: {
    event_name: 'pull_request',
    actor: 'human',
    head_ref: 'feature/x',
    ref_name: '1/merge',
    event: { pull_request: { head: { repo: { fork: false } } } },
    ...o,
  },
  vars: {},
  matrix: { os: 'windows-latest' },
  needs: {},
});

const CONTEXTS = [
  ['same-repo PR', base({}), true],
  ['PR synchronize', base({ action: 'synchronize' }), true],
  ['fork PR', base({ event: { pull_request: { head: { repo: { fork: true } } } } }), false],
  ['dependabot', base({ actor: 'dependabot[bot]' }), false],
  ['factory head_ref', base({ head_ref: 'factory/x' }), false],
  ['factory push', base({ event_name: 'push', head_ref: '', ref_name: 'factory/x', event: {} }), false],
  ['fr-main integration PR', base({ head_ref: 'factory-replacement/fr-main' }), true],
  ['merge queue (D-FR21: queue admission is a human trust act)', base({ event_name: 'merge_group', head_ref: '', ref_name: 'gh-readonly-queue/main/pr-1-abc', event: {} }), true],
  ['push to main', base({ event_name: 'push', head_ref: '', ref_name: 'main', event: {} }), true],
  ['workflow_dispatch on main', base({ event_name: 'workflow_dispatch', head_ref: '', ref_name: 'main', event: {} }), true],
  ['schedule', base({ event_name: 'schedule', head_ref: '', ref_name: 'main', event: {} }), true],
];

const guarded = [];
const exempt = [];
for (const f of workflows) {
  for (const r of runsOnLines(read(f))) {
    if (!r.expr.includes('cimmeria-')) continue;
    (EXEMPT[`${f}:${r.job}`] ? exempt : guarded).push({ f, ...r });
  }
}

test('routing: 30 guarded lines, exemptions are exactly the two reported ones', () => {
  assert.equal(guarded.length, 30);
  assert.deepEqual(exempt.map((r) => `${r.f}:${r.job}`).sort(), Object.keys(EXEMPT).sort());
  for (const [key, reason] of Object.entries(EXEMPT)) {
    assert.ok(reason.length > 0);
    const [f, job] = key.split(':');
    assert.match(jobIf(read(f), job), /main|schedule/, key);
  }
});

for (const [name, ctx, selfHosted] of CONTEXTS) {
  test(`routing: ${name} -> ${selfHosted ? 'self-hosted' : 'hosted'}`, () => {
    for (const r of guarded) {
      const label = evalExpr(r.expr, ctx);
      const where = `${r.f}:${r.line} (${r.job}) -> ${label}`;
      if (selfHosted) assert.match(label, /^cimmeria-/, where);
      else assert.equal(label, r.expr.includes('cimmeria-windows') ? 'windows-latest' : 'ubuntu-latest', where);
    }
  });
}

test('routing: revert proof, without the factory clause a factory/ branch lands on the colo', () => {
  const clause = /startsWith\(github\.head_ref \|\| github\.ref_name, 'factory\/'\) \|\| /;
  const factory = CONTEXTS.find(([n]) => n === 'factory head_ref')[1];
  const push = CONTEXTS.find(([n]) => n === 'factory push')[1];
  for (const r of guarded) {
    assert.match(r.expr, clause, `${r.f}:${r.line} has the clause`);
    const stripped = r.expr.replace(clause, '');
    assert.match(evalExpr(stripped, factory), /^cimmeria-/, `${r.f}:${r.line}`);
    assert.match(evalExpr(stripped, push), /^cimmeria-/, `${r.f}:${r.line}`);
  }
});

// Triggers that run a fork's code with the base repo's secrets. None exists today; an
// entry needs a reason and must show it runs no factory code.
const EXEMPT_TRIGGERS = {};
const RISKY_TRIGGER = /\b(workflow_run|pull_request_target)\b/;

test('triggers: no workflow uses workflow_run or pull_request_target', () => {
  const found = workflows.filter((f) => read(f).split('\n').some((l) => !/^\s*#/.test(l) && RISKY_TRIGGER.test(l)));
  assert.deepEqual(found.sort(), Object.keys(EXEMPT_TRIGGERS).sort());
  for (const [f, reason] of Object.entries(EXEMPT_TRIGGERS)) assert.ok(reason.length > 0, f);
});

test('routing: the factory job is literal ubuntu-latest, so no context changes it', () => {
  const block = read('test.yml').match(/^  factory:\n(?:(?!  \S).*\n)*/m)?.[0] ?? '';
  assert.match(block, /^    needs: changes$/m);
  assert.equal(block.match(/^    runs-on: (.+)$/m)?.[1], 'ubuntu-latest');
});

const comment = (body, type = 'User') => ({
  github: { event: { issue: { pull_request: {} }, comment: { body, user: { type } } } },
});

for (const [file, cmd] of [['release-on-comment.yml', '/release'], ['launcher-release-on-comment.yml', '/release-launcher']]) {
  test(`comment guard: ${file}`, () => {
    const cond = jobIf(read(file), 'dispatch');
    assert.ok(cond, 'job if found');
    assert.equal(truthy(evalExpr(cond, comment(cmd))), true);
    assert.equal(truthy(evalExpr(cond, comment(cmd, 'Bot'))), false);
    assert.equal(truthy(evalExpr(cond, comment(`${cmd}\n<!-- cimmeria-factory:hop=1 agent=triage -->`))), false);
  });
}

test('senpai: a Bot sender is skipped', () => {
  const cond = jobIf(read('senpai-review.yml'), 'review');
  const ctx = (type) => ({
    github: {
      event_name: 'workflow_dispatch',
      actor: 'human',
      event: { sender: { type } },
    },
  });
  assert.equal(truthy(evalExpr(cond, ctx('User'))), true);
  assert.equal(truthy(evalExpr(cond, ctx('Bot'))), false);
});

function truthy(v) {
  return !(v === null || v === '' || v === false);
}
