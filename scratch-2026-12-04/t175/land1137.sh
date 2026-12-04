#!/bin/bash
# Starts D1137 (CAL-202) on origin/main in a fresh detached worktree, wt-land1137, made here and
# removed after: ddf6f975's fixture change applied. The header and the D row are edited by hand.
set -eu
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
R=/c/Users/Ellio/Documents/GitHub/mc-server/calcite
W="$S/wt-land1137"
cd "$R" || exit 1
git fetch -q origin
base=$(git rev-parse origin/main)
if [ "$base" != "$(git rev-parse 7440e9db)" ]; then
    echo "main moved past 7440e9db; check by hand"
    exit 1
fi
git worktree add -q --detach "$W" "$base"
cd "$W" || exit 1
git show ddf6f975 -- rig/fixtures/professions.txt | git apply -3
git status --short
