// The pause verdict (C10 steps 1-2, FR-41.2): the repo variable, then the env var. Admission (policy.mjs), the live
// check before each write (pipeline.mjs) and the pre-model check all read it, so a paused factory stops at every
// point where a model or a write can start. This module imports nothing from policy.mjs: policy imports it.

const PAUSE_VARIABLE = '/repos/{repo}/actions/variables/FACTORY_PAUSED';
const reject = (code, reason) => ({ code, reason });

/** isRateLimit: a GitHub API budget refusal (403 or 429 whose message says "rate limit"). A run stops on it as `deferred:`. */
export const isRateLimit = (e) => /-> (403|429):.*rate limit/i.test(String(e?.message));

/**
 * pauseVerdict (C42, D-FR37): the repo variable (C10 step 1), then the env var (step 2). Only a variable of '0' lets
 * the factory run. A missing variable (404) or a malformed value is PAUSED, and so is any other read error, so an
 * unreadable pause state stops the write rather than letting it through. With `rethrow`, a rate-limit refusal is
 * thrown instead, so the caller can stop with its own reason (FR-41.2, the pre-model check). The env var can add a
 * pause to a variable of '0' but never removes one.
 */
export async function pauseVerdict(gh, { rethrow = false } = {}) {
  let v;
  try {
    v = await gh.req('GET', PAUSE_VARIABLE);
  } catch (e) {
    if (rethrow && isRateLimit(e)) throw e;
    if (/-> 404:/.test(String(e?.message))) return reject('PAUSED', 'pause variable missing');
    return reject('PAUSED', 'pause state unreadable');
  }
  const value = String(v?.value);
  if (value === '1') return reject('PAUSED', 'factory is paused (FACTORY_PAUSED variable)');
  if (value !== '0') return reject('PAUSED', 'pause variable malformed');
  if (process.env.FACTORY_PAUSED === '1') return reject('PAUSED', 'factory is paused (FACTORY_PAUSED env)');
  return null;
}

/**
 * snapshotPauseClient(gh, value) (FW-09, D-FW12): answers the pause variable's GET from `value`, the job-start snapshot
 * (FACTORY_PAUSED_SNAPSHOT). An empty value answers the 404 a missing variable gives, and any other value answers the
 * variable as the API would. Every other call goes to `gh` unchanged, writes included.
 */
export function snapshotPauseClient(gh, value) {
  const pauseRead = (method, path) => String(method).toUpperCase() === 'GET'
    && (path === PAUSE_VARIABLE || (gh.repo && path === PAUSE_VARIABLE.replace('{repo}', gh.repo)));
  const req = async (method, path, body) => {
    if (!pauseRead(method, path)) return gh.req(method, path, body);
    if (value === undefined || value === '') throw new Error(`GET ${path} -> 404: Not Found`);
    return { name: 'FACTORY_PAUSED', value };
  };
  return { ...gh, req };
}
