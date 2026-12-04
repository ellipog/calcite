#!/bin/bash
# After run239: the test suite on wt-land, the creaking tree with item_use's jukebox fix.
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
cd "$S/wt-land" || exit 1
calx src/test/run.calx --jobs 4 > "$S/suite240.txt" 2>&1
echo "exit $?" >> "$S/suite240.txt"
echo "all done 240" > "$S/done240.txt"
