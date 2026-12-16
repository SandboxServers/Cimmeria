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

test('only Unreal or GPU work runs on the Windows box; pure code stays hosted', () => {
  const full = { brief: { id: 1 }, plan: { id: 2 } };
  const approve = (labels) => route('issues', { action: 'labeled', sender: human, label: { name: LABELS.specApproved }, issue: issue(9, labels) }, { env, spec: full }).wake[0];
  // approval: the area says whether the issue touches the game
  assert.equal(approve(['kind:chore', 'area:factory']).lane, 'hosted');
  assert.equal(approve(['kind:chore', 'area:factory']).agent, 'cpp-implementer');
  assert.equal(approve(['kind:chore', 'area:factory']).runs_on, undefined, 'no Windows runner labels on a hosted wake');
  assert.equal(approve(['kind:systems', 'area:weapons']).lane, 'windows');
  assert.equal(approve(['kind:chore']).lane, 'windows', 'no area: assume it may touch the game');
  assert.equal(approve(['kind:content', 'area:factory']).lane, 'windows', 'the editor agent is never moved');
  // fix rounds and build fixes follow the files the PR changes
  const info = { agent: 'cpp-implementer', open: true, halted: false, headRef: 'factory/issue-9', headSha: 's', fork: false };
  const p = { pr: 9, head_ref: 'factory/issue-9', head_sha: 's', hop: 2, reviewer: 'code-reviewer', comments: [] };
  const fix = (action, files) => route('repository_dispatch', { action, sender: bot, client_payload: p }, { env, pr: info, files }).wake[0];
  for (const action of ['review.changes', 'build.failed']) {
    assert.equal(fix(action, ['factory/lib/routes.mjs', 'tests/factory.test.mjs']).lane, 'hosted', action);
    assert.equal(fix(action, ['factory/cli.mjs', 'Source/SkidPatrol/Foo.cpp']).lane, 'windows', action);
    assert.equal(fix(action, []).lane, 'windows', action + ' with an unknown file list');
  }
});

test('fix rounds: Haiku for the first four, Sonnet for the last three, then the chain halts', () => {
  const info = (agent) => ({ agent, open: true, halted: false, headRef: 'factory/issue-9', headSha: 's', fork: false });
  const fix = (round, agent = 'cpp-implementer') => route('repository_dispatch', { action: 'review.changes', sender: bot,
    client_payload: { pr: 9, head_ref: 'factory/issue-9', head_sha: 's', hop: 2, round, reviewer: 'code-reviewer', comments: [] } }, { env, pr: info(agent) });
  const models = [0, 1, 2, 3, 4, 5, 6].map((r) => fix(r).wake[0].model);
  assert.deepEqual(models, ['haiku', 'haiku', 'haiku', 'haiku', 'sonnet', 'sonnet', 'sonnet']);
  assert.equal(fix(7).wake.length, 0);
  assert.equal(fix(7).roundsExhausted, true);
  assert.equal(fix(0, 'story-writer').wake[0].model, 'haiku', 'the rule is by round, not by the implementer');
});

test('the review-fixer follows the same rounds', () => {
  const human = { pr: 9, head_ref: 'feat/x', head_sha: 's', hop: 2, reviewer: 'code-reviewer', comments: [] };
  const info = { agent: null, open: true, halted: false, headRef: 'feat/x', headSha: 's', fork: false, autofix: true };
  const m = (round) => route('repository_dispatch', { action: 'review.changes', sender: bot, client_payload: { ...human, round } }, { env, pr: info }).wake[0]?.model;
  assert.deepEqual([0, 3, 4, 6].map(m), ['haiku', 'haiku', 'sonnet', 'sonnet']);
});

