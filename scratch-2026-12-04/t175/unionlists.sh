#!/bin/bash
# usage: unionlists.sh WORKTREE BASE
# In a landing worktree left by landrow.sh with conflicts in the session registration lists only,
# keeps main's side ("ours") of each list and appends the names only the branch's side has, then
# sets test_sessions' count to main's plus what the branch added over BASE. Stops if a conflict is
# anywhere else, or isn't a list line. Nothing is deleted.
set -eu
wt="$1"; base="$2"
cd "$wt" || exit 1
lists="rig/runner/sessions.calx src/rig/session.calx"
count="rig/runner/tests/test_sessions.calx"
others=$(git diff --name-only --diff-filter=U | grep -vx -e rig/runner/sessions.calx -e src/rig/session.calx -e "$count" || true)
if [ -n "$others" ]; then echo "conflicts outside the lists: $others"; exit 1; fi
for f in $lists; do
    grep -q '^<<<<<<< ' "$f" || continue
    hunks=$(grep -c '^<<<<<<< ' "$f")
    if [ "$hunks" != 1 ]; then echo "$f has $hunks conflicts; resolve by hand"; exit 1; fi
    ours=$(awk '/^<<<<<<< /{s=1;next} /^=======$/{s=2;next} /^>>>>>>> /{s=0} s==1' "$f")
    theirs=$(awk '/^<<<<<<< /{s=1;next} /^=======$/{s=2;next} /^>>>>>>> /{s=0} s==2' "$f")
    if [ "$(printf '%s\n' "$ours" | wc -l)" != 1 ] || [ "$(printf '%s\n' "$theirs" | wc -l)" != 1 ]; then
        echo "$f: the conflict isn't one line a side; resolve by hand"; exit 1
    fi
    add=$(comm -13 <(printf '%s\n' "$ours" | grep -o '"[^"]*"' | sort -u) <(printf '%s\n' "$theirs" | grep -o '"[^"]*"' | sort -u) | tr '\n' ',' | sed 's/,$//; s/,/, /g')
    echo "$f: adding $add"
    awk -v add="$add" '/^<<<<<<< /{s=1;next} /^=======$/{if(s==1){s=2;next}} /^>>>>>>> /{if(s==2){s=0;next}}
        { if (s==1) { if (add != "") { n = match($0, /"\]/); if (n == 0) { print "no list end" > "/dev/stderr"; exit 1 } $0 = substr($0, 1, n) ", " add substr($0, n + 1) } print } else if (s!=2) print }' "$f" > "$f.union"
    mv "$f.union" "$f"
done
if grep -q '^<<<<<<< ' "$count"; then
    ours_n=$(awk '/^<<<<<<< /{s=1;next} /^=======$/{s=2;next} /^>>>>>>> /{s=0} s==1' "$count" | grep -o 'len() == [0-9]*' | grep -o '[0-9]*$')
    theirs_n=$(awk '/^<<<<<<< /{s=1;next} /^=======$/{s=2;next} /^>>>>>>> /{s=0} s==2' "$count" | grep -o 'len() == [0-9]*' | grep -o '[0-9]*$')
    base_n=$(git show "$base:$count" | grep -o 'all.len() == [0-9]*' | head -1 | grep -o '[0-9]*$')
    new_n=$((ours_n + theirs_n - base_n))
    echo "count: main $ours_n, branch $theirs_n, base $base_n -> $new_n"
    awk -v n="$new_n" '/^<<<<<<< /{s=1;next} /^=======$/{if(s==1){s=2;next}} /^>>>>>>> /{if(s==2){s=0;next}}
        { if (s==1) { sub(/len\(\) == [0-9]+/, "len() == " n); print } else if (s!=2) print }' "$count" > "$count.union"
    mv "$count.union" "$count"
fi
grep -l '^<<<<<<< \|^>>>>>>> ' $lists "$count" && { echo "markers left"; exit 1; }
echo "lists merged"
