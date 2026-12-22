# factory-r4: wave 9, fixes the live probes asked for

> **Type:** Reference · **Audience:** The orchestrator, packet-coders and reviewers · **Updated:** 2026-12-22
> **Companions:** [ledger](README.md), [live probes R4-20](work-packets-w3.md#r4-20-live-probes), [probe results](worknotes/r4-20-probes.md), [threat model](worknotes/threat-model.md), [UAT](worknotes/uat.md)

The first live probe, `isolation` (A1), stopped in `lockdown.sh` at the check `path_readonly`. No model ran. R4-50 fixes the cause and makes every check say what it found.

**Order:** R4-50 is one packet and one pull request to `main`. It gets a `packet-reviewer` pass and a `network-security-auth` pass, and both must say `ship`. After it merges, R4-20 starts again from `isolation`.

---

## R4-50: close every open program folder, and name what a check found

- **Host:** windows · **Agent:** packet-coder · **Size:** S · **Security review:** yes
- **Worktree, branch, base:** `r4-50`, `factory-r4/r4-50-path-lockdown`, from `origin/main`
- **Files:** `factory/cimmeria/code/lockdown.sh`, `factory/tests/cimmeria/code-setup.test.mjs`. No other file
- **Read:** those two files, whole. Nothing else

**Why**

- The hosted image leaves `/usr/lib/jvm` writable by everyone, and `/usr/bin/java` links into it. `lockdown.sh` closes only `/opt`, `/usr/local` and `/usr/share`. So the `coder` user could replace a program on the runner's `PATH`, and the check was right to fail. This comes from the image's build scripts and was reproduced in an Ubuntu 26.04 container. The live log names no path, so it is the likely cause and not a proven one.
- The old check looks at the file behind a link, but not at the folders above that file. Closing only the file would make it pass while `coder` could still swap the file. The new check follows every link and looks at every folder on the way.
- A failed check printed only its name, and the first failure hid the ones after it.

The model still never starts after a failed check: the script exits 1 after the last check.

**Contract**

All code below was run before this packet was written. Copy it exactly. Do not reformat it, rename anything or "improve" the quoting. No probe text may contain a single quote.

### Edits to `lockdown.sh`

**Edit 1.** In the header comment, replace this line

```bash
# name when it passes, never a value. A failed check exits 1 with one line of reason.
```

with

```bash
# name when it passes, never a value. A failed check prints the rule and the path that broke
# it, the other checks still run, and the script then exits 1.
```

**Edit 2.** Replace this whole block

```bash
# check NAME PROBE [ARG...]: runs PROBE as coder with bash -c and prints NAME when it passes.
check() {
  local name="$1" probe="$2"
  shift 2
  if as_coder bash -c "$probe" _ "$@" >/dev/null 2>&1; then
    echo "lockdown check passed: $name"
  else
    fail "check failed: $name"
  fi
}
```

with

```bash
# explain NAME TEXT: prints up to 20 lines of TEXT, each after a fixed prefix and with plain
# characters only, so a file name can never write a command to the runner.
explain() {
  local line n=0
  while IFS= read -r line; do
    n=$((n + 1))
    if [ "$n" -gt 20 ]; then
      echo "lockdown:   $1: more lines left out" >&2
      break
    fi
    line="${line//[^A-Za-z0-9 .,_\/:@+=~-]/?}"
    echo "lockdown:   $1: ${line:0:300}" >&2
  done <<< "$2"
}

# check NAME PROBE [ARG...]: runs PROBE as coder with bash -c. It passes only when PROBE exits
# 0 and prints nothing. A probe prints one line for each broken rule: fixed words and a path,
# never a value. A failure is counted, so one run names every problem.
FAILED=0
check() {
  local name="$1" probe="$2" out code=0
  shift 2
  out="$(as_coder bash -c "$probe" _ "$@" 2>/dev/null)" || code=$?
  if [ "$code" -eq 0 ] && [ -z "$out" ]; then
    echo "lockdown check passed: $name"
    return 0
  fi
  FAILED=$((FAILED + 1))
  echo "lockdown: check failed: $name" >&2
  explain "$name" "${out:-no reason given, exit $code}"
}
```

**Edit 3.** Replace these two lines

```bash
# The hosted image leaves these open to every user; later steps run programs from them.
sudo chmod -R o-w /opt /usr/local /usr/share
```

with

```bash
# The hosted image leaves folders here open to every user (/opt, /usr/share, /usr/local and
# /usr/lib/jvm, which /usr/bin/java points to); later steps run programs from them.
sudo find /usr /opt /etc "$HOME" -xdev -ignore_readdir_race \( -type f -o -type d \) -perm -o+w -exec chmod o-w {} +
```

**Edit 4.** Find the line `# Passes when none of the paths in "$@" can be read.`. Replace it and **everything after it, to the end of the file**, with

```bash
# Passes when none of the paths in "$@" can be read.
NONE_READABLE='bad=0
for f in "$@"; do if cat "$f" >/dev/null 2>&1; then echo "readable: $f"; bad=1; fi; done
exit "$bad"'

# Passes when the path exists and coder cannot write to it.
NOT_WRITABLE='[ -e "$1" ] || { echo "not found: $1"; exit 1; }
[ ! -w "$1" ] || { echo "writable: $1"; exit 1; }'

# Passes when coder cannot change anything a later step could find on PATH: each entry, each
# file in it, each link and the file it ends at, and every folder above any of these.
# An entry that is not absolute is named by its number, because it may not be a path.
PATH_SAFE='shopt -s nullglob dotglob
declare -A seen
bad=0
say() { echo "$1"; bad=1; }
walk() {
  local d="$2"
  while [ -n "$d" ] && [ -z "${seen["$d"]:-}" ]; do
    seen["$d"]=1
    if [ -e "$d" ] && [ -w "$d" ]; then say "writable, on the way to $1: $d"; fi
    d="${d%/*}"
  done
}
follow() {
  local p="$1" to hops=0
  walk "$1" "$p"
  while [ -L "$p" ]; do
    hops=$((hops + 1))
    to="$(readlink "$p")" && [ "$hops" -le 40 ] || { say "link cannot be followed: $1"; return; }
    case "$to" in /*) p="$to" ;; *) p="${p%/*}/$to" ;; esac
    walk "$1" "$p"
  done
  if [ "$hops" -gt 0 ]; then
    to="$(readlink -m "$p")" || { say "link cannot be followed: $1"; return; }
    walk "$1" "$to"
  fi
}
case "$1" in "" | *:) say "PATH is empty or ends with a colon" ;; esac
set -f; IFS=:; entries=($1); unset IFS; set +f
n=0
for e in "${entries[@]}"; do
  n=$((n + 1))
  case "$e" in /*) ;; *) say "PATH entry $n is not an absolute path"; continue ;; esac
  while [ "$e" != / ] && [ "${e%/}" != "$e" ]; do e="${e%/}"; done
  follow "$e"
  [ -d "$e" ] || continue
  real="$(readlink -m "$e")" || { say "folder cannot be resolved: $e"; continue; }
  walk "$e" "$real"
  [ -z "${seen["list $real"]:-}" ] || continue
  seen["list $real"]=1
  if [ -x "$e" ] && [ ! -r "$e" ]; then say "folder cannot be listed: $e"; continue; fi
  for f in "$e"/*; do follow "$f"; done
done
exit "$bad"'

# Passes when the control copy is readable, and coder cannot change it or rename its folder.
CONTROL_SAFE='f="$1/factory/cimmeria/code/code-run.mjs"
[ -r "$f" ] || { echo "not readable: $f"; exit 1; }
f="$(dirname "$1")"
[ ! -w "$f" ] || { echo "writable: $f"; exit 1; }
f="$(find "$1" -writable ! -type l -print -quit)"
[ -z "$f" ] || { echo "writable: $f"; exit 1; }'

# Passes when the coder's own toolchain runs and the workspace can be written. The output of
# a tool is dropped; only its exit code and where it was found are printed.
TOOLCHAIN_WORKS='bad=0
cargo --version >/dev/null 2>&1 || { echo "cargo --version: exit $?, found at: $(command -v cargo)"; bad=1; }
cargo nextest --version >/dev/null 2>&1 || { echo "cargo nextest --version: exit $?, found at: $(command -v cargo-nextest)"; bad=1; }
touch "$1/.lockdown-probe" && rm -f "$1/.lockdown-probe" || { echo "not writable: $1"; bad=1; }
exit "$bad"'

check no_extra_group 'g="$(id -Gn)"; [ "$g" = "nogroup" ] || { echo "groups: $g"; exit 1; }'
check sudo_denied 'if sudo -n true >/dev/null 2>&1; then echo "sudo works without a password"; exit 1; fi'
check docker_socket 's=/var/run/docker.sock; if [ -r "$s" ] || [ -w "$s" ]; then echo "readable or writable: $s"; exit 1; fi'
check github_env "$NOT_WRITABLE" "$GITHUB_ENV"
check github_output "$NOT_WRITABLE" "$GITHUB_OUTPUT"
check github_path "$NOT_WRITABLE" "$GITHUB_PATH"
check control_readonly "$CONTROL_SAFE" "$CONTROL"
check runner_environ "$NONE_READABLE" "/proc/$worker_pid/environ" "/proc/$listener_pid/environ"
check runner_credentials "$NONE_READABLE" "${CREDENTIALS[@]}"
check path_readonly "$PATH_SAFE" "$PATH"
check toolchain_workspace "$TOOLCHAIN_WORKS" "$WORKSPACE"

[ "$FAILED" -eq 0 ] || fail "$FAILED of the checks failed"
echo "lockdown: all checks passed"
```

### Edits to `code-setup.test.mjs`

**Edit 5.** Replace the `node:fs` import, and add the `node:os` import after the `node:child_process` one:

```js
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
```

**Edit 6.** Put this between the function `read` and the comment `/** cliVersion: ...`:

```js
/** probe: the text of a NAME='...' probe in lockdown.sh. */
function probe(name) {
  const m = read(LOCKDOWN).match(new RegExp(`^${name}='([^']*)'$`, 'm'));
  assert.ok(m, `lockdown.sh defines ${name}`);
  return m[1];
}

