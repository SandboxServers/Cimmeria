// Factory issue templates (campaign factory-issue-templates, IT-01): section parser for issue-form bodies (contract C1).
// Pure module: it does no I/O and imports nothing outside node: built-ins. It never throws on odd input.
/** Field values that count as no answer unless the field accepts "none" (contract C1). */
export const DEFAULT_EMPTY_WORDS = ['none', 'n/a', 'na', '-', 'tbd'];

const CHECK = /^\s*[-*] \[( |x|X)\] (.+)$/;
const SHORT_REF = /^#(\d+)$/;
const QUALIFIED_REF = /^([\w.-]+\/[\w.-]+)#(\d+)$/;
const URL_REF = /^https:\/\/github\.com\/([\w.-]+\/[\w.-]+)\/issues\/(\d+)\/?$/;

/** Trim, collapse runs of whitespace to one space and lower-case a heading. */
export function normHeading(text) {
  return String(text ?? '').trim().replace(/\s+/g, ' ').toLowerCase();
}

/** The text of a `### ` heading line without its closing hashes, or null. Linear on any input. */
export function headingText(line) {
  if (!/^###[ \t]/.test(line) || /[\n\r\u2028\u2029]/.test(line)) return null;
  const blank = (index) => line[index] === ' ' || line[index] === '\t';
  let start = 4;
  while (blank(start)) start += 1;
  if (start === line.length) return line.length > 4 ? '' : null;
  let end = line.length;
  while (blank(end - 1)) end -= 1;
  let bare = end;
  while (line[bare - 1] === '#') bare -= 1;
  if (bare < end && bare > start && blank(bare - 1)) {
    end = bare;
    while (blank(end - 1)) end -= 1;
  }
  return line.slice(start, end);
}

/**
 * Split an issue body into its `###` sections. Fenced code (``` or ~~~ at column 0) is content, so a heading
 * inside a fence does not start a section. Only the first section with a given norm is kept.
 * @returns {{ sections: { heading: string, norm: string, value: string }[], duplicates: string[], preamble: string }}
 */
export function parseSections(body) {
  if (typeof body !== 'string' || body === '') return { sections: [], duplicates: [], preamble: '' };
  const lines = body.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').split('\n');
  const blocks = [{ heading: null, lines: [] }];
  let current = blocks[0];
  let fence = null;
  for (const line of lines) {
    if (fence !== null) {
      if (line.startsWith(fence)) fence = null;
      current.lines.push(line);
      continue;
    }
    if (line.startsWith('```') || line.startsWith('~~~')) {
      fence = line.slice(0, 3);
      current.lines.push(line);
      continue;
    }
    const heading = headingText(line);
    if (heading !== null) {
      current = { heading, lines: [] };
      blocks.push(current);
      continue;
    }
    current.lines.push(line);
  }
  const sections = [];
  const duplicates = [];
  const seen = new Set();
  for (const block of blocks.slice(1)) {
    const norm = normHeading(block.heading);
    if (seen.has(norm)) {
      duplicates.push(norm);
      continue;
    }
    seen.add(norm);
    sections.push({ heading: block.heading, norm, value: block.lines.join('\n').trim() });
  }
  return { sections, duplicates, preamble: blocks[0].lines.join('\n').trim() };
}

/** The value of the section whose heading matches `label`, or undefined when the heading is absent. */
export function sectionValue(parsed, label) {
  const norm = normHeading(label);
  return parsed.sections.find((section) => section.norm === norm)?.value;
}

/**
 * True when a field value counts as no answer: absent, blank, only HTML comments, the GitHub placeholder
 * `_No response_`, or (unless noneValid) one of the empty words.
 */
export function isEmpty(value, { noneValid = false, emptyWords = DEFAULT_EMPTY_WORDS } = {}) {
  if (value === undefined || value === null) return true;
  const trimmed = String(value).trim();
  if (trimmed === '' || trimmed === '_No response_') return true;
  if (trimmed.replace(/<!--[\s\S]*?-->/g, '').trim() === '') return true;
  return !noneValid && emptyWords.includes(trimmed.toLowerCase());
}

/** Checklist items (`- [x] text`, `* [ ] text`) in order. Other lines are ignored. */
export function parseChecks(text) {
  const items = [];
  for (const line of String(text ?? '').split(/\r?\n/)) {
    const match = CHECK.exec(line);
    if (match) items.push({ text: match[2].trim(), checked: match[1] !== ' ' });
  }
  return items;
}

/**
 * Issue references in a value: `#N`, `owner/repo#N` (owner/repo equal to `repo`, case-insensitive) or the issue URL
 * on that repo. Each token is a ref or an invalid token; a number must be greater than 0.
 */
export function parseRefs(text, repo) {
  const refs = [];
  const invalid = [];
  const repoLower = String(repo ?? '').toLowerCase();
  for (const token of String(text ?? '').split(/[\s,]+/).filter(Boolean)) {
    const number = refNumber(token, repoLower);
    if (number === null) invalid.push(token);
    else refs.push(number);
  }
  return { refs, invalid };
}

/** The number when `value` holds exactly one reference to `repo` and nothing else, else null. */
export function singleRef(value, repo) {
  const { refs, invalid } = parseRefs(value ?? '', repo);
  return refs.length === 1 && invalid.length === 0 ? refs[0] : null;
}

function refNumber(token, repoLower) {
  const short = SHORT_REF.exec(token);
  if (short) return positive(short[1]);
  const match = QUALIFIED_REF.exec(token) ?? URL_REF.exec(token);
  if (match && match[1].toLowerCase() === repoLower) return positive(match[2]);
  return null;
}

function positive(digits) {
  const number = Number(digits);
  return number > 0 ? number : null;
}
