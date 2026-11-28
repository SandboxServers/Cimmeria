// Called by watch.ps1 each cycle: prints {events, posts, deferred} as JSON. `events` are the events drained
// this cycle; `posts` are every post still pending (planPosts groups them, one follow-up per originating
// request plus general posts). A post stays pending until the watcher acks it after a confirmed send.
// `outbox.mjs --ack <post id>` removes a delivered post. `outbox.mjs --delivered` reads a claude
// stream-json turn on stdin and prints true when its send_message was delivered.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ackPost, drain, sendMessageDelivered } from './outbox-lib.mjs';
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

if (process.argv[2] === '--ack') {
  ackPost(stateFile, process.argv[3]);
  console.log('acked');
} else if (process.argv[2] === '--delivered') {
  console.log(String(sendMessageDelivered(readFileSync(0, 'utf8'))));
} else {
  const result = drain({
    outboxFile: join(root, '.claude', 'state', 'discord-outbox.jsonl'),
    stateFile,
    maxPostsPerHour: Number(process.env.DISCORD_OUTBOX_MAX_PER_HOUR ?? 6),
  });
  const posts = result.posts.map((p) => ({ ...p, ...(p.replyTo ? { requestText: requestText(p.replyTo) } : {}) }));
  console.log(JSON.stringify({ events: result.events, deferred: result.deferred, posts }));
}
