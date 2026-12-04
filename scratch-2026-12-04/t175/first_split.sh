#!/bin/bash
# The first lines where a session's vanilla and Calcite captures part, sounds' seeds, sizes,
# hashes and chunk packets left out.
# usage: first_split.sh SESSION [CONTEXT]
set -u
D=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175/wt-clear/build/rig/sessions/$1
T=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175/split_$1
mkdir -p "$T"
for s in vanilla calcite; do
    grep -v '"kind":"\(level_chunk_with_light\|light_update\|keep_alive\|chunk_batch_start\|chunk_batch_finished\|custom_payload\|forget_level_chunk\)"' "$D/$s/$1.jsonl" \
        | sed -e 's/"size":[0-9]*,//; s/"sha256":"[0-9a-f]*",//; s/"seed":-\?[0-9]*//' > "$T/$s.txt"
done
diff "$T/vanilla.txt" "$T/calcite.txt" | head -"${2:-30}" | cut -c1-400
