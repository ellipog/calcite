#!/bin/bash
# usage: tri.sh TAG...
# For each session that differs in batch TAG, prints its count beside the main baseline's
# (batches 560-565) and the three runs before it.
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
cd "$S" || exit 1
for t in "$@"; do
    echo "=== $t $(grep -m1 '^start' done$t.txt)"
    grep '^done .* differs' "done$t.txt" | while read -r _ s rest; do
        s=${s%:}
        cur=$(echo "$rest" | grep -o '[0-9]* differ$' | cut -d' ' -f1)
        base=$(ls sess56[0-5]-$s.txt 2>/dev/null | head -1)
        bc=-
        [ -n "$base" ] && bc=$(grep '^play' "$base" | grep -o '[0-9]* differ$' | cut -d' ' -f1)
        prev=$(ls -t sess*-$s.txt 2>/dev/null | grep -x "sess[^-]*-$s\.txt" | grep -v "^sess$t-" | head -3 | while read -r f; do printf '%s:%s ' "${f%%-*}" "$(grep '^play' "$f" | grep -o '[0-9]* differ$' | cut -d' ' -f1)"; done)
        echo "$s now=$cur base=$bc prev: $prev"
    done
done
