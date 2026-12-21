// Factory issue templates (campaign factory-issue-templates, IT-01): section parser for issue-form bodies (contract C1).
// Pure module: it does no I/O and imports nothing outside node: built-ins. It never throws on odd input.
/** Field values that count as no answer unless the field accepts "none" (contract C1). */
export const DEFAULT_EMPTY_WORDS = ['none', 'n/a', 'na', '-', 'tbd'];

const FENCE = /^(`{3,})[^`]*$|^(~{3,})/;
const FENCE_MARK = /```|~~~/;
const CONTAINERS = /^[ \t]*(?:(?:>|(?:[-*+]|\d{1,9}[.)])(?=[ \t]))[ \t]*)*/;
const MARKUP = /^<(?!https?:\/\/)[!?/A-Za-z]/;
const ONE_LINE_COMMENT = /^ {0,3}<!--(?!-?>)(?:(?!<!--|-->).)*-->[ \t]*$/;
const COMMENT_START = /^ {0,3}<!--(?!-?>)(?:(?!<!--|-->).)*$/;
const COMMENT_END = /^(?:(?!<!--|-->).)*-->[ \t]*$/;
const IMAGE_LINE = /^ {0,3}<img(?:[ \t]+[a-z-]+="[^"<>]*")*[ \t]*\/?>[ \t]*$/i;
const OPEN_COMMENT = /^ {0,3}<!--/;
const CHECK = /^\s*[-*] \[( |x|X)\] (.+)$/;
const SHORT_REF = /^#(\d+)$/;
const QUALIFIED_REF = /^([\w.-]+\/[\w.-]+)#(\d+)$/;
const URL_REF = /^https:\/\/github\.com\/([\w.-]+\/[\w.-]+)\/issues\/(\d+)\/?$/;

/** The text of a `###` heading line without its closing hashes, or null. Linear in the line length. */
function headingText(line) {
  if (!/^###[ \t]/.test(line) || /[\u2028\u2029]/.test(line)) return null;
  const blank = (c) => c === ' ' || c === '\t';
  let start = 4;
  let end = line.length;
  while (start < end && blank(line[start])) start++;
  while (end > start && blank(line[end - 1])) end--;
  let hashes = end;
  while (hashes > start && line[hashes - 1] === '#') hashes--;
  if (hashes < end && hashes > start && blank(line[hashes - 1])) {
    end = hashes;
    while (end > start && blank(line[end - 1])) end--;
  }
  return end > start ? line.slice(start, end) : null;
}

/** The backtick or tilde run that opens a column-0 fence, or null. */
function fenceRun(line) {
  const match = FENCE.exec(line);
  return match ? (match[1] ?? match[2]) : null;
}

/** True when `line` closes the fence `run`: the same character, at least as long, nothing after it. */
function closesFence(line, run) {
  const text = line.replace(/^ {0,3}/, '');
  let length = 0;
  while (text[length] === run[0]) length++;
  return length >= run.length && text.slice(length).trim() === '';
}

/**
 * True when the body has raw HTML that could hide a heading from GitHub's rendering in a way parseSections does not
 * follow. It accepts only fenced code, complete comments that start their own line and a lone image tag.
 */
function hasUnverifiedHtml(lines) {
  let fence = null;
  let loose = false;
  let open = false;
  for (const [i, line] of lines.entries()) {
    if (fence !== null) {
      if (closesFence(line, fence)) fence = null;
      continue;
    }
    if (line.includes('--!>')) return true;
    if (!open && !loose) {
      fence = fenceRun(line);
      if (fence !== null) continue;
    }
    if (FENCE_MARK.test(line)) loose = true;
    if (open && line.includes('-->')) {
      if (!COMMENT_END.test(line)) return true;
      open = false;
    } else if (MARKUP.test(line.slice(CONTAINERS.exec(line)[0].length))) {
      if (ONE_LINE_COMMENT.test(line) || (IMAGE_LINE.test(line) && (lines[i + 1] ?? '').trim() === '')) continue;
      if (open || loose || !COMMENT_START.test(line)) return true;
      open = true;
    }
  }
  return false;
}

/** Trim, collapse runs of whitespace to one space and lower-case a heading. */
export function normHeading(text) {
  return String(text ?? '').trim().replace(/\s+/g, ' ').toLowerCase();
}

/**
 * Split an issue body into its `###` sections. Fenced code (``` or ~~~ at column 0) is content, so a heading
 * inside a fence does not start a section. An HTML comment that opens at a line start is hidden text, as GitHub
 * renders it, so a heading inside it does not start one either; an unclosed comment runs to the end of the body.
 * A body with other raw HTML (hasUnverifiedHtml) yields no sections, so no form is read from it.
 * Only the first section with a given norm is kept.
 * @returns {{ sections: { heading: string, norm: string, value: string }[], duplicates: string[], preamble: string }}
 */
export function parseSections(body) {
  if (typeof body !== 'string' || body === '') return { sections: [], duplicates: [], preamble: '' };
  const lines = body.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').split('\n');
  if (hasUnverifiedHtml(lines)) return { sections: [], duplicates: [], preamble: lines.join('\n').trim() };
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
      if (closesFence(line, fence)) fence = null;
      current.lines.push(line);
      continue;
    }
    const run = fenceRun(line);
    if (run !== null) {
      fence = run;
      current.lines.push(line);
      continue;
    }
    if (OPEN_COMMENT.test(line)) {
      current.lines.push(line);
      comment = !line.includes('-->', line.indexOf('<!--') + 4);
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
