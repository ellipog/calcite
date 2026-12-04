#!/bin/bash
# Rebase on origin and push what's committed. Run from anywhere.
set -eu
cd /c/Users/Ellio/Documents/GitHub/mc-server/calcite || exit 1
git pull -q --rebase --autostash
git push -q
git log --oneline -3
