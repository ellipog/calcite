#!/bin/bash
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
OUT=/c/Users/Ellio/AppData/Local/Temp/claude/e44bfb69b8340745/5cad018b-d168-4339-a7b4-d62b8d6e94ae/tasks/b0509eb50.output
until grep -q "all done 90" "$OUT"; do
    sleep 15
done
cd "$S/wt-clear" || exit 1
git status --short | head -5
git checkout -q --detach 92d45dae || exit 1
for name in death-bursts death; do
    calx rig/runner/sessions.calx --config "$name" --trace > "$S/sess91-$name.txt" 2>&1
    echo "session done" >> "$S/sess91-$name.txt"
done
echo "all done 91"
