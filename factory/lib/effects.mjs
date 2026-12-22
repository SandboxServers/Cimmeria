// Turn an agent's validated structured output into GitHub effects.
// Pure: returns a list of effects; github.mjs executes them. Agents never hold write tokens.

import { LABELS, KINDS, AGENT_LABEL_ALLOW, STATUS, MAX_HOPS, factoryBotLogin, DOCS_BRANCH } from './config.mjs';
import { failureMarker } from './fingerprint.mjs';
import { newRecord, setDependencyEffects } from './dependency.mjs';

import { marker, withRound } from './hop.mjs';
import { defangMarkers, renderPackageTable, validatePlan, workPackagesMarker } from './packages.mjs';
import { escalationAllowed, reviewerEscalation } from './review-round.mjs';
import { evidenceBody, evidenceDescription, evidenceMarker } from './verify.mjs';
import { REOPENED_MARKER, blockingOpen, findDuplicate, findingMarker, openFactory, reopenedFrom, resolvable, threadText } from './threads.mjs';
import { judgeFinding, judgeFindings, demotionNote, ruleOf } from './policy.mjs';
import { fixedMarker } from './nits.mjs';
import { closingLine, neutraliseClosing, setClosingLine } from './closing.mjs';
import { playtestFindingMarker, reportKey } from './playtest-findings.mjs';
import { IMPLEMENTER_FOR, allowedLabels, isFactoryBranch, loreRecord, nextSteps, pushPlan, signed } from './effects-common.mjs';
import { stopNext, triageNext } from '../cimmeria/next-steps.mjs';

export { IMPLEMENTERS, allowedLabels, isFactoryBranch, nextSteps, pushMode, pushPlan, pushTarget } from './effects-common.mjs';

/** What happens next, said at the end of each comment: what the factory does by itself, and what needs a person. */
const auto = (t) => `🤖 **Automatic:** ${t}`;
const human = (t) => `👤 **Needs you:** ${t}`;


/**
 * A blocking review on a factory/ branch wakes the agent that wrote it to fix the comments.
 * Human branches are never touched; MAX_HOPS bounds the rounds.
 */
/** Does a blocking review wake someone to fix it on this PR? */
const reviewFix = (ctx) => ctx.subject.type === 'pr' && (isFactoryBranch(ctx.subject.headRef ?? '') || ctx.subject.autofix === true);
const afterReview = (ok, autoFix) => ok
  ? [auto('this check passed. When every check is green the factory @-mentions the reviewers.'), human('review and merge when the factory pings you. Only a person merges.')]
  : [autoFix ? auto('the implementer is woken to fix the blocking comments on this branch and the checks re-run.') : human(`address the blocking comments. The factory does not touch a human's branch; add \`${LABELS.autofix}\` to the PR to let review-fixer do it.`)];

function reviewChanges(ctx, reviewer, comments) {
  const s = ctx.subject;
  if (s.type !== 'pr' || s.noAutofix === true || !(isFactoryBranch(s.headRef ?? '') || s.autofix === true)) return [];
  const cap = (t, n) => String(t ?? '').slice(0, n);
  return [{
    op: 'dispatch', type: 'review.changes',
    payload: {
      pr: s.number, head_ref: s.headRef, head_sha: s.headSha, hop: ctx.hop, round: ctx.round ?? 0, reviewer,
      comments: comments.slice(0, 25).map((c) => ({ path: cap(c.path, 300), line: c.line ?? null, body: cap(c.body, 1500), thread_id: c.thread_id ?? null })),
    },
  }];
}

/**
 * The perf status comes only from perf.json, the capture the factory ran and stamped with the commit it
 * built. Nothing the agent says can set it.
 * - A capture of a different commit than the subject is an error, never a pass.
 * - With no project or no reference scene, it says "Not measured". That passes while the budget file's
 *   `require_capture` is false (bootstrap) and fails once it is true (the scene is mandatory).
 */
export function perfStatus(perf, subject = {}) {
  const no = (state, why) => ({ state, description: `Not measured: ${why}`.slice(0, 140), measured: false, regressed: false });
  if (!perf) return no('error', 'no factory capture');
  if (!perf.sha) return no('error', 'the capture does not say which commit it measured');
  if (subject.headSha && perf.sha !== subject.headSha) return no('error', `the capture measured ${String(perf.sha).slice(0, 12)}, not ${subject.headSha.slice(0, 12)}`);
  const budget = Number(perf.budget_ms);
  if (perf.status === 'ok' && perf.frame?.p95 != null && Number.isFinite(budget)) {
    const p95 = Number(perf.frame.p95);
    return { state: p95 <= budget ? 'success' : 'failure', description: `p95 ${p95.toFixed(2)} ms / ${budget} ms budget`, measured: true, regressed: p95 > budget };
  }
  if (perf.status === 'unaffected') return { state: 'success', description: 'Not affected: no runtime path changed, so nothing to measure', measured: false, regressed: false };
  if (perf.status === 'no-project' || perf.status === 'no-scene') {
    const what = perf.status === 'no-project' ? 'no Unreal project' : `no reference scene${perf.map ? ` (${perf.map})` : ''}`;
    return perf.required ? no('failure', `${what}, and a capture is required`) : no('success', `${what} yet; not required during bootstrap`);
  }
  return no('error', perf.reason ?? `capture ${perf.status ?? 'failed'}`);
}

