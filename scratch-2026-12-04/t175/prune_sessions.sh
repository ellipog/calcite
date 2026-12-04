#!/bin/bash
# Delete old rig session folders in my wt-clear worktree, keeping the ones batch 312 uses.
set -eu
DIR=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175/wt-clear/build/rig/sessions
cd "$DIR" || exit 1
[ "$(pwd)" = "$DIR" ] || exit 1
n=0
for name in *; do
    case "$name" in
        trial-spawners|vaults|spawners|structure-piece) continue ;;
    esac
    [ -d "$DIR/$name" ] || continue
    rm -rf -- "$DIR/$name"
    n=$((n + 1))
done
echo "deleted $n session folders"
du -sh "$DIR"
