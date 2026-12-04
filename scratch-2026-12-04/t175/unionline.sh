#!/bin/bash
# usage: unionline.sh FILE
# Resolves the first conflict in FILE whose sides are one line each, both a list of quoted
# names ending in `]`: keeps ours and adds theirs' names that ours lacks, before ours' `]`.
set -eu
f="$1"
start=$(grep -n '^<<<<<<< ' "$f" | head -1 | cut -d: -f1)
[ -n "$start" ] || { echo "no conflict in $f"; exit 1; }
ours=$(sed -n "$((start+1))p" "$f")
mid=$(sed -n "$((start+2))p" "$f")
theirs=$(sed -n "$((start+3))p" "$f")
endl=$(sed -n "$((start+4))p" "$f")
case "$mid" in =======*) ;; *) echo "ours isn't one line"; exit 1;; esac
case "$endl" in '>>>>>>> '*) ;; *) echo "theirs isn't one line"; exit 1;; esac
add=""
for n in $(printf '%s\n' "$theirs" | grep -o '"[^"]*"'); do
    if ! printf '%s\n' "$ours" | grep -qF -- "$n"; then
        add="$add, $n"
    fi
done
merged=$(printf '%s\n' "$ours" | sed "s/\]\([^]]*\)\$/$(printf '%s' "$add" | sed 's/[\/&]/\\&/g')]\1/")
tmp="$f.unionline"
{ head -n $((start-1)) "$f"; printf '%s\n' "$merged"; tail -n +$((start+5)) "$f"; } > "$tmp"
before=$(wc -l < "$f"); after=$(wc -l < "$tmp")
[ "$after" -eq $((before-4)) ] || { echo "line count $before -> $after, expected $((before-4)); left $tmp"; exit 1; }
mv -- "$tmp" "$f"
echo "added:$add"
