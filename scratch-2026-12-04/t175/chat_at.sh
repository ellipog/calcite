#!/bin/bash
# Print the system chat of a session step from both captures, the text only.
# usage: chat_at.sh SESSION STEP [N]
set -u
D=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175/wt-clear/build/rig/sessions/$1
for s in vanilla calcite; do
    echo "== $s"
    awk -v m="\"mark\":\"step $2\"" 'index($0,m){p=1;next} /"mark"/{p=0} p' "$D/$s/$1.jsonl" | grep '"kind":"system_chat"' | head -"${3:-1}" \
        | sed 's/\[style={[^}]*}\]//g; s/literal{//g; s/}, /|/g; s/|empty, //g; s/[|]//g' | grep -o 'args=.*' | cut -c1-1500
done
