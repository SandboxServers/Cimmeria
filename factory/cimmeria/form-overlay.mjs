// Form overlay (IT-13b, design § 2.7, D-IT17): the issue form an author filed corrects the triage result. It touches
// only `kind` and `needs_spec`, and never mutates the result it is given.

/**
 * overlayResult: the triage result with the form's facts applied. A form with a gap other than the template needs a
 * spec. A strict form sets the kind, and says so through `log`. Any other agent, or an issue with no form, gets back
 * the very object it was given.
 */
export function overlayResult(agent, result, subject, log = console.log) {
  const form = subject?.form;
  if (agent !== 'triage' || !form) return result;
  const changes = {};
  if (form.gaps?.some((gap) => gap.key !== 'template')) changes.needs_spec = true;
  if (form.mode === 'strict' && form.kind && form.kind !== result.kind) {
    log(`factory form: kind ${result.kind} -> ${form.kind}`);
    changes.kind = form.kind;
  }
  if (form.mode === 'strict' && !form.kind) log(`factory form: kind ${result.kind} kept, the ${form.form} form does not start the body`);
  return Object.keys(changes).length ? { ...result, ...changes } : result;
}
