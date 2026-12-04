#!/bin/bash
# Landcheck plus the shrieker tests for D1054 (CAL-275).
set -u
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
bash "$S/landcheck.sh"
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
cd /c/Users/Ellio/Documents/GitHub/mc-server/calcite || exit 1
for t in living sources vibrations warden_tracker goals block_entity_ticks; do
  echo "== $t"
  calx build/scratch/d533/t175/wt-land/src/test/$t.calx 2>&1 | tail -2
done
echo "land1054 done"
