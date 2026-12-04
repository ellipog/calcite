#!/bin/bash
# usage: proofdiff.sh A B [C...]
# Compares what batches A, B... found for each session they share: the suites' lines, each
# difference and the saved data's, without timings or ports. Prints "same" or the diff per
# session, then a count.
set -u
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
first="$1"
shift
same=0
differ=0
for f in "$S"/sess"$first"-*.txt; do
    name=$(basename "$f" .txt)
    name=${name#sess$first-}
    want=$(grep -E '^(login|configuration|play|saved [a-z]+) |^  \[|^      \.' "$f" | sed -E 's/ +/ /g')
    for b in "$@"; do
        g="$S/sess$b-$name.txt"
        [ -f "$g" ] || { echo "$name: no batch $b"; continue; }
        got=$(grep -E '^(login|configuration|play|saved [a-z]+) |^  \[|^      \.' "$g" | sed -E 's/ +/ /g')
        if [ "$want" == "$got" ]; then
            same=$((same + 1))
            echo "$name: $first = $b ($(grep -E '^play ' "$f" | sed -E 's/ +/ /g'))"
        else
            differ=$((differ + 1))
            echo "$name: $first != $b"
            diff <(echo "$want") <(echo "$got") | head -10
        fi
    done
done
echo "same $same, different $differ"
