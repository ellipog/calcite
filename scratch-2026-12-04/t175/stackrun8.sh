#!/bin/bash
# usage: stackrun8.sh: verifies landing stack 8 in wt-landing, runs its cards' unit tests, then
# queues its rig batch 1611 with the sessions in s8.txt. Output goes to stackrun8.txt. Deletes nothing.
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
W="$S/wt-landing"
out="$S/stackrun8.txt"
commit=$(git -C "$W" rev-parse HEAD)
echo "stack $commit $(date +%T)" > "$out"
if ! bash "$S/verifyq.sh" "$W" >> "$out" 2>&1; then
    echo "verify FAILED" >> "$out"
    exit 1
fi
cd "$W" || exit 1
for t in generated_templates regions datafix_chunk level play; do
    if calx "src/test/$t.calx" > "$S/alltests/s8-$t.txt" 2>&1 && [ "$(tail -1 "$S/alltests/s8-$t.txt" | tr -d '\r')" = "ok" ]; then
        echo "test $t ok" >> "$out"
    else
        echo "test $t FAILED" >> "$out"
        tail -6 "$S/alltests/s8-$t.txt" >> "$out"
        exit 1
    fi
done
# shellcheck disable=SC2046
RIG_SLOTS=5 nohup bash "$S/batchq.sh" 1611 "$W" "$commit" "--keep" $(cat "$S/s8.txt") > "$S/nohup1611.txt" 2>&1 < /dev/null &
echo "batch 1611 started $(date +%T)" >> "$out"
