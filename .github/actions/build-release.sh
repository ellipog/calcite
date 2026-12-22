#!/usr/bin/env bash
# Builds a program in release, trying once more where CLX-585 broke it (tools/clx585_retry.calx).
#
#     bash .github/actions/build-release.sh SRC OUT
#
# TOOLS_DIR holds the prebuilt CI tools. Without the retry tool there, the first call builds it.
set -euo pipefail

src="$1"
out="$2"
retry="${TOOLS_DIR:-}/clx585_retry"
if [ -z "${TOOLS_DIR:-}" ] || [ ! -x "$retry" ]; then
  retry="${RUNNER_TEMP:?}/clx585_retry"
  if [ ! -x "$retry" ]; then
    CALX_CACHE="$RUNNER_TEMP/clx585-retry-cache" calx build tools/clx585_retry.calx -o "$retry"
  fi
fi
exec "$retry" calx build --release "$src" -o "$out"
