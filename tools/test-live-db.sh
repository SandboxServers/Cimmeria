#!/usr/bin/env bash
# Run the live-DB test tier: the lib tests of every crate that has live-DB tests, in ONE
# nextest invocation under the `ci-live-db` profile, each live-DB test on its own database
# clone. CI (test.yml's build-and-test and live-db-slow, coverage.yml's coverage-live-db)
# and tools/build-lane/live-db-test.sh call this. With --wireclient it runs the wireclient
# end-to-end tests instead, under the `wireclient-e2e` profile.
#
# Usage:
#   DATABASE_URL=postgres://w-testing:w-testing@localhost:5433/sgwtest tools/test-live-db.sh [args...]
#   tools/test-live-db.sh --llvm-cov [args...]   # under `cargo llvm-cov --no-report nextest`
#   tools/test-live-db.sh [--llvm-cov] --build-only   # compile only; no database needed
#   tools/test-live-db.sh [--llvm-cov] [--build-only] --wireclient [args...]   # the wireclient e2e tests only
#   tools/test-live-db.sh --db-only [args...]   # only the live_db tests (CI: the rest ran in the workspace pass)
#   tools/test-live-db.sh [--db-only|--build-only] --workspace-build [args...]   # CI: the workspace build's selection
#   tools/test-live-db.sh --db-only --workspace-build --skip-slow [args...]   # CI: every live-DB test except the listed slow ones
#   tools/test-live-db.sh [--build-only] --slow-only [args...]   # CI: only the listed slow tests
#   tools/test-live-db.sh [flags...] --crate <name> [--crate <name>...] [args...]   # build and run only these crates of the list
#   tools/test-live-db.sh --dry-run [flags...]   # print the nextest command and exit (tests)
# Extra args pass through to nextest, e.g. a test-name substring or `--no-fail-fast`.
#
# Why a list: once cimmeria-services is split into several crates, running
# `-p cimmeria-services --lib` alone would run only the facade's tests and still pass,
# the #615 "green but empty" failure. Every crate with a `cimmeria-test-support`
# dev-dependency must be listed; the `live_db_wrapper_lists_every_test_support_crate`
# test in cimmeria-services checks that, and that this list matches test-live-db.ps1.
#
# Why one invocation: the profile's `live-db` test group (in .config/nextest.toml) runs
# the tests whose name contains `live_db` N at a time, one per database clone, across
# every test binary of a single nextest run, and the rest in parallel. The group and its
# slots span one run only, so per-crate runs would have to go one after another; one run
# also keeps one JUnit report.
#
# Why --workspace-build: `-p <crate> --lib` resolves features over only those packages, so
# units whose feature set differs from the `--workspace` build compile again. It selects
# the same crates as `--workspace $WORKSPACE_EXCLUDES` with a nextest filterset, so CI's
# live-DB steps recompile nothing; the explicit crate list stays (#615).
#
# Why --skip-slow and --slow-only: CI runs the listed slow tests in a parallel job; one list
# (tools/ci-runners/slow-live-db-tests.txt) builds both filters, so the two runs are exact
# complements (docs/analysis/ci-review/README.md §6.5).
#
# Why --crate: a test-name filter alone still compiles every crate of the list. One crate's
# live-DB tests need only that crate and what it depends on.
set -euo pipefail

# Crates whose lib tests include live-DB tests (`require_db_or_skip!`), one per line.
# cimmeria-test-support holds the gate itself and its tests. cimmeria-wire has no
# live-DB tests yet; it dev-depends on cimmeria-test-support (for LogCapture), so
# the guard requires it here, and its lib tests ran in this tier before the split.
LIVE_DB_CRATES=(
  cimmeria-resources
  cimmeria-auth
  cimmeria-identity
  cimmeria-cell-cover
  cimmeria-services
  cimmeria-test-support
  cimmeria-wire
  cimmeria-cell-catalog
  cimmeria-names
  cimmeria-content-engine
  cimmeria-minigame
  cimmeria-base-session
  cimmeria-cell-world
  cimmeria-base-methods
  cimmeria-base-world-entry
  cimmeria-cell-combat
  cimmeria-base
  cimmeria-base-crafting
  cimmeria-cell-content
  cimmeria-cell-console
  cimmeria-cell-interactions
  cimmeria-cell-methods
  cimmeria-cell-pets
  cimmeria-cell-duel
  cimmeria-cell-chatter
  cimmeria-cell-org
  cimmeria-cell-effect-scripts
  cimmeria-cell
  cimmeria-lab-mcp
  cimmeria-wireclient
)

