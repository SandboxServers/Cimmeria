// The GitHub side of scorecards: read what GitHub knows, keep the one scorecard comment up to date.
// While work is open the comment is only the ledger (an HTML comment); closing publishes the roll-up.

import { factoryBotLogin, LABELS } from './config.mjs';
import { parseLedger, addRun, addThreadEvents, mergeLedgers, runEntry, render, aggregate, ledgerMarker, MAX_BODY, SCORECARD_TAG } from './scorecard.mjs';
import { readThreads } from './github.mjs';

/** A commit the factory made: its own bot account, or the identity its jobs commit under. */
export function isFactoryCommit(c, bot) {
  const login = c.author?.login;
  const name = c.commit?.author?.name ?? c.commit?.committer?.name ?? '';
  const email = c.commit?.author?.email ?? c.commit?.committer?.email ?? '';
  return login === bot || /\[bot\]$/.test(login ?? '') || /^cimmeria-factory$/i.test(name) || /cimmeria-factory@/i.test(email);
}

const isCard = (c, bot) => c.user?.login === bot && (c.body ?? '').includes(`<!-- ${SCORECARD_TAG} `);

/** Every scorecard comment on a thread, oldest first. Only the bot's own count. */
async function findCards(gh, number, bot) {
  const comments = await gh.paged(`/repos/{repo}/issues/${number}/comments`);
  return comments.filter((c) => isCard(c, bot)).sort((a, b) => a.id - b.id);
}

/** Facts GitHub already holds about an issue or PR. */
export async function fetchFacts(gh, subject, bot = factoryBotLogin()) {
  const n = subject.number;
  if (subject.type === 'pr') {
    const pr = await gh.req('GET', `/repos/{repo}/pulls/${n}`);
    const commits = await gh.paged(`/repos/{repo}/pulls/${n}/commits`);
    const reviews = await gh.paged(`/repos/{repo}/pulls/${n}/reviews`);
    const facts = {
      kind: 'pr', created_at: pr.created_at, merged_at: pr.merged_at, closed_at: pr.closed_at,
      // The commit date (not the push time: the API does not give one) is what the time-to-acceptance figure reads.
      commits: commits.map((c) => ({ author: c.author?.login ?? c.commit?.author?.name, bot: isFactoryCommit(c, bot), at: c.commit?.committer?.date ?? null })),
      reviews: reviews.filter((r) => r.user?.login === bot).length,
      files: pr.changed_files, additions: pr.additions, deletions: pr.deletions,
    };
    // Human review threads are a count for the retro only. Reading them needs GraphQL; without it the row is left out.
    try {
      const threads = (await readThreads(gh, n, bot)).filter((t) => !t.factory);
      facts.human_threads = { total: threads.length, resolved: threads.filter((t) => t.resolved).length };
    } catch { /* the card still goes up without the row */ }
    return facts;
  }
  const issue = await gh.req('GET', `/repos/{repo}/issues/${n}`);
  let approved_at = null;
  try {
    const events = await gh.paged(`/repos/{repo}/issues/${n}/events`);
    approved_at = events.find((e) => e.event === 'labeled' && e.label?.name === LABELS.specApproved)?.created_at ?? null;
  } catch { /* events are a nicety */ }
  return { kind: 'issue', created_at: issue.created_at, closed_at: issue.closed_at, approved_at };
}

/** Render the roll-up, shedding the oldest runs if the ledger would not fit in a comment. */
function rolledUp(ledger, facts, subject) {
  let l = ledger;
  let body = render({ ledger: l, facts, subject });
  while (body.length > MAX_BODY && l.runs.length > 1) {
    l = { ...l, runs: l.runs.slice(Math.ceil(l.runs.length / 4)) };
    body = render({ ledger: l, facts, subject });
  }
  return body;
}

const isRolledUp = (body) => /^## Scorecard/m.test(body ?? '');

/** The comment text for a ledger: the roll-up if the card was already published, else the quiet ledger. */
async function bodyFor(gh, subject, bot, primary, ledger) {
  return primary && isRolledUp(primary.body)
    ? rolledUp(ledger, await fetchFacts(gh, subject, bot), subject)   // a late run or a reopened thread: keep it current
    : ledgerMarker(ledger);
}

/**
 * Write the ledger into the thread's one card. Several apply jobs can land on a thread at once, so each
 * write is checked by reading it back and retried if a racing writer overwrote it, and duplicate cards
 * (two jobs both found none) are folded into the oldest.
 */
