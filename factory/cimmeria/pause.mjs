// The pause verdict (C10 steps 1-2, FR-41.2): the repo variable, then the env var. Admission (policy.mjs), the live
// check before each write (pipeline.mjs) and the pre-model check all read it, so a paused factory stops at every
// point where a model or a write can start. This module imports nothing from policy.mjs: policy imports it.

const PAUSE_VARIABLE = '/repos/{repo}/actions/variables/FACTORY_PAUSED';
const reject = (code, reason) => ({ code, reason });

/** isRateLimit: a GitHub API budget refusal (403 or 429 whose message says "rate limit"). A run stops on it as `deferred:`. */
export const isRateLimit = (e) => /-> (403|429):.*rate limit/i.test(String(e?.message));

/**
 * pauseVerdict: the repo variable (C10 step 1), then the env var (step 2). A 404 means not paused; any other read
 * error is PAUSED, so an unreadable pause state stops the write rather than letting it through. With `rethrow`, a
 * rate-limit refusal is thrown instead, so the caller can stop with its own reason (FR-41.2, the pre-model check).
 */
export async function pauseVerdict(gh, { rethrow = false } = {}) {
  try {
    const v = await gh.req('GET', PAUSE_VARIABLE);
    if (String(v?.value) === '1') return reject('PAUSED', 'factory is paused (FACTORY_PAUSED variable)');
  } catch (e) {
    if (rethrow && isRateLimit(e)) throw e;
    if (!/-> 404:/.test(String(e?.message))) return reject('PAUSED', 'pause state unreadable');
  }
  if (process.env.FACTORY_PAUSED === '1') return reject('PAUSED', 'factory is paused (FACTORY_PAUSED env)');
  return null;
}
