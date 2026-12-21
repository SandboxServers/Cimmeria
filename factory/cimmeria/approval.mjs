// Approval validity (C19, FR-34.2): an approval holds only for the input, policy, approver and scope it covered.
// Route stamps the record on the admitted subject; the live check (pipeline.mjs) runs checkApproval before every
// model call and every write, so an edited body, a closed issue, a changed policy or a demoted approver stops the run.

import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const sha16 = (text) => createHash('sha256').update(text).digest('hex').slice(0, 16);
const reject = (code, reason) => ({ code, reason });
const labelOf = (write) => decodeURIComponent(String(write.path).split('/').pop());

/**
 * inputHash: the 16-hex digest of an issue body with CRLF read as LF, trailing whitespace trimmed per line and
 * trailing blank lines dropped (D-FR28). A body that differs only in those ways keeps its hash. The trimmed title is
 * hashed too, so a title edit needs re-approval (D-FW54).
 */
export function inputHash(body, title = '') {
  const text = String(body ?? '').replace(/\r\n/g, '\n').split('\n').map((line) => line.trimEnd()).join('\n');
  return sha16(`${String(title ?? '').trim()}\n\u0000\n${text.replace(/\n+$/, '')}`);
}

/** policyVersion: the 16-hex digest of the bytes of policy.json, then paths.json. Stable until either file changes. */
export function policyVersion() {
  const read = (name) => readFileSync(new URL(name, import.meta.url));
  return sha16(Buffer.concat([read('./policy.json'), read('./paths.json')]));
}

/**
 * approvalRecord: what route stamps on the admitted subject. The scope is the triage op set and the vocabulary's
 * addable and owned labels; `paths` is empty, since a triage result names no kind and so no path scope (FR-36's
 * scopeFor applies once a kind is known).
 */
export function approvalRecord(issue, agent, policy) {
  return {
    inputHash: inputHash(issue?.body, issue?.title),
    policyVersion: policyVersion(),
    scope: {
      agent,
      ops: agent === 'triage' ? [...policy.triage.ops] : [],
      addable: [...policy.vocabulary.addable],
      owned: [...policy.vocabulary.owned],
      paths: [],
    },
  };
}

const HEX16 = /^[0-9a-f]{16}$/;

/**
 * approvalEvidence: the approval-time input of one delivery (C26, D-FR30). The first bot claim of this generation whose
 * `input` is 16 lowercase hex wins (`claims` is already lowest id first); else a labeled opt-in delivery's body; else an
 * opened delivery whose issue carries the opt-in label. Null means the input was never established, so admit refuses.
 * D-FW60: when `actor` (the live generation's actor) is given, a labeled or opened delivery counts only if its sender is
 * that actor (case-insensitive), so a replayed delivery from an earlier generation cannot vouch for a later one.
 */
export function approvalEvidence({ event, payload, claims = [], policy, actor }) {
  const claim = claims.find((c) => HEX16.test(String(c.input ?? '')));
  if (claim) return { inputHash: claim.input, source: 'claim' };
  if (typeof actor === 'string' && actor !== '' && String(payload?.sender?.login ?? '').toLowerCase() !== actor.toLowerCase()) return null;
  if (event === 'issues' && payload?.action === 'labeled' && payload.label?.name === policy.optInLabel) {
    return { inputHash: inputHash(payload.issue?.body, payload.issue?.title), source: 'labeled' };
  }
  const labels = (payload?.issue?.labels ?? []).map((l) => (typeof l === 'string' ? l : l?.name));
  if (payload?.action === 'opened' && labels.includes(policy.optInLabel)) {
    return { inputHash: inputHash(payload.issue?.body, payload.issue?.title), source: 'opened' };
  }
  return null;
}

/**
 * checkApproval: the first refusal of § C19 in order, or null. `issue` is the live issue, `generation` the one the
 * subject was admitted under, `current` the live generation, `approverHolds` whether the generation's actor still
 * holds an approver role. `write` is the live write ({ op, method, path, body }) or null when only the approval is checked.
 */
export function checkApproval(record, { issue, generation, current, policy, approverHolds }, write = null) {
  if (!record) return reject('STALE_APPROVAL', 'no approval record on the subject');
  if (issue?.state === 'closed') return reject('STALE_APPROVAL', 'issue is closed');
  if (generation == null) return reject('STALE_APPROVAL', 'no approval generation on the subject');
  if (generation !== current) return reject('STALE_APPROVAL', 'approval generation changed after route');
  if (inputHash(issue?.body, issue?.title) !== record.inputHash) return reject('STALE_APPROVAL', 'issue changed since approval');
  if (policyVersion() !== record.policyVersion) return reject('STALE_APPROVAL', 'policy changed since approval');
  if (!approverHolds) return reject('UNAUTHORIZED_APPROVAL', 'approver no longer holds an approver role');
  if (!write) return null;
  if (!record.scope.ops.includes(write.op)) return reject('OP_NOT_ALLOWED', `${write.op} is not in the approved scope`);
  const added = write.op === 'addLabels' ? (Array.isArray(write.body) ? write.body : (write.body?.labels ?? [])) : [];
  const removed = write.op === 'removeLabel' ? labelOf(write) : null;
  const bad = added.find((l) => !record.scope.addable.includes(l)) ?? (removed !== null && !record.scope.owned.includes(removed) ? removed : null);
  if (bad) return reject('LABEL_NOT_ALLOWED', `label ${bad} is outside the approved scope`);
  return null;
}
