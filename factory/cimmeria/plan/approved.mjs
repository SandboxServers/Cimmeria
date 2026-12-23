// Reads back the plan a person approved. factory:build means "I approve this plan", so this file checks that the
// three stage comments of the newest planning run are whole and agree with each other, that the plan was posted
// before the label, and that the issue still reads the same. It is pure: the caller passes the comments and the times.
import { inputHash } from '../approval.mjs';
import { recordSha, stageComments } from './record.mjs';
import { latestPlanStatus } from './status.mjs';

const POSTED = ['research', 'refine', 'plan'];
const DAY_MS = 24 * 60 * 60 * 1000;

const refuse = (code, details) => ({ ok: false, code, details });
const missing = (details) => refuse('PLAN_MISSING', details);

/** Checks the three stage comments on their own: present, readable, not edited, one issue, one run, one chain of hashes. */
function stageRefusal(found, issue) {
  for (const stage of POSTED) {
    const entry = found[stage];
    if (!entry) return missing(`the ${stage} stage has no comment from the bot`);
    if (!entry.record) return missing(`the ${stage} stage comment does not read back`);
    if (entry.edited) return missing(`the ${stage} stage comment was edited`);
    if (entry.record.issue !== issue) return missing(`the ${stage} stage comment is for another issue`);
  }
  const research = found.research.record;
  const refine = found.refine.record;
  const plan = found.plan.record;
  for (const [stage, record] of [
    ['research', research],
    ['refine', refine],
  ]) {
    if (['gen', 'run', 'base_sha', 'issue_hash'].some((key) => record[key] !== plan[key])) {
      return missing(`the ${stage} stage comment belongs to another run or issue text`);
    }
  }
  const intake = research.from[0].sha;
  for (const [stage, record] of [
    ['refine', refine],
    ['plan', plan],
  ]) {
    if (record.from[0].sha !== intake) return missing(`the ${stage} stage was made from another intake text`);
    if (record.from[1].sha !== recordSha(research)) return missing(`the ${stage} stage was made from another research`);
  }
  if (plan.from[2].sha !== recordSha(refine)) return missing('the plan was made from other criteria');
  return null;
}

/**
 * Checks the approved plan of an issue. The first rule that fails stops it; a refusal never falls back to an older plan.
 * Rules, in order: the stage comments (PLAN_MISSING); the newest planning status is the plan's own run (PLAN_MISSING);
 * a too-big plan (PLAN_TOO_BIG); no stage stopped and the status is done (PLAN_MISSING); the plan posted before the
 * label and the issue unchanged since (PLAN_CHANGED); the plan not older than `maxAgeDays` (PLAN_OLD), skipped when
 * `continuing` is true. A time that does not parse is refused as PLAN_MISSING.
 * @param {{ comments: unknown[], botLogin: string, issue: number, title: string, body: string | null, labelMs: number,
 *   nowMs: number, maxAgeDays: number, continuing?: boolean }} input
 * @returns {{ ok: true, research: object, criteria: object, plan: object,
 *   hashes: { research: string, refine: string, plan: string }, plan_comment: { id: number, created_at: string, base_sha: string } }
 *   | { ok: false, code: string, details: string }}
 */
export function approvedPlan({ comments, botLogin, issue, title, body, labelMs, nowMs, maxAgeDays, continuing = false } = {}) {
  const found = stageComments(comments, botLogin);
  const broken = stageRefusal(found, issue);
  if (broken) return broken;
  const research = found.research.record;
  const refine = found.refine.record;
  const plan = found.plan.record;

  const status = latestPlanStatus(comments, botLogin);
  if (!status || status.issue !== issue || status.gen !== plan.gen || status.run !== plan.run) {
    return missing('the newest planning run is not the one that made the plan');
  }
  // Before the stop rule: the publisher posts a too-big plan with the verdict stop and the status stopped.
  // too_big comes from planData's caps; with null caps it is always false, so no plan is refused for size.
  if (plan.data.too_big === true) return refuse('PLAN_TOO_BIG', 'the plan is too big for one build');
  const stopped = POSTED.find((stage) => found[stage].record.verdict === 'stop');
  if (stopped) return missing(`the ${stopped} stage stopped`);
  if (status.state !== 'done') return missing('the planning run is not finished, or it stopped');

  const planMs = Date.parse(found.plan.created_at);
  if (!Number.isFinite(planMs) || !Number.isFinite(labelMs)) return missing('a time is not readable');
  // GitHub times have whole seconds, so a plan in the same second as the label is refused.
  if (planMs >= labelMs) return refuse('PLAN_CHANGED', 'the plan was posted at or after the label');
  if (inputHash(body, title) !== plan.issue_hash) return refuse('PLAN_CHANGED', 'the issue changed after the plan');

  if (!continuing) {
    if (!Number.isFinite(nowMs) || !Number.isFinite(maxAgeDays)) return missing('the age limit is not readable');
    if (nowMs - planMs > maxAgeDays * DAY_MS) return refuse('PLAN_OLD', `the plan is more than ${maxAgeDays} days old`);
  }

  return {
    ok: true,
    research: research.data,
    criteria: refine.data,
    plan: plan.data,
    hashes: { research: recordSha(research), refine: recordSha(refine), plan: recordSha(plan) },
    plan_comment: { id: found.plan.id, created_at: found.plan.created_at, base_sha: plan.base_sha },
  };
}
