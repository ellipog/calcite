#!/bin/bash
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
until [ -f "$S/done109.txt" ]; do
    sleep 20
done
cd "$S/wt-clear" || exit 1
git checkout -q --detach 32544456 || exit 1
calx rig/runner/sessions.calx --config structure-piece --trace --tape > "$S/sess110-structure-piece-main.txt" 2>&1
echo "session done" >> "$S/sess110-structure-piece-main.txt"
git checkout -q --detach 24e6b7fd || exit 1
for name in place-commands structure-piece; do
    calx rig/runner/sessions.calx --config "$name" --trace --tape > "$S/sess110-$name.txt" 2>&1
    echo "session done" >> "$S/sess110-$name.txt"
done
echo "all done 110" > "$S/done110.txt"
echo "all done 110"
