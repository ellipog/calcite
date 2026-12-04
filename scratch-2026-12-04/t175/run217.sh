#!/bin/bash
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
cd "$S/wt-clear" || exit 1
git checkout -q --detach dd53e747 || { echo "checkout failed" > "$S/done217.txt"; exit 1; }
for t in src/calcite.calx src/rig/session.calx rig/runner/sessions.calx rig/runner/tests/test_sessions.calx; do
    if ! calx check "$t" > "$S/check217.txt" 2>&1; then
        echo "check failed: $t" >> "$S/check217.txt"
        echo "check failed" > "$S/done217.txt"
        exit 1
    fi
done
for name in sculk-catalyst allay-notes sculk-removed allays sculk-shriek sculk arrows throws egg-throws tridents snowballs fish-buckets boats rod-casts rod-hooks hook-border shulkerbullets llama-spit rocket-launches wind-deflect blazes ghasts xp-bottles swim cod zombie fight-kill attack; do
    out="$S/sess217-$name.txt"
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
echo "all done 217" > "$S/done217.txt"
echo "all done 217"
