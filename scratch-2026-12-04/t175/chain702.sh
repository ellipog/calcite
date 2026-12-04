#!/bin/bash
# For a line number in mob.calx, print the enclosing fn's signature line.
f=$1; shift
for ln in "$@"; do
  awk -v L="$ln" 'NR<=L && /^    (pub )?fn [a-z_]+/ {last=NR": "$0} NR==L {print last; exit}' "$f" | cut -c1-260
done
