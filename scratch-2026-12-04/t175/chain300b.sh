#!/bin/bash
# After D1104's suite: batch 300 on D1105, 6c7ad562, the agent built from it: place-commands with
# Calcite's goals.txt (CAL-438) and ride-save with the holders in tickets.txt (CAL-350); then the
# suite on it.
set -u
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
until grep -q "suite299b done" "$S/suite299b.txt" 2>/dev/null; do sleep 20; done
bash "$S/runat_agent.sh" 300 "$S/wt-clear" 6c7ad562 place-commands ride-save
if grep -q "checks passed" "$S/done300.txt"; then
    echo "suite start" >> "$S/done300.txt"
    bash "$S/checks_at.sh" "$S/wt-clear" > "$S/suite300.txt" 2>&1
    echo "suite done" >> "$S/done300.txt"
fi
echo "chain done" >> "$S/done300.txt"
