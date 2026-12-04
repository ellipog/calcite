#!/bin/bash
# Type-check every test file of the worktree $1.
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
cd "$1" || exit 1
for t in src/test/*.calx; do
    out=$(calx check "$t" 2>&1)
    if [ -n "$out" ]; then
        echo "== $t"
        echo "$out" | head -10
    fi
done
echo "checked all"
