#!/bin/bash
# usage: landrow.sh N ROWFILE FROM TO MAIN MESSAGE
# Lands D<N> on origin/main as one commit, in a fresh detached worktree, wt-land<N>, made here:
# the change FROM..TO applied, DNUM in ROWFILE and in the changed files made D<N>, the row added
# to docs/decisions.md. It stops if origin/main isn't MAIN. Nothing is deleted; the worktree is
# removed by hand after it's pushed.
set -eu
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
R=/c/Users/Ellio/Documents/GitHub/mc-server/calcite
n="$1"; row="$2"; from="$3"; to="$4"; main="$5"; message="$6"
W="$S/wt-land$n"
cd "$R" || exit 1
git fetch -q origin
base=$(git rev-parse origin/main)
if [ "$base" != "$(git rev-parse "$main")" ]; then
    echo "main moved past $main to $(git rev-parse --short origin/main); check by hand"
    exit 1
fi
git worktree add -q --detach "$W" "$base"
cd "$W" || exit 1
if [ "$from" != "$to" ]; then
    git diff "$from" "$to" | git apply -3
fi
for f in $(git diff HEAD --name-only); do
    sed -i "s/\[DNUM\](/[D$n](/g" "$f"
done
sed "s/^| DNUM |/| D$n |/" "$row" >> docs/decisions.md
git add -A
if git grep -nw --cached "DNUM" -- '*.calx' '*.md' | head -3 | grep -q .; then
    echo "DNUM still in the tree:"
    git grep -nw --cached "DNUM" -- '*.calx' '*.md' | head -3
    exit 1
fi
git commit -q -m "D$n: $message"
git log --oneline -2
git diff --stat HEAD~1 HEAD
