import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { evalExpr, jobIf } from '../../cimmeria/workflow-guards.mjs';
import { LANE } from '../../cimmeria/code/lane.mjs';

// The code lane's caller and sweep: when admit starts, how many rounds run, the concurrency group, the label, and the
// permissions each round job grants. These are the checks a rename or a loosened guard would break.

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const read = (name) => readFileSync(resolve(root, '.github/workflows', name), 'utf8');
const code = read('factory-code.yml');
const sweep = read('factory-code-sweep.yml');
const round = read('factory-code-round.yml');

/** jobs: the lines under each job key of `text`, keyed by job name. Only the `jobs:` section is read. */
function jobs(text) {
  const out = {};
  let cur = null;
  for (const line of text.slice(text.indexOf('\njobs:')).split('\n')) {
    const m = /^ {2}([A-Za-z0-9_-]+):\s*$/.exec(line);
    if (m) {
      cur = m[1];
      out[cur] = [];
    } else if (cur) {
      out[cur].push(line);
    }
  }
  return out;
}

/** liveLines: the lines of `text` that are not comments. */
function liveLines(text) {
  return text.split('\n').filter((line) => !/^\s*#/.test(line)).join('\n');
}

const ROUND_USES = /uses: \.\/\.github\/workflows\/factory-code-round\.yml/;

test('admit starts only with the lane on, triage mode and the build label', () => {
  const cond = jobIf(code, 'admit');
  assert.ok(cond, 'admit has an if');
  const cases = [];
  for (const FACTORY_CODE of [undefined, 'off', 'on']) {
    for (const FACTORY_MODE of ['off', 'triage']) {
      for (const label of ['factory:build', 'factory:opt-in']) {
        const vars = { FACTORY_MODE };
        if (FACTORY_CODE !== undefined) vars.FACTORY_CODE = FACTORY_CODE;
        const starts = evalExpr(cond, { vars, github: { event: { label: { name: label } } } }) === true;
        if (starts) cases.push({ FACTORY_CODE, FACTORY_MODE, label });
      }
    }
  }
  assert.deepEqual(cases, [{ FACTORY_CODE: 'on', FACTORY_MODE: 'triage', label: 'factory:build' }]);
  const sweepCond = jobIf(sweep, 'sweep');
  assert.equal(evalExpr(sweepCond, { vars: { FACTORY_CODE: 'on' } }), true);
  assert.equal(evalExpr(sweepCond, { vars: { FACTORY_CODE: 'off' } }), false);
  assert.equal(evalExpr(sweepCond, { vars: {} }), false);
});

test('the lane runs fixRounds + 1 rounds, each with its own round number', () => {
  const j = jobs(code);
  const names = Object.keys(j).filter((n) => j[n].some((l) => ROUND_USES.test(l)));
  assert.equal(names.length, LANE.fixRounds + 1);
  names.forEach((name, i) => {
    const input = j[name].find((l) => /^ {6}round: '\d+'$/.test(l));
    assert.equal(input, `      round: '${i}'`, name);
  });
});

test('the concurrency group sits on admit only, with cancel-in-progress false', () => {
  const j = jobs(code);
  assert.ok(j.admit.includes('    concurrency:'), 'admit has concurrency');
  assert.ok(j.admit.includes('      group: factory-code-admit-${{ github.event.issue.number }}'));
  assert.ok(j.admit.includes('      cancel-in-progress: false'));
  for (const name of Object.keys(j).filter((n) => n !== 'admit')) {
    assert.ok(!j[name].some((l) => /^ {4}concurrency:/.test(l)), `${name} has no concurrency`);
  }
  assert.equal(/^concurrency:/m.test(code), false, 'the workflow has no concurrency');
});

test('the label in the workflow is the lane label', () => {
  const m = /label\.name == '([^']+)'/.exec(jobIf(code, 'admit'));
  assert.ok(m, 'admit tests the label name');
  assert.equal(m[1], LANE.label);
  assert.match(code, /types: \[labeled\]/);
});

test('the sweep writes no label and calls no model', () => {
  const live = liveLines(sweep);
  assert.equal(/label/i.test(live), false, 'no label word in a live line');
  assert.equal(/claude|CLAUDE_|factory-inference|\bmodel\b/i.test(live), false, 'no model in a live line');
  assert.match(live, /node factory\/cimmeria\/code\/sweep\.mjs/);
  assert.match(sweep, /cron: '17,47 \* \* \* \*'/);
});

test('each round job grants the round permissions as reads and the brief upload needs state start', () => {
  const union = {};
  for (const line of round.split('\n')) {
    const m = /^ {6}([a-z-]+): (read|write)$/.exec(line);
    if (m) union[m[1]] = m[2];
  }
  assert.ok(Object.keys(union).length > 0, 'the round declares permissions');
  for (const [key, value] of Object.entries(union)) assert.equal(value, 'read', key);
  assert.equal(/^ {6}[a-z-]+: write$/m.test(code), false, 'no write permission in the caller');

  const j = jobs(code);
  for (const name of Object.keys(j).filter((n) => j[n].some((l) => ROUND_USES.test(l)))) {
    const start = j[name].indexOf('    permissions:');
    assert.ok(start >= 0, `${name} declares permissions`);
    const granted = {};
    for (const line of j[name].slice(start + 1)) {
      const m = /^ {6}([a-z-]+): (\w+)$/.exec(line);
      if (!m) break;
      granted[m[1]] = m[2];
    }
    assert.deepEqual(granted, union, name);
  }

  assert.match(code, /if: steps\.admit\.outputs\.state == 'start'\s+uses: actions\/upload-artifact/);
});
