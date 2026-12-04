#!/bin/bash
# Resolves each conflict in the file $1 by keeping both sides, ours first. $2 holds what goes
# between the sides for each conflict in turn, separated by '@', with '~' for a line break; the
# word NAMES instead puts each name their side lists and ours doesn't at the end of our side's
# list, in their order.
set -eu
f=$1
awk -v seps="$2" '
    BEGIN { n = split(seps, sep, "@"); k = 0 }
    /^<<<<<<< / { side = 1; k++; ours = ""; theirs = ""; next }
    /^=======$/ && side == 1 { side = 2; next }
    /^>>>>>>> / && side == 2 {
        side = 0
        s = sep[k]
        if (s == "NAMES") {
            t = theirs
            add = ""
            while (match(t, /"[a-z0-9-]+"/)) {
                name = substr(t, RSTART, RLENGTH)
                t = substr(t, RSTART + RLENGTH)
                if (index(ours, name) == 0 && index(add, name) == 0) add = add ", " name
            }
            sub(/"\]/, "\"" add "]", ours)
            printf "%s", ours
        } else {
            gsub(/~/, "\n", s)
            printf "%s%s%s", ours, s, theirs
        }
        next
    }
    side == 1 { ours = ours $0 "\n"; next }
    side == 2 { theirs = theirs $0 "\n"; next }
    { print }
' "$f" > "$f.union"
mv -- "$f.union" "$f"
grep -c '^<<<<<<<\|^=======$\|^>>>>>>>' "$f" || true
