import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { marker, parseMarkers, latestHop, latestRound, incomingHop, nextHop } from '../lib/hop.mjs';
import { route, classifySender, ROSTER, harnessOnly, HOSTED_AREAS, projectOnlyFor } from '../lib/routes.mjs';
import { validate } from '../lib/validate.mjs';
import { planEffects, allowedLabels, isFactoryBranch, pushTarget, pushPlan, perfStatus, perfReport, stopEffects } from '../lib/effects.mjs';
import { buildPrompt, issueBlock } from '../lib/prompts.mjs';
import { repoFromRemote } from '../lib/github.mjs';
import { extractStructured, finishRun, runArgs, telemetry, staleReason, dispatchPrNumber } from '../cli.mjs';
import { findSpec, pinComment, latestPin, resolveContract, sha256 } from '../lib/contract.mjs';
import { stripUnknown } from '../lib/validate.mjs';
import { mkdtempSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { MAX_HOPS, MAX_FIX_ROUNDS, LABELS, factoryBotLogin } from '../lib/config.mjs';
const loadSchema = (agent) => JSON.parse(readFileSync(join(ROOT, `factory/schemas/${agent}.json`), 'utf8'));

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const env = { FACTORY_BOT_LOGIN: 'cimmeria-factory[bot]' };
const human = { login: 'rhea-dev', type: 'User' };
const bot = { login: 'cimmeria-factory[bot]', type: 'Bot' };
const repo = { full_name: 'o/r' };
const issue = (n, labels = []) => ({ number: n, labels: labels.map((name) => ({ name })) });

test('hop markers round-trip and the latest marker wins', () => {
  assert.equal(marker(2, 'triage'), '<!-- cimmeria-factory:hop=2 agent=triage -->');
  assert.deepEqual(parseMarkers(`x ${marker(1)} y ${marker(3, 'a')}`), [{ hop: 1, agent: null, round: 0 }, { hop: 3, agent: 'a', round: 0 }]);
  assert.equal(latestHop(['body', marker(4, 'a'), 'human comment', marker(1, 'b')]), 1);
  assert.equal(latestHop([]), 0);
  assert.throws(() => marker(-1));
});

test('humans restart the chain; the chain halts after MAX_HOPS', () => {
  assert.equal(incomingHop({ senderIsHuman: true, threadTexts: [marker(4)] }), 0);
  assert.equal(incomingHop({ senderIsHuman: false, dispatchHop: 3 }), 3);
  assert.equal(incomingHop({ senderIsHuman: false, threadTexts: [marker(2)] }), 2);
  assert.equal(nextHop(MAX_HOPS - 1), MAX_HOPS);
  assert.equal(nextHop(MAX_HOPS), null);
});

test('sender classification', () => {
  assert.equal(classifySender(human, env), 'human');
  assert.equal(classifySender(bot, env), 'factory');
  assert.equal(classifySender({ login: 'dependabot[bot]', type: 'Bot' }, env), 'other-bot');
});

test('issue routing: open → triage, labels → spec-writer/architect', () => {
  const r = (action, extra = {}) => route('issues', { action, sender: human, issue: issue(7), ...extra }, { env });
  assert.equal(r('opened').wake[0].agent, 'triage');
  assert.equal(r('labeled', { label: { name: LABELS.needsSpec } }).wake[0].agent, 'spec-writer');
  assert.equal(r('labeled', { label: { name: LABELS.needsPlan } }).wake[0].agent, 'architect');
  assert.equal(r('closed').wake.length, 0);
  assert.equal(route('issues', { action: 'opened', sender: human, issue: issue(7, [LABELS.halted]) }, { env }).wake.length, 0);
});

test('spec:approved: only a human; kind picks the implementer', () => {
  const full = { brief: { id: 1 }, plan: { id: 2 } };
  const approve = (sender, labels, spec = full) => route('issues', { action: 'labeled', sender, label: { name: LABELS.specApproved }, issue: issue(9, labels) }, { env, spec });
  assert.equal(approve(human, ['kind:systems']).wake[0].agent, 'cpp-implementer');
  assert.equal(approve(human, ['kind:story']).wake[0].agent, 'story-writer');
  assert.equal(approve(human, ['kind:content']).wake[0].agent, 'content-builder');
  assert.equal(approve(human, ['kind:chore']).wake[0].agent, 'cpp-implementer');
  assert.equal(approve(human, ['kind:bug']).wake[0].agent, 'cpp-implementer');
  // re-approval after a block is the retry: it routes and clears the blocker, with no refusal
  const retry = approve(human, ['kind:story', 'blocker']);
  assert.equal(retry.wake[0].agent, 'story-writer');
  assert.equal(retry.wake[0].clearedBlocker, true);
  assert.deepEqual(retry.clearBlocker, { issue: 9 });
  assert.equal(retry.notice, undefined);
  assert.equal(approve(human, ['kind:story']).clearBlocker, undefined);
  // nothing is guessed: no kind, two kinds, a blocker, a missing brief or (systems) plan each refuse with a notice
  for (const [labels, spec, why] of [
    [[], full, /no kind label/], [['kind:systems', 'kind:story'], full, /exactly one/],
    [['kind:story'], {}, /brief/], [['kind:systems'], { brief: { id: 1 } }, /plan/],
  ]) {
    const r = approve(human, labels, spec);
    assert.equal(r.wake.length, 0, String(labels));
    assert.match(r.notice, why);
  }
  assert.equal(approve(human, ['kind:story'], { brief: { id: 1 } }).wake[0].agent, 'story-writer');   // only systems needs a plan
  const v = approve(bot, ['kind:systems']);
  assert.equal(v.wake.length, 0);
  assert.match(v.gateViolation, /only a human/);
});

test('other bots wake nothing', () => {
  assert.equal(route('issues', { action: 'opened', sender: { login: 'x[bot]', type: 'Bot' }, issue: issue(1) }, { env }).wake.length, 0);
});

test('pull requests: reviewers wake; forks and drafts do not', () => {
  const pr = (action, over = {}) => ({ action, sender: human, repository: repo, pull_request: { number: 3, draft: false, labels: [], head: { ref: 'factory/issue-1', sha: 'abc', repo }, ...over } });
  const names = (r) => r.wake.map((w) => w.agent).sort();
  assert.deepEqual(names(route('pull_request', pr('opened'), { env })), ['code-reviewer', 'test-engineer']);
  assert.deepEqual(names(route('pull_request', pr('synchronize'), { env, files: ['Content/Data/Story/Dialogue.csv'] })), ['code-reviewer', 'originality-reviewer']);
  assert.equal(route('pull_request', pr('opened', { head: { ref: 'x', sha: 'a', repo: { full_name: 'fork/r' } } }), { env }).wake.length, 0);
  assert.equal(route('pull_request', pr('opened', { draft: true }), { env }).wake.length, 0);
});

test('dispatch, workflow_run and tag routing', () => {
  const d = (action, client_payload) => route('repository_dispatch', { action, sender: bot, client_payload }, { env });
  const live = { open: true, halted: false, fork: false, headRef: 'factory/issue-4', headSha: 's4' };
  const bf = (pr, p = { pr: 4, head_ref: 'factory/issue-4', head_sha: 's4' }) => route('repository_dispatch', { action: 'build.failed', sender: bot, client_payload: p }, { env, pr });
  assert.equal(bf(live).wake[0].agent, 'build-doctor');
  assert.equal(bf(live, {}).wake.length, 0);
  for (const over of [{ open: false }, { halted: true }, { fork: true }, { headSha: 'newer' }, { headRef: 'other' }]) assert.equal(bf({ ...live, ...over }).wake.length, 0, JSON.stringify(over));
  assert.equal(bf(undefined).wake.length, 0);
  assert.equal(d('playtest.reported', { notes: 'x' }).wake[0].agent, 'playtest-analyst');
  assert.equal(d('session.summary', {}).wake.length, 0);
  const run = (conclusion, head = repo, files, prs = [{ number: 7 }]) => route('workflow_run', { sender: human, repository: repo, workflow_run: { name: 'Factory CI', conclusion, head_repository: head, head_branch: 'b', head_sha: 's', pull_requests: prs } }, { env, files });
  assert.equal(run('success').wake[0].agent, 'perf-sentinel', 'a PR with an unknown file list is measured');
  assert.equal(run('success').wake[0].skipCapture, undefined);
  assert.equal(run('failure').wake.length, 0);
  assert.equal(run('success', { full_name: 'fork/r' }).wake.length, 0);
  // main commits are not measured again; their PR was
  assert.equal(run('success', repo, undefined, []).wake.length, 0);
  // runtime paths are measured on the Windows box; everything else is "not affected" on the hosted lane
  for (const f of ['Source/SkidPatrolSkid/Private/X.cpp', 'Config/DefaultEngine.ini', 'lore-manifest.json', 'scripts/unreal/perf.ps1', 'factory/perf-budget.json']) {
    const w = run('success', repo, ['docs/a.md', f]).wake[0];
    assert.equal(w.skipCapture, undefined, f);
    assert.equal(w.lane ?? 'windows', 'windows', f);
  }
  for (const f of ['docs/a.md', 'factory/cli.mjs', 'Content/Data/Story/Missions.csv', '.github/workflows/factory.yml', 'README.md']) {
    const w = run('success', repo, [f]).wake[0];
    assert.equal(w.skipCapture, true, f);
    assert.equal(w.lane, 'hosted', f);
  }
  const tag = route('push', { ref: 'refs/tags/v0.1.0', sender: human }, { env });
  assert.deepEqual(tag.wake[0].subject, { type: 'tag', tag: 'v0.1.0' });
});

test('factory.reconcile: an issue repair wakes its agent at the planned hop and round, and nothing else', () => {
  // the live issue: open, approved by a human, unhalted, no pull request yet
  const live = { open: true, halted: false, approved: true, approvedBy: 'human', openPr: false };
  const rec = (client_payload, over = {}) => route('repository_dispatch', { action: 'factory.reconcile', sender: bot, client_payload }, { env, issue: live, ...over });
  const issueRepair = (over = {}) => ({ subject: { type: 'issue', number: 12 }, wake: 'cpp-implementer', hop: 1, round: 0, ...over });
  const ok = rec(issueRepair());
  assert.equal(ok.wake.length, 1);
  assert.equal(ok.wake[0].agent, 'cpp-implementer');
  assert.equal(ok.wake[0].hop, 1);
  assert.equal(ok.wake[0].round, 0);
  // every hop 1..MAX_HOPS is accepted; 0 and past the cap are refused (the chain is halted)
  for (let hop = 1; hop <= MAX_HOPS; hop++) assert.equal(rec(issueRepair({ hop })).wake.length, 1, `hop ${hop}`);
  assert.equal(rec(issueRepair({ hop: 0 })).wake.length, 0);
  assert.equal(rec(issueRepair({ hop: MAX_HOPS + 1 })).wake.length, 0);
  // rounds 0..MAX_FIX_ROUNDS are accepted; past the cap is refused
  assert.equal(rec(issueRepair({ round: MAX_FIX_ROUNDS })).wake.length, 1);
  assert.equal(rec(issueRepair({ round: MAX_FIX_ROUNDS + 1 })).wake.length, 0);
  // unknown agents and missing subject numbers are refused
  assert.equal(rec(issueRepair({ wake: 'nobody' })).wake.length, 0);
  assert.equal(rec(issueRepair({ subject: { type: 'issue' } })).wake.length, 0);
  // a subject type the route does not know is refused
  assert.equal(rec(issueRepair({ subject: { type: 'tag', number: 3 } })).wake.length, 0);
});

test('factory.reconcile: an issue repair is refused unless the live issue is open, approved by a human, unhalted and without a PR', () => {
  const rec = (issue) => route('repository_dispatch', {
    action: 'factory.reconcile', sender: bot,
    client_payload: { subject: { type: 'issue', number: 12 }, wake: 'cpp-implementer', hop: 1, round: 0 },
  }, { env, issue });
  const live = { open: true, halted: false, approved: true, approvedBy: 'human', openPr: false };
  assert.equal(rec(live).wake.length, 1);
  // a bot-added spec:approved never wakes an implementer, even when the label is on the issue
  const botApproved = rec({ ...live, approvedBy: 'cimmeria-factory[bot]' });
  assert.equal(botApproved.wake.length, 0);
  assert.match(botApproved.ignore, /was not set by a human/);
  assert.equal(rec({ ...live, approvedBy: null }).wake.length, 0);
  // closed, halted, not approved, a PR already open, a pull request, or an issue that could not be read
  assert.match(rec({ ...live, open: false }).ignore, /is closed/);
  assert.match(rec({ ...live, halted: true }).ignore, /is halted/);
  assert.match(rec({ ...live, approved: false }).ignore, /is not approved/);
  assert.match(rec({ ...live, openPr: true }).ignore, /already has an open pull request/);
  assert.match(rec({ pull: true }).ignore, /is a pull request/);
  assert.match(rec(undefined).ignore, /could not be read/);
  assert.equal(rec({ ...live, open: false }).wake.length, 0);
});

test('factory.reconcile: a PR repair wakes only for the live head it names', () => {
  const live = { open: true, halted: false, fork: false, headRef: 'factory/issue-4', headSha: 's4', agent: 'cpp-implementer' };
  const prRepair = (over = {}) => ({
    subject: { type: 'pr', number: 4, headRef: 'factory/issue-4', headSha: 's4' }, wake: 'code-reviewer', hop: 2, round: 0, ...over,
  });
  const rec = (pr, over = {}) => route('repository_dispatch', { action: 'factory.reconcile', sender: bot, client_payload: prRepair(over) }, { env, pr });
  const w = rec(live).wake;
  assert.equal(w.length, 1);
  assert.equal(w[0].agent, 'code-reviewer');
  assert.equal(w[0].hop, 2);
  // a fixer wake on a review round keeps the round
  const fix = rec(live, { wake: 'cpp-implementer', round: 3 }).wake;
  assert.equal(fix.length, 1);
  assert.equal(fix[0].round, 3);
  // refused: the head moved, the PR is halted, closed or a fork, or the PR cannot be read
  for (const over of [{ open: false }, { halted: true }, { fork: true }, { headSha: 'newer' }, { headRef: 'other' }]) {
    assert.equal(rec({ ...live, ...over }).wake.length, 0, JSON.stringify(over));
  }
  assert.equal(rec(undefined).wake.length, 0);
  // a reconcile repair that names a round past the cap is refused even on a live PR
  assert.equal(rec(live, { wake: 'cpp-implementer', round: MAX_FIX_ROUNDS + 1 }).wake.length, 0);
});

test('factory.reconcile: a PR repair honours the opt-out and wakes only the PR agent, the fixer or a reviewer', () => {
  const live = { open: true, halted: false, fork: false, headRef: 'factory/issue-4', headSha: 's4', agent: 'cpp-implementer' };
  const prRepair = (wake) => ({ subject: { type: 'pr', number: 4, headRef: 'factory/issue-4', headSha: 's4' }, wake, hop: 2, round: 0 });
  const rec = (pr, wake) => route('repository_dispatch', { action: 'factory.reconcile', sender: bot, client_payload: prRepair(wake) }, { env, pr });
  // a human who opted out gets no repair, whoever would be woken
  assert.equal(rec({ ...live, noAutofix: true }, 'code-reviewer').wake.length, 0);
  // any other roster agent is refused on a PR, even on a factory branch
  assert.equal(rec(live, 'story-writer').wake.length, 0);
  assert.equal(rec(live, 'triage').wake.length, 0);
  // the factory PR's own implementer, the review-fixer and the two reviewers are allowed
  for (const w of ['cpp-implementer', 'review-fixer', 'code-reviewer', 'originality-reviewer']) {
    assert.equal(rec(live, w).wake.length, 1, w);
  }
  // a human PR is repaired only when opted in, and then only by the review-fixer or a reviewer
  const human = { open: true, halted: false, fork: false, headRef: 'feature/x', headSha: 'h4', agent: null };
  const humanRepair = (wake) => ({ subject: { type: 'pr', number: 4, headRef: 'feature/x', headSha: 'h4' }, wake, hop: 2, round: 0 });
  const recHuman = (pr, wake) => route('repository_dispatch', { action: 'factory.reconcile', sender: bot, client_payload: humanRepair(wake) }, { env, pr });
  assert.equal(recHuman(human, 'review-fixer').wake.length, 0);
  const optedIn = { ...human, autofix: true };
  assert.equal(recHuman(optedIn, 'review-fixer').wake.length, 1);
  assert.equal(recHuman(optedIn, 'cpp-implementer').wake.length, 0);
});

test('every wake carries the roster lane, model and effort', () => {
  const w = route('issues', { action: 'opened', sender: human, issue: issue(1) }, { env }).wake[0];
  assert.deepEqual({ lane: w.lane, model: w.model, effort: w.effort }, ROSTER.triage);
});

test('label allowlist never passes gate labels', () => {
  assert.deepEqual(allowedLabels(['kind:story', 'spec:approved', 'area:ai', 'factory:halted', 'needs-spec']), ['kind:story', 'area:ai']);
});

test('factory branch names', () => {
  assert.ok(isFactoryBranch('factory/issue-12'));
  for (const bad of ['main', 'factory/../main', 'factory/x.lock', 'factory/', 'feature/x', 'factory/a b']) assert.ok(!isFactoryBranch(bad), bad);
});

test('pushTarget only ever names a factory branch', () => {
  const pr = (headRef) => ({ type: 'pr', number: 2, headRef });
  assert.equal(pushTarget('cpp-implementer', { status: 'ready', branch: 'factory/issue-2' }), 'factory/issue-2');
  assert.equal(pushTarget('cpp-implementer', { status: 'blocked', branch: 'factory/issue-2' }), null);
  assert.equal(pushTarget('story-writer', { status: 'ready', branch: 'main' }), null);
  assert.equal(pushTarget('test-engineer', { committed: true }, pr('factory/issue-2')), 'factory/issue-2');
  // a human's branch is never pushed: the commits go to a factory branch for a PR into it
  assert.equal(pushTarget('test-engineer', { committed: true }, pr('steve/feature')), 'factory/pr-2-tests');
  assert.equal(pushTarget('test-engineer', { committed: true }, pr('-x/../main')), null);
  assert.equal(pushTarget('build-doctor', { fixed: false }, pr('factory/issue-2')), null);
  assert.equal(pushTarget('code-reviewer', { verdict: 'approve' }, pr('factory/issue-2')), null);
});

test('effects are signed with the hop marker and refuse non-factory branches', () => {
  const subject = { type: 'issue', number: 5 };
  const fx = planEffects('cpp-implementer', { status: 'ready', branch: 'factory/issue-5', title: 'T', body_markdown: 'B' }, { hop: 3, subject });
  const pr = fx.find((e) => e.op === 'createPr');
  assert.match(pr.body, /Closes #5/);
  assert.deepEqual(parseMarkers(pr.body).at(-1), { hop: 3, agent: 'cpp-implementer', round: 0 });
  assert.throws(() => planEffects('cpp-implementer', { status: 'ready', branch: 'main', title: 'T', body_markdown: 'B' }, { hop: 3, subject }), /not a factory/);
});

test('validate catches schema violations', () => {
  const schema = JSON.parse(readFileSync(join(ROOT, 'factory/schemas/test-engineer.json'), 'utf8'));
  assert.deepEqual(validate(schema, { committed: true, summary_markdown: 's', tests_added: [] }), []);
  assert.ok(validate(schema, { committed: 'yes', summary_markdown: 's', tests_added: [] }).length);
  assert.ok(validate(schema, { committed: true, summary_markdown: 's', tests_added: [], extra: 1 }).length);
  assert.ok(validate(schema, { committed: true }).length);
});

test('extractStructured prefers structured_output, falls back to a JSON block', () => {
  assert.deepEqual(extractStructured({ structured_output: { a: 1 } }), { a: 1 });
  assert.deepEqual(extractStructured({ result: 'Done.\n```json\n{"b":2}\n```' }), { b: 2 });
  assert.throws(() => extractStructured({ result: 'no json here' }));
  // current CLI: an array of events, the answer on the last result event
  const events = [{ type: 'system', subtype: 'init' }, { type: 'assistant' }, { type: 'result', subtype: 'success', structured_output: { c: 3 }, result: '{"c":3}' }];
  assert.deepEqual(extractStructured(events), { c: 3 });
  // a failed run is reported as such, not parsed from prose
  assert.throws(() => extractStructured([{ type: 'result', subtype: 'error_max_turns', num_turns: 60, result: '{"summary":"x"}' }]), /error_max_turns after 60 turns/);
});

test('repoFromRemote parses https and ssh remotes', () => {
  assert.equal(repoFromRemote('https://github.com/SandboxServers/skid-patrol-2219.git'), 'SandboxServers/skid-patrol-2219');
  assert.equal(repoFromRemote('git@github.com:a/b.git'), 'a/b');
});

test('roster, schemas, prompts and agent files agree', { skip: 'R3: reads plugins/cimmeria-factory/agents' }, () => {
  const agentsDir = join(ROOT, 'plugins/cimmeria-factory/agents');
  const files = readdirSync(agentsDir).filter((f) => f.endsWith('.md'));
  assert.deepEqual(files.map((f) => f.slice(0, -3)).sort(), Object.keys(ROSTER).sort());
  for (const f of files) {
    const name = f.slice(0, -3);
    const fm = readFileSync(join(agentsDir, f), 'utf8').match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? '';
    const field = (k) => fm.match(new RegExp(`^${k}:\\s*(.+)$`, 'm'))?.[1].trim();
    assert.equal(field('name'), name, `${f} name`);
    assert.equal(field('model'), ROSTER[name].model, `${f} model`);
    assert.equal(field('effort'), ROSTER[name].effort, `${f} effort`);
    assert.ok(field('description'), `${f} description`);
    if (ROSTER[name].lane === 'cloud') continue; // docs-keeper runs as a scheduled task, not through the CLI
    JSON.parse(readFileSync(join(ROOT, 'factory/schemas', `${name}.json`), 'utf8'));
    assert.match(buildPrompt(name, { subject: { type: 'issue', number: 1, headRef: 'factory/x', headSha: 'abc' }, hop: 1, event: 'test', data: {} }), /structured result/);
  }
});

test('factory runs skip permission checks and pass model, effort and schema', () => {
  const args = runArgs('triage', { model: 'haiku', effort: 'low' }, {}, '{}');
  assert.ok(args.includes('--dangerously-skip-permissions'));
  assert.equal(args[args.indexOf('-p') + 1], '--plugin-dir', 'prompt goes on stdin, not as an argument');
  assert.ok(!args.includes('--allowedTools') && !args.includes('--permission-mode'));
  assert.deepEqual([args[args.indexOf('--model') + 1], args[args.indexOf('--effort') + 1], args[args.indexOf('--json-schema') + 1]], ['haiku', 'low', '{}']);
});

test('content-builder lists Lore assets in the PR, and only Content/ binaries validate', async () => {
  const { loreAssetsNote } = await import('../lib/effects.mjs');
  const { validate } = await import('../lib/validate.mjs');
  const { readFileSync } = await import('node:fs');
  assert.equal(loreAssetsNote({}), '');
  const note = loreAssetsNote({ lore_assets: ['Content/Maps/E1M01.umap'] }, { runUrl: 'https://example.test/run' });
  assert.match(note, /Binary assets for Lore/);
  assert.match(note, /manifest\.txt/);
  assert.match(note, /`Content\/Maps\/E1M01\.umap`/);
  const schema = JSON.parse(readFileSync(new URL('../schemas/content-builder.json', import.meta.url)));
  const base = { status: 'ready', branch: 'factory/issue-1', title: 't', body_markdown: 'b' };
  assert.equal(validate(schema, { ...base, lore_assets: ['Content/Maps/E1M01.umap'] }).length, 0);
  assert.ok(validate(schema, { ...base, lore_assets: ['Source/evil.cpp'] }).length > 0);
  assert.ok(validate(schema, { ...base, lore_assets: ['Content/../x.uasset'] }).length > 0);
});

test('perf-sentinel: the factory capture, bound to the commit, sets the status; the agent never does', () => {
  const subject = { type: 'pr', number: 7, headSha: 'abc', headRef: 'steve/x' };
  const perf = (out, capture) => planEffects('perf-sentinel', { budget_ms: 6.5, report_markdown: 'r', ...out }, { hop: 1, subject, perf: capture }).find((f) => f.op === 'status');
  const ok = (p95, over = {}) => ({ status: 'ok', sha: 'abc', budget_ms: 8, frame: { p95 }, ...over });
  assert.equal(perf({ within_budget: false, frame_ms: null }, ok(5.1)).state, 'success');   // the agent's word loses
  assert.equal(perf({ within_budget: true, frame_ms: 1 }, ok(9.2)).state, 'failure');
  // a capture of another commit is no evidence for this one
  const stale = perf({ within_budget: true, frame_ms: 1 }, ok(5, { sha: 'old' }));
  assert.equal(stale.state, 'error');
  assert.match(stale.description, /measured old/);
  assert.equal(perf({ within_budget: true, frame_ms: 1 }, ok(5, { sha: undefined })).state, 'error');
  // nothing to measure: a pass during bootstrap, a failure once capture is required
  const na = perf({ within_budget: true, frame_ms: null }, { status: 'unaffected', sha: 'abc', required: true });
  assert.equal(na.state, 'success', 'no runtime change passes even when a capture is required');
  assert.match(na.description, /^Not affected/);
  const boot = perf({ within_budget: true, frame_ms: null }, { status: 'no-scene', sha: 'abc' });
  assert.equal(boot.state, 'success');
  assert.match(boot.description, /^Not measured/);
  assert.equal(perf({ within_budget: true, frame_ms: null }, { status: 'no-project', sha: 'abc' }).state, 'success');
  assert.equal(perf({ within_budget: true, frame_ms: null }, { status: 'no-scene', sha: 'abc', required: true }).state, 'failure');
  const failed = perf({ within_budget: true, frame_ms: null }, { status: 'failed', sha: 'abc', reason: 'no CSV profile produced' });
  assert.equal(failed.state, 'error');
  assert.match(failed.description, /no CSV/);
  // no factory capture at all: even a confident agent number (27 ms "within budget") is not evidence
  assert.equal(perf({ within_budget: true, frame_ms: 27 }).state, 'error');
  assert.equal(perfStatus(undefined, subject).state, 'error');
  assert.ok(perfStatus({ status: 'failed', sha: 'abc', reason: 'x'.repeat(500) }, subject).description.length <= 140);
});


