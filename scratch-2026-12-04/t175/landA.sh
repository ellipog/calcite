set -eu
cd /c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175/wt-land || exit 1
git checkout 6a6ea329 -- src rig
for n in $(seq 19 30); do sed -i "/(\"time set 17999\", \"siege-roll-$n\"), (\"\", \"siege-night-$n\"),/d" src/rig/session.calx; done
sed -i 's|^// and monsters off and on again, so the spawners tick with monsters, `spawnEnemies`; then 30 times$|// and monsters off and on again, so the spawners tick with monsters, `spawnEnemies`; then 18 times|' src/rig/session.calx
perl ../pairfull.pl
perl ../tpforce.pl
git status --short
