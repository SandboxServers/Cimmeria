// Incremental review, part 1 (#122): the pure rules. No I/O, no network, no GitHub calls.
// Nothing calls this module yet and INCREMENTAL_REVIEW_ENABLED is false, so every review round is a full review.
// Part 2 wires the run (cmdRun), the apply-side record write, thread closing and the needs_full_review hop.
// Design and trigger list: docs/factory.md#incremental-review.

import { createHash, randomBytes } from 'node:crypto';
import {
  INCREMENTAL_AUDIT_RATE,
  INCREMENTAL_LIMITS,
  INCREMENTAL_REVIEW_ENABLED,
  INCREMENTAL_THRESHOLDS,
  MAX_HOPS,
  REVIEW_BOUNDARY_PATHS,
} from './config.mjs';
import { validate } from './validate.mjs';
import { nextHop } from './hop.mjs';
import { DUPLICATE_LINE_WINDOW, fence, fingerprint, isFactoryLogin } from './threads.mjs';

export const RECORD_VERSION = 1;
/** Largest encoded record marker. Above this the builder returns no marker and the caller falls back to a full review. */
export const RECORD_MAX_CHARS = 50000;
/** The durable record: a hidden marker on the PR's own bot comment, base64url JSON. Only the factory's bot writes it. */
export const RECORD_MARKER_RE = /<!--\s*cimmeria-factory:review-round\s+v=1\s+data=([A-Za-z0-9_-]+)\s*-->/g;
const ANY_RECORD_MARKER_RE = /<!--\s*cimmeria-factory:review-round\b[^>]*-->/;

/** Every reason a round is a full review (or an untrusted record). `reviewer-request` comes from the reviewer's result. */
export const TRIGGERS = [
  'no-record',
  'untrusted-record',
  'contract-changed',
  'boundary',
  'new-module',
  'size',
  'reviewer-request',
];

const sha = (text) => createHash('sha256').update(text).digest('hex');
const short = (text) => sha(text).slice(0, 16);
const cap = (text, n) => {
  const s = String(text ?? '');
  return s.length > n ? `${s.slice(0, Math.max(0, n - 1))}…` : s;
};

export const RECORD_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['v', 'pr', 'head', 'mode', 'verdict', 'summary', 'contract', 'comments', 'areas', 'pins', 'diff', 'digests', 'baseline', 'at'],
  properties: {
    v: { type: 'integer', enum: [RECORD_VERSION] },
    pr: { type: 'integer', minimum: 1 },
    head: { type: 'string', pattern: '^[0-9a-f]{40}$' },
    mode: { type: 'string', enum: ['full', 'incremental'] },
    verdict: { type: 'string', enum: ['pass', 'changes'] },
    summary: { type: 'string', maxLength: 2000 },
    contract: {
      type: 'array',
      maxItems: 40,
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['rule', 'source', 'carried'],
        properties: {
          rule: { type: 'string', maxLength: 400 },
          source: { type: 'string', maxLength: 200 },
          carried: { type: 'boolean' },
        },
      },
    },
    comments: {
      type: 'array',
      maxItems: 30,
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['path', 'line', 'severity', 'lenses', 'thread', 'body'],
        properties: {
          path: { type: 'string' },
          line: { type: 'integer', minimum: 0 },
          severity: { type: 'string', enum: ['blocking', 'nit'] },
          lenses: { type: 'array', items: { type: 'string' } },
          thread: { type: ['string', 'null'] },
          body: { type: 'string', maxLength: 1500 },
        },
      },
    },
    areas: { type: 'array', items: { type: 'string' }, uniqueItems: true },
    pins: {
      type: 'object',
      additionalProperties: false,
      required: ['brief', 'plan', 'amendments'],
      properties: {
        brief: { type: ['string', 'null'] },
        plan: { type: ['string', 'null'] },
        amendments: { type: 'array', items: { type: 'array', minItems: 2, maxItems: 2, items: { type: 'string' } } },
      },
    },
    diff: {
      type: 'object',
      additionalProperties: false,
      required: ['files', 'lines'],
      properties: { files: { type: 'integer', minimum: 0 }, lines: { type: 'integer', minimum: 0 } },
    },
    // path -> [digest16, changed lines]; checked by digestsValid (the schema subset has no map type).
    digests: { type: 'object' },
    baseline: {
      type: 'object',
      additionalProperties: false,
      required: ['sha', 'files', 'lines', 'digests', 'pins'],
      properties: {
        sha: { type: 'string', pattern: '^[0-9a-f]{40}$' },
        files: { type: 'integer', minimum: 0 },
        lines: { type: 'integer', minimum: 0 },
        digests: { type: 'object' },
        pins: { type: 'object' },
      },
    },
    at: { type: 'string', maxLength: 40 },
  },
};

