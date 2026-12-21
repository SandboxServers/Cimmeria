// Factory issue templates (IT-13a): tests for the deterministic form facts line (design § 2.7).
// Fixture repo and invented logins only. Nothing here reaches the network.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formFacts } from '../../cimmeria/form-check.mjs';

/** Render `### <label>` sections, each followed by its value. An empty value leaves the section empty. */
function body(pairs) {
  return pairs.map(([label, value]) => `### ${label}\n\n${value}\n\n`).join('');
}

/** A bug body with Steps to reproduce and Evidence and sources empty. */
const BUG_EMPTY = body([
  ['What happened', 'The door stays shut after the patch.'],
  ['Steps to reproduce', ''],
  ['Expected behaviour', 'The door opens.'],
  ['Evidence and sources', ''],
  ['Client impact', 'Free (server-side only)'],
  ['Acceptance criteria', 'The door opens on use.'],
]);

/** A packet body that passes the strict packet form, selecting two systems (one with authority). */
const PACKET_OK = body([
  ['Packet ID', 'IT-13'],
  ['Part of', '#2'],
  ['Depends on', 'none'],
  ['Agent', 'packet-coder'],
  ['Host', 'windows'],
  ['Work kind', 'systems'],
  ['Description', 'Route the door timer through the combat rules.'],
  ['Game systems impacted', 'Combat and abilities, Missions and dialogs'],
  ['Evidence and sources', 'Contract C3 in the campaign folder.'],
  ['Client impact', 'Free (server-side only)'],
  ['Escalation triggers', '- [ ] New opcode or wire message'],
  ['Lab usage', 'none'],
  ['Files touched (hint)', 'factory/cimmeria/form-check.mjs'],
  ['Steps', '1. Write the module.'],
  ['Expected behaviour', 'The timer fires.'],
  ['Acceptance criteria', 'Tests pass.'],
  ['How to verify', 'npm run test:factory'],
  ['Non-goals', 'none'],
  ['Open questions', 'none'],
  ['Size', 'Fits one packet (about 40k working tokens or less)'],
  ['Exit criteria', '- [ ] A guard test fails when the fix is reverted'],
]);

test('a bug with empty Steps and Evidence: the facts line names both gaps', () => {
  assert.equal(
    formFacts({ body: BUG_EMPTY }),
    'Form facts (deterministic): form=bug; kind=bug; systems=-; advisors=-; lab=none; host=-; '
      + 'gaps=repro:empty, evidence:empty',
  );
});

test('a packet selecting an authority system: advisors end with server-authority-enforcer', () => {
  assert.equal(
    formFacts({ body: PACKET_OK }),
    'Form facts (deterministic): form=packet; kind=systems; systems=Combat and abilities, Missions and dialogs; '
      + 'advisors=combat-systems-advisor, mission-systems-advisor, server-authority-enforcer; lab=none; host=windows; '
      + 'gaps=none',
  );
});

test('a freeform body: no facts line', () => {
  assert.equal(formFacts({ body: 'Just some words with no headings at all.' }), null);
  assert.equal(formFacts({ body: '' }), null);
  assert.equal(formFacts({}), null);
});

test('the facts line never carries body text: a marker in Description stays out', () => {
  const marked = body([
    ['What happened', 'MARKER-7f3a The door stays shut after the patch.'],
    ['Steps to reproduce', '1. Open the door.'],
    ['Expected behaviour', 'The door opens.'],
    ['Evidence and sources', 'A log line.'],
    ['Client impact', 'Free (server-side only)'],
    ['Acceptance criteria', 'The door opens on use.'],
  ]);
  const line = formFacts({ body: marked });
  assert.ok(line.startsWith('Form facts (deterministic): form=bug;'));
  assert.equal(line.includes('MARKER-7f3a'), false);
  assert.equal(line.includes('Open the door'), false);
});

test('a packet that does not start the body: the facts line names no kind', () => {
  const line = formFacts({ body: `<!--\n${PACKET_OK}### x\n-->\n\nA visible report.\n` });
  assert.ok(line.startsWith('Form facts (deterministic): form=packet; kind=-;'), line);
});
