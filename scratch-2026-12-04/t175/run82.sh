#!/bin/bash
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
OUT=/c/Users/Ellio/AppData/Local/Temp/claude/e44bfb69b8340745/5cad018b-d168-4339-a7b4-d62b8d6e94ae/tasks/bacld8vj7.output
until grep -q "all done 81" "$OUT"; do
    sleep 15
done
cd "$S/wt-clear" || exit 1
git status --short | head -5
for sha in 3b7ac72d 8d86a8f4; do
    git checkout -q --detach "$sha" || exit 1
    calx rig/runner/sessions.calx --config tickers --trace --tape > "$S/sess82-tickers-$sha.txt" 2>&1
    echo "session done" >> "$S/sess82-tickers-$sha.txt"
done
echo "all done 82"
