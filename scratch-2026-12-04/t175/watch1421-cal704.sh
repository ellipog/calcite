#!/bin/bash
# Waits for CAL-704's batch 1421 (Windows PID 101392) to end, then prints its play lines.
set -u
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
while ps -W | awk '{print $4}' | grep -qx 101392; do
    sleep 120
done
echo "== slot"
cat "$S/slot1421.txt" 2>/dev/null
echo "== done"
cat "$S/done1421.txt" 2>/dev/null
echo "== log"
tail -20 "$S/log1421-cal704.txt" 2>/dev/null
