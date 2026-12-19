// Failure fingerprints: the same failure, diagnosed once.
//
// A fingerprint is the SHA-256 of canonical JSON over: the check (stage and job), the failed tests, the first
// error of each failed test (normalized), the runtime files the PR changed (each with its blob SHA), and the
// dependency state. Timestamps, run ids, workspace paths, GUIDs, hex addresses and SHAs in a log do not change
// it. Docs-only pushes do not change it, because only PERF_PATHS files count. Pure: no I/O.

import { createHash } from 'node:crypto';
import { PERF_PATHS } from './config.mjs';

/** The hidden marker on a build-doctor diagnosis: the fingerprint it was made for, the run and the head SHA. */
export const FAILURE_MARKER_RE = /<!--\s*cimmeria-factory:failure\s+fp=([0-9a-f]{64})\s+run=(\S*)\s+head=(\S*)\s*-->/g;
export const failureMarker = ({ fingerprint, run, head }) => `<!-- cimmeria-factory:failure fp=${fingerprint} run=${String(run ?? '')} head=${String(head ?? '')} -->`;

/** Every failure marker in a body, in order. Callers pass bot-authored bodies only. */
export function parseFailureMarkers(body) {
  return [...String(body ?? '').matchAll(FAILURE_MARKER_RE)].map((m) => ({ fingerprint: m[1], run: m[2], head: m[3] }));
}

/**
 * The diagnoses on a PR, newest first: each factory-signed failure marker with the comment that carries it. A
 * marker in a comment by anyone else is ignored (anyone can type one).
 */
export function diagnosesOf(comments = [], bot) {
  return comments
    .filter((c) => (c.author ?? c.user?.login) === bot)
    .flatMap((c) => parseFailureMarkers(c.body).map((m) => ({ ...m, commentId: c.id ?? null })))
    .reverse();
}

const MAP_DEFECT = /MAP DEFECT/;

/**
 * One error line, with the noise that changes between runs replaced by placeholders. Numbers are kept only on
 * `MAP DEFECT` lines (asserted values such as `PlayerStart Z 100.0 vs hover 105.0`); everywhere else they are noise.
 */
export function normalizeError(line) {
  const keepNumbers = MAP_DEFECT.test(String(line ?? ''));
  let s = String(line ?? '')
    .replace(/\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}(?:[.,]\d+)?Z?/g, '<time>')
    .replace(/\[\d{1,2}:\d{2}:\d{2}(?:[.,]\d+)?\]/g, '<time>')
    .replace(/\b\d{1,2}:\d{2}:\d{2}(?:[.,]\d+)?\b/g, '<time>')
    .replace(/[A-Za-z]:[\\/][^\s'"`)]*/g, '<path>')
    .replace(/\/(?:home|github|runner|work|opt|tmp|var|Users|mnt)\/[^\s'"`)]*/g, '<path>')
    .replace(/\b[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}\b/g, '<guid>')
    .replace(/\b0x[0-9a-fA-F]+\b/g, '<addr>')
    .replace(/\b[0-9a-f]{40}\b/g, '<sha>')
    .replace(/\brun[ _-]?(?:id|number)?[=: #]+\d+\b/gi, '<run>')
    .replace(/\b(?:took|duration|in|elapsed)\s*[:=]?\s*\d+(?:\.\d+)?\s*(?:ms|s|sec|seconds)?\b/gi, '<dur>');
  if (!keepNumbers) s = s.replace(/\d+(?:\.\d+)?(?:e[+-]?\d+)?/gi, '<n>');
  return s.replace(/\s+/g, ' ').trim();
}

/**
 * Parse the log tail of an Unreal automation run. Returns the failed tests (`Result={Fail}` with `Path={…}`) and
 * the first error line before each, so one failure is one entry. Lines that do not parse are ignored.
 */
export function parseFailures(logTail) {
  const failures = [];
  let firstError = null;
  for (const raw of String(logTail ?? '').split(/\r?\n/)) {
    const line = raw;
    if (/Result=\{Fail\}/.test(line)) {
      const path = /Path=\{([^}]+)\}/.exec(line)?.[1];
      if (path) failures.push({ test: path.trim(), error: firstError ? normalizeError(firstError) : '' });
      firstError = null;
      continue;
    }
    if (firstError === null && /\bError\b|MAP DEFECT|Assertion|Expected|Test Failed/i.test(line)) firstError = line;
  }
  return failures;
}

const ERROR_LINE = /error|not ok|fail/i;
const FALLBACK_ERRORS = 3;

/**
 * The first error lines of a log tail, normalized, for a failure no Unreal test line names (a harness failure, a
 * compile error). Without them two different failures would hash the same. Only the first few distinct lines
 * count, so a run's closing summary does not change the fingerprint.
 */
export function firstErrorLines(logTail, max = FALLBACK_ERRORS) {
  const out = [];
  for (const raw of String(logTail ?? '').split(/\r?\n/)) {
    if (!ERROR_LINE.test(raw)) continue;
    const line = normalizeError(raw);
    if (line && !out.includes(line)) out.push(line);
    if (out.length >= max) break;
  }
  return out;
}

/** Which changed files can change this check: the frame-time paths (PERF_PATHS), each with its blob SHA. */
export function relevantFiles(changed = []) {
  return changed
    .filter((f) => PERF_PATHS.some((re) => re.test(f.path)))
    .map((f) => ({ path: f.path, sha: String(f.sha ?? '') }))
    .sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
}

/** The dependency state a fingerprint carries: `none`, or the kind and what it awaits. */
export function dependencyKey(dependency) {
  if (!dependency?.kind) return 'none';
  return { kind: dependency.kind, awaits: [...(dependency.assets ?? [])].map(String).sort(), revision: dependency.revision ?? null };
}

/** Canonical JSON: object keys sorted at every depth, so the same content always serializes the same way. */
export function canonicalJson(value) {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  if (value && typeof value === 'object') return `{${Object.keys(value).sort().map((k) => `${JSON.stringify(k)}:${canonicalJson(value[k])}`).join(',')}}`;
  return JSON.stringify(value ?? null);
}

/**
 * The fingerprint. Inputs: `check` (e.g. `unreal / Automation tests`), `firstStep` (used when no test parses),
 * `logTail`, `changed` ([{path, sha}] for the PR's changed paths), `dependency` (see dependencyKey).
 * Failed tests are sorted, so the order in the log does not matter. When no test parses, the first error lines of the
 * log stand in (firstErrorLines), so a harness or compile failure with different text is a different fingerprint.
 */
export function fingerprint({ check, firstStep = '', logTail = '', changed = [], dependency = null }) {
  const failures = parseFailures(logTail);
  const tests = [...new Set(failures.map((f) => f.test))].sort();
  const parsed = failures.map((f) => ({ test: f.test, error: f.error })).sort((a, b) => (a.test < b.test ? -1 : a.test > b.test ? 1 : a.error < b.error ? -1 : a.error > b.error ? 1 : 0));
  // No test line parsed: the error text stands in for the tests, so different failures of one stage differ.
  const errors = tests.length ? parsed : firstErrorLines(logTail).map((error) => ({ test: '', error }));
  const body = {
    check: String(check ?? ''),
    failed: tests.length ? tests : [String(firstStep ?? '')],
    errors,
    files: relevantFiles(changed),
    dependency: dependencyKey(dependency),
  };
  return createHash('sha256').update(canonicalJson(body), 'utf8').digest('hex');
}