// ---------- pins ----------

/** Pins in the record's shape: brief and plan hashes (or null) and amendments as [id, hash] pairs sorted by id. */
export function normalizePins(pins = {}) {
  const amendments = [...(pins?.amendments ?? [])]
    .map(([id, hash]) => [String(id), String(hash)])
    .sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
  return { brief: pins?.brief ?? null, plan: pins?.plan ?? null, amendments };
}

/** What changed between two normalized pin sets. Empty when the contract is the same. */
export function contractChanges(before, after) {
  const out = [];
  if (before.brief !== after.brief) out.push('brief pin changed');
  if (before.plan !== after.plan) out.push('plan pin changed');
  const was = new Map(before.amendments);
  const now = new Map(after.amendments);
  for (const [id, hash] of now) {
    if (!was.has(id)) out.push(`amendment ${id} added`);
    else if (was.get(id) !== hash) out.push(`amendment ${id} changed`);
  }
  for (const id of was.keys()) if (!now.has(id)) out.push(`amendment ${id} withdrawn`);
  return out;
}

// ---------- areas and boundary ----------

/** The area a path belongs to: `Source/<Module>`, `Content/<dir>`, else its first two segments. */
export function areaOf(path) {
  const p = String(path).split('/');
  if ((p[0] === 'Source' || p[0] === 'Content') && p.length >= 3) return `${p[0]}/${p[1]}`;
  return p.length <= 2 ? p.join('/') : p.slice(0, 2).join('/');
}

export const areasOf = (paths) => [...new Set(paths.map(areaOf))].sort();

// A glob to a RegExp: a double star spans slashes (and a double star with a trailing slash may match nothing); a single star stays inside one segment.
export function globToRegExp(glob) {
  let re = '';
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i];
    if (c === '*' && glob[i + 1] === '*') {
      i++;
      if (glob[i + 1] === '/') {
        i++;
        re += '(?:.*/)?';
      } else {
        re += '.*';
      }
    } else if (c === '*') {
      re += '[^/]*';
    } else {
      re += c.replace(/[.+?^${}()|[\]\\]/g, '\\$&');
    }
  }
  return new RegExp(`^${re}$`);
}

export function matchesBoundary(path, globs = REVIEW_BOUNDARY_PATHS) {
  return globs.some((g) => globToRegExp(g).test(path));
}

// ---------- per-file digests ----------

// GitHub's file `patch` has no ---/+++ headers, but keep the guard for a patch passed with them.
const FILE_HEADER_RE = /^(\+\+\+|---) (a\/|b\/|\/dev\/null)/;

/**
 * The PR's own change lines: every `+` and `-` line, in order. Context lines, `@@` headers and the
 * "\ No newline" marker are left out, so a hunk that only moves (a merge of main shifting it) keeps its digest.
 */
export function changeLines(patch) {
  const out = [];
  for (const line of String(patch ?? '').split('\n')) {
    if (line.startsWith('@@') || line.startsWith('\\')) continue;
    if (FILE_HEADER_RE.test(line)) continue;
    if (line.startsWith('+') || line.startsWith('-')) out.push(line);
  }
  return out;
}

