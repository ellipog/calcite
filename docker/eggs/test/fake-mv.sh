#!/bin/bash
# Stands in for mv in the installer container in .github/workflows/panel.yml, to stop the install
# script partway through putting the new files in place. A move whose source matches the pattern
# in $FAIL_MV fails (FAIL_MV_HOW=fail), or is made and then the install script is stopped with
# SIGTERM (FAIL_MV_HOW=term). Every other move is made by the real mv.
set -euo pipefail
if [ "$#" -ge 2 ] && [ -n "${FAIL_MV:-}" ]; then
    source_path=${*: -2:1}
    # shellcheck disable=SC2053 # $FAIL_MV is a pattern
    if [[ "$source_path" == $FAIL_MV ]]; then
        case "${FAIL_MV_HOW:-fail}" in
            fail)
                echo "mv: made to fail on $source_path" >&2
                exit 1
                ;;
            term)
                /usr/bin/mv "$@"
                kill -TERM "$PPID"
                exit 0
                ;;
        esac
    fi
fi
exec /usr/bin/mv "$@"
