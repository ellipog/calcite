#!/bin/bash
# usage: landed.sh WORKTREE...
# Run after a card lands. Its work went to main squashed, so the worktrees it used still hold WIP
# commits that aren't on origin/main, and rig/runner/cleanup.calx would keep them. Each worktree
# given is moved onto origin/main, detached, so cleanup takes it and its build folder once it has
# been quiet for an hour. A worktree outside t175, with changes, or with a batch running in it is
# left as it is. Nothing is deleted here.
set -u
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
git -C "$S/.." fetch -q origin 2>/dev/null || git -C /c/Users/Ellio/Documents/GitHub/mc-server/calcite fetch -q origin
for wt in "$@"; do
    case "$wt" in
        "$S"/wt*) ;;
        *) echo "$wt: not a t175 worktree, left"; continue ;;
    esac
    if [ ! -d "$wt" ]; then
        echo "$wt: not there"
        continue
    fi
    if [ -n "$(git -C "$wt" status --porcelain 2>/dev/null)" ]; then
        echo "$wt: has changes, left"
        continue
    fi
    busy=""
    for pidfile in "$S"/slots/*/pid; do
        [ -f "$pidfile" ] || continue
        pid=$(cat "$pidfile")
        if kill -0 "$pid" 2>/dev/null && tr '\0' ' ' < "/proc/$pid/cmdline" 2>/dev/null | grep -q -- "$wt"; then
            busy=yes
        fi
    done
    if [ -n "$busy" ]; then
        echo "$wt: a batch is running in it, left"
        continue
    fi
    if git -C "$wt" checkout -q --detach origin/main; then
        echo "$wt: on origin/main, cleanup takes it after an hour"
    else
        echo "$wt: checkout failed, left"
    fi
done
