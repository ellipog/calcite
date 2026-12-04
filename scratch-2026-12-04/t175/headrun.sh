#!/bin/bash
# Runs one session on clean HEAD, the work stashed and put back after.
set -u
cd /c/Users/Ellio/Documents/GitHub/mc-server/calcite || exit 1
S=build/scratch/d533/t175
git stash push -q -- rig src || exit 1
calx rig/runner/sessions.calx --config "$1" > "$S/head-$1.txt" 2>&1
git stash pop -q || echo "STASH POP FAILED"
grep -E '^play ' "$S/head-$1.txt" | head -1
grep -A2 "differs$" "$S/head-$1.txt" | grep -v brand | head -6
touch "$S/headrun.done"
