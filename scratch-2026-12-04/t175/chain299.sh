#!/bin/bash
# After batch 298: batch 299 on D1104 (CAL-322), a2086709: fish-buckets with the tropical fish
# bucket's colors back; then the suite on it.
set -u
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
until grep -q "chain done" "$S/done298.txt" 2>/dev/null; do sleep 20; done
bash "$S/runat.sh" 299 "$S/wt-clear" a2086709 fish-buckets
if grep -q "checks passed" "$S/done299.txt"; then
    echo "suite start" >> "$S/done299.txt"
    bash "$S/checks_at.sh" "$S/wt-clear" > "$S/suite299.txt" 2>&1
    echo "suite done" >> "$S/done299.txt"
fi
echo "chain done" >> "$S/done299.txt"
