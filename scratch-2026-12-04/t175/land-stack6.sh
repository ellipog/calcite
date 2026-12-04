#!/bin/bash
# usage: land-stack6.sh BASE FIRST: remakes landing stack 6 in wt-landing on BASE, which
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
for r in row751.txt row762.txt row713.txt row714.txt row757.txt row780.txt; do
    if grep -q RIGLINE "$S/$r"; then
        echo "$r still says RIGLINE"
        exit 1
    fi
done
tip=$(git rev-parse land-stack-6)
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
land row751.txt "a difficulty change sets the levels' monster spawning again, lightning and the brush find dragon parts, crystals and armor stands are kept from any entity's place, a chunk saved twice is written once, and saved block entities loadStatic rejects are dropped (CAL-751)" 3812c660
land row762.txt "what the workers hand back while a tick waits is promoted before it starts, a riding player's pairing ends with their vehicle's passengers, a parrot landing on a shoulder still pushes, and a player's eyes in water are found from their scaled eye height (CAL-762, CAL-758, CAL-798, CAL-787)" 933dbd35 e8da689b 5f81a248 e78f61e4
land row713.txt "the brain behaviour gaps the second audit's round 2 found are closed (CAL-713)" 7077be5a
land row714.txt "the goal, sensor and village walk gaps the second audit's round 2 found are closed (CAL-714)" 6f6f0ad6
land row757.txt "a mob goes after a player target in another level as vanilla's does (CAL-757)" 67195276
land row780.txt "the golem target and villager schedule gaps CAL-697 noticed are closed (CAL-780)" 6fb06cc2
echo "differs from the stack's tip in:"
git diff --stat "$tip" HEAD
