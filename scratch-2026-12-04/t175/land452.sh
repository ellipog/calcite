#!/bin/bash
# Makes CAL-452's fix a commit on origin/main without a checkout: a scratch index, the patched
# mob.calx as a blob, commit-tree. Prints the new commit. usage: land452.sh
set -eu
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
cd "$S/wt-land" || exit 1
git fetch -q origin
base=$(git rev-parse origin/main)
git show "$base:src/world/mob.calx" > "$S/mob452.calx"
perl "$S/e_creaking_home.pl" "$S/mob452.calx"
blob=$(git hash-object -w "$S/mob452.calx")
export GIT_INDEX_FILE="$S/index452"
git read-tree "$base"
git update-index --cacheinfo "100644,$blob,src/world/mob.calx"
tree=$(git write-tree)
unset GIT_INDEX_FILE
msg="Ask only a creaking for its heart's place, so a mob going into a portal doesn't panic (CAL-452)

portals_taken asked every mob but a wither whether it was a creaking bound to a heart, and
creaking_home read the creaking's own data slot from any mob: one with fewer slots panicked,
index 19 out of bounds, as a zombified piglin went into a nether portal."
commit=$(git -c user.name=Elliot -c user.email=elliotsaaen@hotmail.com commit-tree "$tree" -p "$base" -m "$msg")
git diff --stat "$base" "$commit"
echo "commit $commit"
