#!/bin/bash
# usage: land-stack3.sh BASE FIRST: remakes landing stack 3 in wt-landing on BASE, which
# origin/main must be at, as one commit per card, each with its decision rows from the row files,
# numbered from D<FIRST>. It checks the result has the stack's tree plus the rows, and doesn't
# push. Nothing is deleted.
set -eu
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
W="$S/wt-landing"
base="$1"
n="$2"
cd "$W" || exit 1
git fetch -q origin
if [ "$(git rev-parse origin/main)" != "$(git rev-parse "$base")" ]; then
    echo "origin/main is not at $base"
    exit 1
fi
for r in row745.txt row729.txt row711.txt row702.txt row755.txt row748.txt row678.txt; do
    if grep -q RIGLINE "$S/$r"; then
        echo "$r still says RIGLINE"
        exit 1
    fi
done
tip=$(git rev-parse land-stack-3)
git checkout -q --detach "$base"
land() {
    rows="$1"
    title="$2"
    shift 2
    for c in "$@"; do
        git cherry-pick -n "$c"
    done
    count=$(grep -c '^| DNNNN |' "$S/$rows")
    awk -v n="$n" '/^\| DNNNN \|/ { sub(/^\| DNNNN \|/, "| D" n " |"); n++ } { print }' "$S/$rows" >> docs/decisions.md
    first=$n
    n=$((n + count))
    last=$((n - 1))
    if [ "$first" = "$last" ]; then d="D$first"; else d="D$first-D$last"; fi
    git add -A -- . ':!cache'
    git commit -q -m "$d: $title"
    echo "$(git rev-parse --short HEAD) $d: $title"
}
land row745.txt "a player going spectator lets their shoulder parrots off, piglins drop their inventory, reach uses the scaled eye height, and foxes, bees, rabbits and cats move at vanilla's float speeds (CAL-745, CAL-746)" 20df2105 728b6e40
land row729.txt "a neutral mob takes who it loads angry at as its target, and a riding player is tracked as a passenger (CAL-729, CAL-728)" 1e8ae5cf d33862eb 6e3ccdb1 1146ce8c
land row711.txt "recipe, mace and item values match vanilla (CAL-711)" 1aa3f4d7
land row702.txt "trim patterns given in full, worn effects after hurts nothing living caused, a trident's effects on projectiles and a mob crossbow's projectile_count in its level (CAL-702)" 33a71119 e48555ce 4a06e49f 4c547c18 0e2b836d 38993636
land row755.txt "advancement triggers and predicates test the entities and sources vanilla gives them, and progress files read and save as vanilla's codec does (CAL-755)" be5019ac
land row748.txt "the menu, trade and vehicle gaps the gap audit's round 3 found are closed (CAL-748, CAL-749)" 8ed74f0d a6c03ceb
land row678.txt "the level's own loot rolls read the world as the network lends it, and block drops read their breaker (CAL-678)" 0dd5e251
echo "differs from the stack's tip in:"
git diff --stat "$tip" HEAD
