// Offline tests for the code lane work gate: each refusal, the pass cases, and that no case writes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { workGate } from '../../cimmeria/code/work-gate.mjs';

const REPO = 'fixture/cimmeria';
const FORMS = ['packet', 'bug', 'chore'];

// The packet labels with a valid value each, in form order. The systems pick two advisors and one authority.
const PACKET = [
  ['Packet ID', 'IT-03'], ['Part of', '#1999'], ['Depends on', 'none'], ['Agent', 'packet-coder'], ['Host', 'windows'],
  ['Work kind', 'systems'], ['Description', 'Validate the work gate for the factory issues.'],
  ['Game systems impacted', 'Combat and abilities, Database and seeds'], ['Evidence and sources', 'Contract C3 in the campaign folder.'],
  ['Client impact', 'Free (server-side only)'], ['Escalation triggers', '- [ ] New opcode or wire message'],
  ['Lab usage', 'none'], ['Files touched (hint)', 'factory/cimmeria/code/work-gate.mjs'],
  ['Steps', '1. Write the module.'], ['Expected behaviour', 'Issues are refused before a run.'],
  ['Acceptance criteria', '1. Thin issues are refused.\n2. Ready issues pass.'], ['How to verify', 'npm run test:factory'],
  ['Non-goals', 'none'], ['Open questions', 'none'], ['Size', 'Fits one packet (about 40k working tokens or less)'],
  ['Exit criteria', '- [ ] A guard test fails when the fix is reverted'],
];
// A complete bug: the form is soft, so a gap in evidence or client impact does not refuse it.
const BUG = [
  ['What happened', 'The admit step starts a build for an empty issue.'],
  ['Steps to reproduce', '1. Label an issue with no body.'], ['Expected behaviour', 'The build is refused.'],
  ['Evidence and sources', 'A run log from the fixture.'], ['Acceptance criteria', 'The empty issue is refused.'],
  ['Open questions', 'none'],
];
// Complete docs and chore forms: the code lane does not take the docs form.
const DOCS_FORM = [
  ['Docs to change', 'docs/analysis/factory/README.md'], ['Description', 'Explain how the work gate refuses issues.'],
  ['Game systems impacted', 'Factory, CI and tooling'], ['Evidence and sources', 'Contract C3 in the campaign folder.'],
  ['Acceptance criteria', 'The note reads well.'], ['Non-goals', 'none'], ['Open questions', 'none'],
  ['Exit criteria', '- [ ] A guard test fails when the fix is reverted'],
];
const CHORE = [
  ['Chore', 'Tidy the factory notes.'], ['Description', 'Tidy the factory notes.'],
  ['Evidence and sources', 'Contract C3 in the campaign folder.'], ['Acceptance criteria', 'The notes are tidy.'],
  ['Open questions', 'none'], ['Exit criteria', '- [ ] A guard test fails when the fix is reverted'],
];

/** An issue body from label and value rows. */
function bodyOf(rows) {
  return rows.map(([label, value]) => `### ${label}\n\n${value}\n\n`).join('');
}

/** A packet body: `changes` replaces a label's value, and a value of undefined leaves the section out. */
function packetBody(changes = {}) {
  return bodyOf(PACKET.map(([label, value]) => [label, label in changes ? changes[label] : value])
    .filter(([, value]) => value !== undefined));
}

/** The bug body; `drop` names the labels to leave out. */
function bugBody(drop = []) {
  return bodyOf(BUG.filter(([label]) => !drop.includes(label)));
}

/** A live issue with the given body and label names. */
function issueOf(body, labels = []) {
  return { number: 5, state: 'open', title: 'Gate the factory issues', body, labels: labels.map((name) => ({ name })) };
}

/**
 * A `gh` stub: GET of an issue returns `issues[number]`, and any other issue number throws (a 404). Every call is
 * recorded, and any method but GET throws, so a case that writes fails.
 */
function stub(issues = {}) {
  const calls = [];
  return {
    repo: REPO,
    calls,
    async req(method, path) {
      calls.push(`${method} ${path}`);
      if (method !== 'GET') throw new Error(`write refused: ${method} ${path}`);
      const number = Number(/\/issues\/(\d+)$/.exec(path)?.[1]);
      if (!(number in issues)) throw new Error(`404 ${path}`);
      return issues[number];
    },
  };
}

