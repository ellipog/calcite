#!/bin/bash
# usage: merge-lists.sh WT FILE...: in worktree WT, mid cherry-pick, resolves each FILE's single
# conflict hunk of one line on each side (a list of quoted names) by keeping HEAD's line and putting
# in each name only the picked side has, after the name it follows there (or first). Edits FILEs.
set -eu
cd "$1" || exit 1
shift
for f in "$@"; do
    if [ "$(grep -c '^<<<<<<< ' "$f")" != 1 ]; then
        echo "$f: not one hunk"
        exit 1
    fi
    s=$(grep -n '^<<<<<<< ' "$f" | cut -d: -f1)
    if [ "$(sed -n "$((s + 2))p" "$f")" != "=======" ] || ! sed -n "$((s + 4))p" "$f" | grep -q '^>>>>>>> '; then
        echo "$f: not a one-line hunk"
        exit 1
    fi
    ours=$(sed -n "$((s + 1))p" "$f")
    theirs=$(sed -n "$((s + 3))p" "$f")
    merged=$(awk -v ours="$ours" -v theirs="$theirs" 'BEGIN {
        n = 0; rest = theirs
        while (match(rest, /"[^"]*"/)) { n++; t[n] = substr(rest, RSTART, RLENGTH); rest = substr(rest, RSTART + RLENGTH) }
        out = ours
        for (i = 1; i <= n; i++) {
            if (index(out, t[i]) > 0) continue
            if (i == 1) { p = index(out, "\""); out = substr(out, 1, p - 1) t[i] ", " substr(out, p); continue }
            prev = t[i - 1]; p = index(out, prev)
            if (p == 0) { print "no anchor for " t[i] > "/dev/stderr"; exit 1 }
            q = p + length(prev)
            out = substr(out, 1, q - 1) ", " t[i] substr(out, q)
        }
        print out
    }')
    printf '%s\n' "$merged" > /tmp/merged-line.txt
    awk -v s="$s" 'NR == FNR { line = $0; next } FNR == s { print line; next } FNR > s && FNR <= s + 4 { next } { print }' /tmp/merged-line.txt "$f" > "$f.merged"
    mv "$f.merged" "$f"
    echo "$f: merged"
done
