#!/bin/bash
# Runs batches 684 to 689 one after another, detached from any task, writing chain684.log.
set -u
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
bash $S/runat_agent.sh 684 $S/wt603 04c781b1 dispense-eggs dispensers dispense-entities
bash $S/runat_agent.sh 685 $S/wt616 805c4cd6 orbs
bash $S/runat_agent.sh 686 $S/wt612 0eeb203a adventure-checks function-permission projectile-adventure
bash $S/runat_agent.sh 687 $S/wt614 7d5beb0f forgive-death spectator-chunks raid-wave
bash $S/runat_agent.sh 688 $S/wt608 32f3cad3 compressed spawn-eggs place-edge village-cats cats
bash $S/runat_agent.sh 689 $S/wt606 241530b6 maps explorer-maps framed-maps map-extending
echo "chain 684 done"