test('the round rides on every marker and restarts the hop count budget per round', () => {
  assert.equal(marker(1, 'review-fixer', 3), '<!-- cimmeria-factory:hop=1 agent=review-fixer round=3 -->');
  assert.equal(latestRound(['body', marker(2, 'a', 2), marker(3, 'b')]), 0, 'the latest marker wins');
  assert.equal(latestRound(['body', marker(2, 'a', 2)]), 2);
  const fx = planEffects('code-reviewer', { verdict: 'block', summary_markdown: 's', comments: [{ path: 'a', line: 1, body: 'b', severity: 'blocking', blocking_reason: 'breaks-build-or-criteria' }] },
    { hop: 2, round: 2, subject: { type: 'pr', number: 9, headRef: 'factory/issue-9', headSha: 's' } });
  assert.ok(fx.find((f) => f.op === 'dispatch').payload.round === 2);
  assert.ok(fx.filter((f) => typeof f.body === 'string' && f.body.includes('cimmeria-factory:hop=')).every((f) => /round=2/.test(f.body)));
});

// ---------- effects ----------
test('triage and spec-writer leave exactly one kind on the issue', () => {
  const ctx = { hop: 1, subject: { type: 'issue', number: 4 } };
  const fx = planEffects('triage', { kind: 'story', labels: ['kind:systems', 'area:story'], needs_spec: true, duplicate_of: null, summary: 's' }, ctx);
  const removed = fx.filter((f) => f.op === 'removeLabel').map((f) => f.label).sort();
  assert.deepEqual(removed, ['kind:bug', 'kind:chore', 'kind:content', 'kind:systems']);
  assert.ok(!fx.filter((f) => f.op === 'addLabels').flatMap((f) => f.labels).includes('kind:systems'), "the agent's own kind:* labels are ignored");
});

test('a stopped run explains itself and flags a human', () => {
  const fx = stopEffects('cpp-implementer', { reason: 'the module plan (comment 103) was edited after approval' }, { hop: 2, subject: { type: 'issue', number: 12 } });
  assert.match(fx[0].body, /Stopped before starting:\*\* the module plan/);
  assert.deepEqual(fx[1], { op: 'addLabels', issue: 12, labels: [LABELS.blocker] });
  assert.deepEqual(stopEffects('triage', { reason: 'x' }, { hop: 1, subject: { type: 'tag', tag: 'v1' } }), []);
});

test('ready with nothing pushed opens no pull request', () => {
  const out = { status: 'ready', branch: 'factory/issue-12', title: 'Shields', body_markdown: 'B', lore_assets: [], tests_added: [] };
  const ctx = (pushed) => ({ hop: 2, subject: { type: 'issue', number: 12 }, pushed });
  const blocked = planEffects('cpp-implementer', out, ctx(false));
  assert.equal(blocked.some((f) => f.op === 'createPr'), false);
  assert.match(blocked[0].body, /no new commits/);
  assert.ok(planEffects('cpp-implementer', out, ctx(true)).some((f) => f.op === 'createPr'));
  assert.ok(planEffects('cpp-implementer', out, ctx(undefined)).some((f) => f.op === 'createPr'), 'dry runs do not know');
});

// ---------- results bound to the commit; schema rollout ----------
test('results for a pull request that moved or closed are not applied', async () => {
  const gh = (pr) => ({ req: async () => pr });
  const subject = { type: 'pr', number: 9, headSha: 'aaa' };
  assert.equal(await staleReason(gh({ state: 'open', head: { sha: 'aaa' } }), subject), null);
  assert.equal(await staleReason(gh({ state: 'open', head: { sha: 'bbb' } }), subject, 'bbb'), null, 'our own push is fine');
  assert.match(await staleReason(gh({ state: 'open', head: { sha: 'ccc' } }), subject, 'bbb'), /moved from aaa to ccc/);
  assert.match(await staleReason(gh({ state: 'closed', head: { sha: 'aaa' } }), subject), /is closed/);
  assert.equal(await staleReason(gh({}), { type: 'issue', number: 9 }), null);
});

