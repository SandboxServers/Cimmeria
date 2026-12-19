// Ready for review: tell the humans when a factory pull request has nothing left for the factory to do.
//
// A factory PR is ready when, on its current head commit:
//   - factory/code-review is success,
//   - the latest ci run for that exact commit succeeded (checked directly, not inferred),
//   - factory/perf is success (a "Not measured" success during bootstrap is named as such),
//   - factory/originality is success if the PR touches story or art-brief paths (absent otherwise is fine,
//     but a failure or pending one is not),
//   - when verify is on (VERIFY_ENABLED): factory/verify is success (evidence captured), or an error that says
//     "No evidence:" (the capture was not possible and the ping says so). Pending or absent means verify has not
//     finished: wait for it. While verify is off, the ping does not wait for it and says nothing about it.
// The ping links the evidence comment for the commit and names what a reviewer must look at (⚠️ rows).
// The signal is a review request plus a comment that @mentions the reviewers, so GitHub notifies them
// (GitHub Mobile pushes both). A marker per head commit keeps it to one signal per commit.

import { STATUS, LABELS, ORIGINALITY_PATHS, FACTORY_PATHS, CI_WORKFLOW_NAME, VERIFY_ENABLED, autofixOn, factoryBotLogin } from './config.mjs';
import { PATHS, fileEntries, readEvidence, requiredEvidence } from '../cimmeria/paths.mjs';
import { isFactoryBranch, readyOffEffect } from './effects.mjs';
import { verifyStatusOk, flaggedLines, evidenceMarker } from './verify.mjs';
import { readThreads } from './github.mjs';
import { blockingOpen } from './threads.mjs';
import { carriedFromOf, carriedAnnouncedOf, pingedBefore } from './merge-only.mjs';

export const readyMarker = (sha) => `<!-- cimmeria-factory:ready sha=${sha} -->`;

/** The ready label as an effect: set only here, by the factory, after the ping (or on a label-only re-add). */
const readyLabelEffect = (n) => ({ op: 'addLabels', issue: n, labels: [LABELS.ready] });

/** Reviewers to notify, from FACTORY_REVIEWERS ("alice, bob"): GitHub logins without the @. */
export function reviewersFrom(env = process.env) {
  return String(env.FACTORY_REVIEWERS ?? '').split(/[\s,]+/).map((s) => s.replace(/^@/, '')).filter((s) => /^[A-Za-z0-9-]+$/.test(s));
}

/**
 * Decide whether to announce. Pure: give it what GitHub said.
 * @param {{ number:number, state:string, draft?:boolean, head:{ ref:string, sha:string }, labels?:object[] }} pr
 * @param {{ context:string, state:string, description?:string, target_url?:string }[]} statuses latest per context
 * @param {string[]} files paths the PR changes
 * @param {string[]} comments bodies of the PR's comments
 * @param {string[]} reviewers logins to notify
 * @param {{ conclusion: string|null, status?: string, html_url?: string }|null} ci the latest ci run for the head commit
 * @param {{ url?: string, flagged?: string[] }} [evidence] the evidence comment for this commit: its link and its ⚠️ lines
 * @param {boolean} [verifyOn] whether verify is enabled; when false, factory/verify is neither awaited nor shown
 * @param {string[]} [required] evidence ids the paths need (requiredEvidence, FR-36); none by default
 * @param {object} [evidenceItems] the bot's evidence record for this head: { id: link } (readEvidence)
 * @returns {{ ready: false, reason: string } | { ready: true, effects: object[] }}
 */
