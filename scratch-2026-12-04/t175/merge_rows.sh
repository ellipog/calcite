#!/bin/bash
# Resolves the conflicts in a table file $1 during a rebase line by line: a line of either side
# stays if the other side kept it or if its side added it.
set -eu
f=$1
d=$(mktemp -d)
git show REBASE_HEAD^:"$f" > "$d/base"
git show REBASE_HEAD:"$f" > "$d/theirs"
git show HEAD:"$f" > "$d/ours"
awk -v B="$d/base" -v T="$d/theirs" -v O="$d/ours" '
    BEGIN {
        while ((getline l < B) > 0) base[l] = 1
        while ((getline l < T) > 0) th[l] = 1
        while ((getline l < O) > 0) ou[l] = 1
    }
    /^<<<<<<< / { side = 1; next }
    /^=======$/ && side == 1 { side = 2; next }
    /^>>>>>>> / && side == 2 { side = 0; next }
    side == 1 { if (th[$0] || !base[$0]) print; next }
    side == 2 { if (!ou[$0] && !base[$0]) print; next }
    { print }
' "$f" > "$f.rows"
mv -- "$f.rows" "$f"
rm -r -- "$d"
