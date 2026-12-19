// `trace`: runs a fixture through the policy offline and prints the trace (C7). Cimmeria-owned.
import { readFileSync, writeFileSync } from 'node:fs';
import { runTrace, traceText } from '../cimmeria/trace.mjs';

export async function cmdTrace(a) {
  if (typeof a.fixture !== 'string') throw new Error('usage: trace --fixture <path> [--out <path>]');
  const text = traceText(await runTrace(JSON.parse(readFileSync(a.fixture, 'utf8'))));
  // A write, not process.stdout redirection, so the golden is LF on every host.
  if (typeof a.out === 'string') writeFileSync(a.out, text);
  else process.stdout.write(text);
}