#!/bin/bash
# usage: rundbg.sh TAG COMMIT
# In wt-clear: COMMIT with the golem and tp debug prints as a detached DEBUG commit, then
# copper-golems and tp-dimension, their DBG lines kept.
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
tag="$1"
commit="$2"
echo "start $commit" > "$S/done$tag.txt"
cd "$S/wt-clear" || exit 1
git checkout -q --detach "$commit" || { echo "checkout failed" >> "$S/done$tag.txt"; exit 1; }
perl "$S/dbg_golem.pl" . >> "$S/done$tag.txt" 2>&1
perl "$S/dbg_tp.pl" . >> "$S/done$tag.txt" 2>&1
git -c user.name=Elliot -c user.email=elliotsaaen@hotmail.com commit -q -m "DEBUG: golem and tp prints" -- src/server/level.calx src/world/mob.calx src/server/network.calx || { echo "commit failed" >> "$S/done$tag.txt"; exit 1; }
if ! calx check src/calcite.calx > "$S/check$tag.txt" 2>&1; then
    echo "check failed" >> "$S/done$tag.txt"
    git checkout -q --detach "$commit"
    exit 1
fi
for name in copper-golems tp-dimension; do
    out="$S/sess$tag-$name.txt"
    calx rig/runner/sessions.calx --config "$name" --trace-controls > "$out" 2>&1
    echo "session done" >> "$out"
    grep -h "DBG" "build/rig/sessions/$name/calcite/console.txt" > "$S/dbg$tag-$name.txt" 2>/dev/null
    echo "done $name: $(grep -E '^play ' "$out")" >> "$S/done$tag.txt"
done
git checkout -q --detach "$commit"
echo "all done $tag" >> "$S/done$tag.txt"
