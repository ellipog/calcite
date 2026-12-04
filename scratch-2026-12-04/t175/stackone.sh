#!/bin/bash
# usage: stackone.sh WORKTREE FROM TO BASE LABEL
# Applies FROM..TO in WORKTREE (a landing worktree), merges conflicting session lists with
# unionlists.sh against BASE, and commits it as "WIP LABEL". Stops if anything else conflicts.
# Nothing is deleted.
set -eu
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
wt="$1"; from="$2"; to="$3"; base="$4"; label="$5"
cd "$wt" || exit 1
git diff "$from" "$to" > "$S/stackone.diff"
git apply -3 "$S/stackone.diff" > "$S/stackone.log" 2>&1 || true
grep -v cleanly "$S/stackone.log" || true
if git diff --name-only --diff-filter=U | grep -q .; then
    bash "$S/unionlists.sh" "$wt" "$base"
fi
git add -A
if git grep -n '^<<<<<<< \|^>>>>>>> ' -- '*.calx' '*.md' | head -3 | grep -q .; then
    echo "markers left"; exit 1
fi
git commit -q -m "WIP $label"
git log --oneline -1
