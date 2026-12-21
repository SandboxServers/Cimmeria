// Label hold (D-FW49, R3-6): in triage, label effects wait for the owner's FACTORY_TRIAGE_LABELS=1. The workflow always
// passes the key, so an unset variable ('') holds them. With the key absent (tests, trace) nothing is held.
const LABEL_OPS = new Set(['addLabels', 'removeLabel']);

export function holdLabels(effects, policy, env = process.env) {
  if (policy?.mode !== 'triage' || !('FACTORY_TRIAGE_LABELS' in env) || env.FACTORY_TRIAGE_LABELS === '1') return { effects, held: 0 };
  const kept = effects.filter((e) => !LABEL_OPS.has(e?.op));
  return { effects: kept, held: effects.length - kept.length };
}
