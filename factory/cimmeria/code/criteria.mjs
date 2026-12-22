// Factory numbered acceptance criteria (R4-24): numbers the criteria of an issue and grades a review against them.
// Pure module: it does no I/O and imports only sections.mjs, which imports nothing outside node: built-ins.
import { isEmpty, parseSections, sectionValue } from '../sections.mjs';

/** The section heading that holds the acceptance criteria in every work form. */
export const CRITERIA_LABEL = 'Acceptance criteria';
/** The most criteria one issue may carry. */
export const MAX_CRITERIA = 30;
/** The longest criterion text, in characters. */
export const MAX_CRITERION_CHARS = 1000;

const STATUSES = new Set(['met', 'not_met', 'cannot_check']);
const ITEM = /^([-*+]|\d+[.)])\s+(.*)$/;
const CHECKBOX = /^\[[ xX]\](?:\s+|$)/;
const RULE = /^([-*])(?:[ \t]*\1){2,}[ \t]*$/;

/**
 * Tags each line. `code` is true for a line inside a fence (the fence lines too), so no list mark in it starts an
 * item. `start` is true for an unindented list mark outside a fence.
 */
function tagLines(lines) {
  let fence = null;
  return lines.map((line) => {
    if (fence !== null) {
      if (line.startsWith(fence)) fence = null;
      return { line, code: true, start: false };
    }
    if (line.startsWith('```') || line.startsWith('~~~')) {
      fence = line.slice(0, 3);
      return { line, code: true, start: false };
    }
    return { line, code: false, start: ITEM.test(line) && !RULE.test(line) };
  });
}

/** The paragraphs of tagged lines: runs of lines split by blank lines (a blank line inside a fence does not split). */
function paragraphs(entries) {
  const out = [];
  let current = [];
  for (const entry of entries) {
    if (!entry.code && entry.line.trim() === '') {
      out.push(current.join('\n'));
      current = [];
    } else {
      current.push(entry.line);
    }
  }
  out.push(current.join('\n'));
  return out.map((text) => text.trim()).filter((text) => text !== '');
}

/** The top-level items of tagged lines. Every line after an item's mark, up to the next item, belongs to it. */
function items(entries) {
  const groups = [];
  let current = null;
  for (const entry of entries) {
    if (entry.start) {
      const match = ITEM.exec(entry.line);
      current = [match[2].replace(CHECKBOX, '')];
      groups.push(current);
    } else if (current !== null) {
      current.push(entry.line);
    }
  }
  return groups.map((lines) => lines.join('\n').trim()).filter((text) => text !== '');
}

/**
 * The criteria of an issue body, numbered AC1, AC2 and so on in issue order. A list item is one criterion; the text
 * before the list is one criterion per paragraph, except an intro that ends with `:` and stands directly before the
 * list. A section with no list gives one criterion per paragraph.
 * @returns {{ id: string, text: string, origin: 'author' }[]}
 * @throws {RangeError} when there are more than 30 criteria or one is over 1,000 characters.
 */
export function authorCriteria(body) {
  const value = sectionValue(parseSections(body), CRITERIA_LABEL);
  if (isEmpty(value)) return [];
  const tagged = tagLines(String(value).split('\n'));
  const firstItem = tagged.findIndex((entry) => entry.start);
  let texts;
  if (firstItem === -1) {
    texts = paragraphs(tagged);
  } else {
    const intro = paragraphs(tagged.slice(0, firstItem));
    if (intro.length > 0 && intro[intro.length - 1].endsWith(':')) intro.pop();
    texts = [...intro, ...items(tagged.slice(firstItem))];
  }
  if (texts.length > MAX_CRITERIA) {
    throw new RangeError(`An issue may have at most ${MAX_CRITERIA} acceptance criteria; this one has ${texts.length}. Split the issue.`);
  }
  const criteria = texts.map((text, index) => ({ id: `AC${index + 1}`, text, origin: 'author' }));
  const long = criteria.find((criterion) => criterion.text.length > MAX_CRITERION_CHARS);
  if (long) {
    throw new RangeError(`Acceptance criterion ${long.id} is over ${MAX_CRITERION_CHARS} characters. Shorten it.`);
  }
  return criteria;
}

/** The graded row of one criterion from the review rows that answer its id. */
function gradeOne(criterion, answers) {
  const { id, text } = criterion;
  if (answers.length === 0) return { id, text, status: 'missing', evidence: 'no answer in the review' };
  if (answers.length > 1) return { id, text, status: 'not_met', evidence: 'answered twice' };
  const [answer] = answers;
  const evidence = String(answer.evidence ?? '').trim();
  if (!STATUSES.has(answer.status)) return { id, text, status: 'not_met', evidence };
  if (answer.status === 'met' && evidence === '') {
    return { id, text, status: 'not_met', evidence: 'no evidence given' };
  }
  return { id, text, status: answer.status, evidence };
}

/**
 * Grades a review's contract rows (`{ id, status, evidence }`) against the criteria, one row per criterion in order.
 * @returns {{ rows: object[], unmet: object[], toCheck: object[], ok: boolean }}
 */
export function gradeContract(criteria, contract) {
  const criterionList = Array.isArray(criteria) ? criteria : [];
  const rowList = Array.isArray(contract) ? contract : [];
  const rows = criterionList.map((criterion) => {
    const answers = rowList.filter((row) => row?.id === criterion.id);
    return gradeOne(criterion, answers);
  });
  const unmet = rows.filter((row) => row.status === 'not_met' || row.status === 'missing');
  const toCheck = rows.filter((row) => row.status === 'cannot_check');
  return { rows, unmet, toCheck, ok: rows.length > 0 && unmet.length === 0 };
}
