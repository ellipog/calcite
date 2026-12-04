#!/bin/bash
# Runs batch 374 once batch 373 is done, at wt-land's HEAD then: the dig's hit_block effects
# (channeling), the sponge's kelp, the guardian's spikes on mobs, the dragon's breath quenched as
# a hurt has it take off, and the sessions a mob's crossbow shot, the guardian and the dragon touch.
set -u
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
while ! grep -q "checkall done 373" "$S/done373.txt" 2>/dev/null; do
    sleep 20
done
cd "$S/wt-land" || exit 1
c=$(git rev-parse --short HEAD)
bash "$S/runat_agent.sh" 374 "$S/wt-clear" "$c" channeling sponge-kelp guardian-axolotl dragon-quench dragon-breath dragon-parts dragon-strikes pillagers piglin-crossbows guardians guardian-squid elders axolotls dig
