#!/bin/sh
# Continues the rebase, resolving session-list conflicts on its own, until a conflict elsewhere.
set -eu
cd /c/Users/Ellio/Documents/GitHub/mc-server/calcite/.claude/worktrees/agent-a6c7e89d132340eea || exit 1
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175/cal517-resolve-lists.sh
while :; do
  git add -u
  if GIT_EDITOR=true git rebase --continue >/tmp/cal517-rebase.log 2>&1; then
    if [ ! -d .git/rebase-merge ] && [ ! -d "$(git rev-parse --git-dir)/rebase-merge" ]; then
      echo "rebase done"; exit 0
    fi
  fi
  grep -E 'Could not apply' /tmp/cal517-rebase.log || true
  conflicted=$(git diff --name-only --diff-filter=U)
  [ -z "$conflicted" ] && { if [ -d "$(git rev-parse --git-dir)/rebase-merge" ]; then continue; else echo "rebase done"; exit 0; fi; }
  others=""
  for f in $conflicted; do
    case "$f" in
      rig/runner/sessions.calx|src/rig/session.calx)
        # Only hunks of one name-list line a side.
        bad=$(awk '/^<<<<<<< /{s=1;a=0;next} /^=======$/&&s==1{s=2;b=0;next} /^>>>>>>> /&&s==2{if(a!=1||b!=1)print "x";s=0;next} s==1{a++; if($0!~/"[a-z0-9-]+", "/)print "x"} s==2{b++}' "$f")
        if [ -n "$bad" ]; then others="$others $f"; else sh "$S" "$f"; fi ;;
      rig/runner/tests/test_sessions.calx)
        # The count: ours, set right once the rebase is done.
        bad=$(awk '/^<<<<<<< /{s=1;next} /^=======$/&&s==1{s=2;next} /^>>>>>>> /&&s==2{s=0;next} s>0&&$0!~/all\.len\(\) == [0-9]+\)/{print "x"}' "$f")
        if [ -n "$bad" ]; then others="$others $f"; else
          awk '/^<<<<<<< /{s=1;next} /^=======$/&&s==1{s=2;next} /^>>>>>>> /&&s==2{s=0;next} s!=2{print}' "$f" > "$f.resolved"
          mv -- "$f.resolved" "$f"
        fi ;;
      *) others="$others $f" ;;
    esac
  done
  if [ -n "$others" ]; then echo "stop:$others"; exit 1; fi
done
