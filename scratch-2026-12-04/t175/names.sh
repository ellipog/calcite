#!/bin/bash
# usage: names.sh COMMIT SESSION...
# Says which of SESSION aren't configurations at COMMIT (a session may carry +args, as queue2 takes).
set -u
R=/c/Users/Ellio/Documents/GitHub/mc-server/calcite
commit="$1"; shift
src=$(git -C "$R" show "$commit:rig/runner/session_configs.calx")
# Configurations are inserted by name, or by a loop over a list of names (`for s in ["a", "b"] {`).
configs=$( { printf '%s\n' "$src" | grep -o 'insert(String("[^"]*")' | sed 's/insert(String("//; s/")$//'
    printf '%s\n' "$src" | grep '^ *for s in \[' | grep -o '"[^"]*"' | tr -d '"'; } )
bad=0
for spec in "$@"; do
    name="${spec%%+*}"
    if ! printf '%s\n' "$configs" | grep -qx -- "$name"; then
        echo "not a configuration at $commit: $name"
        bad=1
    fi
done
[ "$bad" = 0 ] && echo "all configurations"
exit "$bad"