export function readyPlan({ pr, statuses, files, comments, reviewers, ci, evidence, threads = [], verifyOn = VERIFY_ENABLED, required = [], evidenceItems = {} }) {
  const no = (reason) => ({ ready: false, reason });
  if (!pr || pr.state !== 'open') return no('pull request is not open');
  if (pr.draft) return no('draft pull request');
  const optedIn = autofixOn({ labels: (pr.labels ?? []).map((l) => l.name ?? l), author: pr.user?.login });
  if (!isFactoryBranch(pr.head?.ref ?? '') && !optedIn) return no(`not a factory branch and its author is not set to autofix (or it is labelled ${LABELS.noAutofix}); its human author already knows`);
  if ((pr.labels ?? []).some((l) => (l.name ?? l) === 'factory:halted')) return no('halted');
  // A PR waiting on an external dependency (Lore) is never announced: its integrated checks have not run.
  if ((pr.labels ?? []).some((l) => (l.name ?? l) === LABELS.awaitingLore)) return no('waiting on an external dependency (awaiting:lore); integrated checks have not run');
  const unrealPending = (statuses ?? []).some((s) => s.context === STATUS.unreal && s.state === 'pending');
  if (unrealPending) return no(`${STATUS.unreal} is pending (waiting on an external dependency)`);
  if (!reviewers.length) return no('FACTORY_REVIEWERS is not set');
  const sha = pr.head.sha;
  // Announced already for this head: the ping is never repeated. The conditions below still decide whether the label
  // (factory:ready) belongs on the PR now; if it is missing, it is re-added with no comment and no notification.
  const announced = comments.some((b) => String(b).includes(readyMarker(sha)));
  const labelled = (pr.labels ?? []).some((l) => (l.name ?? l) === LABELS.ready);
  const by = new Map(statuses.map((s) => [s.context, s]));
  const need = [STATUS.codeReview, STATUS.perf];
  if (files.some((f) => ORIGINALITY_PATHS.some((re) => re.test(f)))) need.push(STATUS.originality);
  else if (by.has(STATUS.originality)) need.push(STATUS.originality);
  const verify = by.get(STATUS.verify);
  const waiting = need.filter((c) => by.get(c)?.state !== 'success').map((c) => [c, by.get(c)?.state]);
  if (verifyOn && !verifyStatusOk(verify?.state, verify?.description)) waiting.push([STATUS.verify, verify?.state]);
  if (waiting.length) return no(`waiting on ${waiting.map(([c, st]) => `${c} (${st ?? 'not set'})`).join(', ')}`);
  const open = blockingOpen(threads);
  if (open.length) return no(`blocking review thread open (${open.length}): ${open.map((t) => `${t.path}:${t.line ?? '?'}`).slice(0, 3).join(', ')}`);
  const missing = required.filter((id) => !Object.hasOwn(evidenceItems, id));
  if (missing.length) return no(`missing evidence: ${missing.join(', ')}`);
  if (!ci) return no(`no ${CI_WORKFLOW_NAME} run for ${sha.slice(0, 12)}`);
  if (ci.conclusion !== 'success') return no(`${CI_WORKFLOW_NAME} on ${sha.slice(0, 12)} is ${ci.conclusion ?? ci.status ?? 'not finished'}`);
  if (announced) {
    if (labelled) return no(`already announced for ${sha.slice(0, 12)}`);
    return { ready: true, labelOnly: true, effects: [readyLabelEffect(pr.number)] };
  }
  // A merge-only push carried the review of a head that was already announced: the reviewers were asked then, so this
  // is a quiet marker with no review request and no mention. The carry says "(announced)" when any earlier head in the
  // chain was announced (the flag is sticky along the chain); pingedBefore covers carries made before that flag existed.
  // A head never announced takes the full ping below.
  const carried = by.get(STATUS.codeReview)?.description;
  const carriedFrom = carriedFromOf(carried);
  if (carriedFrom && (carriedAnnouncedOf(carried) || pingedBefore(comments, carriedFrom, sha))) {
    return { ready: true, effects: [{ op: 'comment', issue: pr.number, body: [
      `Merge-only push to \`${sha.slice(0, 12)}\`: the pull request's own change is unchanged, so the review of \`${carriedFrom.slice(0, 7)}\` still stands and the reviewers' earlier request still applies. ci passed on this commit. No new notification is sent.`,
      readyMarker(sha),
    ].join('\n\n') }, readyLabelEffect(pr.number)] };
  }
  const unmeasured = /^Not measured/.test(by.get(STATUS.perf)?.description ?? '');

  const factoryFiles = files.filter((f) => FACTORY_PATHS.some((re) => re.test(f)));
  const lines = need.map((c) => { const s = by.get(c); return `- **${c}**: ${s.description ?? 'success'}${s.target_url ? ` ([run](${s.target_url}))` : ''}`; });
  if (verifyOn) lines.push(verifyLine(verify));
  const flagged = evidence?.flagged ?? [];
  const body = [
    `${reviewers.map((r) => `@${r}`).join(' ')} **Ready for your review.** The factory has finished with this pull request at \`${sha.slice(0, 12)}\`:`,
    lines.join('\n'),
    ...(factoryFiles.length ? [`⚠️ **This changes the factory itself, so review it more closely than a game change.** It touches ${factoryFiles.length} factory-level file(s) (${factoryFiles.slice(0, 5).map((f) => `\`${f}\``).join(', ')}${factoryFiles.length > 5 ? ', …' : ''}): routing, workflows, agents, permissions and runner setup decide what the factory can do and who it trusts, and the factory's own reviewers can be wrong about their own rules. Read the diff, not just the summary.`] : []),
    evidence?.url ? `Evidence for this commit: [screenshots and GIFs](${evidence.url}). Evidence supplements the tests; it does not replace them.` : '',
    flagged.length ? `**Look at these before merging** (the capture did not show them working):\n\n${flagged.map((l) => `- **${l}**`).join('\n')}` : '',
    `${CI_WORKFLOW_NAME} passed on this commit${ci.html_url ? ` ([run](${ci.html_url}))` : ''}.${unmeasured ? ' **Performance was not measured**, so this says nothing about frame time.' : ''} Review, then merge or request changes; the factory never merges.`,
    readyMarker(sha),
  ].filter(Boolean).join('\n\n');
  return { ready: true, effects: [
    ...(factoryFiles.length && !(pr.labels ?? []).some((l) => (l.name ?? l) === LABELS.factoryChanges) ? [{ op: 'addLabels', issue: pr.number, labels: [LABELS.factoryChanges] }] : []),
    { op: 'requestReviewers', pr: pr.number, reviewers },
    { op: 'comment', issue: pr.number, body },
    readyLabelEffect(pr.number),
  ] };
}

