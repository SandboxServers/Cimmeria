// FR-68 (C40, F01): the push gate. pushBundle may push only in pilot mode, unpaused and with push not denied. The
// decision is pure: the caller passes the policy from loadPolicy, and today's policy.json always refuses.

/**
 * pushRefusal: null when a push may run, else the first refusal that applies as { code, reason }. The checks run in
 * this order: mode off, paused, any mode other than pilot, then push in commands.denied.
 */
export function pushRefusal(policy) {
  if (policy.mode === 'off') return { code: 'MODE_OFF', reason: 'pushes do not run in mode off' };
  if (policy.paused === true) return { code: 'PAUSED', reason: 'factory is paused' };
  if (policy.mode !== 'pilot') return { code: 'UNSUPPORTED_COMMAND', reason: 'pushes run only in pilot mode' };
  if (policy.commands?.denied?.includes('push')) return { code: 'UNSUPPORTED_COMMAND', reason: 'push is a denied command' };
  return null;
}