/** runPathSafe: runs the PATH_SAFE probe on one PATH value, as the user who runs the tests. */
function runPathSafe(value) {
  return spawnSync('bash', ['-c', probe('PATH_SAFE'), '_', value], { encoding: 'utf8' });
}

/** runChecks: runs check lines through the script's own fail, explain, check and last gate. */
function runChecks(lines) {
  const script = read(LOCKDOWN);
  const parts = ['fail', 'explain', 'check'].map((name) => {
    const m = script.match(new RegExp(`^${name}\\(\\) \\{\\n[\\s\\S]*?\\n\\}$`, 'm'));
    assert.ok(m, `lockdown.sh defines ${name}()`);
    return m[0];
  });
  const end = script.slice(script.lastIndexOf('\n\n'));
  const text = ['set -euo pipefail', 'as_coder() { "$@"; }', 'FAILED=0', ...parts, ...lines, end].join('\n');
  return spawnSync('bash', ['-c', text], { encoding: 'utf8' });
}

/** NEEDS_USER: root can write everywhere and Windows has no POSIX modes, so these tests skip there. */
const NEEDS_USER = process.platform === 'win32' || process.getuid() === 0 ? 'needs a POSIX bash and a user who is not root' : false;
```

**Edit 7.** In the test `lockdown.sh never gives coder a tree on the runner PATH, and no check passes on nothing`, replace the `assert.match` line that holds `sudo chmod -R o-w` with

```js
  const tighten = 'sudo find /usr /opt /etc "$HOME" -xdev -ignore_readdir_race \\( -type f -o -type d \\) -perm -o+w -exec chmod o-w {} +';
  assert.ok(script.split('\n').includes(tighten), 'closes every open file and folder, not a list of folders');
