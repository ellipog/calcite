#!/bin/bash
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
until [ -f "$S/done115.txt" ]; do
    sleep 20
done
cd "$S/wt-clear" || exit 1
while read -r sha name tape; do
    [ -z "$sha" ] && continue
    git checkout -q --detach "$sha" || { echo "checkout $sha failed" >> "$S/sess116-$name.txt"; continue; }
    if [ "$tape" = "tape" ]; then
        calx rig/runner/sessions.calx --config "$name" --trace --tape > "$S/sess116-$name.txt" 2>&1
    else
        calx rig/runner/sessions.calx --config "$name" --trace > "$S/sess116-$name.txt" 2>&1
    fi
    echo "session done" >> "$S/sess116-$name.txt"
done <<'EOF'
58cad35e horse-breed no
58cad35e horse-gear no
58cad35e wandering-trader no
58cad35e llamas no
58cad35e horsefeed no
EOF
echo "all done 116" > "$S/done116.txt"
echo "all done 116"
