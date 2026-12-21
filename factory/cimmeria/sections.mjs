// Factory issue templates (campaign factory-issue-templates, IT-01): section parser for issue-form bodies (contract C1).
// Pure module: it does no I/O and imports nothing outside node: built-ins. It never throws on odd input.
/** Field values that count as no answer unless the field accepts "none" (contract C1). */
export const DEFAULT_EMPTY_WORDS = ['none', 'n/a', 'na', '-', 'tbd'];

const HEADING = /^###[ \t]+(.+?)(?:[ \t]+#+)?[ \t]*$/;
const OPEN_COMMENT = /^ {0,3}<!--/;
const CHECK = /^\s*[-*] \[( |x|X)\] (.+)$/;
const SHORT_REF = /^#(\d+)$/;
const QUALIFIED_REF = /^([\w.-]+\/[\w.-]+)#(\d+)$/;
const URL_REF = /^https:\/\/github\.com\/([\w.-]+\/[\w.-]+)\/issues\/(\d+)\/?$/;

/** Trim, collapse runs of whitespace to one space and lower-case a heading. */
export function normHeading(text) {
  return String(text ?? '').trim().replace(/\s+/g, ' ').toLowerCase();
}

/**
 * Split an issue body into its `###` sections. Fenced code (``` or ~~~ at column 0) is content, so a heading
 * inside a fence does not start a section. An HTML comment that opens at a line start is hidden text, as GitHub
 * renders it, so a heading inside it does not start one either; an unclosed comment runs to the end of the body.
 * Only the first section with a given norm is kept.
 * @returns {{ sections: { heading: string, norm: string, value: string }[], duplicates: string[], preamble: string }}
 */
export function parseSections(body) {
  if (typeof body !== 'string' || body === '') return { sections: [], duplicates: [], preamble: '' };
  const lines = body.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').split('\n');
  const blocks = [{ heading: null, lines: [] }];
  let current = blocks[0];
  let fence = null;
  let comment = false;
  for (const line of lines) {
    if (comment) {
      current.lines.push(line);
      if (line.includes('-->')) comment = false;
      continue;
    }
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
    if (OPEN_COMMENT.test(line)) {
      current.lines.push(line);
      comment = !line.includes('-->', line.indexOf('<!--') + 4);
      continue;
    }
    const match = HEADING.exec(line);
    if (match) {
      current = { heading: match[1], lines: [] };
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
