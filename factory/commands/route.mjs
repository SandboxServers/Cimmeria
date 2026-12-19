// `route` and `decompose`: decide who wakes for an event, and create the sub-issues of an approved plan.
import { clearDependencyEffects, unrealStatusFor } from '../lib/dependency.mjs';
import { route, classifySender, ROSTER, amendNotice } from '../lib/routes.mjs';
import { incomingHop, nextHop, marker, latestRound } from '../lib/hop.mjs';
import { readyOffEffect } from '../lib/effects.mjs';
import { specForPr } from '../lib/verify-gh.mjs';
import { threadTexts, prFiles, execute, issueContext, note } from '../lib/github.mjs';
import { findSpec, amendmentsListedIn, pinComment } from '../lib/contract.mjs';
import { LABELS, MAX_HOPS, MAX_FIX_ROUNDS, factoryBotLogin } from '../lib/config.mjs';
import { gatherMergeOnly, ORIGINALITY_TOUCHED } from '../lib/merge-only-gh.mjs';
import { decompose, blockersOf } from '../lib/decompose.mjs';
import { packageMarkerOf } from '../lib/packages.mjs';
import { startBody } from '../lib/progress.mjs';
import { loadPolicy } from '../cimmeria/policy.mjs';
import { postStarts } from '../cimmeria/start-gate.mjs';
import { ghClient, setOutput, summary, readJson, runUrlOf, gateRoute } from './shared.mjs';
import { dispatchPrNumber, infraRetryPr, closeHooks, needsDocsFacts, docsFacts, prDependencyContext, sameFailureComment, openNits, settleSweep, amendmentsFor, restAssociation, noticePosted, routeComment, issueInfo, prInfo } from './route-context.mjs';

