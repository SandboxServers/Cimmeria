// The path and size gate for a code change (R4-02). It reads the raw diff of the change, not the file list a model
// reports, so a rename, a mode change or a symlink cannot hide behind a plain name. The lists live in protected.json;
// this file only applies them.

import { readFileSync } from 'node:fs';

// readFileSync, not a JSON import attribute: the attribute form is not stable on every Node we run.
/** PROTECTED: the parsed protected.json (owner, extra and sensitive). */
export const PROTECTED = JSON.parse(readFileSync(new URL('./protected.json', import.meta.url), 'utf8'));

/** CAPS: the default limits of one change, in files and in changed lines (added plus deleted). */
const CAPS = { files: 10, lines: 300 };
const RAW_STATUSES = ['A', 'M', 'D', 'T'];
const REGULAR_MODES = ['100644', '100755'];
const LINK_MODES = ['120000', '160000'];
const SHA = /^[0-9a-f]{40}$/;
const RAW_HEADER = /^:([0-7]{6}) ([0-7]{6}) (\S+) (\S+) (\S+)$/;
const NUMSTAT_HEAD = /^(-|\d+)\t(-|\d+)\t(.*)$/;
const CONTROL = /[\u0000-\u001f\u007f]/;

/**
 * parseRaw: the records of `git diff-tree -r --raw -z --no-renames --no-abbrev` as [{ status, path, oldMode, newMode, sha }],
 * where `sha` is the new blob. Throws on a record it cannot read, on a status other than A, M, D or T, and on a sha that
 * is not 40 lower-case hex characters.
 */
export function parseRaw(text) {
  const parts = String(text).split('\0');
  const out = [];
  let i = 0;
  while (i < parts.length) {
    if (parts[i] === '') {
      i++;
      continue;
    }
    const m = RAW_HEADER.exec(parts[i]);
    const path = parts[i + 1];
    if (!m || !path) throw new Error(`unreadable raw diff record: ${parts[i]}`);
    const [, oldMode, newMode, oldSha, newSha, status] = m;
    if (!RAW_STATUSES.includes(status)) throw new Error(`unexpected raw status ${status} for ${path}`);
    if (!SHA.test(oldSha) || !SHA.test(newSha)) throw new Error(`raw diff sha is not 40 hex characters for ${path}`);
    out.push({ status, path, oldMode, newMode, sha: newSha });
    i += 2;
  }
  return out;
}

/**
 * parseNumstat: the records of `git diff-tree -r --numstat -z -M` as [{ added, deleted, binary, paths }]. A binary file
 * has `-` counts (added and deleted are 0 then). A rename is `added\tdeleted\t\0src\0dst\0`, so `paths` holds both.
 */
export function parseNumstat(text) {
  const parts = String(text).split('\0');
  const out = [];
  let i = 0;
  while (i < parts.length) {
    if (parts[i] === '') {
      i++;
      continue;
    }
    const m = NUMSTAT_HEAD.exec(parts[i]);
    if (!m) throw new Error(`unreadable numstat record: ${parts[i]}`);
    const [, added, deleted, first] = m;
    let paths = [first];
    i += 1;
    if (first === '') {
      paths = [parts[i], parts[i + 1]];
      if (!paths[0] || !paths[1]) throw new Error(`unreadable numstat rename: ${parts[i - 1]}`);
      i += 2;
    }
    const binary = added === '-';
    out.push({ added: binary ? 0 : Number(added), deleted: binary ? 0 : Number(deleted), binary, paths });
  }
  return out;
}

/** badPath: absolute, a backslash, a colon, a control character, a `..` or `.git` part, or a part ending in a dot or space. */
function badPath(path) {
  if (path.startsWith('/') || /[\\:]/.test(path) || CONTROL.test(path)) return true;
  return path.split('/').some((part) => ['..', '.git'].includes(part.toLowerCase()) || /[. ]$/.test(part));
}

/** fileModeRefused: a symlink, a submodule, a type change, a change between the two regular modes, or a new 100755 file. */
function fileModeRefused({ status, oldMode, newMode }) {
  if ([oldMode, newMode].some((m) => LINK_MODES.includes(m))) return true;
  if (status === 'T') return true;
  if (REGULAR_MODES.includes(oldMode) && REGULAR_MODES.includes(newMode) && oldMode !== newMode) return true;
  return status === 'A' && newMode === '100755';
}

/**
 * gateChange: every stop of a change as `{ ok, stops: [{ code, detail }], files, lines, sensitive }`. `raw` and `numstat` are
 * the parsed records. Each raw record gives BAD_PATH, PROTECTED_PATH and FILE_MODE in that order; then each binary numstat
 * record gives BINARY_FILE; then the whole change gives EMPTY_CHANGE or TOO_LARGE. `sensitive` lists the allowed paths
 * that need a closer look, sorted with no repeats.
 */
export function gateChange({ raw, numstat }, { protectedPaths = PROTECTED, caps = CAPS } = {}) {
  const stops = [];
  const stop = (code, detail) => stops.push({ code, detail });
  const refused = [...protectedPaths.owner, ...protectedPaths.extra].map((p) => new RegExp(p, 'i'));
  const sensitiveRes = protectedPaths.sensitive.map((p) => new RegExp(p, 'i'));

  for (const r of raw) {
    if (badPath(r.path)) stop('BAD_PATH', r.path);
    if (refused.some((re) => re.test(r.path))) stop('PROTECTED_PATH', r.path);
    if (fileModeRefused(r)) stop('FILE_MODE', r.path);
  }
  for (const n of numstat) {
    if (n.binary) stop('BINARY_FILE', n.paths.at(-1));
  }

  if (raw.length === 0) stop('EMPTY_CHANGE', 'the change has no records');
  const files = numstat.length;
  const lines = numstat.reduce((sum, n) => sum + n.added + n.deleted, 0);
  if (files > caps.files || lines > caps.lines) {
    stop('TOO_LARGE', `${files} files (max ${caps.files}), ${lines} lines (max ${caps.lines})`);
  }

  const seen = new Set([...raw.map((r) => r.path), ...numstat.flatMap((n) => n.paths)]);
  const sensitive = [...seen].filter((p) => sensitiveRes.some((re) => re.test(p))).sort();
  return { ok: stops.length === 0, stops, files, lines, sensitive };
}
