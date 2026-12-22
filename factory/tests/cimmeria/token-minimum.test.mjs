// Token permissions, exactly (D-R4-35). Each job that makes an App token asks for what its calls need: no less, or
// GitHub answers 403 in a live run, and no more. A lane job's writes come from ROWS in client.mjs. Reads, and the jobs
// that do not use codeClient, are listed here by hand. token-permissions.test.mjs holds the maximum.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROWS } from '../../cimmeria/code/client.mjs';

const WORKFLOWS = fileURLToPath(new URL('../../../.github/workflows/', import.meta.url));
const TOKEN_ACTION = 'actions/create-github-app-token@';
// Reading FACTORY_PAUSED, FACTORY_CODE and FACTORY_MODE live, before each write.
const LIVE = 'actions-variables: read';
const READS = ['actions: read', 'contents: read', 'pull-requests: read'];

const writesOf = (job) => ROWS[job].flatMap((row) => row.needs);
const sorted = (perms) => [...new Set(perms)].sort();

// One list of permissions per App token step, in file order. `live: true` adds LIVE to each.
const TABLE = {
  'factory-code.yml/admit': { steps: [[...writesOf('admit'), ...READS]], live: true },
  'factory-plan.yml/admit': { steps: [[...writesOf('plan'), ...READS]], live: true },
  'factory-plan.yml/post_research': { steps: [writesOf('plan')], live: true },
  'factory-plan.yml/post_refine': { steps: [writesOf('plan')], live: true },
  'factory-plan.yml/post_plan': { steps: [writesOf('plan')], live: true },
  'factory-code-sweep.yml/sweep': { steps: [[...writesOf('sweep'), 'actions: read']], live: true },
  'factory-code-round.yml/note_code': { steps: [writesOf('note')], live: true },
  'factory-code-round.yml/push': { steps: [writesOf('push')], live: true },
  'factory-code-round.yml/note_push': { steps: [writesOf('note')], live: true },
  'factory-code-round.yml/pr': { steps: [writesOf('pr')], live: true },
  'factory-code-round.yml/outcome': { steps: [writesOf('outcome')], live: true },
  'factory-code-probe.yml/push': { steps: [writesOf('push')], live: true },
  'factory-claim.yml/claim': { steps: [['issues: write']], live: true },
  'factory-effects.yml/apply': { steps: [['issues: write']], live: true },
  'factory-notice.yml/notice': { steps: [['issues: write']], live: true },
  'factory-rollup.yml/rollup': { steps: [['issues: write']], live: true },
  'factory-admission.yml/admit': { steps: [['issues: read']] },
  // The command job writes while the factory is paused, by design, so it has no live check.
  'factory-command.yml/command': { steps: [['issues: write'], ['actions-variables: write']] },
};

/** Each App token step of one workflow, as { key: '<file>/<job>', perms }. Jobs sit at two spaces, steps at six. */
function tokenSteps(file, text) {
  const lines = text.split(/\r?\n/);
  const found = [];
  let job = null;
  for (let i = lines.indexOf('jobs:') + 1; i < lines.length; i += 1) {
    job = /^ {2}([\w-]+):\s*$/.exec(lines[i])?.[1] ?? job;
    if (!lines[i].includes('uses:') || !lines[i].includes(TOKEN_ACTION)) continue;
    const perms = [];
    for (let k = i + 1; k < lines.length && !/^ {0,6}\S/.test(lines[k]); k += 1) {
      const m = /^\s*permission-([a-z-]+: (?:read|write))\s*(?:#.*)?$/.exec(lines[k]);
      if (m) perms.push(m[1]);
    }
    found.push({ key: `${file}/${job}`, perms });
  }
  return found;
}

const files = readdirSync(WORKFLOWS).filter((f) => f.startsWith('factory') || f === 'cimmeria-factory.yml');
const steps = files.flatMap((file) => tokenSteps(file, readFileSync(join(WORKFLOWS, file), 'utf8')));

test('every job that makes an App token is in the table, and every table entry is a real job', () => {
  assert.deepEqual([...new Set(steps.map((s) => s.key))].sort(), Object.keys(TABLE).sort());
});

test('each App token asks for exactly the permissions its job needs', () => {
  for (const [key, { steps: want, live = false }] of Object.entries(TABLE)) {
    const got = steps.filter((s) => s.key === key).map((s) => sorted(s.perms));
    assert.deepEqual(got, want.map((perms) => sorted(live ? [...perms, LIVE] : perms)), key);
  }
});

test('every write row names the permissions it needs', () => {
  for (const [job, rows] of Object.entries(ROWS)) {
    for (const row of rows) {
      assert.ok(Array.isArray(row.needs) && row.needs.length > 0, `${job} ${row.method} ${row.re}`);
      for (const need of row.needs) assert.match(need, /^(issues|pull-requests|contents): write$/);
    }
  }
});

test('a comment on a pull request needs pull-requests write as well as issues write', () => {
  const row = ROWS.outcome.find((r) => r.ok(['', '7'], {}, { pr: 7 }));
  assert.deepEqual(sorted(row.needs), ['issues: write', 'pull-requests: write']);
});
