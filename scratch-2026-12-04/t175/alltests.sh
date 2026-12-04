#!/bin/bash
# usage: alltests.sh WORKTREE COMMIT OUT [LIST]: checks COMMIT out in WORKTREE (detached) and runs
# every src/test/*.calx there but run.calx (the runner, which builds them all again in debug and
# release), or only the tests LIST names, one a line, one at a time: each test's output in
# OUT-<name>.txt, a line per test in OUT.txt ("ok NAME" or "FAILED NAME" with the output's tail),
# and "all done" at the end. Nothing is deleted.
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
wt="$1"
commit="$2"
out="$3"
list="${4:-}"
cd "$wt" || exit 1
git checkout -q --detach "$commit" || { echo "checkout FAILED" > "$out.txt"; exit 1; }
echo "start $(git rev-parse --short HEAD) $(date +%T)" > "$out.txt"
if [ -n "$list" ]; then
    names=$(cat "$list")
else
    names=$(ls src/test/*.calx | xargs -n1 basename | sed 's/\.calx$//' | grep -vx run)
fi
for t in $names; do
    if calx "src/test/$t.calx" > "$out-$t.txt" 2>&1 && [ "$(tail -1 "$out-$t.txt" | tr -d '\r')" = "ok" ]; then
        echo "ok $t" >> "$out.txt"
    else
        echo "FAILED $t" >> "$out.txt"
        tail -4 "$out-$t.txt" >> "$out.txt"
    fi
done
echo "all done $(date +%T)" >> "$out.txt"
