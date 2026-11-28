// Append one event to the Discord outbox (.claude/state/discord-outbox.jsonl, git-ignored):
//   node tools/discord-bridge/notify.mjs --kind merged --title "NC-12 merged" [--detail d] [--refs r] [--request <discord message id>] [--source s]
//   node tools/discord-bridge/notify.mjs --kind status-reply --request <id of a status-question entry> --title "Campaign status" --detail "..."
// A status-reply is the orchestrator's answer to a queued status question; --request is required and threads the post.
//   node tools/discord-bridge/notify.mjs --kind research-result --request <id of a research-request entry> --title "..." --refs docs/analysis/<campaign>/<report>.md --detail "..."
// A research-result is the full result of a queued investigation: --request and a repo-path --refs (the full report) are
// required, the detail may run to 1900 characters, and the post threads under the request.
// Any kind may attach up to 3 repo files from docs/ or .claude/reports/ (repeat --attach; see attach-lib.mjs):
//   node tools/discord-bridge/notify.mjs --kind research-result --request <id> --refs docs/... --attach docs/analysis/<campaign>/<file>.md --title "..."
// Validates caps and refuses anything that looks like a secret, IP or internal host.
import { parseArgs } from 'node:util';
import { join } from 'node:path';
import { appendEvent, KINDS, validateEvent } from './outbox-lib.mjs';
import { repoRoot } from './root-lib.mjs';

const { values } = parseArgs({
  options: {
    kind: { type: 'string' }, title: { type: 'string' }, detail: { type: 'string' }, refs: { type: 'string' }, request: { type: 'string' }, source: { type: 'string' },
    attach: { type: 'string', multiple: true },
  },
});
const result = validateEvent(values);
if (!result.ok) {
  console.error(`notify rejected: ${result.errors.join('; ')} (kinds: ${KINDS.join(', ')})`);
  process.exit(2);
}
appendEvent(join(repoRoot(), '.claude', 'state', 'discord-outbox.jsonl'), result.event);
console.log('queued');
