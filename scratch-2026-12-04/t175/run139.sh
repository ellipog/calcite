#!/bin/bash
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
cd "$S/wt-clear" || exit 1
while read -r sha name tape; do
    [ -z "$sha" ] && continue
    out="$S/sess139-$name.txt"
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
ca73c00b cart-spill no
ca73c00b detector-carts no
ca73c00b piglin-guard no
ca73c00b portal-carts no
ca73c00b minecarts no
ca73c00b chest-minecarts no
ca73c00b furnace-minecarts no
ca73c00b tnt-minecarts no
ca73c00b hopper-minecarts no
ca73c00b rails no
ca73c00b command-carts no
ca73c00b spawner-cart no
ca73c00b cart-loot no
ca73c00b forced no
ca73c00b striders no
ca73c00b strider-ride no
EOF
echo "all done 139" > "$S/done139.txt"
echo "all done 139"
