// R4-55: runs one CLI turn against the scripted API of the isolation probe (scripted-api.mjs). The CLI is pointed there by the
// coder's own user settings file, so the lane's command line, environment and runner (code-run.mjs) stay as they are.
import { spawn } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const API = fileURLToPath(new URL('./scripted-api.mjs', import.meta.url));

/** How an invented token starts. isolation-check.sh looks for this text too, so a token under another name is found. */
export const CANARY = 'factory-probe-canary-';

/** isCanary: whether the lane's token is an invented one. The probe switches the scrub off once, so it takes no other. */
export function isCanary(token) {
  return typeof token === 'string' && token.startsWith(CANARY) && token.length > CANARY.length;
}

/** settingsText: the user settings that send the CLI to the scripted API and, for the control run only, switch the scrub off. */
export function settingsText(port, scrub) {
  const env = { ANTHROPIC_BASE_URL: `http://127.0.0.1:${port}` };
  if (!scrub) env.CLAUDE_CODE_SUBPROCESS_ENV_SCRUB = '0';
  return JSON.stringify({ env });
}

/**
 * withScriptedModel: starts the scripted API in its own process, writes the settings file, runs `body` and cleans both up.
 * Returns what `body` returned and `command`, the last word the API printed about the command, or `none`. The API is a
 * process of its own because runModel blocks this one, and it gets no environment, so it never holds the token. An
 * existing settings file is never overwritten: the call throws (EEXIST).
 */
export async function withScriptedModel({ command, scrub, home }, body) {
  if (!home) throw new TypeError('HOME is required');
  const api = spawn(process.execPath, [API, command], {
    stdio: ['pipe', 'pipe', 'ignore'], env: process.platform === 'win32' ? { SystemRoot: process.env.SystemRoot } : {},
  });
  let said = '';
  const closed = new Promise((done) => { api.on('close', done); });
  const port = new Promise((resolve, reject) => {
    api.on('error', reject);
    api.on('close', () => reject(new Error('the scripted API did not start')));
    api.stdout.setEncoding('utf8').on('data', (text) => {
      said += text;
      const m = said.match(/^port (\d+)$/m);
      if (m) resolve(Number(m[1]));
    });
  });
  const folder = join(home, '.claude');
  const file = join(folder, 'settings.json');
  let result;
  try {
    const text = settingsText(await port, scrub);
    mkdirSync(folder, { recursive: true });
    writeFileSync(file, text, { flag: 'wx' });
    try {
      result = body();
    } finally {
      rmSync(file, { force: true });
    }
  } finally {
    api.stdin.end();
    await closed;
  }
  return { result, command: [...said.matchAll(/^command ([a-z]+)$/gm)].at(-1)?.[1] ?? 'none' };
}