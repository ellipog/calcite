#!/bin/bash
# Starts the egg's startup command in the server's folder, as Pterodactyl and Pelican expect:
# {{VAR}} in STARTUP becomes ${VAR}, the command is printed, and it replaces this shell so the
# server gets the panel's signals and its stdin directly.
cd /home/container || exit 1

TZ=${TZ:-UTC}
export TZ

# A calcite uploaded through the panel's file manager loses its execute bit.
if [ -f calcite ] && [ ! -x calcite ]; then
    chmod u+x calcite 2> /dev/null || true
fi

MODIFIED_STARTUP=$(printf '%s' "${STARTUP:-./calcite}" | sed -e 's/{{/${/g' -e 's/}}/}/g')
printf ':/home/container$ %s\n' "$MODIFIED_STARTUP"

eval "exec ${MODIFIED_STARTUP}"
