#!/bin/bash
# Runs batch 382 on wt-clear, the rest of batch 375, which was stopped at its time limit, once
# 375's world-commands session (process 27900) has ended; at wt-land's HEAD then.
set -u
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
while tasklist //FI "PID eq 27900" 2>/dev/null | grep -q " 27900 "; do
    sleep 20
done
cd "$S/wt-land" || exit 1
c=$(git rev-parse --short HEAD)
bash "$S/runat_agent.sh" 382 "$S/wt-clear" "$c" village-cats villagers explorer-maps locate fight fight-kill caves join
