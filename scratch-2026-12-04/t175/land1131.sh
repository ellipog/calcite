#!/bin/bash
# Lands D1129-D1131 (CAL-208, CAL-318, CAL-409) on origin/main as three commits, each layer's files
# as the tested stack has them and the decisions table with one row each. Works in a fresh
# detached worktree, wt-land1131, made here and removed after.
set -eu
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
R=/c/Users/Ellio/Documents/GitHub/mc-server/calcite
W="$S/wt-land1131"
cd "$R" || exit 1
git fetch -q origin
base=$(git rev-parse origin/main)
if git diff --name-only f40742b3 "$base" | grep -qv "^rig/runner/tests/test_sessions.calx$"; then
    echo "main moved in files besides the runner test; check by hand"
    exit 1
fi
git worktree add -q --detach "$W" "$base"
cd "$W" || exit 1
rows=$(git -C "$R" show fbb7c704:docs/decisions.md)
layer() {
    from="$1"; to="$2"; row="$3"; msg="$4"
    for p in $(git diff --name-only "$from" "$to" | grep -v "^docs/decisions.md$"); do
        git checkout -q "$to" -- "$p"
    done
    printf '%s\n' "$rows" | grep "^| $row " >> docs/decisions.md
    git add -A
    git commit -q -m "$msg"
}
layer f40742b3 53df5dd3 D1129 "D1129: a mob that bred is traced once its deferred push is done (CAL-208)"
layer 53df5dd3 95d9fdf1 D1130 "D1130: a structure's mobs are made in their level's dimension, and the features probe writes bastions' mobs and outposts' allays whole, v10 (CAL-318)"
layer 95d9fdf1 fbb7c704 D1131 "D1131: a skeleton trap's horse draws no grass in the tick it springs (CAL-409)"
echo "tip $(git rev-parse --short HEAD)"
echo "tree vs stack tip, outside the runner test and decisions:"
git diff --stat fbb7c704 HEAD -- . ':!rig/runner/tests/test_sessions.calx' ':!docs/decisions.md'
echo "decisions vs stack tip:"
git diff fbb7c704 HEAD -- docs/decisions.md | grep "^[-+]|" | cut -c1-60 || true
tail -n 4 docs/decisions.md | cut -c1-40
