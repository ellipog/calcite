#!/bin/bash
# Stands in for curl in the installer container in .github/workflows/panel.yml, so the install
# script can be run against releases made up for a test. https://host/path is served from
# $FAKE_ROOT/host/path; a missing file is a 404. It takes the options the install script uses.
set -euo pipefail
fail=false
out=""
write=""
url=""
while [ "$#" -gt 0 ]; do
    case "$1" in
        -o) out=$2; shift 2 ;;
        -w) write=$2; shift 2 ;;
        --retry | --max-time) shift 2 ;;
        --*) shift ;;
        -*)
            if [[ "$1" == *f* ]]; then fail=true; fi
            shift
            ;;
        *) url=$1; shift ;;
    esac
done
file="$FAKE_ROOT/${url#https://}"
code=404
if [ -f "$file" ]; then
    code=200
    if [ -n "$out" ]; then cp "$file" "$out"; else cat "$file"; fi
fi
if [ -n "$write" ]; then printf '%s' "${write//%\{http_code\}/$code}"; fi
if [ "$code" = 404 ] && $fail; then
    echo "curl: (22) The requested URL returned error: 404" >&2
    exit 22
fi
exit 0