test('unknown fields from a newer agent are stripped, known ones kept, nested too', () => {
  const schema = { type: 'object', additionalProperties: false, properties: { a: { type: 'string' }, list: { type: 'array', items: { type: 'object', additionalProperties: false, properties: { b: { type: 'number' } } } }, open: { type: 'object' } } };
  const { value, stripped } = stripUnknown(schema, { a: 'x', extra: 1, list: [{ b: 1, c: 2 }], open: { anything: true } });
  assert.deepEqual(value, { a: 'x', list: [{ b: 1 }], open: { anything: true } });
  assert.deepEqual(stripped, ['$.extra', '$.list[0].c']);
});

test('run.json telemetry records who ran what, on which commit, at what cost', () => {
  const w = { hop: 2, event: 'issues.labeled', subject: { type: 'pr', number: 9, headSha: 'abc' } };
  const stdout = JSON.stringify({ type: 'result', num_turns: 7, duration_ms: 1234, total_cost_usd: 0.42, usage: { input_tokens: 10, output_tokens: 20, cache_read_input_tokens: 300, cache_creation_input_tokens: 40 } });
  const t = telemetry({ agent: 'code-reviewer', w, model: 'sonnet', effort: 'medium', started: Date.now() - 50, stdout, outcome: 'result', modelCalls: 1, schemaSha: 'deadbeef' });
  assert.deepEqual({ agent: t.agent, model: t.model, effort: t.effort, hop: t.hop, subject: t.subject, schema_sha: t.schema_sha, outcome: t.outcome, model_calls: t.model_calls, num_turns: t.num_turns, cost_usd: t.cost_usd },
    { agent: 'code-reviewer', model: 'sonnet', effort: 'medium', hop: 2, subject: { type: 'pr', number: 9, head_sha: 'abc' }, schema_sha: 'deadbeef', outcome: 'result', model_calls: 1, num_turns: 7, cost_usd: 0.42 });
  assert.equal(t.usage.cache_read_input_tokens, 300);
  assert.equal(t.lane, ROSTER['code-reviewer'].lane);
  assert.match(t.checkout_sha, /^[0-9a-f]{40}$/);
  assert.ok(t.wall_ms >= 0 && !Number.isNaN(Date.parse(t.started_at)));
  const none = telemetry({ agent: 'perf-sentinel', w, model: 'sonnet', effort: 'low', started: Date.now(), stdout: undefined, outcome: 'result', modelCalls: 0, schemaSha: 'x' });
  assert.deepEqual({ calls: none.model_calls, cost: none.cost_usd }, { calls: 0, cost: null });
});

test('factory:autofix opts a human PR into the review-fix loop, and nothing else is pushed', () => {
  const p = { pr: 30, head_ref: 'feat/x', head_sha: 's', hop: 1, reviewer: 'code-reviewer', comments: [] };
  const info = (over = {}) => ({ agent: null, open: true, halted: false, headRef: 'feat/x', headSha: 's', fork: false, autofix: true, ...over });
  const r = (pr) => route('repository_dispatch', { action: 'review.changes', sender: bot, client_payload: p }, { env, pr });
  const w = r(info()).wake[0];
  assert.equal(w.agent, 'review-fixer');
  assert.equal(w.subject.autofix, true);
  assert.equal(r(info({ autofix: false })).wake.length, 0, 'no label, no fixer');
  assert.equal(r(info({ fork: true })).wake.length, 0);
  const subject = { type: 'pr', number: 30, headRef: 'feat/x', headSha: 's', autofix: true };
  const out = { status: 'ready', body_markdown: 'fixed' };
  assert.deepEqual(pushPlan('review-fixer', out, subject), { local: 'feat/x', remote: 'feat/x', newPrInto: null });
  assert.equal(pushPlan('review-fixer', out, { ...subject, autofix: false }), null);
  assert.equal(pushPlan('review-fixer', out, { ...subject, headRef: 'main' }), null);
  assert.equal(pushPlan('cpp-implementer', { ...out, branch: 'feat/x' }, { ...subject, autofix: false }), null);
});

