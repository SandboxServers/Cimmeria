#!/usr/bin/env bash
# lockdown.sh <workspace> <control> <out> (R4-16): gives the coder user its own copies of the
# Cargo and Rustup homes and owns the trees it works in, then proves as that user that it
# cannot reach the runner's secrets or change any program the runner's PATH can run.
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

# The hosted image leaves these open to every user; later steps run programs from them.
sudo chmod -R o-w /opt /usr/local /usr/share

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
NONE_READABLE='for f in "$@"; do if cat "$f" >/dev/null 2>&1; then exit 1; fi; done'

# Passes when coder cannot change anything a later step could find on PATH.
PATH_SAFE='case "$1" in *:) exit 1 ;; esac
IFS=:; set -f; for e in $1; do
  case "$e" in /*) ;; *) exit 1 ;; esac
  d="$e"
  while [ "$d" != "/" ]; do
    if [ -e "$d" ] && [ -w "$d" ]; then exit 1; fi
    d="$(dirname "$d")"
  done
  if [ -d "$e" ] && [ -n "$(find -L "$e" -maxdepth 1 -writable -print -quit 2>/dev/null)" ]; then exit 1; fi
done'

# Passes when the control copy is readable, and coder cannot change it or rename its folder.
CONTROL_SAFE='[ -r "$1/factory/cimmeria/code/code-run.mjs" ] || exit 1
[ ! -w "$(dirname "$1")" ] || exit 1
[ -z "$(find "$1" -writable ! -type l -print -quit)" ]'

check no_extra_group '[ "$(id -Gn)" = "nogroup" ]'
check sudo_denied 'if sudo -n true >/dev/null 2>&1; then exit 1; fi'
check docker_socket 'if [ -r /var/run/docker.sock ] || [ -w /var/run/docker.sock ]; then exit 1; fi'
check github_env '[ -e "$1" ] && [ ! -w "$1" ]' "$GITHUB_ENV"
check github_output '[ -e "$1" ] && [ ! -w "$1" ]' "$GITHUB_OUTPUT"
check github_path '[ -e "$1" ] && [ ! -w "$1" ]' "$GITHUB_PATH"
check control_readonly "$CONTROL_SAFE" "$CONTROL"
check runner_environ "$NONE_READABLE" "/proc/$worker_pid/environ" "/proc/$listener_pid/environ"
check runner_credentials "$NONE_READABLE" "${CREDENTIALS[@]}"
check path_readonly "$PATH_SAFE" "$PATH"
check toolchain_workspace 'cargo --version >/dev/null 2>&1 && cargo nextest --version >/dev/null 2>&1 && touch "$1/.lockdown-probe" && rm -f "$1/.lockdown-probe"' "$WORKSPACE"

echo "lockdown: all checks passed"
