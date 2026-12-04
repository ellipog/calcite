#!/bin/bash
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
for w in wt-land wt2; do
    bash "$S/checkall.sh" "$S/$w" > "$S/checkall238-$w.txt" 2>&1
done
cd "$S/wt-clear" || exit 1
for pair in "30b698f9:wardens warden-summon" "45b7d663:warden-summon creaking-hits creakings creaking-heart"; do
    commit=${pair%%:*}
    names=${pair#*:}
    git checkout -q --detach "$commit" || { echo "checkout failed" > "$S/done238.txt"; exit 1; }
    for t in src/calcite.calx src/rig/session.calx rig/runner/sessions.calx rig/runner/tests/test_sessions.calx; do
        if ! calx check "$t" > "$S/check238-$commit.txt" 2>&1; then
            echo "check failed: $t $commit" >> "$S/check238-$commit.txt"
            echo "check failed $commit" > "$S/done238.txt"
            exit 1
        fi
    done
    for name in $names; do
        out="$S/sess238-$commit-$name.txt"
        calx rig/runner/sessions.calx --config "$name" --trace-controls > "$out" 2>&1
        echo "session done" >> "$out"
    done
done
echo "all done 238" > "$S/done238.txt"
