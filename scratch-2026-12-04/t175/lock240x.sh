#!/bin/bash
# Runs the lockstep check N times on wt240, keeping each run's output and the light wait logs
# as lock240x-<i>.txt and dbg240-{live,replay}-<i>.txt. It deletes only the two debug logs the
# build writes, dbg240-live.txt and dbg240-replay.txt, by absolute path, after moving them.
set -eu
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
cd "$S/wt240" || exit 1
for i in $(seq 1 "$1"); do
    calx rig/lockstep.calx > "$S/lock240x-$i.txt" 2>&1 || true
    for m in live replay; do
        if [ -f "$S/dbg240-$m.txt" ]; then
            mv -- "$S/dbg240-$m.txt" "$S/dbg240-$m-$i.txt"
        fi
    done
    echo "run $i: $(grep -c 'Replayed.*0 different' "$S/lock240x-$i.txt") sessions matched; $(grep -c 'went another way' "$S/lock240x-$i.txt") went another way; waits $(wc -l < "$S/dbg240-live-$i.txt" 2>/dev/null || echo 0)"
done
