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

// The persona name as a whole word: "Daniel", "Dr. Jackson" (not "Danielle", not "danielson").
const PERSONA_NAME = /\bdaniel\b|\bdr\.?\s+jackson\b/i;

/**
 * Why a message engages the bot, or null. Order matters only for the label: a mention beats a
 * reply to the bot beats a name. Bot-authored messages never reach this (filtered by the caller).
 */
export function engagement({ content = '', mentionIds = [], replyToAuthorId = null }, botId) {
  if (mentionIds.includes(botId) || content.includes(`<@${botId}>`) || content.includes(`<@!${botId}>`)) return 'mention';
  if (replyToAuthorId !== null && replyToAuthorId === botId) return 'reply';
  if (PERSONA_NAME.test(content)) return 'name';
  return null;
}

/**
 * One cheap poll. First run (no state): adopt the newest message as the cursor and report
 * nothing, so the bot never answers old history. Later runs return only messages from
 * others, once, and advance the cursor before returning (at most once delivery).
 */
export async function poll({ request, channelId, botId, stateFile, maxMessages = 10, priorityIds = new Set(), maxLookups = 10 }) {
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
  // Engagement is decided here, without an LLM, from fields the REST API returns on every message:
  // `mentions` (user objects), `referenced_message` / `message_reference` (replies).
  const known = new Map(fetched.map((m) => [m.id, m]));
  let lookups = 0;
  const replyAuthor = async (m) => {
    const ref = m.message_reference;
    // A forward (message_reference.type 1) is not a reply to anyone.
    if (!ref?.message_id || (ref.type !== undefined && ref.type !== 0)) return null;
    const inline = m.referenced_message?.author?.id ?? known.get(ref.message_id)?.author?.id;
    if (inline) return inline;
    // referenced_message is null when Discord did not resolve it (older than the page, deleted).
    if (lookups >= maxLookups) return null;
    lookups += 1;
    try {
      const target = await request(`/channels/${channelId}/messages/${ref.message_id}`);
      return typeof target?.author?.id === 'string' ? target.author.id : null;
    } catch {
      return null;
    }
  };
  // The lookup budget goes to authorized authors' replies first (stable sort keeps each group in
  // order), so a stranger's flood cannot use it up before an authorized request. Output stays in order.
  const lookupOrder = [...others].sort((a, b) => Number(priorityIds.has(b.author.id)) - Number(priorityIds.has(a.author.id)));
  const replyAuthors = new Map();
  for (const m of lookupOrder) replyAuthors.set(m.id, await replyAuthor(m));
  const enriched = [];
  for (const m of others) {
    const view = {
      content: m.content,
      mentionIds: (Array.isArray(m.mentions) ? m.mentions : []).map((u) => u?.id).filter(Boolean),
      replyTo: m.message_reference?.message_id ?? null,
      replyToAuthorId: replyAuthors.get(m.id),
    };
    enriched.push({ m, view, engaged: engagement(view, botId) });
  }
  // Flood guard: keep the newest few and say how many were dropped.
  // Authorized authors first, then anyone directly engaged, then the rest; each tier fills what the
  // earlier tiers left of maxMessages, newest first. A stranger's flood cannot push out an
  // authorized request, and a full tier never turns slice(-0) into "keep everything".
  const lastN = (list, n) => (n <= 0 ? [] : list.slice(-n));
  const fromAuthorized = (e) => priorityIds.has(e.m.author.id);
  let kept = enriched;
  if (enriched.length > maxMessages) {
    const authorized = lastN(enriched.filter(fromAuthorized), maxMessages);
    const engaged = lastN(enriched.filter((e) => !fromAuthorized(e) && e.engaged !== null), maxMessages - authorized.length);
    const rest = lastN(enriched.filter((e) => !fromAuthorized(e) && e.engaged === null), maxMessages - authorized.length - engaged.length);
    kept = [...authorized, ...engaged, ...rest].sort((a, b) => byId(a.m, b.m));
  }
  const messages = kept.map(({ m, view, engaged }) => ({
    id: m.id,
    timestamp: m.timestamp,
    authorId: m.author.id,
    author: m.author.global_name ?? m.author.username,
    username: m.author.username,
    isBot: m.author.bot === true,
    content: m.content,
    mentionIds: view.mentionIds,
    replyTo: view.replyTo,
    replyToAuthorId: view.replyToAuthorId,
    engaged,
  }));
  return {
    messages,
    skipped: others.length - messages.length,
    cursor: newest,
    previousCursor: cursor,
    initialized: false,
  };
}
