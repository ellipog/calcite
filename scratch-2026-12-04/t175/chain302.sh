#!/bin/bash
# After batch 301: batch 302 on b433e211, a debug print of the nautilus's bubble chance (CAL-420),
# with nautilus-fight and nautilus-breed, the agent built from it.
set -u
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
until grep -q "chain done" "$S/done301.txt" 2>/dev/null; do sleep 20; done
bash "$S/runat_agent.sh" 302 "$S/wt-clear" b433e211 nautilus-fight nautilus-breed
echo "chain done" >> "$S/done302.txt"
