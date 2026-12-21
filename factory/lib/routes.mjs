// The factory's routing table: which GitHub event wakes which agent, on which lane.
// Workflows call `factory route`; nothing else decides who runs.

import { LABELS, KINDS, ORIGINALITY_PATHS, HARNESS_PATHS, PERF_PATHS, CI_WORKFLOW_NAME, MAX_HOPS, MAX_FIX_ROUNDS, HAIKU_FIX_ROUNDS, VERIFY_ENABLED, factoryBotLogin, autofixOn } from './config.mjs';
import { isFactoryBranch, IMPLEMENTERS } from './effects.mjs';
import { verifySkipReason } from './verify.mjs';
import { isAmendment, refusalForEdges } from './contract.mjs';
import { mergeOnlyVerdict } from './merge-only.mjs';
import { resolveDocsBase, watermarkAgeDays, docsTrigger, docsHintApplies, isCodePr } from './docs.mjs';
import { fingerprint, dependencyKey } from './fingerprint.mjs';
import { waitingText } from './dependency.mjs';
import { packageMarkerOf, planBlockOf, validatePlan } from './packages.mjs';

/** Agent roster: lane and model per the design doc. */
export const ROSTER = {
  // D-FW43: high, not low. route() copies this entry into the wake, and the wake outranks STAGE_DEFAULTS in stageModel, so a stale value here silently beats the default.
  'triage':               { lane: 'hosted',  model: 'haiku', effort: 'high' },
  'spec-writer':          { lane: 'hosted',  model: 'sonnet', effort: 'high' },
  'architect':            { lane: 'hosted',  model: 'opus', effort: 'medium' },
  'review-fixer':         { lane: 'windows', model: 'sonnet', effort: 'medium' },
  'cpp-implementer':      { lane: 'windows', model: 'haiku', effort: 'high' },
  'content-builder':      { lane: 'windows', model: 'sonnet', effort: 'medium' },
  'story-writer':         { lane: 'hosted',  model: 'opus', effort: 'high' },
  'test-engineer':        { lane: 'windows', model: 'sonnet', effort: 'medium' },
  'code-reviewer':        { lane: 'hosted',  model: 'sonnet', effort: 'high' },
  'originality-reviewer': { lane: 'hosted',  model: 'sonnet', effort: 'medium' },
  'perf-sentinel':        { lane: 'windows', model: 'sonnet', effort: 'low' },
  'build-doctor':         { lane: 'windows', model: 'sonnet', effort: 'high' },
  'playtest-analyst':     { lane: 'hosted',  model: 'sonnet', effort: 'medium' },
  'release-captain':      { lane: 'windows', model: 'sonnet', effort: 'low' },
  // Runs as a batch: on the weekly schedule, by hand, or when a code change merges (docsDecision decides if it runs).
  'docs-keeper':          { lane: 'hosted',  model: 'sonnet', effort: 'medium' },
  'verify':               { lane: 'windows', model: 'sonnet', effort: 'medium' },
  // Works the bulk-fix nits issue. Hosted for docs and factory text; an area under Source/ is moved to the Windows lane (wake()).
  'nit-sweeper':          { lane: 'hosted',  model: 'haiku', effort: 'medium' },
  // Reads the week's run telemetry and proposes prompt or lens changes to the factory (issue #73). Sonnet, not Haiku: judgement over evidence.
  'line-reviewer':        { lane: 'hosted',  model: 'sonnet', effort: 'medium' },
};

/** A sweep runs one group per area, biggest first, up to this many; a backlog under NIT_SPLIT_AT is one group. */
export const NIT_GROUPS_MAX = 6;
export const NIT_SPLIT_AT = 10;

/**
 * The nit-sweeper's wakes, from the open items of the bulk-fix issue (`ctx.nits`, read by the CLI).
 * Items under Source/ need a compile, so their group takes the Windows lane; the rest stay hosted.
 */
