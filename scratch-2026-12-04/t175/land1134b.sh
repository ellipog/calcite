#!/bin/bash
# The rest of land1134.sh, after Entities.java's conflict was resolved by hand in wt-land1134.
set -eu
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
W="$S/wt-land1134"
cd "$W" || exit 1
git show 9998a1ba:docs/decisions.md | grep "^| D1133 " | sed 's/^| D1133 /| D1132 /' >> docs/decisions.md
git add -A
git commit -q -m "D1132: an amphibious search leaves water free to its mob, a grown tadpole's sound comes before its frog, and the rig tapes a mob's own random (CAL-422)"

git diff d691627d 45b8e93e -- . ':!docs/decisions.md' | git apply -3
sed -i 's/(\[D1134\](\.\.\/docs\/decisions\.md))/([D1133](..\/docs\/decisions.md))/' rig/README.md
git show 45b8e93e:docs/decisions.md | grep "^| D1134 " | sed 's/^| D1134 /| D1133 /' >> docs/decisions.md
git add -A
git commit -q -m "D1133: boat-leads pulls its boat at an angle to its leash point (CAL-391)"

sed 's/^| D1135 /| D1134 /' "$S/row1135.txt" >> docs/decisions.md
git add -A
git commit -q -m "D1134: an End spike's obsidian lit in vanilla is its generation's light race (CAL-251)"

echo "tip $(git rev-parse --short HEAD)"
git log --oneline -4
tail -n 4 docs/decisions.md | cut -c1-40
grep -o "(\[D113[0-9]\](\.\./docs/decisions\.md))" rig/README.md | sort | uniq -c
git status --short | head