/** The verify line of the ping: its description, in bold when a reviewer must look (a mismatch or no evidence). */
export function verifyLine(s) {
  const d = s.description ?? 'success';
  const look = /^No evidence/.test(d) || /(?:^|[^\d])[1-9]\d* not matched/.test(d);
  return `- **${STATUS.verify}**: ${look ? `**${d}**` : d}${s.target_url ? ` ([run](${s.target_url}))` : ''}`;
}

/** The newest run of one workflow among runs for a commit (a re-run counts as newer). */
export function latestRun(runs, name) {
  return runs.filter((r) => r.name === name).sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)) || (b.run_attempt ?? 0) - (a.run_attempt ?? 0))[0] ?? null;
}

/**
 * The label was written for `sha`; if the head moved while the judgement was being made, the label describes a commit
 * nobody reviewed. Take it off again: the new head's own run sets it when that head is ready.
 */
export async function clearIfMoved(gh, number, sha, execute) {
  const now = await gh.req('GET', `/repos/{repo}/pulls/${number}`);
  if (now.head?.sha !== sha) await execute(gh, [readyOffEffect(number)]);
}

/** Fetch what readyPlan needs and announce if ready. Never throws: a missed signal must not fail apply. */
export async function announceIfReady(gh, number, { env = process.env, execute, verifyEnabled = VERIFY_ENABLED } = {}) {
  try {
    const pr = await gh.req('GET', `/repos/{repo}/pulls/${number}`);
    const combined = await gh.req('GET', `/repos/{repo}/commits/${pr.head.sha}/status`);
    const files = (await gh.paged(`/repos/{repo}/pulls/${number}/files`)).map((f) => f.filename);
    // Markers count only when the factory's own bot wrote them: anyone else may copy one into a comment (L7).
    const botLogin = factoryBotLogin(env);
    const isBot = (c) => botLogin !== null && c.user?.login === botLogin;
    const commentObjs = (await gh.paged(`/repos/{repo}/issues/${number}/comments`)).filter(isBot);
    const comments = commentObjs.map((c) => c.body ?? '');
    const runs = await gh.req('GET', `/repos/{repo}/actions/runs?head_sha=${pr.head.sha}&per_page=50`);
    const ci = latestRun(runs?.workflow_runs ?? [], CI_WORKFLOW_NAME);
    const threads = await readThreads(gh, number);
    // The evidence comment for this head: the ping links it and names what a reviewer must read.
    const ev = commentObjs.findLast((c) => String(c.body ?? '').includes(evidenceMarker(number, pr.head.sha)));
    const evidence = ev ? { url: ev.html_url, flagged: flaggedLines(ev.body) } : undefined;
    const required = requiredEvidence(fileEntries(files), PATHS);
    const evidenceItems = readEvidence(commentObjs, botLogin, pr.head.sha)?.items ?? {};
    const plan = readyPlan({ pr, statuses: combined.statuses ?? [], files, comments, reviewers: reviewersFrom(env), ci, evidence, threads, verifyOn: verifyEnabled, required, evidenceItems });
    if (!plan.ready) return plan;
    // Layer 2: post first, then decide the winner from a fresh read. The lowest comment id
    // carrying this SHA's marker wins; a loser deletes its own comment and sends no reviewer
    // request or label, so a bypassed PR lock still yields one ping per SHA.
    if (plan.labelOnly) {
      await execute(gh, plan.effects);
      await clearIfMoved(gh, number, pr.head.sha, execute);
      return plan;
    }
    const post = plan.effects.find((e) => e.op === 'comment');
    const rest = plan.effects.filter((e) => e !== post);
    await execute(gh, [post]);
    const mine = post.result?.id;
    const fresh = (await gh.paged(`/repos/{repo}/issues/${number}/comments`)).filter(isBot);
    const marker = readyMarker(pr.head.sha);
    const claims = fresh.filter((c) => String(c.body ?? '').includes(marker)).map((c) => c.id).sort((a, b) => a - b);
    if (mine !== undefined && claims.length && claims[0] !== mine) {
      await gh.req('DELETE', `/repos/{repo}/issues/comments/${mine}`);
      return { ready: false, reason: `already announced for ${pr.head.sha.slice(0, 12)}` };
    }
    await execute(gh, rest);
    await clearIfMoved(gh, number, pr.head.sha, execute);
    return plan;
  } catch (e) {
    console.error(`ready check for #${number} failed: ${e.message}`);
    return { ready: false, reason: `error: ${e.message}` };
  }
}