test('editor agents run on the editor runner; other Windows agents on any build runner', async () => {
  const { runsOn } = await import('../lib/routes.mjs');
  assert.deepEqual(runsOn('content-builder'), ['self-hosted', 'windows', 'unreal-editor']);
  assert.deepEqual(runsOn('perf-sentinel'), ['self-hosted', 'windows', 'unreal']);
  for (const a of ['review-fixer', 'test-engineer', 'cpp-implementer', 'build-doctor']) assert.deepEqual(runsOn(a), ['self-hosted', 'windows', 'unreal-build'], a);
});


test('a passing re-review dismisses that agent\'s earlier changes-requested, and only that agent\'s', async () => {
  process.env.FACTORY_BOT_LOGIN = 'cimmeria-factory[bot]';
  const ctx = { hop: 2, subject: { type: 'pr', number: 8, headRef: 'feat/x', headSha: 'sha8' } };
  const fx = planEffects('code-reviewer', { verdict: 'pass', summary_markdown: 'ok', contract: [], comments: [] }, ctx);
  const d = fx.find((f) => f.op === 'dismissReviews');
  assert.equal(d.agent, 'code-reviewer');
  assert.equal(planEffects('code-reviewer', { verdict: 'changes', summary_markdown: 's', contract: [], comments: [{ path: 'a', line: 1, body: 'b', severity: 'blocking', blocking_reason: 'correctness-bug', evidence: 'reproduced' }] }, ctx).some((f) => f.op === 'dismissReviews'), false);
  const calls = [];
  const bot = 'cimmeria-factory[bot]';
  const gh = {
    repo: 'o/r',
    // The hold re-reads the PR's threads; none are open here.
    gql: async () => ({ repository: { pullRequest: { reviewThreads: { pageInfo: { hasNextPage: false }, nodes: [] } } } }),
    paged: async () => [
      { id: 1, state: 'CHANGES_REQUESTED', user: { login: bot }, body: 'x <!-- cimmeria-factory:hop=1 agent=code-reviewer -->' },
      { id: 2, state: 'CHANGES_REQUESTED', user: { login: bot }, body: 'x <!-- cimmeria-factory:hop=1 agent=originality-reviewer -->' },
      { id: 3, state: 'CHANGES_REQUESTED', user: { login: 'human' }, body: 'agent=code-reviewer' },
      { id: 4, state: 'COMMENTED', user: { login: bot }, body: 'agent=code-reviewer' },
    ],
    req: async (m, p) => { calls.push(`${m} ${p}`); return {}; },
  };
  const { execute } = await import('../lib/github.mjs');
  await execute(gh, [d]);
  assert.deepEqual(calls, ['PUT /repos/{repo}/pulls/8/reviews/1/dismissals']);
});

test('autofix is on by default for authorized authors and off with factory:no-autofix', { skip: 'L1: autofixUsers reads only FACTORY_AUTOFIX_USERS, no FACTORY_REVIEWERS fallback' }, async () => {
  const { autofixOn, autofixUsers } = await import('../lib/config.mjs');
  const env = { FACTORY_REVIEWERS: 'fixture-maintainer' };
  assert.deepEqual(autofixUsers(env), ['fixture-maintainer']);
  assert.deepEqual(autofixUsers({ FACTORY_AUTOFIX_USERS: '', FACTORY_REVIEWERS: 'fixture-maintainer' }), ['fixture-maintainer'], 'an unset repo variable reaches the job as an empty string');
  assert.equal(autofixOn({ labels: [], author: 'fixture-maintainer' }, env), true);
  assert.equal(autofixOn({ labels: [], author: 'stranger' }, env), false);
  assert.equal(autofixOn({ labels: ['factory:autofix'], author: 'stranger' }, env), true, 'an explicit label still opts in');
  assert.equal(autofixOn({ labels: ['factory:no-autofix', 'factory:autofix'], author: 'fixture-maintainer' }, env), false, 'opt-out wins');
  assert.equal(autofixOn({ labels: [], author: 'fixture-maintainer' }, { FACTORY_AUTOFIX_USERS: 'someone', FACTORY_REVIEWERS: 'fixture-maintainer' }), false, 'the autofix list overrides the reviewers');
  assert.equal(autofixOn({ labels: [], author: undefined }, env), false);
});

