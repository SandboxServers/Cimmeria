// D-FW41 to D-FW43: the per-stage Claude model and effort. The defaults follow the donor survey in
// docs/analysis/factory-wiring/worknotes/stage-models.md; a repo variable FACTORY_MODEL_<ROLE> or FACTORY_EFFORT_<ROLE>
// overrides them. Claude models only: no other provider's model is ever accepted. Imports nothing.

/** EFFORTS: the effort levels a stage may run at. */
export const EFFORTS = Object.freeze(['low', 'medium', 'high', 'xhigh', 'max']);

/** MODEL_RE: a Claude model by CLI alias (haiku, sonnet, opus) or by a full claude-<family>-<version> id. */
export const MODEL_RE = /^(haiku|sonnet|opus|claude-(haiku|sonnet|opus)-[0-9][0-9a-z.-]{0,40})$/;

const stage = (model, effort) => Object.freeze({ model, effort });

/** STAGE_DEFAULTS: the model and effort of each of the 18 roles of ROSTER (factory/lib/routes.mjs), when no variable or wake sets them. */
export const STAGE_DEFAULTS = Object.freeze({
  'triage': stage('haiku', 'high'),
  'spec-writer': stage('sonnet', 'high'),
  'architect': stage('sonnet', 'high'),
  'review-fixer': stage('sonnet', 'high'),
  'cpp-implementer': stage('sonnet', 'high'),
  'content-builder': stage('sonnet', 'high'),
  'story-writer': stage('sonnet', 'high'),
  'test-engineer': stage('sonnet', 'high'),
  'code-reviewer': stage('sonnet', 'medium'),
  'originality-reviewer': stage('sonnet', 'medium'),
  'perf-sentinel': stage('sonnet', 'medium'),
  'build-doctor': stage('sonnet', 'high'),
  'playtest-analyst': stage('sonnet', 'medium'),
  'release-captain': stage('sonnet', 'medium'),
  'docs-keeper': stage('sonnet', 'medium'),
  'verify': stage('sonnet', 'medium'),
  'nit-sweeper': stage('sonnet', 'medium'),
  'line-reviewer': stage('sonnet', 'medium'),
});

const present = (value) => typeof value === 'string' && value.length > 0;

/** stageVar: the repo variable of a stage: kind is 'MODEL' or 'EFFORT', agent the role (`-` becomes `_`, upper-cased). */
export function stageVar(kind, agent) {
  return `FACTORY_${kind}_${agent.toUpperCase().replaceAll('-', '_')}`;
}

/**
 * stageConfigRefusal: the first bad FACTORY_MODEL_* or FACTORY_EFFORT_* entry of `env` (keys in sorted order), or
 * null. An empty value is skipped. A variable that names no stage, a model that is not a Claude model, or an effort
 * outside EFFORTS is refused. The refusal text never prints more than 32 characters of the value.
 */
export function stageConfigRefusal(env = process.env) {
  for (const key of Object.keys(env).sort()) {
    const m = /^FACTORY_(MODEL|EFFORT)_(.+)$/.exec(key);
    if (!m || !present(env[key])) continue;
    const kind = m[1];
    const role = Object.keys(STAGE_DEFAULTS).find((agent) => stageVar(kind, agent) === key);
    if (!role) return `invalid configuration: ${key} names no factory stage`;
    const v = env[key];
    const shown = JSON.stringify(v.slice(0, 32));
    if (kind === 'MODEL' && !MODEL_RE.test(v)) {
      return `invalid configuration: ${key} ${shown} is not a Claude model (haiku, sonnet, opus or a claude-haiku-, claude-sonnet- or claude-opus- id)`;
    }
    if (kind === 'EFFORT' && !EFFORTS.includes(v)) {
      return `invalid configuration: ${key} ${shown} is not one of ${EFFORTS.join(', ')}`;
    }
  }
  return null;
}

/**
 * stageModel: { model, effort } for a known role. The repo variable wins, then the wake's model and effort, then the
 * default. null for a role that is not in STAGE_DEFAULTS.
 */
export function stageModel(agent, env = process.env, wake = {}) {
  if (!Object.hasOwn(STAGE_DEFAULTS, agent)) return null;
  const def = STAGE_DEFAULTS[agent];
  const pick = (...values) => values.find(present);
  return {
    model: pick(env[stageVar('MODEL', agent)], wake?.model, def.model),
    effort: pick(env[stageVar('EFFORT', agent)], wake?.effort, def.effort),
  };
}
