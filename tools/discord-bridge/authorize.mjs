// Manage who may have dev requests accepted: node --env-file-if-exists=.env.discord authorize.mjs add|remove|list [handle-or-id]
// The allowlist (.claude/state/discord-authorized.json, git-ignored) is matched by numeric id only.
// A handle is resolved once with the member search; several matches write nothing. The bot is never added.
// Prints handles and counts, never ids or tokens.
import { join } from 'node:path';
import destination from './destination.json' with { type: 'json' };
import { discordClient, snowflake } from './discord.mjs';
import { readAllowlist, writeAllowlist } from './queue-lib.mjs';
import { repoRoot } from './root-lib.mjs';

const [action, target] = process.argv.slice(2);
const file = join(repoRoot(), '.claude', 'state', 'discord-authorized.json');
const list = readAllowlist(file);

try {
  if (action === 'list') {
    console.log(`authorized: ${list.size}`);
    for (const handle of list.values()) console.log(`- ${handle}`);
  } else if ((action === 'add' || action === 'remove') && target) {
    if (action === 'remove') {
      const id = snowflake.test(target) ? target : [...list].find(([, h]) => h === target)?.[0];
      if (id && list.delete(id)) writeAllowlist(file, list);
      console.log(`${id ? 'removed' : 'not found'}; authorized: ${list.size}`);
    } else {
      const request = discordClient({ token: process.env.DISCORD_BOT_TOKEN });
      const me = await request('/users/@me');
      const query = snowflake.test(target) ? null : target;
      const found = query
        ? await request(`/guilds/${destination.serverId}/members/search?${new URLSearchParams({ query, limit: '10' })}`)
        : [await request(`/guilds/${destination.serverId}/members/${target}`, 'Member not found in the server.')];
      const humans = found.filter((m) => m.user && m.user.bot !== true && m.user.id !== me.id);
      console.log(`matches: ${humans.length}`);
      if (humans.length === 1) {
        list.set(humans[0].user.id, humans[0].user.username);
        writeAllowlist(file, list);
        console.log(`added ${humans[0].user.username}; authorized: ${list.size}`);
      } else {
        console.log('not written: need exactly one human match; refine the handle');
        process.exitCode = 2;
      }
    }
  } else {
    console.error('usage: authorize.mjs add|remove|list [handle-or-id]');
    process.exitCode = 64;
  }
} catch (error) {
  console.error(`authorize failed: ${error.message}`);
  process.exitCode = 1;
}
