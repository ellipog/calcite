#!/bin/bash
# usage: chain281.sh CHAT_COMMIT
# Batch 281 (CAL-383's held answers) in wt-clear.
set -u
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
bash "$S/runat.sh" 281 "$S/wt-clear" "$1" select end gateways eggs talk tp-dimension fight-respawn ride-save
echo "chain done" >> "$S/done281.txt"
