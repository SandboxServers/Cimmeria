// FR-42: the child_process module as a CLI child sees it under the stub loader (hooks.mjs). It re-exports the
// real module; the process-spawning functions below log one JSON line to FACTORY_STUB_LOG and return success
// with no output, so no gh, claude, pwsh or git runs. `git rev-parse HEAD` returns 40 zeros.
import { appendFileSync } from 'node:fs';
import { EventEmitter } from 'node:events';
import { Readable, Writable } from 'node:stream';

export * from 'node:child_process';

const SENTINEL = 'fixture-sentinel-token';
const ZERO_SHA = '0'.repeat(40);

/** Appends one JSON line to FACTORY_STUB_LOG. A run without the variable logs nothing. */
export function logStub(entry) {
  const file = process.env.FACTORY_STUB_LOG;
  if (file) appendFileSync(file, `${JSON.stringify(entry)}\n`);
}

const argvOf = (args) => (Array.isArray(args) ? args : []);
const optsOf = (args, opts) => (Array.isArray(args) ? opts : args);

// Logs one spawn. The sentinel flag is true when the fixture token is in an argument or an environment value.
function record(cmd, args, opts) {
  const env = opts?.env ?? process.env;
  const values = [...args, ...Object.values(env)];
  logStub({
    kind: 'spawn', cmd: String(cmd), args: args.map(String), envKeys: Object.keys(env).sort(),
    sentinel: values.some((v) => String(v).includes(SENTINEL)),
  });
}

// The stdout of a stubbed run: empty, except for `git rev-parse HEAD`.
function stdoutOf(cmd, args) {
  return /rev-parse HEAD/.test([cmd, ...args].join(' ')) ? `${ZERO_SHA}\n` : '';
}

// FACTORY_STUB_FAIL, for the claude child only: `claude` is a spawn error (binary missing), `claude-exit` exits 1.
function resultOf(cmd, args, opts) {
  record(cmd, args, opts);
  const fail = /(^|[\\/])claude(\.exe)?$/i.test(String(cmd)) ? process.env.FACTORY_STUB_FAIL : undefined;
  if (fail === 'claude') return { error: Object.assign(new Error('spawnSync claude ENOENT'), { code: 'ENOENT' }) };
  const out = stdoutOf(cmd, args);
  const text = opts?.encoding ? out : Buffer.from(out);
  return { pid: 0, status: fail === 'claude-exit' ? 1 : 0, signal: null, stdout: text, stderr: opts?.encoding ? '' : Buffer.alloc(0), output: [null, text, opts?.encoding ? '' : Buffer.alloc(0)], error: undefined };
}

// A ChildProcess stand-in: it exits 0 on the next tick and never runs anything.
function fakeChild() {
  const child = new EventEmitter();
  child.pid = 0;
  child.stdin = new Writable({ write(_chunk, _enc, cb) { cb(); } });
  child.stdout = Readable.from([]);
  child.stderr = Readable.from([]);
  child.kill = () => true;
  process.nextTick(() => {
    child.emit('exit', 0, null);
    child.emit('close', 0, null);
  });
  return child;
}

export function spawnSync(cmd, args, opts) {
  return resultOf(cmd, argvOf(args), optsOf(args, opts));
}

export function execFileSync(file, args, opts) {
  return resultOf(file, argvOf(args), optsOf(args, opts)).stdout;
}

export function execSync(cmd, opts) {
  return resultOf(cmd, [], opts).stdout;
}

export function spawn(cmd, args, opts) {
  record(cmd, argvOf(args), optsOf(args, opts));
  return fakeChild();
}

export function execFile(file, args, opts, cb) {
  const done = [args, opts].find((x) => typeof x === 'function') ?? (() => {});
  record(file, argvOf(args), optsOf(args, typeof opts === 'function' ? undefined : opts));
  process.nextTick(() => done(null, stdoutOf(file, argvOf(args)), ''));
  return fakeChild();
}
