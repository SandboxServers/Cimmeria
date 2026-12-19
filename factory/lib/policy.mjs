/**
 * What blocks a PR. A finding blocks only when it names one of four reasons; everything else is a nit.
 *
 * The reviewer proposes; this module disposes. It runs in `apply`, after the model has answered, so a
 * reviewer that forgets a reason, names a reason outside its own list, or claims CI proves a defect it
 * cannot show is demoted to a nit rather than blocking the PR.
 */

/** The four reasons a code finding may block on. */
export const BLOCKING_REASONS = Object.freeze([
  'breaks-build-or-criteria', // the build fails, or an acceptance criterion or the brief is not met
  'correctness-bug',          // wrong behaviour a reader can reproduce from the evidence
  'breaks-repo-rule',         // breaks a written rule in CLAUDE.md, .claude/rules, or the factory docs
  'hard-to-reverse',          // costly to undo once merged: data format, public API, save files, Lore assets
]);

/** The originality reviewer may block on one reason only: a denylisted term or a TD2192 expression. */
export const ORIGINALITY_REASONS = Object.freeze(['breaks-repo-rule']);

/** Reasons that must come with evidence (the failing case, the reproduction, or the written rule). */
const NEEDS_EVIDENCE = new Set(['correctness-bug']);

const allowedFor = (reviewer) => (reviewer === 'originality-reviewer' ? ORIGINALITY_REASONS : BLOCKING_REASONS);

/**
 * Judge one finding. Returns the finding with `severity` ('blocking' | 'nit'), `blocking_reason`
 * (a reason or null) and `demoted` (why a blocking claim became a nit, or null).
 */
export function judgeFinding(f = {}, reviewer = 'code-reviewer') {
  if (f.severity !== 'blocking') return { ...f, severity: 'nit', blocking_reason: null, demoted: null };
  const demote = (why) => ({ ...f, severity: 'nit', blocking_reason: null, demoted: why });
  const reason = f.blocking_reason ?? null;
  const evidence = String(f.evidence ?? '').trim();
  if (!reason) return demote('no blocking reason named');
  if (!allowedFor(reviewer).includes(reason)) return demote(`"${reason}" is not a reason ${reviewer} may block on`);
  if (NEEDS_EVIDENCE.has(reason) && !evidence) return demote(`${reason} without evidence`);
  if (f.ci_covered === true && !evidence) return demote('CI already fails on it and no evidence says otherwise');
  return { ...f, severity: 'blocking', blocking_reason: reason, demoted: null };
}

/** Judge a whole list. Each returned finding carries its final severity and any demotion note. */
export function judgeFindings(findings = [], reviewer = 'code-reviewer') {
  return findings.map((f) => judgeFinding(f, reviewer));
}

/** A review passes when nothing blocks after demotion. The verdict the model wrote is not trusted. */
export const passes = (judged) => !judged.some((f) => f.severity === 'blocking');

/** Counts for the summary line and the scorecard: blocking, nits, demoted, and blocking reasons. */
export function findingCounts(judged = []) {
  const reasons = {};
  for (const f of judged) if (f.severity === 'blocking') reasons[f.blocking_reason] = (reasons[f.blocking_reason] ?? 0) + 1;
  return {
    blocking: judged.filter((f) => f.severity === 'blocking').length,
    nits: judged.filter((f) => f.severity === 'nit').length,
    demoted: judged.filter((f) => f.demoted).length,
    reasons,
  };
}

/** "2 findings demoted to nits: no blocking reason named; correctness-bug without evidence". */
export function demotionNote(judged = []) {
  const notes = judged.filter((f) => f.demoted).map((f) => f.demoted);
  if (!notes.length) return '';
  const distinct = [...new Set(notes)];
  return `${notes.length} finding${notes.length === 1 ? '' : 's'} demoted to nits: ${distinct.join('; ')}.`;
}

/**
 * The rule a nit is filed under: its first lens (sorted), else its reason, else 'nit'.
 * Originality nits have no lenses and file under 'nit'.
 */
export const ruleOf = (f) => [...(f.lenses ?? [])].sort()[0] ?? f.blocking_reason ?? 'nit';
