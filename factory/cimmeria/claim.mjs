// Execution claim (C20, FR-33.3): one bot comment per approval generation and agent, written by route after the
// gate. The oldest unexpired claimed or recovering claim owns the generation; a losing run stops before the model.
// The marker, the derived state and the owner are pure; only postClaim touches GitHub (one guarded POST).

const PREFIX = '<!-- cimmeria-factory:claim ';
const LIVE = new Set(['claimed', 'recovering']);
const MARKER = /<!-- cimmeria-factory:claim ([^>]*?) -->/;

/** Time for the claim rules: FACTORY_NOW (ISO, tests only) or the clock. */
export function now() {
  const fixed = process.env.FACTORY_NOW;
  return fixed ? Date.parse(fixed) : Date.now();
}

/** withClock: runs `fn` with FACTORY_NOW set to `iso` (when given) and restores the previous value after it (FR-33.5). */
export async function withClock(iso, fn) {
  const prev = process.env.FACTORY_NOW;
  if (iso) process.env.FACTORY_NOW = iso;
  try {
    return await fn();
  } finally {
    if (prev === undefined) delete process.env.FACTORY_NOW;
    else process.env.FACTORY_NOW = prev;
  }
}

/** The claim marker line for `fields` ({ gen, agent, attempt, run, at, exp, input, state }). */
export function formatClaim(fields) {
  const order = ['gen', 'agent', 'attempt', 'run', 'at', 'exp', 'input', 'state'];
  return `${PREFIX}v=1 ${order.map((k) => `${k}=${fields[k]}`).join(' ')} -->`;
}

/**
 * parseClaim: the fields of the claim marker in `body` (numbers for attempt), or null when there is none. The last
 * marker wins: the factory marker is appended after the model text, which may quote a forged one (FR-33.4 N4).
 */
export function parseClaim(body) {
  const m = [...String(body ?? '').matchAll(new RegExp(MARKER.source, 'g'))].at(-1) ?? null;
  if (!m) return null;
  const f = Object.fromEntries(m[1].split(' ').map((kv) => kv.split(/=(.*)/s).slice(0, 2)));
  if (f.v !== '1') return null;
  return { ...f, attempt: Number(f.attempt) };
}

/** expiry: the ISO time `ttlMinutes` after `at` (policy.json claim.ttlMinutes, D-FR29). */
export function expiry(at, policy) {
  return new Date(Date.parse(at) + policy.claim.ttlMinutes * 60000).toISOString();
}

/**
 * claimsIn: the parsed claims in `comments` that `botLogin` wrote for `generation` and `agent`, lowest comment id
 * first. Each carries `id` (the comment id) and its marker fields.
 */
export function claimsIn(comments, botLogin, generation, agent) {
  if (!botLogin) return [];
  return comments
    .filter((c) => String(c.user?.login ?? '').toLowerCase() === botLogin.toLowerCase())
    .map((c) => ({ id: c.id, ...parseClaim(c.body) }))
    .filter((c) => c.gen === String(generation) && c.agent === agent)
    .sort((a, b) => a.id - b.id);
}

/**
 * deriveState: the execution state of a generation from its claims (C20). Revoked when the generation is no longer
 * current; Completed when a claim completed; Running (claimed) or Publishing (recovering) while the oldest unexpired
 * live claim is unexpired, which is also the owner; Interrupted when live claims exist but all expired; else Approved.
 * withheld and superseded claims are terminal and own nothing.
 */
export function deriveState(claims, { current = true, at = now() } = {}) {
  if (!current) return { state: 'Revoked', owner: null };
  if (claims.some((c) => c.state === 'completed')) return { state: 'Completed', owner: null };
  const live = claims.filter((c) => LIVE.has(c.state));
  const owner = live.find((c) => Date.parse(c.exp) > at) ?? null;
  if (owner) return { state: owner.state === 'recovering' ? 'Publishing' : 'Running', owner: owner.id };
  if (live.length) return { state: 'Interrupted', owner: null };
  return { state: 'Approved', owner: null };
}

