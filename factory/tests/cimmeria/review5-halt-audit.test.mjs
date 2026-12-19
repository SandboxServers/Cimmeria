// Halt and blocker audit (AR5.8, C38): every label that halts or blocks a thread says why and how to resume.
// The scan covers the factory's own modules; the stop-notice test pins the text the scan checks for.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { stopEffects } from '../../lib/effects.mjs';
import { LABELS } from '../../lib/config.mjs';

const FACTORY = fileURLToPath(new URL('../../', import.meta.url));
const DIRS = ['lib', 'commands', 'cimmeria'];
const HIT = /labels:\s*\[\s*LABELS\.(halted|blocker)\s*\]/;
const RESUME = /\b(remove|re-add)[^\n]*\$\{LABELS\.(halted|blocker|specApproved)\}/i;

/** Every .mjs file directly under the three scanned directories, as repo-relative paths with their lines. */
function scannedFiles() {
  return DIRS.flatMap((dir) => readdirSync(join(FACTORY, dir))
    .filter((f) => f.endsWith('.mjs'))
    .map((f) => ({ rel: `factory/${dir}/${f}`, lines: readFileSync(join(FACTORY, dir, f), 'utf8').split('\n') })));
}

test('AR5.8 every halt or blocker label comes with a why and a resume step', () => {
  const failing = [];
  let hits = 0;
  for (const { rel, lines } of scannedFiles()) {
    lines.forEach((line, i) => {
      if (!HIT.test(line)) return;
      hits += 1;
      const window = lines.slice(Math.max(0, i - 4), Math.min(lines.length, i + 4)).join('\n');
      if (!/human\(/.test(window) && !RESUME.test(window)) failing.push(`${rel}:${i + 1}`);
    });
  }
  assert.ok(hits >= 10, `the scan found ${hits} hits; expected at least 10`);
  assert.deepEqual(failing, []);
});

test('AR5.8 a stop before starting says how to resume', () => {
  const fx = stopEffects('triage', { reason: 'no execution claim' }, { hop: 1, round: 0, subject: { type: 'issue', number: 9 } });
  const comment = fx.find((e) => e.op === 'comment');
  assert.match(comment.body, /Stopped before starting:\*\* no execution claim/);
  assert.match(comment.body, /\*\*Needs you:\*\*/);
  assert.ok(comment.body.includes(LABELS.blocker), `the body names ${LABELS.blocker}`);
  assert.ok(fx.some((e) => e.op === 'addLabels' && e.labels.includes(LABELS.blocker)));
});
