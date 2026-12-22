import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

// Static checks on .github/workflows/factory-code-round.yml and factory-code-review.yml (its review job): the table of
// jobs, the secrets each job names, the order of the code job's steps, and the options the workflows give the two
// programs (read from their own source text).

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const text = readFileSync(resolve(root, '.github/workflows/factory-code-round.yml'), 'utf8');
const lines = text.split('\n');
const reviewText = readFileSync(resolve(root, '.github/workflows/factory-code-review.yml'), 'utf8');
const reviewLines = reviewText.split('\n');
const allLines = [...lines, ...reviewLines];

// The text of one job: from its `  <name>:` line up to the next key at the same indent.
function jobBlock(name, from = name === 'review' ? reviewLines : lines) {
  const start = from.indexOf(`  ${name}:`);
  assert.ok(start >= 0, `job ${name} exists`);
  let end = start + 1;
  while (end < from.length && !/^  \S/.test(from[end])) end++;
  return from.slice(start, end).join('\n');
}

// The text of one step, from the line that holds the marker up to the next step.
function stepText(job, marker) {
  const ls = job.split('\n');
  const i = ls.findIndex((l) => l.includes(marker));
  assert.ok(i >= 0, `step with ${marker} exists`);
  let end = i + 1;
  while (end < ls.length && !/^ {6}- /.test(ls[end])) end++;
  return ls.slice(i, end).join('\n');
}

function needsOf(job) {
  const m = job.match(/^ {4}needs: (.+)$/m);
  return m ? m[1].replace(/[[\]]/g, '').split(',').map((s) => s.trim()) : [];
}

function valueOf(job, key) {
  const m = job.match(new RegExp(`^ {4}${key}: (.+)$`, 'm'));
  return m ? m[1] : null;
}

function permissionsOf(job) {
  const ls = job.split('\n');
  const i = ls.findIndex((l) => l === '    permissions:' || l === '    permissions: {}');
  assert.ok(i >= 0, 'job has permissions');
  if (ls[i] === '    permissions: {}') return {};
  const out = {};
  for (let j = i + 1; j < ls.length && /^ {6}\S/.test(ls[j]); j++) {
    const [k, v] = ls[j].trim().split(': ');
    out[k] = v;
  }
  return out;
}

const jobs = ['code', 'note_code', 'push', 'note_push', 'pr', 'review', 'ci_wait', 'outcome'];
const secrets = ['CLAUDE_CODE_OAUTH_TOKEN', 'FACTORY_APP_PRIVATE_KEY', 'FACTORY_PUSH_APP_PRIVATE_KEY'];

test('the file is a workflow_call with no top-level permission and no forbidden trigger', () => {
  for (const src of [text, reviewText]) {
    assert.match(src, /^on:\n {2}workflow_call:\n/m);
    assert.match(src, /^permissions: \{\}$/m);
    assert.doesNotMatch(src, /workflow_run|pull_request_target|secrets: inherit/);
    assert.doesNotMatch(src, /always\(\)|failure\(\)|cancelled\(\)/);
  }
});

test('the jobs keep their needs, conditions, Environments, time limits and permissions', () => {
  const table = {
    code: { needs: [], if: null, env: 'factory-inference', timeout: '120', perms: { contents: 'read' } },
    note_code: { needs: ['code'], if: "needs.code.outputs.state == 'stop'", env: 'factory-app', timeout: '5', perms: {} },
    push: {
      needs: ['code'],
      if: "needs.code.outputs.state == 'done'",
      env: 'factory-push',
      timeout: '15',
      perms: { contents: 'read', issues: 'read' },
    },
    note_push: { needs: ['push'], if: "needs.push.outputs.state == 'stop'", env: 'factory-app', timeout: '5', perms: {} },
    pr: { needs: ['push'], if: "needs.push.outputs.state == 'done'", env: 'factory-app', timeout: '10', perms: {} },
    review: { needs: [], if: null, env: 'factory-inference', timeout: '60', perms: { contents: 'read' } },
    ci_wait: {
      needs: ['pr', 'push'],
      if: "needs.pr.outputs.state == 'done'",
      env: null,
      timeout: '75',
      perms: { actions: 'read', contents: 'read', 'pull-requests': 'read' },
    },
    outcome: { needs: ['review', 'ci_wait', 'pr'], if: null, env: 'factory-app', timeout: '10', perms: {} },
  };
  for (const name of jobs) {
    const job = jobBlock(name);
    const want = table[name];
    assert.deepEqual(needsOf(job), want.needs, `${name} needs`);
    assert.equal(valueOf(job, 'if'), want.if, `${name} condition`);
    assert.equal(valueOf(job, 'environment'), want.env, `${name} environment`);
    assert.equal(valueOf(job, 'timeout-minutes'), want.timeout, `${name} time limit`);
    assert.deepEqual(permissionsOf(job), want.perms, `${name} token permissions`);
    assert.equal(valueOf(job, 'runs-on'), 'ubuntu-latest', `${name} runner`);
  }
});

