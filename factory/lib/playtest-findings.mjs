// One playtest finding, one issue. A playtest report can be replayed (a republish, a duplicate dispatch, a retried
// apply), and each replay would file every finding again. Each finding's issue therefore carries a marker: the
// report it came from and a hash of the finding. Before a POST the apply step looks for that marker; after the POST
// it keeps the lowest-numbered issue with the marker and closes the rest, so two writers racing past the search
// still leave one open issue.

import { createHash } from 'node:crypto';
import { LABELS } from './config.mjs';

const sha16 = (text) => createHash('sha256').update(String(text)).digest('hex').slice(0, 16);

/**
 * The report's key. A report id or URL names it; without one, the build and the notes do (the same text is the
 * same report). Hashed, so the marker holds no free text.
 */
export function reportKey(data = {}) {
  const id = typeof data.report_id === 'string' && data.report_id.trim()
    ? data.report_id.trim()
    : typeof data.report_url === 'string' && data.report_url.trim()
      ? data.report_url.trim()
      : `${data.build ?? ''}\n${data.notes ?? ''}`;
  return sha16(`report:${id}`);
}

/** The finding's hash: its title and body. A replay of the same stored output gives the same hash. */
export function findingHash(finding) {
  return sha16(`finding:${String(finding.title ?? '').trim()}\n${String(finding.body_markdown ?? '').trim()}`);
}

/** The marker written into a finding's issue body and used as the dedupe key. */
export function playtestFindingMarker(report, finding) {
  return `<!-- cimmeria-factory:playtest-finding report=${report} hash=${findingHash(finding)} -->`;
}

/** Issues (open or closed) that carry this marker, oldest first. Pull requests are skipped. */
export async function issuesWithMarker(gh, marker) {
  const all = await gh.paged(`/repos/{repo}/issues?state=all&labels=${encodeURIComponent(LABELS.playtest)}&sort=created&direction=asc`);
  return all
    .filter((i) => !i.pull_request && String(i.body ?? '').includes(marker))
    .sort((a, b) => a.number - b.number);
}

/**
 * After our POST: keep the lowest-numbered issue with the marker and close the other open ones (best effort). Every
 * racing writer runs this, so the last one to look leaves one open issue, whichever order the POSTs landed in.
 * Returns the issue that stays open.
 */
export async function keepOldestFinding(gh, made, marker, note = () => {}) {
  const same = await issuesWithMarker(gh, marker);
  if (!same.length) return made;
  const keep = same[0];
  for (const dup of same.slice(1)) {
    if (dup.state !== 'open') continue;
    try { await gh.req('PATCH', `/repos/{repo}/issues/${dup.number}`, { state: 'closed', state_reason: 'duplicate' }); }
    catch (err) { note(`could not close duplicate playtest issue #${dup.number}: ${err.message}`); }
  }
  return keep;
}
