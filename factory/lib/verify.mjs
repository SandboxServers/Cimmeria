// verify: scripted screenshots and short GIFs on factory pull requests, shown to the human before the ping.
// Pure functions only (no GitHub, no filesystem): routing, the gate, the capture contract and the comment.
// Effects and uploads live in effects.mjs and evidence-gh.mjs.

import { HARNESS_PATHS, ORIGINALITY_PATHS, STATUS, VERIFY_PATHS, EVIDENCE } from './config.mjs';
import { useStartComment, finishedBody } from './progress.mjs';

/** The hidden marker the evidence comment carries; the ready check finds the comment by it. */
export const evidenceMarker = (pr, sha) => `<!-- cimmeria-factory:evidence pr=${pr} sha=${sha} -->`;

/** What every evidence comment of one PR starts with, whatever commit it currently shows. */
export const evidencePrefix = (pr) => `<!-- cimmeria-factory:evidence pr=${Number(pr)} sha=`;

/**
 * The PR's one evidence comment: the newest that carries the PR's evidence marker, or null. A new head edits
 * this comment in place rather than posting another, so a PR has one evidence comment, whatever its commits.
 */
export function findEvidenceComment(comments = [], pr) {
  const prefix = evidencePrefix(pr);
  return comments.findLast((c) => String(c.body ?? '').includes(prefix)) ?? null;
}

/**
 * Put verify's planned comment where it belongs. With no evidence comment yet, the run's start comment becomes
 * the evidence comment (useStartComment). With one, the evidence comment is replaced in place with this commit's
 * evidence, so the older commit's image links are gone rather than left to break, and the run's own start
 * comment is removed. Nothing else changes.
 */
export function placeEvidenceComment(effects, { startId = null, existingId = null, number, agent = 'verify', runUrl } = {}) {
  const i = effects.findIndex((e) => e.op === 'comment' && e.issue === number);
  if (i < 0 || existingId == null) return useStartComment(effects, startId, number, agent, runUrl);
  const out = effects.map((e, k) => (k === i ? { op: 'updateComment', id: existingId, body: e.body } : e));
  if (startId == null || startId === existingId) return out;
  // The start comment says where the result went, then goes: a failed delete leaves that sentence, not "started".
  return [
    { op: 'updateComment', id: startId, body: finishedBody(agent, 'updated the evidence comment', runUrl) },
    { op: 'deleteComment', id: startId },
    ...out,
  ];
}

/** Added to an evidence comment when its PR closes and its images are deleted. Added once. */
export const EVIDENCE_REMOVED_NOTE = 'The evidence images were removed when this pull request closed.';

/** A factory follow-up pull request (tests or a build fix for a human branch). */
export const isFollowUpBranch = (ref) => /^factory\/pr-\d+-/.test(String(ref ?? ''));

const isDocs = (f) => /^docs\//.test(f) || /\.md$/i.test(f);
const isStory = (f) => /^Content\/Data\/Story\//.test(f);
export const capturablePath = (f) => VERIFY_PATHS.some((re) => re.test(f));

/**
 * Why verify skips this pull request, or null when it is capturable. Decided from the file list and the
 * branch, never by a model. An unknown (empty) file list counts as capturable, as perf does.
 * @param {{ files?: string[], branch?: string, pinned: boolean }} p  pinned: the PR closes an issue whose brief is pinned
 */
export function verifySkipReason({ files = [], branch = '', pinned = false }) {
  if (isFollowUpBranch(branch)) return 'factory follow-up PR';
  if (files.length) {
    if (files.every(isDocs)) return 'docs only';
    if (files.every(isStory)) return 'story only';
    if (files.every((f) => HARNESS_PATHS.some((re) => re.test(f)))) return 'harness only';
    if (!files.some(capturablePath)) return 'chore, no runtime change';
  }
  if (!pinned) return 'no acceptance criteria to capture';
  return null;
}

/** A factory:verify status that lets the ready check proceed: a passing or evidence-bearing result, or a stated "No evidence". */
export function verifyStatusOk(state, description = '') {
  return state === 'success' || (state === 'error' && /^No evidence:/.test(description));
}

/**
 * Has everything except verify finished, green, on this commit? Verify is woken only then, so it never
 * captures a commit the reviewers, perf or CI have not passed, and never shares the GPU with perf.
 * @param {{ statuses: {context:string,state:string}[], files: string[], ci: {conclusion?:string,status?:string}|null, hasTests: boolean }} p
 * @returns {{ green: boolean, waiting: string[] }}
 */