export function routeNits(ctx = {}) {
  const nits = ctx.nits;
  if (!nits?.number) return { wake: [], ignore: 'there is no bulk-fix nits issue yet' };
  const open = nits.open ?? [];
  if (!open.length) return { wake: [], ignore: 'the nits checklist has no open items' };
  const byArea = new Map();
  for (const i of open) {
    if (!byArea.has(i.area)) byArea.set(i.area, []);
    byArea.get(i.area).push(i);
  }
  const groups = open.length < NIT_SPLIT_AT ? [['all', open]] : [...byArea.entries()];
  const picked = groups.sort((a, b) => b[1].length - a[1].length).slice(0, NIT_GROUPS_MAX);
  return {
    wake: picked.map(([area, items]) => wake('nit-sweeper',
      { type: 'nits', number: nits.number, area, items: items.map((i) => i.key) },
      { data: { items: items.map((i) => ({ key: i.key, path: i.path, line: i.line ?? null, rule: i.rule, text: i.text })) }, ...(items.some((i) => /^Source\//.test(i.path)) ? { lane: 'windows' } : {}) })),
    ...(groups.length > picked.length ? { notice: `${groups.length - picked.length} more area(s) wait for the next sweep` } : {}),
  };
}

const knownSha = (s) => typeof s === 'string' && /^[0-9a-f]{40}$/.test(s);
const knownText = (s) => typeof s === 'string' && s.length > 0;

/**
 * The docs batch's decision, from the facts the CLI read into `ctx.docs` (see docsFacts in cli.mjs). Pure. A fact
 * that is missing or unreadable wakes nothing, and the reason says which. The wake carries the base the docs diff
 * starts from, so docs-keeper never picks its own.
 * @returns {{ wake: object[], ignore?: string }}
 */
export function docsDecision(ctx = {}) {
  const d = ctx.docs;
  if (!d) return { wake: [], ignore: 'docs facts were not read' };
  if (d.unreadable) return { wake: [], ignore: `docs facts could not be read (${d.unreadable}); nothing woken` };
  if (!knownSha(d.head)) return { wake: [], ignore: 'the main SHA could not be read; nothing woken' };
  if (d.openDocsPr === undefined) return { wake: [], ignore: 'the open factory/docs pull request state could not be read; nothing woken' };
  const now = d.now ?? new Date();
  const mergedPrs = d.mergedPrs ?? [];
  const base = resolveDocsBase({ watermarkText: d.watermarkText, reachable: d.reachable === true, mergedPrs, now });
  if (base.mode === 'none') return { wake: [], ignore: base.reason };
  const milestoneChanged = knownText(d.milestoneAtWatermark) && knownText(d.milestoneAtHead) && d.milestoneAtWatermark !== d.milestoneAtHead;
  const trig = docsTrigger({
    mergedSince: mergedPrs,
    milestoneChanged,
    openDocsPr: d.openDocsPr,
    ageDays: watermarkAgeDays(d.watermarkSetAt, now),
    watermarkValid: base.mode === 'watermark',
  });
  if (!trig.wake) return { wake: [], ignore: trig.reason };
  const merged = mergedPrs.filter((p) => isCodePr(p.files)).map((p) => ({ number: p.number, mergedAt: p.mergedAt, mergeCommitSha: p.mergeCommitSha }));
  const data = {
    base: { mode: base.mode, sha: base.base, reason: base.reason, firstRunFrom: base.firstRunFrom ?? null },
    head: d.head,
    reason: trig.reason,
    mergedPrs: merged,
  };
  return { wake: [wake('docs-keeper', { type: 'docs' }, { data })] };
}

/**
 * What the weekly schedule and a hand-started sweep wake: the nit-sweeper first, then the docs-keeper. Each decides
 * on its own, so neither suppresses the other.
 */
function routeSweeps(ctx) {
  const nit = routeNits(ctx);
  const docs = docsDecision(ctx);
  const wakes = [...nit.wake, ...docs.wake];
  return {
    wake: wakes,
    ...(wakes.length ? {} : { ignore: [nit.ignore, docs.ignore].filter(Boolean).join('; ') }),
    ...(nit.notice ? { notice: nit.notice } : {}),
  };
}

/** Who sent the event: a human, the factory's own app, or some other bot (ignored). */
export function classifySender(sender, env = process.env) {
  if (!sender) return 'unknown';
  if (sender.login === factoryBotLogin(env)) return 'factory';
  if (sender.type === 'Bot' || /\[bot\]$/.test(sender.login ?? '')) return 'other-bot';
  return 'human';
}

/**
 * Only work that needs Unreal Engine or the box's GPU belongs on the Windows machine. A change confined to
 * HARNESS_PATHS is tested with npm test, so it runs on a hosted runner whoever the agent is.
 */
export const harnessOnly = (files) => files.length > 0 && files.every((f) => HARNESS_PATHS.some((re) => re.test(f)));
/** Issue areas that are pure code: an approved issue in one of these is implemented on a hosted runner. */
export const HOSTED_AREAS = ['area:factory'];
const hostedLane = (files) => (harnessOnly(files) ? { lane: 'hosted' } : {});

/**
 * Whether an agent's prompt carries only what project members and the factory wrote. Windows-lane agents
 * always do; so does any implementer, on any lane, because it can change factory/ and .github/ and an
 * outsider's comment must not steer it. Spec context (the PR's linked issue) is always project-only.
 */
export function projectOnlyFor(agent, w, contextRole) {
  const lane = w.lane ?? ROSTER[agent]?.lane;
  return lane === 'windows' || contextRole === 'spec' || IMPLEMENTERS.includes(agent);
}

const labelNames = (obj) => (obj?.labels ?? []).map((l) => (typeof l === 'string' ? l : l.name));
/** The issue's recognized kinds (kind:<k> labels with k in KINDS). */
export const kindsOf = (labels) => labels.filter((l) => l.startsWith('kind:')).map((l) => l.slice(5)).filter((k) => KINDS.includes(k));
/**
 * Windows-lane agents that need an editor to themselves: content-builder drives the editor over MCP, verify
 * captures from one. They run on an `unreal-editor` runner, one at a time. Everything else on the Windows box
 * only compiles and runs tests, so it takes any `unreal-build` runner.
 */
export const EDITOR_AGENTS = new Set(['content-builder', 'verify']);
/** perf-sentinel measures frame time, so it takes only the first runner (label unreal), never a second editor slot. */
export const PERF_AGENTS = new Set(['perf-sentinel']);
export const RUNNER_LABELS = {
  editor: ['self-hosted', 'windows', 'unreal-editor'],
  perf: ['self-hosted', 'windows', 'unreal'],
  build: ['self-hosted', 'windows', 'unreal-build'],
};
export const runsOn = (agent) => RUNNER_LABELS[EDITOR_AGENTS.has(agent) ? 'editor' : PERF_AGENTS.has(agent) ? 'perf' : 'build'];

const wake = (agent, subject, extra = {}) => {
  const w = { agent, ...ROSTER[agent], subject, ...extra };
  return w.lane === 'windows' ? { ...w, runs_on: runsOn(agent) } : w;
};

/** Who implements an approved issue of each kind. */
export const IMPLEMENTER_FOR = { story: 'story-writer', content: 'content-builder', systems: 'cpp-implementer', bug: 'cpp-implementer', chore: 'cpp-implementer' };

/**
 * The model for a fix round. The first HAIKU_FIX_ROUNDS rounds run on Haiku, because a round follows the
 * reviewer's exact findings; the later ones run on Sonnet, which is what a fix that Haiku could not land
 * needs. Applies to both fixers.
 */
export function fixModel(round) {
  return { model: round <= HAIKU_FIX_ROUNDS ? 'haiku' : 'sonnet' };
}

/**
 * A dispatch names a pull request by number, head ref and head SHA. repository_dispatch skips the
 * workflow's fork check, so this repeats it, and refuses a PR that is closed, halted or has moved on
 * since the event was sent: a stale event must not wake an agent on the Windows box.
 * @returns {string|null} why the dispatch is refused, or null
 */
export function livePrRefusal(p, info) {
  if (!info) return `pull request #${p.pr} could not be read`;
  if (info.fork !== false) return `pull request #${p.pr} is from a fork`;
  if (!info.open) return `pull request #${p.pr} is closed`;
  if (info.halted) return `pull request #${p.pr} is halted`;
  if (info.headRef !== p.head_ref) return `pull request #${p.pr} no longer has head ${p.head_ref}`;
  if (!p.head_sha || info.headSha !== p.head_sha) return `pull request #${p.pr} has moved past ${String(p.head_sha ?? '?').slice(0, 12)}; the event is stale`;
  return null;
}

/**
 * Ignored reasons a human should hear about on the thread, matched by prefix: `below triage` also covers
 * `below triage (permission: read)`. A bot or a pull request thread is said in the summary only.
 */
const NOTIFY_PREFIXES = ['not a project member', 'below triage', 'empty'];
const notifies = (reason) => NOTIFY_PREFIXES.some((p) => String(reason ?? '').startsWith(p));

/** The hidden marker a notice carries, so each is posted once per comment. */
export const amendMarker = (kind, id) => `<!-- cimmeria-factory:amend-${kind} id=${Number(id)} -->`;

/**
 * The reply to one `/amend` comment, or null when none is due. Before the first pin nothing is said about an
 * authorised amendment: the spec runs read it. An ignored one is said once, when its reason is one a human can
 * act on. With a pin, an authorised one is reported as not pinned: the factory keeps working from the pin.
 * @returns {null | { op: 'comment', issue, body }}
 */
export function amendNotice({ issue, commentId, pin = null, pinCommentId, pinAt, allowed, reason, association, alreadyPosted = false, supersedes = [] }) {
  if (alreadyPosted) return null;
  if (!allowed) {
    if (!notifies(reason)) return null;
    // The association the App token saw for the comment, so an owner shown as NONE can see why and say so.
    const saw = association ? ` (App token saw author_association: ${association})` : '';
    const body = `Amendment ${Number(commentId)} was not added to this issue's contract: ${reason}${saw}. Only a project member with triage permission or higher can amend an issue with \`/amend\`.`;
    return { op: 'comment', issue, body: `${body}\n\n${amendMarker('ignored', commentId)}` };
  }
  if (!pin) return null;
  const from = `the pin taken at ${pinAt ?? 'an earlier time'}${pinCommentId ? ` (comment ${pinCommentId})` : ''}`;
  // A supersedes line takes effect only once the issue is re-approved, so say so rather than imply it already applies.
  // Name each target the line would supersede, so the author can see which amendment or item is at stake.
  const targets = supersedes
    .filter((s) => s && s.target != null)
    .map((s) => `amendment ${Number(s.target)}${s.item != null ? ` item ${Number(s.item)}` : ''}`);
  const effect = targets.length
    ? ` It would supersede ${targets.join(', ')}. Its supersedes line takes effect only when the issue is re-approved.`
    : '';
  const body = `Amendment ${Number(commentId)} is not pinned. The factory keeps working from ${from}.${effect} Remove and re-add \`${LABELS.specApproved}\` to pin it.`;
  return { op: 'comment', issue, body: `${body}\n\n${amendMarker('stale', commentId)}` };
}

/**
 * A dispatch that wakes an implementer on an issue is checked against the live issue: it must still be an open,
 * approved, unhalted issue that a human approved and that has no open pull request yet. A stale or forged
 * repair (closed issue, bot-added approval, work already in a PR) must not wake an agent.
 * @param {number} number the issue the repair names
 * @param {null | undefined | { pull?: boolean, open: boolean, halted: boolean, approved: boolean, approvedBy: 'human' | string | null, openPr: boolean }} info
 * @returns {string|null} why the dispatch is refused, or null
 */
export function liveIssueRefusal(number, info) {
  if (!info) return `issue #${number} could not be read`;
  if (info.pull) return `#${number} is a pull request, not an issue`;
  if (!info.open) return `issue #${number} is closed`;
  if (info.halted) return `issue #${number} is halted`;
  if (!info.approved) return `issue #${number} is not approved (${LABELS.specApproved} is not set)`;
  if (info.approvedBy !== 'human') return `${LABELS.specApproved} on issue #${number} was not set by a human (${info.approvedBy ?? 'unknown'})`;
  if (info.openPr) return `issue #${number} already has an open pull request`;
  return null;
}

/**
 * A `factory.reconcile` repair (factory-reconcile.yml, write job) wakes one agent on an item it found stuck.
 * reconcile.mjs computed the hop and round from the item's own markers; route checks them and passes them on.
 * The round is never incremented: a repair continues the pull request's current fix round.
 */
function routeReconcile(p, ctx) {
  const s = p.subject ?? {};
  const hop = Number(p.hop);
  const round = Number(p.round);
  if (!Number.isInteger(hop) || hop < 1 || hop > MAX_HOPS) return { wake: [], ignore: `reconcile repair has hop ${p.hop}; the chain is halted` };
  if (!Number.isInteger(round) || round < 0 || round > MAX_FIX_ROUNDS) return { wake: [], ignore: `reconcile repair has round ${p.round}; it is outside 0..${MAX_FIX_ROUNDS}` };
  if (!ROSTER[p.wake]) return { wake: [], ignore: `reconcile repair names unknown agent ${p.wake}` };
  const number = Number(s.number);
  if (!Number.isInteger(number) || number < 1) return { wake: [], ignore: 'reconcile repair has no subject number' };
  if (s.type === 'issue') {
    const why = liveIssueRefusal(number, ctx.issue);
    if (why) return { wake: [], ignore: why };
    return { wake: [{ ...wake(p.wake, { type: 'issue', number }, { data: p }), hop, round }] };
  }
  if (s.type !== 'pr') return { wake: [], ignore: `reconcile repair has subject type ${s.type}` };
  const why = livePrRefusal({ pr: number, head_ref: s.headRef, head_sha: s.headSha }, ctx.pr);
  if (why) return { wake: [], ignore: why };
  // The same gates review.changes applies to the live PR: an opt-out wins, and only factory/ branches or
  // opted-in PRs get a repair. A repair wakes the PR's own implementer, the review-fixer or a reviewer, nothing else.
  const info = ctx.pr;
  if (info?.noAutofix) return { wake: [], ignore: `pull request is labelled ${LABELS.noAutofix}; a human addresses its review` };
  const factoryBranch = isFactoryBranch(String(info?.headRef ?? ''));
  if (!factoryBranch && info?.autofix !== true) return { wake: [], ignore: `reconcile repairs a pull request only for factory/ branches or when it is opted in (labelled ${LABELS.autofix})` };
  const allowed = [...(factoryBranch && IMPLEMENTERS.includes(info.agent) ? [info.agent] : []), 'review-fixer', 'code-reviewer', 'originality-reviewer'];
  if (!allowed.includes(p.wake)) return { wake: [], ignore: `reconcile repair may not wake ${p.wake} on pull request #${number}` };
  const subject = { type: 'pr', number, headRef: s.headRef, headSha: s.headSha };
  const fixer = [...Object.values(IMPLEMENTER_FOR), 'review-fixer'].includes(p.wake);
  return { wake: [{ ...wake(p.wake, subject, { data: p, ...(fixer ? fixModel(round) : {}), ...hostedLane(ctx.files ?? []) }), hop, round }] };
}

/**
 * An issue comment that may be an amendment. Pure: it never wakes anyone. The caller resolves the author's
 * permission and the pin (both need the network) for a `candidate`.
 */
function routeComment(payload, sender) {
  const c = payload.comment ?? {};
  const commentId = c.id;
  const author = c.user?.login ?? payload.sender?.login;
  if (payload.action !== 'created' || !isAmendment(c.body)) return { wake: [], ignore: 'comment is not an amendment' };
  if (sender === 'factory') return { wake: [], ignore: 'factory comment' };
  if (sender === 'other-bot') return { wake: [], ignore: `sender ${payload.sender.login} is not the factory app`, amend: { kind: 'ignored', commentId, author, reason: 'bot', notify: false } };
  if (sender !== 'human') return { wake: [], ignore: 'comment has no known sender' };
  if (payload.issue?.pull_request) return { wake: [], ignore: 'amendments apply to issues, not pull requests', amend: { kind: 'ignored', commentId, author, reason: 'on a pull request', notify: false } };
  if (labelNames(payload.issue).includes(LABELS.halted)) return { wake: [], ignore: 'issue is halted; a human must remove factory:halted' };
  // The association the webhook payload carries, logged beside the REST-list value the route job reads.
  const payloadAssociation = c.author_association ? { association: c.author_association } : {};
  return { wake: [], ignore: 'amendment to check', amend: { kind: 'candidate', commentId, author, ...payloadAssociation } };
}

/**
 * Route one event.
 * @param {string} event  GitHub event name (issues, issue_comment, pull_request, repository_dispatch, workflow_run, push)
 * @param {object} payload GitHub event payload
 * @param {{ files?: string[], env?: object, repo?: string, pr?: { agent: string|null, open: boolean, halted: boolean, headRef: string, headSha: string, fork: boolean }, spec?: { brief: object|null, plan: object|null }, amend?: object, nits?: object, docs?: object }} ctx
 *   extra facts the workflow fetched: `pr` is the pull request a dispatch names, `spec` the brief and
 *   plan found on an issue being approved (contract.mjs findSpec), `amend` the findAmendments result for it,
 *   `nits` the open bulk-fix items, `docs` the docs batch facts (cli.mjs docsFacts; unreadable facts wake nothing)
 * @returns {{ wake: object[], ignore?: string, gateViolation?: string, amend?: object }}
 */
export function route(event, payload, ctx = {}) {
  const decision = routeWake(event, payload, ctx);
  const pr = readyOffFor(event, payload);
  // A red signal or a new head takes the factory:ready label off, whatever else the event does (no wake of its own).
  return pr ? { ...decision, readyOff: { pr } } : decision;
}

/** The PR whose ready label this event takes off: a new head, a closed PR, or a failed ci run. */
function readyOffFor(event, payload) {
  if (event === 'pull_request' && ['synchronize', 'closed'].includes(payload.action)) return payload.pull_request?.number ?? null;
  if (event === 'workflow_run') {
    const run = payload.workflow_run;
    if (run?.name === CI_WORKFLOW_NAME && run.conclusion && run.conclusion !== 'success') return run.pull_requests?.[0]?.number ?? null;
  }
  return null;
}

function routeWake(event, payload, ctx = {}) {
  const env = ctx.env ?? process.env;
  const bot = factoryBotLogin(env);
  const sender = classifySender(payload.sender, env);
  // The tracking issue holds the reconcile summary; its edits and comments must never wake an agent or loop.
  const tracking = Number(env.FACTORY_RECONCILE_ISSUE);
  if ((event === 'issues' || event === 'issue_comment') && Number.isInteger(tracking) && tracking > 0 && Number(payload.issue?.number) === tracking) {
    return { wake: [], ignore: `issue #${tracking} is the reconcile tracking issue; it never wakes an agent` };
  }
  if (event === 'issue_comment') return routeComment(payload, sender);
  if (sender === 'other-bot') return { wake: [], ignore: `sender ${payload.sender.login} is not the factory app` };

  if (event === 'issues') {
    const issue = payload.issue;
    const labels = labelNames(issue);
    if (labels.includes(LABELS.halted)) return { wake: [], ignore: 'issue is halted; a human must remove factory:halted' };
    if (issue.pull_request) return { wake: [], ignore: 'pull request, not an issue' };
    // The bulk-fix checklist is the factory's own bookkeeping: triage must never run on it.
    if (labels.includes(LABELS.nits)) return { wake: [], ignore: 'the bulk-fix nits issue is not triaged' };
    // The weekly line-review report is the factory's own bookkeeping: no agent wakes on it (issue #73).
    if (labels.includes(LABELS.lineReview)) return { wake: [], ignore: 'the line-review report is not triaged' };
    const subject = { type: 'issue', number: issue.number };

    // A sub-issue made by the decompose step (#92) is planned already: triage and spec-writer never run over it.
    // Only the factory's bot can make a package: a human who pastes the marker text gets triage like any issue.
    if (payload.action === 'opened' && packageMarkerOf(issue.body, issue.user?.login, bot)) return { wake: [], ignore: 'a work package from a decomposed plan is planned by its parent' };
    if (payload.action === 'opened') return { wake: [wake('triage', subject)] };
    if (payload.action !== 'labeled') return { wake: [], ignore: `issues.${payload.action} wakes no one` };

    const added = payload.label?.name;
    if (added === LABELS.needsSpec) return { wake: [wake('spec-writer', subject)] };
    if (added === LABELS.needsPlan) return { wake: [wake('architect', subject)] };
    if (added === LABELS.specApproved) {
      if (sender !== 'human') return { wake: [], gateViolation: `${LABELS.specApproved} added by ${payload.sender.login}; only a human may approve a spec` };
      // Approval starts paid, unattended work: refuse it, and say why on the issue, unless the issue is
      // unambiguous and its contract exists.
      const refuse = (why) => ({ wake: [], ignore: why, notice: `Not started: ${why}. Fix that, then remove and re-add \`${LABELS.specApproved}\`.` });
      const kinds = kindsOf(labels);
      if (kinds.length !== 1) return refuse(kinds.length ? `the issue has ${kinds.length} kinds (${kinds.map((k) => `kind:${k}`).join(', ')}); it needs exactly one` : `the issue has no kind label (one of ${KINDS.map((k) => `kind:${k}`).join(', ')})`);
      if (!ctx.spec?.brief) return refuse('the issue has no design brief (a `## Design brief` comment by the factory or a project member)');
      if (kinds[0] === 'systems' && !ctx.spec.plan) return refuse('a systems issue needs a module plan (a `## Module plan` comment) before approval');
      if (ctx.amend?.overLimit) return refuse(ctx.amend.overLimit);
      // A supersedes line that names nothing, a later comment, or an item the target lacks cannot be applied: refuse, never guess.
      if (ctx.amend?.effective?.invalid?.length) return refuse(refusalForEdges(ctx.amend.effective.invalid));
      // A work package waits for every blocker it was given (#92). The notice names the open ones, so a human sees the order.
      const pkg = packageMarkerOf(issue.body, issue.user?.login, bot);
      if (pkg) {
        if (ctx.blockers?.error) return { wake: [], ignore: `could not read the blockers of #${issue.number}`, notice: `Not started: could not read the blockers of this work package (${ctx.blockers.error}). Re-add \`${LABELS.specApproved}\` to retry.` };
        if (ctx.blockers === undefined) return { wake: [], ignore: 'blockers not read', notice: `Not started: could not read the blockers of this work package. Re-add \`${LABELS.specApproved}\` to retry.` };
        if (ctx.blockers.open?.length) {
          const list = ctx.blockers.open.map((b) => `#${b}`).join(', ');
          return { wake: [], ignore: `blocked by ${list} (open)`, notice: `Not started: blocked by ${list} (open). Re-add \`${LABELS.specApproved}\` when ${ctx.blockers.open.length > 1 ? 'they merge' : 'it merges'}.` };
        }
      }
      // A parent whose plan is decomposed (#92) gets sub-issues, not an implementer. The pinned plan's hidden block decides; it is re-validated here.
      // The block must come from the factory's bot: a plan comment a human wrote (or a forged block) is refused, not read.
      const planBlock = planBlockOf(ctx.spec.plan, bot);
      if (planBlock.error) return refuse(planBlock.error);
      const sized = planBlock.block;
      if (sized?.execution) {
        const check = validatePlan(sized.execution, sized.work_packages);
        if (check.decomposed && pkg) return refuse('a work package cannot be decomposed again (nested decomposition is out of scope; a human re-plans it)');
        if (check.decomposed && !check.ok) return refuse(`the decomposition is invalid (${check.failures.map((f) => `${f.rule}: ${f.message}`).join('; ')})`);
        if (check.decomposed) return { wake: [], decompose: { issue: issue.number, count: check.order.length }, ignore: `decomposed into ${check.order.length} work packages` };
      }
      const implementer = IMPLEMENTER_FOR[kinds[0]];
      // A factory-tooling issue touches no game code, so it stays off the Windows box. The label is advisory:
      // agents can write area: labels and approval does not pin them. If the implementer edits Source/ on this lane,
      // require-tests skips Unreal tests off Windows and the unreal CI job reports it later.
      const pureCode = labels.some((l) => HOSTED_AREAS.includes(l)) && implementer === 'cpp-implementer';
      // Re-approval is the retry after a block: it clears `blocker` (cli.mjs removes it once the run is dispatched).
      const clearing = labels.includes(LABELS.blocker);
      const w = wake(implementer, subject, pureCode ? { lane: 'hosted' } : {});
      if (clearing) w.clearedBlocker = true;
      return { wake: [w], ...(clearing ? { clearBlocker: { issue: issue.number } } : {}) };
    }
    return { wake: [], ignore: `label ${added} wakes no one` };
  }

  if (event === 'pull_request') {
    const pr = payload.pull_request;
    // A merged code change to the default branch may start the docs batch. Forks count: their code merges too.
    // A human clears an external dependency by removing its label; the next unreal run then proceeds.
    // The factory's own label removal (clearDependencyEffects) comes back as this event: its record is already
    // `cleared`, so it is ignored, and the status and comment are not written twice.
    if (payload.action === 'unlabeled' && payload.label?.name === LABELS.awaitingLore) {
      if (ctx.record?.status === 'cleared') return { wake: [], ignore: 'label removal is the factory\'s own clear; the wait is already cleared' };
      return { wake: [], clearDependency: { issue: pr.number, headSha: pr.head?.sha, reason: 'label removed by a human', pendingDescription: `Wait removed by a person (#${pr.number}); re-run ci on this commit for the integrated checks` } };
    }
    // A closed PR, or one no longer touching a binary asset, drops its dependency with a note (see staleNote).
    if (payload.action === 'closed' && !pr.merged && ctx.dependency?.set) {
      return { wake: [], clearDependency: { issue: pr.number, headSha: pr.head?.sha, reason: 'pull request closed' } };
    }
    if (payload.action === 'closed') {
      const defaultBranch = payload.repository?.default_branch ?? 'main';
      if (!pr.merged) return { wake: [], ignore: 'pull_request.closed without a merge wakes no one' };
      if (pr.base?.ref !== defaultBranch) return { wake: [], ignore: `pull request merged to ${pr.base?.ref}, not ${defaultBranch}; the docs batch reads the default branch` };
      return docsDecision(ctx);
    }
    if (pr.head?.repo?.full_name !== payload.repository?.full_name) {
      return { wake: [], ignore: 'pull request from a fork; the factory runs only on branches from this repository' };
    }
    if (labelNames(pr).includes(LABELS.halted)) return { wake: [], ignore: 'pull request is halted' };
    if (pr.draft) return { wake: [], ignore: 'draft pull request' };
    const subject = { type: 'pr', number: pr.number, headRef: pr.head.ref, headSha: pr.head.sha, ...(autofixOn({ labels: labelNames(pr), author: pr.user?.login }, env) ? { autofix: true } : {}), ...(labelNames(pr).includes(LABELS.noAutofix) ? { noAutofix: true } : {}) };
    const out = [];
    // The factory's own tests and build-fix PRs (factory/pr-<n>-*) do not get tests written for them.
    const factoryFollowUp = /^factory\/pr-\d+-/.test(pr.head.ref);
    const files = ctx.files ?? [];
    // A push that only merges the base into the PR leaves the PR's own change where it was (merge-only.mjs). Then the
    // review of the reviewed head still stands and is carried to the new head; otherwise the reviewers run as before.
    let reviewNote;
    if (payload.action === 'synchronize' && ctx.mergeOnly) {
      const v = mergeOnlyVerdict(ctx.mergeOnly);
      if (v.skip) return { wake: [], ignore: v.reason, carry: { pr: pr.number, sha: pr.head.sha, statuses: v.statuses } };
      reviewNote = `Reviewers woken on a merge-only push: ${v.reason}`;
    }
    if ((payload.action === 'opened' || payload.action === 'ready_for_review') && !factoryFollowUp) out.push(wake('test-engineer', subject, hostedLane(files)));
    if (['opened', 'synchronize', 'reopened', 'ready_for_review'].includes(payload.action)) {
      // The docs hint is the reviewer's fifth check; the prompt says so only where it applies (docsHintApplies).
      out.push(wake('code-reviewer', subject, { data: { docsHint: docsHintApplies({ files, headRef: pr.head.ref }) } }));
      if (files.some((f) => ORIGINALITY_PATHS.some((re) => re.test(f)))) out.push(wake('originality-reviewer', subject));
    }
    return out.length ? { wake: out, ...(reviewNote ? { reviewNote } : {}) } : { wake: [], ignore: `pull_request.${payload.action} wakes no one` };
  }

  if (event === 'repository_dispatch') {
    const p = payload.client_payload ?? {};
    if (payload.action === 'factory.reconcile') return routeReconcile(p, ctx);
    const subject = p.pr ? { type: 'pr', number: p.pr, headRef: p.head_ref, headSha: p.head_sha } : { type: 'none' };
    if (payload.action === 'infra.retry') {
      // The one automatic retry of an infrastructure failure (finalize.mjs): the same agent, the same hop and round,
      // on another runner. It spends no hop and no fix round; cli.mjs keeps the hop and round it finds here.
      const orig = p.wake && typeof p.wake === 'object' ? p.wake : {};
      if (Number(p.infra_attempt) !== 2) return { wake: [], ignore: 'infra.retry must carry infra_attempt 2' };
      if (!ROSTER[orig.agent]) return { wake: [], ignore: 'infra.retry names no known agent' };
      if (!Number.isInteger(orig.hop) || orig.hop < 1 || orig.hop > MAX_HOPS) return { wake: [], ignore: 'infra.retry carries no valid hop' };
      if (!Number.isInteger(orig.round ?? 0) || (orig.round ?? 0) < 0) return { wake: [], ignore: 'infra.retry carries no valid round' };
      const exclude = typeof p.exclude_runner === 'string' && p.exclude_runner.length <= 60 ? p.exclude_runner : null;
      // The wake may be minutes old: it is checked against the live pull request, as every other dispatch that names one.
      // cli.mjs reads ctx.pr for infra.retry from this same subject (infraRetryPr). A missing read refuses.
      const s = orig.subject;
      if (s?.type === 'pr') {
        const why = livePrRefusal({ pr: Number(s.number), head_ref: s.headRef, head_sha: s.headSha }, ctx.pr);
        if (why) return { wake: [], ignore: why };
      }
      // The retry keeps the lane the failed wake had. nit-sweeper's Source/ group runs on Windows (wake()), and the
      // roster's hosted lane must not overwrite that. The roster fills only what the payload does not carry.
      const lane = orig.lane === 'windows' || orig.lane === 'hosted' ? orig.lane : ROSTER[orig.agent].lane;
      const base = { ...orig };
      delete base.runs_on;
      const retry = { ...ROSTER[orig.agent], ...base, agent: orig.agent, lane, infra_attempt: 2, exclude_runner: exclude, event: 'infra.retry' };
      return { wake: [lane === 'windows' ? { ...retry, runs_on: runsOn(orig.agent) } : retry] };
    }
    // The probe (cli dependency-probe) found the Lore workspace matches lore-manifest.json. No model runs.
    if (payload.action === 'dependency.cleared') {
      if (!p.pr) return { wake: [], ignore: 'dependency.cleared without a pull request' };
      const why = livePrRefusal(p, ctx.pr);
      if (why) return { wake: [], ignore: why };
      if (!ctx.dependency?.set) return { wake: [], ignore: 'no dependency is set on this pull request' };
      if (ctx.dependency.generic) return { wake: [], ignore: 'a generic wait clears only when its label is removed' };
      return { wake: [], clearDependency: { issue: p.pr, headSha: p.head_sha, reason: String(p.reason ?? 'the Lore workspace matches lore-manifest.json').slice(0, 200) } };
    }
    if (payload.action === 'build.failed') {
      if (p.infra) return { wake: [], ignore: 'build.failed for an infrastructure failure: the runner is at fault, not the build' };
      if (!p.pr) return { wake: [], ignore: 'build.failed without a pull request (main is fixed by a human)' };
      const why = livePrRefusal(p, ctx.pr);
      if (why) return { wake: [], ignore: why };
      // The probe cleared the wait in the run that failed (`dependency_cleared`): the stage did run, so its failure
      // is diagnosed. The label may still be on until dependency.cleared is applied, so the wait is not read.
      const dep = p.dependency_cleared === true ? undefined : ctx.dependency;
      if (p.stage === 'unreal' && dep?.set) {
        return { wake: [], ignore: `waiting on ${waitingText(dep, p.pr)}` };
      }
      // An unchanged failure (same checks, tests, errors, runtime files and dependency state) is not diagnosed again.
      const fp = fingerprint({ check: `${p.stage}`, firstStep: p.stage, logTail: p.log_tail ?? '', changed: ctx.changedShas ?? [], dependency: dependencyKey(dep) });
      // Only the newest diagnosis counts: the brief's rule is "unchanged since the last diagnosis". An A, B, A sequence
      // diagnoses the second A, because the newest diagnosis is B.
      const newest = (ctx.diagnoses ?? [])[0];
      const seen = newest && newest.fingerprint === fp ? newest : null;
      if (seen) return { wake: [], ignore: `same failure as diagnosis ${seen.commentId}`, sameFailure: { fingerprint: fp, diagnosis: seen, head: p.head_sha } };
      return { wake: [wake('build-doctor', { ...subject, ...(ctx.pr?.autofix ? { autofix: true } : {}), ...(ctx.pr?.noAutofix ? { noAutofix: true } : {}) }, { data: { ...p, fingerprint: fp }, ...hostedLane(ctx.files ?? []) })] };
    }
    // The integrated Unreal stage reported its result for the head commit (report-unreal in factory-ci.yml). It
    // sets the factory/unreal status: pending while a wait holds it, otherwise the run's own pass or failure.
    if (payload.action === 'unreal.reported') {
      if (!p.pr) return { wake: [], ignore: 'unreal.reported without a pull request' };
      const why = livePrRefusal(p, ctx.pr);
      if (why) return { wake: [], ignore: why };
      if (!['waiting', 'passed', 'failed'].includes(p.outcome)) return { wake: [], ignore: `unreal outcome ${String(p.outcome)} sets no status` };
      return { wake: [], unrealStatus: { outcome: p.outcome, issue: p.pr, waitingFor: String(p.waiting_for ?? '').slice(0, 200), headSha: p.head_sha } };
    }
    if (payload.action === 'review.changes') {
      // A blocking review wakes the implementer that opened a factory/ PR, or, on any other branch, the
      // review-fixer, but only if the PR opted in with factory:autofix (checked on the live PR).
      const info = ctx.pr;
      const factoryBranch = isFactoryBranch(String(p.head_ref ?? ''));
      if (info?.noAutofix) return { wake: [], ignore: `pull request is labelled ${LABELS.noAutofix}; a human addresses its review` };
      if (!p.pr || (!factoryBranch && info?.autofix !== true)) return { wake: [], ignore: `review.changes is only acted on for factory/ branches or for pull requests by an authorized author (or labelled ${LABELS.autofix})` };
      // Several reviewers can block the same push; once a fix lands, the others' feedback is stale.
      const why = livePrRefusal(p, info);
      if (why) return { wake: [], ignore: why };
      const round = (Number(p.round) || 0) + 1;
      if (round > MAX_FIX_ROUNDS) return { wake: [], ignore: `pull request #${p.pr} has used its ${MAX_FIX_ROUNDS} fix rounds`, roundsExhausted: true };
      if (!factoryBranch) {
        // Opted-in human PR: a fixer commits to its branch. Harness-only changes need no Unreal box.
        return { wake: [wake('review-fixer', { ...subject, autofix: true }, { data: p, ...fixModel(round), ...hostedLane(ctx.files ?? []) })] };
      }
      if (!IMPLEMENTERS.includes(info.agent)) return { wake: [], ignore: `pull request #${p.pr} was not opened by a factory implementer; a human addresses its review` };
      return { wake: [wake(info.agent, subject, { data: p, ...fixModel(round), ...hostedLane(ctx.files ?? []) })] };
    }
    if (payload.action === 'verify.requested') {
      // Inert while the capture hook is missing (VERIFY_ENABLED): nothing is woken, however the dispatch arrived.
      if (!(ctx.verifyEnabled ?? VERIFY_ENABLED)) return { wake: [], ignore: 'verify is off until the game-side capture hook exists' };
      // Sent by apply once a PR's reviewers, perf, CI and tests are green on this commit. Verify runs only
      // for a factory branch (or an opted-in PR) whose live head is still that commit.
      const info = ctx.pr;
      if (!p.pr) return { wake: [], ignore: 'verify.requested without a pull request' };
      if (!isFactoryBranch(String(p.head_ref ?? '')) && info?.autofix !== true) return { wake: [], ignore: `pull request #${p.pr} is not a factory branch or opted in` };
      const why = livePrRefusal(p, info);
      if (why) return { wake: [], ignore: why };
      // Skips are decided here from the file list and the branch, never by a model. A skipped run still
      // reports, on the hosted lane, so the status is set and the ready check can proceed.
      const skip = verifySkipReason({ files: ctx.files ?? [], branch: p.head_ref, pinned: ctx.pinned === true });
      const prSubject = { type: 'pr', number: p.pr, headRef: p.head_ref, headSha: p.head_sha };
      return { wake: [skip
        ? wake('verify', prSubject, { data: p, lane: 'hosted', skipCapture: true, skip })
        : wake('verify', prSubject, { data: p })] };
    }
    // A reviewer asked for a full review of this head (#122, needs_full_review). The hop and round come from the
    // dispatch (cmdRoute): the rerun takes one hop and spends no fix round. Only a live head is reviewed.
    if (payload.action === 'review.rerun') {
      if (!p.pr) return { wake: [], ignore: 'review.rerun without a pull request' };
      const why = livePrRefusal(p, ctx.pr);
      if (why) return { wake: [], ignore: why };
      return { wake: [wake('code-reviewer', subject, { data: { ...p, full_review: true } })] };
    }
    // The shadow full review of a sampled incremental round (#165). It is read-only toward the PR: the run posts nothing
    // (quiet: no start comment), and apply writes only its own measurement. A moved or closed head drops it, unnoted
    // on the PR, and the drop is counted by the audit, not as a miss.
    if (payload.action === 'review.audit') {
      if (!p.pr) return { wake: [], ignore: 'review.audit without a pull request' };
      const why = livePrRefusal(p, ctx.pr);
      if (why) return { wake: [], ignore: `audit dropped: ${why}` };
      return { wake: [wake('code-reviewer', subject, { data: { ...p, audit: true }, quiet: true })] };
    }
    if (payload.action === 'playtest.reported') return { wake: [wake('playtest-analyst', subject, { data: p })] };
    if (payload.action === 'session.summary') return { wake: [], ignore: 'session.summary is logged, not routed' };
    return { wake: [], ignore: `dispatch ${payload.action} wakes no one` };
  }

  if (event === 'workflow_run') {
    const run = payload.workflow_run;
    if (run.name !== CI_WORKFLOW_NAME || run.conclusion !== 'success') return { wake: [], ignore: 'not a successful CI run' };
    if (run.head_repository?.full_name !== payload.repository?.full_name) return { wake: [], ignore: 'CI run from a fork' };
    const pr = run.pull_requests?.[0];
    // A commit on main was measured as the PR that landed it; measuring it again only spends the Windows box.
    if (!pr) return { wake: [], ignore: 'CI on a commit with no pull request; its PR was already measured' };
    const subject = { type: 'pr', number: pr.number, headRef: run.head_branch, headSha: run.head_sha };
    // No runtime path changed: say so on the hosted lane, with no build and no capture. An unknown file list is measured.
    const files = ctx.files ?? [];
    const unaffected = files.length > 0 && !files.some((f) => PERF_PATHS.some((re) => re.test(f)));
    return { wake: [wake('perf-sentinel', subject, unaffected ? { lane: 'hosted', skipCapture: true } : {})] };
  }

  if (event === 'push') {
    const ref = payload.ref ?? '';
    if (ref.startsWith('refs/tags/v')) return { wake: [wake('release-captain', { type: 'tag', tag: ref.slice(10) })] };
    return { wake: [], ignore: 'push wakes no one' };
  }

  // The weekly sweep, or a person starting one by hand: the nit-sweeper works the bulk-fix checklist and the docs-keeper the docs batch.
  if (event === 'workflow_dispatch' && payload?.inputs?.republish_run) return { wake: [], ignore: 'republish is handled by the republish job' };
  if (event === 'schedule' || event === 'workflow_dispatch') return routeSweeps(ctx);

  return { wake: [], ignore: `event ${event} is not routed` };
}
