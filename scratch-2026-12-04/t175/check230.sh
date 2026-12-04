#!/bin/bash
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
for w in wt2 wt-land; do
    cd "$S/$w" || exit 1
    out="$S/check230-$w.txt"
    : > "$out"
    for t in src/calcite.calx src/rig/session.calx rig/runner/sessions.calx rig/runner/tests/test_sessions.calx; do
        echo "== $t" >> "$out"
        calx check "$t" >> "$out" 2>&1
        echo "exit $?" >> "$out"
    done
done
echo "checks done" > "$S/done230.txt"
