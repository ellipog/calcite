#!/bin/bash
# usage: queue.sh AFTER TAG WORKTREE COMMIT SESSION...
# Waits for batch AFTER's checkall to be done, then runs runat_agent2.sh TAG WORKTREE COMMIT with
# the sessions, and prints their play lines.
set -u
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
after="$1"
shift
until [ -f "$S/done$after.txt" ] && grep -q "checkall done $after" "$S/done$after.txt"; do sleep 30; done
bash "$S/runat_agent2.sh" "$@"
grep "^done" "$S/done$1.txt"
