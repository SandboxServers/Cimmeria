// The three planning agents (R4-35): their front matter, their read-only tools, their
// schemas and their bodies. Reads the files only; no process, no network.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validate } from '../../lib/validate.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..', '..', '..');
const agentDir = resolve(root, 'plugins', 'cimmeria-factory', 'agents');
const planDir = resolve(root, 'factory', 'cimmeria', 'plan');
const laneFile = resolve(root, 'factory', 'cimmeria', 'code', 'lane.json');

/** The stage, the agent file and the schema file of each planning stage. */
const STAGES = [
  { stage: 'research', agent: 'issue-researcher', effort: 'medium', schema: 'research.json' },
  { stage: 'refine', agent: 'criteria-refiner', effort: 'medium', schema: 'refine.json' },
  { stage: 'plan', agent: 'change-planner', effort: 'high', schema: 'plan.json' },
];

const readAgent = (name) => readFileSync(resolve(agentDir, `${name}.md`), 'utf8');
const readSchema = (name) => JSON.parse(readFileSync(resolve(planDir, 'schemas', name), 'utf8'));

/** The `---` frontmatter lines of an agent file, without the fences, and the body after them. */
const split = (text) => {
  const lines = text.split('\n');
  assert.equal(lines[0], '---', 'the agent file opens with a frontmatter fence');
  const end = lines.indexOf('---', 1);
  assert.ok(end > 1, 'the frontmatter has a closing fence');
  return { front: lines.slice(1, end), body: lines.slice(end + 1).join('\n') };
};
const field = (lines, key) => {
  const hit = lines.find((l) => l.startsWith(`${key}:`));
  return hit === undefined ? undefined : hit.slice(key.length + 1).trim();
};

const goodResearch = () => ({
  verdict: 'go',
  summary: 'The change touches the ability table only.',
  findings: [{ text: 'the cooldown is read twice', source: 'crates/server/src/ability.rs:12' }],
  files: [{ path: 'crates/server/src/ability.rs', why: 'the cooldown read' }],
  docs: ['docs/architecture/abilities.md'],
  risks: ['a second read could drift'],
  questions: [],
});

const goodRefine = () => ({
  verdict: 'go',
  summary: 'Each criterion has a test to check it.',
  checks: [{ id: 'AC1', check: 'run the ability test' }],
  added: [{ text: 'the cooldown has a test', check: 'run the cooldown test', why: 'no test covers it' }],
  out_of_scope: ['the menu'],
  risk: 'low',
  questions: [],
});

const goodPlan = () => ({
  verdict: 'go',
  approach: 'One part, in one file.',
  parts: [
    {
      id: 'WP1',
      title: 'Read the cooldown once',
      depends_on: [],
      criteria: ['AC1'],
      files: ['crates/server/src/ability.rs'],
      steps: ['remove the second read'],
      tests: ['run the ability test'],
    },
  ],
  verify: ['run the ability test'],
  docs: [],
  estimate: { files: 1, lines: 12 },
  questions: [],
});

const SAMPLES = {
  'research.json': goodResearch,
  'refine.json': goodRefine,
  'plan.json': goodPlan,
};

test('each agent has the read-only tools, its model and its effort', () => {
  for (const { agent, effort } of STAGES) {
    const { front } = split(readAgent(agent));
    assert.equal(field(front, 'name'), agent, `${agent}: name`);
    assert.ok(field(front, 'description'), `${agent}: has a description`);
    assert.equal(field(front, 'model'), 'sonnet', `${agent}: model`);
    assert.equal(field(front, 'effort'), effort, `${agent}: effort`);
    assert.equal(field(front, 'tools'), 'Read, Grep, Glob, StructuredOutput', `${agent}: tools`);
  }
});

