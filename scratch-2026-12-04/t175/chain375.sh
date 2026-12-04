#!/bin/bash
# Runs batch 375 once batch 374 is done, at wt-land's HEAD then: sessions that decorate
# structures with their mobs, for CAL-266's level time on decorations, and the end fight's.
set -u
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
while ! grep -q "checkall done 374" "$S/done374.txt" 2>/dev/null; do
    sleep 20
done
cd "$S/wt-land" || exit 1
c=$(git rev-parse --short HEAD)
bash "$S/runat_agent.sh" 375 "$S/wt-clear" "$c" structure-piece world-commands village-cats villagers explorer-maps locate fight fight-kill caves join
