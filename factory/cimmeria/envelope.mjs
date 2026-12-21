// Result envelope check (D-FW50, E-R2-3): checks the `claude -p` JSON result before finishRun reads it.
// A stdout that is not a clean result (is_error, a non-success subtype, permission denials, no structured output) is refused.
/** envelopeRefusal: why a `claude -p` stdout is not a clean result, or null. Text that is not JSON is left to finishRun. */
export function envelopeRefusal(stdout) {
  let out;
  try { out = JSON.parse(String(stdout ?? '')); } catch { return null; }
  const final = Array.isArray(out) ? out.findLast((e) => e?.type === 'result') : out;
  if (!final || final.type !== 'result') return 'no result message';
  if (final.is_error === true) return 'is_error is true';
  if (final.subtype !== 'success') return `subtype ${JSON.stringify(String(final.subtype ?? '').slice(0, 40))}`;
  if (Array.isArray(final.permission_denials) && final.permission_denials.length > 0) return `${final.permission_denials.length} permission denial(s)`;
  if (final.structured_output === null || typeof final.structured_output !== 'object') return 'no structured_output';
  return null;
}

/** checkEnvelope: a spawnSync result; an exit 0 with a refused envelope comes back as exit 1 with the reason on stderr. */
export function checkEnvelope(r) {
  if (!r || r.error || r.status !== 0) return r;
  const why = envelopeRefusal(r.stdout);
  if (!why) return r;
  return { ...r, status: 1, stderr: `${r.stderr ?? ''}\nfactory: refused: result envelope: ${why}` };
}
