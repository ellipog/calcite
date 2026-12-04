#!/bin/bash
# Runs the play unit test N times in wt-bis2 under whatever load the machine has, keeping each
# run's output, for CAL-524.
set -u
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
wt=${2:-wt-bis2}
cd "$S/$wt" || exit 1
export PATH="/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH"
n=${1:-4}
for i in $(seq 1 "$n"); do
    timeout 1800 calx run --release src/test/run.calx -- play > "$S/play524-$wt-$i.txt" 2>&1
    echo "run $i: exit $? $(grep -c '^ok' "$S/play524-$wt-$i.txt") ok, $(grep -ci 'panic\|fail' "$S/play524-$wt-$i.txt") failing lines"
done
