// The pull-request check that a new CLI subcommand is declared in the description. Pure: the base and head cli.mjs
// text and the workflow text are passed in, so no git and no pull request code run here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkSubcommands, declaredNames, commandNames, SUBCOMMAND_LINE } from '../lib/subcommands.mjs';

const cli = (names) => `const COMMANDS = {\n${names.map((n) => `  ${n}: cmd${n.replace(/\W/g, '')},`).join('\n')}\n};\n`;
const BASE = cli(['route', 'run', 'apply', 'push', 'finalize']);
const HEAD_NEW = cli(['route', 'run', 'apply', 'push', 'finalize', 'prune']);
const wf = (sub) => ({ file: '.github/workflows/factory.yml', text: `steps:\n  - run: node factory/cli.mjs ${sub} --wake "$WAKE"\n` });

test('a pull request that adds a subcommand its workflow calls fails without the declaration, and the message shows the line', () => {
  const r = checkSubcommands({ headSource: HEAD_NEW, baseSource: BASE, workflows: [wf('prune')], body: 'Fixes the sweep.' });
  assert.equal(r.ok, false);
  assert.deepEqual(r.added, ['prune']);
  assert.match(r.message, /New CLI subcommands: prune/);
  assert.ok(r.message.includes(`${SUBCOMMAND_LINE} prune`));
  assert.match(r.message, /prune \(\.github\/workflows\/factory\.yml:2\)/);
});

test('the same pull request passes once the description carries the line', () => {
  const r = checkSubcommands({
    headSource: HEAD_NEW, baseSource: BASE, workflows: [wf('prune')],
    body: 'Adds the sweep.\n\nNew CLI subcommands: prune\n',
  });
  assert.equal(r.ok, true);
  assert.deepEqual(r.missing, []);
});

test('a line naming several subcommands declares each of them', () => {
  const head = cli(['route', 'run', 'apply', 'push', 'finalize', 'prune', 'sweep']);
  const workflows = [wf('prune'), wf('sweep')];
  assert.equal(checkSubcommands({ headSource: head, baseSource: BASE, workflows, body: 'New CLI subcommands: prune, sweep' }).ok, true);
  const partial = checkSubcommands({ headSource: head, baseSource: BASE, workflows, body: 'New CLI subcommands: prune' });
  assert.equal(partial.ok, false);
  assert.deepEqual(partial.missing, ['sweep']);
});

test('a pull request that adds no subcommand passes without a line', () => {
  const r = checkSubcommands({ headSource: BASE, baseSource: BASE, workflows: [wf('run')], body: '' });
  assert.equal(r.ok, true);
  assert.deepEqual(r.added, []);
});

test('a pull request that does not touch workflows passes, even if it adds a subcommand', () => {
  const r = checkSubcommands({ headSource: HEAD_NEW, baseSource: BASE, workflows: [], body: '' });
  assert.equal(r.ok, true);
  assert.deepEqual(r.added, []);
});

test('a subcommand added to cli.mjs but called by no changed workflow is not this check\'s business', () => {
  const r = checkSubcommands({ headSource: HEAD_NEW, baseSource: BASE, workflows: [wf('run')], body: '' });
  assert.equal(r.ok, true);
  assert.deepEqual(r.added, []);
});

test('a workflow that calls a subcommand the base already had passes', () => {
  const r = checkSubcommands({ headSource: HEAD_NEW, baseSource: BASE, workflows: [wf('finalize')], body: '' });
  assert.equal(r.ok, true);
});

test('the failure message tells the author to push or reopen, because a description edit does not re-run the check', { skip: 'R3: reads .github/workflows/factory-ci.yml' }, () => {
  // factory-ci.yml triggers on opened, synchronize and reopened only; a description edit (or a UI re-run, which reuses
  // the old payload) leaves the check red. The message must name a step that works.
  const r = checkSubcommands({ headSource: HEAD_NEW, baseSource: BASE, workflows: [wf('prune')], body: '' });
  assert.equal(r.ok, false);
  assert.doesNotMatch(r.message, /edit the description/i);
  assert.match(r.message, /push a commit/);
  assert.match(r.message, /close and reopen/);
  // The trigger the message relies on is the one factory-ci.yml has: no `types:` filter on pull_request.
  const ci = readFileSync(new URL('../.github/workflows/factory-ci.yml', import.meta.url), 'utf8');
  assert.match(ci, /^on:\n {2}pull_request:\n/m);
  assert.doesNotMatch(ci, /types:\s*\[?[^\n]*edited/);
});

test('when the base has no cli.mjs at all, every subcommand the workflows call and head has is new', () => {
  const r = checkSubcommands({ headSource: BASE, baseSource: null, workflows: [wf('route')], body: '' });
  assert.equal(r.ok, false);
  assert.deepEqual(r.added, ['route']);
  assert.match(r.message, /New CLI subcommands: route/);
});

test('declaredNames reads the line anywhere in the body, tolerates CRLF and spacing, and ignores other text', () => {
  assert.deepEqual(declaredNames('New CLI subcommands: a,b , c\r\n'), ['a', 'b', 'c']);
  assert.deepEqual(declaredNames('  New CLI subcommands: a'), []);   // indented: not the line
  assert.deepEqual(declaredNames('new cli subcommands: a'), []);     // case matters: the form is fixed
  assert.deepEqual(declaredNames('Mentions New CLI subcommands: a inline'), []);
  assert.deepEqual(declaredNames(''), []);
  assert.deepEqual(declaredNames(null), []);
});

test('commandNames reads the table in order, quoted names and aliases included, and fails loudly on a table it cannot read', () => {
  const src = "const COMMANDS = {\n  route: cmdRoute,\n  'capture-check': cmdCaptureCheck(x, { y: 1 }),\n  finish: cmdFinalize,\n};\n";
  assert.deepEqual(commandNames(src), ['route', 'capture-check', 'finish']);
  assert.throws(() => commandNames('no table here'), /no `const COMMANDS/);
  assert.throws(() => commandNames('const COMMANDS = {\n  cmdRoute,\n};\n'), /without a name/);
});
