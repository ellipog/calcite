#!/bin/bash
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
W=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175/wt-land
cd "$W" || exit 1
echo "== check"
calx check src/calcite.calx && calx check src/rig/session.calx && calx check rig/runner/sessions.calx && echo "checks silent"
bash ../checktests.sh . 2>&1 | tail -2
calx test rig/runner/tests/test_sessions.calx 2>&1 | tail -1
cd /c/Users/Ellio/Documents/GitHub/mc-server/calcite || exit 1
for t in mob item_use play natural; do
  echo "== $t"
  calx build/scratch/d533/t175/wt-land/src/test/$t.calx 2>&1 | tail -2
done
echo "landcheck done"
