// Append one event to the Discord outbox (.claude/state/discord-outbox.jsonl, git-ignored):
//   node tools/discord-bridge/notify.mjs --kind merged --title "NC-12 merged" [--detail d] [--refs r] [--request <discord message id>] [--source s]
// Validates caps and refuses anything that looks like a secret, IP or internal host.
import { parseArgs } from 'node:util';
import { join } from 'node:path';
import { appendEvent, KINDS, validateEvent } from './outbox-lib.mjs';
import { repoRoot } from './root-lib.mjs';

const { values } = parseArgs({
  options: { kind: { type: 'string' }, title: { type: 'string' }, detail: { type: 'string' }, refs: { type: 'string' }, request: { type: 'string' }, source: { type: 'string' } },
});
const result = validateEvent(values);
if (!result.ok) {
  console.error(`notify rejected: ${result.errors.join('; ')} (kinds: ${KINDS.join(', ')})`);
  process.exit(2);
}
appendEvent(join(repoRoot(), '.claude', 'state', 'discord-outbox.jsonl'), result.event);
console.log('queued');
