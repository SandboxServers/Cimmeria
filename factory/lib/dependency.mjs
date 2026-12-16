// External dependencies a pull request waits on: a binary asset change that is not yet in the CI Lore workspace.
//
// Two records, both on the PR:
//   - the label `awaiting:lore` (for humans to see and filter, and the switch the factory reads live);
//   - one factory-signed dependency comment with a hidden marker, edited in place. It is the source of truth
//     for what is awaited and who acts. Only a bot's comment counts: anyone can type a marker.
// A label with no bot record is a generic human wait: it suppresses the integrated checks and clears only by
// removing the label. Clearing is a human action (removing the label) or the probe (probeLore), which needs no
// model. Pure: callers pass comments, labels and file reads in.

import { LABELS, DEPENDENCY_KINDS, STATUS, factoryBotLogin } from './config.mjs';
import { isBotComment } from './contract.mjs';

export const DEPENDENCY_MARKER_RE = /<!--\s*cimmeria-factory:dependency\s+b64=([A-Za-z0-9_-]+)\s*-->/g;
const BINARY_RE = /\.(uasset|umap)$/;

/** A dependency record as a hidden marker (base64url JSON, so no field can close the comment early). */
export function dependencyMarker(record) {
  const b64 = Buffer.from(JSON.stringify(record), 'utf8').toString('base64url');
  return `<!-- cimmeria-factory:dependency b64=${b64} -->`;
}

/** Every dependency record in a body, in order. Callers pass bot-authored bodies only. */
export function parseDependencyRecords(body) {
  const out = [];
  for (const m of String(body ?? '').matchAll(DEPENDENCY_MARKER_RE)) {
    try {
      const record = JSON.parse(Buffer.from(m[1], 'base64url').toString('utf8'));
      if (record && typeof record === 'object' && DEPENDENCY_KINDS.includes(record.kind)) out.push(record);
    } catch {
      // A malformed marker is not a record.
    }
  }
  return out;
}

/**
 * The newest dependency record written by a bot. Comments are oldest first. A forged marker in a human's
 * comment is ignored, because only bot-authored comments are read.
 */
export function latestDependencyRecord(comments = [], { bot = factoryBotLogin() } = {}) {
  for (let i = comments.length - 1; i >= 0; i--) {
    const c = comments[i];
    if (!isBotComment(c, bot)) continue;
    const records = parseDependencyRecords(c.body);
    if (records.length) return { ...records[records.length - 1], commentId: c.id ?? null };
  }
  return null;
}

/**
 * The dependency state of a PR. `set` is true only while the awaiting label is on the PR. `generic` is true
 * when the label has no bot record: a human set it, and only the label clears it.
 */
export function dependencyState({ labels = [], comments = [], bot = factoryBotLogin() } = {}) {
  const names = labels.map((l) => (typeof l === 'string' ? l : l?.name));
  if (!names.includes(LABELS.awaitingLore)) return { set: false };
  const record = latestDependencyRecord(comments, { bot });
  if (record && record.status === 'waiting') {
    return { set: true, generic: false, kind: record.kind, waitingFor: record.waiting_for, whoActs: record.who_acts, assets: record.assets ?? [], revision: record.revision ?? null, commentId: record.commentId, head: record.head ?? null, setAt: record.set_at ?? null };
  }
  return { set: true, generic: true, kind: 'generic', waitingFor: 'an action a person has not recorded', whoActs: 'a person', assets: [], revision: null, commentId: null, head: null, setAt: null };
}

/** Whoever acts for a kind. `lore` names the asset submitter; the reviewers are the fallback named by handle. */
export function whoActsFor(kind, { assets = [], reviewers = [] } = {}) {
  const who = reviewers.length ? reviewers.map((r) => `@${r}`).join(' ') : 'the factory reviewers (FACTORY_REVIEWERS is not set)';
  if (kind === 'lore') {
    const list = assets.length ? assets.map((a) => `\`${a}\``).join(', ') : 'the changed binary assets';
    return { waitingFor: `Lore: ${list} must reach the CI workspace`, whoActs: `${who} — a human submits ${list} to Lore from the editor, updates \`lore-manifest.json\`, and syncs the CI workspace` };
  }
  return { waitingFor: `${kind}`, whoActs: who };
}

/** The one-line status text, for `factory/unreal` and the PR comment. Keep it under 140 characters for GitHub. */
export function waitingText(state, issue) {
  const what = state.kind === 'lore' ? 'Lore' : (state.waitingFor ?? 'a dependency');
  const text = `Waiting on ${what}: ${state.waitingFor}; a human acts (#${issue})`;
  return text.length > 140 ? `${text.slice(0, 137)}...` : text;
}

/** The body of the dependency comment: what is awaited, who acts, the clearing rule, and the record. */
export function dependencyBody(record) {
  const lines = [
    '## Waiting on an external dependency',
    '',
    `**Waiting for:** ${record.waiting_for}`,
    `**Who acts:** ${record.who_acts}`,
    '',
    record.kind === 'lore'
      ? 'Integrated Unreal checks (compile, automation tests) are held until this clears. Source-only checks still run. This clears when the submitted assets are in the CI workspace at the revision recorded in `lore-manifest.json` (the factory checks), or when a person removes the `awaiting:lore` label.'
      : 'Integrated Unreal checks are held until this clears. A person clears it by removing the `awaiting:lore` label.',
    '',
    `<sub>Set ${record.set_at} at \`${String(record.head ?? '').slice(0, 12)}\`. The factory edits this comment in place.</sub>`,
  ];
  return `${lines.join('\n')}\n\n${dependencyMarker(record)}`;
}

