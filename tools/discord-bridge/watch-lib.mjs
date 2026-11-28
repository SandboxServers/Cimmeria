// Cursor, dedupe and own-message filtering for the Discord watcher. No LLM, no side effects
// beyond the state file, so it is cheap to run every 20 seconds and easy to test with a mock.
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { snowflake } from './discord.mjs';

const byId = (a, b) => (BigInt(a.id) < BigInt(b.id) ? -1 : BigInt(a.id) > BigInt(b.id) ? 1 : 0);

export function readCursor(stateFile) {
  try {
    const { cursor } = JSON.parse(readFileSync(stateFile, 'utf8'));
    return typeof cursor === 'string' && snowflake.test(cursor) ? cursor : null;
  } catch {
    return null;
  }
}

export function writeCursor(stateFile, cursor) {
  mkdirSync(dirname(stateFile), { recursive: true });
  const tmp = `${stateFile}.tmp`;
  writeFileSync(tmp, JSON.stringify({ cursor }));
  renameSync(tmp, stateFile);
}

/** Pages forward from `after` (Discord returns each page newest first). Capped at maxPages. */
export async function fetchAfter(request, channelId, after, maxPages = 3) {
  const out = [];
  let cursor = after;
  for (let page = 0; page < maxPages; page += 1) {
    const query = new URLSearchParams({ limit: '100' });
    if (cursor) query.set('after', cursor);
    const batch = await request(`/channels/${channelId}/messages?${query}`);
    if (!Array.isArray(batch) || batch.length === 0) break;
    batch.sort(byId);
    out.push(...batch);
    cursor = batch.at(-1).id;
    if (batch.length < 100) break;
  }
  return out;
}

/**
 * One cheap poll. First run (no state): adopt the newest message as the cursor and report
 * nothing, so the bot never answers old history. Later runs return only messages from
 * others, once, and advance the cursor before returning (at most once delivery).
 */
export async function poll({ request, channelId, botId, stateFile, maxMessages = 10, priorityIds = new Set() }) {
  const cursor = readCursor(stateFile);
  if (cursor === null) {
    const [latest] = await request(`/channels/${channelId}/messages?limit=1`);
    if (latest?.id) writeCursor(stateFile, latest.id);
    return { messages: [], skipped: 0, cursor: latest?.id ?? null, initialized: true };
  }
  const fetched = await fetchAfter(request, channelId, cursor);
  if (fetched.length === 0) return { messages: [], skipped: 0, cursor, previousCursor: cursor, initialized: false };
  const newest = fetched.at(-1).id;
  writeCursor(stateFile, newest);
  const others = fetched.filter(
    (m) => m.author?.id !== botId && m.author?.bot !== true && typeof m.content === 'string' && m.content.trim() !== '',
  );
  // Flood guard: keep the newest few and say how many were dropped.
  // Authorized authors are always kept so a stranger's flood cannot push their request out.
  let kept = others;
  if (others.length > maxMessages) {
    const priority = others.filter((m) => priorityIds.has(m.author.id)).slice(-maxMessages);
    const rest = others.filter((m) => !priorityIds.has(m.author.id)).slice(-(maxMessages - priority.length));
    kept = [...priority, ...rest].sort(byId);
  }
  const messages = kept.map((m) => ({
    id: m.id,
    timestamp: m.timestamp,
    authorId: m.author.id,
    author: m.author.global_name ?? m.author.username,
    username: m.author.username,
    isBot: m.author.bot === true,
    content: m.content,
  }));
  return {
    messages,
    skipped: others.length - messages.length,
    cursor: newest,
    previousCursor: cursor,
    initialized: false,
  };
}
