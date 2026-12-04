#!/bin/bash
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
until [ -f "$S/done185.txt" ]; do
    sleep 20
done
cd "$S/wt-clear" || exit 1
git checkout -q --detach 6ea80f5b || exit 1
calx oracle/adapter.calx > "$S/adapter186.txt" 2>&1 || { echo "adapter build failed" > "$S/done186.txt"; exit 1; }
while read -r sha name tape; do
    [ -z "$sha" ] && continue
    out="$S/sess186-$name.txt"
    git checkout -q --detach "$sha" || { echo "checkout $sha failed" >> "$out"; continue; }
    for attempt in 1 2 3; do
        if [ "$tape" = "tape" ]; then
            calx rig/runner/sessions.calx --config "$name" --trace-controls --tape > "$out" 2>&1
        else
            calx rig/runner/sessions.calx --config "$name" --trace-controls > "$out" 2>&1
        fi
        if grep -qE "can't write|never said" "$out"; then
            sleep 60
            continue
        fi
        break
    done
    echo "session done" >> "$out"
done <<'EOF'
6ea80f5b goat-jump no
6ea80f5b goats no
6ea80f5b goat-breed no
EOF
echo "all done 186" > "$S/done186.txt"
echo "all done 186"