test('no job names two of the three secrets', () => {
  for (const name of jobs) {
    const names = new Set([...jobBlock(name).matchAll(/secrets\.(\w+)/g)].map((m) => m[1]));
    assert.ok(names.size <= 1, `${name} names ${[...names].join(', ')}`);
    for (const n of names) assert.ok(secrets.includes(n), `${name} names a known secret`);
  }
});

test('the push job runs no model, no cargo, no setup action and no program from a download', () => {
  const push = jobBlock('push');
  assert.doesNotMatch(push, /code-run|cargo|factory-code-setup|lockdown|\$CONTROL|sudo/);
  assert.doesNotMatch(push, /(bash|sh|node) "?\$ART/);
  assert.match(push, /node factory\/cimmeria\/code\/push\.mjs check/);
  assert.match(push, /if: steps\.check\.outputs\.state == 'done'\n {8}uses: actions\/create-github-app-token@/);
});

test('the model steps take the brief, the workspace and the out folder, and never the token in an argument', () => {
  const codeRun = allLines.filter((l) => l.includes('code-run.mjs'));
  assert.equal(codeRun.length, 2, 'one implementer and one reviewer line');
  for (const l of codeRun) {
    assert.match(l, /--brief "\$ART\/code-brief\/brief\.json" --workspace "\$WORK" --out "\$OUT"/);
    assert.doesNotMatch(l, /CLAUDE_CODE_OAUTH_TOKEN|secrets\./);
  }
  assert.match(jobBlock('code'), /code-run\.mjs" --role implementer /);
  assert.match(jobBlock('review'), /code-run\.mjs" --role reviewer /);
});

test('both coder jobs copy the checkout after prepare, and lockdown, the model and collect name only the copy', () => {
  for (const job of ['code', 'review']) {
    const block = jobBlock(job);
    const prepare = block.indexOf('- name: prepare the workspace');
    const copy = block.search(/- name: give the (coder|reviewer) a copy of the checkout\n/);
    const lock = block.search(/- name: lock the (coder|reviewer) user down\n/);
    assert.ok(prepare > -1 && prepare < copy && copy < lock, `${job}: the copy sits between prepare and lockdown`);
    assert.match(block.slice(copy, lock), /cp -a "\$GITHUB_WORKSPACE" "\$RUNNER_TEMP\/work"\n\s+echo "WORK=\$RUNNER_TEMP\/work" >> "\$GITHUB_ENV"/);
    assert.match(block.slice(prepare, copy), /workspace\.mjs prepare --repo "\$GITHUB_WORKSPACE" /);
    const used = block.split('\n').filter((l) => /lockdown\.sh|code-run\.mjs|workspace\.mjs" collect /.test(l));
    assert.ok(used.length >= 2, `${job}: lockdown and the model are named`);
    for (const l of used) {
      assert.doesNotMatch(l, /\$GITHUB_WORKSPACE/, `${job}: ${l.trim()}`);
      assert.match(l, /"\$WORK"/, `${job}: ${l.trim()}`);
    }
  }
});

test('after the lockdown the runner user runs no cargo, rustc or rustup', () => {
  for (const job of ['code', 'review']) {
    const block = jobBlock(job);
    const lock = block.search(/- name: lock the (coder|reviewer) user down\n/);
    assert.ok(lock > -1, job);
    assert.doesNotMatch(block.slice(lock), /\b(cargo|rustc|rustup)\b/, job);
  }
});

test('the lane leaves out the same crates as test.yml', () => {
  const ci = readFileSync(resolve(root, '.github/workflows/test.yml'), 'utf8').replace(/\r\n/g, '\n');
  const want = ci.match(/^ {2}WORKSPACE_EXCLUDES: >-\n((?: {4}--exclude \S+\n)+)/m)[1].match(/--exclude \S+/g).join(' ');
  const probe = readFileSync(resolve(root, '.github/workflows/factory-code-probe.yml'), 'utf8');
  for (const src of [text, reviewText, probe]) {
    const got = [...src.matchAll(/^ {6}WORKSPACE_EXCLUDES: (.+?)\r?$/gm)].map((m) => m[1]);
    assert.ok(got.length > 0, 'the variable is set');
    for (const value of got) assert.equal(value, want);
  }
});

test('the code job runs prepare, lockdown, the model, the kill, collect, the kill, export and upload in that order', () => {
  const code = jobBlock('code');
  const order = [
    '- name: prepare the workspace',
    '- name: lock the coder user down',
    '- name: run the coder',
    "- name: stop the coder's processes\n",
    '- name: collect the coder',
    "- name: stop the coder's processes again",
    '- id: export',
    "- name: upload the round's code artifact",
  ];
  let at = -1;
  for (const marker of order) {
    const i = code.indexOf(marker);
    assert.ok(i > at, `${marker} comes after the step before it`);
    at = i;
  }
});

test('push, code and review download the earlier round only when there is one', () => {
  const code = jobBlock('code');
  const push = jobBlock('push');
  const review = jobBlock('review');
  for (const [job, name] of [
    [code, 'download the feedback of the earlier round'],
    [code, 'download the patch of the earlier round'],
    [push, 'download the push of the earlier round'],
    [review, 'download the feedback of the earlier round'],
  ]) {
    assert.match(job, new RegExp(`- name: ${name}\\n {8}if: inputs\\.previous_round != ''\\n`));
  }
  assert.match(push, /name: push-r\$\{\{ inputs\.previous_round \}\}/);
  assert.match(review, /name: feedback-r\$\{\{ inputs\.previous_round \}\}/);
  assert.match(stepText(review, '- name: run the reviewer'), /--feedback "\$ART\/feedback-r\$PREVIOUS_ROUND\/feedback\.json"/);
  assert.match(review, /^ {6}PREVIOUS_ROUND: \$\{\{ inputs\.previous_round \}\}$/m);
  assert.match(stepText(review, '- name: run the reviewer'), /code-run\.mjs" --role reviewer [^\n]*"\$\{extra\[@\]\}"/);
});

test('the outcome job downloads the round\'s code and review artifacts and gives their folders to finish', () => {
  const outcome = jobBlock('outcome');
  const download = stepText(outcome, '- name: download the round\'s artifacts');
  assert.match(download, /pattern: '\*-r\$\{\{ inputs\.round \}\}'/);
  const finish = stepText(outcome, 'outcome.mjs finish');
  assert.match(finish, /--code-dir "\$ART\/code-r\$ROUND"/);
  assert.match(finish, /--review-dir "\$ART\/review-r\$ROUND"/);
  assert.match(reviewText, /name: review-r\$\{\{ inputs\.round \}\}/);
});

test('the round calls the review workflow with its three inputs, the model token and a read-only token', () => {
  assert.equal(jobBlock('review', lines).trimEnd(), [
    '  review:',
    '    needs: [pr, push]',
    "    if: needs.pr.outputs.state == 'done'",
    '    permissions:',
    '      contents: read',
    '    uses: ./.github/workflows/factory-code-review.yml',
    '    with:',
    '      round: ${{ inputs.round }}',
    '      previous_round: ${{ inputs.previous_round }}',
    '      base_sha: ${{ inputs.base_sha }}',
    '    secrets:',
    '      CLAUDE_CODE_OAUTH_TOKEN: ${{ secrets.CLAUDE_CODE_OAUTH_TOKEN }}',
  ].join('\n'));
  const jobNames = reviewText.slice(reviewText.indexOf('\njobs:')).match(/^ {2}[\w-]+:$/gm);
  assert.deepEqual(jobNames, ['  review:'], 'the review workflow has one job');
  assert.deepEqual([...reviewText.matchAll(/secrets\.(\w+)/g)].map((m) => m[1]), ['CLAUDE_CODE_OAUTH_TOKEN']);
});

test('the review job uses the reviewer role for the model and the export, and runs no collect', () => {
  const review = jobBlock('review');
  assert.match(stepText(review, '- name: run the reviewer'), /--role reviewer/);
  assert.match(stepText(review, '- id: export'), /--role reviewer/);
  assert.doesNotMatch(review, /collect/);
});

test('the collect step keeps the four factory switches and never names the model token', () => {
  const collect = stepText(jobBlock('code'), '- name: collect the coder');
  const preserved = (collect.match(/--preserve-env=(\S+)/)?.[1] ?? '').split(',');
  for (const v of ['FACTORY_MODE', 'FACTORY_CODE', 'FACTORY_PAUSED_SNAPSHOT', 'FACTORY_BOT_LOGIN']) {
    assert.match(collect, new RegExp(`${v}: `));
    assert.ok(preserved.includes(v), `${v} is in the --preserve-env list of collect`);
  }
  assert.doesNotMatch(collect, /CLAUDE_CODE_OAUTH_TOKEN/);
});

test('the App token asks for contents write alone in push, and for issues and pull requests in pr', () => {
  const push = jobBlock('push');
  assert.equal(push.split('permission-contents: write').length - 1, 1);
  assert.doesNotMatch(push, /permission-pull-requests/);
  const pr = jobBlock('pr');
  assert.match(pr, /permission-issues: write\n {10}permission-pull-requests: write/);
});

test('the push App token also reads the repository variables, and asks for nothing else new', () => {
  const push = jobBlock('push');
  assert.deepEqual(
    [...push.matchAll(/^ {10}(permission-[\w-]+: \w+)$/gm)].map((m) => m[1]),
    ['permission-contents: write', 'permission-actions-variables: read'],
  );
});

test('pr exports its state, and the pr and outcome uploads and the review and ci_wait jobs wait for it', () => {
  assert.match(jobBlock('pr'), /^ {6}state: \$\{\{ steps\.pr\.outputs\.state \}\}$/m);
  assert.match(jobBlock('pr'), /- name: upload the round's pull request artifact\n {8}if: steps\.pr\.outputs\.state == 'done'\n/);
  assert.match(jobBlock('outcome'), /- name: upload the round's feedback artifact\n {8}if: steps\.finish\.outputs\.state != 'stop'\n/);
  assert.match(jobBlock('ci_wait'), /^ {4}if: needs\.pr\.outputs\.state == 'done'$/m);
  assert.match(jobBlock('review', lines), /^ {4}if: needs\.pr\.outputs\.state == 'done'$/m);
});

test('ci_wait checks each failed id before it uses it', () => {
  const ci = jobBlock('ci_wait');
  assert.match(ci, /\[\[ "\$id" =~ \^\[0-9\]\+\$ \]\]/);
  assert.match(ci, /tail -c 60000/);
});

test('every run step reads no inputs, event or needs value directly', () => {
  let runIndent = -1;
  allLines.forEach((l) => {
    if (/^ *run: /.test(l)) {
      runIndent = l.search(/\S/);
      return;
    }
    if (runIndent >= 0 && l.trim() !== '' && l.search(/\S/) <= runIndent) runIndent = -1;
    if (runIndent >= 0) assert.doesNotMatch(l, /\$\{\{ (inputs|github\.event|needs)\./, `run line: ${l}`);
  });
});

test('every option the workflow gives workspace.mjs or code-run.mjs is in that program source', () => {
  const src = {
    workspace: readFileSync(resolve(root, 'factory/cimmeria/code/workspace.mjs'), 'utf8'),
    codeRun: readFileSync(resolve(root, 'factory/cimmeria/code/code-run.mjs'), 'utf8'),
  };
  const camel = (o) => o.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
  const seen = [];
  for (const l of allLines) {
    if (!/workspace\.mjs|code-run\.mjs|extra\+=\(/.test(l)) continue;
    const program = /code-run\.mjs|--feedback/.test(l) ? 'codeRun' : 'workspace';
    for (const m of l.matchAll(/--([a-z][a-z-]*)/g)) {
      if (m[1] === 'preserve-env') continue;
      seen.push([program, m[1]]);
    }
  }
  assert.ok(seen.length > 10, 'the options were found');
  for (const [program, opt] of seen) {
    const ok = src[program].includes(`--${opt}`) || new RegExp(`\\b${camel(opt)}\\b`).test(src[program]);
    assert.ok(ok, `${program} source names --${opt}`);
  }
});

test('no job-level env uses the runner context', () => {
  for (const name of jobs) {
    const m = jobBlock(name).match(/^ {4}env:\n((?: {6}.*\n)+)/m);
    if (m) assert.doesNotMatch(m[1], /runner\./, name);
  }
});

test('collect runs as the coder', () => {
  const step = stepText(jobBlock('code'), "name: collect the coder's change");
  assert.match(step, /sudo -u coder [^\n]*\\\n[^\n]*workspace\.mjs" collect /);
});

test('the push job passes on its own stop code', () => {
  assert.ok(jobBlock('push').includes('code: ${{ steps.push.outputs.code || steps.check.outputs.code }}'));
});

test('the model jobs set the build variables the coder inherits', () => {
  for (const name of ['code', 'review']) {
    for (const key of ['DATABASE_URL', 'WORKSPACE_EXCLUDES', 'CARGO_INCREMENTAL', 'CARGO_PROFILE_DEV_DEBUG', 'CARGO_PROFILE_TEST_DEBUG']) {
      assert.match(jobBlock(name), new RegExp(`^ {6}${key}: `, 'm'), `${name} ${key}`);
    }
  }
});
