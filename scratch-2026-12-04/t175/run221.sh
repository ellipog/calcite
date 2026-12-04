#!/bin/bash
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
bash "$S/checkall.sh" "$S/wt-ge" > "$S/checkall221.txt" 2>&1
cd "$S/wt-clear" || exit 1
git checkout -q --detach 4d9430fa || { echo "checkout failed" > "$S/done221.txt"; exit 1; }
for t in src/calcite.calx src/rig/session.calx rig/runner/sessions.calx rig/runner/tests/test_sessions.calx; do
    if ! calx check "$t" > "$S/check221.txt" 2>&1; then
        echo "check failed: $t" >> "$S/check221.txt"
        echo "check failed" > "$S/done221.txt"
        exit 1
    fi
done
for name in allay-notes use jukebox-hoppers; do
    out="$S/sess221-$name.txt"
    for attempt in 1 2 3; do
        calx rig/runner/sessions.calx --config "$name" --trace-controls > "$out" 2>&1
        if grep -qE "can't write|never said" "$out"; then
            sleep 60
            continue
        fi
        break
    done
    echo "session done" >> "$out"
done
echo "all done 221" > "$S/done221.txt"
echo "all done 221"
