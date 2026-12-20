// Paid-run caps (D-FW15, D-FW33): every model run is paid, so the factory counts the paid runs it already started
// before it starts one. Each paid run uploads a marker artifact: one per issue (`factory-paid-issue-<N>`) and one per
// day (`factory-paid-day`). The caps fail closed: a re-run, a malformed issue number, an unreadable artifact list or
// a missing token refuses the run, and nothing here starts a model run.
import { mkdirSync, realpathSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ghClient } from '../commands/shared.mjs';

export const PAID_CAPS = Object.freeze({ perIssuePerDay: 2, perDay: 20 });
export const DAY_MARKER = 'factory-paid-day';
export function issueMarker(issue) { return `factory-paid-issue-${issue}`; }

// Pure. Returns the first refusal reason, or null. The attempt must be 1: a re-run never starts a paid model run.
export function paidCapRefusal({ attempt, issueCount, dayCount }, caps = PAID_CAPS) {
  if (String(attempt) !== '1') return `run attempt ${attempt} is not 1; a re-run never starts a paid model run`;
  if (issueCount >= caps.perIssuePerDay) return `this issue already had ${issueCount} paid runs today (cap ${caps.perIssuePerDay})`;
  if (dayCount >= caps.perDay) return `${dayCount} paid runs today (cap ${caps.perDay})`;
  return null;
}

// One GET; throws on an unreadable answer or more than 100 artifacts. Counts exact-name artifacts created on now's UTC day.
export async function countToday(gh, name, now = new Date()) {
  const res = await gh.req('GET', `/repos/{repo}/actions/artifacts?name=${encodeURIComponent(name)}&per_page=100`);
  if (!res || typeof res !== 'object' || typeof res.total_count !== 'number' || !Array.isArray(res.artifacts)) {
    throw new Error('artifact list unreadable');
  }
  if (res.total_count > 100) throw new Error(`more than 100 ${name} artifacts`);
  const day = now.toISOString().slice(0, 10);
  return res.artifacts.filter((a) => a.name === name && String(a.created_at).slice(0, 10) === day).length;
}

// Validates the issue number, counts both markers and returns { refusal, issueCount, dayCount }.
export async function checkPaidCaps({ gh, issue, attempt, now = new Date() }) {
  const text = issue === undefined || issue === null ? '' : String(issue);
  if (!/^[1-9][0-9]{0,9}$/.test(text)) return { refusal: 'issue number missing or malformed', issueCount: null, dayCount: null };
  const issueCount = await countToday(gh, issueMarker(text), now);
  const dayCount = await countToday(gh, DAY_MARKER, now);
  return { refusal: paidCapRefusal({ attempt, issueCount, dayCount }), issueCount, dayCount };
}

// Script entry: the workflow runs this before the model. Prints only the counts, the reason or the error message.
if (process.argv[1] && realpathSync(resolve(process.argv[1])) === realpathSync(fileURLToPath(import.meta.url))) {
  const issue = process.env.ISSUE_NUMBER;
  const now = new Date();
  try {
    const gh = ghClient();
    const { refusal, issueCount, dayCount } = await checkPaidCaps({ gh, issue, attempt: process.env.GITHUB_RUN_ATTEMPT, now });
    if (refusal) {
      console.error(`factory: refused: paid-run cap: ${refusal}`);
      process.exit(1);
    }
    mkdirSync('paid', { recursive: true });
    writeFileSync(join('paid', 'marker.json'), JSON.stringify({
      issue: Number(issue), attempt: 1, run_id: process.env.GITHUB_RUN_ID ?? null, at: now.toISOString(),
    }));
    console.log(`paid-run caps ok: issue ${issueCount}/${PAID_CAPS.perIssuePerDay}, day ${dayCount}/${PAID_CAPS.perDay}`);
    process.exit(0);
  } catch (err) {
    console.error(`factory: refused: paid-run cap: ${err.message}`);
    process.exit(1);
  }
}
