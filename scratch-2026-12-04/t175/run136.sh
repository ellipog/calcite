#!/bin/bash
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
until [ -f "$S/done135.txt" ]; do
    sleep 20
done
cd "$S/wt-clear" || exit 1
while read -r sha name tape; do
    [ -z "$sha" ] && continue
    out="$S/sess136-$name.txt"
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
cd17ffa4 cart-spill no
cd17ffa4 detector-carts no
cd17ffa4 piglin-guard no
cd17ffa4 portal-carts no
cd17ffa4 minecarts no
cd17ffa4 chest-minecarts no
cd17ffa4 furnace-minecarts no
cd17ffa4 tnt-minecarts no
cd17ffa4 hopper-minecarts no
cd17ffa4 rails no
cd17ffa4 command-carts no
cd17ffa4 spawner-cart no
cd17ffa4 cart-loot no
EOF
echo "all done 136" > "$S/done136.txt"
echo "all done 136"