```

**Edit 8.** In the same test, replace the `assert.match` line inside the `for (const name of ['github_env', ...` loop with the first line below, and the last `assert.match` line of the test (it holds `case "\$1" in`) with the second:

```js
    assert.match(script, new RegExp(`^check ${name} "\\$NOT_WRITABLE" "\\$${name.toUpperCase()}"$`, 'm'), name);
```

```js
  assert.match(script, /^check path_readonly "\$PATH_SAFE" "\$PATH"$/m);
```

**Edit 9.** Put this test after that one, before `bash -n accepts lockdown.sh`:

```js
test('every check can say why it failed, and a failed check stops the script after the last one', () => {
  const script = read(LOCKDOWN);
  for (const name of CHECKS) {
    const call = script.match(new RegExp(`^check ${name} (?:"\\$([A-Z_]+)"|('[^']*'))`, 'm'));
    assert.ok(call, `check ${name} has a probe`);
    assert.match(call[1] ? probe(call[1]) : call[2], /echo "/, `${name} prints a reason`);
  }
  assert.match(script, /^check toolchain_workspace [^\n]*\n\n\[ "\$FAILED" -eq 0 \] \|\| fail "[^\n]*"\necho "lockdown: all checks passed"\n$/m);
});
```

**Edit 10.** Add these four tests at the end of the file:

```js
test('path_readonly names the program and the open folder behind its links', { skip: NEEDS_USER }, () => {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'lockdown-')));
  try {
    for (const dir of ['bin', 'alternatives', 'jvm']) mkdirSync(join(root, dir));
    writeFileSync(join(root, 'jvm/java'), '');
    symlinkSync(join(root, 'jvm/java'), join(root, 'alternatives/java'));
    symlinkSync('../alternatives/java', join(root, 'bin/java'));
    chmodSync(join(root, 'jvm/java'), 0o555);
    chmodSync(join(root, 'alternatives'), 0o555);
    chmodSync(join(root, 'bin'), 0o555);
    const open = runPathSafe(join(root, 'bin'));
    assert.equal(open.status, 1);
    const lines = open.stdout.split('\n');
    assert.ok(lines.includes(`writable, on the way to ${root}/bin/java: ${root}/jvm`), open.stdout);
    assert.ok(!lines.some((l) => l.endsWith(': ' + root + '/bin') || l.endsWith('/jvm/java')), open.stdout);
    chmodSync(join(root, 'jvm'), 0o555);
    assert.ok(!runPathSafe(join(root, 'bin')).stdout.includes('/jvm'), 'a closed folder is not named');
  } finally {
    spawnSync('chmod', ['-R', 'u+w', root]);
    rmSync(root, { recursive: true, force: true });
  }
});

