#!/bin/bash
# usage: stackrun6.sh: verifies landing stack 6 in wt-landing, runs every unit test but the runner
# one at a time, then starts its two rig batches, 1608 in wt-landing and 1609 in wt-land1275, at
# the same commit, with the sessions in s6a.txt and s6b.txt. Output goes to stackrun6.txt.
# Nothing is deleted.
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
W="$S/wt-landing"
out="$S/stackrun6.txt"
commit=$(git -C "$W" rev-parse HEAD)
echo "stack $commit $(date +%T)" > "$out"
if ! bash "$S/verifyq.sh" "$W" >> "$out" 2>&1; then
    echo "verify FAILED" >> "$out"
    exit 1
fi
cd "$W" || exit 1
failed=0
for f in src/test/*.calx; do
    t=$(basename "$f" .calx)
    if [ "$t" = run ]; then
        continue
    fi
    if calx "$f" > "$S/alltests/s6-$t.txt" 2>&1 && [ "$(tail -1 "$S/alltests/s6-$t.txt" | tr -d '\r')" = "ok" ]; then
        echo "test $t ok" >> "$out"
    else
        echo "test $t FAILED" >> "$out"
        tail -6 "$S/alltests/s6-$t.txt" >> "$out"
        failed=1
    fi
done
if calx test rig/runner/tests/test_sessiondiff.calx > "$S/alltests/s6-sessiondiff.txt" 2>&1; then
    echo "test sessiondiff ok" >> "$out"
else
    echo "test sessiondiff FAILED" >> "$out"
    failed=1
fi
if [ "$failed" != 0 ]; then
    echo "tests FAILED $(date +%T)" >> "$out"
    exit 1
fi
echo "tests passed $(date +%T)" >> "$out"
# shellcheck disable=SC2046
RIG_SLOTS=5 nohup bash "$S/batchq.sh" 1608 "$W" "$commit" "--keep" $(cat "$S/s6a.txt") > "$S/nohup1608.txt" 2>&1 < /dev/null &
# shellcheck disable=SC2046
RIG_SLOTS=5 nohup bash "$S/batchq.sh" 1609 "$S/wt-land1275" "$commit" "--keep" $(cat "$S/s6b.txt") > "$S/nohup1609.txt" 2>&1 < /dev/null &
echo "batches 1608 and 1609 started $(date +%T)" >> "$out"
