#!/bin/bash
# usage: contained.sh MAIN BRANCH...: for each branch, merges it into MAIN in memory (git merge-tree)
# and says whether that changes MAIN's tree outside docs/decisions.md (so whether the branch holds
# work MAIN lacks), with the files it would change. Nothing is written to any ref or worktree.
set -u
cd /c/Users/Ellio/Documents/GitHub/mc-server/calcite || exit 1
main="$1"
shift
for b in "$@"; do
    if tree=$(git merge-tree --write-tree "$main" "$b" 2>/dev/null | head -1) && [ -n "$tree" ]; then
        files=$(git diff --name-only "$main" "$tree" -- . ':!docs/decisions.md' ':!cache' | tr '\n' ' ')
        if [ -z "$files" ]; then echo "$b contained"; else echo "$b ADDS $files"; fi
    else
        echo "$b CONFLICTS $(git merge-tree --write-tree --name-only "$main" "$b" 2>/dev/null | sed -n '2,6p' | tr '\n' ' ')"
    fi
done