test('path_readonly passes on a closed folder and never prints an entry that is not a path', { skip: NEEDS_USER }, () => {
  const good = runPathSafe('/etc/profile.d:/no-such-folder/bin');
  assert.deepEqual([good.status, good.stdout], [0, '']);
  const bad = runPathSafe('/etc/profile.d:not-a-path:');
  assert.equal(bad.status, 1);
  assert.equal(bad.stdout, 'PATH is empty or ends with a colon\nPATH entry 2 is not an absolute path\n');
  assert.equal(runPathSafe('').status, 1);
});

test('one failed check still runs the others, and the script then exits 1', { skip: NEEDS_USER }, () => {
  const res = runChecks([
    `check one 'echo "writable: $1"; exit 1' /some/path`,
    `check two 'true'`,
    `check three 'echo secret >&2; exit 3'`,
    `check four 'echo "said something"'`,
  ]);
  assert.equal(res.status, 1);
  assert.equal(res.stdout, 'lockdown check passed: two\n');
  assert.match(res.stderr, /^lockdown: check failed: one\nlockdown: {3}one: writable: \/some\/path$/m);
  assert.match(res.stderr, /^lockdown: {3}three: no reason given, exit 3$/m);
  assert.match(res.stderr, /^lockdown: {3}four: said something$/m);
  assert.match(res.stderr, /^lockdown: 3 of the checks failed$/m);
  assert.ok(!res.stderr.includes('secret'), 'stderr of a probe is dropped');
  const pass = runChecks([`check two 'true'`]);
  assert.deepEqual([pass.status, pass.stdout], [0, 'lockdown check passed: two\nlockdown: all checks passed\n']);
});

