// Called by watch.ps1 around an agent turn; no LLM here.
//   node turn.mjs prepare <poll-result.json>   queues dev requests, prints {skip, prompt, ...} as JSON
//   node turn.mjs record <poll-result.json> <agent-output.txt>   counts the agent's ambient replies
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { queueRequests, readAllowlist } from './queue-lib.mjs';
import { repoRoot } from './root-lib.mjs';
import { ambientRemaining, buildTurn, recordAmbient } from './turn-lib.mjs';

const [mode, pollFile, outputFile] = process.argv.slice(2);
const root = repoRoot();
const stateDir = join(root, '.discord-watch');
const poll = JSON.parse(readFileSync(pollFile, 'utf8'));
const allowlistFile = join(root, '.claude', 'state', 'discord-authorized.json');

if (mode === 'prepare') {
  const allowlist = readAllowlist(allowlistFile);
  const turn = buildTurn({
    messages: poll.messages, botId: poll.botId, skipped: poll.skipped ?? 0, allowlist,
    ambientRemaining: ambientRemaining(stateDir),
  });
  // The watcher queues dev requests before the agent speaks, so "queued" is already true when
  // the agent says it. Replays are deduped by message id inside queueRequests.
  const queued = queueRequests({
    agentOutput: turn.direct
      .filter((m) => m.state === 'queued-to-orchestrator' || m.state === 'pending-maintainer-review')
      .map((m) => `REQUEST ${m.id}`)
      .join('\n'),
    messages: turn.direct,
    allowlistFile,
    queueFile: join(root, '.claude', 'state', 'discord-requests.jsonl'),
  });
  console.log(JSON.stringify({
    skip: turn.skip, prompt: turn.prompt, queued,
    direct: turn.direct.length, ambient: turn.ambient.length, droppedAmbient: turn.droppedAmbient,
  }));
} else if (mode === 'record') {
  const turn = buildTurn({
    messages: poll.messages, botId: poll.botId, allowlist: new Map(), ambientRemaining: Infinity,
  });
  console.log(JSON.stringify(recordAmbient({
    stateDir, agentOutput: readFileSync(outputFile, 'utf8'), ambientIds: turn.ambient.map((m) => m.id),
  })));
} else {
  console.error('usage: turn.mjs prepare|record <poll-result.json> [agent-output.txt]');
  process.exitCode = 2;
}
