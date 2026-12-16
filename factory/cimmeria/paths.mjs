// Path policy for factory changes (C15, FR-36, D-FR27): positive allowlists per triage kind, factory-control files and
// owner-gated crates refused, the file-mode and link rules, and the evidence each path class needs before a pull
// request is ready. The rules live in paths.json; this file only applies them.

import { readFileSync } from 'node:fs';
import { posix } from 'node:path';
import { globToRegExp } from '../lib/review-round.mjs';

// readFileSync, not a JSON import attribute: the attribute form is not stable on every Node we run.
/** PATHS: the parsed paths.json (control, ownerGated, allow and evidence). */
export const PATHS = JSON.parse(readFileSync(new URL('./paths.json', import.meta.url), 'utf8'));

const reject = (code, reason, extra = {}) => ({ code, reason, ...extra });
const refuse = (reason, detail) => reject('PROHIBITED_PATH', reason, { detail });
const REGULAR_MODES = ['100644', '100755'];

/**
 * parseRawDiff: the records of `git diff --raw -M -z` as [{ status, src, dst, oldMode, newMode }]. A rename or copy
 * (status R or C) carries a second path, which is the dst.
 */
export function parseRawDiff(text) {
  const parts = String(text).split('\0');
  const out = [];
  for (let i = 0; i < parts.length; i++) {
    if (!parts[i].startsWith(':')) continue;
    const [oldMode, newMode, , , status] = parts[i].slice(1).split(' ');
    const src = parts[++i] ?? '';
    const dst = /^[RC]/.test(status) ? (parts[++i] ?? '') : src;
    out.push({ status, src, dst, oldMode, newMode });
  }
  return out;
}

/** fileEntries: plain file names as in-place modifications (the view checkPaths takes; no mode change). */
export const fileEntries = (files) => files.map((f) => ({ status: 'M', src: f, dst: f, oldMode: '100644', newMode: '100644' }));

/**
 * scopeFor: the approved path scope of a triage kind, `{ kind, allow }` with `allow` a sorted copy of paths.allow[kind],
 * or null when the kind has no allow entry. It reads only its arguments, so the same inputs give a deep-equal result.
 */
export function scopeFor(kind, paths = PATHS) {
  if (!Object.hasOwn(paths.allow, kind)) return null;
  return { kind, allow: [...paths.allow[kind]].sort() };
}

/** repoPath: the normalised repo-relative form of a path, or null when it is absolute, escapes the repo or is not a path. */
function repoPath(raw) {
  let path = String(raw).replace(/\\/g, '/');
  const absolute = path.startsWith('/');
  while (/^(\.\/|\/)/.test(path)) path = path.replace(/^(\.\/|\/)/, '');
  path = posix.normalize(path);
  const bad = absolute || path.split('/').includes('..') || /[\u0000:]/.test(path) || path.split('/').some((c) => c !== '.' && /[. ]$/.test(c));
  return bad ? null : path;
}

/** modeRefused: a symlink, a submodule, or a change between the two regular file modes. */
const modeRefused = (e) => {
  const links = [e.oldMode, e.newMode].some((m) => m === '120000' || m === '160000');
  return links || (REGULAR_MODES.includes(e.oldMode) && REGULAR_MODES.includes(e.newMode) && e.oldMode !== e.newMode);
};

/**
 * checkChange: the PROHIBITED_PATH rejections for a change's entries (both src and dst are tested), or one
 * INCOMPLETE_PACKET when the kind has no allow entry. kind null skips the allowlist (the checkPaths view). The policy
 * argument keeps the § C15 signature; the path rules read only `paths`.
 */
export function checkChange(entries, policy, paths = PATHS, kind = null) {
  if (kind !== null && !Object.hasOwn(paths.allow, kind)) return [reject('INCOMPLETE_PACKET', `no allowed paths for kind ${kind}`)];
  const allow = kind === null ? null : paths.allow[kind];
  const control = paths.control.map((p) => new RegExp(p, 'i'));
  const gated = paths.ownerGated.map((p) => new RegExp(p, 'i'));
  const out = [];
  for (const e of entries) {
    if (modeRefused(e)) out.push(refuse(`${e.src} changes to file mode ${e.newMode}`, e.src));
    for (const raw of new Set([e.src, e.dst])) {
      const path = repoPath(raw);
      if (path === null) out.push(refuse(`${raw} escapes the repo or is not repo-relative`, raw));
      else if (control.some((re) => re.test(path))) out.push(refuse(`${path} is a factory-control file`, path));
      else if (gated.some((re) => re.test(path))) out.push(refuse(`${path} is owner-gated`, path));
      else if (raw === e.dst && allow && !allow.some((g) => globToRegExp(g).test(path))) out.push(refuse(`${path} is outside the ${kind} allowlist`, path));
    }
  }
  return out;
}

/** requiredEvidence: the sorted unique evidence ids that every matching row of paths.evidence asks for, over src and dst. */
export function requiredEvidence(entries, paths = PATHS) {
  const ids = new Set();
  for (const e of entries) {
    for (const raw of new Set([e.src, e.dst])) {
      const path = repoPath(raw);
      if (path === null) continue;
      for (const [glob, rowIds] of paths.evidence) {
        if (globToRegExp(glob).test(path)) rowIds.forEach((id) => ids.add(id));
      }
    }
  }
  return [...ids].sort();
}

/**
 * readEvidence: `{ items }` from the newest comment by `botLogin` that holds the evidence marker for `sha`, or null.
 * Comments by anyone else, and comments for another sha, are ignored. The marker is followed by one fenced json block.
 */
export function readEvidence(comments, botLogin, sha) {
  if (!botLogin) return null;
  const marker = `<!-- cimmeria-factory:evidence v=1 sha=${sha} -->`;
  const mine = comments.filter((c) => c?.user?.login === botLogin && String(c.body ?? '').includes(marker));
  const newest = mine.sort((a, b) => String(a.created_at ?? '').localeCompare(String(b.created_at ?? ''))).at(-1);
  if (!newest) return null;
  const block = /```json\s*\n([\s\S]*?)\n```/.exec(String(newest.body));
  let data = null;
  try {
    data = JSON.parse(block?.[1] ?? 'null');
  } catch {
    return null;
  }
  return data && typeof data.items === 'object' && data.items !== null ? { items: data.items } : null;
}
