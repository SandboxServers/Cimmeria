// A test helper, not a test: the four bot comments of one approved plan, as GitHub gives them.
// The records are made and rendered by the real plan code, so a test changes one thing and sees the reader's answer.
import { inputHash } from '../../cimmeria/approval.mjs';
import { makeRecord, recordSha, renderRecord } from '../../cimmeria/plan/record.mjs';
import { renderPlanStatus } from '../../cimmeria/plan/status.mjs';

export const BOT = 'cimmeria-factory[bot]';
export const BASE_SHA = '3'.repeat(40);
export const DEFAULT_CRITERIA = [
  { id: 'AC1', text: 'The check passes', origin: 'author', check: 'Run the test' },
  { id: 'AC2', text: 'The page says so', origin: 'added', check: 'Read the page' },
];

/**
 * The comments for one approved plan: the planning status (done) and the research, refine and plan records.
 * `change(stage, record)` may alter one record before it is rendered; the `from` links still name the originals.
 * `state` is the state of the status comment.
 * @param {object} [fields]
 * @returns {object[]} GitHub-shaped comments, oldest first
 */
export function approvedComments({
  issue = 2404,
  title = 'Fix the reader',
  body = 'The reader drops a line.',
  criteria = DEFAULT_CRITERIA,
  files = ['docs/guides/example.md'],
  gen = 900,
  run = 456,
  createdAt = '2026-12-01T10:00:00Z',
  botLogin = BOT,
  state = 'done',
  change = (stage, record) => record,
} = {}) {
  const base = { issue, gen, run, base_sha: BASE_SHA, issue_hash: inputHash(body, title) };
  const intake = makeRecord({
    stage: 'intake', ...base, from: [], verdict: 'go',
    data: { title, body, form: 'chore', kind: 'chore', criteria: [], systems: [], advisors: [], comments: [], triage: '' },
  });
  const intakeFrom = { stage: 'intake', sha: recordSha(intake) };
  const research = makeRecord({
    stage: 'research', ...base, from: [intakeFrom], verdict: 'go',
    data: {
      summary: 'The line is dropped by the reader.',
      findings: [{ text: 'The reader keeps one line', source: files[0] }],
      unsupported: [], files: files.map((path) => ({ path, why: 'The reader' })),
      docs: [], risks: [], questions: [],
    },
  });
  const researchFrom = { stage: 'research', sha: recordSha(research) };
  const refine = makeRecord({
    stage: 'refine', ...base, from: [intakeFrom, researchFrom], verdict: 'go',
    data: { summary: 'Two checks.', criteria, out_of_scope: [], risk: 'low', questions: [] },
  });
  const refineFrom = { stage: 'refine', sha: recordSha(refine) };
  const plan = makeRecord({
    stage: 'plan', ...base, from: [intakeFrom, researchFrom, refineFrom], verdict: 'go',
    data: {
      approach: 'Keep the line.',
      parts: [{ id: 'WP1', title: 'Keep it', depends_on: [], criteria: criteria.map((c) => c.id), files, steps: ['Write it'], tests: ['Run it'] }],
      verify: ['node --test'], docs: [], estimate: { files: 1, lines: 10 }, too_big: false, questions: [],
    },
  });

  const records = { research, refine, plan };
  let id = 1000;
  const comment = (body) => ({
    id: (id += 1), body, created_at: createdAt, updated_at: createdAt, user: { login: botLogin },
  });
  const stageComment = (stage) => {
    const record = change(stage, JSON.parse(JSON.stringify(records[stage])));
    return comment(renderRecord(record));
  };
  const stages = ['research', 'refine', 'plan'].map((stage) => stageComment(stage));
  const status = comment(renderPlanStatus({ issue, gen, run, state, stage: 'plan' }));
  return [...stages, status];
}
