// Factory issue templates (IT-03): tests for the issue-form validator and refusal gate (contract C3).
// Fixture repo and invented logins only. The gate is exercised with a stub `gh`; nothing reaches the network.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  FORM_REFUSALS,
  checkDecision,
  decisionRef,
  fieldOptions,
  formGate,
  headShowsKind,
  identifyForm,
  loadMap,
  validateForm,
} from '../../cimmeria/form-check.mjs';
import { parseSections } from '../../cimmeria/sections.mjs';

const map = loadMap();

/** The packet labels with a valid value each, in form order. `Approving decision` is left out (it is conditional). */
const PACKET = [
  ['Packet ID', 'IT-03'],
  ['Part of', '#2'],
  ['Depends on', 'none'],
  ['Agent', 'packet-coder'],
  ['Host', 'windows'],
  ['Work kind', 'chore'],
  ['Description', 'Validate the issue-form sections in the factory.'],
  ['Game systems impacted', 'Factory, CI and tooling'],
  ['Evidence and sources', 'Contract C3 in the campaign folder.'],
  ['Client impact', 'Free (server-side only)'],
  ['Escalation triggers', '- [ ] New opcode or wire message'],
  ['Lab usage', 'none'],
  ['Files touched (hint)', 'factory/cimmeria/form-check.mjs'],
  ['Steps', '1. Write the module.'],
  ['Expected behaviour', 'Forms validate.'],
  ['Acceptance criteria', 'Tests pass.'],
  ['How to verify', 'npm run test:factory'],
  ['Non-goals', 'none'],
  ['Open questions', 'none'],
  ['Size', 'Fits one packet (about 40k working tokens or less)'],
  ['Exit criteria', '- [ ] A guard test fails when the fix is reverted'],
];

/** Render `### <label>` sections, each followed by its value. */
function body(pairs) {
  return pairs.map(([label, value]) => `### ${label}\n\n${value}\n\n`).join('');
}

/**
 * The packet pairs with `overrides` applied. An override of `undefined` drops the section. A label that is not in
 * PACKET (the conditional `Approving decision`) is appended.
 */
function packetPairs(overrides = {}) {
  const known = PACKET.map(([label, value]) => [label, label in overrides ? overrides[label] : value]);
  const extra = Object.entries(overrides).filter(([label]) => !PACKET.some(([name]) => name === label));
  return [...known, ...extra].filter(([, value]) => value !== undefined);
}

function packetBody(overrides = {}) {
  return body(packetPairs(overrides));
}

/** A stub `gh` that records every request and answers with `reply(path)`. */
function stub(reply = () => undefined) {
  const gh = { repo: 'fixture/cimmeria', calls: [], req: async (m, p) => { gh.calls.push([m, p]); return reply(p); } };
  return gh;
}

/** A closed, completed Decision issue, unless `overrides` changes it. */
const decisionIssue = (overrides) => ({
  state: 'closed',
  state_reason: 'completed',
  body: body([['Decision needed', 'x'.repeat(25)]]),
  ...overrides,
});

test('type-first: an issue type names the form, even over a bug body', async () => {
  const bugBody = body([['What happened', 'x'.repeat(30)]]);
  const issue = { type: { name: 'Packet' }, body: bugBody };
  assert.deepEqual(identifyForm(parseSections(bugBody), issue, map), { form: 'packet', via: 'type' });
  const gh = stub();
  const gate = await formGate({ issue, gh });
  assert.equal(gate.ok, false);
  assert.equal(gate.code, 'PACKET_FORM_INCOMPLETE');
});

test('first-heading, any-heading and freeform: how a body is identified', async () => {
  const valid = packetBody();
  assert.deepEqual(identifyForm(parseSections(valid), {}, map), { form: 'packet', via: 'first-heading' });

  const moved = packetPairs();
  const reordered = body([...moved.slice(1), moved[0]]);
  assert.deepEqual(identifyForm(parseSections(reordered), {}, map), { form: 'packet', via: 'any-heading' });

  const freeText = body([['Notes', 'hello world']]);
  assert.deepEqual(identifyForm(parseSections(freeText), {}, map), { form: 'freeform', via: 'none' });
  const gate = await formGate({ issue: { body: freeText }, gh: stub() });
  assert.equal(gate.ok, true);
  assert.deepEqual(gate.form.gaps, [{ key: 'template', label: null, why: 'absent' }]);
});

