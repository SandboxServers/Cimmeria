// Next-step text for the modes that run triage only (D-FW66). The donor text names spec-writer, `needs-spec` and
// `blocker`; outside pilot none of them does anything, so a comment must not offer them.
import POLICY from './policy.json' with { type: 'json' };

const TRIAGE_ONLY = new Set(['shadow', 'triage']);
const human = (t) => `👤 **Needs you:** ${t}`;
const triageOnly = (mode) => TRIAGE_ONLY.has(mode ?? process.env.FACTORY_MODE);

/** triageNext: the line under a triage comment when the factory only triages, else null (the donor text applies). */
export function triageNext(needsSpec, mode) {
  if (!triageOnly(mode)) return null;
  return needsSpec
    ? human('this issue needs a design brief, and a person writes it. The factory only triages for now, so no other agent starts.')
    : 'Nothing further from the factory: it only triages for now, so no other agent starts.';
}

/** stopNext: how to resume after a stop when the factory only triages, else null (the donor text applies). */
export function stopNext(mode) {
  if (!triageOnly(mode)) return null;
  return human(`fix what stopped the run, then remove \`${POLICY.optInLabel}\` and add it again to retry.`);
}
