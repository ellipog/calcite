#!/bin/bash
# usage: land-stack2.sh BASE FIRST: remakes landing stack 2 in wt-land1275 on BASE, the landed
# stack 1 that origin/main must be at, as one commit per card, each with its decision rows from
# the row files, numbered from D<FIRST>. It checks the result has the stack's tree plus the rows,
# and doesn't push. Nothing is deleted.
set -eu
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
W="$S/wt-land1275"
base="$1"
n="$2"
cd "$W" || exit 1
git fetch -q origin
if [ "$(git rev-parse origin/main)" != "$(git rev-parse "$base")" ]; then
    echo "origin/main is not at $base"
    exit 1
fi
rows_all="row704.txt row665.txt row697.txt row710.txt row750.txt row744.txt row737.txt row732.txt row686.txt row735.txt row708.txt row527.txt row723.txt"
for r in $rows_all; do
    if grep -q RIGLINE "$S/$r"; then
        echo "$r still says RIGLINE"
        exit 1
    fi
done
tip=$(git rev-parse land-stack-2)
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
land row704.txt "where a world has redstone_experiments on, wire runs vanilla's experimental evaluator and neighbour updates carry its orientations (CAL-704)" cd3ad983
land row665.txt "adventure predicates' kept tests are shared where vanilla shares the predicate objects (CAL-665)" fb56ab02
land row697.txt "mob AI follows vanilla in 12 more places (CAL-697)" f483c742
land row710.txt "sculk sensors, shriekers, vaults and structure blocks close the second audit's gaps (CAL-710)" 29f15157 8703793e 2f7fb719
land row750.txt "commands read chunks that aren't full, stop on a macro line too long, trace a forked execute and resolve a score's * as vanilla does (CAL-750)" d7fd74a8
land row744.txt "an advancement's children are laid out in the order they're put in the tree (CAL-744)" 43debd44
land row737.txt "the data fixers, the text filter and UUID digits follow vanilla's logs, throws and reads (CAL-737 to CAL-741)" 51391fa7
land row732.txt "entities finish what CAL-707 and CAL-700 left (CAL-732)" e33fe507
land row686.txt "an end gateway's exit search reads its chunks through the server thread, and non-players are moved within the End or kept at a portal with no way out (CAL-686, CAL-687)" e32a5843
land row735.txt "blocks a command sets are told the mobs' navigations as each is set (CAL-735)" 61668ce0
land row708.txt "a player's use of a mob, a leash knot or a boat posts vanilla's game events (CAL-708)" 2c114f77
land row527.txt "portal trips read their chunks in the traveller's tick, structure starts are read on the server thread, and the bot acks a travel's first batch after its teleport answer (CAL-527, CAL-526, CAL-518)" 146dd6b9 d13fc7af c785f938
echo "differs from the stack's tip in:"
git diff --stat "$tip" HEAD
land row723.txt "the rig's runner says how a server that ended during a scenario ended, with its exit code (CAL-723)" d997b060
echo "and with CAL-723's runner change:"
git diff --stat "$tip" HEAD
