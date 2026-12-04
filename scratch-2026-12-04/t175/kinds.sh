#!/bin/bash
# Prints the packet kinds of the recording $1 between the steps $2 and $3, a sound's id and an
# added entity's type beside it, chunks and commands left out.
set -eu
awk -v a="step $2" -v b="step $3" 'index($0, a) {on=1} index($0, b) {on=0} on' "$1" \
    | grep -v '"kind":"level_chunk_with_light"\|"kind":"commands"\|"kind":"light_update"\|"kind":"forget_level_chunk"\|"kind":"update_tags"\|"kind":"update_recipes"' \
    | sed -E 's/.*"kind":"([a-z_]*)".*/\1 &/' \
    | awk '{k=$1; extra=""; if (match($0, /"sound[A-Za-z]*":[^,]*"(minecraft:)?[a-z_.]+"/)) extra=substr($0, RSTART, RLENGTH); if (match($0, /"type":"minecraft:[a-z_]+"/)) extra=extra " " substr($0, RSTART, RLENGTH); if (match($0, /^mark|"mark":"[^"]*"/)) {print substr($0, RSTART, RLENGTH); next} print k, extra}'