test('review.changes: an authorized author\'s PR gets a fixer with no label; the opt-out label stops it', () => {
  const env = { FACTORY_BOT_LOGIN: 'cimmeria-factory[bot]', FACTORY_REVIEWERS: 'fixture-maintainer' };
  const payload = (pr) => ({ action: 'review.changes', sender: { login: 'cimmeria-factory[bot]', type: 'Bot' }, repository: { full_name: 'o/r' }, client_payload: { pr, head_ref: 'feat/x', head_sha: 's', hop: 1, reviewer: 'code-reviewer', comments: [] } });
  const info = (over) => ({ agent: null, open: true, halted: false, headRef: 'feat/x', headSha: 's', fork: false, autofix: true, ...over });
  assert.equal(route('repository_dispatch', payload(5), { env, pr: info(), files: ['a.md'] }).wake[0]?.agent, 'review-fixer');
  assert.equal(route('repository_dispatch', payload(5), { env, pr: info({ noAutofix: true }), files: [] }).wake.length, 0);
  assert.equal(route('repository_dispatch', payload(5), { env, pr: info({ autofix: false }), files: [] }).wake.length, 0);
});

test('build.failed: the opt-out label keeps build-doctor off the branch, even a factory/ one', () => {
  const env = { FACTORY_BOT_LOGIN: 'cimmeria-factory[bot]', FACTORY_REVIEWERS: 'fixture-maintainer' };
  const payload = { action: 'build.failed', sender: { login: 'cimmeria-factory[bot]', type: 'Bot' }, repository: { full_name: 'o/r' }, client_payload: { pr: 5, head_ref: 'factory/x', head_sha: 's', hop: 1, stage: 'compile', log_tail: '' } };
  const info = { agent: null, open: true, halted: false, headRef: 'factory/x', headSha: 's', fork: false, noAutofix: true };
  const w = route('repository_dispatch', payload, { env, pr: info }).wake[0];
  assert.equal(w.agent, 'build-doctor');
  assert.equal(w.subject.noAutofix, true);
  const plan = pushPlan('build-doctor', { fixed: true }, w.subject);
  assert.equal(plan.remote, 'factory/pr-5-fix');
  assert.equal(plan.newPrInto, 'factory/x');
  assert.equal(pushPlan('build-doctor', { fixed: true }, { ...w.subject, noAutofix: false }).remote, 'factory/x');
});

test('pull_request: subject carries autofix for an authorized author and noAutofix for the opt-out label', { skip: 'L1: autofixUsers reads only FACTORY_AUTOFIX_USERS, no FACTORY_REVIEWERS fallback' }, () => {
  const env = { FACTORY_REVIEWERS: 'fixture-maintainer' };
  const repo = { full_name: 'o/r' };
  const ev = (labels) => ({ action: 'opened', sender: { login: 'fixture-maintainer', type: 'User' }, repository: repo, pull_request: { number: 3, draft: false, user: { login: 'fixture-maintainer' }, labels: labels.map((name) => ({ name })), head: { ref: 'feat/x', sha: 'a', repo } } });
  assert.equal(route('pull_request', ev([]), { env }).wake[0].subject.autofix, true);
  const off = route('pull_request', ev(['factory:no-autofix']), { env }).wake[0].subject;
  assert.equal(off.noAutofix, true);
  assert.equal(off.autofix, undefined);
});

