// IT-09 (design § 2.6): the needs-info text, the marker and the upsert plan. Logins and ids are invented.
import test from 'node:test';
import assert from 'node:assert/strict';
import { NOTICE_KIND, WHY_TEXT, noticeMarker, parseNoticeMarker, planNotice, renderNotice } from '../../cimmeria/notice.mjs';

const BOT = 'cimmeria-factory[bot]';
const INPUT = 'a1b2c3';
const OPT_IN = 'factory:opt-in';

test('each WHY_TEXT key renders its exact sentence', () => {
  assert.equal(WHY_TEXT.absent, 'missing. Add a `### <label>` section.');
  assert.equal(WHY_TEXT.empty, 'empty. Fill it in.');
  assert.equal(WHY_TEXT.invalid, 'not a valid value. Check the format the form asks for.');
  assert.equal(WHY_TEXT['questions-open'], 'not empty. Answer them in the body, or file a Decision issue and link it.');
  assert.equal(WHY_TEXT['too-big'], 'too big for one packet. Split the work into smaller packets.');
  assert.equal(WHY_TEXT['needs-decision'], 'needs a linked, closed Decision issue. Put its number under `Approving decision`.');
  assert.equal(WHY_TEXT.duplicate, 'appears more than once. Keep one section.');
  assert.deepEqual(Object.keys(WHY_TEXT).sort(), ['absent', 'duplicate', 'empty', 'invalid', 'needs-decision', 'questions-open', 'too-big']);
  assert.ok(Object.isFrozen(WHY_TEXT));
  const reasons = Object.keys(WHY_TEXT);
  for (const why of reasons) {
    const body = renderNotice({ form: 'packet', inputHash: INPUT, optInLabel: OPT_IN, missing: [{ key: 'k', label: 'Steps', why }] });
    const expected = why === 'absent' ? 'missing. Add a `### Steps` section.' : WHY_TEXT[why];
    assert.ok(body.includes(`- **Steps**: ${expected}\n`), why);
  }
});

test('an unknown why renders the generic line', () => {
  const body = renderNotice({ form: 'packet', inputHash: INPUT, optInLabel: OPT_IN, missing: [{ key: 'k', label: 'Steps', why: 'weird' }] });
  assert.ok(body.includes('- **Steps**: needs attention (weird).\n'));
});

test('the marker round-trips form and input', () => {
  assert.equal(NOTICE_KIND, 'needs-info');
  assert.equal(noticeMarker({ form: 'chore', inputHash: INPUT }), '<!-- cimmeria-factory:needs-info v=1 form=chore input=a1b2c3 -->');
  const body = renderNotice({ form: 'research', inputHash: 'ff00', optInLabel: OPT_IN, missing: [] });
  assert.deepEqual(parseNoticeMarker(body), { form: 'research', inputHash: 'ff00' });
  assert.equal(parseNoticeMarker('just a comment'), null);
  assert.equal(parseNoticeMarker(null), null);
});

test('renderNotice never quotes body text, only the field labels', () => {
  const input = {
    form: 'packet',
    inputHash: INPUT,
    optInLabel: OPT_IN,
    missing: [{ key: 'steps', label: 'Steps', why: 'absent' }],
    body: 'SECRET-BODY-TEXT',
  };
  const out = renderNotice(input);
  assert.ok(!out.includes('SECRET-BODY-TEXT'));
  assert.ok(out.includes('### Steps'));
});

test('renderNotice is the design text, LF-separated, with one bullet per missing item in order', () => {
  const out = renderNotice({
    form: 'packet',
    inputHash: INPUT,
    optInLabel: OPT_IN,
    missing: [
      { key: 'evidence', label: 'Evidence and sources', why: 'empty' },
      { key: 'questions', label: 'Open questions', why: 'questions-open' },
      { key: 'steps', label: 'Steps', why: 'absent' },
    ],
  });
  assert.equal(
    out,
    [
      '<!-- cimmeria-factory:needs-info v=1 form=packet input=a1b2c3 -->',
      "**Factory: needs info.** This packet issue can't start until these sections are filled in:",
      '',
      '- **Evidence and sources**: empty. Fill it in.',
      '- **Open questions**: not empty. Answer them in the body, or file a Decision issue and link it.',
      '- **Steps**: missing. Add a `### Steps` section.',
      '',
      'Edit the issue body, then ask an approver to re-apply `factory:opt-in`.',
    ].join('\n'),
  );
});

