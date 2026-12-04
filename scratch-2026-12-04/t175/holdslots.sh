#!/bin/bash
# usage: holdslots.sh SLOT...
# Takes each named rig slot as it comes free and holds it while this runs, so batch.sh and
# batchq.sh run fewer batches at once. Kill this to give the slots back.
set -u
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
held=" "
while true; do
    for i in "$@"; do
        case "$held" in *" $i "*) continue ;; esac
        d="$S/slots/$i"
        if [ -d "$d" ]; then
            pid=$(cat "$d/pid" 2>/dev/null || echo "")
            if [ -n "$pid" ] && kill -0 "$pid" 2>/dev/null; then
                continue
            fi
            if [ -z "$pid" ] && [ $(( $(date +%s) - $(stat -c %Y "$d") )) -lt 60 ]; then
                continue
            fi
            rm -f -- "$d/pid"
            rmdir -- "$d" 2>/dev/null || continue
        fi
        if mkdir -- "$d" 2>/dev/null; then
            echo $$ > "$d/pid"
            held="$held$i "
            echo "$(date +%T) holding slot $i" >> "$S/holdslots.log"
        fi
    done
    sleep 2
done
