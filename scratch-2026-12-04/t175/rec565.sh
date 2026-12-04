#!/bin/bash
# CAL-565: records the features probe with vanilla in wt-bis2 (the demo-spawn order cases among
# them), then scores Calcite on it and says which orders agree in each area.
set -u
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
cd "$S/wt-bis2" || exit 1
export PATH="/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH"
calx rig/runner/rig.calx record --probe features > "$S/rec565-record.txt" 2>&1
echo "record exit $?"
calx rig/runner/rig.calx score --probe features > "$S/rec565-score.txt" 2>&1
echo "score exit $?"
calx rig/runner/rig.calx orders > "$S/rec565-orders.txt" 2>&1
echo "orders exit $?"
grep -i "demo" "$S/rec565-orders.txt" "$S/rec565-score.txt" | head -20
