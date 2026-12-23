// The path and size gate for a code change (R4-02). It reads the raw diff of the change, not the file list a model
// reports, so a rename, a mode change or a symlink cannot hide behind a plain name. The lists live in protected.json;
// this file only applies them.

import { readFileSync } from 'node:fs';

// readFileSync, not a JSON import attribute: the attribute form is not stable on every Node we run.
/** PROTECTED: the parsed protected.json (owner, extra and sensitive). */
export const PROTECTED = JSON.parse(readFileSync(new URL('./protected.json', import.meta.url), 'utf8'));

const RAW_STATUSES = ['A', 'M', 'D', 'T'];
const REGULAR_MODES = ['100644', '100755'];
// The only modes a change may show: absent, plain file, executable. Anything else (symlink, submodule, odd bits) is refused.
const ALLOWED_MODES = ['000000', ...REGULAR_MODES];
const SHA = /^[0-9a-f]{40}$/;
const RAW_HEADER = /^:([0-7]{6}) ([0-7]{6}) (\S+) (\S+) (\S+)$/;
// Both counts are numbers, or both are "-" (binary). The s flag lets a path hold a newline or U+2028.
const NUMSTAT_HEAD = /^(?:(\d+)\t(\d+)|-\t-)\t(.*)$/s;
// Outside printable ASCII, or a character Windows reads as something else.
const BAD_CHAR = /[^\x20-\x7e]|[\\:*?"<>|]/;
// A trailing dot or space is dropped by Windows, and "~1" is a short name that opens another file.
const BAD_PART_END = /[. ]$|~\d/;
const DEVICE_NAME = /^(con|prn|aux|nul|com\d|lpt\d|conin\$|conout\$) *(\.|$)/i;

/** nulRecords: the NUL-terminated parts of git's -z output. Throws when the text is cut off before the last NUL. */
function nulRecords(text) {
  const s = String(text);
  if (s === '') return [];
  if (!s.endsWith('\0')) throw new Error('git diff output does not end in NUL');
  return s.slice(0, -1).split('\0');
}

/**
 * parseRaw: the records of `git diff-tree -r --raw -z --no-renames --no-abbrev` as [{ status, path, oldMode, newMode, sha }],
 * where `sha` is the new blob. Throws on cut-off output, on an empty or unreadable record, on a status other than A, M, D or T, and on a sha that
 * is not 40 lower-case hex characters.
 */
export function parseRaw(text) {
  const parts = nulRecords(text);
  const out = [];
  let i = 0;
  while (i < parts.length) {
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
 * has `-` in both count columns (added and deleted are 0 then). A rename is `added\tdeleted\t\0src\0dst\0`, so
 * `paths` holds both. Throws on cut-off output and on an empty or unreadable record.
 */
export function parseNumstat(text) {
  const parts = nulRecords(text);
  const out = [];
  let i = 0;
  while (i < parts.length) {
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
    const binary = added === undefined;
    out.push({ added: binary ? 0 : Number(added), deleted: binary ? 0 : Number(deleted), binary, paths });
  }
  return out;
}

/**
 * badPath: anything but a plain name. A character outside printable ASCII or one of `\ : * ? " < > |`; or a part that is
 * empty (so also an absolute path), `..` or `.git`, ends in a dot or space, holds `~` and a digit, or is a Windows
 * device name. Such a path can open a different file on disk than the one the protected patterns see.
 */
function badPath(path) {
  if (BAD_CHAR.test(path)) return true;
  return path
    .split('/')
    .some((part) => ['', '..', '.git'].includes(part.toLowerCase()) || BAD_PART_END.test(part) || DEVICE_NAME.test(part));
}

/** fileModeRefused: a mode outside the allow list, a type change, a change between the two regular modes, or a new 100755 file. */
function fileModeRefused({ status, oldMode, newMode }) {
  if ([oldMode, newMode].some((m) => !ALLOWED_MODES.includes(m))) return true;
  if (status === 'T') return true;
  if (REGULAR_MODES.includes(oldMode) && REGULAR_MODES.includes(newMode) && oldMode !== newMode) return true;
  return status === 'A' && newMode === '100755';
}

/**
 * gateChange: every stop of a change as `{ ok, stops: [{ code, detail }], files, lines, sensitive }`. `raw` and `numstat` are
 * the parsed records. Each raw record gives BAD_PATH, PROTECTED_PATH and FILE_MODE in that order; then each binary numstat
 * record gives BINARY_FILE; then the whole change gives EMPTY_CHANGE or TOO_LARGE. `sensitive` lists the allowed paths
 * that need a closer look, sorted with no repeats.
 *
 * A cap of `null` means no limit on that count; a number is the most the change may have.
 *
 * Throws, with no stop code, when `caps` is missing or partial and when `numstat` does not name the same paths as `raw`:
 * both are a bug in the caller, not something the change did.
 */
export function gateChange({ raw, numstat }, { protectedPaths = PROTECTED, caps } = {}) {
  if (![caps?.files, caps?.lines].every((n) => n === null || (Number.isInteger(n) && n >= 0))) {
    throw new Error('gateChange needs caps.files and caps.lines as null (no limit) or whole numbers of 0 or more');
  }
  // Sets, not counts: a rename has two paths in one record, and one source copied twice repeats a path.
  const rawPaths = new Set(raw.map((r) => r.path));
  const numstatPaths = new Set(numstat.flatMap((n) => n.paths));
  if (rawPaths.size !== numstatPaths.size || [...rawPaths].some((p) => !numstatPaths.has(p))) {
    throw new Error('numstat does not describe the same paths as the raw diff');
  }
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
  // A null cap is no limit, so it never stops a change.
  const over = (count, cap) => cap !== null && count > cap;
  if (over(files, caps.files) || over(lines, caps.lines)) {
    stop('TOO_LARGE', `${files} files (max ${caps.files ?? 'no limit'}), ${lines} lines (max ${caps.lines ?? 'no limit'})`);
  }

  const sensitive = [...rawPaths].filter((p) => sensitiveRes.some((re) => re.test(p))).sort();
  return { ok: stops.length === 0, stops, files, lines, sensitive };
}
