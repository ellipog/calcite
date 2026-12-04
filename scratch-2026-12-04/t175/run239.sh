#!/bin/bash
# After run238: wt-land's tests for the creaking landing, wt2's checks, then CAL-424's sessions.
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
cd "$S/wt-land" || exit 1
for t in item_use drops living; do
    calx "src/test/$t.calx" > "$S/test239-$t.txt" 2>&1
    echo "exit $?" >> "$S/test239-$t.txt"
done
bash "$S/checkall.sh" "$S/wt2" > "$S/checkall239-wt2.txt" 2>&1
cd "$S/wt-clear" || exit 1
commit=23cc6fe1
git checkout -q --detach "$commit" || { echo "checkout failed" > "$S/done239.txt"; exit 1; }
for t in src/calcite.calx src/rig/session.calx rig/runner/sessions.calx rig/runner/tests/test_sessions.calx; do
    if ! calx check "$t" > "$S/check239.txt" 2>&1; then
        echo "check failed: $t" >> "$S/check239.txt"
        echo "check failed" > "$S/done239.txt"
        exit 1
    fi
done
for name in sculk-bounce sculk sculk-steps sculk-blocks sculk-uses sculk-catalyst allay-notes sculk-shriek; do
    out="$S/sess239-$name.txt"
    calx rig/runner/sessions.calx --config "$name" --trace-controls > "$out" 2>&1
    echo "session done" >> "$out"
done
git checkout -q --detach 9ceaeccf || { echo "debug checkout failed" > "$S/done239.txt"; exit 1; }
if calx check src/calcite.calx > "$S/check239-debug.txt" 2>&1; then
    calx rig/runner/sessions.calx --config tadpoles --trace-controls > "$S/sess239-tadpoles-debug.txt" 2>&1
    echo "session done" >> "$S/sess239-tadpoles-debug.txt"
fi
echo "all done 239" > "$S/done239.txt"
