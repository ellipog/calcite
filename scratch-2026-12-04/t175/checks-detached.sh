#!/bin/sh
# Runs checks.sh (suite, lockstep, strict score) detached, then writes a done marker.
set -u
cd /c/Users/Ellio/Documents/GitHub/mc-server/calcite || exit 1
rm -f -- "/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175/checks.done"
sh build/scratch/d533/t175/checks.sh
echo "exit $?" > build/scratch/d533/t175/checks.done
