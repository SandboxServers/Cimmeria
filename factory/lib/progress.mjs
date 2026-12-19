// One comment per agent step: posted when the step starts, edited when it ends.
// Editing instead of posting again keeps the thread to one comment per step and adds no new comment events.

/** `w` is the wake: agent, model, effort, lane, hop, event. */
export const startBody = (w, runUrl) =>
  `⏳ **${w.agent}** started${runUrl ? ` · [watch the run](${runUrl})` : ''}\n\n`
  + `| | |\n|---|---|\n| Model | ${w.model ?? '?'} |\n| Reasoning | ${w.effort ?? '?'} |\n| Lane | ${w.lane ?? '?'} |\n| Triggered by | \`${w.event ?? '?'}\` |\n| Hop | ${w.hop} |\n\n`
  + (w.clearedBlocker ? `Cleared \`blocker\`: this run is the retry. It is set again if the run blocks.\n\n` : '')
  // The reviewer's reason is agent text: no @-mention in it notifies anyone.
  + (w.data?.full_review === true ? `Full review requested by the reviewer: ${String(w.data.reason ?? '').slice(0, 300).replace(/@/g, '@\u200b')}\n\n` : '')
  + `<sub>cimmeria-factory · this comment is replaced with the result</sub>`;

/**
 * Fold the start comment into a step's effects: the first comment on the subject becomes an edit of
 * the start comment; with no comment to make, the start comment says what was done instead.
 */
export function useStartComment(effects, startId, subjectNumber, agent, runUrl) {
  if (!startId) return effects;
  const i = effects.findIndex((e) => e.op === 'comment' && e.issue === subjectNumber);
  if (i >= 0) return effects.map((e, k) => (k === i ? { op: 'updateComment', id: startId, body: e.body } : e));
  const did = [...new Set(effects.map((e) => e.op))].join(', ') || 'nothing to change';
  return [{ op: 'updateComment', id: startId, body: finishedBody(agent, `done (${did})`, runUrl) }, ...effects];
}

export const finishedBody = (agent, what, runUrl) => `**${agent}** ${what}${runUrl ? ` · [run](${runUrl})` : ''}`;