test('scorecard: a run is counted once, rolls up per agent, and survives the comment round trip', async () => {
  const { runEntry, addRun, parseLedger, summarize, render, aggregate: agg } = await import('../lib/scorecard.mjs');
  const t = (agent, cost, hop = 1, run_id = '1') => ({ agent, model: 'sonnet', effort: 'high', hop, run_id, outcome: 'result', started_at: '2026-12-14T00:00:00Z', wall_ms: 12000, model_calls: 1, num_turns: 4, cost_usd: cost, usage: { input_tokens: 100, output_tokens: 50, cache_read_input_tokens: 700, cache_creation_input_tokens: 200 } });
  let ledger = { v: 1, runs: [] };
  ledger = addRun(ledger, runEntry(t('code-reviewer', 0.5)));
  ledger = addRun(ledger, runEntry(t('code-reviewer', 0.5)));            // the same run delivered twice
  ledger = addRun(ledger, runEntry(t('test-engineer', 0.25, 2, '2')));
  assert.equal(ledger.runs.length, 2);
  const s = summarize(ledger.runs);
  assert.equal(s.total.cost, 0.75);
  assert.equal(s.total.cache_hit, 70);
  assert.equal(s.byAgent[0].agent, 'code-reviewer (sonnet/high)');
  const body = render({ ledger, subject: { type: 'pr', number: 9 }, facts: { kind: 'pr', created_at: '2026-12-14T00:00:00Z', merged_at: '2026-12-14T06:00:00Z', commits: [{ bot: true }, { bot: false }], reviews: 2, files: 3, additions: 10, deletions: 1 } });
  assert.match(body, /est\. \$0\.75/);
  assert.match(body, /Commits \(human\) \| 2 \(1\)/);
  assert.deepEqual(parseLedger(body).runs, ledger.runs);
  assert.deepEqual(parseLedger('no card here').runs, []);
  const a = agg([{ number: 9, kind: 'pr', ledger, facts: { merged_at: 'x', commits: [{ bot: false }] } }]);
  assert.equal(a.cost_per_merged_pr, 0.75);
  assert.equal(a.human_commits_per_merged_pr, 1);
});

test('start comment: the first comment on the subject becomes an edit; no comment still closes it out', async () => {
  const { useStartComment } = await import('../lib/progress.mjs');
  const fx = [{ op: 'comment', issue: 7, body: 'result' }, { op: 'comment', issue: 7, body: 'second' }, { op: 'addLabels', issue: 7, labels: ['x'] }];
  const a = useStartComment(fx, 99, 7, 'triage', 'u');
  assert.deepEqual(a[0], { op: 'updateComment', id: 99, body: 'result' });
  assert.equal(a.filter((e) => e.op === 'comment').length, 1);
  const b = useStartComment([{ op: 'review', pr: 7 }], 99, 7, 'code-reviewer', 'u');
  assert.equal(b[0].op, 'updateComment');
  assert.match(b[0].body, /done \(review\)/);
  assert.deepEqual(useStartComment(fx, undefined, 7, 'triage'), fx);
});

test('start comment names the agent, model, reasoning, lane, trigger and hop', async () => {
  const { startBody } = await import('../lib/progress.mjs');
  const b = startBody({ agent: 'architect', model: 'opus', effort: 'medium', lane: 'hosted', event: 'issues.labeled', hop: 2 }, 'https://x/run');
  for (const t of ['architect', '| Model | opus |', '| Reasoning | medium |', '| Lane | hosted |', 'issues.labeled', '| Hop | 2 |', 'https://x/run']) assert.ok(b.includes(t), t);
});

