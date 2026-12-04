#!/bin/bash
# usage: chain283.sh STACK_COMMIT
# Batch 283 (CAL-398's respawn-near again, its build having failed in 282) in wt-clear.
set -u
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
bash "$S/runat.sh" 283 "$S/wt-clear" "$1" respawn-near death-bursts
echo "chain done" >> "$S/done283.txt"