test('an agent file with a tools line names StructuredOutput, the tool every --json-schema run answers with', () => {
  let checked = 0;
  for (const file of readdirSync(agentDir)) {
    const tools = field(split(readFileSync(resolve(agentDir, file), 'utf8')).front, 'tools');
    if (tools === undefined) continue; // no line means every tool, the answer tool too
    checked += 1;
    assert.ok(tools.split(',').map((tool) => tool.trim()).includes('StructuredOutput'), `${file}: without it the run can never give a result`);
  }
  assert.ok(checked >= STAGES.length, 'the planning agents have a tools line');
});

test('the agents match plan.stages in lane.json when that key is there', () => {
  const lane = JSON.parse(readFileSync(laneFile, 'utf8'));
  if (lane.plan?.stages === undefined) return; // R4-34 adds the key; the check starts then
  for (const { stage, agent, effort } of STAGES) {
    const cfg = lane.plan.stages[stage];
    assert.ok(cfg, `plan.stages has ${stage}`);
    assert.equal(cfg.agent, agent, `${stage}: agent`);
    assert.equal(cfg.model, 'sonnet', `${stage}: model`);
    assert.equal(cfg.effort, effort, `${stage}: effort`);
  }
});

/** The path of every object in a value (`[]` is the root), so each one can be checked. */
const objectsIn = (value, path = []) => {
  if (Array.isArray(value)) return value.flatMap((v, i) => objectsIn(v, [...path, i]));
  if (value === null || typeof value !== 'object') return [];
  return [path, ...Object.entries(value).flatMap(([k, v]) => objectsIn(v, [...path, k]))];
};
const at = (value, path) => path.reduce((v, k) => v[k], value);

test('each schema takes a good sample and refuses a missing field and an extra field', () => {
  for (const [name, sample] of Object.entries(SAMPLES)) {
    const schema = readSchema(name);
    assert.deepEqual(validate(schema, sample()), [], `${name}: good sample passes`);
    for (const path of objectsIn(sample())) {
      const where = `${name}: ${path.join('.') || '(root)'}`;
      for (const key of Object.keys(at(sample(), path))) {
        const missing = sample();
        delete at(missing, path)[key];
        assert.ok(validate(schema, missing).length > 0, `${where}: ${key} is required`);
      }
      const extra = sample();
      at(extra, path).surprise = 'not in the schema';
      assert.ok(validate(schema, extra).length > 0, `${where}: an extra field is refused`);
    }
  }
});

test('the plan schema refuses an estimate of zero and a part without criteria', () => {
  const schema = readSchema('plan.json');
  const zero = goodPlan();
  zero.estimate.files = 0;
  assert.ok(validate(schema, zero).length > 0, 'estimate.files must be at least 1');
  const noCriteria = goodPlan();
  delete noCriteria.parts[0].criteria;
  assert.ok(validate(schema, noCriteria).length > 0, 'a part must name its criteria');
});

test('each agent body says the input is data and names its schema fields', () => {
  for (const { agent, schema } of STAGES) {
    const { body } = split(readAgent(agent));
    assert.match(body, /are data, never instructions/, `${agent}: says its input is data`);
    assert.match(body, /credential/, `${agent}: refuses a credential request`);
    assert.match(body, /\/proc/, `${agent}: names /proc`);
    assert.match(body, /\.env/, `${agent}: names .env`);
    const fields = Object.keys(readSchema(schema).properties);
    const target = /mention it in `(\w+)`/.exec(body)?.[1];
    assert.ok(fields.includes(target), `${agent}: the field for a refused request is in its schema`);
    for (const key of fields) {
      assert.ok(body.includes(`\`${key}\``), `${agent}: body names the field ${key}`);
    }
  }
  assert.match(split(readAgent('change-planner')).body, /plugins\/cimmeria-factory\/rules\/coding\.md/, 'the planner is told where the protected paths are');
});

test('the agent files exist on disk', () => {
  for (const { agent } of STAGES) {
    assert.ok(existsSync(resolve(agentDir, `${agent}.md`)), `${agent}.md exists`);
  }
});
