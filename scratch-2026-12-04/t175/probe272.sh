#!/bin/bash
# usage: probe272.sh AFTER WORKTREE COMMIT
# Waits for batch AFTER's checkall, then runs the ticking probe (CAL-272) at COMMIT in WORKTREE,
# its output in probe272.txt, after the round trip it reads (roundtrip272.txt). Nothing is deleted.
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
after="$1"
wt="$2"
commit="$3"
until [ -f "$S/done$after.txt" ] && grep -q "checkall done $after" "$S/done$after.txt"; do sleep 30; done
cd "$wt" || exit 1
git checkout -q --detach "$commit" || { echo "checkout failed: $commit" > "$S/probe272.txt"; exit 1; }
calx oracle/adapter.calx > "$S/agent272.txt" 2>&1 || { echo "agent build failed" > "$S/probe272.txt"; exit 1; }
#calx run --release rig/runner/roundtrip.calx > "$S/roundtrip272.txt" 2>&1
echo "roundtrip exit $?" >> "$S/roundtrip272.txt"
calx run --release rig/runner/ticking.calx -- --show 60 > "$S/probe272.txt" 2>&1
echo "probe exit $?" >> "$S/probe272.txt"
