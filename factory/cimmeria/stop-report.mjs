// C31 (FR-55, D-FR46, Borrow): the stop report. It is pure: it reads no file, clock or network and makes no model call.
// `success` is true only for a completed run that was not deferred, not stopped at a write or completion, and not halted.
// Every transient decision here passes `written`, so a failure after a possible write never retries on its own.
// `modelCall`: finishing the whole resume spends a model call (a resume reruns the model unless a result is saved).
// `automatic.recovery`: a retry the system may run itself. reassess.mjs fields mean other things (wave 7b ruling).
import { describe, normalizeOutcome, sanitize } from '../lib/outcome.mjs';
import { classifyFailure, mayHaveWritten, transientDecision } from './transient.mjs';

export const STOP_WHERE = Object.freeze(['admission', 'pre-model', 'model', 'result', 'publication', 'completion', 'finalize']);
export const RESUME_ACTIONS = Object.freeze(['none', 'wait', 'retry', 'unpause', 'reapprove', 'recover', 'rerun', 'human']);

/**
 * DEFERRED_RESUME: rule 1's substring table, the first match wins. `resume` null means a failed-read lookup (a claim
 * read or the pre-model check): the text after `match` is classified as a GitHub failure and decided. `cls` names the
 * transient class whose decision is kept. The two lookup rows come first, so words inside a GitHub error (PAUSED,
 * expired) never choose the action.
 */
export const DEFERRED_RESUME = Object.freeze([
  Object.freeze({ match: 'claim unreadable:', resume: null, cls: null }),
  Object.freeze({ match: 'pre-model check failed:', resume: null, cls: null }),
  Object.freeze({ match: 'PAUSED', resume: 'unpause', cls: null }),
  Object.freeze({ match: 'API budget exhausted', resume: 'wait', cls: 'github_rate_limited' }),
  Object.freeze({ match: 'already completed', resume: 'none', cls: null }),
  Object.freeze({ match: 'expired', resume: 'recover', cls: null }),
  Object.freeze({ match: 'lost to', resume: 'recover', cls: null }),
  Object.freeze({ match: 'STALE_APPROVAL', resume: 'reapprove', cls: null }),
  Object.freeze({ match: 'UNAUTHORIZED_APPROVAL', resume: 'reapprove', cls: null }),
  Object.freeze({ match: 'NOT_OPTED_IN', resume: 'reapprove', cls: null }),
]);

/** Rule 5: the stop place and the resume action for each outcome. `null` where is taken from `stopReason` (blocked). */
const BY_OUTCOME = Object.freeze({
  completed: Object.freeze(['finalize', 'none']),
  blocked: Object.freeze([null, 'human']),
  rejected: Object.freeze(['admission', 'reapprove']),
  stale: Object.freeze(['result', 'none']),
  cancelled: Object.freeze(['model', 'rerun']),
  agent_failed: Object.freeze(['model', 'rerun']),
  validation_failed: Object.freeze(['result', 'human']),
  publication_failed: Object.freeze(['publication', 'recover']),
  permission_denied: Object.freeze(['publication', 'human']),
  infrastructure_failed: Object.freeze(['pre-model', null]),
});

/** resumeOf: a transient decision as a resume action. A retry retries, a timer hold waits, and every other hold is for a person. */
function resumeOf(decision) {
  if (decision.action === 'retry') return 'retry';
  if (decision.action === 'hold' && decision.release === 'time') return 'wait';
  return 'human';
}

/** writtenAt: a pre-model stop with no publication record has written nothing; any other asks the record (C31). */
const writtenAt = (where, publication) => !(where === 'pre-model' && !publication) && mayHaveWritten({ publication });

/** completionResume: rule 2, by the publication reason. */
function completionResume(reason) {
  if (reason.includes('expired before completion')) return 'recover';
  if (reason.includes('PAUSED')) return 'unpause';
  if (reason.includes('unreadable')) return 'wait';
  return 'reapprove';
}

/** ownWords: the outcome's own verdict without its icon, or `unknown outcome`. */
function ownWords(canonical) {
  return canonical === null ? 'unknown outcome' : describe(canonical).head.replace(/^\S+ /, '');
}

/**
 * stopReport: the seven stop fields plus `success` (D-FR46). The first matching rule wins: deferred, stopped at
 * completion, stopped at a write, halted, then the outcome. `publication` is run.json's record, `stopReason` is
 * stop.json's reason and `transient` is `{ cls, attempt }` or null.
 */
export function stopReport({ outcome, deferred = null, publication = null, stopReason = null, hasResult = false,
  halted = false, transient = null } = {}) {
  const canonical = normalizeOutcome(outcome);
  const stoppedAt = publication?.stoppedAt ?? null;
  const rule = typeof deferred === 'string' ? 'deferred' : stoppedAt === 'completion' ? 'completion'
    : stoppedAt === 'write' ? 'write' : halted ? 'halted' : 'outcome';
  let where;
  let resume;
  let decision = null;
  let reason = publication?.reason ?? stopReason ?? null;
  if (rule === 'deferred') {
    where = stopReason?.startsWith('deferred:') ? 'pre-model' : 'publication';
    reason = deferred;
    const entry = DEFERRED_RESUME.find((row) => deferred.includes(row.match));
    if (!entry) resume = 'human';
    else if (entry.resume === null) {
      const rest = deferred.slice(deferred.indexOf(entry.match) + entry.match.length).trim();
      decision = transientDecision({ cls: classifyFailure({ text: rest, phase: 'github' }), written: writtenAt(where, publication) });
      resume = resumeOf(decision);
    } else {
      resume = entry.resume;
      decision = entry.cls === null ? null : transientDecision({ cls: entry.cls, written: writtenAt(where, publication) });
    }
  } else if (rule === 'completion') {
    where = 'completion';
    resume = completionResume(publication.reason ?? '');
  } else if (rule === 'write') {
    where = 'publication';
    resume = 'recover';
  } else if (rule === 'halted') {
    where = 'admission';
    resume = 'human';
    reason = 'fix rounds exhausted (factory:halted)';
  } else if (canonical === null) {
    where = 'finalize';
    resume = 'human';
  } else {
    const [stage, action] = BY_OUTCOME[canonical];
    where = stage ?? (stopReason ? 'pre-model' : 'model');
    resume = action ?? 'human';
    if (canonical === 'infrastructure_failed' && transient) {
      decision = transientDecision({ ...transient, written: writtenAt(where, publication) });
      resume = resumeOf(decision);
    }
  }
  const success = rule === 'outcome' && canonical === 'completed';
  const why = sanitize(reason) || ownWords(canonical);
  const evidence = ['run.json'];
  if (stopReason) evidence.push('stop.json');
  if (hasResult) evidence.push('result.json');
  if (publication) evidence.push(`publication: sent ${publication.sent}, stopped at ${publication.stoppedAt}`);
  const modelCall = resume === 'rerun' || resume === 'reapprove'
    || (['wait', 'retry', 'unpause', 'recover'].includes(resume) && !hasResult);
  return {
    success,
    what: `${canonical ?? 'unknown'}${rule === 'deferred' ? ' (deferred)' : ''}`,
    where,
    why,
    automatic: { recovery: resume === 'retry', by: decision },
    evidence,
    resume,
    modelCall,
  };
}
