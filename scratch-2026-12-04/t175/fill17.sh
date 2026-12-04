#!/bin/bash
# usage: fill17.sh: fills the RIGLINE of stack 17's row files and writes spec17.txt. Writes only row files in t175.
set -eu
cd /c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175 || exit 1
line='on main, batch 1637 with the stack it landed in (D1613–D1614): 14 of 16 sessions match, `odd-spawns`, `salmon`, `squid`, `cod`, `tropical-fish`, `wither`, `wither-death`, `wither-skulls`, `wither-roses`, `piglin-wither` and `withered` among them; `structure-origin` differs only in CAL-855'"'"'s chunk light and `chunk-spawns` as before (CAL-814)'
for r in row763 row837; do
    awk -v a="$line" '{sub(/on main, RIGLINE/, a)} {print}' "$r.txt" > "$r.new"
    mv "$r.new" "$r.txt"
done
grep -l RIGLINE row763.txt row837.txt || echo "no RIGLINE left"
printf '%s\n' \
  'row763.txt|natural spawning reads #reduce_water_ambient_spawns by vanilla'"'"'s name (CAL-763)|bee8abed4' \
  'row837.txt|the wither hovers only over places its flying navigation may stand on (CAL-837)|1e24700b9' > spec17.txt