test('packet-valid: a complete packet passes and its fields are typed', async () => {
  const gh = stub();
  const gate = await formGate({ issue: { body: packetBody() }, gh });
  assert.equal(gate.ok, true, gate.reason);
  assert.equal(gate.form.form, 'packet');
  assert.equal(gate.form.kind, 'chore');
  assert.equal(gate.form.fields.host, 'windows');
  assert.deepEqual(gate.form.fields.depends, []);
  assert.equal(Object.hasOwn(gate.form.fields, 'steps'), false);
  assert.equal(Object.hasOwn(gate.form.fields, 'evidence'), false);
  assert.deepEqual(gh.calls, []);
});

test('empty-vs-absent: a placeholder is empty, a missing section is absent', async () => {
  const empty = await formGate({ issue: { body: packetBody({ 'Evidence and sources': '_No response_' }) }, gh: stub() });
  assert.equal(empty.ok, false);
  assert.deepEqual(empty.missing.find((m) => m.key === 'evidence'), {
    key: 'evidence', label: 'Evidence and sources', why: 'empty',
  });

  const absent = await formGate({ issue: { body: packetBody({ Steps: undefined }) }, gh: stub() });
  assert.equal(absent.ok, false);
  assert.deepEqual(absent.missing.find((m) => m.key === 'steps'), { key: 'steps', label: 'Steps', why: 'absent' });
  assert.equal(absent.code, 'PACKET_FORM_INCOMPLETE');
  assert.ok(absent.reason.startsWith('packet form: '));
});

test('questions: open questions refuse, and none passes', async () => {
  const open = await formGate({ issue: { body: packetBody({ 'Open questions': 'Should we split it?' }) }, gh: stub() });
  assert.equal(open.ok, false);
  assert.deepEqual(open.missing.find((m) => m.key === 'questions'), {
    key: 'questions', label: 'Open questions', why: 'questions-open',
  });
});

test('invalid-options: forbidden, too big and unknown options, and a comma option', async () => {
  const clientNotSure = await formGate({ issue: { body: packetBody({ 'Client impact': 'Not sure' }) }, gh: stub() });
  assert.equal(clientNotSure.missing.find((m) => m.key === 'client')?.why, 'invalid');

  const tooBig = await formGate({
    issue: { body: packetBody({ Size: 'Bigger: re-slice before filing' }) }, gh: stub(),
  });
  assert.equal(tooBig.missing.find((m) => m.key === 'size')?.why, 'too-big');

  const mac = await formGate({ issue: { body: packetBody({ Host: 'mac' }) }, gh: stub() });
  assert.equal(mac.missing.find((m) => m.key === 'host')?.why, 'invalid');

  const systems = await formGate({
    issue: { body: packetBody({ 'Game systems impacted': 'Launcher, Lab tooling' }) }, gh: stub(),
  });
  assert.equal(systems.ok, true, systems.reason);
  assert.deepEqual(systems.form.fields.systems, ['Launcher', 'Lab tooling']);

  const comma = await formGate({
    issue: { body: packetBody({ 'Game systems impacted': 'Social (guild, mail, chat, trade), Launcher' }) }, gh: stub(),
  });
  assert.deepEqual(comma.form.fields.systems, ['Social (guild, mail, chat, trade)', 'Launcher']);
});

test('decision-not-needed-no-read: no escalation box and no patch means no decision read', async () => {
  const gh = stub();
  const gate = await formGate({ issue: { body: packetBody() }, gh });
  assert.equal(gate.ok, true);
  assert.equal(gate.missing, undefined);
  assert.deepEqual(gh.calls, []);
});