/** The report perf-sentinel would write, from the capture alone: routine results cost no model call. */
export function perfReport(perf, subject = {}) {
  const st = perfStatus(perf, subject);
  const row = (name, s) => (s ? `| ${name} | ${s.avg} | ${s.p95} | ${s.max} |` : '');
  const table = perf?.status === 'ok' && perf.frame
    ? ['| Thread | avg ms | p95 ms | max ms |', '|---|---|---|---|', row('Frame', perf.frame), row('Game', perf.game), row('Render', perf.render), row('GPU', perf.gpu)].filter((l) => l !== '').join('\n')
    : '';
  // New captures split load and warm-up frames out (scripts/unreal/perf-frames.mjs). The table and the gate are gameplay only.
  const gp = perf?.status === 'ok' && perf.gameplay ? perf.gameplay : null;
  const excluded = (perf?.frames_load ?? 0) + (perf?.frames_warmup ?? 0);
  const gameplayLine = gp
    ? `\n\nGameplay: ${gp.frames} frames, ${gp.hitches} hitches (≥ ${perf.hitch_ms ?? 33.3} ms), max ${gp.max} ms.${excluded > 0 ? ` Excluded: ${excluded} load/warm-up frames (${perf.load_ms} ms, longest ${perf.load_max_ms} ms).` : ''}`
    : '';
  const where = perf?.sha ? ` Commit \`${String(perf.sha).slice(0, 12)}\`${perf.map ? `, map \`${perf.map}\`` : ''}${perf.resolution ? ` at ${perf.resolution}` : ''}${perf.frames ? `, ${perf.frames} frames` : ''}.` : '';
  return { within_budget: st.state === 'success' && st.measured, frame_ms: st.measured ? Number(perf.frame.p95) : null, budget_ms: Number(perf?.budget_ms ?? 0), report_markdown: `**${st.description}.**${where}${table ? `\n\n${table}` : ''}${gameplayLine}\n\n<sub>Written by the factory from the capture; no model was called.</sub>` };
}

/** Binary assets live in Lore, not git: a human submits them from the editor after review. */
export function loreAssetsNote(out, ctx = {}) {
  const assets = out.lore_assets ?? [];
  if (!assets.length) return '';
  const where = ctx.runUrl ? `the \`assets/\` folder of the [run artifact](${ctx.runUrl})` : 'the `assets/` folder of the run artifact';
  return `\n\n### Binary assets for Lore\n\nThese are not in this PR (git does not hold binaries). They are in ${where}. After review, copy them into your Lore workspace and submit them from the editor (Revision Control > Submit Content) before merging. The artifact's \`assets/manifest.txt\` lists every asset saved during the run; if it differs from this list, ask why before submitting.\n\n${assets.map((a) => `- \`${a}\``).join('\n')}`;
}

const LENS_NAMES = { contract: 'contract', 'entry-points': 'entry points', bugs: 'bug checklist', rules: 'repo rules' };

/**
 * The reviewer dedupes across its four passes; this is the safety net. Each finding is judged first
 * (policy.mjs: demoted findings become nits), then comments on the same line are merged into one:
 * distinct bodies joined, blocking only if a surviving blocking finding was, lenses united.
 */
export function dedupeComments(comments = [], reviewer = 'code-reviewer') {
  const norm = (t) => String(t).toLowerCase().replace(/\s+/g, ' ').trim();
  const byLine = new Map();
  for (const raw of comments) {
    const c = judgeFinding(raw, reviewer);
    const key = `${c.path}:${c.line}`;
    const had = byLine.get(key);
    if (!had) { byLine.set(key, { ...c, lenses: [...new Set(c.lenses ?? [])], bodies: [c.body] }); continue; }
    if (c.severity === 'blocking' && had.severity !== 'blocking') {
      had.severity = 'blocking';
      had.blocking_reason = c.blocking_reason;
      had.evidence = c.evidence ?? had.evidence;
    }
    for (const l of c.lenses ?? []) if (!had.lenses.includes(l)) had.lenses.push(l);
    if (!had.bodies.some((b) => norm(b) === norm(c.body))) had.bodies.push(c.body);
  }
  return [...byLine.values()].map(({ bodies, demoted, ...c }) => ({ ...c, body: bodies.join('\n\n---\n\n') }));
}

/**
 * The code reviewer's docs hint. Comments tagged `docs-hint` are pulled out of the findings here, so they never reach
 * the verdict, the threads or the bulk-fix issue. One hint is shown, as a `Docs hint:` line in the review body.
 * Extra hints are dropped with a note; a hint marked blocking is still only a hint (noted).
 * When the context says the docs hint does not apply (`ctx.data.docsHint === false`), every hint is dropped with a note.
 */
export function docsHintLine(comments = [], ctx = {}) {
  const hints = comments.filter((c) => c?.tag === 'docs-hint');
  const findings = comments.filter((c) => c?.tag !== 'docs-hint');
  if (!hints.length) return { findings, line: '', notes: [] };
  if (ctx.data?.docsHint === false) {
    return { findings, line: '', notes: [`${hints.length} docs hint(s) dropped: the docs hint does not apply to this pull request`] };
  }
  const [first, ...extra] = hints;
  const notes = [];
  if (first.severity === 'blocking') notes.push('a docs hint cannot block: it is shown as a hint, not as a blocking finding');
  if (extra.length) notes.push(`${extra.length} extra docs hint(s) dropped: one docs hint per review`);
  const text = String(first.body ?? '').trim();
  return { findings, line: text ? `\n\nDocs hint: ${text}` : '', notes };
}

/** "N nits recorded for the bulk fix in #M" (or the label, when the nits issue is not known yet). */
function nitsLine(count, ctx) {
  if (!count) return '';
  const where = Number.isInteger(ctx.nitsIssue) ? `#${ctx.nitsIssue}` : 'the bulk-fix issue (`factory:nits`)';
  return `\n\n${count} nit${count === 1 ? '' : 's'} recorded in ${where}. Nits never block a PR.`;
}

/** Non-blocking findings, filed on the bulk-fix issue. The source says where each came from. */
function nitEffect(n, items) {
  return items.length ? [{ op: 'recordNits', source: { pr: n }, items }] : [];
}
const nitItem = (c, n) => ({ path: c.path, line: c.line ?? null, rule: ruleOf(c), text: c.body, pr: n });

/** Says what apply demoted and why, so a reviewer can see a claim was not allowed to block. */
const demotionLine = (judged) => {
  const note = demotionNote(judged);
  return note ? `\n\n${note}` : '';
};

/** The contract the reviewer held the change to, folded under the summary so humans can check it. */
function contractNote(contract) {
  if (!contract?.length) return '';
  return `\n\n<details><summary>Contract checked (${contract.length})</summary>\n\n${contract.map((c) => `- ${c.rule} <sub>(${c.source})</sub>`).join('\n')}\n\n</details>`;
}

/** A reviewer's comment as the thread shows it: the blocking flag, the finding marker, and the lens footer. */
function decorate(agent, c, reopened) {
  const pre = c.blocking ? '**Blocking:** ' : '';
  const lenses = agent === 'code-reviewer' && c.lenses?.length ? `\n\n<sub>Found by: ${c.lenses.map((l) => LENS_NAMES[l] ?? l).join(', ')}</sub>` : '';
  const why = c.blocking && c.reason ? `\n\n<sub>Blocking reason: ${c.reason}${c.evidence ? `. Evidence: ${String(c.evidence).replace(/<\/?sub>/g, '')}` : ''}</sub>` : '';
  return `${pre}${c.text}${why}\n\n${findingMarker(agent, c.lenses ?? [])}${reopened ? `\n${REOPENED_MARKER}` : ''}${lenses}`;
}