/** path -> [digest16, changed lines] for each PR file. A file without a patch (binary) is keyed by its blob sha. */
export function digestsOf(files = []) {
  const out = {};
  for (const f of files) {
    if (f.patch == null) {
      out[f.path] = [short(`nopatch\n${f.sha ?? ''}\n${f.path}`), 0];
    } else {
      const lines = changeLines(f.patch);
      out[f.path] = [short(lines.join('\n')), lines.length];
    }
  }
  return out;
}

const digestsValid = (map) =>
  map && typeof map === 'object' && !Array.isArray(map) &&
  Object.values(map).every((v) => Array.isArray(v) && v.length === 2 && typeof v[0] === 'string' && Number.isInteger(v[1]) && v[1] >= 0);

/** Paths whose digest differs between two digest maps, including a path on only one side. */
export function changedPaths(recorded = {}, current = {}) {
  const paths = new Set([...Object.keys(recorded), ...Object.keys(current)]);
  return [...paths]
    .filter((p) => recorded[p]?.[0] !== current[p]?.[0])
    .sort();
}

/** The change since the last full review: the paths that differ from the baseline and their line count. */
export function accumulated(baseline, current) {
  const paths = changedPaths(baseline.digests, current);
  let lines = 0;
  for (const p of paths) lines += (current[p] ?? baseline.digests[p])[1];
  return { paths, files: paths.length, lines };
}

// ---------- the record ----------

/** Parse the last valid record marker in a comment body, or null. */
export function parseRecord(text) {
  // A fresh copy: the exported pattern is global, so its lastIndex would otherwise carry between calls.
  const matches = [...String(text ?? '').matchAll(new RegExp(RECORD_MARKER_RE.source, 'g'))];
  if (!matches.length) return null;
  try {
    const value = JSON.parse(Buffer.from(matches.at(-1)[1], 'base64url').toString('utf8'));
    if (validate(RECORD_SCHEMA, value).length) return null;
    if (!digestsValid(value.digests) || !digestsValid(value.baseline.digests)) return null;
    return value;
  } catch {
    return null;
  }
}

/** The marker for a record, or null when it is too large (the caller then runs a full review). Throws on an invalid record. */
export function encodeRecord(record) {
  const errors = validate(RECORD_SCHEMA, record);
  if (errors.length) throw new Error(`review-round record invalid: ${errors[0]}`);
  const data = Buffer.from(JSON.stringify(record), 'utf8').toString('base64url');
  const marker = `<!-- cimmeria-factory:review-round v=1 data=${data} -->`;
  return marker.length > RECORD_MAX_CHARS ? null : marker;
}

/**
 * The record a round leaves behind. A full review resets the baseline (digests, lines, pins); an incremental
 * round keeps it. The areas set is cumulative in both cases.
 */
export function buildRecord({ pr, head, mode, verdict, summary = '', contract = [], comments = [], files = [], pins, previous = null, at = '' }) {
  if (mode !== 'full' && mode !== 'incremental') throw new Error(`bad review mode: ${mode}`);
  if (mode === 'incremental' && !previous) throw new Error('an incremental record needs the previous record');
  const digests = digestsOf(files);
  const lines = Object.values(digests).reduce((n, [, l]) => n + l, 0);
  const areas = [...new Set([...(previous?.areas ?? []), ...areasOf(files.map((f) => f.path))])].sort();
  const normalized = normalizePins(pins);
  const record = {
    v: RECORD_VERSION,
    pr,
    head,
    mode,
    verdict,
    summary: cap(summary, 2000),
    contract: contract.slice(0, 40).map((r) => ({ rule: cap(r.rule, 400), source: cap(r.source, 200), carried: Boolean(r.carried) })),
    comments: comments.slice(0, 30).map((c) => ({
      path: String(c.path),
      line: Number.isInteger(c.line) && c.line >= 0 ? c.line : 0,
      severity: c.severity === 'blocking' ? 'blocking' : 'nit',
      lenses: [...(c.lenses ?? [])].map(String),
      thread: c.thread ?? null,
      body: cap(c.body, 1500),
    })),
    areas,
    pins: normalized,
    diff: { files: files.length, lines },
    digests,
    baseline: mode === 'full'
      ? { sha: head, files: files.length, lines, digests, pins: normalized }
      : previous.baseline,
    at,
  };
  return { record, marker: encodeRecord(record) };
}

