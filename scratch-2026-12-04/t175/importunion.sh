#!/bin/bash
# usage: importunion.sh FILE BASE_FILE
# Resolves conflicts in FILE whose two sides are only `import MODULE.{names}` lines: one line per
# module, with ours' names in their order, then the names theirs added, ones it has that BASE_FILE
# (the file as the branch started from it) doesn't import from that module. So a name ours dropped
# stays dropped. Stops, changing nothing, if any conflict holds another kind of line. Nothing is
# deleted but the scratch file it writes.
set -eu
f="$1"; base="$2"
awk -v basefile="$base" '
    BEGIN {
        while ((getline line < basefile) > 0) {
            if (line ~ /^import [A-Za-z0-9_.]+\.\{.*\}$/) {
                m = line; sub(/^import /, "", m); sub(/\.\{.*$/, "", m)
                body = line; sub(/^[^{]*\{/, "", body); sub(/\}$/, "", body)
                n = split(body, names, ", ")
                for (k = 1; k <= n; k++) inbase[m SUBSEP names[k]] = 1
            }
        }
    }
    function flush(   i, m, n, names, k, seen, out) {
        for (i = 1; i <= nmods; i++) {
            m = mods[i]
            out = ""
            delete seen
            n = split(ournames[m], names, ", ")
            for (k = 1; k <= n; k++) if (names[k] != "" && !(names[k] in seen)) { seen[names[k]] = 1; out = out (out == "" ? "" : ", ") names[k] }
            n = split(theirnames[m], names, ", ")
            for (k = 1; k <= n; k++) if (names[k] != "" && !(names[k] in seen) && !((m SUBSEP names[k]) in inbase)) { seen[names[k]] = 1; out = out (out == "" ? "" : ", ") names[k] }
            if (out != "") print "import " m ".{" out "}"
        }
        nmods = 0; delete mods; delete ournames; delete theirnames; delete known
    }
    /^<<<<<<< / { s = 1; next }
    s == 1 && /^=======$/ { s = 2; next }
    s == 2 && /^>>>>>>> / { s = 0; flush(); next }
    s == 1 || s == 2 {
        if ($0 !~ /^import [A-Za-z0-9_.]+\.\{.*\}$/) { bad = 1; print "not an import: " $0 > "/dev/stderr"; next }
        m = $0; sub(/^import /, "", m); sub(/\.\{.*$/, "", m)
        body = $0; sub(/^[^{]*\{/, "", body); sub(/\}$/, "", body)
        if (!(m in known)) { known[m] = 1; mods[++nmods] = m }
        if (s == 1) ournames[m] = ournames[m] ", " body; else theirnames[m] = theirnames[m] ", " body
        next
    }
    { print }
    END { if (bad) exit 1 }
' "$f" > "$f.imports" || { rm -f -- "$f.imports"; echo "$f: a conflict isn't imports only; resolve by hand"; exit 1; }
mv "$f.imports" "$f"
echo "$f: imports merged; $(grep -c '^<<<<<<< ' "$f" || true) conflicts left"
