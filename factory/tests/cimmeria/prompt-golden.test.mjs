// Triage prompt golden (FR-35): buildPrompt('triage') with fixed inputs equals the checked-in text
// byte for byte. The golden is created by this packet; a later change to it needs a named spec.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildPrompt } from '../../lib/prompts.mjs';

const GOLDEN = join(fileURLToPath(new URL('../fixtures/cimmeria/prompts', import.meta.url)), 'triage.prompt.txt');

const FIXED = {
  subject: { kind: 'issue', number: 91, title: 'Fixed title' },
  hop: 1,
  event: 'issues.labeled',
  data: {},
};

test('buildPrompt triage with fixed inputs equals the golden byte for byte', () => {
  assert.equal(buildPrompt('triage', FIXED), readFileSync(GOLDEN, 'utf8'));
});
