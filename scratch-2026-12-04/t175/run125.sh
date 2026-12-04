#!/bin/bash
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
until [ -f "$S/done124.txt" ]; do
    sleep 20
done
cd "$S/wt-clear" || exit 1
git checkout -q --detach 16b7968d || { echo "checkout failed" > "$S/sess125-stand-hits-1.txt"; echo "all done 125" > "$S/done125.txt"; exit 1; }
for n in 1 2 3; do
    out="$S/sess125-stand-hits-$n.txt"
    for attempt in 1 2 3; do
        calx rig/runner/sessions.calx --config stand-hits > "$out" 2>&1
        if grep -q "can't write" "$out"; then
            sleep 60
            continue
        fi
        break
    done
    echo "session done" >> "$out"
done
echo "all done 125" > "$S/done125.txt"
echo "all done 125"
