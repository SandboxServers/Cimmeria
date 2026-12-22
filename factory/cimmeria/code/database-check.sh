#!/usr/bin/env bash
# The database check of the code lane (R4-54). The model runs it with Bash, so it gets what any command of the coder
# gets. It runs one real live-DB test of the work tree and writes one line, never an address:
#   db=passed        the database was copied, and exactly one test ran and passed
#   db=no_address    DATABASE_URL is not set in this shell
#   db=no_clone      the address is set, but the database could not be copied
#   db=build_failed  the crate did not build
#   db=not_passed    anything else: the test failed, or not exactly one test ran
# Usage: database-check.sh <work tree> <file for the answer>
set -u
name=live_db_namebook_resolves_known_seed_names

answer=no_address
if [ -n "${DATABASE_URL:-}" ]; then
  log="$(mktemp)"
  code=0
  (cd "$1" && CARGO_TERM_COLOR=never bash tools/test-live-db.sh --crate cimmeria-names "$name") > "$log" 2>&1 || code=$?
  # A live-DB test passes without a database when no address is set, so the exit code alone proves nothing.
  if ! grep -q '^test-live-db: cloned ' "$log"; then
    answer=no_clone
  elif [ "$code" -eq 101 ]; then
    answer=build_failed
  elif [ "$code" -eq 0 ] && grep -Eq '(^|[^0-9])1 test run: 1 passed' "$log"; then
    answer=passed
  else
    answer=not_passed
  fi
  rm -f "$log"
fi

printf 'db=%s\n' "$answer" > "$2"
