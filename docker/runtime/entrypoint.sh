#!/bin/bash
# Starts the egg's startup command in the server's folder, as Pterodactyl and Pelican expect.
#
# STARTUP is split into words at spaces, tabs and newlines, and each {{NAME}} in a word becomes
# the value of the environment variable NAME. Nothing is run through a shell: there is no eval,
# quoting, globbing or $(...), and a value stays one piece of its word whatever it holds, so a
# panel variable can never become code. (The panels' own images eval the command; Calcite's
# startup is ./calcite, which needs none of that.) The command replaces this shell, so the server
# gets the panel's signals and its stdin directly.
#
# This script's own variables start with _ep_, so a {{NAME}} only ever reads the environment.
set -euo pipefail
cd /home/container

TZ=${TZ:-UTC}
export TZ

# A calcite uploaded through the panel's file manager loses its execute bit.
if [ -f calcite ] && [ ! -x calcite ]; then
    chmod u+x calcite 2> /dev/null || true
fi

# Sets _ep_word to $1 with each {{NAME}} replaced, left to right. A value put in is never looked
# at again, and anything between {{ and }} that isn't a variable's name stays as it is.
_ep_expand() {
    local _ep_rest="$1" _ep_out="" _ep_before _ep_after _ep_name
    while [[ "$_ep_rest" == *"{{"*"}}"* ]]; do
        _ep_before=${_ep_rest%%"{{"*}
        _ep_after=${_ep_rest#*"{{"}
        _ep_name=${_ep_after%%"}}"*}
        if [[ "$_ep_name" =~ ^[A-Za-z_][A-Za-z0-9_]*$ && "$_ep_name" != _ep_* ]]; then
            _ep_out+="$_ep_before${!_ep_name-}"
            _ep_rest=${_ep_after#*"}}"}
        else
            _ep_out+="$_ep_before{{"
            _ep_rest=$_ep_after
        fi
    done
    _ep_word="$_ep_out$_ep_rest"
}

_ep_template=${STARTUP:-./calcite}
_ep_words=()
read -r -a _ep_words -d '' <<< "$_ep_template" || true
if [ "${#_ep_words[@]}" -eq 0 ]; then
    echo "STARTUP is empty." >&2
    exit 1
fi

_ep_args=()
_ep_word=""
for _ep_each in "${_ep_words[@]}"; do
    _ep_expand "$_ep_each"
    _ep_args+=("$_ep_word")
done

# The command as the egg wrote it, before any values go in.
printf ':/home/container$ %s\n' "$_ep_template"

exec "${_ep_args[@]}"
