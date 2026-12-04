#!/bin/bash
# usage: waitbatch.sh TAG...
# Waits until any of the batches TAG has its "checkall done TAG" line, or stopped at its type
# check, then prints which.
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
while true; do
    for t in "$@"; do
        if grep -q "checkall done $t" "$S/done$t.txt" 2>/dev/null; then
            echo "batch $t done at $(date +%H:%M)"
            exit 0
        fi
        if grep -q "check failed" "$S/q$t.log" 2>/dev/null; then
            echo "batch $t failed its check at $(date +%H:%M)"
            exit 0
        fi
    done
    sleep 60
done
