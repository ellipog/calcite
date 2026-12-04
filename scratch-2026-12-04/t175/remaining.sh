#!/bin/bash
# usage: remaining.sh TAG SESSION...
# Prints the SESSIONs that batch TAG hasn't reported a `done NAME:` line for.
set -u
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
tag="$1"; shift
out=""
for spec in "$@"; do
    name="${spec%%+*}"
    if ! grep -q "^done $name:" "$S/done$tag.txt" 2>/dev/null; then
        out="$out $spec"
    fi
done
echo "${out# }"
