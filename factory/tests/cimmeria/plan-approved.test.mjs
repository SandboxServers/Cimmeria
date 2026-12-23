// The approved plan read back from the comments: the stage rules, the label time, the issue text and the age limit.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeBrief } from '../../cimmeria/code/brief.mjs';
import { LANE } from '../../cimmeria/code/lane.mjs';
import { approvedPlan } from '../../cimmeria/plan/approved.mjs';
import { planData } from '../../cimmeria/plan/stages.mjs';
import { renderPlanStatus } from '../../cimmeria/plan/status.mjs';
import { BOT, DEFAULT_CRITERIA, approvedComments } from './plan-fixture.mjs';

const CREATED = '2026-12-01T10:00:00Z';
const LABEL = Date.parse('2026-12-01T10:05:00Z');
const NOW = Date.parse('2026-12-02T10:00:00Z');
const ARGS = {
  botLogin: BOT,
  issue: 2404,
  title: 'Fix the reader',
  body: 'The reader drops a line.',
  labelMs: LABEL,
  nowMs: NOW,
  maxAgeDays: 14,
};

const check = (comments, fields = {}) => approvedPlan({ ...ARGS, comments, ...fields });
const refusedWith = (result, code) => {
  assert.equal(result.ok, false);
  assert.equal(result.code, code);
};
// A small change to the readable part of a comment: it no longer renders to the same text.
const nudge = (body) => body.replace('## ', '##  ');
const replaceAt = (comments, index, body) => comments.map((c, i) => (i === index ? { ...c, body } : c));

test('the helper comments pass and give the criteria, the plan and three hashes', () => {
  const comments = approvedComments();
  const result = check(comments);
  assert.equal(result.ok, true);
  assert.deepEqual(result.criteria.criteria, DEFAULT_CRITERIA);
  assert.equal(result.plan.parts[0].id, 'WP1');
  for (const stage of ['research', 'refine', 'plan']) {
    assert.match(result.hashes[stage], /^[0-9a-f]{64}$/);
  }
  assert.match(comments[0].body, new RegExp(`sha=${result.hashes.research}`));
  assert.match(comments[1].body, new RegExp(`sha=${result.hashes.refine}`));
  assert.match(comments[2].body, new RegExp(`sha=${result.hashes.plan}`));
  assert.equal(result.plan_comment.base_sha, '3'.repeat(40));
});

test('a changed character in any of the three comments is refused as PLAN_MISSING', () => {
  const comments = approvedComments();
  for (const index of [0, 1, 2]) {
    refusedWith(check(replaceAt(comments, index, nudge(comments[index].body))), 'PLAN_MISSING');
  }
});

test('a forged comment by a person, newer than the bot comments, changes nothing', () => {
  const comments = approvedComments();
  const forged = { id: 9000, body: nudge(comments[2].body), created_at: CREATED, updated_at: CREATED, user: { login: 'octo-person' } };
  assert.equal(check([...comments, forged]).ok, true);
});

test('a missing stage comment is refused as PLAN_MISSING', () => {
  const comments = approvedComments();
  refusedWith(check(comments.filter((c) => !c.body.includes('stage=refine'))), 'PLAN_MISSING');
});

test('an edited stage comment is refused as PLAN_MISSING', () => {
  const comments = approvedComments();
  const edited = comments.map((c, i) => (i === 1 ? { ...c, updated_at: '2026-12-01T10:02:00Z' } : c));
  refusedWith(check(edited), 'PLAN_MISSING');
});

test('a stage record for another issue is refused as PLAN_MISSING', () => {
  const result = check(approvedComments({ issue: 9999 }));
  refusedWith(result, 'PLAN_MISSING');
  assert.match(result.details, /for another issue/);
});

test('a stage that differs in gen, run, base_sha or issue_hash is refused as PLAN_MISSING', () => {
  const changes = {
    gen: 901,
    run: 457,
    base_sha: '4'.repeat(40),
    issue_hash: '5'.repeat(16),
  };
  for (const [key, value] of Object.entries(changes)) {
    const comments = approvedComments({ change: (stage, r) => (stage === 'refine' ? { ...r, [key]: value } : r) });
    const result = check(comments);
    refusedWith(result, 'PLAN_MISSING');
    assert.match(result.details, /another run or issue text/);
  }
});

test('a plan or criteria made from other earlier records is refused as PLAN_MISSING', () => {
  const otherResearch = { stage: 'research', sha: '6'.repeat(64) };
  const otherRefine = { stage: 'refine', sha: '6'.repeat(64) };
  const refineFrom = approvedComments({
    change: (stage, r) => (stage === 'refine' ? { ...r, from: [r.from[0], otherResearch] } : r),
  });
  refusedWith(check(refineFrom), 'PLAN_MISSING');
  const planFrom = approvedComments({
    change: (stage, r) => (stage === 'plan' ? { ...r, from: [r.from[0], r.from[1], otherRefine] } : r),
  });
  refusedWith(check(planFrom), 'PLAN_MISSING');
  const planFromResearch = approvedComments({
    change: (stage, r) => (stage === 'plan' ? { ...r, from: [r.from[0], otherResearch, r.from[2]] } : r),
  });
  assert.match(check(refineFrom).details, /refine stage was made from another research/);
  assert.match(check(planFromResearch).details, /plan stage was made from another research/);
});

test('an intake hash that differs between the stages is refused as PLAN_MISSING', () => {
  const comments = approvedComments({
    change: (stage, r) => (stage === 'plan' ? { ...r, from: [{ stage: 'intake', sha: '7'.repeat(64) }, ...r.from.slice(1)] } : r),
  });
  refusedWith(check(comments), 'PLAN_MISSING');
});