/**
 * A reviewer's threads, decided from the PR's snapshot (`ctx.threads`, read before planning) and its findings.
 * - Closing: the reviewer closes only the open threads it opened, and only on `fixed` or `no_longer_applies`,
 *   with the evidence written into the thread first. `still_open` says why and leaves the thread open.
 *   Threads it did not open, and ids not on this PR, are rejected.
 * - Duplicates: a finding already open as a factory thread (same path, nearby line, same words) is not
 *   posted again. It still holds the verdict while that thread is open and blocking.
 * - Regressions: a finding this reviewer closed earlier that comes back is posted as a new, marked thread.
 * - Verdict: passes only if the reviewer passed and no blocking finding is new, duplicated, or left open.
 * `items` are the findings: { path, line, start_line?, code?, blocking, lenses, text }.
 */
export function planReview(agent, { verdict, items = [], resolutions = [] }, ctx) {
  const pr = ctx.subject.number;
  const snapshot = ctx.threads ?? [];
  const ops = [];
  const rejected = [];
  const kept = [];
  const resolvedNow = new Set();
  const seen = new Set();
  let resolved = 0;
  // An incremental round (#122) saw only the files it was given. A thread on any other file keeps its status:
  // it is not closed, not answered, and the round says so in `kept`.
  const incremental = ctx.review?.mode === 'incremental';
  const changed = new Set(Array.isArray(ctx.review?.changed) ? ctx.review.changed : []);
  for (const r of resolutions) {
    if (seen.has(r.thread_id)) continue;
    seen.add(r.thread_id);
    const t = snapshot.find((x) => x.id === r.thread_id);
    if (!t || !resolvable(t, agent)) { rejected.push(`${agent} cannot close thread ${r.thread_id} on PR #${pr}: it is not an open thread this reviewer opened`); continue; }
    if (incremental && !changed.has(t.path)) { kept.push(t.id); continue; }
    const evidence = String(r.evidence ?? '').trim().slice(0, 1500);
    if (r.status === 'still_open') { ops.push({ op: 'replyThread', pr, threadId: t.id, body: `**Still open.** ${evidence}`, by: agent }); continue; }
    const label = r.status === 'no_longer_applies' ? 'No longer applies' : 'Fixed';
    ops.push({ op: 'resolveThread', pr, threadId: t.id, agent, status: r.status, evidence: `**${label}.** ${evidence}` });
    resolvedNow.add(t.id);
    resolved++;
  }
  const live = snapshot.filter((t) => !resolvedNow.has(t.id));
  const posted = [];
  const duplicates = [];
  for (const it of items) {
    const dup = findDuplicate(live, { path: it.path, line: it.line, body: it.text, lenses: it.lenses ?? [] });
    if (dup) { duplicates.push({ item: it, thread: dup }); continue; }
    const regression = reopenedFrom(snapshot, agent, { path: it.path, body: it.text });
    posted.push({ ...it, body: decorate(agent, it, Boolean(regression)), reopened: Boolean(regression) });
  }
  const held = blockingOpen(snapshot, resolvedNow);
  const blockingNew = posted.filter((p) => p.blocking);
  const blockingDup = duplicates.filter((d) => d.item.blocking);
  const pass = verdict === 'pass' && blockingNew.length === 0 && blockingDup.length === 0 && held.length === 0;
  return {
    pass,
    comments: posted,
    ops,
    rejected,
    kept,
    counts: { opened: posted.length, resolved, stillOpen: held.length, duplicates: duplicates.length, kept: kept.length },
    // What the fixer must address: every open blocking thread (by id) plus the new blocking findings.
    outstanding: [
      ...held.map((t) => ({ thread_id: t.id, path: t.path, line: t.line, body: threadText(t) })),
      ...blockingNew.map((p) => ({ thread_id: null, path: p.path, line: p.line, body: p.text })),
    ],
  };
}

/** A line under the summary saying what the reviewer did to the threads. Empty when there were none. */
function threadNote({ counts }) {
  const bits = [];
  if (counts.opened) bits.push(`${counts.opened} new`);
  if (counts.resolved) bits.push(`${counts.resolved} resolved`);
  if (counts.stillOpen) bits.push(`${counts.stillOpen} blocking still open`);
  if (counts.duplicates) bits.push(`${counts.duplicates} already open`);
  if (counts.kept) bits.push(`${counts.kept} left as they were (code not changed this round)`);
  return bits.length ? `\n\n<sub>Review threads: ${bits.join(', ')}.</sub>` : '';
}

/** A fixer's replies to the threads it was shown. Only open factory threads take a reply; the rest are noted. */
function fixerReplies(agent, out, ctx) {
  const pr = ctx.subject.number;
  const open = new Set(openFactory(ctx.threads ?? []).map((t) => t.id));
  return (out.thread_replies ?? []).map((r) => (open.has(r.thread_id)
    ? { op: 'replyThread', pr, threadId: r.thread_id, body: `${String(r.body).trim()}\n\n<sub>reply from ${agent}</sub>`, by: agent }
    : { op: 'note', message: `reply to thread ${r.thread_id} on PR #${pr} skipped: not an open review thread` }));
}

/** An issue has one kind: setting one removes the others (removing an absent label is a no-op). */
const replaceKind = (n, kind) => KINDS.filter((k) => k !== kind).map((k) => ({ op: 'removeLabel', issue: n, label: `kind:${k}` }));

/**
 * A run the factory stopped before calling a model (an unverifiable contract, say): say why on the
 * thread and flag it for a human.
 */
export function stopEffects(agent, stop, ctx) {
  return stamp(stopEffectsRaw(agent, stop, ctx), ctx.round);
}

/**
 * Duplicate docs pull requests among the open ones (`open`, from openDocsPrs): the lowest number is kept and each newer
 * one the factory opened is closed with a comment naming it. A pull request a person opened is never closed here; it
 * is noted instead. Returns no effects when at most one is open.
 */
