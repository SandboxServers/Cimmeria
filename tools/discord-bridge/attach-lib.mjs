// Repo files the bridge may attach to a Discord post. notify.mjs checks them when an event is queued and
// the poster (mcp.mjs send_message) checks and reads them again at post time, so a queued entry cannot
// widen the rules. Paths are repo-relative and resolve under the main checkout only.
import { closeSync, fstatSync, lstatSync, openSync, readSync, realpathSync, statSync } from 'node:fs';
import { basename, extname, isAbsolute, join } from 'node:path';
import { repoRoot } from './root-lib.mjs';

export const MAX_ATTACHMENTS = 3;
export const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024;
// Every file of one post together, so the multipart upload stays under Discord's per-message limit.
export const MAX_TOTAL_ATTACHMENT_BYTES = 8 * 1024 * 1024;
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
  [/(?<![A-Za-z0-9_-])[A-Za-z0-9_-]{23,28}\.[A-Za-z0-9_-]{6,7}\.[A-Za-z0-9_-]{27,}(?![A-Za-z0-9_-])/, 'a Discord bot token'],
  [/\bbearer\s+[A-Za-z0-9._~+/-]{12,}/i, 'an auth header value'],
  [/\bauthorization\s*[:=]\s*["']?(?:\w+\s+)?[A-Za-z0-9._~+/=-]{12,}/i, 'an auth header value'],
  [/-----BEGIN [A-Z ]*PRIVATE KEY(?: BLOCK)?-----/, 'a private key'],
  // Provider token prefixes, with or without a label. A bare git SHA has no such prefix, so it still passes.
  [/(?<![A-Za-z0-9])(?:gh[pousr]_|github_pat_|sk-|xox[abprs]-|AKIA|ASIA)[A-Za-z0-9_-]{16,}/, 'a provider token'],
  [/(?:api[_-]?key|secret|token|password|passwd|key)[A-Za-z0-9_]*["']?\s*[:=]\s*["']?[A-Za-z0-9._~+/=-]{20,}/i, 'a key, secret, token or password value'],
  // A webhook URL carries its own token in the path, so it is refused whatever the surrounding text says.
  [/(?:https?:\/\/)?(?:(?<![a-z])[a-z]+\.)?discord(?:app)?\.com\/api(?:\/v\d+)?\/webhooks\/\d{15,}\/[A-Za-z0-9_-]{10,}/i, 'a Discord webhook URL'],
];

/**
 * Checks one repo-relative path. Returns { ok, errors, rel, path, size } where path is the real absolute file.
 * Rejects absolute paths, `..` and empty segments, colons (drive letters and alternate data streams), trailing
 * dots or spaces and 8.3 short names, symbolic links anywhere on the way, anything outside the allowed prefixes,
 * denied locations, credential-like names, other extensions, missing files and files over 5 MB.
 */
export function checkAttachmentPath(input, root = repoRoot()) {
  const fail = (message) => ({ ok: false, errors: [`${String(input)}: ${message}`] });
  if (typeof input !== 'string' || input.trim() === '') return fail('an attachment needs a repo path');
  const raw = input.trim();
  if (isAbsolute(raw) || raw.includes('\0') || raw.includes(':')) return fail('use a plain repo-relative path');
  const segments = raw.split(/[\\/]/);
  if (segments.some((s) => s === '' || s === '.' || s === '..')) return fail('no empty, "." or ".." segments');
  // Windows drops trailing dots and spaces and expands 8.3 short names, so such a name could reach another file.
  if (segments.some((s) => /[. ]$/.test(s) || s.includes('~'))) return fail('no trailing dot, space or 8.3 names');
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
    // realpath.native expands short names and reports the on-disk names, so the compare below sees real names.
    real = realpathSync.native(current);
    realRoot = realpathSync.native(root);
  } catch {
    return fail('the file does not exist');
  }
  const expected = join(realRoot, ...segments);
  // Windows file names are case-insensitive, so the compare ignores case there.
  const same = process.platform === 'win32' ? real.toLowerCase() === expected.toLowerCase() : real === expected;
  if (!same) return fail('the file resolves outside the checkout');
  const target = statSync(real);
  if (!target.isFile()) return fail('not a regular file');
  if (target.size > MAX_ATTACHMENT_BYTES) return fail('the file is over 5 MB');
  return { ok: true, errors: [], rel, path: real, size: target.size };
}

/**
 * Checks a list of attachments (at most MAX_ATTACHMENTS, MAX_TOTAL_ATTACHMENT_BYTES together).
 * Returns { ok, errors, paths, bytes } where bytes is the sum of the file sizes at check time.
 */
export function checkAttachments(list, root = repoRoot()) {
  if (!Array.isArray(list)) return { ok: false, errors: ['attachments must be a list'], paths: [], bytes: 0 };
  if (list.length > MAX_ATTACHMENTS) return { ok: false, errors: [`at most ${MAX_ATTACHMENTS} attachments`], paths: [], bytes: 0 };
  const checks = list.map((p) => checkAttachmentPath(p, root));
  const errors = checks.flatMap((c) => c.errors);
  const total = checks.reduce((sum, c) => sum + (c.size ?? 0), 0);
  if (total > MAX_TOTAL_ATTACHMENT_BYTES) errors.push('the attachments together are over 8 MB');
  return { ok: errors.length === 0, errors, paths: checks.filter((c) => c.ok).map((c) => c.rel), bytes: total };
}

/** The first token-shaped match in a text attachment, as its kind only (the match itself is never returned). */
export function scanAttachmentText(text) {
  const hit = ATTACHMENT_SECRET_PATTERNS.find(([re]) => re.test(text));
  return hit ? hit[1] : null;
}

/** Sum of the loaded file sizes, in bytes: the number the multipart upload is measured against. */
export function loadedTotalBytes(files) {
  return files.reduce((sum, f) => sum + f.data.length, 0);
}

/**
 * Post-time check: validates again, reads the bytes and scans text files. Returns { ok, errors, files } with
 * files as [{ name, data: Buffer }] ready for the multipart upload. Nothing is read when any check fails.
 */
export function loadAttachments(list, root = repoRoot(), { openFile = openSync } = {}) {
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
    // Open once and check the handle against a fresh path check: a swap, growth or extra hard link is caught here.
    // A read failure is an attachment error, never a throw: the text post still goes out.
    let fd;
    try {
      fd = openFile(check.path, 'r');
    } catch {
      errors.push(`${rel}: the file could not be opened`);
      continue;
    }
    let data;
    try {
      const st = fstatSync(fd, { bigint: true });
      // Between the checks and the read the file can vanish or lock: that is an attachment error too, never a throw.
      const again = checkAttachmentPath(rel, root);
      const now = again.ok ? statSync(again.path, { bigint: true }) : null;
      if (!now || st.ino !== now.ino || st.dev !== now.dev || !st.isFile() || st.nlink > 1n || st.size > BigInt(MAX_ATTACHMENT_BYTES)) {
        errors.push(`${rel}: the file changed or is not a plain single-link file`);
        continue;
      }
      data = Buffer.alloc(Number(st.size));
      let off = 0;
      while (off < data.length) {
        const n = readSync(fd, data, off, data.length - off, off);
        if (n === 0) break;
        off += n;
      }
      data = data.subarray(0, off);
    } catch {
      errors.push(`${rel}: the file could not be read`);
      continue;
    } finally {
      closeSync(fd);
    }
    if (TEXT_EXTENSIONS.includes(extname(rel).toLowerCase())) {
      // UTF-16 text has NUL bytes and would hide every pattern from a UTF-8 scan, so it is refused, not scanned.
      if (data.includes(0)) {
        errors.push(`${rel}: text attachments must be UTF-8, so it is not attached`);
        continue;
      }
      const kind = scanAttachmentText(data.toString('utf8'));
      if (kind) {
        errors.push(`${rel}: contains ${kind}, so it is not attached`);
        continue;
      }
    }
    files.push({ name: basename(rel), data });
  }
  // The total is checked on the bytes actually loaded: a file that grew after the list check still counts in full.
  if (loadedTotalBytes(files) > MAX_TOTAL_ATTACHMENT_BYTES) errors.push('the attachments together are over 8 MB');
  return { ok: errors.length === 0, errors, files };
}
