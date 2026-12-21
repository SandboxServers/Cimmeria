// Cimmeria factory policy (C4, D-FR8): the pure decisions behind the two choke points. admit()
// runs before route(); gateEffects/checkPaths/enforceEntry run before anything is written.
// Mode off is enforced here and again at ghClient (C5), so offline commands still run.

import { readFileSync } from 'node:fs';
import { approvalState, routeInput, triagedSince } from './lifecycle.mjs';
import { checkChange, fileEntries } from './paths.mjs';
import { approvalRecord, approvalEvidence } from './approval.mjs';
import { pauseVerdict } from './pause.mjs';
import { claimsIn, blocksAdmission, deriveState } from './claim.mjs';
import { formGate } from './form-check.mjs';

// readFileSync, not a JSON import attribute: the attribute form is not stable on every Node we run.
const POLICY_JSON = JSON.parse(readFileSync(new URL('./policy.json', import.meta.url), 'utf8'));

/** MODES: the four factory modes. loadPolicy falls back to 'off' for any other FACTORY_MODE value. */
export const MODES = ['off', 'shadow', 'triage', 'pilot'];
/** CODES: every rejection code the gates can return (C4); each one has a test. */
export const CODES = ['MODE_OFF', 'PAUSED', 'BOT_LOOP', 'UNTRUSTED_ACTOR', 'UNSUPPORTED_ROUTE', 'NOT_OPTED_IN',
  'UNAUTHORIZED_APPROVAL', 'STALE_APPROVAL', 'INCOMPLETE_PACKET', 'UNSUPPORTED_KIND', 'UNSUPPORTED_COMMAND',
  'MALFORMED_RESULT', 'OP_NOT_ALLOWED', 'LABEL_NOT_ALLOWED', 'PROHIBITED_PATH', 'DUPLICATE_EFFECT', 'DUPLICATE_EVENT',
  'UNSUPPORTED_CAPABILITY', 'PACKET_FORM_INCOMPLETE', 'RESEARCH_FORM_INCOMPLETE', 'DOCS_FORM_INCOMPLETE',
  'CHORE_FORM_INCOMPLETE'];

const HOP_MARKER = '<!-- cimmeria-factory:hop=';
const BOT_MARKER = '<!-- cimmeria-factory:';

/** PolicyRejection: an Error carrying a rejection object ({ code, reason, ... }) for callers that throw. */
export class PolicyRejection extends Error {
  constructor(rejection) {
    super(`${rejection.code}: ${rejection.reason}`);
    this.name = 'PolicyRejection';
    this.rejection = rejection;
    this.code = rejection.code;
  }
}

const reject = (code, reason, extra = {}) => ({ code, reason, ...extra });

/** loadPolicy: the effective policy object. Mode is 'off' unless FACTORY_MODE is valid and pilot is enabled in data. */
export function loadPolicy(env = process.env, data = POLICY_JSON) {
  let mode = MODES.includes(env.FACTORY_MODE) ? env.FACTORY_MODE : 'off';
  // Pilot is a second key: the env var alone must never turn on writes.
  if (mode === 'pilot' && data.pilot?.enabled !== true) mode = 'off';
  // No bot login enables nothing (FR-30): the factory cannot tell its own events from a human's without one.
  const botLogin = env.FACTORY_BOT_LOGIN || null;
  const offReason = botLogin === null ? 'FACTORY_BOT_LOGIN is not set' : null;
  if (offReason) mode = 'off';
  return {
    mode,
    offReason,
    paused: env.FACTORY_PAUSED === '1' || data.paused === true,
    botLogin,
    optInLabel: data.optInLabel,
    approverRoles: data.approverRoles ?? [],
    triage: data.triage,
    vocabulary: { kinds: [], unsupportedKinds: [], addable: [], owned: [], ...data.vocabulary },
    pilot: data.pilot ?? { enabled: false, ops: [] },
    unsupportedAgents: data.unsupportedAgents ?? [],
    unsupportedDispatch: data.unsupportedDispatch ?? [],
    commands: { local: [], triage: [], pilot: [], denied: [], ...data.commands },
    claim: { ttlMinutes: 60, ...data.claim },
    capabilities: { available: data.capabilities?.available ?? [], needs: data.capabilities?.needs ?? {} },
  };
}

