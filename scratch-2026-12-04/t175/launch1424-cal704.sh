#!/bin/bash
# CAL-704's rig batch on commit $1, tried again under the next tag when its build fails, which
# it did in 1423 for lack of memory. Before a retry it waits for 8 GB of free commit memory.
set -u
export RIG_SLOTS=6
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
WT=/c/Users/Ellio/.t3/worktrees/calcite/44be298c-78c2b74180654529
C=$1
first=1
for tag in 1424 1425 1426; do
    if ls "$S" | grep -qE "^(done|slot|sess|agent|check)$tag[^0-9]"; then
        echo "$(date '+%F %T') tag $tag already used, skipped"
        continue
    fi
    if [ "$first" = 0 ]; then
        while :; do
            free=$(powershell -NoProfile -Command "[int]((Get-CimInstance Win32_OperatingSystem).FreeVirtualMemory/1024)" | tr -d '\r')
            if [ -n "$free" ] && [ "$free" -ge 8000 ] 2>/dev/null; then
                break
            fi
            sleep 60
        done
    fi
    first=0
    echo "$(date '+%F %T') batch $tag on $C"
    bash "$S/batch.sh" "$tag" "$WT" "$C" redstone-experiments redstone pistons receivers comparators sources comparator-place piston-pushes use \
        > "$S/log$tag-cal704.txt" 2>&1 < /dev/null
    if ! grep -q "build failed" "$S/done$tag.txt" 2>/dev/null; then
        break
    fi
    echo "$(date '+%F %T') batch $tag: build failed"
done
echo "$(date '+%F %T') end"