test('decision-needed: a ticked escalation needs a closed, completed Decision issue', async () => {
  const ticked = { 'Escalation triggers': '- [x] Wire crypto change' };

  const noRef = stub();
  const unset = await formGate({ issue: { body: packetBody(ticked) }, gh: noRef });
  assert.equal(unset.missing.find((m) => m.key === 'decision')?.why, 'needs-decision');
  assert.deepEqual(noRef.calls, []);

  const withRef = { ...ticked, 'Approving decision': '#5' };
  const good = stub(() => decisionIssue({}));
  const ok = await formGate({ issue: { body: packetBody(withRef) }, gh: good });
  assert.equal(ok.ok, true, ok.reason);
  assert.deepEqual(good.calls, [['GET', '/repos/{repo}/issues/5']]);

  const cases = [
    decisionIssue({ state_reason: 'not_planned' }),
    null,
    decisionIssue({ body: body([['What happened', 'x'.repeat(30)]]) }),
    decisionIssue({ pull_request: {} }),
  ];
  for (const reply of cases) {
    const gate = await formGate({
      issue: { body: packetBody(withRef) },
      gh: stub(() => reply),
    });
    assert.equal(gate.missing.find((m) => m.key === 'decision')?.why, 'needs-decision', JSON.stringify(reply));
  }

  const thrown = stub(() => { throw new Error('network refused'); });
  const failed = await formGate({ issue: { body: packetBody(withRef) }, gh: thrown });
  assert.equal(failed.missing.find((m) => m.key === 'decision')?.why, 'needs-decision');
});

test('decision-needed-client: a client patch needs a decision with no escalation box ticked', async () => {
  const gh = stub();
  const gate = await formGate({ issue: { body: packetBody({ 'Client impact': 'needs a client patch' }) }, gh });
  assert.equal(gate.ok, false);
  assert.equal(gate.missing.find((m) => m.key === 'decision')?.why, 'needs-decision');
  assert.deepEqual(gh.calls, []);
});

test('checkDecision: any throw or odd reply is not ok', async () => {
  const thrown = stub(() => { throw new Error('boom'); });
  assert.deepEqual(await checkDecision({ gh: thrown, ref: 5, map }), { ref: 5, ok: false });
  const open = stub(() => decisionIssue({ state: 'open', state_reason: null }));
  assert.deepEqual(await checkDecision({ gh: open, ref: 5, map }), { ref: 5, ok: false });
  const good = stub(() => decisionIssue({}));
  assert.deepEqual(await checkDecision({ gh: good, ref: 5, map }), { ref: 5, ok: true });
});

test('decisionRef: a needed decision yields its number, otherwise null', () => {
  const parsed = parseSections(packetBody({ 'Escalation triggers': '- [x] Wire crypto change', 'Approving decision': '#5' }));
  assert.equal(decisionRef('packet', parsed, map, 'fixture/cimmeria'), 5);
  const plain = parseSections(packetBody({ 'Approving decision': '#5' }));
  assert.equal(decisionRef('packet', plain, map, 'fixture/cimmeria'), null);
});

test('duplicate: a second Steps section is a duplicate, and the first one wins', async () => {
  const doubled = packetBody() + body([['Steps', 'Again.']]);
  const gate = await formGate({ issue: { body: doubled }, gh: stub() });
  assert.equal(gate.ok, false);
  assert.equal(gate.missing.find((m) => m.key === 'steps')?.why, 'duplicate');
});

test('short-description: a description under 20 non-space characters is invalid', async () => {
  const gate = await formGate({ issue: { body: packetBody({ Description: 'x'.repeat(10) }) }, gh: stub() });
  assert.equal(gate.missing.find((m) => m.key === 'description')?.why, 'invalid');
});

test('depends: refs are a list, and a word is invalid', async () => {
  const good = await formGate({ issue: { body: packetBody({ 'Depends on': '#3, #4' }) }, gh: stub() });
  assert.deepEqual(good.form.fields.depends, [3, 4]);
  const bad = await formGate({ issue: { body: packetBody({ 'Depends on': 'soon' }) }, gh: stub() });
  assert.equal(bad.missing.find((m) => m.key === 'depends')?.why, 'invalid');
});

