#!/bin/bash
# Runs the CAL-202 forced-chunk professions variant (ddf6f975) twice in wt-run3, as batches 420
# and 421, and keeps each run's first tick of every entity on both servers in first202-<tag>.txt,
# since the second run's session folder replaces the first's.
set -u
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
for tag in 420 421; do
    bash "$S/runat_agent.sh" "$tag" "$S/wt-run3" ddf6f975 professions
    grep "^done" "$S/done$tag.txt"
    : > "$S/first202-$tag.txt"
    for side in vanilla calcite; do
        echo "$side" >> "$S/first202-$tag.txt"
        awk '!seen[$2]++ {print "  id " $2 " first at " $1}' "$S/wt-run3/build/rig/sessions/professions/$side/entities.txt" >> "$S/first202-$tag.txt"
    done
    cat "$S/first202-$tag.txt"
done
