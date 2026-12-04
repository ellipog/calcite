#!/bin/bash
# After chain 289's last batch (281b): batch 291 on the stack's top, the agent built from it:
# place-commands with each villager's brain in goals.txt (CAL-438), and striders with the jockey
# made as the level's game rules say (CAL-419).
set -u
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
until grep -q "checkall done 281b" "$S/done281b.txt" 2>/dev/null; do sleep 20; done
bash "$S/runat_agent.sh" 291 "$S/wt-clear" 6e9a207d place-commands striders strider-ride
echo "chain done" >> "$S/done291.txt"