test('bug-soft: a bug with only its description passes and lists its gaps', async () => {
  const issue = { body: body([['What happened', 'x'.repeat(25)]]) };
  const gate = await formGate({ issue, gh: stub() });
  assert.equal(gate.ok, true);
  assert.equal(gate.form.mode, 'soft');
  assert.equal(gate.form.kind, 'bug');
  for (const key of ['repro', 'evidence', 'acceptance']) {
    assert.ok(gate.form.gaps.some((g) => g.key === key && g.why === 'absent'), key);
  }
});

test('human-forms: campaign, wave and decision bodies are not worked', async () => {
  const bodies = [
    body([['Campaign slug', 'factory-demo'], ['Goal', 'Ship the thing.']]),
    body([['Wave number', '3'], ['Part of', '#2'], ['Ships as', 'One integration-branch PR'], ['Merge order', 'IT-01']]),
    body([['Decision needed', 'x'.repeat(25)]]),
  ];
  for (const text of bodies) {
    const gate = await formGate({ issue: { body: text }, gh: stub() });
    assert.equal(gate.ok, false);
    assert.equal(gate.code, 'UNSUPPORTED_KIND');
  }
});

test('per-kind-codes: a strict form refuses with its own code', async () => {
  const cases = {
    research: [body([['Question', '0123456789'], ['Why it matters', 'x'], ['Game systems impacted', 'Launcher'],
      ['Docs already checked', 'x'], ['Deliverable', 'Doc update'], ['Acceptance criteria', 'x']]), 'RESEARCH_FORM_INCOMPLETE'],
    docs: [body([['Docs to change', 'x'], ['Description', '0123456789'], ['Evidence and sources', 'x'],
      ['Acceptance criteria', 'x']]), 'DOCS_FORM_INCOMPLETE'],
    chore: [body([['Chore', 'x'], ['Description', '0123456789'], ['Evidence and sources', 'x'],
      ['Acceptance criteria', 'x']]), 'CHORE_FORM_INCOMPLETE'],
  };
  for (const [form, [text, code]] of Object.entries(cases)) {
    const gate = await formGate({ issue: { body: text }, gh: stub() });
    assert.equal(gate.ok, false, form);
    assert.equal(gate.code, code, form);
    assert.equal(gate.missing.find((m) => m.key === 'description')?.why, 'invalid', form);
  }
});

test('refusal-table: one unique code per strict form, and none is the old packet code', () => {
  assert.ok(Object.isFrozen(FORM_REFUSALS));
  const values = Object.values(FORM_REFUSALS);
  assert.equal(new Set(values).size, 4);
  assert.ok(!values.includes('INCOMPLETE_PACKET'));
  const strict = Object.entries(map.forms).filter(([, f]) => f.mode === 'strict').map(([id]) => id);
  assert.deepEqual(Object.keys(FORM_REFUSALS).sort(), strict.sort());
});

test('crlf-body: a packet with CRLF line endings is still valid', async () => {
  const gate = await formGate({ issue: { body: packetBody().replace(/\n/g, '\r\n') }, gh: stub() });
  assert.equal(gate.ok, true, gate.reason);
});

test('validateForm: the human and freeform results carry no field checks', () => {
  const parsed = parseSections(body([['Campaign slug', 'x']]));
  assert.equal(validateForm('campaign', parsed, map).code, 'UNSUPPORTED_KIND');
  assert.deepEqual(fieldOptions(map.forms.packet.fields.find((f) => f.key === 'systems'), map), Object.keys(map.systems));
});

/** A complete Chore, Research and Docs body: the strict forms whose kind comes from the form itself. */
const CHORE = body([['Chore', 'Tidy the tests'], ['Description', 'Split the admission tests by form.'],
  ['Evidence and sources', 'policy.test.mjs'], ['Acceptance criteria', 'Tests pass.']]);
