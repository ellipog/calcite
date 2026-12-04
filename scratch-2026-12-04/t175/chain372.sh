#!/bin/bash
# Runs batch 372 at wt-land's HEAD: the fixes for pick-data, wither-skulls, leash-riders,
# allay-dupe and arrow-thorns, and the sessions those changes could touch.
set -u
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
cd "$S/wt-land" || exit 1
c=$(git rev-parse --short HEAD)
bash "$S/runat_agent.sh" 372 "$S/wt-clear" "$c" pick-data wither-skulls leash-riders allay-dupe arrow-thorns box-break leads boat-leads allays wither wither-death ghast-reflect blasts bow-shots arrows
