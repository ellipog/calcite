#!/bin/bash
# usage: bothsides.sh FILE HUNK
# Resolves conflict number HUNK (1-based) in FILE by keeping both sides, ours first, then theirs.
# Other conflicts in FILE are left as they are.
set -eu
f="$1"; want="$2"
awk -v want="$want" '
    /^<<<<<<< / { n++; if (n == want) { s = 1; next } }
    s == 1 && /^=======$/ { s = 2; next }
    s == 2 && /^>>>>>>> / { s = 0; next }
    { print }
' "$f" > "$f.both"
mv "$f.both" "$f"
echo "$f: kept both sides of conflict $want; $(grep -c '^<<<<<<< ' "$f" || true) left"
