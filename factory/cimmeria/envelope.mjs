// Result envelope check (D-FW50, E-R2-3): checks the `claude -p` JSON result before finishRun reads it.
// A stdout that is not a clean result (is_error, a non-success subtype, permission denials, no structured output) is refused.
/**
 * envelopeRefusal: why a `claude -p` stdout is not a clean result, or null. Text that is not JSON is left to finishRun.
 * With `allowDenials`, a permission denial alone does not refuse the result (R4-05); every other check still applies.
 */
export function envelopeRefusal(stdout, { allowDenials = false } = {}) {
  let out;
  try { out = JSON.parse(String(stdout ?? '')); } catch { return null; }
  const final = Array.isArray(out) ? out.findLast((e) => e?.type === 'result') : out;
  if (!final || final.type !== 'result') return 'no result message';
  if (final.is_error === true) return 'is_error is true';
  if (final.subtype !== 'success') return `subtype ${JSON.stringify(String(final.subtype ?? '').slice(0, 40))}`;
  if (!allowDenials && Array.isArray(final.permission_denials) && final.permission_denials.length > 0) return `${final.permission_denials.length} permission denial(s)`;
  if (final.structured_output === null || typeof final.structured_output !== 'object') return 'no structured_output';
  return null;
}

/**
 * checkEnvelope: a spawnSync result; an exit 0 with a refused envelope comes back as exit 1 with the reason on stderr.
 * `options` (e.g. `{ allowDenials }`) is passed on to envelopeRefusal.
 */
export function checkEnvelope(r, options) {
  if (!r || r.error || r.status !== 0) return r;
  const why = envelopeRefusal(r.stdout, options);
  if (!why) return r;
  return { ...r, status: 1, stderr: `${r.stderr ?? ''}\nfactory: refused: result envelope: ${why}` };
}

/** Every kind failureOf can return. A log may print these words; it never prints the text behind them. */
export const FAILURES = Object.freeze([
  'startup', 'launch_refused', 'not_started', 'no_answer', 'turn_limit', 'error_result', 'error_subtype', 'no_structured_output', 'exit',
]);

/** What a model gave when it gave no structured output. `json` often means that its agent file leaves out the answer tool. */
export const ANSWERED = Object.freeze(['json', 'text', 'nothing']);

/** answeredWith: a word from ANSWERED for the model's last text: a JSON object (alone or in a code block), other text or none. */
function answeredWith(final) {
  const text = String(final.result ?? '').trim();
  if (text === '') return 'nothing';
  const isObject = (candidate) => {
    try {
      const value = JSON.parse(candidate);
      return value !== null && typeof value === 'object' && !Array.isArray(value);
    } catch {
      return false;
    }
  };
  // The whole text first, then a code block up to the next fence, then up to the last one: a JSON string may hold backticks.
  const blocks = [/```(?:json)?\s*([\s\S]*?)```/i, /```(?:json)?\s*([\s\S]*)```/i].map((fence) => fence.exec(text)?.[1] ?? '');
  return [text, ...blocks].some(isObject) ? 'json' : 'text';
}

/**
 * failureOf: why a model launch gave no usable result, as { kind, exit, api }: a word from FAILURES, the exit status and
 * the HTTP status of an API error (or null). A no_structured_output also has `answered`, a word from ANSWERED: it only
 * explains the failure, and the text is never used as the answer. It holds no text from the model, the API or stderr.
 * `r` is the spawnSync result and `final` the envelope's result message, or {} when there is none.
 */
export function failureOf(r, final) {
  let kind = 'exit';
  if (r.refused) kind = 'launch_refused';
  else if (r.error) kind = 'not_started';
  else if (final.type !== 'result') kind = 'no_answer';
  else if (final.subtype === 'error_max_turns') kind = 'turn_limit';
  else if (final.is_error === true) kind = 'error_result';
  else if (final.subtype !== 'success') kind = 'error_subtype';
  else if (final.structured_output === null || typeof final.structured_output !== 'object') kind = 'no_structured_output';
  return {
    kind,
    exit: Number.isInteger(r.status) ? r.status : null,
    api: Number.isInteger(final.api_error_status) ? final.api_error_status : null,
    ...(kind === 'no_structured_output' ? { answered: answeredWith(final) } : {}),
  };
}
