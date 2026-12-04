#!/bin/bash
# Waits for CAL-704's batch 1423 (Windows PID 44888) to end, then prints its play lines.
set -u
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
while ps -W | awk '{print $4}' | grep -qx 44888; do
    sleep 120
done
echo "== slot"
cat "$S/slot1423.txt" 2>/dev/null
echo "== done"
cat "$S/done1423.txt" 2>/dev/null
echo "== log"
tail -20 "$S/log1423-cal704.txt" 2>/dev/null
