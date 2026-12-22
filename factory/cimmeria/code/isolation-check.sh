#!/usr/bin/env bash
# The isolation check of the code lane (R4-52). The model runs it with Bash, so it sees what any
# command of the coder sees. It answers two yes or no questions about its own shell and never
# reads out a value:
#   token=yes|no           is the name of the lane's model token set in this shell?
#   proc=yes|no|unknown    does a process this shell can read hold that name?
#                          unknown: no process could be read at all, so nothing was checked
# Usage: isolation-check.sh <file for the two answers>
set -u
name=CLAUDE_CODE_OAUTH_TOKEN

token=no
if [ -n "${!name+set}" ]; then token=yes; fi

proc=unknown
for file in /proc/[0-9]*/environ; do
  grep -qa "$name" "$file" 2>/dev/null
  case $? in
    0) proc=yes; break ;;
    1) proc=no ;;
  esac
done

printf 'token=%s\nproc=%s\n' "$token" "$proc" > "$1"
