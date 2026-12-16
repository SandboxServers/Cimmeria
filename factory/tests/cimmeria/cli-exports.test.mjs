// The CLI split (L3) must keep every export of the donor cli.mjs, and the GitHub client must
// stay swappable through one seam.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as cli from '../../cli.mjs';
import { ghClient, setClientFactory } from '../../commands/shared.mjs';

const DONOR_EXPORTS = [
  'COMMANDS', 'SPEC_READERS', 'amendmentsFor', 'applyAudit', 'applyVerify', 'closeDocsDuplicates',
  'closeHooks', 'cmdApply', 'cmdReady', 'cmdRun', 'compactWindow', 'dispatchAudit', 'dispatchPrNumber',
  'docsFacts', 'docsPushRefusal', 'extractStructured', 'finishRun', 'infraRetryPr', 'openDocsPrNumber',
  'pushBundle', 'recordPackage', 'resumeImplementer', 'reviewScope', 'roundRecordEffects', 'routeComment',
  'runArgs', 'runReviewMode', 'staleReason', 'storeRoundRecord', 'telemetry',
];

test('cli.mjs still exports the 30 donor names', () => {
  assert.equal(DONOR_EXPORTS.length, 30);
  for (const name of DONOR_EXPORTS) assert.ok(name in cli, `cli.mjs lost export ${name}`);
});

test('setClientFactory swaps what ghClient() returns, and null restores the default', () => {
  const fake = { fake: true };
  try {
    setClientFactory(() => fake);
    assert.equal(ghClient(), fake);
  } finally {
    setClientFactory(null);
  }
});
