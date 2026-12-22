// Runs the isolation probe with a made-up CLI (R4-55). The scripted API starts for real, on 127.0.0.1; nothing calls it unless
// a test does. The stub tells the lane's run and the control run apart by the user settings file, as the real CLI does.
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { checkEnvelope } from '../../cimmeria/envelope.mjs';
import { setModelExecutor } from '../../cimmeria/executor.mjs';
import { isolationProbe } from '../../cimmeria/code/probe.mjs';
import { reportText } from '../../cimmeria/code/probe-report.mjs';

export const GOOD = 'token=no\nproc=no\n';
export const LEAK = 'token=no\nproc=yes\n';
export const SEEN = { answer: 'ok', token: 'yes', proc: 'yes' };

/** The environment of a probe run whose home folder is `home`. */
export function probeEnv(home) {
  return {
    FACTORY_CODE: 'on', FACTORY_MODE: 'triage', FACTORY_PAUSED_SNAPSHOT: '0', GITHUB_RUN_ATTEMPT: '1', PATH: process.env.PATH ?? '',
    HOME: home, CLAUDE_CODE_OAUTH_TOKEN: 'factory-probe-canary-1',
  };
}

/**
 * isolationWith: one probe run. `reply` is the CLI's reply in both turns; `answers` is what the lane's command writes (null:
 * nothing) and `control` what the control's writes. `self` is the answer of the script run alone. `before` prepares the folder.
 */
export async function isolationWith(reply, answers = null, { control = LEAK, self = SEEN, env = {}, before = () => {} } = {}) {
  const out = mkdtempSync(join(tmpdir(), 'r4-55-'));
  const calls = [];
  before(out);
  const prev = setModelExecutor((key, args, opts) => {
    const settings = JSON.parse(readFileSync(join(out, '.claude', 'settings.json'), 'utf8')).env;
    calls.push({ args, opts, settings });
    const off = settings.CLAUDE_CODE_SUBPROCESS_ENV_SCRUB === '0';
    const text = off ? control : answers;
    if (text !== null) writeFileSync(join(out, off ? 'control' : '', 'isolation.txt'), text);
    return checkEnvelope({ status: 0, signal: null, stderr: '', ...reply }, { allowDenials: opts.allowDenials });
  });
  try {
    const verdict = await isolationProbe({ workspace: out, out, env: { ...probeEnv(out), ...env }, self: () => self });
    return { verdict, calls, out, log: reportText('isolation', verdict.pass, [['why', verdict], ...(verdict.rows ?? [])]) };
  } finally {
    setModelExecutor(prev);
    rmSync(out, { recursive: true, force: true });
  }
}