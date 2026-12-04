#!/bin/bash
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
until [ -f "$S/done100.txt" ]; do
    sleep 20
done
cd "$S/wt-clear" || exit 1
for sha in 047f1d13 8d86a8f4; do
    git checkout -q --detach "$sha" || exit 1
    calx rig/runner/sessions.calx --config tickers --trace --tape > "$S/sess101-tickers-$sha.txt" 2>&1
    echo "session done" >> "$S/sess101-tickers-$sha.txt"
done
echo "all done 101" > "$S/done101.txt"
echo "all done 101"
