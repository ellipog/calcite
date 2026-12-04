#!/bin/bash
# Removes old rig session captures in wt-clear, keeping sculk-eaten's for CAL-423.
set -eu
base=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175/wt-clear/build/rig/sessions
cd "$base" || exit 1
for name in armadillo bottle-fill bucket-use chorus creeper dripleaves eaten glide lightning plates sculk-blocks sculk-steps sculk-uses tadpoles tnt use_items villagers wolf-shake; do
    target="$base/$name"
    if [ -n "$name" ] && [ -d "$target" ]; then
        echo "rm -rf -- $target"
        rm -rf -- "$target"
    fi
done
