#!/bin/bash
# usage: chain278.sh CLEAR_COMMIT LAND_COMMIT
# Batch 278 in wt-clear (CAL-383), then batch 279 in wt-land (CAL-445, CAL-448, CAL-449), one after the other.
set -u
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
bash "$S/runat.sh" 278 "$S/wt-clear" "$1" select talk tp-dimension fight-respawn end gateways ride-back eggs jockeys checks
bash "$S/runat.sh" 279 "$S/wt-clear" "$2" piston-pushes portal-piglins explorer-maps lids lid-riders lid-ceiling sculk-lids pistons growth
echo "chain done" >> "$S/done279.txt"
