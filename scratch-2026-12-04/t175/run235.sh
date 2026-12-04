#!/bin/bash
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
cd "$S/wt-clear" || exit 1
if ! calx check src/calcite.calx > "$S/check235.txt" 2>&1; then
    echo "check failed" > "$S/done235.txt"
    exit 1
fi
calx rig/runner/sessions.calx --config creaking-hits --trace-controls > "$S/sess235-creaking-hits.txt" 2>&1
echo "all done 235" > "$S/done235.txt"