# Flags, in either order, before any nextest args: --llvm-cov runs under
# `cargo llvm-cov --no-report nextest`; --build-only compiles the test binaries with
# exactly the arguments the real run uses (so the real run does not recompile) and
# stops, with no database needed. CI builds first while the schema loads in the
# background (tools/live-db-schema-load.sh), then runs this again to test. --wireclient
# runs the wireclient end-to-end tests (the `it` test binary) under their own profile
# instead of every crate's lib tests.
llvm_cov=0
build_only=0
wireclient=0
db_only=0
dry_run=0
workspace_build=0
skip_slow=0
slow_only=0
only=()
while :; do
  case "${1:-}" in
    --llvm-cov) llvm_cov=1; shift ;;
    --build-only) build_only=1; shift ;;
    --wireclient) wireclient=1; shift ;;
    --db-only) db_only=1; shift ;;
    --dry-run) dry_run=1; shift ;;
    --workspace-build) workspace_build=1; shift ;;
    --skip-slow) skip_slow=1; shift ;;
    --slow-only) slow_only=1; shift ;;
    --crate)
      if [ -z "${2:-}" ]; then echo "test-live-db: --crate needs a crate name" >&2; exit 2; fi
      only+=("$2"); shift 2 ;;
    *) break ;;
  esac
done
if [ ${#only[@]} -gt 0 ]; then
  if [ $wireclient -eq 1 ] || [ $workspace_build -eq 1 ] || [ $slow_only -eq 1 ]; then
    echo "test-live-db: --crate does not combine with --wireclient, --workspace-build or --slow-only" >&2
    exit 2
  fi
  for crate in "${only[@]}"; do
    case " ${LIVE_DB_CRATES[*]} " in
      *" $crate "*) ;;
      *) echo "test-live-db: $crate is not in LIVE_DB_CRATES" >&2; exit 2 ;;
    esac
  done
  LIVE_DB_CRATES=("${only[@]}")
fi
ROOT="$(cd "$(dirname "$0")/.." && pwd)"

SLOW_LIST="${SLOW_LIVE_DB_TESTS:-$ROOT/tools/ci-runners/slow-live-db-tests.txt}"
slow_expr=""
slow_crates=()
if [ $skip_slow -eq 1 ] || [ $slow_only -eq 1 ]; then
  if [ $wireclient -eq 1 ] || [ $llvm_cov -eq 1 ]; then
    echo "test-live-db: --skip-slow and --slow-only do not apply to --wireclient or --llvm-cov" >&2
    exit 2
  fi
  if [ $slow_only -eq 1 ]; then
    if [ $skip_slow -eq 1 ] || [ $workspace_build -eq 1 ] || [ $db_only -eq 1 ]; then
      echo "test-live-db: --slow-only does not combine with --skip-slow, --workspace-build or --db-only" >&2
      exit 2
    fi
  fi
  if [ ! -f "$SLOW_LIST" ]; then
    echo "test-live-db: no slow list at $SLOW_LIST" >&2
    exit 2
  fi
  while read -r crate name rest; do
    case "$crate" in ''|'#'*) continue ;; esac
    if [ -z "$name" ] || [ -n "$rest" ]; then
      echo "test-live-db: bad line in $SLOW_LIST: $crate $name $rest" >&2
      exit 2
    fi
    slow_expr="${slow_expr:+$slow_expr | }(package(=$crate) & test(=$name))"
    case " ${slow_crates[*]-} " in *" $crate "*) ;; *) slow_crates+=("$crate") ;; esac
  done < <(tr -d '\r' < "$SLOW_LIST")
  if [ -z "$slow_expr" ]; then
    if [ $slow_only -eq 1 ]; then
      echo "test-live-db: --slow-only: the slow list is empty; nothing to run" >&2
      exit 0
    fi
    echo "test-live-db: --skip-slow: the slow list is empty; skipping nothing" >&2
  fi
fi

packages=()
if [ $slow_only -eq 1 ]; then
  for crate in "${slow_crates[@]}"; do packages+=(-p "$crate"); done
else
  for crate in "${LIVE_DB_CRATES[@]}"; do
    packages+=(-p "$crate")
  done
fi
if [ $llvm_cov -eq 1 ]; then
  nextest=(cargo llvm-cov --no-report nextest)
else
  nextest=(cargo nextest run)
fi
filter=()
if [ $wireclient -eq 1 ]; then
  if [ $db_only -eq 1 ] || [ $workspace_build -eq 1 ]; then
    echo "test-live-db: --db-only and --workspace-build do not apply to --wireclient" >&2
    exit 2
  fi
  nextest+=(--profile=wireclient-e2e -p cimmeria-wireclient --test it)
elif [ $workspace_build -eq 1 ]; then
  if [ $llvm_cov -eq 1 ] || [ -z "${WORKSPACE_EXCLUDES:-}" ]; then
    echo "test-live-db: --workspace-build needs WORKSPACE_EXCLUDES (test.yml's env) and no --llvm-cov" >&2
    exit 2
  fi
  sel=""
  for crate in "${LIVE_DB_CRATES[@]}"; do sel="${sel:+$sel | }package(=$crate)"; done
  expr="kind(lib) & ($sel)"
  if [ $db_only -eq 1 ]; then expr="$expr & test(~live_db)"; fi
  # WORKSPACE_EXCLUDES is a word list ("--exclude a --exclude b"), split as test.yml splits it.
  # shellcheck disable=SC2206
  nextest+=(--profile=ci-live-db --workspace $WORKSPACE_EXCLUDES)
  filter=(-E "$expr")
