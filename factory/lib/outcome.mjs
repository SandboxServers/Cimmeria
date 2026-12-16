// Run outcomes: the one named result every factory run ends in.
//
// Pure: no GitHub, no filesystem, no model. The finalizer (part 2 of #59) reads what the run left behind and
// asks decideOutcome for the answer; the start comment, run.json and the scorecard all take the same string.
// Nothing else in the factory may invent outcome strings: import them from here.

/**
 * The ten outcomes, in the order the table in docs/factory.md lists them. `infrastructure_failed` (#93) is a runner
 * that failed its preflight before any model call or build: never agent_failed, never blocked.
 */
export const OUTCOMES = Object.freeze([
  'completed', 'blocked', 'rejected', 'stale', 'cancelled', 'agent_failed', 'validation_failed', 'publication_failed', 'permission_denied',
  'infrastructure_failed',
]);

/** Work that is finished and saved but did not reach GitHub: its bundle is kept for `republish`. */
export const PRESERVED = Object.freeze(['publication_failed', 'permission_denied']);

/** Values the ledger and run.json wrote before this vocabulary existed. Mapped when read, never rewritten. */
export const LEGACY = Object.freeze({ result: 'completed', stopped: 'blocked', failed: 'agent_failed' });

/** The canonical outcome for a stored value, or null when it is neither a current nor a legacy outcome. */
export function normalizeOutcome(value) {
  if (typeof value !== 'string') return null;
  if (OUTCOMES.includes(value)) return value;
  return Object.hasOwn(LEGACY, value) ? LEGACY[value] : null;
}

export const isCompleted = (value) => normalizeOutcome(value) === 'completed';
export const isPreserved = (value) => PRESERVED.includes(normalizeOutcome(value));

