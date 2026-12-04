#!/bin/sh
set -u
export PATH="/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH"
cd /c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175/wt489 || exit 1
echo "== check calcite"; calx check src/calcite.calx 2>&1 | tail -20
echo "== check sessions"; calx check rig/runner/sessions.calx 2>&1 | tail -20
echo "== test sessions"; calx test rig/runner/tests/test_sessions.calx 2>&1 | tail -3
echo "== unit"; calx src/test/run.calx -- mob goals living navigation spawn 2>&1 | tail -40
echo "== end"