const RESEARCH = body([['Question', 'Does the size gate need a limit?'], ['Why it matters', 'Oversized packets.'],
  ['Game systems impacted', 'Launcher'], ['Docs already checked', 'design.md'], ['Deliverable', 'Doc update'],
  ['Acceptance criteria', 'The answer is written down.']]);
const DOCS = body([['Docs to change', 'design.md'], ['Description', 'Note the admission gate in the design.'],
  ['Evidence and sources', 'design.md'], ['Acceptance criteria', 'The section names the gate.']]);
const BUG = body([['What happened', 'x'.repeat(30)]]);

test('kind-shown: a strict form at the top of the body gives its kind, with LF, CRLF or a BOM', async () => {
  for (const [form, text] of Object.entries({ packet: packetBody(), chore: CHORE, research: RESEARCH, docs: DOCS })) {
    for (const variant of [text, text.replace(/\n/g, '\r\n'), '\uFEFF' + text, text.replace(/\n\n/g, '\n')]) {
      const gate = await formGate({ issue: { body: variant }, gh: stub() });
      assert.deepEqual([gate.form?.form, gate.form?.kind], [form, 'chore'], JSON.stringify(variant.slice(0, 40)));
    }
  }
});

test('kind-hidden: a strict form after any other text gives no kind, however that text hides it', async () => {
  const openers = ['<!--\n', '<!-- a --><!--\n', '--> <!--\n', '<div><!--\n', '- <!--\n', '> <!--\n', '<?\n', '<![CDATA[\n',
    '<div title="\n', 'Logs <details><summary></summary>\n\n', '```\nx\n```\u00a0\n```\n<!--\n```\n',
    '<img src="a">\n\u00a0\n```\n<!--\n```\n', '\u00a0\n', 'Intro line\n\n'];
  for (const opener of openers) {
    const gate = await formGate({ issue: { body: `${opener}${CHORE}### x\n-->\n\n${BUG}` }, gh: stub() });
    assert.deepEqual([gate.ok, gate.form?.form, gate.form?.kind], [true, 'chore', null], JSON.stringify(opener));
  }
});

test('kind-hidden-packet: a packet whose Work kind is hidden or out of order gives no kind', async () => {
  const hidden = packetBody().replace('### Part of', '### Notes\n\n<!--\n\n### Part of')
    .replace('### Description', '### x\n-->\n\n### Description');
  const [first, ...rest] = packetPairs();
  for (const text of [hidden, body([...rest, first])]) {
    const gate = await formGate({ issue: { body: text }, gh: stub() });
    assert.deepEqual([gate.ok, gate.form?.form, gate.form?.kind], [true, 'packet', null], gate.reason);
  }
  for (const value of ['<!--', '`', '~~~', '> x', '- x', '[a]: <', '\u00a0']) {
    assert.equal(headShowsKind(packetBody({ Host: value }), map.forms.packet), false, value);
  }
});

test('kind-head-fields: every strict form starts with its signature, and only one-line fields precede the kind', () => {
  for (const [id, form] of Object.entries(map.forms).filter(([, f]) => f.mode === 'strict')) {
    assert.equal(form.fields[0].label, form.signature, id);
    const last = form.kindFrom ? form.fields.findIndex((field) => field.key === form.kindFrom) : 0;
    assert.ok(last >= 0, id);
    for (const field of form.fields.slice(0, last)) assert.ok(['input', 'dropdown'].includes(field.type), `${id}: ${field.key}`);
  }
});

test('html-still-gated: raw HTML in a strict form does not skip the refusal', async () => {
  for (const tag of ['<br>', '<details>']) {
    const text = body([['Chore', 'Tidy the tests'], ['Description', `Split the admission tests by form.\n${tag}`],
      ['Evidence and sources', 'policy.test.mjs']]);
    const gate = await formGate({ issue: { body: text }, gh: stub() });
    assert.equal(gate.ok, false, tag);
    assert.match(gate.code, /CHORE/, tag);
  }
});