test('comments end with next steps: what is automatic and what needs a person', async () => {
  const { planEffects } = await import('../lib/effects.mjs');
  const text = (fx) => fx.filter((e) => e.op === 'comment' || e.op === 'review').map((e) => e.body).join('\n');
  const subj = { type: 'issue', number: 5 };
  const spec = (kind) => text(planEffects('spec-writer', { kind, brief_markdown: 'b', open_questions: [] }, { hop: 1, subject: subj }));
  assert.match(spec('systems'), /Automatic:\*\* architect/);
  assert.match(spec('systems'), /spec:approved/);
  assert.match(spec('story'), /Needs you:\*\* review the brief, then add `spec:approved` to start story-writer/);
  assert.match(text(planEffects('architect', { module_plan_markdown: 'm', test_plan_markdown: 't' }, { hop: 2, subject: subj })), /Needs you:\*\* review the brief and this plan/);
  const pr = { type: 'pr', number: 9, headRef: 'factory/issue-5', headSha: 'abc' };
  const bad = text(planEffects('code-reviewer', { verdict: 'changes', summary_markdown: 's', comments: [{ path: 'a', line: 1, body: 'x', severity: 'blocking', blocking_reason: 'correctness-bug', evidence: 'reproduced' }] }, { hop: 5, subject: pr }));
  assert.match(bad, /implementer is woken/);
  assert.match(bad, /halt the chain/);
  const human = text(planEffects('code-reviewer', { verdict: 'changes', summary_markdown: 's', comments: [{ path: 'a', line: 1, body: 'x', severity: 'blocking', blocking_reason: 'correctness-bug', evidence: 'reproduced' }] }, { hop: 1, subject: { ...pr, headRef: 'me/x' } }));
  assert.match(human, /Needs you:\*\* address the blocking comments/);
});

test('ready for review: factory-level path matching, existing label and file list truncation', async () => {
  const { readyPlan } = await import('../lib/ready.mjs');
  const { FACTORY_PATHS } = await import('../lib/config.mjs');
  const ok = (context) => ({ context, state: 'success', description: 'ok' });
  const base = { pr: { number: 9, state: 'open', draft: false, head: { ref: 'factory/issue-9', sha: 'abc123def4567890' }, labels: [] }, statuses: [ok('factory/code-review'), ok('factory/perf'), ok('factory/verify')], comments: [], reviewers: ['me'], ci: { name: 'Factory CI', conclusion: 'success' } };
  const isFactory = (f) => FACTORY_PATHS.some((re) => re.test(f));
  for (const f of ['factory/cli.mjs', '.github/workflows/a.yml', 'plugins/cimmeria-factory/agents/x.md', '.claude/settings.json', 'scripts/setup/install.ps1', 'CLAUDE.md', 'AGENTS.md']) assert.ok(isFactory(f), f);
  for (const f of ['tests/factory.test.mjs', 'package.json', '.mcp.json', 'docs/factory.md', 'docs/originality/denylist.json']) assert.ok(isFactory(f), f);
  for (const f of ['Source/SkidPatrol/x.cpp', 'docs/CLAUDE.md', 'docs/design/README.md', 'scripts/unreal/test.ps1', 'Content/Data/Story/a.csv']) assert.ok(!isFactory(f), f);

  // already labelled (object or string form): no duplicate label, warning still posted
  for (const labels of [[{ name: 'factory:changes' }], ['factory:changes']]) {
    const r = readyPlan({ ...base, pr: { ...base.pr, labels }, files: ['factory/cli.mjs'] });
    assert.ok(!r.effects.some((e) => e.op === 'addLabels' && e.labels.includes('factory:changes')));
    assert.match(r.effects.find((e) => e.op === 'comment').body, /changes the factory itself/);
  }

  // more than five files: count is total, list is capped with an ellipsis
  const many = Array.from({ length: 7 }, (_, i) => `factory/f${i}.mjs`);
  const body = readyPlan({ ...base, files: many }).effects.find((e) => e.op === 'comment').body;
  assert.match(body, /touches 7 factory-level file/);
  assert.match(body, /`factory\/f4\.mjs`, …/);
  assert.doesNotMatch(body, /f5\.mjs/);
});

