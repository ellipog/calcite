#!/bin/sh
# D711: the suite, then lockstep, then score, one after another.
set -u
cd /c/Users/Ellio/Documents/GitHub/mc-server/calcite || exit 1
calx src/test/run.calx --jobs 6 > build/scratch/d533/t175/suite.txt 2>&1
echo "suite exit $?"
grep -E "FAIL|passed" build/scratch/d533/t175/suite.txt
# CI's tool tests too, the case generators' among them (D775 missed them).
for t in oracle/datagen/tests/test_calx_tables.calx rig/runner/tests/test_runner.calx rig/runner/tests/test_deflate.calx rig/runner/tests/test_sessiondiff.calx rig/runner/tests/test_savediff.calx rig/runner/tests/test_tapediff.calx rig/runner/tests/test_sessions.calx rig/runner/tests/test_generators.calx; do
    calx test "$t" > build/scratch/d533/t175/tool.txt 2>&1 || echo "tool test failed: $t" | tee -a build/scratch/d533/t175/suite.txt
done
calx rig/lockstep.calx > build/scratch/d533/t175/lock.txt 2>&1
echo "lockstep exit $?"
tail -3 build/scratch/d533/t175/lock.txt
calx rig/runner/rig.calx score --strict > build/scratch/d533/t175/score.txt 2>&1
echo "score exit $?"
tail -3 build/scratch/d533/t175/score.txt
