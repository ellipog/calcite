#!/bin/bash
# One queue: each line a commit, a config and whether it's taped.
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
cd "$S/wt-clear" || exit 1
git fetch -q
while read -r sha name tape; do
    [ -z "$sha" ] && continue
    git checkout -q --detach "$sha" || { echo "checkout $sha failed" >> "$S/sess113-$name.txt"; continue; }
    if [ "$tape" = "tape" ]; then
        calx rig/runner/sessions.calx --config "$name" --trace --tape > "$S/sess113-$name.txt" 2>&1
    else
        calx rig/runner/sessions.calx --config "$name" --trace > "$S/sess113-$name.txt" 2>&1
    fi
    echo "session done" >> "$S/sess113-$name.txt"
done <<'EOF'
afaaca7a witnesses no
fc56a774 command-carts no
fc56a774 spawner-cart no
fc56a774 command-edit no
fba9ec3f cart-spill tape
697618c9 wind-redirect tape
e3404c23 world-commands no
e3404c23 place-commands tape
EOF
echo "all done 113" > "$S/done113.txt"
echo "all done 113"
