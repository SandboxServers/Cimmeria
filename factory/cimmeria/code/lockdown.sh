#!/usr/bin/env bash
# lockdown.sh <workspace> <control> <out> (R4-16): gives the coder user its own copies of the
# Cargo and Rustup homes and owns the trees it works in, then proves as that user that it
# cannot reach the runner's secrets or change any program the runner's PATH can run.
# Run by the runner's user after `prepare` and before the model. Each check prints its
# name when it passes, never a value. A failed check prints the rule and the path that broke
# it, the other checks still run, and the script then exits 1.
set -euo pipefail

if [ "$#" -ne 3 ]; then
  echo "usage: lockdown.sh <workspace> <control> <out>" >&2
  exit 1
fi
WORKSPACE="$1"
CONTROL="$2"
OUT="$3"
CARGO_HOME="${CARGO_HOME:-$HOME/.cargo}"
RUSTUP_HOME="${RUSTUP_HOME:-$HOME/.rustup}"
export CARGO_HOME RUSTUP_HOME

fail() {
  echo "lockdown: $1" >&2
  exit 1
}

# as_coder: runs a command as coder, with coder's home and the runner's PATH. The
# model's token never comes through here: it is preserved by the caller, not an argument.
as_coder() {
  sudo -u coder --preserve-env=CARGO_HOME,RUSTUP_HOME env HOME=/home/coder PATH="$PATH" "$@"
}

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

# grant_traverse PATH: gives others the execute bit on each parent of PATH, and nothing else.
grant_traverse() {
  local dir
  dir="$(dirname "$1")"
  while [ "$dir" != "/" ]; do
    sudo chmod o+x "$dir"
    dir="$(dirname "$dir")"
  done
}

for v in GITHUB_ENV GITHUB_OUTPUT GITHUB_PATH RUNNER_TEMP; do
  [ -n "${!v:-}" ] || fail "$v is not set"
done
for tree in "$WORKSPACE" "$OUT" "$CONTROL" "$CARGO_HOME" "$RUSTUP_HOME"; do
  [ -e "$tree" ] || fail "missing: $tree"
done

if ! id -u coder >/dev/null 2>&1; then
  sudo useradd --create-home --home-dir /home/coder --no-user-group --gid nogroup --shell /bin/bash coder
fi
for tree in "$WORKSPACE" "$OUT"; do
  grant_traverse "$tree"
  sudo chown -R coder "$tree"
done
grant_traverse "$CONTROL"
grant_traverse "$GITHUB_ENV"

# coder gets copies: the originals are on the runner's PATH and stay the runner's.
for pair in "$CARGO_HOME:/home/coder/.cargo" "$RUSTUP_HOME:/home/coder/.rustup"; do
  src="${pair%:*}"
  dst="${pair##*:}"
  grant_traverse "$src/x"
  sudo rm -rf "$dst"
  sudo cp -a "$src" "$dst"
  sudo chown -R coder "$dst"
done
CARGO_HOME=/home/coder/.cargo
RUSTUP_HOME=/home/coder/.rustup
export CARGO_HOME RUSTUP_HOME
# The model and collect steps read these two from the job environment. Every later step
# sees them too, and coder owns both trees: after this script, the runner's user must
# never run cargo, rustc or rustup.
{
  echo "CARGO_HOME=$CARGO_HOME"
  echo "RUSTUP_HOME=$RUSTUP_HOME"
} >> "$GITHUB_ENV"

# The hosted image leaves folders here open to every user (/opt, /usr/share, /usr/local and
# /usr/lib/jvm, which /usr/bin/java points to); later steps run programs from them.
sudo find /usr /opt /etc "$HOME" -xdev -ignore_readdir_race \( -type f -o -type d \) -perm -o+w -exec chmod o-w {} +

# The runner's processes must exist, or the environ check proves nothing.
worker_pid="$(pgrep -x Runner.Worker | head -n 1 || true)"
listener_pid="$(pgrep -x Runner.Listener | head -n 1 || true)"
[ -n "$worker_pid" ] && [ -n "$listener_pid" ] || fail "runner processes not found"

# The runner's install folder is two levels above the Listener's program (<root>/bin/Runner.Listener).
listener_exe="$(sudo readlink -f "/proc/$listener_pid/exe")"
RUNNER_ROOT="$(dirname "$(dirname "$listener_exe")")"
RUNNER_WORK="$(dirname "$RUNNER_TEMP")"
mapfile -t CREDENTIALS < <(sudo find "$RUNNER_ROOT" "$(dirname "$RUNNER_WORK")" -name '.credentials*' -type f 2>/dev/null | sort -u || true)
[ "${#CREDENTIALS[@]}" -gt 0 ] || fail "no runner credential files found"
sudo chmod o-rwx "${CREDENTIALS[@]}"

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
