#!/bin/bash
# usage: land-gen.sh WT TIP BASE FIRST SPEC: remakes a landing stack in worktree WT on BASE, which
# origin/main must be at, as one commit per SPEC line, each with its decision rows from its row
# file, numbered from D<FIRST>. SPEC is a file of lines "rowfile|title|commit commit ...". It checks
# no row says RIGLINE, prints how the result differs from TIP (the stack as tested), and doesn't
# push. Nothing is deleted.
set -eu
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
W="$1"
tip="$2"
base="$3"
n="$4"
spec="$5"
cd "$W" || exit 1
git fetch -q origin
if [ "$(git rev-parse origin/main)" != "$(git rev-parse "$base")" ]; then
    echo "origin/main is not at $base"
    exit 1
fi
while IFS='|' read -r rows title commits; do
    [ -z "$rows" ] && continue
    if grep -q RIGLINE "$S/$rows"; then
        echo "$rows still says RIGLINE"
        exit 1
    fi
done < "$spec"
git checkout -q --detach "$base"
while IFS='|' read -r rows title commits; do
    [ -z "$rows" ] && continue
    for c in $commits; do
        git cherry-pick -n "$c"
    done
    count=$(grep -c '^| DNNNN |' "$S/$rows")
    awk -v n="$n" '/^\| DNNNN \|/ { sub(/^\| DNNNN \|/, "| D" n " |"); n++ } { print }' "$S/$rows" >> docs/decisions.md
    first=$n
    n=$((n + count))
    last=$((n - 1))
    if [ "$first" = "$last" ]; then d="D$first"; else d="D$first-D$last"; fi
    git add -A -- . ':!cache'
    git commit -q -m "$d: $title"
    echo "$(git rev-parse --short HEAD) $d: $title"
done < "$spec"
echo "differs from the stack's tip in:"
git diff --stat "$tip" HEAD
