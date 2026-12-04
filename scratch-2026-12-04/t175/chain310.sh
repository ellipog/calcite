#!/bin/bash
# After batch 309: batch 310, trial spawners ticking (CAL-458), the spawner sessions, the
# worldgen sessions whose trial spawners didn't tick, and nautilus-fight again.
set -u
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
until grep -q "chain done" "$S/done309.txt" 2>/dev/null; do sleep 20; done
bash "$S/runat_agent.sh" 310 "$S/wt-clear" "$1" trial-spawners spawners spawner-rules spawner-gear structure-piece terrain locate eye-throws nautilus-fight
echo "chain done" >> "$S/done310.txt"
