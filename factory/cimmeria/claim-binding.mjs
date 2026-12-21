// D-FW60: the claim job admits again from live state; this binds that second admission to the one the dispatcher
// ran. If the opt-in label was removed and re-applied between the two (a different generation, maybe a different
// approver) or the input moved, the claim would name an approver the admission log does not. Refuse instead, and
// fail closed when admission's wake is missing or unreadable.

const REFUSE = (reason) => ({ code: 'STALE_APPROVAL', reason });

/**
 * bindingRefusal: null when admission's wake (a JSON array, as the dispatcher passes it) holds an entry for the same
 * issue under the same generation id and input hash as `subject`; otherwise a STALE_APPROVAL refusal.
 */
export function bindingRefusal(admittedJson, subject) {
  let wakes;
  try {
    wakes = JSON.parse(String(admittedJson ?? ''));
  } catch {
    return REFUSE('admission wake missing');
  }
  if (!Array.isArray(wakes) || !wakes.length) return REFUSE('admission wake missing');
  const admitted = wakes.find((w) => w?.subject?.type === 'issue' && w.subject.number === subject?.number);
  if (!admitted) return REFUSE('admission wake missing');
  const same = (a, b) => a !== undefined && a !== null && a !== '' && a === b;
  if (same(admitted.subject.generation?.id, subject?.generation?.id)
    && same(admitted.subject.approval?.inputHash, subject?.approval?.inputHash)) return null;
  return REFUSE('approval generation changed after admission');
}
