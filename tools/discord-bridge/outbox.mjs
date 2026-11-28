// Called by watch.ps1 each cycle: prints {events, deferred} as JSON for the events not yet posted.
import { join } from 'node:path';
import { drain } from './outbox-lib.mjs';

const root = process.env.DISCORD_REPO_ROOT ?? process.cwd();
console.log(
  JSON.stringify(
    drain({
      outboxFile: join(root, '.claude', 'state', 'discord-outbox.jsonl'),
      stateFile: join(root, '.discord-watch', 'outbox-state.json'),
      maxPostsPerHour: Number(process.env.DISCORD_OUTBOX_MAX_PER_HOUR ?? 6),
    }),
  ),
);
