#!/bin/bash
# wt2's checks, the suite on wt-land (creakings and the jukebox test), then CAL-424's sessions and
# the tadpole debug run.
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
bash "$S/checkall.sh" "$S/wt2" > "$S/checkall241-wt2.txt" 2>&1
cd "$S/wt-land" || exit 1
calx src/test/run.calx --jobs 4 > "$S/suite241.txt" 2>&1
echo "exit $?" >> "$S/suite241.txt"
echo "suite done" > "$S/done241.txt"
cd "$S/wt-clear" || exit 1
git checkout -q --detach 02bff8da || { echo "checkout failed" >> "$S/done241.txt"; exit 1; }
for t in src/calcite.calx src/rig/session.calx rig/runner/sessions.calx rig/runner/tests/test_sessions.calx; do
    if ! calx check "$t" > "$S/check241.txt" 2>&1; then
        echo "check failed: $t" >> "$S/check241.txt"
        echo "check failed" >> "$S/done241.txt"
        exit 1
    fi
done
for name in sculk-bounce sculk sculk-steps sculk-blocks sculk-uses sculk-catalyst allay-notes sculk-shriek; do
    out="$S/sess241-$name.txt"
    calx rig/runner/sessions.calx --config "$name" --trace-controls > "$out" 2>&1
    echo "session done" >> "$out"
done
git checkout -q --detach f1043a7f || { echo "debug checkout failed" >> "$S/done241.txt"; exit 1; }
if calx check src/calcite.calx > "$S/check241-debug.txt" 2>&1; then
    calx rig/runner/sessions.calx --config tadpoles --trace-controls > "$S/sess241-tadpoles-debug.txt" 2>&1
    echo "session done" >> "$S/sess241-tadpoles-debug.txt"
fi
echo "all done 241" >> "$S/done241.txt"
