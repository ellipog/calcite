#!/bin/bash
# usage: land256.sh FROM FIRST_D DATE
# In wt-land: origin/main with wt2's FROM applied but for docs/decisions.md, then the drafts'
# rows appended as FIRST_D on, staged. Doesn't commit.
set -eu
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
from="$1"
n="$2"
day="$3"
cd "$S/wt-land" || exit 1
git fetch -q
git checkout -q --detach origin/main
git diff origin/main "$from" -- . ':(exclude)docs/decisions.md' > "$S/land256.patch"
git apply --index "$S/land256.patch"
for f in d_structures d_copper_chests d_golems d_structure_blocks d_scale d_preds d_tools d_brush; do
    while IFS= read -r line; do
        [ -z "$line" ] && continue
        echo "${line/| DNUM | DATE |/| D$n | $day |}" >> docs/decisions.md
        n=$((n + 1))
    done < "$S/$f.txt"
done
git add docs/decisions.md
echo "last D$((n - 1))"
git diff --cached --stat | tail -3