// The test-only capability profile (FR-43, D-FR36): null unless withCapabilities is running.
let capabilityProfile = null;

/**
 * withCapabilities (FR-43, § C21): test-only. Runs `fn` with capabilities.available set to `list` in this process,
 * restores the previous profile in `finally` and returns fn's value. Production never calls it.
 */
export async function withCapabilities(list, fn) {
  const previous = capabilityProfile;
  capabilityProfile = list;
  try {
    return await fn();
  } finally {
    capabilityProfile = previous;
  }
}

/**
 * checkCapability (FR-40, § C16): null when every capability the agent needs is available, else an
 * UNSUPPORTED_CAPABILITY rejection that names the missing ones. A run calls it before any subprocess.
 */
export function checkCapability(agent, policy = loadPolicy()) {
  const available = capabilityProfile ?? policy.capabilities.available;
  const missing = (policy.capabilities.needs[agent] ?? []).filter((c) => !available.includes(c));
  return missing.length ? reject('UNSUPPORTED_CAPABILITY', `${agent} needs ${missing.join(', ')}`) : null;
}

const labelNames = (issue) => (issue?.labels ?? []).map((l) => (typeof l === 'string' ? l : l?.name)).filter(Boolean);
const ok = (subject, input, read = null) => ({ ok: true, subject, input, read });
const no = (code, reason, extra) => ({ ok: false, rejection: reject(code, reason, extra) });

function isBot(payload, policy) {
  const s = payload.sender;
  const login = s?.login ?? '';
  if (s?.type === 'Bot' || login.toLowerCase().endsWith('[bot]')) return true;
  if (policy.botLogin && login.toLowerCase() === policy.botLogin.toLowerCase()) return true;
  return [payload.comment?.body, payload.issue?.body, payload.pull_request?.body].some((b) => String(b ?? '').includes(BOT_MARKER));
}

/** approverOk: the approval generation's actor (never the event sender) holds an approver role. */
export async function approverOk(actor, policy, gh) {
  if (!actor) return false;
  try {
    const p = await gh.req('GET', `/repos/{repo}/collaborators/${encodeURIComponent(actor)}/permission`);
    return policy.approverRoles.includes(p?.role_name) || policy.approverRoles.includes(p?.permission);
  } catch { return false; } // a failed lookup is no approval
}

