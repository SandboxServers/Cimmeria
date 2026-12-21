// Unit tests for the per-stage model and effort (D-FW41 to D-FW43). The refused model names are listed here only as
// values the check must refuse.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ROSTER } from '../../lib/routes.mjs';
import { agentEnv } from '../../cimmeria/agent-env.mjs';
import { EFFORTS, MODEL_RE, STAGE_DEFAULTS, stageConfigRefusal, stageModel, stageVar } from '../../cimmeria/stage-models.mjs';
import { EFFORTS as STATUS_EFFORTS } from '../../cimmeria/status-v2.mjs';

test('STAGE_DEFAULTS has exactly the roles of ROSTER', () => {
  assert.deepEqual(Object.keys(STAGE_DEFAULTS).sort(), Object.keys(ROSTER).sort());
});

test('stage-models and status-v2 accept the same efforts', () => {
  assert.deepEqual([...EFFORTS], [...STATUS_EFFORTS]);
});

test('every default is a Claude model in MODEL_RE, and no default is opus', () => {
  for (const [agent, def] of Object.entries(STAGE_DEFAULTS)) {
    assert.match(def.model, MODEL_RE, agent);
    assert.notEqual(def.model, 'opus', agent);
    assert.ok(EFFORTS.includes(def.effort), agent);
  }
});

test('the triage default is haiku at high effort', () => {
  assert.deepEqual(stageModel('triage', {}), { model: 'haiku', effort: 'high' });
});

test('a wake built from the ROSTER still resolves triage to haiku at high when no variable is set', () => {
  // Live R2 ran triage at low: route() copies ROSTER into the wake and the wake outranks the default.
  assert.deepEqual({ model: ROSTER.triage.model, effort: ROSTER.triage.effort }, STAGE_DEFAULTS.triage);
  assert.deepEqual(stageModel('triage', {}, { agent: 'triage', ...ROSTER.triage }), { model: 'haiku', effort: 'high' });
});

test('FACTORY_EFFORT_TRIAGE sets the effort of triage', () => {
  assert.equal(stageModel('triage', { FACTORY_EFFORT_TRIAGE: 'max' }).effort, 'max');
});

test('FACTORY_MODEL_REVIEW_FIXER reaches review-fixer by its full id', () => {
  assert.equal(stageModel('review-fixer', { FACTORY_MODEL_REVIEW_FIXER: 'claude-sonnet-5-5' }).model, 'claude-sonnet-5-5');
});

test('a wake model beats the default and loses to the repo variable', () => {
  assert.equal(stageModel('review-fixer', {}, { model: 'haiku' }).model, 'haiku');
  assert.equal(stageModel('review-fixer', { FACTORY_MODEL_REVIEW_FIXER: 'opus' }, { model: 'haiku' }).model, 'opus');
});

test('an empty FACTORY_MODEL_TRIAGE gives the default model', () => {
  assert.equal(stageModel('triage', { FACTORY_MODEL_TRIAGE: '' }).model, 'haiku');
});

test('stageVar upper-cases the role and turns - into _', () => {
  assert.equal(stageVar('MODEL', 'review-fixer'), 'FACTORY_MODEL_REVIEW_FIXER');
  assert.equal(stageVar('EFFORT', 'triage'), 'FACTORY_EFFORT_TRIAGE');
});

test('stageModel returns null for a role that is not in STAGE_DEFAULTS', () => {
  assert.equal(stageModel('nosuch', {}), null);
});

test('stageConfigRefusal refuses a non-Claude model', () => {
  for (const v of ['fable', 'claude-fable-5-2', 'mythos', 'gpt-6.3-astra', 'mai-code-2']) {
    assert.match(stageConfigRefusal({ FACTORY_MODEL_TRIAGE: v }), /is not a Claude model/, v);
  }
});

test('stageConfigRefusal refuses an effort outside EFFORTS', () => {
  assert.match(stageConfigRefusal({ FACTORY_EFFORT_TRIAGE: 'ultra' }), /is not one of low/);
});

test('stageConfigRefusal refuses a variable that names no stage', () => {
  assert.match(stageConfigRefusal({ FACTORY_MODEL_NOSUCH: 'haiku' }), /names no factory stage/);
});

test('stageConfigRefusal passes a clean environment, with empty values and the mode variable', () => {
  assert.equal(stageConfigRefusal({ FACTORY_MODEL: 'claude', FACTORY_MODEL_TRIAGE: '', FACTORY_EFFORT_VERIFY: 'xhigh' }), null);
});

test('the stage variables never reach the model process', () => {
  const env = agentEnv({ ...process.env, FACTORY_MODEL_TRIAGE: 'haiku', FACTORY_EFFORT_TRIAGE: 'high' }, 'triage', 1);
  assert.equal('FACTORY_MODEL_TRIAGE' in env, false);
  assert.equal('FACTORY_EFFORT_TRIAGE' in env, false);
});
