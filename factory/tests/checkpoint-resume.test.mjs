// Resume decisions on the real pins.json shape (brief §4, amendments 7757627654 and 7768747870, item 4).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sealManifest, pinFromContract, restoreDecision } from '../lib/checkpoint.mjs';

const brief = { id: '7753557491', sha256: 'b'.repeat(64) };
const plan = { id: '7760000001', sha256: 'p'.repeat(64) };
const amendA = { id: '7757627654', sha256: 'a'.repeat(64) };
const amendB = { id: '7768747870', sha256: 'c'.repeat(64) };

/** The restore-time view of the current contract, built the same way the resolver will build it. */
function currentFrom(contract, extra = {}) {
  const pin = pinFromContract(contract);
  return { specApproved: true, bundleOk: true, briefSha: pin.brief, planSha: pin.plan, amend: pin.amend, ...extra };
}

test('pinFromContract maps the pins.json record to id:sha strings', () => {
  assert.deepEqual(pinFromContract({ brief, plan, amendments: [amendA] }), {
    brief: `${brief.id}:${brief.sha256}`,
    plan: `${plan.id}:${plan.sha256}`,
    amend: [`${amendA.id}:${amendA.sha256}`],
  });
});

test('a contract with plan null is an explicit "none" pin, not a missing one', () => {
  assert.equal(pinFromContract({ brief, plan: null, amendments: [] }).plan, 'none');
  assert.equal(pinFromContract({ brief, amendments: [] }).plan, undefined);
  assert.deepEqual(pinFromContract(undefined), {});
});

test('outcome 1 on the real shape: identical pin resumes after validation, with no plan', () => {
  const contract = { brief, plan: null, amendments: [amendA] };
  const manifest = sealManifest({ contract });
  assert.deepEqual(restoreDecision({ manifest, current: currentFrom(contract) }).action, 'resume');
});

test('a no-plan manifest refuses when the current contract now has a plan', () => {
  const manifest = sealManifest({ contract: { brief, plan: null, amendments: [] } });
  const d = restoreDecision({ manifest, current: currentFrom({ brief, plan, amendments: [] }) });
  assert.equal(d.action, 'refuse');
  assert.match(d.reason, /brief or plan was edited/);
});

test('outcome 1 with no contract on the manifest refuses, not resumes', () => {
  const manifest = sealManifest({ contract: {} });
  const d = restoreDecision({ manifest, current: currentFrom({ brief, plan, amendments: [] }) });
  assert.equal(d.action, 'refuse');
  assert.match(d.reason, /pin is missing/);
});

test('outcome 2 on the real shape: a map-path amendment added by triage restores as a starting point', () => {
  const recorded = { brief, plan, amendments: [amendA] };
  const manifest = sealManifest({ contract: recorded });
  const current = currentFrom({ brief, plan, amendments: [amendA, amendB] }, { addedByTriagePlus: { [amendB.id]: true } });
  const d = restoreDecision({ manifest, current });
  assert.equal(d.action, 'restore-start');
  assert.deepEqual(d.changed, [amendB.id]);
});

test('outcome 2 refuses when the added amendment was not added by triage or higher', () => {
  const manifest = sealManifest({ contract: { brief, plan, amendments: [] } });
  const current = currentFrom({ brief, plan, amendments: [amendB] }, { addedByTriagePlus: { [amendB.id]: false } });
  assert.equal(restoreDecision({ manifest, current }).action, 'refuse');
});

test('outcome 3: an edited plan refuses even when amendments are unchanged', () => {
  const manifest = sealManifest({ contract: { brief, plan, amendments: [amendA] } });
  const editedPlan = { id: plan.id, sha256: 'e'.repeat(64) };
  const d = restoreDecision({ manifest, current: currentFrom({ brief, plan: editedPlan, amendments: [amendA] }) });
  assert.equal(d.action, 'refuse');
});

test('outcome 3: spec:approved gone refuses', () => {
  const contract = { brief, plan, amendments: [] };
  const manifest = sealManifest({ contract });
  assert.equal(restoreDecision({ manifest, current: currentFrom(contract, { specApproved: false }) }).action, 'refuse');
});
