#!/bin/bash
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
cd /c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175/wt-clear || exit 1
calx rig/runner/roundtrip.calx > ../roundtrip.txt 2>&1
echo "roundtrip done" >> ../roundtrip.txt
for name in terrain saved; do
    calx rig/runner/sessions.calx --config "$name" > "../sess-$name.txt" 2>&1
    echo "session done" >> "../sess-$name.txt"
done
echo "all done"
