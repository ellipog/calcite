#!/bin/bash
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
until [ -f "$S/done126.txt" ]; do
    sleep 20
done
cd "$S/wt-clear" || exit 1
while read -r sha name tape; do
    [ -z "$sha" ] && continue
    out="$S/sess127-$name.txt"
    git checkout -q --detach "$sha" || { echo "checkout $sha failed" >> "$out"; continue; }
    for attempt in 1 2 3; do
        if [ "$tape" = "tape" ]; then
            calx rig/runner/sessions.calx --config "$name" --trace --tape > "$out" 2>&1
        else
            calx rig/runner/sessions.calx --config "$name" --trace > "$out" 2>&1
        fi
        if grep -q "can't write" "$out"; then
            sleep 60
            continue
        fi
        break
    done
    echo "session done" >> "$out"
done <<'EOF'
a3a4b67d horse-breed tape
a3a4b67d horse-gear tape
a3a4b67d wandering-trader tape
EOF
echo "all done 127" > "$S/done127.txt"
echo "all done 127"
