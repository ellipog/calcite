#!/bin/bash
# Waits for CAL-704's launcher (MSYS PID 13967) to end, then prints its batches' results.
set -u
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
while kill -0 13967 2>/dev/null; do
    sleep 60
done
echo "== launcher"
cat "$S/launch1424-cal704.log"
for tag in 1424 1425 1426; do
    if [ -f "$S/done$tag.txt" ]; then
        echo "== done$tag"
        cat "$S/done$tag.txt"
    fi
done