export function verifyGreen({ statuses = [], files = [], ci = null, hasTests = false }) {
  const by = new Map(statuses.map((s) => [s.context, s.state]));
  const waiting = [];
  if (by.get(STATUS.codeReview) !== 'success') waiting.push(`${STATUS.codeReview} (${by.get(STATUS.codeReview) ?? 'not set'})`);
  if (by.get(STATUS.perf) !== 'success') waiting.push(`${STATUS.perf} (${by.get(STATUS.perf) ?? 'not set'})`);
  if (files.some((f) => ORIGINALITY_PATHS.some((re) => re.test(f))) && by.get(STATUS.originality) !== 'success') waiting.push(`${STATUS.originality} (${by.get(STATUS.originality) ?? 'not set'})`);
  if (!ci) waiting.push('Factory CI (no run for this commit)');
  else if (ci.conclusion !== 'success') waiting.push(`Factory CI (${ci.conclusion ?? ci.status ?? 'not finished'})`);
  if (!hasTests) waiting.push('test-engineer (not applied yet)');
  return { green: waiting.length === 0, waiting };
}

/**
 * The acceptance criteria of a design brief: the top-level `- [ ]` items under `### Acceptance criteria`.
 * Nested bullets are detail, not criteria.
 */
export function parseCriteria(briefBody = '') {
  const m = /^### Acceptance criteria[ \t]*$([\s\S]*?)(?=^#{1,3} |(?![\s\S]))/m.exec(String(briefBody));
  if (!m) return [];
  return m[1].split('\n').map((l) => /^- \[[ xX]\] (.+)$/.exec(l)?.[1].trim()).filter(Boolean);
}

/** The asset name the factory gives an evidence file: pr-<n>-<sha12>-<name>.<ext>. */
export const assetName = (pr, sha, stem, ext) => `pr-${pr}-${String(sha).slice(0, 12)}-${stem}.${ext}`;

export const NAME_RE = /^[a-z0-9-]{1,40}$/;

/**
 * Check the capture script contract (out/verify/capture.json). Shape and limits only: the factory reads
 * this file, the editor runs it. Returns a list of problems, empty when it is valid.
 */
export function validateCapture(c) {
  const errs = [];
  const obj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
  if (!obj(c)) return ['capture must be a JSON object'];
  if (typeof c.map !== 'string' || !/^\/Game\/[A-Za-z0-9_/]{1,180}$/.test(c.map)) errs.push('map must be a /Game/ path');
  if (!Number.isInteger(c.seed) || c.seed < 0 || c.seed > 2147483647) errs.push('seed must be an integer from 0 to 2147483647');
  if (c.fixed_fps !== 60) errs.push('fixed_fps must be 60');
  if (c.resolution !== '1280x720') errs.push('resolution must be 1280x720');
  const inputs = c.inputs ?? [];
  if (!Array.isArray(inputs) || inputs.length > 2000) errs.push('inputs must be a list of at most 2000 entries');
  else inputs.forEach((i, k) => {
    if (!obj(i) || !Number.isInteger(i.frame) || i.frame < 0 || i.frame > 1000000) errs.push(`inputs[${k}].frame must be a whole frame number`);
    if (!obj(i) || typeof i.action !== 'string' || !/^[A-Za-z0-9_.]{1,40}$/.test(i.action)) errs.push(`inputs[${k}].action must be a short name`);
  });
  const shots = c.shots;
  if (!Array.isArray(shots) || shots.length < 1 || shots.length > 24) errs.push('shots must be a list of 1 to 24 entries');
  const names = new Set();
  const named = (kind, x, k) => {
    if (!obj(x) || !NAME_RE.test(String(x.name ?? ''))) { errs.push(`${kind}[${k}].name must match [a-z0-9-], at most 40 characters`); return; }
    if (names.has(x.name)) errs.push(`${kind}[${k}].name "${x.name}" is used twice`);
    names.add(x.name);
    if (typeof x.criterion !== 'string' || !x.criterion || x.criterion.length > 400) errs.push(`${kind}[${k}].criterion is required (at most 400 characters)`);
  };
  (Array.isArray(shots) ? shots : []).forEach((s, k) => {
    named('shots', s, k);
    const frame = Number.isInteger(s?.at_frame);
    const event = typeof s?.at_event === 'string' && /^[a-z0-9_.-]{1,40}$/.test(s.at_event);
    if (frame === event) errs.push(`shots[${k}] needs exactly one of at_frame (a whole number) or at_event`);
    if (frame && (s.at_frame < 0 || s.at_frame > 1000000)) errs.push(`shots[${k}].at_frame is out of range`);
  });
  const clips = c.clips ?? [];
  if (!Array.isArray(clips) || clips.length > 2) errs.push('clips must be a list of at most 2 entries');
  else clips.forEach((cl, k) => {
    named('clips', cl, k);
    if (!Number.isInteger(cl?.from_frame) || !Number.isInteger(cl?.to_frame) || cl.from_frame < 0 || cl.to_frame <= cl.from_frame) errs.push(`clips[${k}] needs from_frame < to_frame`);
    // At most 8 seconds at the simulation's 60 fps.
    else if (cl.to_frame - cl.from_frame > EVIDENCE.gifSeconds * 60) errs.push(`clips[${k}] is longer than ${EVIDENCE.gifSeconds} seconds`);
  });
  return errs;
}