/** admit: first failing step of the C4 order, or { ok: true, subject }. Makes no gh call when mode is off. */
export async function admit({ event, payload }, policy, gh) {
  if (policy.mode === 'off') return no('MODE_OFF', 'factory mode is off');
  if (policy.paused) return no('PAUSED', 'factory is paused');
  if (isBot(payload, policy)) return no('BOT_LOOP', 'event from a bot or carrying a factory marker');
  if (!payload.sender?.login || (payload.pull_request && (!payload.pull_request.head?.repo || payload.pull_request.head.repo.fork === true))) {
    return no('UNTRUSTED_ACTOR', 'no sender login, or a fork PR');
  }
  // In triage and shadow, a label change on any other label is refused from the payload, before any request (C18,
  // FR-33.2). Pilot routes needs-spec, needs-plan and spec-approved (lib/routes.mjs), so it keeps the base path until R4.
  if ((policy.mode === 'triage' || policy.mode === 'shadow') && event === 'issues'
    && (payload.action === 'labeled' || payload.action === 'unlabeled') && payload.label?.name !== policy.optInLabel) {
    return no('UNSUPPORTED_ROUTE', `label ${payload.label?.name} is not the opt-in label`);
  }
  if (policy.mode === 'triage' || policy.mode === 'shadow') {
    const evs = Object.hasOwn(policy.triage.events, event) ? policy.triage.events[event] : null;
    if (!Array.isArray(evs) || !evs.includes(payload.action)) {
      return no('UNSUPPORTED_ROUTE', `${event}.${payload.action} is not a triage event`);
    }
  }
  if (!payload.issue) return no('NOT_OPTED_IN', `issue lacks ${policy.optInLabel}`);
  // FR-41.2: the first live read. Payload-only refusals above cost 0 requests; pause still precedes approval (C10).
  // An unreadable variable is PAUSED, so a pause set after the event stops the wake.
  if (gh) {
    const paused = await pauseVerdict(gh);
    if (paused) return no(paused.code, paused.reason);
  }
  // Live state (C9) decides every check below; the payload's labels, title and body are never trusted.
  // Offline (no gh) the live label is unknown, so the payload label stands in and the generation is unseen.
  let state = null;
  if (gh) {
    try { state = await approvalState(gh, payload.issue.number, policy); } catch (e) {
      console.error(`factory approval unreadable: ${e.message}`);
      return no('UNAUTHORIZED_APPROVAL', 'approval unreadable');
    }
  }
  const labeled = state ? state.labelPresent : labelNames(payload.issue).includes(policy.optInLabel);
  if (!labeled) return no('NOT_OPTED_IN', `issue lacks ${policy.optInLabel}`);
  // Step 7: the generation's actor, not the event sender, must be an approver.
  if (!state?.generation) return no('UNAUTHORIZED_APPROVAL', 'approval not yet visible');
  if (!(await approverOk(state.generation.actor, policy, gh))) {
    return no('UNAUTHORIZED_APPROVAL', 'opt-in label was not applied by an approver');
  }
  // Step 7b: this generation was already triaged, so a repeat delivery must not wake triage again.
  // C20: a completed or unexpired execution claim for this generation is a duplicate too (FR-33.3).
  let triaged;
  let claims;
  try {
    const comments = policy.botLogin ? await gh.paged(`/repos/{repo}/issues/${state.issue.number}/comments`) : [];
    triaged = await triagedSince(gh, state.issue.number, policy, state.generation.createdAt, comments);
    claims = claimsIn(comments, policy.botLogin, state.generation.id, 'triage');
  } catch (e) {
    console.error(`factory approval unreadable: ${e.message}`);
    return no('UNAUTHORIZED_APPROVAL', 'approval unreadable');
  }
  if (triaged) return no('DUPLICATE_EVENT', 'this approval generation was already triaged');
  if (blocksAdmission(claims)) return no('DUPLICATE_EVENT', 'an execution claim already owns this approval generation');
  // FR-33.5: an Interrupted generation (live claims, all expired, none completed) is admitted as a recovery. The recovery
  // claim is a new comment at the generation's highest attempt + 1; the expired claim is left as it is (W5c ruling 1).
  const recover = deriveState(claims).state === 'Interrupted'
    ? { claimId: claims.find((c) => ['claimed', 'recovering'].includes(c.state)).id, attempt: Math.max(...claims.map((c) => c.attempt || 0)) + 1 }
    : null;
  if (event === 'issues' && payload.action === 'edited' && payload.changes?.body) {
    return no('STALE_APPROVAL', 'body edited after approval');
  }
  const issue = state.issue;
  if (issue.state === 'closed') return no('STALE_APPROVAL', 'issue is closed');
  const labels = labelNames(issue);
  if (!String(issue.title ?? '').trim() || String(issue.body ?? '').replace(/\s/g, '').length < 20) {
    return no('INCOMPLETE_PACKET', 'title empty or body under 20 characters');
  }
  const fc = await formGate({ issue, gh });
  if (!fc.ok) return no(fc.code, fc.reason, { missing: fc.missing });
  // C14: two kind labels are a conflict, and an unsupported kind is refused as before.
  const kinds = labels.filter((l) => l.startsWith('kind:'));
  if (kinds.length > 1) return no('UNSUPPORTED_KIND', `conflicting kinds: ${kinds.join(', ')}`);
  if (kinds.length && policy.vocabulary.unsupportedKinds.includes(kinds[0].slice(5))) {
    return no('UNSUPPORTED_KIND', `${kinds[0]} is not supported`);
  }
  const approval = approvalRecord(issue, 'triage', policy);
  // C26 (FR-48, D-FR30): the input is fixed at approval time by the earliest claim, else the labeled or opened delivery.
  // A delivery with no such evidence (reopened, edited, or unlabeled) wakes nothing; a body that moved since is stale.
  const evidence = approvalEvidence({ event, payload, claims, policy, actor: state.generation.actor });
  if (!evidence) return no('UNAUTHORIZED_APPROVAL', 'approval-time input not established; re-apply the opt-in label');
  if (evidence.inputHash !== approval.inputHash) return no('STALE_APPROVAL', 'issue changed since approval');
  return ok({ type: 'issue', number: issue.number, generation: state.generation, approval, ...(recover ? { recover } : {}), ...(fc.form.form !== 'freeform' ? { form: formSubject(fc.form) } : {}) }, routeInput({ event, payload }, state, policy), { state, approverHolds: true });
}

