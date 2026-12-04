#!/bin/bash
# usage: land-stack.sh: remakes the landing stack in wt-landing on origin/main as one commit per
# card, each with its decision rows from the row files, numbered from D1495. It checks the result
# has the stack's tree plus the rows, and doesn't push. Nothing is deleted.
set -eu
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
W="$S/wt-landing"
cd "$W" || exit 1
base=aa2dedfa
git fetch -q origin
if [ "$(git rev-parse origin/main)" != "$(git rev-parse "$base")" ]; then
    echo "origin/main has moved from $base; rebase the stack first"
    exit 1
fi
if grep -l RIGLINE "$S"/row681.txt "$S"/row705.txt "$S"/row701.txt "$S"/row712.txt "$S"/row730.txt "$S"/row709.txt "$S"/row698.txt "$S"/row505.txt "$S"/row719.txt; then
    echo "a row file still says RIGLINE"
    exit 1
fi
tip=$(git rev-parse HEAD)
git checkout -q --detach "$base"
n=1495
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
land row681.txt "most of the enchantment and combat rows CAL-675 left are closed (CAL-681)" 07bf37b5
land row705.txt "the server, spawn and tracking gaps the second audit found are closed (CAL-705)" a4f9981f
land row701.txt "turtle helmets, ridden mobs' effects, every mob's combat tracker, long death messages, teams read from tags, sleeping mobs woken by a hurt and spectators taken across dimensions (CAL-701)" 8bdf8bc3
land row712.txt "item modifiers, made macro IDs, killing blows and the recipe book over /reload, and an explosion's loot and rays (CAL-712, CAL-699)" b4c6309d
land row730.txt "a riding baby zombie refuses #eggs, and a chest vehicle closes the open menu before unpacking its loot (CAL-730, CAL-731)" eb2fee30 45f124e1
land row709.txt "the second audit's storage and worldgen gaps: equip sounds, chunk tickets, the scoreboard, expired bans, the lists at start, far writes and fungus breaks (CAL-709, CAL-706)" b32fd658
land row698.txt "blocks post vanilla's game events (CAL-698, CAL-703)" 089ad155
land row505.txt "the brains and goal selector debug views, and block intersections, listener radii and point of interest timing (CAL-505, CAL-613)" 50115cff
land row719.txt "the rig's vanilla waits for its background chunk steps between ticks, so arrival chunks tick on both servers together (CAL-719, CAL-693)" 8928dde7
echo "differs from the stack's tip in:"
git diff --stat "$tip" HEAD
