#!/bin/bash
# Once the chain before it is done: batch 285 in wt-clear on the throwaway village-cats keys
# (CAL-438), with fortress-spawns (CAL-437, goals.txt) and death-bursts again.
set -u
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
until grep -q "all chains done" "$S/done_chain.txt" 2>/dev/null; do sleep 20; done
bash "$S/runat.sh" 285 "$S/wt-clear" e349edfa7a2d7f4fc6a31fdd8c7a20be3070181e village-cats fortress-spawns death-bursts
echo "chain done" >> "$S/done285.txt"
