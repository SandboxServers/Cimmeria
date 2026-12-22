// The live switch check (D-R4-33). A run's own `vars` values do not follow a change made while it runs, so a job that
// writes asks GitHub for the switches again, right before each write. Anything but a clear "go" stops the write.
import { pauseVerdict } from '../pause.mjs';

/** The value of one repository variable, or null when it is missing or cannot be read. */
async function readVariable(raw, name) {
  try {
    const answer = await raw.req('GET', `/repos/{repo}/actions/variables/${name}`);
    return typeof answer?.value === 'string' ? answer.value : null;
  } catch (err) {
    const status = Number.isInteger(err?.status) ? err.status : 'none';
    console.error(`factory: live read of ${name} failed (status ${status})`);
    return null;
  }
}

/** liveRefusal: null when the lanes may write now, else { code: 'PAUSED' | 'LANE_OFF', reason }. */
export async function liveRefusal(raw) {
  const [paused, code, mode] = await Promise.all([
    pauseVerdict(raw), readVariable(raw, 'FACTORY_CODE'), readVariable(raw, 'FACTORY_MODE'),
  ]);
  if (paused) return { code: 'PAUSED', reason: paused.reason };
  if (code !== 'on' || mode !== 'triage') {
    return { code: 'LANE_OFF', reason: 'FACTORY_CODE is not on or FACTORY_MODE is not triage, read live' };
  }
  return null;
}

/** Thrown in place of a write that the live check refused. It has no `status`, so it never looks like a GitHub answer. */
export class LiveStop extends Error {
  constructor({ code, reason }) {
    super(`write stopped: ${code} (${reason})`);
    this.name = 'LiveStop';
    this.code = code;
    this.reason = reason;
  }
}

/** Runs `work`. A LiveStop becomes `onStop(err)`; any other error is thrown on. */
export async function orStop(work, onStop) {
  try {
    return await work();
  } catch (err) {
    if (err instanceof LiveStop) return onStop(err);
    throw err;
  }
}