export async function recordRun(gh, subject, telemetry, { attempts = 3, events = [], replace = false } = {}) {
  const bot = factoryBotLogin();
  const entry = runEntry(telemetry);
  for (let i = 0; i < attempts; i++) {
    const cards = await findCards(gh, subject.number, bot);
    const ledger = addThreadEvents(addRun(mergeLedgers(...cards.map((c) => parseLedger(c.body))), entry, { replace }), events);
    const body = await bodyFor(gh, subject, bot, cards[0], ledger);
    if (cards[0]) await gh.req('PATCH', `/repos/{repo}/issues/comments/${cards[0].id}`, { body });
    else await gh.req('POST', `/repos/{repo}/issues/${subject.number}/comments`, { body });
    let after = await findCards(gh, subject.number, bot);
    if (after.length > 1) {
      const merged = mergeLedgers(...after.map((c) => parseLedger(c.body)));
      await gh.req('PATCH', `/repos/{repo}/issues/comments/${after[0].id}`, { body: await bodyFor(gh, subject, bot, after[0], merged) });
      for (const extra of after.slice(1)) await gh.req('DELETE', `/repos/{repo}/issues/comments/${extra.id}`);
      after = await findCards(gh, subject.number, bot);
    }
    if (after[0] && parseLedger(after[0].body).runs.some((r) => r.key === entry.key)) return;
  }
  throw new Error(`scorecard for #${subject.number} did not keep run ${entry.key} after ${attempts} attempts`);
}

/** Publish the final roll-up when an issue closes or a PR merges or closes. No ledger, no card. */
export async function finalizeCard(gh, subject) {
  const bot = factoryBotLogin();
  const cards = await findCards(gh, subject.number, bot);
  if (!cards.length) return null;
  const facts = await fetchFacts(gh, subject, bot);
  let ledger = mergeLedgers(...cards.map((c) => parseLedger(c.body)));
  let body = rolledUp(ledger, facts, subject);
  await publish(gh, cards, body);
  // A writer that read the card before our PATCH can land its write after it (GitHub has no compare-and-swap on
  // comments). Re-read: if the card now carries a run we did not publish, roll up again with both and publish once
  // more. Best effort: a failed re-read leaves the roll-up we already published.
  for (let pass = 0; pass < 3; pass++) {
    const fresh = await findCards(gh, subject.number, bot).catch(() => []);
    if (!fresh.length) break;
    const published = new Set(ledger.runs.map((r) => r.key));
    const merged = mergeLedgers(ledger, ...fresh.map((c) => parseLedger(c.body)));
    if (merged.runs.every((r) => published.has(r.key))) break;
    ledger = merged;
    body = rolledUp(ledger, facts, subject);
    await publish(gh, fresh, body).catch(() => {});
  }
  return body;
}

async function publish(gh, cards, body) {
  await gh.req('PATCH', `/repos/{repo}/issues/comments/${cards[0].id}`, { body });
  for (const extra of cards.slice(1)) await gh.req('DELETE', `/repos/{repo}/issues/comments/${extra.id}`).catch(() => {});
}

/** The route job's hook: a closed issue or PR gets its roll-up. Wakes no one, and failing changes nothing. */
export async function finalizeOnClose(gh, event, payload) {
  const closing = (event === 'issues' && payload.action === 'closed' && payload.issue) || (event === 'pull_request' && payload.action === 'closed' && payload.pull_request);
  if (!closing) return false;
  try { await finalizeCard(gh, { type: event === 'pull_request' ? 'pr' : 'issue', number: closing.number }); } catch (e) { console.error(`final scorecard not written: ${e.message}`); }
  return true;
}

/** Every ledger in the newest `limit` issues and PRs, for a retro. Only items with a card are fetched in full. */
export async function collect(gh, { limit = 100 } = {}) {
  if (!Number.isInteger(limit) || limit < 1) throw new Error('--limit must be a positive whole number');
  const bot = factoryBotLogin();
  const list = [];
  for (let page = 1; list.length < limit; page++) {
    const batch = await gh.req('GET', `/repos/{repo}/issues?state=all&sort=created&direction=desc&per_page=100&page=${page}`);
    list.push(...batch);
    if (batch.length < 100) break;
  }
  const items = [];
  for (const i of list.slice(0, limit)) {
    const cards = await findCards(gh, i.number, bot);
    if (!cards.length) continue;
    const subject = { type: i.pull_request ? 'pr' : 'issue', number: i.number };
    items.push({ number: i.number, kind: subject.type, ledger: mergeLedgers(...cards.map((c) => parseLedger(c.body))), facts: await fetchFacts(gh, subject, bot) });
  }
  return items;
}

export { aggregate };
