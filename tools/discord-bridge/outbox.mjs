// Called by watch.ps1 each cycle: prints {events, deferred, previous} as JSON for the events not yet posted.
// `outbox.mjs --restore (JSON in DISCORD_OUTBOX_PREVIOUS)` puts the drain state back after a failed agent turn.
import { join } from 'node:path';
import { drain, restoreState } from './outbox-lib.mjs';
import { repoRoot } from './root-lib.mjs';

const root = repoRoot();
const stateFile = join(root, '.discord-watch', 'outbox-state.json');
if (process.argv[2] === '--restore') {
  restoreState(stateFile, JSON.parse(process.env.DISCORD_OUTBOX_PREVIOUS ?? '{}'));
  console.log('restored');
} else {
  console.log(
    JSON.stringify(
      drain({
        outboxFile: join(root, '.claude', 'state', 'discord-outbox.jsonl'),
        stateFile,
        maxPostsPerHour: Number(process.env.DISCORD_OUTBOX_MAX_PER_HOUR ?? 6),
      }),
    ),
  );
}
