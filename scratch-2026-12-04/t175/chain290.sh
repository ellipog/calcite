#!/bin/bash
# After chain 289's last batch (281b): batch 290, place-commands with each villager's brain in
# goals.txt (CAL-438), the agent built from it.
set -u
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
until grep -q "checkall done 281b" "$S/done281b.txt" 2>/dev/null; do sleep 20; done
bash "$S/runat_agent.sh" 290 "$S/wt-clear" bea87ae8 place-commands
echo "chain done" >> "$S/done290.txt"
