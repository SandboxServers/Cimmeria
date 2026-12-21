// Factory issue templates (IT-08): admission refuses an incomplete issue form and admits a complete one with its form subject.
// Fixture repo and invented logins only. Admission runs against the offline fake GitHub; nothing reaches the network.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { admit, loadPolicy } from '../../cimmeria/policy.mjs';
import { routeGate } from '../../cimmeria/entry.mjs';
import { createFakeGitHub } from '../../cimmeria/fake-github.mjs';
import { renderSkeleton } from '../../cimmeria/form-skeleton.mjs';
import { loadMap } from '../../cimmeria/form-check.mjs';

const MAP = loadMap();
const POLICY = loadPolicy({ FACTORY_MODE: 'triage', FACTORY_BOT_LOGIN: 'fac-bot' });

/** A complete packet, by field label. The Description carries a marker that must never reach the subject. */
const PACKET = {
  'Packet ID': 'IT-08',
  'Part of': '#2',
  'Depends on': 'none',
  Agent: 'packet-coder',
  Host: 'windows',
  'Work kind': 'chore',
  Description: 'Refuse incomplete issue forms at admission. MARKER-7f3a',
  'Game systems impacted': 'Factory, CI and tooling',
  'Evidence and sources': 'Contract C3 in the campaign folder. MARKER-ev-41c9',
  'Client impact': 'Free (server-side only)',
  'Escalation triggers': '- [ ] New opcode or wire message',
  'Lab usage': 'none',
  'Files touched (hint)': 'factory/cimmeria/policy.mjs MARKER-files-92e0',
  Steps: '1. Add the form gate. MARKER-steps-0b57',
  'Expected behaviour': 'Incomplete forms are refused.',
  'Acceptance criteria': 'Tests pass.',
  'How to verify': 'npm run test:factory',
  'Non-goals': 'none',
  'Open questions': 'none',
  Size: 'Fits one packet (about 40k working tokens or less)',
  'Exit criteria': '- [ ] A guard test fails when the fix is reverted',
};

const escapeRe = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * The skeleton of one form with each labelled section filled from `values`. A value of undefined drops the section.
 * Labels not in `values` keep the skeleton text.
 */
function formBody(formId, values) {
  let text = renderSkeleton(formId, MAP);
  for (const field of MAP.forms[formId].fields) {
    if (!Object.hasOwn(values, field.label)) continue;
    const value = values[field.label];
    const section = new RegExp(`### ${escapeRe(field.label)}\\n\\n[\\s\\S]*?(?=### |$)`);
    text = text.replace(section, value === undefined ? '' : `### ${field.label}\n\n${value}\n\n`);
  }
  return text;
}

/** A body of `### label` sections written out in full, for the forms whose skeleton is not needed. */
const pairs = (list) => list.map(([label, value]) => `### ${label}\n\n${value}\n\n`).join('');

/** An opted-in issue 7 with an approver as the opt-in actor, and the pause variable read as unpaused. */
function fixture(body) {
  return createFakeGitHub({
    issues: {
      7: {
        title: 'A real title',
        body,
        labels: ['factory:opt-in'],
        state: 'open',
        comments: [],
        events: [{ event: 'labeled', label: { name: 'factory:opt-in' }, actor: { login: 'boss' }, created_at: '2026-01-01T00:00:00Z' }],
      },
    },
    permissions: { boss: 'admin' },
    variables: { FACTORY_PAUSED: '0' },
  });
}

/** Admit issue 7 with `body` as its live and payload body. The opt-in arrives as an opened delivery by the approver. */
function admitIssue(body) {
  const payload = {
    action: 'opened',
    sender: { login: 'boss', type: 'User' },
    issue: { number: 7, title: 'A real title', body, labels: [{ name: 'factory:opt-in' }] },
  };
  return admit({ event: 'issues', payload }, POLICY, fixture(body));
}

test('1: a packet with no Evidence and sources section is refused PACKET_FORM_INCOMPLETE', async () => {
  const body = formBody('packet', { ...PACKET, 'Evidence and sources': undefined });
  const r = await admitIssue(body);
  assert.equal(r.ok, false);
  assert.equal(r.rejection.code, 'PACKET_FORM_INCOMPLETE');
  assert.equal(r.rejection.missing[0].key, 'evidence');
});

