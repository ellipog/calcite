#!/bin/bash
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
OUT=/c/Users/Ellio/AppData/Local/Temp/claude/e44bfb69b8340745/5cad018b-d168-4339-a7b4-d62b8d6e94ae/tasks/bp2a7rrzg.output
until grep -q "all done" "$OUT"; do
    sleep 15
done
cd "$S/wt-clear" || exit 1
git status --short | head -5
git checkout -q --detach 574d5b24 || exit 1
for name in watched-uses fox-kit fox-eat cure-kept cure raid-wave raid-hurt raid-banner explorer-maps farmland-dry freezing maps cartography map-extending framed-maps eggs spawn-eggs foxes fox-sleep fox-hunt fox-berries fox-breed raid raid-villagers; do
    calx rig/runner/sessions.calx --config "$name" --trace > "$S/sess-$name.txt" 2>&1
    echo "session done" >> "$S/sess-$name.txt"
done
echo "all done 63"
