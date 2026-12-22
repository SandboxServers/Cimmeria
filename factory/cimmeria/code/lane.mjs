// The code lane switch: the one place that says whether the code lane may run,
// and the plain sentence each stop code shows on the issue.
import { readFileSync } from 'node:fs';

/** The committed lane settings from lane.json. */
export const LANE = Object.freeze(JSON.parse(readFileSync(new URL('./lane.json', import.meta.url), 'utf8')));

/**
 * Every stop code: `silent` codes only reach the log, the others are shown on the issue.
 * `text` is one plain sentence for the person who added the label.
 */
export const STOPS = Object.freeze({
  LANE_DISABLED: { silent: true, text: 'The code lane is switched off, so this run did nothing. No action is needed.' },
  LANE_OFF: { silent: true, text: 'The code lane is not turned on for this factory mode, so this run did nothing. Ask a maintainer to turn it on, then add the label again.' },
  PAUSED: { silent: true, text: 'The factory is paused, so this run did nothing. Wait until it is resumed, then add the label again.' },
  RERUN: { silent: true, text: 'This run is a re-run of an earlier attempt, so it did nothing. Add the label again to start a new build.' },
  NOT_APPROVED: { silent: true, text: 'The label was not added by an approver, so this run did nothing. Ask an approver to add the label.' },
  NOT_OPTED_IN: { silent: false, text: 'This issue is not opted in to automated builds. Opt it in, then add the label again.' },
  ISSUE_CLOSED: { silent: false, text: 'The issue is closed, so no build was started. Reopen the issue, then add the label again.' },
  FORM_INCOMPLETE: { silent: false, text: 'The issue does not use a complete packet, bug or chore form, so no build was started. Use one of those three forms and fill in every required section, then add the label again.' },
  ISSUE_NOT_READY: { silent: false, text: 'The issue is marked as not ready, so no run was started. Settle that and remove the label, then add the factory label again.' },
  DEPENDENCY_OPEN: { silent: false, text: 'The issue depends on another issue that is still open, so no run was started. Finish that one first, then add the factory label again.' },
  PLAN_MISSING: { silent: false, text: 'There is no finished plan to build from, so no run was started. Add factory:plan, read the plan, then add factory:build again.' },
  PLAN_CHANGED: { silent: false, text: 'The issue or the plan changed around the time of the label, so no run was started. Read the newest plan, or add factory:plan again if the issue changed, then add factory:build again.' },
  PLAN_OLD: { silent: false, text: 'The plan is too old to build from, so no run was started. Add factory:plan again, read the new plan, then add factory:build again.' },
  PLAN_TOO_BIG: { silent: false, text: 'The plan is bigger than one build may be, so no run was started. Split the issue into smaller ones and plan each.' },
  EDITED_AFTER_LABEL: { silent: false, text: 'The issue changed after the label was added. Read it again, then remove and re-add `factory:build`.' },
  ALREADY_RUNNING: { silent: false, text: 'A build for this issue is already running. Wait for it to finish, then add the label again.' },
  RUN_UNREADABLE: { silent: false, text: 'The saved state of an earlier build could not be read, so this build stopped. Remove and re-add `factory:build` to start again.' },
  BUSY: { silent: false, text: 'Another build is using the code lane, so this one did not start. Wait for it to finish, then add the label again.' },
  MODEL_FAILED: { silent: false, text: 'A model run did not finish, so the build stopped. Add the label again to retry.' },
  MODEL_BLOCKED: { silent: false, text: 'The coding model could not make the change, so the build stopped. Make the issue clearer or smaller, then add the label again.' },
  BAD_RESULT: { silent: false, text: 'A model run returned a result the factory could not read, so the build stopped. Add the label again to retry.' },
  BAD_HANDOFF: { silent: false, text: 'A build step handed over data the next step could not read, so the build stopped. Add the label again to retry.' },
  PROTECTED_PATH: { silent: false, text: 'The change touches a protected path, so nothing was pushed. Narrow the issue so it does not need protected files, then add the label again.' },
  BAD_PATH: { silent: false, text: 'The change uses a file path the factory does not allow, so nothing was pushed. Rename the path in the issue, then add the label again.' },
  FILE_MODE: { silent: false, text: 'The change adds a symlink, a submodule or an executable file, or changes the type or mode of a file, which the factory does not allow, so nothing was pushed. Leave those changes out of the issue, then add the label again.' },
  BINARY_FILE: { silent: false, text: 'The change adds or edits a binary file, which the factory does not allow, so nothing was pushed. Leave binary files out of the issue, then add the label again.' },
  TOO_LARGE: { silent: false, text: 'The change is larger than the factory limit, so nothing was pushed. Split the issue into smaller parts, then add the label again.' },
  EMPTY_CHANGE: { silent: false, text: 'The coding model made no change, so there was nothing to push. Make the request more specific, then add the label again.' },
  PATCH_FAILED: { silent: false, text: 'The change could not be applied to the branch, so nothing was pushed. Add the label again to rebuild from the current code.' },
  TREE_MISMATCH: { silent: false, text: 'The tree GitHub built did not match the one the factory checked, so nothing was pushed. Add the label again to rebuild.' },
  BRANCH_MOVED: { silent: false, text: 'The factory branch or pull request for this issue is not what the build expected, so nothing was pushed. Close any extra factory pull request for this issue, then add the label again.' },
  ISSUE_CHANGED: { silent: false, text: 'The issue changed while the build ran, so nothing was pushed. Read it again, then remove and re-add `factory:build`.' },
  CI_TIMEOUT: { silent: false, text: 'The checks did not finish within the wait limit. Look at the checks on the pull request, then add the label again if needed.' },
  CI_NOT_FULL: { silent: false, text: 'The checks ran but not the full set, so the result is not trusted. Re-run the checks on the pull request, then add the label again if needed.' },
  ROUNDS_EXHAUSTED: { silent: false, text: 'The build used all its fix rounds and the review or the checks still do not pass. Read the review and check notes, then finish the change by hand.' },
  RUN_DIED: { silent: false, text: 'The build stopped unexpectedly before it finished. Add the label again to start a new build.' },
});

/**
 * laneRefusal: the first reason the code lane must not run under `env`, as { code, reason }, or null.
 * Checks run in order: the switch, the mode, the pause snapshot, then the run attempt.
 */
export function laneRefusal(env, lane = LANE) {
  if (lane.enabled !== true) return { code: 'LANE_DISABLED', reason: 'lane.json has the code lane switched off' };
  if (env.FACTORY_CODE !== 'on' || env.FACTORY_MODE !== 'triage') {
    return { code: 'LANE_OFF', reason: 'FACTORY_CODE is not on or FACTORY_MODE is not triage' };
  }
  // A missing snapshot counts as paused.
  if (env.FACTORY_PAUSED_SNAPSHOT !== '0') return { code: 'PAUSED', reason: 'the pause snapshot is not 0' };
  if (env.GITHUB_RUN_ATTEMPT !== '1') return { code: 'RERUN', reason: 'the run attempt is not 1' };
  return null;
}

/** stopText: the plain sentence for a stop code. Throws on an unknown code. */
export function stopText(code) {
  if (!Object.hasOwn(STOPS, code)) throw new Error(`unknown stop code: ${code}`);
  return STOPS[code].text;
}
