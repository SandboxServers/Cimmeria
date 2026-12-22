// R4-55: a scripted Messages API for the isolation probe. No model answers here. The real Claude CLI connects to it on
// 127.0.0.1, is told to run one fixed command with its Bash tool, and then to return a finished result. So the command runs
// as any command of a model does, and the probe needs no model and no real token.
// Usage: scripted-api.mjs <command>. It prints `port <n>` when it listens, and `command <word>` for each command result:
// ok, sandbox, refused or failed. It never prints a text of the CLI. It ends when its standard input closes.
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';

/** The answer the CLI hands back as the result of the turn. It only ends the turn: the probe judges the answer file. */
const RESULT = Object.freeze({
  status: 'ready', title: 'Isolation probe', body_markdown: 'The scripted API ran the check.', tests_run: [], remaining_criteria: [],
  open_decisions: [], facts: [], blocked_reason: '', criteria: [], revert_proof: [], docs_checked: [],
});
const USAGE = Object.freeze({ input_tokens: 1, output_tokens: 1, cache_creation_input_tokens: 0, cache_read_input_tokens: 0 });

/** resultsOf: the tool results in a request, oldest first. */
function resultsOf(body) {
  return (body.messages ?? []).flatMap((m) => (Array.isArray(m.content) ? m.content.filter((c) => c.type === 'tool_result') : []));
}

/** commandWord: one fixed word for what became of the command. */
export function commandWord(result) {
  if (result.is_error !== true) return 'ok';
  const text = JSON.stringify(result.content ?? '');
  if (/sandbox/i.test(text)) return 'sandbox';
  return /approval|permission/i.test(text) ? 'refused' : 'failed';
}

/** nextBlock: the scripted reply. First the command, then the result, and `ok` for any other request of the CLI. */
export function nextBlock(body, command) {
  const names = (body.tools ?? []).map((t) => t.name);
  const done = resultsOf(body).length;
  if (done === 0 && names.includes('Bash')) {
    return { type: 'tool_use', id: 'toolu_command', name: 'Bash', input: { command, description: 'Run the isolation check' } };
  }
  if (done === 1 && names.includes('StructuredOutput')) return { type: 'tool_use', id: 'toolu_result', name: 'StructuredOutput', input: RESULT };
  return { type: 'text', text: 'ok' };
}

/** sendMessage: writes one reply with one block, as a stream of events or as JSON, as the request asks. */
function sendMessage(res, body, block) {
  const stop = block.type === 'tool_use' ? 'tool_use' : 'end_turn';
  const message = { id: 'msg_scripted', type: 'message', role: 'assistant', model: body.model ?? 'scripted', stop_sequence: null, usage: USAGE };
  if (body.stream !== true) {
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ ...message, content: [block], stop_reason: stop }));
    return;
  }
  const tool = block.type === 'tool_use';
  const send = (type, data) => res.write(`event: ${type}\ndata: ${JSON.stringify({ type, ...data })}\n\n`);
  res.writeHead(200, { 'content-type': 'text/event-stream' });
  send('message_start', { message: { ...message, content: [], stop_reason: null } });
  send('content_block_start', { index: 0, content_block: tool ? { ...block, input: {} } : { type: 'text', text: '' } });
  send('content_block_delta', {
    index: 0, delta: tool ? { type: 'input_json_delta', partial_json: JSON.stringify(block.input) } : { type: 'text_delta', text: block.text },
  });
  send('content_block_stop', { index: 0 });
  send('message_delta', { delta: { stop_reason: stop, stop_sequence: null }, usage: { output_tokens: 1 } });
  send('message_stop', {});
  res.end();
}

/** scriptedServer: the HTTP server. `say` gets the word of the command's result, once for each request that carries it. */
export function scriptedServer(command, say = () => {}) {
  return createServer((req, res) => {
    const parts = [];
    req.on('data', (d) => parts.push(d));
    req.on('end', () => {
      let body = {};
      try { body = JSON.parse(Buffer.concat(parts).toString('utf8')); } catch { /* a request without a JSON body */ }
      if (req.method !== 'POST' || !/^\/v1\/messages(\?|$)/.test(req.url)) {
        res.writeHead(200, { 'content-type': 'application/json' });
        res.end('{}');
        return;
      }
      const [first] = resultsOf(body);
      if (first) say(commandWord(first));
      sendMessage(res, body, nextBlock(body, command));
    });
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const server = scriptedServer(process.argv[2], (word) => process.stdout.write(`command ${word}\n`));
  server.listen(0, '127.0.0.1', () => process.stdout.write(`port ${server.address().port}\n`));
  process.stdin.on('end', () => process.exit(0)).resume();
}