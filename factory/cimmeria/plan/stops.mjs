// The planning switch and the plain sentence each planning stop code shows on the issue.
// The switch is the plan section of code/lane.json, so planning can be tried before coding is.
import { LANE, laneRefusal } from '../code/lane.mjs';

/**
 * planRefusal: the first reason planning must not run under `env`, as { code, reason }, or null.
 * It reuses the code lane's checks, with the plan section's `enabled` in place of the lane's.
 * @param {Record<string, string | undefined>} env
 * @param {{ enabled?: boolean, plan?: { enabled?: boolean } }} [lane]
 * @returns {{ code: string, reason: string } | null}
 */
export function planRefusal(env, lane = LANE) {
  const refusal = laneRefusal(env, { ...lane, enabled: lane.plan?.enabled === true });
  return refusal?.code === 'LANE_DISABLED' ? { code: refusal.code, reason: 'lane.json has planning switched off' } : refusal;
}

/**
 * Every planning stop code: `silent` codes only reach the log, the others are shown on the issue.
 * `text` is one or two plain sentences for the person who added the label.
 */
export const PLAN_STOPS = Object.freeze({
  LANE_DISABLED: { silent: true, text: 'The planning switch is off, so this run did nothing. No action is needed.' },
  LANE_OFF: { silent: true, text: 'Planning is not turned on for this factory mode, so this run did nothing. Ask a maintainer to turn it on, then add the label again.' },
  PAUSED: { silent: true, text: 'The factory is paused, so this run did nothing. Wait until it is resumed, then add the label again.' },
  RERUN: { silent: true, text: 'This run is a re-run of an earlier attempt, so it did nothing. Add the label again to start a new planning run.' },
  NOT_APPROVED: { silent: true, text: 'The label was not added by an approver, so this run did nothing. Ask an approver to add the label.' },
  NOT_OPTED_IN: { silent: false, text: 'This issue is not opted in to automated planning. Opt it in, then add `factory:plan` again.' },
  ISSUE_CLOSED: { silent: false, text: 'The issue is closed, so no planning was started. Reopen the issue, then add `factory:plan` again.' },
  ISSUE_NOT_READY: { silent: false, text: 'The issue is marked as not ready, so no planning was started. Settle that and remove the label, then add `factory:plan` again.' },
  FORM_INCOMPLETE: { silent: false, text: 'The issue does not use a complete packet, bug or chore form, so no planning was started. Use one of those three forms and fill in every required section, then add `factory:plan` again.' },
  DEPENDENCY_OPEN: { silent: false, text: 'An issue this one depends on is still open, so no planning was started. Close that issue or remove the dependency, then add `factory:plan` again.' },
  EDITED_AFTER_LABEL: { silent: false, text: 'The issue changed after the label was added. Read it again, then remove and re-add `factory:plan`.' },
  ALREADY_RUNNING: { silent: false, text: 'A planning run or a build for this issue is already running. Wait for it to finish, then add `factory:plan` again.' },
  RUN_UNREADABLE: { silent: false, text: 'The saved state of an earlier planning run or build could not be read, so this planning stopped. Remove and re-add `factory:plan` to start again.' },
  MODEL_FAILED: { silent: false, text: 'A model run did not finish, so planning stopped. Add `factory:plan` again to retry.' },
  BAD_RESULT: { silent: false, text: 'A model run returned a result the factory could not read, so planning stopped. Add `factory:plan` again to retry.' },
  BAD_HANDOFF: { silent: false, text: 'A planning step handed over data the next step could not read, so planning stopped. Add `factory:plan` again to retry.' },
  ISSUE_CHANGED: { silent: false, text: 'The issue changed while planning ran, so planning stopped and nothing more was posted. Read it again, then remove and re-add `factory:plan`.' },
  PLAN_INVALID: { silent: false, text: 'The plan did not cover the issue correctly, so it was not posted. Add factory:plan again to retry.' },
  PLAN_QUESTIONS: { silent: false, text: 'Planning stopped because a person must answer a question first. Answer in the issue text or a comment, then add factory:plan again.' },
  RUN_DIED: { silent: false, text: 'Planning stopped unexpectedly before it finished. Add `factory:plan` again to start a new planning run.' },
});

/** planStopText: the plain sentence for a planning stop code. Throws on an unknown code. */
export function planStopText(code) {
  if (!Object.hasOwn(PLAN_STOPS, code)) throw new Error(`unknown planning stop code: ${code}`);
  return PLAN_STOPS[code].text;
}
