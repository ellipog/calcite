#!/bin/bash
# Runs batch 383 on wt-run2 once batch 381 is done: world-commands at origin/main (D1117), to see
# whether its igloo, 3 blocks high with a basement against vanilla's, came before this stack.
set -u
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
while ! grep -q "checkall done 381" "$S/done381.txt" 2>/dev/null; do
    sleep 20
done
bash "$S/runat_agent.sh" 383 "$S/wt-run2" 2062ba98 world-commands
