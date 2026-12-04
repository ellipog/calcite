#!/bin/bash
# usage: savewt.sh: before the Linux move. In each worktree that isn't a running child's: a detached HEAD not on
# origin gets a branch wip-wt-<name>; untracked or changed files are committed as a WIP commit. Deletes nothing.
set -u
cd /c/Users/Ellio/Documents/GitHub/mc-server/calcite || exit 1
skip='107b1613-b6b835fa063015ee|2d0d4889|2c88ab69|725747f0|e9f09b17|3b6acb46|cal-818-rig|wt2280|wt2281|wt-land1275|wt-land541|wt-landing|wt-audit4|wt-audit5'
git worktree list --porcelain | awk '/^worktree /{print substr($0,10)}' | while read -r p; do
    case "$p" in */mc-server/calcite) continue ;; esac
    if echo "$p" | grep -qE "$skip"; then continue; fi
    n=$(basename "$p")
    b=$(git -C "$p" symbolic-ref -q --short HEAD || true)
    h=$(git -C "$p" rev-parse HEAD)
    dirty=$(git -C "$p" status --porcelain | wc -l)
    if [ -z "$b" ]; then
        if [ "$dirty" = 0 ] && [ -n "$(git branch -r --contains "$h" | head -1)" ]; then
            continue
        fi
        b="wip-wt-$n"
        git -C "$p" switch -q -c "$b" || { echo "FAILED branch $p"; continue; }
        echo "branch $b at $h"
    fi
    if [ "$dirty" != 0 ]; then
        git -C "$p" add -A -- . || { echo "FAILED add $p"; continue; }
        git -C "$p" commit -q -m "WIP: work left in worktree $n, kept before the Linux move" && echo "committed $b: $dirty files"
    fi
done
