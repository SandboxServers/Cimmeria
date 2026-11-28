// Registers the Discord bridge with the MCP clients through their own CLIs (`claude mcp`,
// `codex mcp`). Only the entry named SERVER_NAME is touched; every other MCP setting stays as is.
// No secret goes into a command line or a client config: the server reads its token from the
// environment or from the repo's .env.discord at launch.
import { spawnSync } from 'node:child_process';
import { accessSync, constants, readFileSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { delimiter, join, resolve } from 'node:path';

export const SERVER_NAME = 'cimmeria-discord';

/**
 * Finds `name` on PATH the way a shell would, honouring PATHEXT on Windows.
 * Returns the absolute path, or null when the program is not installed.
 */
export function findExecutable(name, env = process.env, platform = process.platform) {
  const dirs = (env.PATH ?? env.Path ?? '').split(platform === 'win32' ? ';' : delimiter);
  const exts =
    platform === 'win32' ? (env.PATHEXT ?? '.COM;.EXE;.BAT;.CMD').split(';').filter(Boolean) : [''];
  for (const dir of dirs) {
    if (!dir) continue;
    for (const ext of exts) {
      const path = resolve(dir, name + ext.toLowerCase());
      try {
        if (!statSync(path).isFile()) continue;
        if (platform !== 'win32') accessSync(path, constants.X_OK);
        return path;
      } catch {
        // Missing or not executable: keep looking.
      }
    }
  }
  return null;
}

/**
 * The version of a Node executable from `<node> --version`, as [major, minor, patch]. Returns null
 * when the executable does not run or does not print a version.
 */
export function nodeVersion(executable, run = runCli) {
  const result = run(executable, ['--version']);
  const match = /^v?(\d+)\.(\d+)\.(\d+)/.exec(result.stdout.trim());
  return result.status === 0 && match ? match.slice(1).map(Number) : null;
}

/** Quotes one argument for cmd.exe, which runs the npm `.cmd` shims on Windows. */
function cmdQuote(arg) {
  if (/["%!\r\n]/.test(arg)) {
    throw new Error(
      'The Windows client launcher cannot use paths containing ", %, !, or line breaks.',
    );
  }
  return /[\s&()^|<>,;=]/.test(arg) ? `"${arg}"` : arg;
}

/** Runs a client CLI and captures its output. Never inherits stdin, so it cannot prompt. */
export function runCli(executable, args, env = process.env) {
  const { DISCORD_BOT_TOKEN: _token, ...clientEnv } = env;
  const viaShell = process.platform === 'win32' && /\.(cmd|bat)$/i.test(executable);
  const result = viaShell
    ? spawnSync([executable, ...args].map(cmdQuote).join(' '), {
        env: clientEnv,
        encoding: 'utf8',
        shell: true,
        stdio: ['ignore', 'pipe', 'pipe'],
        timeout: 60_000,
      })
    : spawnSync(executable, args, {
        env: clientEnv,
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'pipe'],
        timeout: 60_000,
      });
  return {
    status: result.status ?? -1,
    stdout: result.stdout ?? '',
    stderr: result.stderr ?? '',
    error: result.error?.message,
  };
}

function failure(label, result) {
  const detail = (result.error ?? result.stderr.trim()) || result.stdout.trim();
  return `${label} failed (exit ${result.status})${detail ? `: ${detail}` : ''}`;
}

/**
 * The user-scope Claude entry named `name` as Claude Code stored it, or null when there is none or
 * the config cannot be read. `CLAUDE_CONFIG_DIR` moves the config, as it does for Claude Code.
 */
export function readClaudeEntry(name, env = process.env) {
  try {
    const file = join(env.CLAUDE_CONFIG_DIR || homedir(), '.claude.json');
    const config = JSON.parse(readFileSync(file, 'utf8'));
    return config.mcpServers?.[name] ?? null;
  } catch {
    return null;
  }
}

/**
 * The `claude mcp add` arguments that recreate a stored stdio entry, or null when the entry has
 * settings this tool does not carry over (env, other transports). Env is left out on purpose: it
 * can hold a token, and a token must not travel on a command line.
 */
function claudeRestoreArgs(entry) {
  const stdio = (entry.type ?? 'stdio') === 'stdio' && typeof entry.command === 'string';
  if (!stdio || Object.keys(entry.env ?? {}).length > 0) return null;
  return ['mcp', 'add', '--scope', 'user', SERVER_NAME, '--', entry.command, ...(entry.args ?? [])];
}

/**
 * Claude Code, user scope, so the bridge is available in every checkout and worktree.
 * `claude mcp add` refuses an existing name and `claude mcp get` would start the server for a
 * health check, so the entry is removed from user scope and added again. The previous entry is
 * read first; if the add fails, it is added back so a working registration is not lost.
 */
export function registerClaude(
  executable,
  launch,
  { run = runCli, dryRun = false, readEntry = readClaudeEntry } = {},
) {
  const remove = ['mcp', 'remove', '--scope', 'user', SERVER_NAME];
  const add = ['mcp', 'add', '--scope', 'user', SERVER_NAME, '--', launch.command, ...launch.args];
  if (dryRun) return { ok: true, action: 'would register', commands: [remove, add] };
  const previous = readEntry(SERVER_NAME);
  const removed = run(executable, remove);
  const added = run(executable, add);
  if (added.status === 0) {
    return { ok: true, action: removed.status === 0 ? 'updated' : 'registered' };
  }
  const message = failure('claude mcp add', added);
  if (!previous) return { ok: false, message };
  const restore = claudeRestoreArgs(previous);
  if (!restore) {
    const note = 'the previous entry has settings this tool cannot restore; register it again';
    return { ok: false, message: `${message}; ${note}` };
  }
  const restored = run(executable, restore);
  return {
    ok: false,
    message:
      restored.status === 0
        ? `${message}; the previous entry was restored`
        : `${message}; restoring the previous entry also failed: ${failure('claude mcp add', restored)}`,
  };
}

/**
 * Codex keeps one global config. An identical entry is left alone, so any timeouts or tool
 * filters the developer added to it survive; a different one is replaced by `codex mcp add`.
 */
export function registerCodex(executable, launch, { run = runCli, dryRun = false } = {}) {
  const add = ['mcp', 'add', SERVER_NAME, '--', launch.command, ...launch.args];
  const current = run(executable, ['mcp', 'get', '--json', SERVER_NAME]);
  if (current.status === 0 && sameLaunch(current.stdout, launch)) {
    return { ok: true, action: 'already registered' };
  }
  if (dryRun) return { ok: true, action: 'would register', commands: [add] };
  const added = run(executable, add);
  if (added.status !== 0) return { ok: false, message: failure('codex mcp add', added) };
  return { ok: true, action: current.status === 0 ? 'updated' : 'registered' };
}

function sameLaunch(json, launch) {
  try {
    const transport = JSON.parse(json).transport ?? {};
    return (
      transport.type === 'stdio' &&
      transport.command === launch.command &&
      JSON.stringify(transport.args ?? []) === JSON.stringify(launch.args)
    );
  } catch {
    return false;
  }
}

export const CLIENTS = [
  {
    id: 'claude',
    label: 'Claude Code',
    bin: 'claude',
    register: registerClaude,
    verify: 'Restart Claude Code, run /mcp, and check that cimmeria-discord is connected.',
    install: 'https://docs.anthropic.com/en/docs/claude-code',
  },
  {
    id: 'codex',
    label: 'Codex',
    bin: 'codex',
    register: registerCodex,
    verify: 'Restart Codex, run /mcp, and check that cimmeria-discord lists its three tools.',
    install: 'https://developers.openai.com/codex/cli',
  },
];
