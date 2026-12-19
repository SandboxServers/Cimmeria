// `bundle`, `push`, `dispatch` and `labels`: moving an agent's branch and events between the jobs.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { classifySender } from '../lib/routes.mjs';
import { latestHop, latestRound } from '../lib/hop.mjs';
import { pushPlan, pushMode } from '../lib/effects.mjs';
import { threadTexts, execute } from '../lib/github.mjs';
import { DOCS_WATERMARK } from '../lib/config.mjs';
import { docsPathViolations, watermarkProblem } from '../lib/docs.mjs';
import { LABEL_SPECS } from '../lib/labels.mjs';
import { baseRecord } from '../lib/recorded.mjs';
import { ROOT, ghClient, summary, readJson, parseWake, git, remoteTip, changedVsMain } from './shared.mjs';
import { docsPushRefusal } from './route-context.mjs';
import { acceptResult, staleReason } from './run.mjs';
import { loadPolicy } from '../cimmeria/policy.mjs';
import { pushRefusal } from '../cimmeria/push-gate.mjs';

/** Paths a nit-sweep may not touch: story data (the write-scene path) and binary assets (Lore). */
const SWEEP_REFUSED = [/^Content\/Data\/Story\//, /\.(uasset|umap)$/i];

/** Agent job: package the agent's commits (only what origin lacks) for the trusted apply job. */
export function cmdBundle(a) {
  const w = parseWake(a);
  const agent = a.agent ?? w.agent;
  const resultPath = String(a.result ?? 'result.json');
  if (!existsSync(resultPath)) { summary(`${agent}: no result, nothing to bundle`); return; }
  const result = readJson(resultPath);
  const plan = pushPlan(agent, result, w.subject);
  const out = String(a.out ?? 'branch.bundle');
  if (!plan) { summary(`${agent}: nothing to push`); return; }
  // The tip the bundle was cut against: what the push must fast-forward from, recorded for a later republish.
  writeFileSync(join(dirname(resultPath) || '.', 'base.json'), JSON.stringify(baseRecord(plan.remote, remoteTip(plan.remote)), null, 2));
  const ahead = git(['rev-list', '--count', `refs/heads/${plan.local}`, '--not', '--remotes=origin']);
  if (ahead === '0') { summary(`${agent}: ${plan.local} has no new commits`); return; }
  if (agent === 'nit-sweeper') {
    // A sweep tidies text and code. Story data and binary assets are never swept: they go through their own paths.
    const touched = changedVsMain(`refs/heads/${plan.local}`);
    const refused = [...new Set(touched.filter((f) => SWEEP_REFUSED.some((re) => re.test(f))))];
    if (refused.length) throw new Error(`nit-sweeper may not change ${refused.join(', ')}: story data and binary assets are not swept`);
  }
  if (agent === 'docs-keeper') {
    // The docs batch changes docs/, CLAUDE.md and the watermark only: no code, story data or binaries.
    const bad = docsPathViolations(changedVsMain(`refs/heads/${plan.local}`));
    if (bad.length) throw new Error(`docs-keeper may only change docs/, CLAUDE.md and ${DOCS_WATERMARK}; refused: ${bad.join(', ')}`);
  }
  git(['bundle', 'create', out, `refs/heads/${plan.local}`, '--not', '--remotes=origin']);
  summary(`${agent}: bundled ${ahead} commit(s) on ${plan.local} for ${plan.remote}`);
}

/**
 * Apply job, docs batch: the fetched branch must change only docs paths, and its watermark must hold the main SHA
 * the run documented up to. That SHA must be on origin/main, so a watermark can never point past what was merged.
 */
function checkDocsBatch(ref, result) {
  const bad = docsPathViolations(changedVsMain(ref));
  if (bad.length) throw new Error(`docs-keeper may only change docs/, CLAUDE.md and ${DOCS_WATERMARK}; refused: ${bad.join(', ')}`);
  const shown = spawnSync('git', ['show', `${ref}:${DOCS_WATERMARK}`], { cwd: ROOT, encoding: 'utf8' });
  const problem = watermarkProblem(shown.status === 0 ? shown.stdout : null, result.watermark_to);
  if (problem) throw new Error(`docs-keeper: ${problem}`);
  const onMain = spawnSync('git', ['merge-base', '--is-ancestor', result.watermark_to, 'refs/remotes/origin/main'], { cwd: ROOT, encoding: 'utf8' });
  if (onMain.status !== 0) throw new Error(`docs-keeper: watermark ${result.watermark_to.slice(0, 12)} is not on origin/main (or main cannot be read)`);
}

/**
 * Apply job (trusted checkout): push an agent's branch. The branch is recomputed here from the
 * agent's validated result, never taken from the agent's workspace.
 */
export async function cmdPush(a) {
  const w = parseWake(a);
  const agent = a.agent ?? w.agent;
  const resultPath = String(a.result ?? 'result.json');
  const result = acceptResult(agent, readJson(resultPath), 'push for');
  const plan = pushPlan(agent, result, w.subject);
  if (!plan) { summary(`${agent}: no branch to push`); return; }
  // Commits made on a PR's head only go out if that head is still the one the agent started from.
  const gh = ghClient();
  const stale = await staleReason(gh, w.subject);
  if (stale) { summary(`${agent}: not pushing: ${stale}`); return; }
  const sha = await pushBundle({ bundle: String(a.bundle ?? 'branch.bundle'), plan, agent, result, subject: w.subject, gh });
  if (sha === null) return;   // refused and said so in the summary: no pushed.json, so apply records no push
  writeFileSync(join(dirname(resultPath) || '.', 'pushed.json'), JSON.stringify({ remote: plan.remote, sha }, null, 2));
  summary(`${agent}: pushed ${plan.remote} at ${sha.slice(0, 12)}`);
}

/**
 * The push core, shared by `push` and `republish`: verify the bundle, fetch its branch under refs/factory-incoming,
 * check a docs batch, push to origin and return the pushed sha, or null when a push is refused (C40). Review fixes add
 * to an existing branch, so they must fast-forward; a fresh branch may be replaced.
 *
 * A docs batch is refused before anything is fetched when a docs pull request is open or cannot be read. This is the
 * check before the push; the apply job reads again after it and closes any duplicate (see cmdApply). The window
 * between this read and the push is still open: a concurrent batch can replace the branch in those seconds.
 */
export async function pushBundle({ bundle, plan, agent, result, subject, gh }) {
  if (agent === 'docs-keeper') {
    const why = await docsPushRefusal(gh);
    if (why) { summary(`${agent}: not pushing: ${why}`); return null; }
  }
  // C40 (F01): no push unless pilot, unpaused and push is not denied. Refused before any git call.
  const refused = pushRefusal(loadPolicy());
  if (refused) {
    summary(`${agent}: not pushing: ${refused.code}: ${refused.reason}`);
    console.error(`factory rejected ${refused.code}: ${refused.reason}`);
    return null;
  }
  git(['bundle', 'verify', bundle]);
  git(['fetch', '--no-tags', bundle, `refs/heads/${plan.local}:refs/factory-incoming/${plan.remote}`]);
  if (agent === 'docs-keeper') checkDocsBatch(`refs/factory-incoming/${plan.remote}`, result);
  const fastForwardOnly = plan.local === plan.remote && pushMode(agent, subject) === 'ff';
  git(['push', ...(fastForwardOnly ? [] : ['--force-with-lease']), 'origin', `refs/factory-incoming/${plan.remote}:refs/heads/${plan.remote}`]);
  return git(['rev-parse', `refs/factory-incoming/${plan.remote}`]);
}


export async function cmdDispatch(a) {
  const payload = typeof a.payload === 'string' ? JSON.parse(a.payload) : {};
  if (a.file) payload.notes = readFileSync(String(a.file), 'utf8').slice(0, 60000);
  if (a.build) payload.build = String(a.build);
  const gh = ghClient();
  if (!Number.isInteger(payload.hop)) {
    // A CI failure on an agent's push continues that chain's hop count; a human's push starts at 0.
    const actor = a.actor ? { login: String(a.actor), type: String(a.actor).endsWith('[bot]') ? 'Bot' : 'User' } : null;
    if (a.thread && actor && classifySender(actor) !== 'human') {
      const texts = await threadTexts(gh, Number(a.thread));
      payload.hop = latestHop(texts);
      if (!Number.isInteger(payload.round)) payload.round = latestRound(texts);
    }
    else payload.hop = Number(process.env.CIM_FACTORY_HOP ?? 0);
  }
  await execute(gh, [{ op: 'dispatch', type: a.type, payload }]);
  summary(`Dispatched ${a.type} (hop ${payload.hop})`);
}

export async function cmdLabels() {
  const gh = ghClient();
  const existing = new Map((await gh.paged('/repos/{repo}/labels')).map((l) => [l.name, l]));
  for (const l of LABEL_SPECS) {
    const cur = existing.get(l.name);
    if (!cur) { await gh.req('POST', '/repos/{repo}/labels', l); console.log(`created ${l.name}`); }
    else if (cur.color !== l.color || (cur.description ?? '') !== l.description) {
      await gh.req('PATCH', `/repos/{repo}/labels/${encodeURIComponent(l.name)}`, { color: l.color, description: l.description });
      console.log(`updated ${l.name}`);
    }
  }
}
