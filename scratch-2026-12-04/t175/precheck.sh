#!/bin/bash
# Type-checks every test file in wt-land and runs the counting tests, into precheck.txt.
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
out="$S/precheck.txt"
: > "$out"
cd "$S/wt-land" || exit 1
echo "head $(git rev-parse --short HEAD)" >> "$out"
for t in src/test/*.calx rig/runner/tests/*.calx; do
    if ! calx check "$t" > "$S/precheck_one.txt" 2>&1; then
        echo "FAIL check $t" >> "$out"
        head -20 "$S/precheck_one.txt" >> "$out"
    fi
done
echo "checks done" >> "$out"
for t in rig/runner/tests/test_sessions.calx src/test/natural.calx src/test/recipes.calx; do
    echo "== $t" >> "$out"
    calx test "$t" > "$S/precheck_one.txt" 2>&1
    echo "exit $?" >> "$out"
    tail -5 "$S/precheck_one.txt" >> "$out"
done
echo "precheck done" >> "$out"