/**
 * Two runs of one capture (same seed, same inputs, same runner) are the same run when every shot's sim
 * state hash matches. Screenshots are compared by the tolerance in docs/factory.md, not here.
 * @returns {{ same: boolean, differing: string[] }}
 */
export function sameSimState(a = [], b = []) {
  const ha = new Map(a.map((s) => [s.shot, s.hash]));
  const hb = new Map(b.map((s) => [s.shot, s.hash]));
  const names = new Set([...ha.keys(), ...hb.keys()]);
  const differing = [...names].filter((n) => ha.get(n) !== hb.get(n));
  return { same: differing.length === 0 && names.size > 0, differing };
}

const ICON = { matched: '✅', not_matched: '⚠️', not_capturable: '➖' };

/**
 * The evidence comment body (before signing): one line per acceptance criterion, the images, the drops,
 * and the seed and head. `uploaded` are the files apply published; `dropped` the ones it refused.
 */
export function evidenceBody({ result, uploaded = [], dropped = [], sha, briefCriteria = [] }) {
  const crit = [...(result.criteria ?? [])];
  // A brief criterion the capture did not report is said so, not silently left out.
  for (const c of briefCriteria) if (!crit.some((x) => x.criterion === c)) crit.push({ criterion: c, verdict: 'not_capturable', shows: '', reason: 'the capture script reported nothing for this criterion' });
  const lines = crit.map((c) => {
    if (c.verdict === 'not_capturable') return `- ${ICON.not_capturable} ${c.criterion} — not capturable: ${c.reason ?? c.shows ?? 'no reason given'}`;
    if (c.verdict === 'not_matched') return `- ${ICON.not_matched} ${c.criterion} — ${c.shows}${c.reason ? ` (did not match: ${c.reason})` : ''}`;
    return `- ${ICON.matched} ${c.criterion} — ${c.shows}`;
  });
  const images = uploaded.map((u) => `**${u.stem}**${u.criterion ? ` · ${u.criterion}` : ''}\n\n![${u.stem}](${u.url})`);
  const drop = dropped.length ? `\n\nNot published (over a limit or invalid), ${dropped.length} file(s): ${dropped.map((d) => `\`${d.name}\` (${d.reason})`).join('; ')}.` : '';
  const sim = (result.sim_state ?? []).length ? `\n\n<sub>Sim-state hashes: ${result.sim_state.map((s) => `${s.shot} ${String(s.hash).slice(0, 12)}`).join(', ')}</sub>` : '';
  return [
    `## Evidence for \`${String(sha).slice(0, 12)}\``,
    `Captured on \`${result.map}\` at 1280×720, fixed 60 fps, capture seed \`${result.seed}\`.`,
    result.summary_markdown,
    lines.join('\n'),
    images.length ? images.join('\n\n') : '_No images were published for this commit._',
    drop + sim,
    'Evidence supplements the tests; it does not replace them.',
  ].filter((x) => x !== undefined && x !== '').join('\n\n');
}

/** The status line for a captured result: counts per verdict, and how many files were dropped. */
export function evidenceDescription(criteria = [], droppedCount = 0, briefMissing = 0) {
  const n = (v) => criteria.filter((c) => c.verdict === v).length + (v === 'not_capturable' ? briefMissing : 0);
  return `Evidence: ${n('matched')} matched, ${n('not_matched')} not matched, ${n('not_capturable')} not capturable${droppedCount ? `; ${droppedCount} dropped` : ''}`.slice(0, 140);
}

/** Lines of an evidence comment that a human must read before merging (⚠️ rows), for the ready ping. */
export const flaggedLines = (body = '') => String(body).split('\n').filter((l) => l.startsWith('- ⚠️')).map((l) => l.slice(2));