/**
 * The newest trustworthy record on a PR. Only the factory's bot writes records: other authors' markers, forged or
 * quoted, are ignored. A bot marker that does not parse (or names another PR) is untrusted if it is newer than
 * the newest valid one, so a corrupt record forces a full review instead of being skipped.
 */
export function readRecord({ comments = [], bot, pr } = {}) {
  let lastValid = -1;
  let lastBad = -1;
  let record = null;
  comments.forEach((c, i) => {
    if (!isFactoryLogin(c.author, bot)) return;
    const body = String(c.body ?? '');
    if (!ANY_RECORD_MARKER_RE.test(body)) return;
    const parsed = parseRecord(body);
    if (parsed && (pr === undefined || parsed.pr === pr)) {
      lastValid = i;
      record = parsed;
    } else {
      lastBad = i;
    }
  });
  if (lastBad > lastValid) return { status: 'untrusted', reason: 'bad-record' };
  if (record) return { status: 'ok', record };
  return { status: 'none' };
}

/**
 * The pins as the record stores them, from the run's pins record ({brief, plan, amendments} with {id, sha256} each,
 * as recorded.mjs's pinsRecord writes them). Keeps only the hashes: a pin is compared by its hash, and the
 * amendments by [id, hash] pairs, the shape normalizePins expects.
 */
export function pinHashes(pinsRecord = {}) {
  const hash = (p) => (p?.sha256 ? String(p.sha256) : null);
  return {
    brief: hash(pinsRecord?.brief),
    plan: hash(pinsRecord?.plan),
    amendments: (pinsRecord?.amendments ?? []).filter((a) => a?.sha256).map((a) => [String(a.id), String(a.sha256)]),
  };
}

/**
 * The id of the bot's newest comment that carries a review-round marker (valid or not), or null. The apply side
 * edits that comment in place, so a PR never gets a second record. Other authors' markers are ignored, as in readRecord.
 */
export function recordCommentId({ comments = [], bot } = {}) {
  let id = null;
  comments.forEach((c) => {
    if (!isFactoryLogin(c.author, bot)) return;
    if (ANY_RECORD_MARKER_RE.test(String(c.body ?? ''))) id = c.id ?? null;
  });
  return id;
}

// ---------- the decision ----------

/**
 * Full or incremental for this round. Any trigger, or any untrusted input, makes it full. With the switch off it is
 * full with no triggers, so today's behaviour is unchanged.
 *
 * `record` is readRecord()'s result. `ancestor` is true only when the record's head is an ancestor of `head`.
 * `auditSample` is auditSampleOf() for this round; an audit is a shadow full review of an incremental round.
 */
