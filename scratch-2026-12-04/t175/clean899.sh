#!/bin/bash
# Deletes this round's scratch in build/scratch/d533/t175, by name.
set -eu
d=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
cd "$d" || exit 1
for f in b201.done b201.sh b202.done b202.sh batch200.txt batch201.txt batch202.txt c323a.pl c325.pl c325b.pl c325const.txt c325fn.txt c325fn2.txt c325md.pl c325md2.pl c325readme.pl c325test.txt c325undo.pl c345java.pl c345src.pl c345tables.pl c346.pl c346t.pl c895dec.txt c895docs.pl c896dec.txt c896docs.pl c897dec.txt c898dec.txt c898docs.pl c899dec.txt c899docs.pl checks896.txt checks899.txt commit894.sh commit895.sh commit896.sh commit897.sh commit898.sh d898.patch gate.pl msg894.txt msg895.txt msg896.txt msg897.txt msg898.txt msg899.txt suite.txt tool.txt lock.txt score.txt; do
    if [ -e "$d/${f:?}" ]; then
        rm -f -- "$d/${f:?}"
    fi
done
for f in run-*-200.txt run-*-201.txt run-*-202.txt run-tickers-nogate.txt run-spawn-eggs-346.txt run-structure-piece-200.txt.sum; do
    if [ -e "$d/${f:?}" ]; then
        rm -f -- "$d/${f:?}"
    fi
done
rm -rf -- "$d/rig" "$d/brig"
ls "$d"
