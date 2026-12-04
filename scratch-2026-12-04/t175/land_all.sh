#!/bin/bash
# Lands the WIP stack on origin/main in wt-land as three commits, not pushed.
# usage: land_all.sh D_PIST   (the next free D number, such as 1096; the rest follow it)
set -eu
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
W="$S/wt-land"
cd "$W" || exit 1
G="git -c user.name=Elliot -c user.email=elliotsaaen@hotmail.com"
n=$1
dpist="D$n"; dpig="D$((n + 1))"; dmaps="D$((n + 2))"; dspawn="D$((n + 3))"; dburst="D$((n + 4))"
test -z "$(git status --short --untracked-files=no)" || { echo "wt-land isn't clean"; exit 1; }
git branch -f keep-stack-1128 HEAD
git fetch -q origin
git checkout -q --detach origin/main

# Pistons, portal piglins and map searches (CAL-445, CAL-448, CAL-449).
bash "$S/land280.sh" pistons
perl "$S/e_drow.pl" "$W" "$S/d_pistons.txt" DPIST "$dpist" "$S/res_pistons.txt"
perl "$S/e_drow.pl" "$W" "$S/d_piglins.txt" DPIG "$dpig" "$S/res_piglins.txt"
perl "$S/e_drow.pl" "$W" "$S/d_maps.txt" DMAPS "$dmaps" "$S/res_maps.txt"
git add -u
$G commit -q -m "$dpist, $dpig, $dmaps: pistons move entities, nether portals spawn zombified piglins, and map searches pass over what's claimed (CAL-445, CAL-448, CAL-449)"

# Spawners (CAL-413).
bash "$S/land280.sh" spawners
perl "$S/e_drow.pl" "$W" "$S/d_spawners.txt" DSPAWN "$dspawn" "$S/res_spawners.txt"
perl "$S/e_readme_para.pl" "$W/rig/README.md" "$S/d_spawners_readme.txt" 'The `spawners` configuration' DSPAWN "$dspawn" "$S/res_spawners_readme.txt"
git add -u
$G commit -q -m "$dspawn: spawners equip, carry passengers, make entities that aren't mobs and tick in their place (CAL-413)"

# A dead player's bursts (CAL-259).
bash "$S/land280.sh" bursts
perl "$S/e_drow.pl" "$W" "$S/d_bursts.txt" DBURST "$dburst" "$S/res_bursts.txt"
perl "$S/e_readme_para.pl" "$W/rig/README.md" "$S/d_bursts_readme.txt" 'The `death` configuration' DBURST "$dburst" "$S/res_bursts_readme.txt"
git add -u
$G commit -q -m "$dburst: a dead player's wind charged, oozing and weaving go off as they're taken out (CAL-259)"

git log --oneline -4 | cat
echo "landed locally"