test('a complete packet, bug and chore pass, with their criteria, systems and advisors', async () => {
  const gh = stub();
  const packet = await workGate({ gh, issue: issueOf(packetBody()), forms: FORMS });
  assert.equal(packet.ok, true);
  assert.equal(packet.form, 'packet');
  assert.equal(packet.kind, 'systems');
  assert.deepEqual(packet.criteria.map((c) => c.id), ['AC1', 'AC2']);
  assert.deepEqual(packet.systems, ['Combat and abilities', 'Database and seeds']);
  assert.deepEqual(packet.advisors, ['combat-systems-advisor', 'database-persistence', 'server-authority-enforcer']);

  const bug = await workGate({ gh, issue: issueOf(bugBody()), forms: FORMS });
  assert.equal(bug.ok, true);
  assert.equal(bug.form, 'bug');
  assert.equal(bug.kind, 'bug');
  assert.deepEqual(bug.criteria.map((c) => c.text), ['The empty issue is refused.']);
  assert.deepEqual(bug.advisors, []);

  const chore = await workGate({ gh, issue: issueOf(CHORE.map(([l, v]) => `### ${l}\n\n${v}\n\n`).join('')), forms: FORMS });
  assert.equal(chore.ok, true);
  assert.equal(chore.form, 'chore');
  assert.equal(chore.kind, 'chore');
  assert.equal(chore.criteria.length, 1);
});

test('a bug without reproduction, expected behaviour or acceptance is refused, and the key is named', async () => {
  const gh = stub();
  for (const [drop, key] of [['Steps to reproduce', 'repro'], ['Expected behaviour', 'behaviour'], ['Acceptance criteria', 'acceptance']]) {
    const gate = await workGate({ gh, issue: issueOf(bugBody([drop])), forms: FORMS });
    assert.equal(gate.ok, false, key);
    assert.equal(gate.code, 'FORM_INCOMPLETE', key);
    assert.match(gate.details, new RegExp(`Too thin to build: .*${key}`), key);
  }
});

test('a bug with only an evidence gap passes', async () => {
  const gate = await workGate({ gh: stub(), issue: issueOf(bugBody(['Evidence and sources'])), forms: FORMS });
  assert.equal(gate.ok, true);
});

test('a bug with an open question is refused', async () => {
  const body = bugBody().replace('### Open questions\n\nnone', '### Open questions\n\nShould we split it?');
  const gate = await workGate({ gh: stub(), issue: issueOf(body), forms: FORMS });
  assert.equal(gate.ok, false);
  assert.equal(gate.code, 'FORM_INCOMPLETE');
  assert.match(gate.details, /questions/);
});

test('each not-ready label is refused before any form read, in any case', async () => {
  for (const label of ['needs-spec', 'NEEDS-INFO', 'duplicate']) {
    const gh = stub();
    const gate = await workGate({ gh, issue: issueOf(packetBody({ Steps: undefined }), [label, 'factory:build']), forms: FORMS });
    assert.equal(gate.ok, false, label);
    assert.equal(gate.code, 'ISSUE_NOT_READY', label);
    assert.match(gate.details, new RegExp(label, 'i'), label);
    assert.deepEqual(gh.calls, [], label);
  }
});