export async function cmdRoute(a) {
  const event = a.routeInput?.event ?? a.event ?? process.env.GITHUB_EVENT_NAME;
  const payload = a.routeInput?.payload ?? readJson(a.payload ?? process.env.GITHUB_EVENT_PATH);
  const offline = a.offline === true;
  const gh = offline ? null : ghClient();
  // Outside pilot route has no side effect of its own: its writes are the comment answer, close hooks, nits settlement, carried statuses and start comment (FR-41).
  const pilot = loadPolicy().mode === 'pilot';

  // An issue comment is never a model call. It is checked for an amendment and answered here, if at all.
  if (event === 'issue_comment') {
    if (pilot) await routeComment(gh, payload, route(event, payload, {}));
    setOutput('wake', []);
    setOutput('count', '0');
    return;
  }

  const prNumber = payload.pull_request?.number;
  const filesPr = prNumber ?? (event === 'workflow_run' ? payload.workflow_run?.pull_requests?.[0]?.number : undefined);
  const dispatchPr = dispatchPrNumber(event, payload);
  const files = ['pull_request', 'workflow_run', 'repository_dispatch'].includes(event) && gh && (filesPr ?? dispatchPr) ? await prFiles(gh, filesPr ?? dispatchPr) : (a.files ? String(a.files).split(',') : []);
  // Dispatches that wake an agent on a PR are checked against the live PR (fork, open, halted, head).
  const livePr = event === 'repository_dispatch' && payload.action === 'factory.reconcile' ? dispatchPrNumber(event, payload)
    : event === 'repository_dispatch' && payload.action === 'infra.retry' ? infraRetryPr(payload.client_payload)
    : event === 'repository_dispatch' && ['review.changes', 'review.rerun', 'review.audit', 'build.failed', 'verify.requested', 'dependency.cleared', 'unreal.reported'].includes(payload.action) && Number.isInteger(payload.client_payload?.pr) ? payload.client_payload.pr : undefined;
  const pr = gh && livePr !== undefined ? await prInfo(gh, livePr) : undefined;
  // A repair that wakes an implementer on an issue is checked against the live issue before it wakes anyone.
  const liveIssue = event === 'repository_dispatch' && payload.action === 'factory.reconcile' && payload.client_payload?.subject?.type === 'issue'
    ? Number(payload.client_payload.subject.number) : undefined;
  const issue = gh && Number.isInteger(liveIssue) ? await issueInfo(gh, liveIssue) : undefined;
  // verify is skipped for docs-only or story-only changes, and for pull requests that close no pinned issue.
  const pinned = event === 'repository_dispatch' && payload.action === 'verify.requested' && gh && Number.isInteger(payload.client_payload?.pr)
    ? (await specForPr(gh, payload.client_payload.pr).catch((e) => { console.error(`could not read the contract of #${payload.client_payload.pr}: ${e.message}`); return { pinned: false }; })).pinned : undefined;
  // Approval needs the contract it approves: find the brief, plan and amendments now, pin them below.
  const approving = event === 'issues' && payload.action === 'labeled' && payload.label?.name === LABELS.specApproved && classifySender(payload.sender) === 'human';
  const approvalCtx = approving && gh ? await issueContext(gh, payload.issue.number) : null;
  const spec = approvalCtx ? findSpec(approvalCtx) : undefined;
  const amend = approvalCtx ? await amendmentsFor(gh, approvalCtx) : undefined;
  // A work package from a decomposed plan (#92) is refused while a native blocker is open. Read live, failing closed.
  const childOfPlan = approvalCtx && packageMarkerOf(approvalCtx.body, approvalCtx.author, factoryBotLogin());
  const blockers = childOfPlan && gh ? await blockersOf(gh, payload.issue.number) : undefined;
  if (pilot) await closeHooks(gh, event, payload);
  if (gh && pilot) await settleSweep(gh, event, payload);
  // A sweep works the open items of the bulk-fix issue; read them now so routing can split them by area.
  const nits = (event === 'schedule' || event === 'workflow_dispatch') && gh ? await openNits(gh) : undefined;
  // The docs batch's facts are read only when a docs decision can follow (see needsDocsFacts); offline, none are read.
  const docs = gh && needsDocsFacts(event, payload) ? await docsFacts(gh) : undefined;
  // A PR's dependency and earlier diagnoses are read live only where a route can act on them.
  const depPr = event === 'pull_request' && ['unlabeled', 'closed'].includes(payload.action) ? prNumber
    : (event === 'repository_dispatch' && ['build.failed', 'dependency.cleared'].includes(payload.action) ? dispatchPr : undefined);
  const depCtx = depPr && gh ? await prDependencyContext(gh, depPr) : {};
  // A push that only merges the base into a PR: its facts are read live here, and route decides (merge-only.mjs).
  const mergeOnly = event === 'pull_request' && payload.action === 'synchronize' && gh && payload.pull_request
    ? await gatherMergeOnly(gh, { number: prNumber, pr: payload.pull_request, before: payload.before, after: payload.pull_request.head?.sha, baseSha: payload.pull_request.base?.sha, touchesOriginality: ORIGINALITY_TOUCHED(files) })
    : undefined;
  let decision = route(event, payload, { files, pr, issue, spec, pinned, amend, nits, docs, mergeOnly, blockers, ...depCtx });
  // A carried review is written to the new head before anyone is told there is nothing to do. If the write fails,
  // the reviewers run instead: the check fails closed.
  if (decision.carry && gh && pilot) {
    const c = decision.carry;
    try {
      await execute(gh, c.statuses.map((s) => ({ op: 'status', sha: c.sha, pr: c.pr, context: s.context, state: s.state, description: s.description, targetUrl: runUrlOf(), holdOnThreads: true })));
    } catch (err) {
      console.error(`carried statuses on #${c.pr} failed, reviewers run instead: ${err.message}`);
      decision = route(event, payload, { files, pr, issue, spec, pinned, amend, nits, docs, ...depCtx, mergeOnly: { error: `the carried statuses could not be written (${err.message})` } });
    }
  }
  // Cimmeria policy (L4): narrow the decision to what the mode enables before any write below.
  decision = gateRoute(decision);
  if (!decision) { setOutput('wake', []); setOutput('count', '0'); return; }
  if (decision.reviewNote) summary(decision.reviewNote);
  // A new head, a closed PR or a failed CI run: the PR is no longer ready for review until the ready check says so again.
  if (decision.readyOff && gh) {
    try { await execute(gh, [readyOffEffect(decision.readyOff.pr)]); } catch (err) { console.error(`could not remove ${LABELS.ready} from #${decision.readyOff.pr}: ${err.message}`); }
  }

  const threadNumber = payload.issue?.number ?? payload.pull_request?.number ?? payload.client_payload?.pr ?? payload.workflow_run?.pull_requests?.[0]?.number;
  if (decision.clearDependency && gh) {
    const d = decision.clearDependency;
    // The live wait when the label is still on; otherwise the newest bot record (a label removed by a person).
    const rec = depCtx.record;
    const state = depCtx.dependency?.set ? depCtx.dependency : { set: false, generic: false, kind: rec?.kind ?? 'lore', waitingFor: rec?.waiting_for ?? '', whoActs: rec?.who_acts ?? '', assets: rec?.assets ?? [], revision: rec?.revision ?? null, commentId: rec?.status === 'waiting' ? rec.commentId : null, head: rec?.head ?? null, setAt: rec?.set_at ?? null };
    // A person's removal leaves factory/unreal pending until a ci run on this commit reports. A probe clear
    // needs no re-run: the run that probed it runs the integrated checks and reports them itself.
    const note = d.pendingDescription
      ? `Dependency cleared: ${d.reason}. Re-run ci on this commit to run the integrated checks; \`factory/unreal\` stays pending until it does.`
      : `Dependency cleared: ${d.reason}. The integrated checks ran in the ci run that found it clear.`;
    await execute(gh, clearDependencyEffects({ issue: d.issue, state, note, headSha: d.headSha, runUrl: runUrlOf(), pendingDescription: d.pendingDescription ?? null }));
  }
  if (decision.unrealStatus && gh) {
    const fx = unrealStatusFor({ ...decision.unrealStatus, runUrl: runUrlOf() });
    if (fx) await execute(gh, [fx]);
  }
  if (decision.sameFailure && gh && threadNumber) await sameFailureComment(gh, threadNumber, decision.sameFailure);

  if (decision.gateViolation) {
    summary(`Gate violation: ${decision.gateViolation}`);
    if (gh && threadNumber) {
      await execute(gh, [
        { op: 'removeLabel', issue: threadNumber, label: LABELS.specApproved },
        { op: 'addLabels', issue: threadNumber, labels: [LABELS.halted] },
        readyOffEffect(threadNumber),
        { op: 'comment', issue: threadNumber, body: `Factory halted: ${decision.gateViolation}. To resume, a person with an approver role re-adds \`${LABELS.specApproved}\` if the spec is approved, then removes \`${LABELS.halted}\`.` },
      ]);
    }
    setOutput('wake', []);
    setOutput('count', '0');
    return;
  }

  if (decision.roundsExhausted) {
    const msg = `Factory halted: this pull request has used its ${MAX_FIX_ROUNDS} fix rounds. A person should look at the remaining review comments, then remove \`${LABELS.halted}\` to allow more.`;
    summary(msg);
    if (gh && threadNumber) await execute(gh, [
      { op: 'addLabels', issue: threadNumber, labels: [LABELS.halted] },
      readyOffEffect(threadNumber),
      { op: 'comment', issue: threadNumber, body: `${msg}\n${marker(MAX_HOPS, 'factory', MAX_FIX_ROUNDS)}` },
    ]);
    setOutput('wake', []);
    setOutput('count', '0');
    return;
  }

  // A decomposed approval wakes no agent but still pins the contract (below) and hands the issue to the decompose step.
  if (!decision.wake.length && !decision.decompose) {
    summary(`No agent woken: ${decision.ignore}`);
    // A refusal a human caused and needs to fix (an approval the factory cannot act on) is said on the thread.
    if (decision.notice && gh && threadNumber) await execute(gh, [{ op: 'comment', issue: threadNumber, body: decision.notice }]);
    setOutput('wake', []);
    setOutput('count', '0');
    return;
  }

  const senderIsHuman = classifySender(payload.sender) === 'human';
  const dispatchHop = event === 'repository_dispatch' ? Number(payload.client_payload?.hop ?? 0) : undefined;
  const texts = !senderIsHuman && dispatchHop === undefined && threadNumber && gh ? await threadTexts(gh, threadNumber) : [];
  // A blocking review starts a fix round: the round count goes up and the hop count restarts at 1, so a
  // PR is capped at MAX_FIX_ROUNDS rounds rather than at five steps in all.
  const isFix = event === 'repository_dispatch' && payload.action === 'review.changes';
  // A reconcile repair carries the hop and round its item's markers gave it (reconcile.mjs); route checks them.
  const isReconcile = event === 'repository_dispatch' && payload.action === 'factory.reconcile';
  const rawRound = event === 'repository_dispatch' ? Number(payload.client_payload?.round ?? 0) : undefined;
  // A malformed round (NaN, negative, fractional) counts as 0 rather than poisoning the cap.
  const dispatchRound = rawRound === undefined ? undefined : Number.isInteger(rawRound) && rawRound >= 0 ? rawRound : 0;
  const inRound = senderIsHuman ? 0 : dispatchRound ?? (threadNumber && gh ? latestRound(texts.length ? texts : await threadTexts(gh, threadNumber)) : 0);
  // An infra.retry keeps the hop and round of the run it retries (routes.mjs validated them): it spends neither.
  const isInfraRetry = event === 'repository_dispatch' && payload.action === 'infra.retry';
  const retryWake = isInfraRetry ? payload.client_payload?.wake ?? {} : null;
  const round = isReconcile ? Number(payload.client_payload?.round) : isFix ? inRound + 1 : isInfraRetry ? Number(retryWake.round ?? 0) : inRound;
  const hop = isReconcile ? Number(payload.client_payload?.hop) : isFix ? 1 : isInfraRetry ? Number(retryWake.hop) : nextHop(incomingHop({ senderIsHuman, dispatchHop, threadTexts: texts }));

  if (hop === null) {
    const msg = `Factory halted: this chain has run ${MAX_HOPS} agent steps without a human. Remove \`${LABELS.halted}\` and act to restart it.`;
    summary(msg);
    if (gh && threadNumber) await execute(gh, [
      { op: 'addLabels', issue: threadNumber, labels: [LABELS.halted] },
      readyOffEffect(threadNumber),
      { op: 'comment', issue: threadNumber, body: `${msg}\n${marker(MAX_HOPS, 'factory', round)}` },
    ]);
    setOutput('wake', []);
    setOutput('count', '0');
    return;
  }

  let wake = decision.wake.map((w) => ({ ...w, hop, round, event: `${event}.${payload.action ?? ''}`.replace(/\.$/, '') }));
  // Re-approval after a block is the retry: the blocker label goes now that the run is dispatched. A run that blocks again sets it again.
  if (decision.clearBlocker && gh) {
    try { await execute(gh, [{ op: 'removeLabel', issue: decision.clearBlocker.issue, label: LABELS.blocker }]); } catch (err) { console.error(`could not clear ${LABELS.blocker} on #${decision.clearBlocker.issue}: ${err.message}`); }
  }
  if (approving && spec?.brief) {
    // Pin what the human approved, amendments included. Later runs on this issue and its PRs verify against this comment.
    const bot = factoryBotLogin();
    const contract = {
      brief: { id: spec.brief.id, sha256: spec.brief.sha256 },
      plan: spec.plan ? { id: spec.plan.id, sha256: spec.plan.sha256 } : null,
      amendments: amend.amendments.map(({ id, sha256 }) => ({ id, sha256 })),
    };
    const listed = amendmentsListedIn(spec.brief.body);
    const unlisted = amend.amendments.map((x) => x.id).filter((id) => !listed.has(id));
    for (const a of amend.amendments) summary(`Amendment ${a.id} by ${a.author} accepted (REST-list association: ${restAssociation(approvalCtx, a.id)}).`);
    for (const i of amend.ignored) summary(`Amendment ${i.id} by ${i.author} ignored: ${i.reason} (REST-list association: ${i.association ?? restAssociation(approvalCtx, i.id)}).`);
    for (const w of amend.withdrawn) summary(`Amendment ${w.id} by ${w.author} withdrawn.`);
    for (const s of amend.effective.superseded) summary(`Comment ${s.target}${s.item ? ` item ${s.item}` : ''} superseded by amendment ${s.by}.`);
    for (const n of amend.effective.noop) summary(`Amendment ${n.by} listed, no effect: ${n.reason}.`);
    const pinBody = pinComment(spec, payload.sender?.login, { amendments: amend.amendments, withdrawn: amend.withdrawn, ignored: amend.ignored, unlisted, superseded: amend.effective.superseded, noop: amend.effective.noop });
    const notes = amend.ignored
      .map((i) => amendNotice({ issue: threadNumber, commentId: i.id, allowed: false, reason: i.reason, association: i.association, alreadyPosted: noticePosted(approvalCtx, bot, 'ignored', i.id) }))
      .filter(Boolean);
    if (gh) await execute(gh, [{ op: 'comment', issue: threadNumber, body: pinBody }, ...notes]);
    wake = wake.map((w) => ({ ...w, contract }));
  }
  // Say so on the thread now; apply edits this same comment with the outcome. Not for steps that call no model.
  if (gh && pilot) {
    const url = process.env.GITHUB_RUN_ID ? `${process.env.GITHUB_SERVER_URL}/${process.env.GITHUB_REPOSITORY}/actions/runs/${process.env.GITHUB_RUN_ID}` : undefined;
    const eligible = wake.filter((w) => Number.isInteger(w.subject?.number) && w.skipCapture !== true && w.quiet !== true);
    const post = async (w) => (await gh.req('POST', `/repos/{repo}/issues/${w.subject.number}/comments`, { body: startBody({ ...w, model: w.model ?? ROSTER[w.agent]?.model, effort: w.effort ?? ROSTER[w.agent]?.effort, lane: w.lane ?? ROSTER[w.agent]?.lane }, url) })).id;
    // A write the live check refuses (a pause since admission) stops the whole wake, not just the comment (FR-41.2).
    const rej = await postStarts(eligible, post);
    if (rej) {
      console.error(`factory rejected ${rej.code}: ${rej.reason}`);
      setOutput('wake', '[]');
      setOutput('count', '0');
      setOutput('rejected', rej.code);
      return;
    }
  }
  summary(`Waking: ${wake.map((w) => `${w.agent} (${w.lane}, hop ${hop})`).join(', ')}`);
  setOutput('wake', wake);
  setOutput('count', String(wake.length));
  for (const lane of ['hosted', 'windows']) setOutput(lane, wake.filter((w) => w.lane === lane));
  setOutput('decompose', decision.decompose ? String(decision.decompose.issue) : '');
  if (decision.decompose) summary(`Decomposing #${decision.decompose.issue} into ${decision.decompose.count} sub-issues (no agent)`);
}

/** `decompose --issue N [--dry-run]`: create and link the sub-issues of an approved, decomposed plan (apply lane only). */
export async function cmdDecompose(a) {
  const issue = Number(a.issue);
  if (!Number.isInteger(issue) || issue < 1) throw new Error('decompose needs --issue <n>');
  const dryRun = Boolean(a['dry-run']);
  const res = await decompose(ghClient(), { issue, dryRun });
  for (const x of res.actions) summary(`${dryRun ? 'would ' : ''}${x}`);
  for (const f of res.failures) console.error(`decompose link failed (fell back to text where possible): ${f}`);
  if (!res.ok) { console.error(`decompose refused on #${issue}: ${res.refused}`); process.exitCode = 1; return; }
  console.error(`decompose #${issue}: ${res.children.length} work package(s)${dryRun ? ' (dry run, nothing written)' : ''}`);
}