test('2: research, docs and chore bodies with one empty required field are refused with their own code', async () => {
  const research = pairs([
    ['Question', 'Does the size gate need a limit?'],
    ['Why it matters', 'Oversized packets slip through.'],
    ['Game systems impacted', 'Factory, CI and tooling'],
    ['Docs already checked', '_No response_'],
    ['Deliverable', 'Doc update'],
    ['Acceptance criteria', 'The answer is written down.'],
  ]);
  assert.equal((await admitIssue(research)).rejection.code, 'RESEARCH_FORM_INCOMPLETE');

  const docs = pairs([
    ['Docs to change', 'docs/analysis/factory-issue-templates/design.md'],
    ['Description', 'Note the admission gate in the design.'],
    ['Evidence and sources', '_No response_'],
    ['Acceptance criteria', 'The section names the gate.'],
  ]);
  assert.equal((await admitIssue(docs)).rejection.code, 'DOCS_FORM_INCOMPLETE');

  const chore = pairs([
    ['Chore', 'Tidy the admission tests'],
    ['Description', 'Split the admission tests by form.'],
    ['Evidence and sources', 'policy.test.mjs admission cases.'],
    ['Acceptance criteria', '_No response_'],
  ]);
  assert.equal((await admitIssue(chore)).rejection.code, 'CHORE_FORM_INCOMPLETE');
});

test('3: a campaign-form body is refused UNSUPPORTED_KIND', async () => {
  const r = await admitIssue(renderSkeleton('campaign', MAP));
  assert.equal(r.ok, false);
  assert.equal(r.rejection.code, 'UNSUPPORTED_KIND');
});

test('4: a fully filled packet is admitted and subject.form is the packet subject', async () => {
  const r = await admitIssue(formBody('packet', PACKET));
  assert.equal(r.ok, true);
  assert.deepEqual(r.subject.form, {
    form: 'packet',
    mode: 'strict',
    kind: 'chore',
    systems: ['Factory, CI and tooling'],
    lab: 'none',
    host: 'windows',
    partOf: 2,
    gaps: [],
  });
});

test('5: a freeform body is admitted with no form key', async () => {
  const r = await admitIssue(pairs([['Notes', 'A plain report with no template at all.']]));
  assert.equal(r.ok, true);
  assert.equal('form' in r.subject, false);
});

test('6: a soft bug body with an empty Evidence is admitted and its gaps list the evidence field', async () => {
  const r = await admitIssue(pairs([
    ['What happened', 'The shop closes at noon every day. MARKER-soft-6b1d'],
    ['Evidence and sources', '_No response_'],
  ]));
  assert.equal(r.ok, true);
  assert.equal(r.subject.form.mode, 'soft');
  assert.ok(r.subject.form.gaps.some((gap) => gap.key === 'evidence'));
});

test('7: routeGate carries the admitted form onto the wake subject', async () => {
  const r = await admitIssue(formBody('packet', PACKET));
  const out = routeGate(POLICY, r.subject)({ wake: [{ agent: 'triage', subject: { type: 'issue', number: 7 } }] });
  assert.deepEqual(out.wake[0].subject.form, r.subject.form);
});

test('8: the form subject and a refusal hold no free-text value from the body', async () => {
  const markers = ['MARKER-7f3a', 'MARKER-ev-41c9', 'MARKER-files-92e0', 'MARKER-steps-0b57'];
  const r = await admitIssue(formBody('packet', PACKET));
  assert.equal(r.ok, true);
  const subject = JSON.stringify(r.subject.form);
  for (const marker of markers) assert.equal(subject.includes(marker), false, marker);

  const refused = await admitIssue(formBody('packet', { ...PACKET, 'Evidence and sources': undefined }));
  assert.equal(refused.ok, false);
  const rejection = JSON.stringify(refused.rejection);
  for (const marker of markers) assert.equal(rejection.includes(marker), false, marker);

  const soft = await admitIssue(pairs([
    ['What happened', 'The shop closes at noon every day. MARKER-soft-6b1d'],
    ['Evidence and sources', '_No response_'],
  ]));
  assert.equal(soft.ok, true);
  assert.equal(JSON.stringify(soft.subject.form).includes('MARKER-soft-6b1d'), false);
});

test('9: a repeated systems option is carried once on the form subject', async () => {
  const r = await admitIssue(formBody('packet', { ...PACKET, 'Game systems impacted': 'Factory, CI and tooling, Factory, CI and tooling' }));
  assert.equal(r.ok, true);
  assert.deepEqual(r.subject.form.systems, ['Factory, CI and tooling']);
});

test('10: a 20000-piece systems list is admitted in a few seconds, with one systems entry', async () => {
  const list = Array(10000).fill('Factory, CI and tooling').join(', ');
  const started = performance.now();
  const r = await admitIssue(formBody('packet', { ...PACKET, 'Game systems impacted': list }));
  const elapsed = performance.now() - started;
  assert.ok(elapsed < 5000, `took ${Math.round(elapsed)} ms`);
  assert.equal(r.ok, true);
  assert.deepEqual(r.subject.form.systems, ['Factory, CI and tooling']);
});