/** formSubject: the form fields a wake may carry. Map option strings and issue numbers only; never a free-text field. */
function formSubject(form) {
  return {
    form: form.form,
    mode: form.mode,
    kind: form.kind,
    systems: [...new Set(form.fields.systems ?? [])],
    lab: form.fields.lab ?? 'none',
    host: form.fields.host ?? null,
    partOf: form.fields['part-of'] ?? null,
    gaps: form.gaps.map(({ key, why }) => ({ key, why })),
  };
}

const globRe = (g) => new RegExp(`^${g.split('*').map((s) => s.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*')}$`);

/** gateDecision: { ok: true } or { ok: false, rejection } for one agent and dispatch type. */
export function gateDecision({ agent, dispatchType }, policy) {
  if (policy.unsupportedAgents.includes(agent) || (policy.mode === 'triage' && agent !== 'triage')) {
    return { ok: false, rejection: reject('UNSUPPORTED_ROUTE', `agent ${agent} is not enabled in ${policy.mode}`) };
  }
  if (dispatchType && policy.unsupportedDispatch.some((g) => globRe(g).test(dispatchType))) {
    return { ok: false, rejection: reject('UNSUPPORTED_ROUTE', `dispatch ${dispatchType} is not supported`) };
  }
  return { ok: true };
}

/** filterWake: { kept: wakes, rejected: [{ wake, rejection }] } after gateDecision on each wake. */
export function filterWake(wakes, policy) {
  const kept = [];
  const rejected = [];
  for (const wake of wakes) {
    const d = gateDecision({ agent: wake.agent, dispatchType: wake.dispatchType ?? wake.type, labels: wake.labels }, policy);
    if (d.ok) kept.push(wake);
    else rejected.push({ wake, rejection: d.rejection });
  }
  return { kept, rejected };
}

/** checkPaths (C15): one PROHIBITED_PATH rejection per file that escapes the repo or is factory-control or owner-gated (empty when clean). */
export function checkPaths(files, policy) {
  return checkChange(fileEntries(files), policy);
}

const hopOf = (text) => {
  const i = String(text ?? '').indexOf(HOP_MARKER);
  if (i < 0) return null;
  const end = String(text).indexOf('-->', i);
  return String(text).slice(i, end < 0 ? undefined : end);
};

/**
 * gateEffects (C14): { kept, rejected, dropped, withheld } for the agent's effects in order. The gate is atomic:
 * one rejection withholds the whole plan (kept []). A DUPLICATE_EFFECT is `dropped`, never a rejection. `kind` is
 * the triage result's kind, checked against vocabulary.kinds at plan level (index -1). Shadow keeps all.
 */
