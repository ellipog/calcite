#!/bin/bash
# Numbers the fuzz-fixes rows D1225.., points DNUMk references at their D numbers, and replaces
# each "Batch: pending." with the latest batch result of the sessions the row names.
set -eu
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
R=/c/Users/Ellio/Documents/GitHub/mc-server/calcite
src="$R/.claude/worktrees/agent-aa1004c3ee0d93b4b/rowfuzz.txt"
out="$S/rowfuzzn.txt"
first=1225
names=$(git -C "$R" diff 53d00313 95ce732d -- rig/runner/session_configs.calx | grep '^+.*out.insert(String("' | grep -o 'String("[^"]*")' | sed 's/String("//; s/")//')
: > "$out"
grep '^| DNUM' "$src" | while IFS= read -r row; do
    # DNUMk references, longest first so DNUM12 isn't read as DNUM1.
    for k in $(seq 41 -1 1); do
        row=$(printf '%s' "$row" | sed "s/DNUM$k\([^0-9]\)/D$((first + k - 1))\1/g")
    done
    if printf '%s' "$row" | grep -q 'Batch: pending'; then
        ev=""
        for n in $names; do
            printf '%s' "$row" | grep -q "\`$n\`" || continue
            f=$(cd "$S" && ls -t sess*-"$n".txt 2>/dev/null | grep -x "sess[^-]*-$n\.txt" | head -1)
            [ -n "$f" ] || continue
            b=$(printf '%s' "$f" | sed 's/^sess\([^-]*\)-.*/\1/')
            res=$(grep -m1 '^play ' "$S/$f" | awk '{print $2}')
            if [ "$res" = match ]; then ev="$ev\`$n\` matches (batch $b). "; else
                d=$(grep -m1 '^play ' "$S/$f" | grep -o '[0-9][0-9]* differ$' | grep -o '^[0-9]*')
                ev="$ev\`$n\` still has $d differences, CAL-563 (batch $b). "; fi
        done
        [ -n "$ev" ] || ev="NOSESSION. "
        row=$(printf '%s' "$row" | sed "s/Batch: pending\( ([^)]*)\)\?\. /Rig: ${ev//\//\\/}/")
    fi
    printf '%s\n' "$row" >> "$out"
done
grep -c '^| D1' "$out"
grep -n 'DNUM\|NOSESSION\|pending' "$out" | cut -c1-120 || true
