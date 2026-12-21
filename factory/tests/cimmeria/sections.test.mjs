// Factory issue templates (IT-01): unit tests for the issue-form section parser (contract C1).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  isEmpty,
  normHeading,
  parseChecks,
  parseRefs,
  parseSections,
  sectionValue,
} from '../../cimmeria/sections.mjs';

const REPO = 'fixture/cimmeria';

test('sections: CRLF and a BOM give the same result as LF', () => {
  const lf = '### Packet ID\nP-1\n\n### Steps\nfirst\nsecond\n';
  const crlf = '\uFEFF### Packet ID\r\nP-1\r\n\r\n### Steps\r\nfirst\r\nsecond\r\n';
  assert.deepEqual(parseSections(crlf), parseSections(lf));
  assert.deepEqual(parseSections('### A\rx'), parseSections('### A\nx'));
});

test('sections: a heading inside a backtick fence is content', () => {
  const body = '### Steps\nbefore\n```\n### Not a heading\n```\nafter\n### Next\nx\n';
  const parsed = parseSections(body);
  assert.deepEqual(parsed.sections.map((s) => s.norm), ['steps', 'next']);
  assert.equal(sectionValue(parsed, 'Steps'), 'before\n```\n### Not a heading\n```\nafter');
});

test('sections: a heading inside a tilde fence is content', () => {
  const body = '### Steps\nbefore\n~~~\n### Not a heading\n~~~\nafter\n';
  const parsed = parseSections(body);
  assert.deepEqual(parsed.sections.map((s) => s.norm), ['steps']);
  assert.equal(sectionValue(parsed, 'Steps'), 'before\n~~~\n### Not a heading\n~~~\nafter');
});

test('sections: ## and #### lines inside a value stay in it', () => {
  const parsed = parseSections('### Steps\n## h2\n#### h4\ntext\n');
  assert.equal(sectionValue(parsed, 'Steps'), '## h2\n#### h4\ntext');
  assert.deepEqual(parsed.duplicates, []);
});

test('sections: text before the first ### is the preamble', () => {
  const parsed = parseSections('Intro line\n\n### Steps\nx\n');
  assert.equal(parsed.preamble, 'Intro line');
  assert.equal(parseSections('### Steps\nx').preamble, '');
});

test('sections: a duplicate keeps the first value and is listed', () => {
  const parsed = parseSections('### Steps\nfirst\n### Other\no\n### Steps\nsecond\n');
  assert.equal(sectionValue(parsed, 'steps'), 'first');
  assert.deepEqual(parsed.duplicates, ['steps']);
  assert.deepEqual(parsed.sections.map((s) => s.norm), ['steps', 'other']);
});

test('sections: heading norm collapses spaces, drops a closing run of #, and lookup works', () => {
  const parsed = parseSections('###   Files  Touched (hint) ##\nsrc/a.rs\n');
  assert.equal(parsed.sections[0].norm, 'files touched (hint)');
  assert.equal(normHeading('  Files\tTouched  (hint) '), 'files touched (hint)');
  assert.equal(sectionValue(parsed, 'Files touched (hint)'), 'src/a.rs');
  assert.equal(sectionValue(parsed, 'Absent label'), undefined);
});

test('sections: isEmpty recognises the empty forms', () => {
  for (const value of ['', '_No response_', '<!-- a\nb -->\n', 'None', ' tbd ', undefined, null]) {
    assert.equal(isEmpty(value), true, JSON.stringify(value));
  }
  assert.equal(isEmpty('none', { noneValid: true }), false);
  assert.equal(isEmpty('_No response_', { noneValid: true }), true);
  assert.equal(isEmpty('real answer'), false);
  assert.equal(isEmpty('<!-- a -->'.repeat(60) + ' x'), false);
  assert.equal(isEmpty('<!-- a -->'.repeat(60)), true);
  assert.equal(isEmpty('<!-- a --> text <!-- b -->'), false);
});

test('checks: checklist lines give text and checked, other lines are ignored', () => {
  assert.deepEqual(parseChecks('- [x] A\n* [ ] B\n- [X] C\nplain'), [
    { text: 'A', checked: true },
    { text: 'B', checked: false },
    { text: 'C', checked: true },
  ]);
});

test('refs: accepted forms resolve to numbers, the rest are invalid', () => {
  assert.deepEqual(parseRefs('#12, fixture/cimmeria#7 https://github.com/fixture/cimmeria/issues/9', REPO), {
    refs: [12, 7, 9],
    invalid: [],
  });
  const bad = parseRefs('other/repo#7 https://github.com/fixture/cimmeria/pull/3 12 #0', REPO);
  assert.deepEqual(bad.refs, []);
  assert.deepEqual(bad.invalid, ['other/repo#7', 'https://github.com/fixture/cimmeria/pull/3', '12', '#0']);
});

test('never-throws: non-string and empty bodies give empty results', () => {
  const empty = { sections: [], duplicates: [], preamble: '' };
  assert.deepEqual(parseSections(undefined), empty);
  assert.deepEqual(parseSections(42), empty);
  assert.deepEqual(parseSections(''), empty);
});

test('an HTML comment hides its headings: a block comment, a one-line comment and a mid-line opener', () => {
  const hidden = '<!--\n### Work kind\n\nchore\n-->\n### What happened\n\nreal\n';
  assert.deepEqual(parseSections(hidden).sections.map((s) => s.norm), ['what happened']);
  assert.deepEqual(parseSections('<!-- resume -->\n### Evidence\n\nx\n').sections.map((s) => s.norm), ['evidence']);
  assert.deepEqual(parseSections('Text `<!--` here\n### Evidence\n\nx\n').sections.map((s) => s.norm), ['evidence']);
});

test('an unclosed line-start comment runs to the end of the body', () => {
  assert.deepEqual(parseSections('### What happened\n\nx\n<!--\n### Evidence\n\ny\n').sections.map((s) => s.norm), ['what happened']);
});