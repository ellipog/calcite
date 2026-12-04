#!/bin/bash
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
cd "$S/wt-clear" || exit 1
if ! calx check src/calcite.calx > "$S/check232.txt" 2>&1; then
    echo "check failed" > "$S/done232.txt"
    exit 1
fi
calx rig/runner/sessions.calx --config warden-summon --trace-controls > "$S/sess232-warden-summon.txt" 2>&1
echo "all done 232" > "$S/done232.txt"