const WORKFLOWS_REFUSAL = /without\s+[`'"]?workflows[`'"]?\s+permission/i;
const HTTP_403 = /\bHTTP\s*403\b|\bstatus\s*(?:code\s*)?:?\s*403\b|\b403 Forbidden\b/i;

/** Did a push or API write fail because the token lacked a permission? The text is a git or API error. */
export function permissionDenied(text) {
  if (typeof text !== 'string' || !text) return false;
  return WORKFLOWS_REFUSAL.test(text) || HTTP_403.test(text);
}

/**
 * The one outcome for a run, from what the finalizer can see. Every field is optional; a missing one means "unknown",
 * and the rules below say what each case gives.
 *
 *   cancelled      the Actions run was cancelled
 *   infra          truthy when a preflight or a mid-run infrastructure signature (see infra.mjs) named a broken runner
 *   infraMidRun    true when `infra` came from a step that failed after the run (a push or apply), not from the preflight
 *   rejected       the factory refused the request itself (non-human approval, an issue with no single kind)
 *   stopped        stop.json: the factory stopped before the model call (pin edited, MCP down, prerequisites missing)
 *   agent          'failed' when the model run exited non-zero, timed out or gave no structured output; 'ok' otherwise
 *   agentReport    'blocked' when the agent's own result reports a blocker
 *   hasResult      true when result.json exists
 *   resultValid    false when result.json fails the trusted schema
 *   bundleValid    false when `bundle verify` or `pushTarget` fails
 *   stale          the reason (truthy) when the PR head moved or the PR closed while the agent ran
 *   publishFailed  true when a push or a GitHub write failed
 *   errorText      the text of that failure, read only to tell a permission refusal from other failures
 *
 * Precedence, first match wins. The more specific outcome beats the general one: permission_denied over
 * publication_failed, and stale over publication_failed.
 *
 * A preflight failure (`infra` without `infraMidRun`) is decided before anything else: the runner failed before any
 * model call, so there is no work to keep. A mid-run infrastructure signature wins only when the run left no saved
 * result. Once a result is saved, the work is finished, and a push or apply error that merely matches a signature is
 * a publication failure: the bundle is kept for `republish`, not thrown away and re-run.
 */
export function decideOutcome(state = {}) {
  const s = state ?? {};
  if (s.cancelled) return 'cancelled';
  if (s.rejected) return 'rejected';
  if (s.infra && !s.infraMidRun) return 'infrastructure_failed';
  if (s.stopped) return 'blocked';
  if (s.infra && !s.hasResult) return 'infrastructure_failed';
  if (s.agent === 'failed') return 'agent_failed';
  if (s.agentReport === 'blocked') return 'blocked';
  if (!s.hasResult) return 'agent_failed';
  if (s.resultValid === false || s.bundleValid === false) return 'validation_failed';
  if (s.stale) return 'stale';
  if (s.publishFailed) return permissionDenied(s.errorText) ? 'permission_denied' : 'publication_failed';
  return 'completed';
}

// What each outcome says to a reader. The reason is one plain sentence; `next` is the step that names who acts.
const COPY = {
  completed: { icon: '✅', reason: 'the result was validated and published.', next: null },
  blocked: {
    icon: '⛔', reason: 'the factory stopped before the work could finish.',
    next: 'a human fixes the named cause. For a pinned contract change, edit the contract, then remove and re-add `spec:approved`.',
  },
  rejected: {
    icon: '🚫', reason: 'the factory refused to act on the request itself.',
    next: 'a human corrects the issue and re-applies the label.',
  },
  stale: {
    icon: '↪️', reason: 'the pull request moved or closed while the agent ran, so its result was dropped.',
    next: 'none; the new head gets its own run.',
  },
  cancelled: { icon: '⏹️', reason: 'the Actions run was cancelled.', next: 're-trigger the event, or re-add the label.' },
  agent_failed: {
    icon: '❌', reason: 'the model run failed (non-zero exit, timeout, or no structured output).',
    next: 're-run the step. This is the only outcome where a fresh model call is the recovery.',
  },
  validation_failed: {
    icon: '❌', reason: 'the saved result or bundle failed validation.',
    next: 'a maintainer reads the run log. Do not republish.',
  },
  publication_failed: {
    icon: '❌', reason: 'the work is finished and saved, but GitHub refused a write.',
    next: 'a maintainer runs `node factory/cli.mjs republish --run <run-id>`. No new model call is needed.',
  },
  infrastructure_failed: {
    icon: '🛠', reason: 'the runner failed a check before any model call or build, so the work was not attempted.',
    next: 'the factory retries once on another runner. If that fails too, a human fixes the named runner.',
  },
  permission_denied: {
    icon: '🔒', reason: 'GitHub refused the write because the token lacks the `workflows` permission.',
    next: 'a maintainer grants that permission, then runs `node factory/cli.mjs republish --run <run-id>`. No new model call is needed.',
  },
};

const MAX_DETAIL = 240;

/**
 * Text that may go on a public issue: markup, links, tokens, long opaque strings and @mentions are removed, the
 * whitespace is collapsed and the text is cut to `max` characters. Raw model or tool output goes through here first.
 */
export function sanitize(text, max = MAX_DETAIL) {
  if (text == null) return '';
  const s = String(text)
    .replace(/<!--[\s\S]*?-->|<\/?[a-z][^>]*>/gi, ' ')
    .replace(/https?:\/\/\S+/gi, '[link]')
    .replace(/\b(?:gh[pousr]_|github_pat_)\w+/g, '[token]')
    .replace(/\bBearer\s+\S+/gi, '[token]')
    .replace(/\b[\w+/=-]{32,}\b/g, '[token]')
    .replace(/(^|[\s(])@(?=[\w-])/g, '$1')
    .replace(/[`]/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
  return s.length > max ? `${s.slice(0, max - 1).trimEnd()}…` : s;
}

/**
 * The words a reader sees for an outcome: `head` is the one-line verdict (icon, agent, outcome name, reason) and
 * `next` is the step, or null when there is none. `detail` is sanitized before it joins the reason. `expires` (a
 * date) is named for preserved outcomes, whose bundle is kept for a limited time. `see` names an issue that tracks the cause.
 */
export function describe(outcome, { agent = null, detail = null, expires = null, see = null } = {}) {
  const copy = COPY[outcome];
  if (!copy || !OUTCOMES.includes(outcome)) throw new Error(`unknown outcome: ${outcome}`);
  const extra = sanitize(detail);
  const reason = [copy.reason, extra].filter(Boolean).join(' ');
  let next = copy.next;
  if (next && see) next = `${next} (see ${see})`;
  if (isPreserved(outcome) && expires) next = `${next ?? ''} The saved bundle expires ${sanitize(expires, 20)}.`.trim();
  return {
    outcome,
    icon: copy.icon,
    head: `${copy.icon} ${agent ? `**${sanitize(agent, 60)}** ` : ''}\`${outcome}\`: ${reason}`,
    next: next ? `**Next step:** ${next}` : null,
    preserved: isPreserved(outcome),
  };
}
