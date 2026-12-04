#!/bin/bash
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
until grep -q '^all done 712' $S/done712.txt 2>/dev/null; do sleep 30; done
bash $S/batch.sh 717 $S/wt614 f85cf220 forgive-death spectator-chunks pack-enchantments chunk-spawns odd-spawns death fight-respawn hardcore zombie phantoms patrol end-pearl > /dev/null 2>&1
grep '^done' $S/done717.txt
