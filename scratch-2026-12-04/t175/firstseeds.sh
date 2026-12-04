#!/bin/bash
# For a session, each entity's first traced line on both servers, with how many steps its random
# took from the rig's seed on each. usage: firstseeds.sh SESSION_DIR
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
d="$1"
for id in $(awk '{print $2}' "$d/vanilla/entities.txt" | sort -n -u); do
    v=$(awk -v i="$id" '$2==i {print $1, $NF; exit}' "$d/vanilla/entities.txt")
    c=$(awk -v i="$id" '$2==i {print $1, $NF; exit}' "$d/calcite/entities.txt")
    vt=${v%% *}; vs=${v##* }
    ct=${c%% *}; cs=${c##* }
    if [ -z "$vs" ] || [ "$vs" = "0" ]; then continue; fi
    out=$(calx "$S/steps.calx" "$id" "$vs" "${cs:-0}" | sed 's/^[0-9]*: //' | tr '\n' ' ')
    echo "id $id: vanilla from $vt, calcite from ${ct:-none}: $out"
done
