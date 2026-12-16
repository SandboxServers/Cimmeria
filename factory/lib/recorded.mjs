// What a run records about itself, in out/, so the finalizer and a later republish can judge it without
// the model's transcript: the wake it answered, the contract pins it worked from, the remote tip it
// bundled against, and why a push or apply step failed (a class, never the tool's raw output).

import { permissionDenied } from './outcome.mjs';
import { classifyText } from './infra.mjs';

/** wake.json: what the run was woken for. Written before any model call. */
export function wakeRecord(w = {}, { agent, round = 0 } = {}) {
  return {
    agent: agent ?? w.agent ?? null,
    hop: Number.isInteger(w.hop) ? w.hop : null,
    round: Number.isInteger(round) ? round : 0,
    event: w.event ?? null,
    start: Number.isInteger(w.start) ? w.start : null,
    subject: {
      type: w.subject?.type ?? null,
      number: Number.isInteger(w.subject?.number) ? w.subject.number : null,
      headRef: w.subject?.headRef ?? null,
      headSha: w.subject?.headSha ?? null,
    },
  };
}

/**
 * pins.json: the contract hashes the run worked from, as resolved. `{}` when there was no contract
 * (no issue, triage, or a run stopped before the contract was read).
 */
export function pinsRecord(contract) {
  if (!contract) return {};
  const pin = (p) => (p ? { id: Number(p.id), sha256: String(p.sha256) } : null);
  // Every pinned amendment, superseded ones included: the pin records what was approved, not only what is active.
  return { brief: pin(contract.brief), plan: pin(contract.plan), amendments: (contract.pinnedAmendments ?? contract.amendments ?? []).map(pin) };
}

/** base.json: the remote tip of the branch the bundle was cut against (null for a branch that does not exist yet). */
export function baseRecord(remote, tip) {
  return { remote, tip: tip || null };
}

/**
 * A sanitized class for a failed step. Only the class is recorded: the message can carry git's stderr,
 * remote URLs or tokens, and none of that belongs in an artifact or a comment.
 */
export function errorClass(e) {
  const m = String(e?.message ?? '');
  if (permissionDenied(m)) return 'permission_denied';
  if (/non-fast-forward|fetch first|rejected|stale info/.test(m)) return 'push_rejected';
  if (/bundle/.test(m)) return 'bundle';
  if (/may only|may not|refused|watermark|not on origin|invalid|schema|valid/.test(m)) return 'validation';
  if (/\bgit\b/.test(m)) return 'git';
  return 'error';
}

/** failure.json: which step failed, its exit code and its error class. */
export function failureRecord(step, e) {
  const code = Number.isInteger(e?.status) && e.status > 0 ? e.status : 1;
  const rec = { step, exit_code: code, error_class: errorClass(e), at: new Date().toISOString() };
  // The matched infrastructure check id (a fixed word from infra.mjs, never the text): a mid-run infra failure.
  const infra = classifyText(e?.message);
  if (infra) rec.infra_check = infra.check;
  return rec;
}

/**
 * run-end.json: how a run that produced no result ended, for the checkpoint (#91). The subtype (for example
 * error_max_turns) and the exit code. Never the transcript: only these facts go in the artifact.
 */
export function runEndRecord(stdout, exit) {
  let final = {};
  try {
    const output = JSON.parse(stdout);
    final = (Array.isArray(output) ? output.findLast((e) => e?.type === 'result') : output) ?? {};
  } catch { /* no JSON: the subtype stays null */ }
  return {
    subtype: typeof final.subtype === 'string' ? final.subtype.slice(0, 60) : null,
    exit: Number.isInteger(exit) ? exit : null,
    turns: Number.isInteger(final.num_turns) ? final.num_turns : null,
  };
}
