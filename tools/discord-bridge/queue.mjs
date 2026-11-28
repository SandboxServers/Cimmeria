// Called by watch.ps1 after an agent turn: node queue.mjs <messages.json> <agent-output.txt>
// Appends flagged dev requests to .claude/state/discord-requests.jsonl; prints the count.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { queueRequests } from './queue-lib.mjs';
import { repoRoot } from './root-lib.mjs';

const [messagesFile, outputFile] = process.argv.slice(2);
const root = repoRoot();
const count = queueRequests({
  agentOutput: readFileSync(outputFile, 'utf8'),
  messages: JSON.parse(readFileSync(messagesFile, 'utf8')),
  allowlistFile: join(root, '.claude', 'state', 'discord-authorized.json'),
  queueFile: join(root, '.claude', 'state', 'discord-requests.jsonl'),
});
console.log(count);
