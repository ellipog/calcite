#!/bin/bash
# Lands D1136 (CAL-411) on origin/main as one commit, in a fresh detached worktree, wt-land1136,
# made here and removed after: wt411's files (based on f40742b3, tip bda808df) and its D1132 row
# renumbered D1136.
set -eu
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
R=/c/Users/Ellio/Documents/GitHub/mc-server/calcite
W="$S/wt-land1136"
cd "$R" || exit 1
git fetch -q origin
base=$(git rev-parse origin/main)
if [ "$base" != "$(git rev-parse 987883d0)" ]; then
    echo "main moved past 987883d0; check by hand"
    exit 1
fi
git worktree add -q --detach "$W" "$base"
cd "$W" || exit 1
git diff f40742b3 bda808df -- . ':!docs/decisions.md' | git apply -3
git show bda808df:docs/decisions.md | grep "^| D1132 " | sed 's/^| D1132 /| D1136 /' >> docs/decisions.md
git add -A
git commit -q -m "D1136: a flying mob's random places are stable as its flying navigation has them, and a parrot's ambient mimic compares as any mob's (CAL-411)"
git log --oneline -2
tail -n 2 docs/decisions.md | cut -c1-40
git diff --stat HEAD~1 HEAD
git status --short | head