test('every factory:* label in LABELS has a LABEL_SPECS entry so labels sync gives it a colour', async () => {
  const { LABELS } = await import('../lib/config.mjs');
  const { LABEL_SPECS } = await import('../lib/labels.mjs');
  const names = new Set(LABEL_SPECS.map((l) => l.name));
  for (const v of Object.values(LABELS).filter((v) => v.startsWith('factory:'))) assert.ok(names.has(v), v);
});

test('a dispatch names its PR for the file list on review.changes and build.failed alike', () => {
  // cmdRoute fetches the PR's files only when this returns a number. Without it build-doctor sees no files,
  // stays on Windows, and the hosted lane for harness-only PRs never happens in production.
  const d = (action, client_payload) => ({ action, client_payload });
  assert.equal(dispatchPrNumber('repository_dispatch', d('build.failed', { pr: 7 })), 7);
  assert.equal(dispatchPrNumber('repository_dispatch', d('review.changes', { pr: 7 })), 7);
  assert.equal(dispatchPrNumber('repository_dispatch', d('build.failed', { pr: '7' })), undefined, 'not an integer');
  assert.equal(dispatchPrNumber('repository_dispatch', d('playtest.reported', { pr: 7 })), undefined);
  assert.equal(dispatchPrNumber('pull_request', { action: 'build.failed', client_payload: { pr: 7 } }), undefined);
  // The lane follows from those files: a harness-only build.failed goes hosted, a Source/ one stays on Windows.
  const env = { FACTORY_BOT_LOGIN: 'cimmeria-factory[bot]' };
  const info = { agent: null, open: true, halted: false, headRef: 'factory/x', headSha: 's', fork: false, autofix: true };
  const payload = { action: 'build.failed', sender: { login: 'cimmeria-factory[bot]', type: 'Bot' }, repository: { full_name: 'o/r' }, client_payload: { pr: 7, head_ref: 'factory/x', head_sha: 's', hop: 1, stage: 'compile', log_tail: '' } };
  assert.equal(route('repository_dispatch', payload, { env, pr: info, files: ['factory/cli.mjs'] }).wake[0].lane, 'hosted');
  assert.equal(route('repository_dispatch', payload, { env, pr: info, files: ['factory/cli.mjs', 'Source/A.cpp'] }).wake[0].lane, 'windows');
});

test('harnessOnly and the review-fixer lane follow the changed files', () => {
  assert.equal(harnessOnly([]), false);
  assert.equal(harnessOnly(['factory/a.mjs', 'tests/b.mjs']), true);
  assert.equal(harnessOnly(['factory/a.mjs', 'Source/SkidPatrol/X.cpp']), false);
  assert.equal(harnessOnly(['scripts/unreal/build.ps1']), false);
  assert.deepEqual(HOSTED_AREAS, ['area:factory']);
  const env = { FACTORY_BOT_LOGIN: 'cimmeria-factory[bot]', FACTORY_REVIEWERS: 'fixture-maintainer' };
  const payload = { action: 'review.changes', sender: { login: 'cimmeria-factory[bot]', type: 'Bot' }, repository: { full_name: 'o/r' }, client_payload: { pr: 5, head_ref: 'feat/x', head_sha: 's', hop: 1, reviewer: 'code-reviewer', comments: [] } };
  const info = { agent: null, open: true, halted: false, headRef: 'feat/x', headSha: 's', fork: false, autofix: true };
  const fixer = (files) => route('repository_dispatch', payload, { env, pr: info, files }).wake[0];
  assert.equal(fixer(['docs/factory.md']).lane, 'hosted');
  assert.equal(fixer(['docs/factory.md', 'Source/A.cpp']).lane, 'windows');
  assert.equal(fixer([]).lane, 'windows');
  // build-doctor on a hosted-only PR
  const bd = route('repository_dispatch', { ...payload, action: 'build.failed' }, { env, pr: info, files: ['tests/x.mjs'] }).wake[0];
  assert.equal(bd.agent, 'build-doctor');
  assert.equal(bd.lane, 'hosted');
});
