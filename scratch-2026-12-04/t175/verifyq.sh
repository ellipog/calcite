#!/bin/bash
# usage: verifyq.sh WORKTREE: verify-land.sh with its output files named after the worktree, so two can run at once
# Builds the vanilla agent, type-checks what the batches check, runs the session runner test and
# checkall.sh in WORKTREE, a landing worktree. Nothing is deleted.
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
wt="$1"
v="$S/verify-$(basename "$wt")"
cd "$wt" || exit 1
if calx oracle/adapter.calx > "$v-agent.txt" 2>&1; then echo "agent built"; else echo "agent build FAILED"; tail -20 "$v-agent.txt"; fi
for t in src/calcite.calx src/rig/session.calx rig/runner/sessions.calx rig/runner/tests/test_sessions.calx; do
    if calx check "$t" > "$v-check.txt" 2>&1; then echo "checked $t"; else echo "check FAILED: $t"; head -20 "$v-check.txt"; fi
done
if calx test rig/runner/tests/test_sessions.calx > "$v-test.txt" 2>&1; then echo "runner test passed"; else echo "runner test FAILED"; tail -20 "$v-test.txt"; fi
tail -3 "$v-test.txt"
bash "$S/checkall.sh" "$wt" > "$v-checkall.txt" 2>&1
echo "checkall exit $?"
# checkall.sh exits 0 whatever it finds, so its errors are counted here.
errors=$(grep -c ': error: ' "$v-checkall.txt")
if [ "$errors" != 0 ]; then
    echo "checkall FAILED: $errors errors"
    grep -A3 ': error: ' "$v-checkall.txt" | head -40
    exit 1
fi
echo "checkall clean"
