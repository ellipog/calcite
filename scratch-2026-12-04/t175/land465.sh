#!/bin/bash
# Lands CAL-465, CAL-466, CAL-467, CAL-469 and CAL-470 as D$1 to D$1+4, one commit, in a worktree of its
# own off origin/main, wl465 on branch land465. Not pushed. CAL-152's files stay out.
# usage: land465.sh 1118
set -eu
REPO=/c/Users/Ellio/Documents/GitHub/mc-server/calcite
S=$REPO/build/scratch/d533/t175
WT=$S/wl465
n=$1
d1="D$n"; d2="D$((n + 1))"; d3="D$((n + 2))"; d4="D$((n + 3))"; d5="D$((n + 4))"
test ! -e "$WT" || { echo "$WT exists"; exit 1; }
test -s "$S/res465.txt" || { echo "no res465.txt"; exit 1; }
cd "$REPO" || exit 1
git fetch -q origin
git worktree add -q -b land465 "$WT" origin/main
mkdir -p "$WT/oracle/jars"
cp "$REPO/oracle/jars/server-26.3.jar" "$WT/oracle/jars/server-26.3.jar"
cd "$S/wt-land" || exit 1
git diff --binary origin/main HEAD -- . ':(exclude)bench/README.md' ':(exclude)bench/bots.calx' ':(exclude)site/src/app/(site)/benchmarks/page.tsx' ':(exclude)src/rig/swarm.calx' ':(exclude)src/world/natural.calx' > "$S/land465.diff"
cd "$WT" || exit 1
git apply --index "$S/land465.diff"
perl "$S/e_rd1.pl" "$WT"
sed -e "s/^| DNUM |/| $d1 |/" -e "s/^| D2NUM |/| $d2 |/" -e "s/^| D3NUM |/| $d3 |/" -e "s/^| D4NUM |/| $d4 |/" -e "s/^| D5NUM |/| $d5 |/" "$S/d_c465.txt" > "$S/d_c465.rows"
perl "$S/e_res465.pl" "$S/res465.txt" rig/README.md "$S/d_c465.rows"
cat "$S/d_c465.rows" >> docs/decisions.md
for f in rig/README.md src/README.md; do
    perl -pi -e "s/\[DNUM\]/[$d1]/g; s/\[D2NUM\]/[$d2]/g; s/\[D3NUM\]/[$d3]/g; s/\[D4NUM\]/[$d4]/g; s/\[D5NUM\]/[$d5]/g" "$f"
done
if git grep -n "D[0-9]\?NUM\b\|[A-Z][A-Z]_RES\b\|RESULTS[0-9]*\b" -- rig/README.md src/README.md docs/decisions.md; then
    echo "placeholders left"
    exit 1
fi
git add -u
git status --short | head -50
echo "staged in $WT"