/** blocksAdmission: true when a completed claim, or an unexpired claimed or recovering one, is already present. */
export function blocksAdmission(claims, at = now()) {
  return claims.some((c) => c.state === 'completed' || (LIVE.has(c.state) && Date.parse(c.exp) > at));
}

/**
 * postClaim: write the claim comment for `subject`'s approval generation and agent through `gh` (the guarded client, so
 * the pause, approval and subject checks run) and return `{ id, attempt }` for `subject.claim`. In shadow the guard hands
 * back its synthetic id 0. `run` is GITHUB_RUN_ID or 'local'. A recovery posts `state: 'recovering'` with its attempt
 * (FR-33.5): a new comment, never an edit of the expired claim.
 */
export async function postClaim(gh, { subject, agent, policy, run = process.env.GITHUB_RUN_ID ?? 'local', state = 'claimed', attempt = 1 }) {
  const at = new Date(now()).toISOString();
  const marker = formatClaim({
    gen: subject.generation.id, agent, attempt, run, at, exp: expiry(at, policy), input: subject.approval.inputHash, state,
  });
  const made = await gh.req('POST', `/repos/{repo}/issues/${subject.number}/comments`, { body: `Factory execution claimed.\n${marker}` });
  return { id: made.id, attempt };
}

/**
 * lostClaim: null while `claim` (the subject's claim id) owns the generation; else `{ owner, claim }`. `comments` is the
 * issue's comment list. A claim that no longer exists is lost too (owner null) so a run never proceeds on a vanished claim.
 */
export function lostClaim(comments, subject, policy, agent) {
  const claims = claimsIn(comments, policy.botLogin, subject.generation?.id, agent);
  const { owner } = deriveState(claims);
  if (owner === subject.claim.id) return null;
  return { owner, claim: subject.claim.id, mine: claims.find((c) => c.id === subject.claim.id) ?? null };
}

/**
 * ownClaimWrite: true only when `op` is updateComment and `path` (query stripped) names the comment id of the subject's
 * own claim (a positive integer). The one own-claim predicate: the guard and the pipeline both call it (FR-33.4, D5).
 */
export function ownClaimWrite(subject, op, path) {
  const id = subject?.claim?.id;
  if (op !== 'updateComment' || !Number.isInteger(id) || id <= 0) return false;
  const m = /\/issues\/comments\/(\d+)$/.exec(String(path ?? '').split('?')[0]);
  return m !== null && Number(m[1]) === id;
}

/** ownClaimId: the subject's claim id in triage (a positive integer), else null: the claim the publication completes (FR-33.4). */
export function ownClaimId(subject, policy) {
  const id = subject?.claim?.id;
  return policy.mode === 'triage' && Number.isInteger(id) && id > 0 ? id : null;
}

/** claimBody: the claim comment for `subject` in `state`, with `text` above its marker (C20). */
function claimBody(subject, agent, policy, state, text) {
  const at = new Date(now()).toISOString();
  const marker = formatClaim({
    gen: subject.generation?.id, agent, attempt: subject.claim?.attempt ?? 1, run: process.env.GITHUB_RUN_ID ?? 'local',
    at, exp: expiry(at, policy), input: subject.approval?.inputHash, state,
  });
  return `${text}\n${marker}`;
}

/**
 * completedBody: the claim comment moved to state=completed, carrying `text`: the published triage text with its
 * markers, or "already published" when the comment was a duplicate (FR-33.4). Labels are written before this PATCH.
 */
export const completedBody = (subject, agent, policy, text) => claimBody(subject, agent, policy, 'completed', text);

/** withheldBody: the claim comment moved to state=withheld with the gate's `code` (FR-33.4): terminal, owns nothing. */
export const withheldBody = (subject, agent, policy, code) => claimBody(subject, agent, policy, 'withheld', `Factory execution withheld: ${code}.`);

/** supersedeBody: the claim comment body for a parsed claim `fields`, moved to state=superseded. */
export const supersedeBody = (fields) => `Factory execution claim superseded.\n${formatClaim({ ...fields, state: 'superseded' })}`;
