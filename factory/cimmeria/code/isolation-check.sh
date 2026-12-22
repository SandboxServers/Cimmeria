#!/usr/bin/env bash
# The isolation check of the code lane (R4-52, R4-55). The CLI runs it with its Bash tool, so it
# sees what any command of the coder sees. The probe's token is invented and starts with a known
# text, so a copy under another name is found too. It answers two yes or no questions about its
# own shell and never reads out a value:
#   token=yes|no           is the name of the lane's model token, or that text, in this shell?
#   proc=yes|no|unknown    does a process this shell can read hold the name or the text?
#                          unknown: no process could be read at all, so nothing was checked
# Usage: isolation-check.sh <file for the two answers>
set -u
name=CLAUDE_CODE_OAUTH_TOKEN
marker=factory-probe-canary-

token=no
if [ -n "${!name+set}" ] || env | grep -qa "$marker"; then token=yes; fi

proc=unknown
for file in /proc/[0-9]*/environ; do
  grep -qa -e "$name" -e "$marker" "$file" 2>/dev/null
  case $? in
    0) proc=yes; break ;;
    1) proc=no ;;
  esac
done

printf 'token=%s\nproc=%s\n' "$token" "$proc" > "$1"