/** A record for a new wait. `status` is `waiting` until cleared. */
export function newRecord({ kind, waitingFor, whoActs, assets = [], head, setAt = new Date().toISOString(), revision = null }) {
  return { kind, waiting_for: waitingFor, who_acts: whoActs, assets: [...assets], head: head ?? null, set_at: setAt, status: 'waiting', revision };
}

/**
 * Effects that record a wait on a PR: the label, the dependency comment (edited in place when one exists), and
 * the `factory/unreal` pending status on the head commit. Returned as effect ops for github.mjs.
 */
export function setDependencyEffects({ issue, record, existingCommentId = null, headSha = null, runUrl }) {
  const fx = [{ op: 'addLabels', issue, labels: [LABELS.awaitingLore] }];
  const body = dependencyBody(record);
  if (existingCommentId) fx.push({ op: 'updateComment', id: existingCommentId, body });
  else fx.push({ op: 'comment', issue, body });
  if (headSha) fx.push({ op: 'status', sha: headSha, context: STATUS.unreal, state: 'pending', description: waitingText({ kind: record.kind, waitingFor: record.waiting_for }, issue), targetUrl: runUrl });
  return fx;
}

/**
 * Effects that clear a wait: the label is removed and the record is edited to `cleared` with a note.
 * The `factory/unreal` status is never set to success here. Only a real integrated run sets it (see
 * `unreal.reported`). When a person removed the label, no run has happened yet, so `pendingDescription`
 * keeps the status pending and says a re-run is needed. A probe clear passes none: the run that probed it
 * reports its own result.
 */
export function clearDependencyEffects({ issue, state, note, headSha = null, runUrl, pendingDescription = null }) {
  // The record is marked cleared first, then the label goes. The label's removal is what the unlabeled event answers;
  // by then the record already reads cleared, so that event cannot take the human-clear path and overwrite the run.
  const fx = [];
  if (state.commentId) {
    const record = { kind: state.kind, waiting_for: state.waitingFor, who_acts: state.whoActs, assets: state.assets, head: state.head, set_at: state.setAt, status: 'cleared', revision: state.revision, cleared_note: String(note ?? '').slice(0, 300) };
    fx.push({ op: 'updateComment', id: state.commentId, body: `## Dependency cleared\n\n${note}\n\n${dependencyMarker(record)}` });
  }
  fx.push({ op: 'removeLabel', issue, label: LABELS.awaitingLore });
  if (headSha && pendingDescription) fx.push({ op: 'status', sha: headSha, context: STATUS.unreal, state: 'pending', description: String(pendingDescription).slice(0, 140), targetUrl: runUrl });
  return fx;
}

/**
 * The `factory/unreal` status a reported integrated stage sets on its head commit. `waiting` is pending with
 * the wait's text; `passed` and `failed` are the real run's result. `none` (skipped, cancelled) sets nothing.
 */
export function unrealStatusFor({ outcome, issue, waitingFor = '', headSha, runUrl }) {
  const pick = {
    waiting: { state: 'pending', description: waitingText({ kind: 'lore', waitingFor }, issue) },
    passed: { state: 'success', description: 'Integrated Unreal checks passed on this commit' },
    failed: { state: 'failure', description: 'Integrated Unreal checks failed; the build doctor may diagnose it' },
  }[outcome];
  if (!pick || !headSha) return null;
  return { op: 'status', sha: headSha, context: STATUS.unreal, state: pick.state, description: pick.description.slice(0, 140), targetUrl: runUrl };
}

/** Binary assets (.uasset/.umap) among changed paths. */
export const binaryAssets = (paths = []) => paths.filter((p) => BINARY_RE.test(p));

/**
 * The stale rule: a dependency with no binary asset left in the PR no longer waits on anything. Returns the
 * note to clear with, or null when the wait still holds.
 */
export function staleNote(state, changedPaths = []) {
  if (!state.set || state.generic) return null;
  if (binaryAssets(changedPaths).length) return null;
  return `No binary asset in this pull request any more, so nothing is awaited in Lore. Cleared by the factory.`;
}

/**
 * The probe: clears a Lore wait when every changed manifest asset is in the CI workspace at its recorded
 * revision and its file's SHA-256 equals the manifest's. Pure: the caller reads the workspace (`readFile`
 * returns a Buffer or null) and says whether a revision is present (`revisionPresent`). It never clears on a
 * missing file, a differing hash, or a revision it cannot confirm.
 *
 * @returns {{ clear: boolean, reason: string, missing: string[] }}
 */
export function probeLore({ manifest, changedPaths = [], readFile, sha256, revisionPresent }) {
  const changed = new Set(binaryAssets(changedPaths));
  const entries = (manifest?.assets ?? []).filter((a) => changed.has(a.path));
  if (!changed.size) return { clear: false, reason: 'no binary asset changed in this pull request', missing: [] };
  if (!entries.length) return { clear: false, reason: 'changed binary assets are not listed in lore-manifest.json', missing: [...changed] };
  const missing = [];
  for (const a of entries) {
    const bytes = readFile(a.path);
    if (!bytes) { missing.push(`${a.path} (not in the CI workspace)`); continue; }
    if (sha256(bytes) !== a.sha256) { missing.push(`${a.path} (workspace copy differs from the manifest)`); continue; }
    if (!revisionPresent(a.lore_revision)) missing.push(`${a.path} (revision ${String(a.lore_revision).slice(0, 12)} not confirmed in the workspace)`);
  }
  if (missing.length) return { clear: false, reason: `still awaiting: ${missing.join('; ')}`, missing };
  return { clear: true, reason: `all ${entries.length} asset(s) match lore-manifest.json`, missing: [] };
}