test('a stop verdict in the plan is refused as PLAN_MISSING', () => {
  const comments = approvedComments({ change: (stage, r) => (stage === 'plan' ? { ...r, verdict: 'stop' } : r) });
  refusedWith(check(comments), 'PLAN_MISSING');
});

test('a newer planning run that is running or stopped blocks the older plan', () => {
  for (const state of ['running', 'stopped']) {
    const newer = {
      id: 9000,
      body: renderPlanStatus({ issue: 2404, gen: 900, run: 457, state, stage: 'research' }),
      created_at: '2026-12-01T11:00:00Z',
      updated_at: '2026-12-01T11:00:00Z',
      user: { login: BOT },
    };
    refusedWith(check([...approvedComments(), newer]), 'PLAN_MISSING');
  }
});

// What the publisher posts for a too-big plan: the verdict stop, with too_big set.
const tooBig = (stage, r) => (stage === 'plan' ? { ...r, verdict: 'stop', data: { ...r.data, too_big: true } } : r);

test('a too-big plan as the publisher posts it is refused as PLAN_TOO_BIG', () => {
  for (const state of ['stopped', 'running']) {
    refusedWith(check(approvedComments({ state, change: tooBig })), 'PLAN_TOO_BIG');
  }
});

// A plan whose estimate is far past any numeric cap; too_big is what planData sets under the lane caps.
const huge = (stage, r) => {
  if (stage !== 'plan') return r;
  const data = { ...r.data, estimate: { files: 500, lines: 90000 } };
  const checked = planData({ ...data, verdict: 'go' }, { criteria: DEFAULT_CRITERIA, caps: LANE.caps });
  return { ...r, data: { ...data, too_big: checked.data.too_big } };
};

test('a huge plan under the lane caps is not refused for its size', () => {
  const result = check(approvedComments({ change: huge }));
  assert.equal(result.ok, true);
  assert.equal(result.plan.too_big, false);
});

test('a newer planning run blocks an older too-big plan as PLAN_MISSING', () => {
  const newer = {
    id: 9000,
    body: renderPlanStatus({ issue: 2404, gen: 900, run: 457, state: 'running', stage: 'research' }),
    created_at: '2026-12-01T11:00:00Z',
    updated_at: '2026-12-01T11:00:00Z',
    user: { login: BOT },
  };
  refusedWith(check([...approvedComments({ state: 'stopped', change: tooBig }), newer]), 'PLAN_MISSING');
});

test('the status of this run not done, or of another run or issue, blocks the plan', () => {
  const comments = approvedComments();
  refusedWith(check(comments.slice(0, 3)), 'PLAN_MISSING');
  for (const fields of [{ state: 'running' }, { state: 'stopped' }, { run: 457 }, { gen: 901 }, { issue: 2405 }]) {
    const body = renderPlanStatus({ issue: 2404, gen: 900, run: 456, state: 'done', stage: 'plan', ...fields });
    refusedWith(check(replaceAt(comments, 3, body)), 'PLAN_MISSING');
  }
});

test('a label in the same second as the plan is refused as PLAN_CHANGED', () => {
  refusedWith(check(approvedComments({ createdAt: CREATED }), { labelMs: Date.parse(CREATED) }), 'PLAN_CHANGED');
});

test('a label before the plan is refused as PLAN_CHANGED', () => {
  refusedWith(check(approvedComments({ createdAt: CREATED }), { labelMs: Date.parse('2026-12-01T09:59:00Z') }), 'PLAN_CHANGED');
});

test('an issue title edited after the plan is refused as PLAN_CHANGED', () => {
  refusedWith(check(approvedComments({ createdAt: CREATED }), { title: 'Fix the reader!' }), 'PLAN_CHANGED');
});

test('a label time that does not read is refused as PLAN_MISSING, never passed', () => {
  refusedWith(check(approvedComments({ createdAt: CREATED }), { labelMs: Number.NaN }), 'PLAN_MISSING');
  refusedWith(check(approvedComments({ createdAt: 'not a time' })), 'PLAN_MISSING');
});

test('a plan 15 days old is refused as PLAN_OLD, and continuing skips the age check', () => {
  const comments = approvedComments({ createdAt: CREATED });
  const fifteenDays = Date.parse('2026-12-16T10:00:00Z');
  refusedWith(check(comments, { nowMs: fifteenDays }), 'PLAN_OLD');
  assert.equal(check(comments, { nowMs: fifteenDays, continuing: true }).ok, true);
});

test('a broken newest plan does not fall back to an older good one', () => {
  const comments = approvedComments();
  const broken = {
    id: 9000,
    body: nudge(comments[2].body),
    created_at: CREATED,
    updated_at: CREATED,
    user: { login: BOT },
  };
  refusedWith(check([...comments, broken]), 'PLAN_MISSING');
});

test('an age limit that does not read is refused as PLAN_MISSING', () => {
  refusedWith(check(approvedComments(), { nowMs: Number.NaN }), 'PLAN_MISSING');
  refusedWith(check(approvedComments(), { maxAgeDays: undefined }), 'PLAN_MISSING');
});

test('the helper records pass planData and makeBrief as real records do', () => {
  const result = check(approvedComments());
  const { plan, criteria } = result;
  assert.equal(planData({ ...plan, verdict: 'go' }, { criteria: criteria.criteria, caps: LANE.caps }).ok, true);
  const rows = criteria.criteria.map(({ id, text, origin }) => ({ id, text, origin }));
  const brief = makeBrief({
    issue: 2404, generation: 1, title: 'Fix the reader', body: 'The reader drops a line.', form: 'chore', kind: 'chore',
    base_sha: '3'.repeat(40), run_id: 456, status_id: 789, criteria: rows,
  });
  assert.deepEqual(brief.criteria, rows);
});
