#!/bin/bash
# usage: pid.sh COMMIT...: prints each commit's patch id over everything but docs/decisions.md,
# so a squash and its landed copy (with decision rows) can be matched. Read-only.
set -u
cd /c/Users/Ellio/Documents/GitHub/mc-server/calcite || exit 1
for c in "$@"; do
    echo "$(git diff "$c^" "$c" -- . ':!docs/decisions.md' | git patch-id --stable | cut -c1-12) $c"
done
