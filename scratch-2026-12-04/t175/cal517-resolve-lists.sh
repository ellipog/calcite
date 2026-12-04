#!/bin/sh
# Resolves conflicts in session name lists: keeps ours and appends the names only theirs has
# before the final "]" of ours' last line. Usage: cal517-resolve-lists.sh FILE...
set -eu
for f in "$@"; do
  awk '
    /^<<<<<<< /{s=1; n=0; delete ours; delete seen; extra=""; next}
    /^=======$/ && s==1 {s=2; next}
    /^>>>>>>> / && s==2 {
      last = ours[n]
      if (extra != "") {
        i = 0; p = 0
        while ((j = index(substr(last, p + 1), "]")) > 0) { p = p + j; i = p }
        last = substr(last, 1, i - 1) extra substr(last, i)
      }
      for (k = 1; k < n; k++) print ours[k]
      print last
      s=0; next
    }
    s==1 {
      ours[++n] = $0
      line = $0
      while (match(line, /"[^"]*"/)) { seen[substr(line, RSTART, RLENGTH)] = 1; line = substr(line, RSTART + RLENGTH) }
      next
    }
    s==2 {
      line = $0
      while (match(line, /"[^"]*"/)) { q = substr(line, RSTART, RLENGTH); if (!(q in seen)) { extra = extra ", " q; seen[q] = 1 }; line = substr(line, RSTART + RLENGTH) }
      next
    }
    {print}
  ' "$f" > "$f.resolved"
  mv -- "$f.resolved" "$f"
done