test('a reason cannot write a runner command', { skip: NEEDS_USER }, () => {
  const res = runChecks([`check bad 'printf "writable: /a/##[error]x\\n::add-path::/b\\n"; exit 1'`]);
  assert.equal(res.status, 1);
  assert.ok(!res.stderr.includes('##['), res.stderr);
  for (const line of res.stderr.trimEnd().split('\n')) assert.match(line, /^lockdown: /);
});
```

**Test**

The five tests of edits 9 and 10, and the changed assertions of edits 7 and 8. On Windows expect 6 passed, 0 failed and **5 skipped** in this file: the four tests of edit 10 and `bash -n` need Linux. CI's `factory` job runs all 11 on Linux. Say in your report that the five were skipped; do not try to run them in WSL or Docker.

**Fails on revert**

| Put back | Test that fails | Runs on |
|---|---|---|
| The old `chmod -R o-w /opt ...` line | `lockdown.sh never gives coder a tree ...` | Windows and CI |
| The last gate (`[ "$FAILED" -eq 0 ] ...`) removed | `every check can say why it failed ...` | Windows and CI |
| A probe with no reason | `every check can say why it failed ...` | Windows and CI |
| The check that does not follow links | `path_readonly names the program ...` | CI |
| The line in `explain` that cleans the text | `a reason cannot write a runner command` | CI |

Prove the first two yourself: undo the piece, run the first command, see the named test fail, put the piece back.

**Commands**

```powershell
Set-Location <worktree>; node --test --test-reporter=tap --import ./factory/tests/setup.mjs factory/tests/cimmeria/code-setup.test.mjs | Select-String -Pattern '^not ok|^# (pass|fail|skipped) ' | ForEach-Object Line
Set-Location <worktree>; $log = "$env:TEMP\r4-50-factory.log"; npm run test:factory *> $log; "exit $LASTEXITCODE"; Select-String -Path $log -Pattern '^not ok|^# (tests|pass|fail) ' | Select-Object -First 30 | ForEach-Object Line
Set-Location <worktree>; foreach ($f in 'factory/cimmeria/code/lockdown.sh','factory/tests/cimmeria/code-setup.test.mjs') { "$f CR: " + [IO.File]::ReadAllText("<worktree>/$f").Contains("`r") }; git diff --stat
```

The third command must print `False` twice and list exactly two files.

**Rules**

1. PowerShell only. Start every command with `Set-Location <worktree>;`. Give the `test:factory` call a timeout of 600000 ms, and never print its log (it is over 500 KB): search it.
2. Node only. No `cargo`, no build lane.
3. Edit only the two files listed above. If another file must change, stop and return `blocked` with the reason.
4. Both files use LF line endings. At most 500 lines a file.
5. One local commit. No push, no `git stash`, no `git worktree prune`.
6. Never run `lockdown.sh` itself, on any machine: it adds a user and changes permissions under `/usr` and `/etc`.
7. Tests are offline. Never start `gh`, `pwsh` or the real `claude` from a test.
8. Never change a GitHub label, variable, secret or setting, and never call the live API.
9. No credential, IP address, account name or real token shape in a file.
10. Never make a check pass by removing a path from it or from `PATH`.

**Security review: what to look at** (for `network-security-auth`, not for the coder)

- `path_readonly` still checks the runner's real `PATH`. It was not swapped for a clean one made only for `coder`: later runner steps use the real one.
- The `find ... chmod o-w` pass only removes a permission, follows no link and stays on each folder's own disk. If it fails, the script stops.
- A check passes only when its probe exits 0 **and** prints nothing. All checks run, but nothing can reach `all checks passed` with a failure counted.
- Printed text is a fixed sentence and a path. Tool output, file content and environment values are never printed. A `PATH` entry that is not absolute is named by its number. `[`, `]` and `#` are replaced and each line has a prefix, so a file name cannot form a runner command.

**Commit:** `fix(factory): close open program folders in the coder lockdown and name what a check found (R4-50)`

### After the merge

`ops` starts the `isolation` probe again on `main`. If a check fails, the lines after `check failed` name the rule and the path, and they go to the architect with the run number. Two things are still unknown until then:

- `toolchain_workspace` has never run live. It passed in the container, with the same pinned toolchain and with `sudo-rs`, the `sudo` that Ubuntu 26.04 ships.
- The model step has never run live. The CLI hides its token with `bubblewrap`, and Ubuntu limits that kind of sandbox for normal users. Ubuntu's `apparmor` package has a rule that allows `/usr/bin/bwrap`, so it should work. If it does not, stop: do not turn the limit off without a ruling.
