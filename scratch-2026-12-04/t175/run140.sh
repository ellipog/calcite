#!/bin/bash
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
until [ -f "$S/done139.txt" ]; do
    sleep 20
done
cd "$S/wt-clear" || exit 1
while read -r sha name tape; do
    [ -z "$sha" ] && continue
    out="$S/sess140-$name.txt"
    git checkout -q --detach "$sha" || { echo "checkout $sha failed" >> "$out"; continue; }
    for attempt in 1 2 3; do
        if [ "$tape" = "tape" ]; then
            calx rig/runner/sessions.calx --config "$name" --trace --tape > "$out" 2>&1
        else
            calx rig/runner/sessions.calx --config "$name" --trace > "$out" 2>&1
        fi
        if grep -qE "can't write|never said" "$out"; then
            sleep 60
            continue
        fi
        break
    done
    echo "session done" >> "$out"
done <<'EOF'
ce1d7f9f tp-dimension no
ce1d7f9f end no
ce1d7f9f gateways no
ce1d7f9f portal-carts no
EOF
echo "all done 140" > "$S/done140.txt"
echo "all done 140"
