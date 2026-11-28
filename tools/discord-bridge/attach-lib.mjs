// Repo files the bridge may attach to a Discord post. notify.mjs checks them when an event is queued and
// the poster (mcp.mjs send_message) checks and reads them again at post time, so a queued entry cannot
// widen the rules. Paths are repo-relative and resolve under the main checkout only.
import { lstatSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { basename, extname, isAbsolute, join } from 'node:path';
import { repoRoot } from './root-lib.mjs';

export const MAX_ATTACHMENTS = 3;
export const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024;
export const ATTACHMENT_EXTENSIONS = ['.md', '.txt', '.json', '.csv', '.png', '.jpg', '.pdf'];
const TEXT_EXTENSIONS = ['.md', '.txt', '.json', '.csv'];
// The only places an attachment may come from.
const ALLOWED_PREFIXES = ['docs/', '.claude/reports/'];
// Never attached, even if a path somehow passed the allow-list: state, watcher files, external and game data.
const DENIED_PREFIXES = ['.claude/state/', '.discord-watch/', 'external/', 'game/', 'data/', 'entities/', 'db/', 'config/'];
// File names that look like credentials, sessions or environment files are refused wherever they sit.
const DENIED_NAME = /env|secret|token|credential|password|session/i;
// Secret-shaped text. A match refuses the whole attachment and is reported by kind only, never printed.
// Bare hex strings are not matched on purpose: reports quote git SHAs, which are 40 hex characters too.
export const ATTACHMENT_SECRET_PATTERNS = [
  [/\b[A-Za-z0-9_-]{24}\.[A-Za-z0-9_-]{6}\.[A-Za-z0-9_-]{27,}\b/, 'a Discord bot token'],
  [/\bbearer\s+[A-Za-z0-9._~+/-]{12,}/i, 'an auth header value'],
  [/\bauthorization\s*[:=]\s*["']?(?:\w+\s+)?[A-Za-z0-9._~+/=-]{12,}/i, 'an auth header value'],
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, 'a private key'],
  [/\b(?:api[_-]?key|secret|token|password|passwd|key)\b["']?\s*[:=]\s*["']?[A-Za-z0-9._~+/=-]{20,}/i, 'a key, secret, token or password value'],
];

/**
 * Checks one repo-relative path. Returns { ok, errors, rel, path } where path is the real absolute file.
 * Rejects absolute paths, `..` and empty segments, symbolic links anywhere on the way, anything outside the
 * allowed prefixes, denied locations, credential-like names, other extensions, missing files and files over 5 MB.
 */
export function checkAttachmentPath(input, root = repoRoot()) {
  const fail = (message) => ({ ok: false, errors: [`${String(input)}: ${message}`] });
  if (typeof input !== 'string' || input.trim() === '') return fail('an attachment needs a repo path');
  const raw = input.trim();
  if (isAbsolute(raw) || raw.includes('\0') || /^[A-Za-z]:/.test(raw)) return fail('use a repo-relative path');
  const segments = raw.split(/[\\/]/);
  if (segments.some((s) => s === '' || s === '.' || s === '..')) return fail('no empty, "." or ".." segments');
  const rel = segments.join('/');
  if (DENIED_PREFIXES.some((p) => rel.startsWith(p) || `${rel}/`.startsWith(p))) return fail('that location is never attached');
  if (!ALLOWED_PREFIXES.some((p) => rel.startsWith(p))) return fail('only docs/ and .claude/reports/ can be attached');
  if (DENIED_NAME.test(basename(rel))) return fail('the name looks like a credential or session file');
  if (!ATTACHMENT_EXTENSIONS.includes(extname(rel).toLowerCase())) {
    return fail(`the extension must be one of ${ATTACHMENT_EXTENSIONS.join(' ')}`);
  }
  // Walk the path from the root and refuse any link on the way, so the target cannot leave the checkout.
  let current = root;
  for (const segment of segments) {
    current = join(current, segment);
    let info;
    try {
      info = lstatSync(current);
    } catch {
      return fail('the file does not exist');
    }
    if (info.isSymbolicLink()) return fail('symbolic links are never attached');
  }
  let real;
  let realRoot;
  try {
    real = realpathSync(current);
    realRoot = realpathSync(root);
  } catch {
    return fail('the file does not exist');
  }
  if (real !== join(realRoot, ...segments)) return fail('the file resolves outside the checkout');
  if (!statSync(real).isFile()) return fail('not a regular file');
  if (statSync(real).size > MAX_ATTACHMENT_BYTES) return fail('the file is over 5 MB');
  return { ok: true, errors: [], rel, path: real };
}

/** Checks a list of attachments (at most MAX_ATTACHMENTS). Returns { ok, errors, paths } with repo-relative paths. */
export function checkAttachments(list, root = repoRoot()) {
  if (!Array.isArray(list)) return { ok: false, errors: ['attachments must be a list'], paths: [] };
  if (list.length > MAX_ATTACHMENTS) return { ok: false, errors: [`at most ${MAX_ATTACHMENTS} attachments`], paths: [] };
  const checks = list.map((p) => checkAttachmentPath(p, root));
  const errors = checks.flatMap((c) => c.errors);
  return { ok: errors.length === 0, errors, paths: checks.filter((c) => c.ok).map((c) => c.rel) };
}

/** The first token-shaped match in a text attachment, as its kind only (the match itself is never returned). */
export function scanAttachmentText(text) {
  const hit = ATTACHMENT_SECRET_PATTERNS.find(([re]) => re.test(text));
  return hit ? hit[1] : null;
}

/**
 * Post-time check: validates again, reads the bytes and scans text files. Returns { ok, errors, files } with
 * files as [{ name, data: Buffer }] ready for the multipart upload. Nothing is read when any check fails.
 */
export function loadAttachments(list, root = repoRoot()) {
  const checked = checkAttachments(list, root);
  if (!checked.ok) return { ok: false, errors: checked.errors, files: [] };
  const errors = [];
  const files = [];
  for (const rel of checked.paths) {
    const check = checkAttachmentPath(rel, root);
    if (!check.ok) {
      errors.push(...check.errors);
      continue;
    }
    const data = readFileSync(check.path);
    if (TEXT_EXTENSIONS.includes(extname(rel).toLowerCase())) {
      const kind = scanAttachmentText(data.toString('utf8'));
      if (kind) {
        errors.push(`${rel}: contains ${kind}, so it is not attached`);
        continue;
      }
    }
    files.push({ name: basename(rel), data });
  }
  return { ok: errors.length === 0, errors, files };
}
