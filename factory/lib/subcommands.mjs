// The factory CLI's subcommands, as the workflows call them. Pure: the callers read the files and git and pass the
// text in. Nothing here runs a cli.mjs, so a pull request's code is never executed to find its names.

/** The line a pull request's description carries when it adds a subcommand that its base branch lacks. */
export const SUBCOMMAND_LINE = 'New CLI subcommands:';

const NAME = /^[a-z][\w-]*$/;

/**
 * The names in the `COMMANDS` table of a cli.mjs source text, in order. The table is an object literal; each entry is
 * `name: value` or `'name': value`, split at the top-level commas (values may contain parentheses and commas).
 * Throws when the source has no table or an entry has no readable name.
 */
export function commandNames(source) {
  const start = /const COMMANDS = \{/.exec(String(source ?? ''));
  if (!start) throw new Error('no `const COMMANDS = {` table in cli.mjs');
  const from = start.index + start[0].length;
  const entries = [];
  let depth = 0;
  let quote = null;
  let entry = '';
  for (let i = from; i < source.length; i++) {
    const c = source[i];
    if (quote) { entry += c; if (c === quote) quote = null; continue; }
    if (c === "'" || c === '"' || c === '`') { quote = c; entry += c; continue; }
    if (c === '(' || c === '[' || c === '{') depth++;
    if (c === ')' || c === ']' || c === '}') {
      if (depth === 0) break;   // the table's closing brace
      depth--;
    }
    if (c === ',' && depth === 0) { entries.push(entry); entry = ''; continue; }
    entry += c;
  }
  if (entry.trim()) entries.push(entry);
  const names = entries.map((e) => {
    const colon = e.indexOf(':');
    if (colon < 0) throw new Error(`COMMANDS entry without a name: ${e.trim()}`);
    const key = e.slice(0, colon).trim().replace(/^(['"])(.*)\1$/, '$2');
    if (!NAME.test(key)) throw new Error(`COMMANDS entry with an unreadable name: ${e.trim()}`);
    return key;
  });
  return names;
}

/**
 * Every `node factory/cli.mjs <sub>` call in a workflow's text, with its 1-based line. Covers bash and pwsh steps alike
 * (both spell the call the same way). Flags and arguments after the subcommand are not looked at.
 */
export function workflowCalls(text) {
  const calls = [];
  const re = /\bnode[ \t]+factory\/cli\.mjs[ \t]+([A-Za-z][\w-]*)/g;
  const src = String(text ?? '');
  for (const m of src.matchAll(re)) {
    const line = src.slice(0, m.index).split('\n').length;
    calls.push({ sub: m[1], line });
  }
  return calls;
}

/**
 * The calls in `workflows` ([{ file, text }]) whose subcommand is not in `names`, in order:
 * [{ file, line, sub }]. A typo or a removed alias shows up here like a subcommand that was never added.
 */
export function missingCalls(workflows, names) {
  const known = new Set(names);
  const out = [];
  for (const w of workflows) {
    for (const c of workflowCalls(w.text)) if (!known.has(c.sub)) out.push({ file: w.file, line: c.line, sub: c.sub });
  }
  return out;
}

/** The names listed on `New CLI subcommands: a, b` lines of a pull request description. Empty when there is no such line. */
export function declaredNames(body) {
  const names = [];
  const re = /^New CLI subcommands:[ \t]*(.*?)[ \t]*\r?$/gm;
  for (const m of String(body ?? '').matchAll(re)) {
    for (const n of m[1].split(',').map((s) => s.trim()).filter(Boolean)) names.push(n);
  }
  return names;
}

/**
 * The check Factory CI runs on a pull request. A subcommand is "added" when the head's cli.mjs has it, the base's
 * does not, and a changed workflow calls it. Every added subcommand must be named in the description, or the check
 * fails and says the line to add. `baseSource` is null when the base has no cli.mjs at all.
 */
export function checkSubcommands({ headSource, baseSource, workflows = [], body = '' }) {
  const headNames = commandNames(headSource);
  const baseNames = baseSource == null ? [] : commandNames(baseSource);
  const calls = workflows.flatMap((w) => workflowCalls(w.text).map((c) => ({ ...c, file: w.file })));
  const added = [...new Set(calls.map((c) => c.sub))]
    .filter((sub) => headNames.includes(sub) && !baseNames.includes(sub))
    .sort();
  const missing = added.filter((sub) => !declaredNames(body).includes(sub));
  if (missing.length === 0) {
    const note = added.length ? ` Declared: ${added.join(', ')}.` : '';
    return { ok: true, added, missing, message: `No cli.mjs subcommand is new to this pull request's workflows.${note}` };
  }
  const where = calls
    .filter((c) => missing.includes(c.sub))
    .map((c) => `${c.sub} (${c.file}:${c.line})`)
    .join(', ');
  const message = [
    `This pull request calls factory/cli.mjs subcommand${added.length > 1 ? 's' : ''} that the default branch's cli.mjs lacks: ${where}.`,
    'Until it merges, apply\'s finalize step skips with a notice, so the run records no outcome. The first runs after the merge are the first real test of that path.',
    // Factory CI runs on opened, synchronize and reopened only: editing the description does not re-run it, and a
    // re-run from the UI reuses the old event payload. So the author pushes a commit (an empty one is fine) or reopens.
    'Add this line to the pull request description, then push a commit (an empty one is fine) or close and reopen the pull request so this check re-runs:',
    '',
    `${SUBCOMMAND_LINE} ${added.join(', ')}`,
  ].join('\n');
  return { ok: false, added, missing, message };
}
