#!/bin/bash
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
OUT=/c/Users/Ellio/AppData/Local/Temp/claude/e44bfb69b8340745/5cad018b-d168-4339-a7b4-d62b8d6e94ae/tasks/b658mrd1o.output
until grep -q "all done 94" "$OUT"; do
    sleep 15
done
cd "$S/wt-clear" || exit 1
git checkout -q --detach 0d9016c4 || exit 1
for name in detector-carts path-placed cart-spill piglin-guard; do
    calx rig/runner/sessions.calx --config "$name" --trace > "$S/sess95-$name.txt" 2>&1
    echo "session done" >> "$S/sess95-$name.txt"
done
echo "all done 95"
