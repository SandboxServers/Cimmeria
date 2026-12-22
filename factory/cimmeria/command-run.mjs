// Runs one /factory command (W4-12, D-FW46) from an issue comment: an approver may pause, only a repository admin may
// resume (D-FW61). In shadow it prints a dry run and sends no write; only triage sets FACTORY_PAUSED, notices and replies.

import { appendFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { loadPolicy, approverOk } from './policy.mjs';
import { parseCommand, noticeBody, replyBody } from './command.mjs';
import { commandClient, openCommandClients, PAUSED_PATH } from './command-client.mjs';
import { adminOk } from './admin.mjs';

// Runs the command. `clients` defaults to the two real tokens; `log` receives every summary line.
export async function runCommand(env = process.env, { clients, log = console.log } = {}) {
  const say = (line) => {
    log(line);
    if (env.GITHUB_STEP_SUMMARY) appendFileSync(env.GITHUB_STEP_SUMMARY, line + '\n');
  };
  const mode = String(env.FACTORY_MODE ?? '');
  if (mode !== 'shadow' && mode !== 'triage') {
    say(`factory command: refused in mode ${mode || 'unset'}`);
    return { action: 'refused-mode', exit: 1 };
  }
  const number = Number(env.ISSUE_NUMBER);
  if (!Number.isInteger(number) || number < 1) {
    say('factory command: bad issue number');
    return { action: 'bad-issue', exit: 1 };
  }
  const cmd = parseCommand(env.COMMENT_BODY);
  if (!cmd) {
    say('factory command: not a factory command');
    return { action: 'ignored', exit: 0 };
  }
  clients ??= openCommandClients(env);
  const policy = loadPolicy(env);
  const gh = commandClient(clients.raw, clients.vars, { mode });
  const live = mode === 'triage';
  const reply = async (kind, d) => {
    if (live) await gh.req('POST', `/repos/{repo}/issues/${number}/comments`, { body: replyBody(kind, d) });
  };

  const by = String(env.COMMENT_AUTHOR ?? '');
  if (!(await approverOk(by, policy, gh))) {
    say(`factory command: ${by} is not an approver`);
    await reply('refused');
    return { action: 'refused-approver', exit: 0 };
  }
  if (!cmd.verb) {
    say('factory command: unknown command');
    await reply('unknown');
    return { action: 'unknown', exit: 0 };
  }
  // A re-run replays the original comment event, so COMMENT_AUTHOR is still the admin who wrote it. Only the first
  // attempt is the admin's own command; a re-run by anyone with write access is refused (fail closed).
  const attempt = env.GITHUB_RUN_ATTEMPT;
  if (cmd.verb === 'resume' && (attempt !== '1' || !(await adminOk(by, gh)))) {
    say(`factory command: ${by} may pause but not resume, or this is a re-run (attempt ${attempt ?? 'unset'}); comment again to resume`);
    await reply('resume-refused');
    return { action: 'refused-resume', exit: 0 };
  }
  const value = cmd.verb === 'pause' ? '1' : '0';
  // A refused or missing variable write still gets a visible reply, so the commenter is not left in silence.
  const failed = async (e) => {
    say(`factory command: FACTORY_PAUSED not changed: ${e.message}`);
    await reply('manual', { value });
    return { action: 'manual', exit: 1 };
  };
  if (!live) {
    say(`factory command (shadow, dry run): would set FACTORY_PAUSED=${value} and post notices; variables token ${clients.vars ? 'present' : 'absent'}`);
    return { action: 'dry-run', exit: 0 };
  }
  if (!clients.vars) {
    say(`factory command: no variables token; set FACTORY_PAUSED=${value} by hand`);
    await reply('manual', { value });
    return { action: 'manual', exit: 1 };
  }
  let current;
  try {
    current = await gh.req('GET', PAUSED_PATH);
  } catch (e) {
    return failed(e);
  }
  if (String(current?.value) === value) {
    await reply('already', { value });
    say(`factory command: FACTORY_PAUSED is already ${value}`);
    return { action: 'already', exit: 0 };
  }
  try {
    await gh.req('PATCH', PAUSED_PATH, { name: 'FACTORY_PAUSED', value });
  } catch (e) {
    return failed(e);
  }

  let list = [];
  try {
    list = (await gh.req('GET', `/repos/{repo}/issues?state=open&labels=${encodeURIComponent(policy.optInLabel)}&per_page=100`)) ?? [];
  } catch (e) {
    say(`factory command: cannot list opt-in issues: ${e.message}`);
  }
  let notices = 0;
  for (const i of list.filter((x) => !x.pull_request && x.number !== number).slice(0, 30)) {
    try {
      await gh.req('POST', `/repos/{repo}/issues/${i.number}/comments`, { body: noticeBody(cmd.verb, by) });
      notices += 1;
    } catch (e) {
      say(`factory command: notice on #${i.number} failed: ${e.message}`);
    }
  }
  await reply('done', { value, notices });
  say(`factory command: FACTORY_PAUSED=${value}, ${notices} notice(s)`);
  return { action: cmd.verb, exit: 0 };
}

// Script entry: the workflow runs this file. A thrown error prints one line and fails the run.
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  runCommand()
    .then((r) => {
      process.exitCode = r.exit;
    })
    .catch((e) => {
      console.error('factory command: ' + e.message);
      process.exitCode = 1;
    });
}
