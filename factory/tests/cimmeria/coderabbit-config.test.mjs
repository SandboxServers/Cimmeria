// The CodeRabbit config must not enrich or plan issues on its own (R4-67a). The test reads the file as text;
// it adds no YAML parser.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('coderabbit: issue enrichment and automatic planning are off, planning stays on', () => {
  // Guard: a revert turns enrichment and automatic planning back on.
  const text = readFileSync(new URL('../../../.coderabbit.yaml', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
  const block = [
    'issue_enrichment:',
    '  auto_enrich:',
    '    enabled: false',
    '  planning:',
    '    enabled: true',
    '    auto_planning:',
    '      enabled: false',
  ].join('\n');
  assert.ok(text.includes(block));
});
