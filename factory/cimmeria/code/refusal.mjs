// The visible refusal of a build or planning run (R4-67). Each lane keeps only its newest one: the new comment is posted
// first, then the lane's older ones are deleted. The marker is read only here, to find them; it carries no decision.

const MAX_DELETES = 5;

/** The marker on the last line of a refusal. lane is 'build' or 'plan'. */
export const refusalMarker = (lane) => `<!-- cimmeria-factory:refusal lane=${lane} -->`;

/** The comment body: the text, already cleaned by the caller, then the marker as the last line. */
export const refusalBody = (lane, text) => `${text}\n\n${refusalMarker(lane)}`;

const lastLine = (body) => String(body ?? '').trimEnd().split(/\r?\n/).at(-1);

/** The ids of the bot's refusals of this lane that are older than newId, newest first, at most MAX_DELETES. */
export function oldRefusals(comments, { botLogin, lane, newId }) {
  const bot = String(botLogin ?? '').trim().toLowerCase();
  if (!bot || !Array.isArray(comments)) return [];
  return comments
    .filter((c) => String(c?.user?.login ?? '').trim().toLowerCase() === bot
      && Number.isSafeInteger(c.id) && c.id > 0 && c.id < newId && lastLine(c.body) === refusalMarker(lane))
    .map((c) => c.id)
    .sort((a, b) => b - a)
    .slice(0, MAX_DELETES);
}

/**
 * Posts a refusal, then deletes the lane's older ones. A failed post throws. A failed cleanup, a live pause included,
 * is logged and changes nothing: the refusal already stands.
 */
export async function postRefusal({ gh, issue, lane, text, botLogin }) {
  const posted = await gh.req('POST', `/repos/{repo}/issues/${issue}/comments`, { body: refusalBody(lane, text) });
  const newId = posted?.id;
  if (!botLogin || !Number.isSafeInteger(newId) || newId <= 0) return;
  try {
    const comments = await gh.paged(`/repos/{repo}/issues/${issue}/comments`);
    for (const id of oldRefusals(comments, { botLogin, lane, newId })) {
      await gh.bind({ refusalId: id }).req('DELETE', `/repos/{repo}/issues/comments/${id}`);
    }
  } catch (e) {
    console.error(`refusal cleanup skipped: ${e.message}`);
  }
}
