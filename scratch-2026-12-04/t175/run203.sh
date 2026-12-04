#!/bin/bash
# After batch 422, runs the CAL-203 two-chunk yield variant (5c1f5c3a) three times in wt-run3, as
# batches 423 to 425, and keeps each run's first record of every entity on both servers, its ID,
# game time and place, in first203-<tag>.txt, since each run's session folder replaces the last's.
set -u
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
until [ -f "$S/done422.txt" ] && grep -q "checkall done 422" "$S/done422.txt"; do sleep 30; done
for tag in 423 424 425; do
    bash "$S/runat_agent.sh" "$tag" "$S/wt-run3" 5c1f5c3a yield
    grep "^done" "$S/done$tag.txt"
    : > "$S/first203-$tag.txt"
    for side in vanilla calcite; do
        echo "$side" >> "$S/first203-$tag.txt"
        awk '!seen[$2]++ {print "  id " $2 " first at " $1 " x " $3 " z " $5}' "$S/wt-run3/build/rig/sessions/yield/$side/entities.txt" >> "$S/first203-$tag.txt"
    done
    cat "$S/first203-$tag.txt"
done