test('a closed dependency passes; an open one, and one that answers 404, are refused', async () => {
  const withDepends = packetBody({ 'Depends on': '#3' });
  const closed = await workGate({ gh: stub({ 3: { state: 'closed' } }), issue: issueOf(withDepends), forms: FORMS });
  assert.equal(closed.ok, true);

  const open = await workGate({ gh: stub({ 3: { state: 'open' } }), issue: issueOf(withDepends), forms: FORMS });
  assert.equal(open.ok, false);
  assert.equal(open.code, 'DEPENDENCY_OPEN');
  assert.match(open.details, /#3/);

  const missing = await workGate({ gh: stub({}), issue: issueOf(withDepends), forms: FORMS });
  assert.equal(missing.ok, false);
  assert.equal(missing.code, 'DEPENDENCY_OPEN');
  assert.match(missing.details, /#3/);
});

test('a docs form is refused when forms does not have it', async () => {
  const body = bodyOf(DOCS_FORM);
  const refused = await workGate({ gh: stub(), issue: issueOf(body), forms: FORMS });
  assert.equal(refused.ok, false);
  assert.equal(refused.code, 'FORM_INCOMPLETE');
  assert.equal(refused.details, 'The docs form is not one the code lane takes.');

  const allowed = await workGate({ gh: stub(), issue: issueOf(body), forms: [...FORMS, 'docs'] });
  assert.equal(allowed.ok, true);
});

test('no case writes: every call the gate makes is a GET', async () => {
  const gh = stub({ 3: { state: 'closed' }, 4: { state: 'open' } });
  await workGate({ gh, issue: issueOf(packetBody({ 'Depends on': '#3, #4' })), forms: FORMS });
  await workGate({ gh, issue: issueOf(bugBody(['Steps to reproduce'])), forms: FORMS });
  await workGate({ gh, issue: issueOf(packetBody(), ['needs-spec']), forms: FORMS });
  assert.ok(gh.calls.length > 0);
  assert.ok(gh.calls.every((call) => call.startsWith('GET ')), gh.calls.join('; '));
});

test('a bug that needs a client patch with no approving decision is refused', async () => {
  const body = `${bugBody()}### Client impact\n\nNeeds a client patch\n\n`;
  const gate = await workGate({ gh: stub(), issue: issueOf(body), forms: FORMS });
  assert.equal(gate.ok, false);
  assert.equal(gate.code, 'FORM_INCOMPLETE');
  assert.equal(gate.details, 'Too thin to build: decision.');
});

test('a bug with no acceptance criteria, or too many, is refused with the reason', async () => {
  const withCriteria = (value) => issueOf(bugBody().replace('The empty issue is refused.', value));
  const empty = await workGate({ gh: stub(), issue: withCriteria('- [ ]'), forms: FORMS });
  assert.equal(empty.ok, false);
  assert.equal(empty.code, 'FORM_INCOMPLETE');
  assert.equal(empty.details, 'The issue has no acceptance criteria.');

  const many = Array.from({ length: 31 }, (_, i) => `- Item ${i}`).join('\n');
  const tooMany = await workGate({ gh: stub(), issue: withCriteria(many), forms: FORMS });
  assert.equal(tooMany.ok, false);
  assert.equal(tooMany.code, 'FORM_INCOMPLETE');
  assert.match(tooMany.details, /at most 30/);
});

test('a packet with more than 20 dependencies is refused before any read', async () => {
  const gh = stub();
  const many = Array.from({ length: 21 }, (_, i) => `#${i + 100}`).join(', ');
  const gate = await workGate({ gh, issue: issueOf(packetBody({ 'Depends on': many })), forms: FORMS });
  assert.equal(gate.ok, false);
  assert.equal(gate.code, 'FORM_INCOMPLETE');
  assert.match(gate.details, /more than 20 dependencies/);
  assert.deepEqual(gh.calls, []);
});

test('a form with no work kind is refused', async () => {
  const gate = await workGate({ gh: stub(), issue: issueOf(`Note.\n\n${packetBody()}`), forms: FORMS });
  assert.equal(gate.ok, false);
  assert.equal(gate.code, 'FORM_INCOMPLETE');
  assert.equal(gate.details, 'The form does not name a work kind.');
});

test('a bug with a repeated open-questions heading is refused, even when the first answer is none', async () => {
  const body = bugBody().replace('### Open questions\n\nnone', '### Open questions\n\nnone\n\n### Open questions\n\nShould we split it?');
  const gate = await workGate({ gh: stub(), issue: issueOf(body), forms: FORMS });
  assert.equal(gate.ok, false);
  assert.equal(gate.code, 'FORM_INCOMPLETE');
  assert.match(gate.details, /questions/);
});

test('a bug that needs a client patch with a repeated approving-decision heading is refused', async () => {
  const body = `${bugBody()}### Client impact\n\nNeeds a client patch\n\n### Approving decision\n\nnone\n\n### Approving decision\n\nnone\n\n`;
  const gate = await workGate({ gh: stub(), issue: issueOf(body), forms: FORMS });
  assert.equal(gate.ok, false);
  assert.equal(gate.code, 'FORM_INCOMPLETE');
  assert.match(gate.details, /decision/);
});

test('a bug with a repeated escalation heading is refused, even when the first has nothing checked', async () => {
  const section = (mark) => `### Escalation triggers\n\n- [${mark}] New opcode or wire message\n\n`;
  const gate = await workGate({ gh: stub(), issue: issueOf(`${bugBody()}${section(' ')}${section('x')}`), forms: FORMS });
  assert.equal(gate.ok, false);
  assert.equal(gate.code, 'FORM_INCOMPLETE');
  assert.equal(gate.details, 'Too thin to build: escalation.');
});

test('a bug with a repeated client-impact heading is refused, even when the first answer is free', async () => {
  const body = `${bugBody()}### Client impact\n\nFree (server-side only)\n\n### Client impact\n\nNeeds a client patch\n\n`;
  const gate = await workGate({ gh: stub(), issue: issueOf(body), forms: FORMS });
  assert.equal(gate.ok, false);
  assert.equal(gate.code, 'FORM_INCOMPLETE');
  assert.equal(gate.details, 'Too thin to build: client.');
});
