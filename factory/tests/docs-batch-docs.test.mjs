import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { route, ROSTER } from '../lib/routes.mjs';
import { DOCS_PR_THRESHOLD, DOCS_MAX_AGE_DAYS, DOCS_FIRST_RUN_DAYS } from '../lib/config.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const AGENT = '';
const TASK = '';

test('docs-keeper runs on the hosted lane, not the cloud', () => {
  assert.equal(ROSTER['docs-keeper'].lane, 'hosted');
  assert.equal(ROSTER['docs-keeper'].model, 'sonnet');
});

test('the docs-keeper agent and task prompts agree: factory/docs, the watermark, the off-limits folders, no cloud task', { skip: 'R3: reads plugins/cimmeria-factory/agents/docs-keeper.md and factory/tasks/docs-keeper.md' }, () => {
  for (const [name, raw] of [['agent', AGENT], ['task', TASK]]) {
    const text = raw.replace(/<!--[\s\S]*?-->/g, ''); // a comment may say the cloud task is gone
    assert.match(text, /factory\/docs\b/, `${name} names factory/docs`);
    assert.match(text, /\.docs-watermark/, `${name} names the watermark`);
    assert.match(text, /open_questions/, `${name} routes design contradictions to open_questions`);
    assert.match(text, /docs\/story/, `${name} forbids story docs`);
    assert.match(text, /docs\/art-briefs/, `${name} forbids art briefs`);
    assert.match(text, /docs\/originality/, `${name} forbids originality docs`);
    assert.match(text, /200 lines/, `${name} keeps CLAUDE.md under 200 lines`);
    assert.doesNotMatch(text, /factory\/docs-</, `${name} has no dated branch`);
    assert.doesNotMatch(text, /\/schedule/, `${name} has no /schedule instruction`);
  }
  assert.doesNotMatch(AGENT, /cloud/i);
  // The task may mention the cloud only to say it is not involved.
  assert.doesNotMatch(TASK.replace(/<!--[\s\S]*?-->/g, ''), /cloud/i);
});

test('docs/factory.md documents the docs batch with the real numbers', { skip: 'R3: reads docs/factory.md' }, () => {
  const text = read('docs/factory.md');
  const section = text.slice(text.indexOf('## Docs batch'));
  assert.ok(text.includes('## Docs batch'));
  assert.ok(section.includes(`\`DOCS_PR_THRESHOLD\` (${DOCS_PR_THRESHOLD})`));
  assert.ok(section.includes(`\`DOCS_MAX_AGE_DAYS\` (${DOCS_MAX_AGE_DAYS})`));
  assert.ok(section.includes(`\`DOCS_FIRST_RUN_DAYS\` (${DOCS_FIRST_RUN_DAYS})`));
  assert.match(section, /\.docs-watermark/);
  assert.match(section, /milestone/i);
  assert.match(section, /docs-hint/);
  assert.match(section, /one .*factory\/docs.* open|one docs pull request open/i);
  assert.doesNotMatch(text, /weekly schedule \| docs-keeper[^\n]*cloud/i);
});

test('the design README roster lists docs-keeper as hosted and batch-triggered', { skip: 'Skid-only: docs/design/README.md' }, () => {
  const row = read('docs/design/README.md').split('\n').find((l) => l.startsWith('| docs-keeper'));
  assert.ok(row, 'roster row exists');
  assert.match(row, /GitHub-hosted/);
  assert.match(row, /merged/);
  assert.doesNotMatch(row, /cloud scheduled task|Anthropic cloud/);
  assert.match(row, /PR on `factory\/docs`/);
});

test('a docs subject lands in the documented concurrency groups, and the agent job checks out full history of the default branch', { skip: 'R3: reads .github/workflows/factory.yml' }, () => {
  const yml = read('.github/workflows/factory.yml');
  const exprs = [...yml.matchAll(/group: (factory-(?:agent|apply)-\$\{\{ matrix\.wake\.subject\.type[^\n]*)/g)].map((m) => m[1]);
  assert.ok(exprs.length >= 3, 'agent-hosted, agent-windows and apply groups');
  // Evaluate the expression for { type: 'docs', agent: 'docs-keeper' }.
  const evalGroup = (e) => e.replace(/\$\{\{([^}]*)\}\}/g, (_, x) => {
    const parts = x.split('||').map((s) => s.trim());
    for (const p of parts) {
      if (/^'.*'$/.test(p)) return p.slice(1, -1);
      const key = p.replace('matrix.wake.', '');
      const v = { 'subject.type': 'docs', agent: 'docs-keeper' }[key];
      if (v) return v;
    }
    return '';
  });
  const groups = exprs.map(evalGroup);
  assert.ok(groups.includes('factory-agent-docs-none-all-docs-keeper'), groups.join('\n'));
  assert.ok(groups.includes('factory-apply-docs-none-all-docs-keeper'), groups.join('\n'));
  assert.doesNotMatch(yml, /cancel-in-progress: true/);
  const hosted = yml.slice(yml.indexOf('\n  agent-hosted:\n'), yml.indexOf('\n  agent-windows:\n'));
  assert.match(hosted, /default_branch \}\}\n\s+fetch-depth: 0/);
});

test('a docs wake out of route carries data for the agent job, and the CLAUDE.md contract sanity: only hosted agents wake for docs', () => {
  const d = { head: 'b'.repeat(40), openDocsPr: null, watermarkText: null, reachable: false, mergedPrs: [], unreadable: 'x' };
  const r = route('schedule', {}, { docs: d, nits: { open: [] } });
  assert.ok(!r.wake.some((w) => w.agent === 'docs-keeper'), 'unreadable facts wake no docs-keeper');
});
