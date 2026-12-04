#!/bin/bash
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
until [ -f "$S/done168.txt" ]; do
    sleep 20
done
cd "$S/wt-clear" || exit 1
while read -r sha name tape; do
    [ -z "$sha" ] && continue
    out="$S/sess169-$name.txt"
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
e4c198f7 ghastlings no
e4c198f7 happy-ghasts no
e4c198f7 happy-ghast-ride no
e4c198f7 striders no
e4c198f7 strider-ride no
e4c198f7 zombie-nautiluses no
EOF
echo "all done 169" > "$S/done169.txt"
echo "all done 169"
