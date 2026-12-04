#!/bin/bash
# Push D929 to D932, committed in main, once none of their numbers is taken.
set -eu
cd /c/Users/Ellio/Documents/GitHub/mc-server/calcite || exit 1
git fetch -q
for n in 929 930 931 932; do
    if [ "$(git show origin/main:docs/decisions.md | grep -c "^| D$n ")" != "0" ]; then
        echo "D$n taken"
        exit 1
    fi
done
git log --oneline origin/main..HEAD
git pull -q --rebase --autostash
git push -q
git log --oneline -5
gh run list --limit 1