else
  nextest+=(--profile=ci-live-db "${packages[@]}" --lib)
  if [ $db_only -eq 1 ]; then filter=(-E 'test(~live_db)'); fi
fi
if [ $slow_only -eq 1 ]; then
  filter=(-E "$slow_expr" --no-tests=fail)
elif [ $skip_slow -eq 1 ] && [ -n "$slow_expr" ]; then
  if [ ${#filter[@]} -eq 0 ]; then filter=(-E "not ($slow_expr)"); else filter=(-E "${filter[1]} & not ($slow_expr)"); fi
fi

if [ $build_only -eq 1 ]; then
  if [ $llvm_cov -eq 1 ]; then
    # cargo-llvm-cov takes --no-run as its own (deprecated) flag and rejects it with
    # --no-report, so build by running no tests: a filterset leaves the build unchanged.
    if [ $dry_run -eq 1 ]; then echo "${nextest[*]} -E 'none()' --no-tests=pass $*"; exit 0; fi
    exec "${nextest[@]}" -E 'none()' --no-tests=pass "$@"
  fi
  if [ $dry_run -eq 1 ]; then echo "${nextest[*]} --no-run $*"; exit 0; fi
  exec "${nextest[@]}" --no-run "$@"
fi

if [ $dry_run -eq 1 ]; then echo "${nextest[*]} ${filter[*]-} $*"; exit 0; fi

if [ -z "${DATABASE_URL:-}" ]; then
  echo "test-live-db: DATABASE_URL is not set, so every live-DB test would skip and pass." >&2
  echo "Point it at a database loaded from db/database.sql (the bundled Postgres listens on" >&2
  echo ":5433; tools/build-lane/reload-db.sh loads a per-worktree copy)." >&2
  exit 2
fi

# Per-slot databases. The profile's `live-db` test group runs up to N live-DB tests at
# once, and each test uses the clone for its group slot, <db>_<slot> (the resolver is
# `database_url()` in crates/test-support/src/live_db_slot.rs). N is read from the group's
# `max-threads` in .config/nextest.toml, so the clones and the group cannot drift apart.
# The database DATABASE_URL names is the template: it must hold the loaded schema, and
# nothing may be connected to it while it is cloned.
SLOTS="$(sed -nE 's/^live-db = \{ max-threads = ([0-9]+) \}\r?$/\1/p' "$ROOT/.config/nextest.toml" | head -1)"
if [ -z "$SLOTS" ]; then
  echo "test-live-db: no 'live-db = { max-threads = N }' line in .config/nextest.toml" >&2
  exit 2
fi
PSQL="${PSQL:-$(command -v psql || true)}"
[ -n "$PSQL" ] || PSQL="$ROOT/external/postgresql_server/bin/psql.exe"
url_head="${DATABASE_URL%%\?*}"
TEMPLATE_DB="${url_head##*/}"
ADMIN_URL="${url_head%/*}/postgres"
start=$(date +%s)
# Stale clones from an earlier run (or a larger N) go first: the template's exact name
# plus a numeric suffix. The template's own sessions are not touched (it may be a dev
# server's database); CREATE DATABASE fails with "being accessed by other users" if any
# are open.
sql=()
while IFS= read -r stale; do
  [ -n "$stale" ] && sql+=("DROP DATABASE \"$stale\" WITH (FORCE);")
done < <("$PSQL" "$ADMIN_URL" -tAq -c \
  "SELECT datname FROM pg_database WHERE datname ~ '^${TEMPLATE_DB}_[0-9]+\$'" | tr -d '\r')
for ((k = 0; k < SLOTS; k++)); do
  sql+=("CREATE DATABASE \"${TEMPLATE_DB}_$k\" TEMPLATE \"$TEMPLATE_DB\";")
done
args=()
for s in "${sql[@]}"; do args+=(-c "$s"); done
if ! "$PSQL" "$ADMIN_URL" -q -v ON_ERROR_STOP=1 "${args[@]}" > /dev/null; then
  echo "test-live-db: cloning $TEMPLATE_DB failed. Close every session on it (a running" >&2
  echo "server, a psql shell) or point DATABASE_URL at a worktree database." >&2
  exit 1
fi
echo "test-live-db: cloned $TEMPLATE_DB into ${TEMPLATE_DB}_0..${TEMPLATE_DB}_$((SLOTS - 1)) in $(( $(date +%s) - start ))s"

# Reporter settings come from the caller. Under the build lane's quiet mode (an agent,
# through live-db-test.sh) the NEXTEST_* variables report failures only and the lane
# summarises; CI runs this script directly, so its log keeps nextest's full output.
exec "${nextest[@]}" ${filter[@]+"${filter[@]}"} "$@"
