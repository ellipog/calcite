#!/bin/bash
# usage: seqedit704.sh TODO: a rebase todo editor that, after the CAL-704 squash, sets the runner
# test's session count to 862 and amends the commit, as the CAL-704 squash adds a session that its
# cherry-pick didn't count.
set -eu
todo="$1"
awk '{ print } /^pick [0-9a-f]+ WIP CAL-704 squash for landing/ { print "exec sed -i \"s/assert(all.len() == 861)/assert(all.len() == 862)/\" rig/runner/tests/test_sessions.calx && git commit -q --amend -a --no-edit" }' "$todo" > "$todo.new"
mv -- "$todo.new" "$todo"
