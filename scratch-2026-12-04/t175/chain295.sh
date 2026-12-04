#!/bin/bash
# One chain, alone in wt-clear:
# 1. the checks and the suite on 18e09417 (D1103, CAL-419, and the CAL-297 lockstep message);
# 2. batch 292b with the agent built from 10e1d04c: ride-save's tickets (CAL-350),
#    place-commands' memories (CAL-438), striders with riders traced once seated (CAL-419);
# 3. batch 296 on the CAL-322 branch, df972d0e, with that agent.
set -u
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
bash "$S/runat.sh" 295 "$S/wt-clear" 18e09417
if grep -q "checks passed" "$S/done295.txt"; then
    echo "suite start" >> "$S/done295.txt"
    bash "$S/checks_at.sh" "$S/wt-clear" > "$S/suite295.txt" 2>&1
    echo "suite done" >> "$S/done295.txt"
fi
bash "$S/runat_agent.sh" 292b "$S/wt-clear" 10e1d04c ride-save place-commands striders
bash "$S/runat.sh" 296 "$S/wt-clear" df972d0e fish-buckets grindstone item-modifiers cartography explorer-maps spawner-gear
echo "chain done" >> "$S/done295.txt"
