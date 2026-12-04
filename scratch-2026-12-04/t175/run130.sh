#!/bin/bash
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
until [ -f "$S/done129.txt" ]; do
    sleep 20
done
cd "$S/wt-clear" || exit 1
git checkout -q --detach c838231f || { echo "checkout failed" > "$S/sess130-zpiglins.txt"; echo "all done 130" > "$S/done130.txt"; exit 1; }
calx oracle/adapter.calx > "$S/sess130-adapter.txt" 2>&1
for name in zpiglins piglin-ride; do
    out="$S/sess130-$name.txt"
    for attempt in 1 2 3; do
        calx rig/runner/sessions.calx --config "$name" --trace --trace-controls > "$out" 2>&1
        if grep -qE "can't write|never said" "$out"; then
            sleep 60
            continue
        fi
        break
    done
    echo "session done" >> "$out"
    mkdir -p "$S/trace130/$name"
    cp "build/rig/sessions/$name/vanilla/entities.txt" "$S/trace130/$name/vanilla.txt"
    cp "build/rig/sessions/$name/calcite/entities.txt" "$S/trace130/$name/calcite.txt"
done
echo "all done 130" > "$S/done130.txt"
echo "all done 130"
