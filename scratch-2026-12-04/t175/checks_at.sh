#!/bin/sh
# The checks of checks.sh, run in the tree given, a snapshot worktree, so the main tree can
# change meanwhile. Results go to the tree's own build/scratch/out/.
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
cd "$1" || exit 1
o=build/scratch/out
mkdir -p "$o"
calx src/test/run.calx --jobs 6 > $o/suite.txt 2>&1
echo "suite exit $?"
grep -E "FAIL|passed" $o/suite.txt
for t in oracle/datagen/tests/test_calx_tables.calx rig/runner/tests/test_runner.calx rig/runner/tests/test_deflate.calx rig/runner/tests/test_sessiondiff.calx rig/runner/tests/test_savediff.calx rig/runner/tests/test_tapediff.calx rig/runner/tests/test_sessions.calx rig/runner/tests/test_generators.calx; do
    calx test "$t" > $o/tool.txt 2>&1 || echo "tool test failed: $t" | tee -a $o/suite.txt
done
calx rig/lockstep.calx > $o/lock.txt 2>&1
echo "lockstep exit $?"
tail -3 $o/lock.txt
calx rig/runner/rig.calx score --strict > $o/score.txt 2>&1
echo "score exit $?"
tail -3 $o/score.txt
