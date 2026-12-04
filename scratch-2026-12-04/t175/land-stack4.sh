#!/bin/bash
# usage: land-stack4.sh BASE FIRST: remakes landing stack 4 in wt-bis2 on BASE, which
# origin/main must be at, as one commit per card, each with its decision rows from the row files,
# numbered from D<FIRST>. It checks the result has the stack's tree plus the rows, and doesn't
# push. Nothing is deleted.
set -eu
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
W="$S/wt-bis2"
base="$1"
n="$2"
cd "$W" || exit 1
git fetch -q origin
if [ "$(git rev-parse origin/main)" != "$(git rev-parse "$base")" ]; then
    echo "origin/main is not at $base"
    exit 1
fi
for r in row752.txt row747.txt; do
    if grep -q RIGLINE "$S/$r"; then
        echo "$r still says RIGLINE"
        exit 1
    fi
done
tip=$(git rev-parse land-stack-4)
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
land row752.txt "a piglin throws the empty leftover of what it puts away and creaking hearts tick in their place, and a bone-mealed huge fungus drops what it breaks (CAL-752, CAL-754)" 911fc9de 59b772a1
land row747.txt "block entities as the gap audit's round 3 found them: shulker support, picked data, vault and trial spawner codecs and the rest (CAL-747)" 97d45ffb
echo "differs from the stack's tip in:"
git diff --stat "$tip" HEAD