export function decideReviewMode({
  enabled = INCREMENTAL_REVIEW_ENABLED,
  record,
  head,
  ancestor,
  threadsReadable = true,
  pins,
  files = [],
  thresholds = INCREMENTAL_THRESHOLDS,
  boundary = REVIEW_BOUNDARY_PATHS,
  auditSample = false,
} = {}) {
  if (!enabled) return { mode: 'full', triggers: [], changed: [], accum: null, audit: false };
  const triggers = [];
  if (!record || record.status === 'none') {
    triggers.push({ trigger: 'no-record', detail: 'no review-round record on the PR' });
  } else if (record.status === 'untrusted') {
    triggers.push({ trigger: 'untrusted-record', detail: record.reason });
  } else {
    if (ancestor === false) triggers.push({ trigger: 'untrusted-record', detail: 'not-ancestor' });
    else if (ancestor !== true) triggers.push({ trigger: 'untrusted-record', detail: 'ancestry-unknown' });
    if (!threadsReadable) triggers.push({ trigger: 'untrusted-record', detail: 'threads-unreadable' });
  }

  const prev = record?.status === 'ok' ? record.record : null;
  const current = digestsOf(files);
  let changed = [];
  let accum = null;
  if (prev) {
    const diffs = contractChanges(prev.pins, normalizePins(pins));
    if (diffs.length) triggers.push({ trigger: 'contract-changed', detail: diffs.join('; ') });

    changed = changedPaths(prev.digests, current);
    const since = accumulated(prev.baseline, current);
    accum = { files: since.files, lines: since.lines };

    const hits = since.paths.filter((p) => matchesBoundary(p, boundary));
    if (hits.length) triggers.push({ trigger: 'boundary', detail: `${hits.length} path(s): ${hits.slice(0, 5).join(', ')}` });

    const newAreas = areasOf(since.paths).filter((a) => !prev.areas.includes(a));
    if (newAreas.length) triggers.push({ trigger: 'new-module', detail: newAreas.join(', ') });

    const { lines: maxLines, files: maxFiles, baselinePercent } = thresholds;
    if (since.lines > maxLines || since.files > maxFiles || since.lines > prev.baseline.lines * baselinePercent) {
      triggers.push({
        trigger: 'size',
        detail: `${since.lines} lines, ${since.files} files since the last full review (baseline ${prev.baseline.lines} lines)`,
      });
    }
  }

  const mode = prev && triggers.length === 0 ? 'incremental' : 'full';
  return { mode, triggers, changed, accum, audit: mode === 'incremental' && auditSample === true };
}

/**
 * The reviewer's request to escalate, as a trigger. Only an incremental round can be escalated; a full round has
 * nothing to escalate to.
 */
export function reviewerEscalation(result, mode) {
  if (mode !== 'incremental') return null;
  const text = typeof result?.needs_full_review === 'string' ? result.needs_full_review.trim() : '';
  return text ? { trigger: 'reviewer-request', detail: text.slice(0, 300) } : null;
}

/** An escalation takes one hop like any other agent step, so it is allowed only while the next hop fits MAX_HOPS. */
export function escalationAllowed(incomingHop) {
  return nextHop(incomingHop) !== null;
}

/** Deterministic per PR and head: the same head is always in or out of the audit sample. */
export function auditSampleOf({ pr, head, rate = INCREMENTAL_AUDIT_RATE }) {
  if (!(rate > 0)) return false;
  if (rate >= 1) return true;
  const bucket = parseInt(sha(`${pr}:${head}`).slice(0, 8), 16) / 2 ** 32;
  return bucket < rate;
}

// ---------- the audit (#165): a shadow full review of a sampled incremental round ----------

/** Most findings and changed paths the review.audit dispatch carries. An incremental round has at most 10 changed files. */
export const MAX_AUDIT_FINDINGS = 90;
export const MAX_AUDIT_PATHS = 100;
/** Most misses one audit keeps in run.json and the ledger. The count is exact; the detail is capped. */
export const MAX_AUDIT_MISSES = 20;

/**
 * The audit rate from a `--audit-rate` value. Missing means the default, silently. A value that is not a number from
 * 0 to 1 means the default and a `notice` the caller logs.
 */