test('planNotice: no comments creates', () => {
  const plan = planNotice({ comments: [], botLogin: BOT, form: 'packet', inputHash: INPUT, missing: [], optInLabel: OPT_IN });
  assert.equal(plan.action, 'create');
  assert.equal(plan.body, renderNotice({ form: 'packet', inputHash: INPUT, missing: [], optInLabel: OPT_IN }));
});

test('planNotice: a bot marker with the same input gives none', () => {
  const comments = [{ id: 7, author: BOT, body: noticeMarker({ form: 'packet', inputHash: INPUT }) + '\nold text' }];
  const plan = planNotice({ comments, botLogin: BOT, form: 'packet', inputHash: INPUT, missing: [], optInLabel: OPT_IN });
  assert.deepEqual(plan, { action: 'none' });
});

test('planNotice: a bot marker with a different input gives update of that id', () => {
  const comments = [{ id: 9, author: BOT, body: noticeMarker({ form: 'packet', inputHash: 'old' }) }];
  const plan = planNotice({ comments, botLogin: BOT, form: 'packet', inputHash: INPUT, missing: [], optInLabel: OPT_IN });
  assert.equal(plan.action, 'update');
  assert.equal(plan.id, 9);
  assert.equal(plan.body, renderNotice({ form: 'packet', inputHash: INPUT, missing: [], optInLabel: OPT_IN }));
});

test('planNotice: a bot marker with the same input but another form gives update', () => {
  const comments = [{ id: 6, author: BOT, body: noticeMarker({ form: 'chore', inputHash: INPUT }) }];
  const plan = planNotice({ comments, botLogin: BOT, form: 'packet', inputHash: INPUT, missing: [], optInLabel: OPT_IN });
  assert.equal(plan.action, 'update');
  assert.equal(plan.id, 6);
});

test('planNotice: the same marker from a non-bot login is ignored', () => {
  const comments = [{ id: 3, author: 'fixture-user', body: noticeMarker({ form: 'packet', inputHash: INPUT }) }];
  const plan = planNotice({ comments, botLogin: BOT, form: 'packet', inputHash: INPUT, missing: [], optInLabel: OPT_IN });
  assert.equal(plan.action, 'create');
});

test('planNotice: a bot comment with no marker at its start is never edited', () => {
  const quoted = 'Triage result\n' + noticeMarker({ form: 'packet', inputHash: 'old' });
  const comments = [{ id: 4, author: BOT, body: 'a claim comment' }, { id: 5, author: BOT, body: quoted }];
  const plan = planNotice({ comments, botLogin: BOT, form: 'packet', inputHash: INPUT, missing: [], optInLabel: OPT_IN });
  assert.equal(plan.action, 'create');
});

test('planNotice: two bot markers give update of the first', () => {
  const comments = [
    { id: 11, author: BOT, body: noticeMarker({ form: 'packet', inputHash: 'one' }) },
    { id: 12, author: BOT, body: noticeMarker({ form: 'packet', inputHash: 'two' }) },
  ];
  const plan = planNotice({ comments, botLogin: BOT, form: 'packet', inputHash: INPUT, missing: [], optInLabel: OPT_IN });
  assert.equal(plan.action, 'update');
  assert.equal(plan.id, 11);
});

test('planNotice: a null or empty botLogin gives none', () => {
  const comments = [{ id: 1, author: BOT, body: noticeMarker({ form: 'packet', inputHash: 'x' }) }];
  for (const botLogin of [null, '']) {
    assert.deepEqual(planNotice({ comments, botLogin, form: 'packet', inputHash: INPUT, missing: [], optInLabel: OPT_IN }), { action: 'none' });
  }
});
