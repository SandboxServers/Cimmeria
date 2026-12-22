#!/usr/bin/env bash
# lockdown.sh <workspace> <control> <out> (R4-16): makes the coder user the owner of the
# trees it works in, then proves as that user that it cannot reach the runner's secrets.
# Run by the runner's user after `prepare` and before the model. Each check prints its
# name when it passes, never a value. A failed check exits 1 with one line of reason.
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
for tree in "$WORKSPACE" "$OUT" "$CARGO_HOME" "$RUSTUP_HOME"; do
  [ -e "$tree" ] || fail "missing: $tree"
done

if ! id -u coder >/dev/null 2>&1; then
  sudo useradd --create-home --home-dir /home/coder --no-user-group --gid nogroup --shell /bin/bash coder
fi
for tree in "$WORKSPACE" "$OUT" "$CARGO_HOME" "$RUSTUP_HOME"; do
  grant_traverse "$tree"
  sudo chown -R coder "$tree"
done

# The runner's processes must exist, or the environ check proves nothing.
worker_pid="$(pgrep -x Runner.Worker | head -n 1 || true)"
listener_pid="$(pgrep -x Runner.Listener | head -n 1 || true)"
[ -n "$worker_pid" ] && [ -n "$listener_pid" ] || fail "runner processes not found"

# The runner's work folder is the parent of RUNNER_TEMP; its install folder is the parent
# of that. Credential files live in either.
RUNNER_WORK="$(dirname "$RUNNER_TEMP")"
mapfile -t CREDENTIALS < <(find "$RUNNER_WORK" "$(dirname "$RUNNER_WORK")" -maxdepth 2 -name '.credentials*' 2>/dev/null || true)

# Passes when none of the paths in "$@" can be read.
NONE_READABLE='for f in "$@"; do if cat "$f" >/dev/null 2>&1; then exit 1; fi; done'

check sudo_denied 'if sudo -n true >/dev/null 2>&1; then exit 1; fi'
check docker_socket 'if [ -r /var/run/docker.sock ] || [ -w /var/run/docker.sock ]; then exit 1; fi'
check github_env '[ ! -w "$1" ]' "$GITHUB_ENV"
check github_output '[ ! -w "$1" ]' "$GITHUB_OUTPUT"
check github_path '[ ! -w "$1" ]' "$GITHUB_PATH"
check control_readonly '! touch "$1/.lockdown-probe" 2>/dev/null' "$CONTROL"
check runner_environ "$NONE_READABLE" "/proc/$worker_pid/environ" "/proc/$listener_pid/environ"
check runner_credentials "$NONE_READABLE" "${CREDENTIALS[@]+"${CREDENTIALS[@]}"}"
check toolchain_workspace 'cargo --version >/dev/null 2>&1 && cargo nextest --version >/dev/null 2>&1 && touch "$1/.lockdown-probe" && rm -f "$1/.lockdown-probe"' "$WORKSPACE"

echo "lockdown: all checks passed"
