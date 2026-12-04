#!/bin/bash
# usage: stackrun15.sh: verifies landing stack 15 in wt-bis4, runs its cards' unit tests, then
# queues its rig batch 1635 with the sessions in s15.txt. Output goes to stackrun15.txt. Deletes nothing.
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
W="$S/wt-bis4"
out="$S/stackrun15.txt"
commit=$(git -C "$W" rev-parse HEAD)
echo "stack $commit $(date +%T)" > "$out"
if ! bash "$S/verifyq.sh" "$W" >> "$out" 2>&1; then
    echo "verify FAILED" >> "$out"
    exit 1
fi
cd "$W" || exit 1
for t in mob living effects; do
    if calx "src/test/$t.calx" > "$S/alltests/s15-$t.txt" 2>&1 && [ "$(tail -1 "$S/alltests/s15-$t.txt" | tr -d '\r')" = "ok" ]; then
        echo "test $t ok" >> "$out"
    else
        echo "test $t FAILED" >> "$out"
        tail -6 "$S/alltests/s15-$t.txt" >> "$out"
        exit 1
    fi
done
# shellcheck disable=SC2046
RIG_SLOTS=5 nohup bash "$S/batchq.sh" 1635 "$W" "$commit" "--keep" $(cat "$S/s15.txt") > "$S/nohup1635.txt" 2>&1 < /dev/null &
echo "batch 1635 started $(date +%T)" >> "$out"
