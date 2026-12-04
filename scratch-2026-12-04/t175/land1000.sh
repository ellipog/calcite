#!/bin/bash
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
cd "$S/wt-land" || exit 1
{
  echo "== checktests"; bash ../checktests.sh . 2>&1 | tail -5
  echo "== calx check"; calx check src/calcite.calx 2>&1 | tail -5; echo "check rc $?"
  echo "== test_sessions"; calx test rig/runner/tests/test_sessions.calx 2>&1 | tail -5
} > "$S/checks1000.txt" 2>&1
echo "checks done" >> "$S/checks1000.txt"