export function gateEffects(effects, { subject, existingTexts = [], kind = null }, policy) {
  if (!Array.isArray(effects)) {
    return { kept: [], rejected: [{ index: -1, effect: effects, rejection: reject('MALFORMED_RESULT', 'effects is not an array') }], dropped: [], withheld: true };
  }
  if (policy.mode === 'shadow') return { kept: [...effects], rejected: [], dropped: [], withheld: false };
  const kept = [];
  const rejected = [];
  const dropped = [];
  if (kind !== null && !policy.vocabulary.kinds.includes(kind)) {
    rejected.push({ index: -1, effect: null, rejection: reject('UNSUPPORTED_KIND', `kind ${kind} is not in the vocabulary`) });
  }
  const seen = [];
  const seenHops = new Set(existingTexts.map(hopOf).filter(Boolean));
  const labelRes = (policy.triage.labels ?? []).map((l) => new RegExp(l));
  const allowed = policy.mode === 'pilot' ? policy.pilot.ops : policy.triage.ops;
  effects.forEach((effect, index) => {
    const bad = (code, reason, extra) => rejected.push({ index, effect, rejection: reject(code, reason, extra) });
    if (!effect || typeof effect !== 'object' || typeof effect.op !== 'string') {
      return bad('MALFORMED_RESULT', 'effect is not an object with a string op');
    }
    if (!allowed.includes(effect.op)) return bad('OP_NOT_ALLOWED', `${effect.op} is not allowed in ${policy.mode}`);
    const targets = [effect.issue, effect.pr].filter((t) => t !== undefined && t !== null);
    if (!targets.length || targets.some((t) => t !== subject?.number)) {
      return bad('OP_NOT_ALLOWED', 'effect targets ' + (targets.join(',') || 'nothing') + ', not #' + subject?.number);
    }
    if (effect.op === 'addLabels' && !(Array.isArray(effect.labels) && effect.labels.every((l) => typeof l === 'string'))) {
      return bad('MALFORMED_RESULT', 'addLabels needs a labels string array');
    }
    if (effect.op === 'addLabels') {
      const miss = (effect.labels ?? []).find((l) => !labelRes.some((re) => re.test(l)));
      if (miss !== undefined) return bad('LABEL_NOT_ALLOWED', `label ${miss} is not allowed`, { detail: miss });
    }
    if (effect.op === 'removeLabel' && !policy.vocabulary.owned.includes(effect.label)) return bad('LABEL_NOT_ALLOWED', `label ${effect.label} is not owned by the factory`, { detail: effect.label });
    for (const k of ['files', 'paths']) {
      if (effect[k] !== undefined && !Array.isArray(effect[k])) return bad('MALFORMED_RESULT', k + ' must be an array');
    }
    const entries = [...(effect.files ?? []), ...(effect.paths ?? [])];
    if (entries.some((f) => !(typeof f === 'string' || (f && typeof f === 'object' && typeof f.path === 'string')))) {
      return bad('MALFORMED_RESULT', 'files and paths entries must be strings or { path }');
    }
    for (const k of ['path', 'file']) {
      if (effect[k] !== undefined && typeof effect[k] !== 'string') return bad('MALFORMED_RESULT', k + ' must be a string');
    }
    const files = [...entries, effect.path, effect.file].map((f) => (typeof f === 'string' ? f : f?.path)).filter(Boolean);
    const pr = checkPaths(files, policy);
    if (pr.length) return rejected.push({ index, effect, rejection: pr[0] });
    const json = JSON.stringify(effect);
    const hop = effect.op === 'comment' ? hopOf(effect.body) : null;
    if (seen.includes(json) || (hop && seenHops.has(hop))) {
      return dropped.push({ index, effect, rejection: reject('DUPLICATE_EFFECT', 'repeated effect or hop marker') });
    }
    seen.push(json);
    if (hop) seenHops.add(hop);
    kept.push(effect);
  });
  // Atomic (C14): any rejection withholds the whole plan, the valid effects included.
  const withheld = rejected.length > 0;
  return { kept: withheld ? [] : kept, rejected, dropped, withheld };
}

// The modes in which each command class may run (§ C12). Local runs in every mode.
const CLASS_MODES = { triage: ['shadow', 'triage', 'pilot'], pilot: ['pilot'] };

/** The § C12 class of a command: `apply --dry-run` is local, and a name in no class is null (refused). */
function commandClass(command, policy, argv) {
  if (policy.commands.denied.includes(command)) return 'denied';
  if (policy.commands.local.includes(command) || (command === 'apply' && argv?.['dry-run'] === true)) return 'local';
  return ['triage', 'pilot'].find((c) => policy.commands[c].includes(command)) ?? null;
}

/**
 * enforceEntry (§ C12): { proceed: true } or { proceed: false, rejection } for a command name. The order is
 * fixed: denied, then local, then mode off, paused, and the class's modes. `argv` is the parsed arguments.
 */
export function enforceEntry(command, policy, argv) {
  const cls = commandClass(command, policy, argv);
  if (cls === 'denied') return { proceed: false, rejection: reject('UNSUPPORTED_COMMAND', `${command} is denied by policy`) };
  if (cls === null) return { proceed: false, rejection: reject('UNSUPPORTED_COMMAND', `${command} is in no command class`) };
  if (cls === 'local') return { proceed: true };
  if (policy.mode === 'off') return { proceed: false, rejection: reject('MODE_OFF', policy.offReason ?? 'factory mode is off') };
  if (policy.paused) return { proceed: false, rejection: reject('PAUSED', 'factory is paused') };
  if (!CLASS_MODES[cls].includes(policy.mode)) {
    return { proceed: false, rejection: reject('UNSUPPORTED_COMMAND', `${command} is ${cls}-only; the factory is in ${policy.mode} mode`) };
  }
  return { proceed: true };
}
