// Called by watch.ps1 each cycle: prints {events, posts, deferred, previous} as JSON for the events not yet posted.
// `posts` groups them (planPosts): one follow-up per originating request, plus one general post.
// `outbox.mjs --restore (JSON in DISCORD_OUTBOX_PREVIOUS)` puts the drain state back after a failed agent turn.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { drain, planPosts, restoreState } from './outbox-lib.mjs';
import { repoRoot } from './root-lib.mjs';

const root = repoRoot();
const stateFile = join(root, '.discord-watch', 'outbox-state.json');

/** Short text of a queued request, so the follow-up can name it. Missing entry gives ''. */
function requestText(id) {
  try {
    const file = join(root, '.claude', 'state', 'discord-requests.jsonl');
    for (const line of readFileSync(file, 'utf8').split('\n')) {
      if (!line.includes(`"message_id":"${id}"`)) continue;
      const e = JSON.parse(line);
      return String(e.request ?? '').replace(/\s+/g, ' ').slice(0, 160);
    }
  } catch {}
  return '';
}

if (process.argv[2] === '--restore') {
  restoreState(stateFile, JSON.parse(process.env.DISCORD_OUTBOX_PREVIOUS ?? '{}'));
  console.log('restored');
} else {
  const result = drain({
    outboxFile: join(root, '.claude', 'state', 'discord-outbox.jsonl'),
    stateFile,
    maxPostsPerHour: Number(process.env.DISCORD_OUTBOX_MAX_PER_HOUR ?? 6),
  });
  const posts = planPosts(result.events).map((p) => ({ ...p, ...(p.replyTo ? { requestText: requestText(p.replyTo) } : {}) }));
  console.log(JSON.stringify({ ...result, posts }));
}
