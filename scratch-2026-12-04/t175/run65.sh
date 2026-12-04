#!/bin/bash
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
OUT=/c/Users/Ellio/AppData/Local/Temp/claude/e44bfb69b8340745/5cad018b-d168-4339-a7b4-d62b8d6e94ae/tasks/bak51hj9t.output
until grep -q "all done 64" "$OUT"; do
    sleep 15
done
cd "$S/wt-clear" || exit 1
git status --short | head -5
git checkout -q --detach 850bd48e || exit 1
for name in horse-breed horse-gear horsefeed saddles steered mounted donkeychest horseinv llamas llama-chest breed; do
    calx rig/runner/sessions.calx --config "$name" --trace > "$S/sess-$name.txt" 2>&1
    echo "session done" >> "$S/sess-$name.txt"
done
echo "all done 65"
