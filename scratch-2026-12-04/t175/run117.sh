#!/bin/bash
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
until [ -f "$S/done116.txt" ]; do
    sleep 20
done
cd "$S/wt-clear" || exit 1
while read -r sha name tape; do
    [ -z "$sha" ] && continue
    git checkout -q --detach "$sha" || { echo "checkout $sha failed" >> "$S/sess117-$name.txt"; continue; }
    if [ "$tape" = "tape" ]; then
        calx rig/runner/sessions.calx --config "$name" --trace --tape > "$S/sess117-$name.txt" 2>&1
    else
        calx rig/runner/sessions.calx --config "$name" --trace > "$S/sess117-$name.txt" 2>&1
    fi
    echo "session done" >> "$S/sess117-$name.txt"
done <<'EOF'
afaaca7a witnesses no
EOF
echo "all done 117" > "$S/done117.txt"
echo "all done 117"
