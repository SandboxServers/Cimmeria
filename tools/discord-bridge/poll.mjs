// One cheap watcher poll: prints JSON {messages, skipped, cursor, initialized} on stdout.
// Run with --env-file-if-exists=<path from env-file.mjs>. Used by watch.ps1; no LLM involved.
import { join } from 'node:path';
import destination from './destination.json' with { type: 'json' };
import { discordClient } from './discord.mjs';
import { isAuthorized, readAllowlist } from './queue-lib.mjs';
import { poll } from './watch-lib.mjs';
import { repoRoot } from './root-lib.mjs';

try {
  const request = discordClient({ token: process.env.DISCORD_BOT_TOKEN });
  const me = await request('/users/@me');
  const stateFile = process.env.DISCORD_WATCH_STATE ?? join(repoRoot(), '.discord-watch', 'state.json');
  // Read the allowlist first: authorized requesters are never dropped by the flood guard.
  const allow = readAllowlist(join(repoRoot(), '.claude', 'state', 'discord-authorized.json'));
  const result = await poll({
    priorityIds: new Set(allow.keys()),
    request,
    channelId: destination.channelId,
    botId: me.id,
    stateFile,
    maxMessages: Number(process.env.DISCORD_WATCH_MAX_MESSAGES ?? 10),
  });
  // Authorization comes from the numeric id in the git-ignored allowlist, never from a name.
  const messages = result.messages.map((m) => ({ ...m, authorized: isAuthorized(m.authorId, allow) }));
  console.log(JSON.stringify({ ...result, messages, botId: me.id }));
} catch (error) {
  console.error(`poll failed: ${error.message}`);
  process.exitCode = 1;
}
