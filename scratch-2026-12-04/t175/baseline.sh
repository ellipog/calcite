#!/bin/bash
# usage: baseline.sh COMMIT FIRSTTAG
# Queues every session configuration at COMMIT over the six runners, one batch each, tags
# FIRSTTAG..FIRSTTAG+5, each after the last batch its runner finished.
set -eu
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
R=/c/Users/Ellio/Documents/GitHub/mc-server/calcite
commit="$1"; first="$2"
cd "$S" || exit 1
src=$(git -C "$R" show "$commit:rig/runner/session_configs.calx")
all=$( { printf '%s\n' "$src" | grep -o 'insert(String("[^"]*")' | sed 's/insert(String("//; s/")$//'
    printf '%s\n' "$src" | grep '^ *for s in \[' | grep -o '"[^"]*"' | tr -d '"'; } | sort -u)
total=$(printf '%s\n' "$all" | grep -c .)
echo "$total configurations at $commit"
runners=(wt-clear wt-run3 wt-run2 wt-run5 wt-run4 wt-run6)
afters=(519 542 545 544 553 556)
for i in 0 1 2 3 4 5; do
    tag=$((first + i))
    list=$(printf '%s\n' "$all" | awk -v k="$i" 'NR % 6 == k' | tr '\n' ' ')
    nohup bash queue.sh "${afters[$i]}" "$tag" "$S/${runners[$i]}" "$commit" $list > "q$tag.log" 2>&1 &
    echo "queued $tag on ${runners[$i]}: $(echo $list | wc -w) sessions"
done
