#!/bin/bash
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
OUT=/c/Users/Ellio/AppData/Local/Temp/claude/e44bfb69b8340745/5cad018b-d168-4339-a7b4-d62b8d6e94ae/tasks/bcokld2pm.output
until grep -q "all done 75" "$OUT"; do
    sleep 15
done
cd "$S/wt-clear" || exit 1
git status --short | head -5
git checkout -q --detach 820092a7 || exit 1
for name in spawner-cart breed; do
    calx rig/runner/sessions.calx --config "$name" --trace > "$S/sess76-$name.txt" 2>&1
    echo "session done" >> "$S/sess76-$name.txt"
done
echo "all done 76"
