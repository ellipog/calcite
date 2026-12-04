#!/bin/bash
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
until [ -f "$S/done118.txt" ]; do
    sleep 20
done
cd "$S/wt-clear" || exit 1
while read -r sha name tape; do
    [ -z "$sha" ] && continue
    git checkout -q --detach "$sha" || { echo "checkout $sha failed" >> "$S/sess119-$name.txt"; continue; }
    if [ "$tape" = "tape" ]; then
        calx rig/runner/sessions.calx --config "$name" --trace --tape > "$S/sess119-$name.txt" 2>&1
    else
        calx rig/runner/sessions.calx --config "$name" --trace > "$S/sess119-$name.txt" 2>&1
    fi
    echo "session done" >> "$S/sess119-$name.txt"
done <<'EOF'
46badab2 cart-spill tape
46badab2 wind-redirect tape
EOF
echo "all done 119" > "$S/done119.txt"
echo "all done 119"