export function parseAuditRate(raw, fallback = INCREMENTAL_AUDIT_RATE) {
  if (raw === undefined) return { rate: fallback, notice: null };
  const text = typeof raw === 'string' ? raw.trim() : '';
  const n = text === '' ? NaN : Number(text);
  if (Number.isFinite(n) && n >= 0 && n <= 1) return { rate: n, notice: null };
  return { rate: fallback, notice: `--audit-rate ${JSON.stringify(raw)} is not a rate from 0 to 1: using the default ${fallback}` };
}

/**
 * Do two findings name the same problem? The duplicate rule of threads.mjs: the same path, a line within the
 * duplicate window, and the same fingerprint or an overlapping lens.
 */
export function sameFinding(a, b) {
  if (a.path !== b.path) return false;
  if (!Number.isInteger(a.line) || !Number.isInteger(b.line) || Math.abs(a.line - b.line) > DUPLICATE_LINE_WINDOW) return false;
  if (a.fingerprint != null && a.fingerprint === b.fingerprint) return true;
  const la = a.lenses ?? [];
  const lb = b.lenses ?? [];
  return !la.length || !lb.length || la.some((l) => lb.includes(l));
}

/**
 * The incremental round's findings, as the audit compares them: its judged comments (docs hints left out) and the
 * open threads it resolved, found by id in the threads it was shown. `judged` is judgeFindings() output, so each
 * carries its final severity; `resolutions` are the result's thread_resolutions; `threads` are the normalised threads.
 */
export function roundFindings({ judged = [], resolutions = [], threads = [] } = {}) {
  const comments = judged
    .filter((c) => c?.tag !== 'docs-hint')
    .map((c) => ({ path: c.path, line: c.line, lenses: c.lenses ?? [], fingerprint: fingerprint(c.path, c.body), severity: c.severity ?? null }));
  const byId = new Map(threads.map((t) => [t.id, t]));
  const resolved = resolutions
    .map((r) => byId.get(r.thread_id))
    .filter(Boolean)
    .map((t) => ({ path: t.path, line: t.line, lenses: t.finding?.lenses ?? [], fingerprint: t.fingerprint ?? null }));
  return [...comments, ...resolved];
}

/**
 * Compares a shadow full review with the incremental round on the same head. A miss is a blocking shadow finding that
 * no incremental finding matches. A nit is counted but is not a miss. `changed` is the incremental round's changed
 * paths: a miss outside them is in an unchanged file, the more serious kind. `shadow` is the judged shadow findings,
 * each with path, line, lenses, fingerprint and severity.
 */
export function compareAudit({ shadow = [], incremental = [], changed = [] } = {}) {
  const inChanged = new Set(changed);
  const misses = shadow
    .filter((f) => f.severity === 'blocking' && !incremental.some((i) => sameFinding(i, f)))
    .map((f) => ({ path: f.path, lens: f.lenses?.[0] ?? null, changed: inChanged.has(f.path), area: areaOf(f.path) }));
  return {
    audit_result: misses.length ? 'miss' : 'agree',
    audit_findings: shadow.length,
    audit_misses: misses.length,
    audit_missed_in_unchanged: misses.filter((m) => !m.changed).length,
    audit_miss_detail: misses.slice(0, MAX_AUDIT_MISSES),
  };
}

/**
 * The review.audit dispatch for a sampled incremental round, or the reason there is none. One shadow per round, one hop,
 * no fix round. A round whose reviewer asked for a full review is not audited: that full review runs instead. The
 * shadow is refused when the next hop would pass MAX_HOPS. Returns { dispatch }, { skip, reason }, or null when the
 * round is not audited at all (not incremental, or not sampled).
 */
export function auditDispatch({ mode, audit, escalated = false, hop, round = 0, subject = {}, runId = null, findings = [], changed = [] } = {}) {
  if (mode !== 'incremental' || audit !== true) return null;
  if (escalated) return { skip: 'escalated', reason: 'the reviewer asked for a full review, which runs instead of the audit' };
  if (!Number.isInteger(hop) || nextHop(hop) === null) return { skip: 'no-hop', reason: `the next hop would pass MAX_HOPS (${MAX_HOPS})` };
  return {
    dispatch: {
      type: 'review.audit',
      payload: {
        pr: subject.number,
        head_ref: subject.headRef,
        head_sha: subject.headSha,
        hop,
        round,
        run_id: runId == null ? null : String(runId),
        changed: changed.slice(0, MAX_AUDIT_PATHS),
        findings: findings.slice(0, MAX_AUDIT_FINDINGS),
      },
    },
  };
}

