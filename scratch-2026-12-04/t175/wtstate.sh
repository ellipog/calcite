#!/bin/bash
# usage: wtstate.sh: for every worktree prints path, branch or detached, tracked changes, untracked files,
# and whether HEAD is on some origin ref. Read-only.
set -u
cd /c/Users/Ellio/Documents/GitHub/mc-server/calcite || exit 1
git worktree list --porcelain | awk '/^worktree /{print substr($0,10)}' | while read -r p; do
    b=$(git -C "$p" symbolic-ref -q --short HEAD || echo DETACHED)
    t=$(git -C "$p" status --porcelain 2>/dev/null | grep -vc '^??')
    u=$(git -C "$p" status --porcelain 2>/dev/null | grep -c '^??')
    h=$(git -C "$p" rev-parse HEAD)
    if [ -n "$(git branch -r --contains "$h" 2>/dev/null | head -1)" ]; then on=on-origin; else on=NOT-on-origin; fi
    echo "$t $u $on $b $p"
done
