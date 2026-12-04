#!/bin/bash
# Lands D1132-D1134 (CAL-422, CAL-391, CAL-251) on origin/main as three commits, in a fresh
# detached worktree, wt-land1134, made here and removed after. CAL-422's rows and files come from
# wt422 (based on bfc44525), CAL-391's from wt391 (based on d691627d), CAL-251's row from
# row1135.txt; each row is renumbered to its landing order.
set -eu
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
R=/c/Users/Ellio/Documents/GitHub/mc-server/calcite
W="$S/wt-land1134"
cd "$R" || exit 1
git fetch -q origin
base=$(git rev-parse origin/main)
if [ "$base" != "$(git rev-parse d691627d)" ]; then
    echo "main moved past d691627d; check by hand"
    exit 1
fi
git worktree add -q --detach "$W" "$base"
cd "$W" || exit 1

# D1132, CAL-422.
git diff bfc44525 9998a1ba -- . ':!docs/decisions.md' | git apply -3
git show 9998a1ba:docs/decisions.md | grep "^| D1133 " | sed 's/^| D1133 /| D1132 /' >> docs/decisions.md
git add -A
git commit -q -m "D1132: an amphibious search leaves water free to its mob, a grown tadpole's sound comes before its frog, and the rig tapes a mob's own random (CAL-422)"

# D1133, CAL-391.
git diff d691627d 45b8e93e -- . ':!docs/decisions.md' | git apply -3
sed -i 's/(\[D1134\](\.\.\/docs\/decisions\.md))/([D1133](..\/docs\/decisions.md))/' rig/README.md
git show 45b8e93e:docs/decisions.md | grep "^| D1134 " | sed 's/^| D1134 /| D1133 /' >> docs/decisions.md
git add -A
git commit -q -m "D1133: boat-leads pulls its boat at an angle to its leash point (CAL-391)"

# D1134, CAL-251.
sed 's/^| D1135 /| D1134 /' "$S/row1135.txt" >> docs/decisions.md
git add -A
git commit -q -m "D1134: an End spike's obsidian lit in vanilla is its generation's light race (CAL-251)"

echo "tip $(git rev-parse --short HEAD)"
git log --oneline -4
tail -n 4 docs/decisions.md | cut -c1-40
grep -c "D1134\](\.\./docs" rig/README.md || true
grep -o "(\[D113[0-9]\](\.\./docs/decisions\.md))" rig/README.md | sort | uniq -c