/** The review fields of a shadow full review: a full review that no decision made (no triggers), and the run it audits. */
export function auditRoundFields(data = {}) {
  return { review_mode: 'full', review_triggers: null, review_changed: null, review_audit: null, review_audit_of: data.run_id ?? null };
}

// ---------- the incremental prompt ----------

// Content cannot close the fence: the tag carries a random nonce, and any "<ctx-" in the text is defanged.
const defang = (text) => String(text ?? '').replace(/<(\/?)(ctx-)/gi, '&lt;$1$2');

/**
 * The incremental prompt body: the previous review, the carried contract rules, the requirements, the changed
 * files' diffs, failing test names and the open threads. Every section is fenced with a nonce tag. Caps apply to
 * the previous comments, carried rules, failing test names and each comment body; the changed-file diffs are not
 * capped (see docs/factory.md#incremental-review).
 */
export function incrementalPackage({
  previous = null,
  requirements = '',
  contract = [],
  changed = [],
  tests = [],
  threads = [],
  nonce = randomBytes(6).toString('hex'),
  limits = INCREMENTAL_LIMITS,
} = {}) {
  const tag = `ctx-${nonce}`;
  const section = (name, body) => `<${tag} section="${name}">\n${defang(body)}\n</${tag}>`;
  const more = (shown, total) => (total > shown ? `\n…${total - shown} more not shown` : '');
  const counts = {};

  const prevComments = previous?.comments ?? [];
  const shownComments = prevComments.slice(0, limits.previousComments);
  counts.previousComments = shownComments.length;
  counts.previousCommentsOmitted = prevComments.length - shownComments.length;
  const prevBody = [
    previous ? `Verdict: ${previous.verdict}\n${cap(previous.summary, 2000)}` : 'No previous review.',
    ...shownComments.map((c) => `- [${c.severity}] ${c.path}:${c.line} (thread ${c.thread ?? 'none'}) ${cap(c.body, limits.commentChars)}`),
  ].join('\n') + more(shownComments.length, prevComments.length);

  const rules = contract.slice(0, limits.contractRules);
  counts.contractRules = rules.length;
  counts.contractRulesOmitted = contract.length - rules.length;
  const rulesBody = rules.map((r) => `- ${cap(r.rule, 400)} (source: ${cap(r.source, 200)}${r.carried ? '; carried' : ''})`).join('\n')
    + more(rules.length, contract.length);

  const names = tests.slice(0, limits.failingTests);
  counts.failingTests = names.length;
  counts.failingTestsOmitted = tests.length - names.length;
  const testsBody = names.map((n) => `- ${cap(n, 300)}`).join('\n') + more(names.length, tests.length);

  counts.changedFiles = changed.length;
  const diffBody = changed.map((f) => `### ${f.path}\n${fence(f.patch ?? '(no patch: binary or too large)', 'diff')}`).join('\n\n');

  counts.openThreads = threads.length;
  const threadBody = threads.map((t) => `- ${t.id} ${t.path}:${t.line}: ${cap(t.body, limits.commentChars)}`).join('\n');

  const parts = [
    section('previous-review', prevBody),
    section('carried-contract', rulesBody || 'none'),
    section('requirements', requirements || 'none'),
    section('changed-files', diffBody || 'none'),
    section('failing-tests', testsBody || 'none'),
    section('open-threads', threadBody || 'none'),
  ];
  return { text: parts.join('\n\n'), counts };
}