export function docsDuplicateEffects(open, botLogin) {
  const prs = (open ?? []).filter((p) => p?.head?.ref === DOCS_BRANCH && Number.isInteger(p.number)).sort((a, b) => a.number - b.number);
  if (prs.length < 2) return [];
  const [kept, ...rest] = prs;
  return rest.map((pr) => (pr.user?.login === botLogin
    ? { op: 'closePr', pr: pr.number, head: DOCS_BRANCH, keep: kept.number, body: `Closed as a duplicate: #${kept.number} is the docs pull request from \`${DOCS_BRANCH}\` and stays open. The watermark did not move, so the next docs batch covers the same changes.` }
    : { op: 'note', message: `docs-keeper: pull request #${pr.number} from ${DOCS_BRANCH} is a duplicate of #${kept.number} but was not opened by the factory; left open` }));
}

/**
 * The body of the docs batch's pull request. The reviewer sees what the watermark moved over, whether the run
 * was a first run (and what that does and does not cover), each doc it fixed and the merged change that made it
 * stale, and the questions the run could not settle.
 */
export function docsPrBody(out, hop, agent) {
  const from = out.watermark_from ? `\`${out.watermark_from.slice(0, 12)}\`` : 'none';
  const lines = [`**Watermark:** ${from} → \`${out.watermark_to.slice(0, 12)}\` (main). Covers ${out.code_prs} code pull request(s).`];
  if (out.first_run) lines.push('**First run:** there was no usable watermark, so the diff starts at the merge of the newest pull request within the last 14 days, not the repo root. Changes merged before that pull request are not covered here.');
  if (out.fixes.length) {
    lines.push('', '**Docs changed:**', ...out.fixes.map((f) => `- \`${f.path}\`: ${f.summary}${f.caused_by_pr ? ` (from #${f.caused_by_pr})` : ''}`));
  } else {
    lines.push('', '**Watermark only:** nothing in the docs needed changing; this pull request moves the watermark.');
  }
  if (out.open_questions.length) lines.push('', '**Open questions:**', ...out.open_questions.map((q) => `- ${q}`));
  return `${lines.join('\n')}\n\n${out.body_markdown}`;
}

/** Carry the fix round on every marker the effects write. */
function stamp(fx, round) {
  // Thread replies are review comments, not the run's hop record: they carry no marker.
  return round > 0 ? fx.map((e) => (typeof e.body === 'string' && e.op !== 'replyThread' ? { ...e, body: withRound(e.body, round) } : e)) : fx;
}

/**
 * A fix run whose result states `closes` moves the pull request's closing line only when its live body says otherwise
 * (#118). Returns the updatePrBody effect and the sentence for the comment, or null when nothing would change.
 */
function closingUpdate(out, ctx, pr) {
  const live = ctx.livePr;
  if (typeof out.closes !== 'boolean' || !live || !Number.isInteger(live.issue)) return null;
  const current = String(live.body ?? '');
  if (setClosingLine(current, live.issue, out.closes) === current) return null;
  const note = out.closes
    ? `PR body now says \`Closes #${live.issue}\`: #${live.issue} closes on merge.`
    : `PR body now says \`Refs #${live.issue}\`: #${live.issue} stays open on merge.`;
  return { effect: { op: 'updatePrBody', pr, issue: live.issue, closes: out.closes }, note };
}

function stopEffectsRaw(agent, stop, ctx) {
  const n = ctx.subject?.number;
  if (!Number.isInteger(n)) return [];
  return [
    { op: 'comment', issue: n, body: signed(`**Stopped before starting:** ${stop.reason}${nextSteps([stopNext(ctx.mode) ?? human(`fix what stopped the run; \`${LABELS.blocker}\` is set. Remove it when resolved, then act on the thread again to retry.`)], ctx.hop)}`, ctx.hop, agent) },
    { op: 'addLabels', issue: n, labels: [LABELS.blocker] },
  ];
}

/**
 * @param {string} agent
 * @param {object} out  validated agent output
 * @param {{ hop: number, subject: object, data?: object, perf?: object, runUrl?: string, defaultBranch?: string, pushed?: boolean, livePr?: { body: string, issue: number } }} ctx
 *   `pushed` is false when the apply job pushed nothing for this run (unknown, as in a dry run, if absent).
 *   `livePr` is the pull request's body as GitHub has it now and the issue it links to; apply reads it only for a fix
 *   run whose result states `closes` (#118). Absent (a dry run) means no closing line is changed.
 */
export function planEffects(agent, out, ctx) {
  const fx = stamp(planEffectsRaw(agent, out, ctx), ctx.round);
  const n = ctx.subject?.number;
  // Any red signal (a failed or pending status, a changes request, a halt) takes the ready label off in the same plan.
  const red = fx.some((e) => (e.op === 'status' && e.state !== 'success') || e.op === 'dispatch' && e.type === 'review.changes' || (e.op === 'addLabels' && e.labels?.includes(LABELS.halted)));
  return red && Number.isInteger(n) && ctx.subject?.type === 'pr' ? [...fx, readyOffEffect(n)] : fx;
}

/** The factory's own ready-label removal: the PR is no longer ready for review (see ready.mjs). */
export const readyOffEffect = (n) => ({ op: 'removeLabel', issue: n, label: LABELS.ready });

function planEffectsRaw(agent, out, ctx) {
  const { hop, subject } = ctx;
  const n = subject.number;
  const say = (text, ...next) => signed(text + nextSteps(next, hop), hop, agent);
  const fx = [];

  switch (agent) {
    case 'triage': {
      if (out.duplicate_of) {
        fx.push({ op: 'comment', issue: n, body: say(`Duplicate of #${out.duplicate_of}.\n\n${out.summary}`, 'Nothing further: closed as a duplicate. Reopen it if that is wrong.') });
        fx.push({ op: 'addLabels', issue: n, labels: [LABELS.duplicate] });
        fx.push({ op: 'close', issue: n, reason: 'not_planned' });
        break;
      }
      fx.push({ op: 'comment', issue: n, body: say(`**Triage:** ${out.kind}\n\n${out.summary}`, triageNext(out.needs_spec, ctx.mode) ?? (out.needs_spec ? auto('spec-writer writes the design brief next (`needs-spec`).') : human(`no brief was requested. Add \`${LABELS.needsSpec}\` if you want the factory to write one.`))) });
      const labels = allowedLabels([`kind:${out.kind}`, ...out.labels.filter((l) => !String(l).trim().startsWith('kind:'))]);
      if (out.needs_spec) labels.push(LABELS.needsSpec);
      fx.push(...replaceKind(n, out.kind));
      fx.push({ op: 'addLabels', issue: n, labels });
      break;
    }
    case 'spec-writer': {
      const qs = out.open_questions.length ? `\n\n### Open questions\n${out.open_questions.map((q) => `- ${q}`).join('\n')}` : '';
      fx.push({ op: 'comment', issue: n, body: say(`## Design brief\n\n${out.brief_markdown}${qs}`,
        out.kind === 'systems' ? auto('architect writes the module and test plan next (`needs-plan`).') : null,
        out.open_questions.length ? human('answer the open questions above (edit the issue or reply), then re-request a brief if the answers change the design.') : null,
        out.kind === 'systems' ? human(`after the plan appears, review brief and plan, then add \`${LABELS.specApproved}\` to start ${IMPLEMENTER_FOR[out.kind]}.`) : human(`review the brief, then add \`${LABELS.specApproved}\` to start ${IMPLEMENTER_FOR[out.kind] ?? 'the implementer'}. Editing it after approval stops the run.`)) });
      fx.push({ op: 'removeLabel', issue: n, label: LABELS.needsSpec });
      fx.push(...replaceKind(n, out.kind));
      fx.push({ op: 'addLabels', issue: n, labels: allowedLabels([`kind:${out.kind}`]) });
      if (out.kind === 'systems') fx.push({ op: 'addLabels', issue: n, labels: [LABELS.needsPlan] });
      else fx.push({ op: 'addLabels', issue: n, labels: [LABELS.specReady] });
      break;
    }
    case 'architect': {
      // Sizing (#92): the packages and the hidden block ride in this comment, so the contract pin covers them.
      // Route re-validates from the block, so the notice here is for the human only.
      // Model prose is defanged before the factory's own block is appended, so no text the model wrote can forge a block (#92).
      const sized = out.execution ? validatePlan(out.execution, out.work_packages) : null;
      let sizing = '';
      let hidden = '';
      if (out.execution) {
        sizing += `\n\n**Estimate:** ${out.execution.complexity}, ${out.execution.estimated_turns} turns. ${out.execution.rationale}`;
        if (out.work_packages?.length) sizing += `\n\n### Work packages\n\n${renderPackageTable(out.work_packages)}`;
        if (sized && !sized.ok) sizing += `\n\n**Decomposition invalid:**\n\n${sized.failures.map((f) => `- \`${f.rule}\`: ${f.message}`).join('\n')}`;
        hidden = `\n\n${workPackagesMarker({ execution: out.execution, work_packages: out.work_packages ?? [] })}`;
      }
      const next = sized?.decomposed && sized.ok
        ? `review the brief and this plan. Adding \`${LABELS.specApproved}\` to this issue creates ${sized.order.length} sub-issues, one per work package, in dependency order. Editing the brief or this plan after approval stops the run.`
        : sized && !sized.ok
          ? `this decomposition is invalid, so \`${LABELS.specApproved}\` will be refused. Fix the plan by editing this comment, or re-run the architect, then re-add \`${LABELS.specApproved}\`.`
          : `review the brief and this plan, then add \`${LABELS.specApproved}\` to start cpp-implementer. Editing either after approval stops the run.`;
      const prose = defangMarkers(`## Module plan\n\n${out.module_plan_markdown}\n\n## Test plan\n\n${out.test_plan_markdown}${sizing}`);
      fx.push({ op: 'comment', issue: n, body: say(`${prose}${hidden}`, human(next)) });
      fx.push({ op: 'removeLabel', issue: n, label: LABELS.needsPlan });
      fx.push({ op: 'addLabels', issue: n, labels: [LABELS.specReady] });
      break;
    }
    case 'cpp-implementer':
    case 'content-builder':
    case 'story-writer': {
      // Woken by review.changes: the PR exists; report on it instead of opening another.
      if (subject.type === 'pr') {
        if (out.status === 'blocked') {
          fx.push({ op: 'comment', issue: n, body: say(`**Could not address the review:**\n\n${out.body_markdown}`, human('read what blocked the fix and either push a change yourself or reply on the PR. The factory will not retry on its own.')) });
          fx.push({ op: 'addLabels', issue: n, labels: [LABELS.blocker] });
        } else {
          if (!pushPlan(agent, out, subject)) throw new Error(`branch "${subject.headRef}" is not a factory/ branch`);
          const closing = closingUpdate(out, ctx, n);
          if (closing) fx.push(closing.effect);
          fx.push({ op: 'comment', issue: n, body: say(`## Review addressed${ctx.data?.reviewer ? ` (${ctx.data.reviewer})` : ''}\n\n${out.body_markdown}${loreAssetsNote(out, ctx)}${closing ? `\n\n${closing.note}` : ''}`, auto('reviewers and ci re-run on the new commit.'), /Lore/i.test(loreAssetsNote(out, ctx)) ? human('submit the listed Lore assets from the editor before merging.') : null) });
          fx.push(...fixerReplies(agent, out, ctx));
        }
        break;
      }
      if (out.status === 'blocked') {
        fx.push({ op: 'comment', issue: n, body: say(`**Blocked:**\n\n${out.body_markdown}`, human(`resolve what is blocking (answer here or fix the brief), then remove and re-add \`${LABELS.specApproved}\` to retry; re-adding it clears \`${LABELS.blocker}\`.`)) });
        fx.push({ op: 'addLabels', issue: n, labels: [LABELS.blocker] });
        break;
      }
      if (!isFactoryBranch(out.branch)) throw new Error(`branch "${out.branch}" is not a factory/ branch`);
      // Ready with no commits (a content run that only saved binaries, say) is not a pull request.
      if (ctx.pushed === false) {
        fx.push({ op: 'comment', issue: n, body: say(`**Blocked:** the run reported ready, but \`${out.branch}\` has no new commits, so there is nothing to open a pull request from.${loreAssetsNote(out, ctx)}\n\n${out.body_markdown}`, human(`check why nothing was committed, then remove and re-add \`${LABELS.specApproved}\` to retry; re-adding it clears \`${LABELS.blocker}\`.`)) });
        fx.push({ op: 'addLabels', issue: n, labels: [LABELS.blocker] });
        break;
      }
      // The PR is awaiting Lore from the start: its dependency comment is written once the PR number exists (cli).
      // closes: false means this pull request is only a part of the issue (#118): it refs the issue, and any closing
      // keyword the implementer wrote for it is rewritten, because GitHub closes on any such keyword in the body.
      const text = out.closes === false ? neutraliseClosing(out.body_markdown, n) : { text: out.body_markdown, count: 0 };
      fx.push({ op: 'createPr', head: out.branch, base: ctx.defaultBranch ?? 'main', title: out.title, ...(out.lore_assets?.length ? { dependency: loreRecord(out.lore_assets) } : {}), body: signed(`${text.text}${loreAssetsNote(out, ctx)}\n\n${closingLine(n, out.closes)}`, hop, agent).replace(/\n\n<sub>cimmeria-factory/, `${nextSteps([auto('test-engineer, code-reviewer (and originality-reviewer for story changes) and ci run on this PR; blocking reviews wake the implementer to fix them.'), human('when reviews and checks are green the factory @-mentions reviewers: review and merge. Only a person merges.')], hop)}\n\n<sub>cimmeria-factory`), issue: n });
      if (text.count) fx.push({ op: 'comment', issue: n, body: signed(`The pull request text had ${text.count} closing keyword(s) for #${n}; they now read \`Refs #${n}\`, so merging it leaves #${n} open.`, hop, agent) });
      fx.push({ op: 'addLabels', issue: n, labels: [LABELS.inPr] });
      break;
    }
    case 'review-fixer': {
      if (out.status === 'blocked') {
        fx.push({ op: 'comment', issue: n, body: say(`**Could not address the review:**\n\n${out.body_markdown}`, human('read what blocked the fix and address it yourself. The factory will not retry on its own.')) });
        fx.push({ op: 'addLabels', issue: n, labels: [LABELS.blocker] });
      } else {
        if (!pushPlan(agent, out, subject)) throw new Error(`pull request #${n} is not opted in (${LABELS.autofix}) or its branch cannot be pushed`);
        fx.push({ op: 'comment', issue: n, body: say(`## Review addressed${ctx.data?.reviewer ? ` (${ctx.data.reviewer})` : ''}\n\n${out.body_markdown}`, auto('reviewers and ci re-run on the new commit.')) });
        fx.push(...fixerReplies(agent, out, ctx));
      }
      break;
    }
    case 'test-engineer': {
      const plan = pushPlan(agent, out, subject);
      const list = out.tests_added.length ? `\n\n${out.tests_added.map((t) => `- \`${t}\``).join('\n')}` : '';
      if (plan?.newPrInto) {
        fx.push({ op: 'createPr', head: plan.remote, base: plan.newPrInto, title: `Tests for #${n}`, body: signed(`Tests for #${n}, as a pull request into \`${plan.newPrInto}\` because the factory never pushes to a human's branch. Merge it into your branch to take them.\n\n${out.summary_markdown}${list}${nextSteps([human('merge this pull request into your branch to take the tests.')], hop)}`, hop, agent), issue: n });
      } else {
        fx.push({ op: 'comment', issue: n, body: say(`## Tests\n\n${out.summary_markdown}${list}`, auto('ci runs on the new commit and the reviewers re-run.')) });
      }
      break;
    }
    case 'code-reviewer': {
      // Only blocking findings (with a valid reason) open threads and hold the PR; nits go to the bulk-fix issue.
      // A docs hint is not a finding: it never blocks, opens no thread and goes to no issue (see docsHintLine).
      const hint = docsHintLine(out.comments ?? [], ctx);
      const judged = judgeFindings(hint.findings, agent);
      const merged = dedupeComments(hint.findings, agent);
      const blockers = merged.filter((c) => c.severity === 'blocking');
      const nits = merged.filter((c) => c.severity !== 'blocking');
      const plan = planReview(agent, {
        verdict: blockers.length ? 'block' : 'pass',
        resolutions: out.thread_resolutions ?? [],
        items: blockers.map((c) => ({ path: c.path, line: c.line, start_line: c.start_line, code: c.suggestion, blocking: true, lenses: c.lenses ?? [], text: c.body, reason: c.blocking_reason, evidence: c.evidence })),
      }, ctx);
      // A reviewer that cannot judge an incremental round asks for a full review of the same head (#122). That is one
      // hop: it is taken only while the next hop fits MAX_HOPS. Until the full review reports, this verdict is not a pass.
      const escalation = reviewerEscalation(out, ctx.review?.mode);
      const requested = escalation !== null && escalationAllowed(ctx.hop);
      const refused = escalation !== null && !requested;
      const verdictPass = plan.pass;
      const pass = verdictPass && escalation === null;
      const escalationLine = requested
        ? auto(`a full review of this head runs now (${escalation.detail}). Its verdict replaces this one; blocking comments already open stay open until then.`)
        : human(`a full review of this head is needed (${escalation?.detail}), but this chain has no hop left. A person reviews it in full.`);
      // Requested: the full review decides, so no fix step is named. Refused: a person decides; a blocking verdict still names the fix.
      const reviewNext = requested ? [escalationLine]
        : escalation ? [escalationLine, ...(verdictPass ? [] : afterReview(false, reviewFix(ctx)))]
          : afterReview(pass, reviewFix(ctx));
      fx.push({
        op: 'review', pr: n, commitId: subject.headSha,
        event: verdictPass ? 'COMMENT' : 'REQUEST_CHANGES',
        body: say(`${out.summary_markdown}${contractNote(out.contract)}${demotionLine(judged)}${hint.line}${threadNote(plan)}${nitsLine(nits.length, ctx)}`, ...reviewNext),
        comments: plan.comments.map((c) => ({ path: c.path, line: c.line, start_line: c.start_line, suggestion: c.code, side: 'RIGHT', body: c.body })),
      });
      fx.push(...plan.ops, ...plan.rejected.map((message) => ({ op: 'note', message })), ...hint.notes.map((message) => ({ op: 'note', message })));
      if (pass) fx.push({ op: 'dismissReviews', pr: n, by: factoryBotLogin(), agent, message: 'Addressed: the latest review of this head has no blocking findings.', holdOnThreads: true });
      const description = pass ? 'No blocking findings'
        : requested ? 'Full review requested by the reviewer'
          : refused && verdictPass ? 'Full review needed; no hop left'
            : 'Blocking review comments open';
      fx.push({ op: 'status', sha: subject.headSha, pr: n, context: STATUS.codeReview, state: pass ? 'success' : requested ? 'pending' : 'failure', description, targetUrl: ctx.runUrl, holdOnThreads: true });
      // The full review, not a fix round, decides what a requested escalation means: no review.changes until it reports.
      if (requested) fx.push({ op: 'dispatch', type: 'review.rerun', payload: { pr: n, head_ref: subject.headRef, head_sha: subject.headSha, hop: ctx.hop, round: ctx.round ?? 0, reviewer: agent, reason: escalation.detail } });
      else if (!verdictPass) fx.push(...reviewChanges(ctx, agent, [{ path: '(summary)', body: out.summary_markdown }, ...plan.outstanding]));
      fx.push(...nitEffect(n, nits.map((c) => nitItem(c, n))));
      break;
    }
    case 'originality-reviewer': {
      // Only a denylisted term or a TD2192 expression blocks (breaks-repo-rule); a close resemblance is a nit.
      const judged = judgeFindings(out.findings, agent);
      const blockers = judged.filter((f) => f.severity === 'blocking');
      const nits = judged.filter((f) => f.severity !== 'blocking');
      const text = (f) => `**Too close to:** ${f.too_close_to}\n\n${f.why}\n\n**Try instead:** ${f.suggestion}`;
      const plan = planReview(agent, {
        verdict: blockers.length ? 'block' : 'pass',
        resolutions: out.thread_resolutions ?? [],
        items: blockers.map((f) => ({ path: f.path, line: f.line, blocking: true, lenses: [], text: text(f), reason: 'breaks-repo-rule' })),
      }, ctx);
      const pass = plan.pass;
      fx.push({
        op: 'review', pr: n, commitId: subject.headSha,
        event: pass ? 'COMMENT' : 'REQUEST_CHANGES',
        body: say(`## Originality review: ${pass ? 'pass' : 'too close'}\n\n${out.summary_markdown}${demotionLine(judged)}${threadNote(plan)}${nitsLine(nits.length, ctx)}`, ...afterReview(pass, reviewFix(ctx))),
        comments: plan.comments.map((c) => ({ path: c.path, line: c.line, side: 'RIGHT', body: c.body })),
      });
      fx.push(...plan.ops, ...plan.rejected.map((message) => ({ op: 'note', message })));
      if (pass) fx.push({ op: 'dismissReviews', pr: n, by: factoryBotLogin(), agent, message: 'Addressed: the latest originality review has no blocking findings.', holdOnThreads: true });
      fx.push({ op: 'status', sha: subject.headSha, pr: n, context: STATUS.originality, state: pass ? 'success' : 'failure', description: pass ? 'Original' : 'A beat reads as a copy', targetUrl: ctx.runUrl, holdOnThreads: true });
      if (!pass) fx.push(...reviewChanges(ctx, agent, [{ path: '(summary)', body: out.summary_markdown }, ...plan.outstanding]));
      fx.push(...nitEffect(n, nits.map((f) => ({ path: f.path, line: f.line ?? null, rule: ruleOf(f), text: text(f), pr: n }))));
      break;
    }
    case 'nit-sweeper': {
      // A fix round on the sweep's own pull request: report on it, as the implementers do.
      if (subject.type === 'pr') {
        if (out.status === 'blocked') {
          fx.push({ op: 'comment', issue: n, body: say(`**Could not address the review:**\n\n${out.body_markdown}`, human('read what blocked the fix and either push a change yourself or reply on the PR. The factory will not retry on its own.')) });
          fx.push({ op: 'addLabels', issue: n, labels: [LABELS.blocker] });
        } else {
          if (!pushPlan(agent, out, subject)) throw new Error(`branch "${subject.headRef}" is not a factory/ branch`);
          fx.push({ op: 'comment', issue: n, body: say(`## Review addressed${ctx.data?.reviewer ? ` (${ctx.data.reviewer})` : ''}\n\n${out.body_markdown}`, auto('reviewers and ci re-run on the new commit.')) });
        }
        break;
      }
      // A sweep. The subject is the bulk-fix issue; a fix opens one pull request, and its items are ticked when it merges.
      const nitsIssue = n;
      if (out.status === 'blocked') {
        fx.push({ op: 'comment', issue: nitsIssue, body: say(`**Sweep blocked:**\n\n${out.body_markdown}`, human('read why nothing was fixed; the next sweep (weekly, or started by hand) tries these items again.')) });
        break;
      }
      if (!/^factory\/nits-/.test(out.branch ?? '') || !isFactoryBranch(out.branch)) throw new Error(`branch "${out.branch}" is not a factory/nits- branch`);
      // Only items the subject listed can be ticked; anything else the model names is dropped.
      const offered = new Set(subject.items ?? []);
      const fixed = [...new Set(out.items_fixed)].filter((k) => offered.has(k));
      if (ctx.pushed === false || !fixed.length) {
        fx.push({ op: 'comment', issue: nitsIssue, body: say(`**Sweep blocked:** the run reported ready but ${ctx.pushed === false ? `\`${out.branch}\` has no new commits` : 'fixed none of the listed items'}.\n\n${out.body_markdown}`, human('check why nothing changed; the next sweep tries these items again.')) });
        break;
      }
      const list = fixed.map((k) => `- \`${k}\``).join('\n');
      fx.push({ op: 'createPr', head: out.branch, base: ctx.defaultBranch ?? 'main', title: out.title, body: signed(`${out.body_markdown}\n\nFixes these items on the bulk-fix nits issue (#${nitsIssue}), ticked when this merges:\n${list}\n\n${fixedMarker(fixed)}${nextSteps([auto('test-engineer is not woken for a sweep; code-reviewer and ci run on this pull request, and a blocking review wakes the sweeper to fix it.'), human('review and merge. Only a person merges. Merging ticks the items above.')], hop)}`, hop, agent) });
      break;
    }
    case 'perf-sentinel': {
      // The factory's own capture (ctx.perf) decides the status; the agent (or the factory) explains it.
      const st = perfStatus(ctx.perf, subject);
      if (subject.type === 'pr') fx.push({ op: 'comment', issue: n, body: say(`## Performance\n\n${out.report_markdown}`, ...afterReview(!st.regressed, reviewFix(ctx))) });
      fx.push({ op: 'status', sha: subject.headSha, context: STATUS.perf, state: st.state, description: st.description, targetUrl: ctx.runUrl });
      if (st.regressed) fx.push(...reviewChanges(ctx, agent, [{ path: '(perf)', body: `${st.description}\n\n${out.report_markdown}` }]));
      break;
    }
    case 'build-doctor': {
      const plan = pushPlan(agent, out, subject);
      if (plan?.newPrInto) {
        fx.push({ op: 'createPr', head: plan.remote, base: plan.newPrInto, title: `Build fix for #${n}`, body: signed(`A build fix for #${n}, as a pull request into \`${plan.newPrInto}\` because the factory never pushes to a human's branch.\n\n${out.diagnosis_markdown}${nextSteps([human('merge this pull request into your branch to take the fix.')], hop)}`, hop, agent), issue: n });
      } else {
        fx.push({ op: 'comment', issue: n, body: say(`## Build doctor: ${out.fixed ? 'fix pushed' : 'needs a human'}\n\n${out.diagnosis_markdown}${ctx.data?.fingerprint ? `\n\n${failureMarker({ fingerprint: ctx.data.fingerprint, run: ctx.data.run_url, head: ctx.data.head_sha })}` : ''}`, out.fixed ? auto('ci re-runs on the pushed fix.') : human(`read the diagnosis and fix it by hand; \`${LABELS.blocker}\` is set. Remove it when resolved.`)) });
      }
      if (!out.fixed) fx.push({ op: 'addLabels', issue: n, labels: [LABELS.blocker] });
      // A diagnosis that says the fix lives in a binary asset records the wait on the PR (label and comment).
      if (out.awaiting && !plan?.newPrInto) {
        const record = newRecord({ kind: out.awaiting.kind, waitingFor: out.awaiting.waiting_for, whoActs: out.awaiting.who_acts, head: subject.headSha });
        fx.push(...setDependencyEffects({ issue: n, record, existingCommentId: ctx.dependency?.commentId ?? null, headSha: subject.headSha, runUrl: ctx.runUrl }));
      }
      break;
    }
    case 'playtest-analyst': {
      const build = ctx.data?.build ? `\n\nFound in build \`${ctx.data.build}\`${ctx.data.report_url ? ` ([report](${ctx.data.report_url}))` : ''}.` : '';
      // Each finding's issue carries a marker of the report and the finding; the apply step files it once (see playtest-findings.mjs).
      const report = reportKey(ctx.data);
      for (const f of out.findings) {
        const dedupe = playtestFindingMarker(report, f);
        fx.push({ op: 'createIssue', title: f.title, body: `${signed(`${f.body_markdown}${build}`, hop, agent)}\n${dedupe}`, labels: [LABELS.playtest, `kind:${f.kind}`, `severity:${f.severity}`], dedupe });
      }
      break;
    }
    case 'verify': {
      // Evidence supplements the tests. A skip is decided by the route (never a model); a capture that did
      // not happen is an error status that still reads "No evidence", which the ready check accepts.
      const sha = subject.headSha;
      if (ctx.skip) {
        fx.push({ op: 'status', sha, context: STATUS.verify, state: 'success', description: `Skipped: ${ctx.skip}`.slice(0, 140), targetUrl: ctx.runUrl });
        break;
      }
      if (out.status === 'captured') {
        const body = evidenceBody({ result: out, uploaded: ctx.evidence?.uploaded ?? [], dropped: ctx.evidence?.dropped ?? [], sha, briefCriteria: ctx.briefCriteria ?? [] });
        fx.push({ op: 'comment', issue: n, body: say(`${body}\n\n${evidenceMarker(n, sha)}`, auto('the reviewers read the evidence with the tests; the ready ping links it.')) });
        fx.push({ op: 'status', sha, context: STATUS.verify, state: 'success', description: evidenceDescription(out.criteria ?? [], ctx.evidence?.dropped?.length ?? 0, ctx.briefMissing ?? 0), targetUrl: ctx.runUrl });
        break;
      }
      const reason = String(out.reason ?? out.summary_markdown ?? 'no reason given').replace(/\s+/g, ' ').trim().slice(0, 200);
      fx.push({ op: 'comment', issue: n, body: say(`## Evidence: none captured\n\n${reason}`, auto('the ready ping goes out without screenshots; the tests still stand.')) });
      fx.push({ op: 'status', sha, context: STATUS.verify, state: 'error', description: `No evidence: ${reason}`.slice(0, 140), targetUrl: ctx.runUrl });
      break;
    }
    case 'docs-keeper': {
      // The docs batch opens one pull request on factory/docs and has no issue to report on. The caller must say
      // whether a docs pull request is already open (`ctx.openDocsPr`: null, or its number). Unknown means refuse.
      // The caller reads it after the push (the push guard reads it before, see cli.mjs docsPushRefusal): a read taken
      // before the push is not evidence that nothing opened since.
      if (out.status === 'blocked') {
        fx.push({ op: 'note', message: `docs-keeper blocked: ${out.body_markdown.slice(0, 300)}` });
        break;
      }
      if (ctx.openDocsPr === undefined) throw new Error('docs-keeper: open docs pull request state unknown; refusing to open one');
      if (ctx.openDocsPr !== null) {
        fx.push({ op: 'note', message: `docs-keeper: pull request #${ctx.openDocsPr} from ${DOCS_BRANCH} is open; no new docs pull request` });
        break;
      }
      if (out.branch !== DOCS_BRANCH) throw new Error(`docs branch "${out.branch}" is not ${DOCS_BRANCH}`);
      if (!pushPlan(agent, out, subject)) throw new Error(`docs branch "${out.branch}" cannot be pushed`);
      // Ready with no commits: nothing to open a pull request from (the watermark always moves in a real run).
      if (ctx.pushed === false) {
        fx.push({ op: 'note', message: `docs-keeper reported ready but ${DOCS_BRANCH} has no new commits; no pull request` });
        break;
      }
      fx.push({ op: 'createPr', head: DOCS_BRANCH, base: ctx.defaultBranch ?? 'main', title: out.title, body: signed(docsPrBody(out, hop, agent), hop, agent).replace(/\n\n<sub>cimmeria-factory/, `${nextSteps([human('review and merge. Only a person merges. Merging moves the watermark; the next docs run starts from it.')], hop)}\n\n<sub>cimmeria-factory`) });
      break;
    }
    case 'release-captain':
      fx.push({ op: 'draftRelease', tag: subject.tag, name: subject.tag, body: `${out.changelog_markdown}\n\n---\n\n### Store text (draft)\n\n${out.store_text_markdown}\n\n${marker(hop, agent)}` });
      break;
    default:
      throw new Error(`no effect plan for agent ${agent}`);
  }
  return fx;
}
