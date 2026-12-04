#!/bin/bash
# After batch 292: the four checks and the suite on D1103 (CAL-419), b16798f3, in wt-clear.
set -u
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
until grep -q "checkall done 292" "$S/done292.txt" 2>/dev/null; do sleep 20; done
bash "$S/runat.sh" 293 "$S/wt-clear" b16798f3
if grep -q "checks passed" "$S/done293.txt"; then
    echo "suite start" >> "$S/done293.txt"
    bash "$S/checks_at.sh" "$S/wt-clear" > "$S/suite293.txt" 2>&1
    echo "suite done" >> "$S/done293.txt"
fi
echo "chain done" >> "$S/done293.txt"
