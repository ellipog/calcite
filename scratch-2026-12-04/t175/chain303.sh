#!/bin/bash
# After batch 302: batch 303 on ad102bbb, debug prints of villager 7's sight of cat 6 (CAL-438),
# with place-commands, the agent built from it.
set -u
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
until grep -q "chain done" "$S/done302.txt" 2>/dev/null; do sleep 20; done
bash "$S/runat_agent.sh" 303 "$S/wt-clear" ad102bbb place-commands
echo "chain done" >> "$S/done303.txt"
