#!/bin/bash
# CAL-542 on main 98c34a2b (d9268870, wt614, batch 769) against main itself (98c34a2b, wt-bis2, batch 770),
# on the same vanilla recordings where they're cached; fuzz twice, since its vanilla varies.
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
RIG_SLOTS=6 bash $S/batch.sh 769 $S/wt614 d9268870 nautilus-fight fuzz-19-40 fuzz-19-40 cram brute-kill > /dev/null 2>&1 &
sleep 2
RIG_SLOTS=6 bash $S/batch.sh 770 $S/wt-bis2 98c34a2b nautilus-fight fuzz-19-40 fuzz-19-40 cram brute-kill > /dev/null 2>&1 &
wait
grep -h '^done' $S/done769.txt $S/done770.txt
