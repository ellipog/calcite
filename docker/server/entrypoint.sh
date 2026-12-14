#!/bin/sh
# Starts Calcite in /data after writing the settings given in the environment:
#   EULA=true                          eula=true in eula.txt
#   MOTD, MAX_PLAYERS, DIFFICULTY, ...  the server.properties keys listed below
#   SERVER_PROPERTY_<KEY>=value        any server.properties key
#   CALCITE_PROPERTY_<KEY>=value       any calcite.properties key
# <KEY> is lowercased, with __ read as . and _ as -: SERVER_PROPERTY_QUERY__PORT is query.port.
# Settings from the environment are written on every start, over what the files say, and
# SERVER_PROPERTY_<KEY> after the named variables, so SERVER_PROPERTY_SERVER_PORT wins over
# SERVER_PORT.
#
# Names and values are read with awk's ENVIRON, never by parsing `env` or with eval, so a value
# holding a newline can't pass for another variable.
set -eu

cd /data || exit 1
if [ ! -w /data ]; then
    echo "/data isn't writable by uid $(id -u). Give the volume or folder to uid 1000, as in: chown -R 1000:1000 <folder>" >&2
    exit 1
fi

# Whether the environment variable named $1 is set, empty or not.
is_set() {
    NAME="$1" awk 'BEGIN { exit !(ENVIRON["NAME"] in ENVIRON) }'
}

# Writes `key=value` into the properties file `file`, from the environment variable named
# `name`, in place of the lines that set `key`, or at the end. With `only_new`, a file that
# already sets `key` is left alone. A line sets `key` as java.util.Properties reads it: after
# any leading white space, the key ends at the first `=`, `:`, space, tab or form feed, so
# `key=v`, `key: v` and `key v` all count, and a line ending in an odd number of backslashes
# goes on in the next. The value is escaped as java.util.Properties reads it: a backslash as
# \\, a line break as \n or \r, and leading white space as "\ " or \t, so the value is one
# line and keeps its spaces.
set_property() {
    file=$1
    key=$2
    name=$3
    only_new=${4:-}
    tmp="$file.entrypoint-$$"
    touch "$file"
    KEY="$key" NAME="$name" ONLY_NEW="$only_new" awk '
        function escaped(s,    out, i, c) {
            out = ""
            for (i = 1; i <= length(s); i++) {
                c = substr(s, i, 1)
                if (c == "\\") out = out "\\\\"
                else if (c == "\n") out = out "\\n"
                else if (c == "\r") out = out "\\r"
                else if (out == "" && c == " ") out = out "\\ "
                else if (out == "" && c == "\t") out = out "\\t"
                else if (out == "" && c == "\f") out = out "\\f"
                else out = out c
            }
            return out
        }
        function goes_on(s) {
            return match(s, /\\+$/) && RLENGTH % 2 == 1
        }
        BEGIN {
            key = ENVIRON["KEY"]
            line_out = key "=" escaped(ENVIRON[ENVIRON["NAME"]])
            only_new = ENVIRON["ONLY_NEW"] != ""
            found = 0
            continued = 0
            dropping = 0
        }
        {
            # A line that goes on from the one before belongs to that line, not a key of its own.
            if (continued) {
                continued = goes_on($0)
                if (!dropping) print
                next
            }
            dropping = 0
            line = $0
            sub(/^[ \t\f]+/, "", line)
            first = substr(line, 1, 1)
            if (line == "" || first == "#" || first == "!") { print; next }
            continued = goes_on(line)
            at = match(line, /[=: \t\f]/)
            name = at > 0 ? substr(line, 1, at - 1) : line
            if (name == key) {
                if (only_new) { print; found = 1; next }
                if (!found) print line_out
                found = 1
                dropping = 1
                next
            }
            print
        }
        END { if (!found) print line_out }
    ' "$file" > "$tmp"
    mv -f "$tmp" "$file"
}

case "${EULA:-}" in
    [Tt][Rr][Uu][Ee])
        printf '%s\n' "# Agreed to through the EULA environment variable: https://aka.ms/MinecraftEULA" "eula=true" > eula.txt
        ;;
esac

for pair in \
    MOTD:motd \
    MAX_PLAYERS:max-players \
    DIFFICULTY:difficulty \
    GAMEMODE:gamemode \
    ONLINE_MODE:online-mode \
    LEVEL_NAME:level-name \
    LEVEL_SEED:level-seed \
    VIEW_DISTANCE:view-distance \
    SIMULATION_DISTANCE:simulation-distance \
    SERVER_PORT:server-port
do
    name=${pair%%:*}
    if is_set "$name"; then
        set_property server.properties "${pair#*:}" "$name"
    fi
done

# The image's version is its tag, and its program is root's, so Calcite can't update itself:
# auto-update starts off, where calcite.properties doesn't set it. Hot restarts keep Calcite's
# default (on): `restart` starts the same program again, or the one restart-binary names.
# Calcite writes its commented defaults only where there's no calcite.properties, so a new one
# says where they are.
if [ ! -e calcite.properties ]; then
    printf '%s\n' "# Calcite's own settings. Unset ones take their defaults, listed in https://calcitemc.com/docs/configuration" > calcite.properties
fi
OFF=off
export OFF
set_property calcite.properties auto-update OFF only-new

# SERVER_PROPERTY_* and CALCITE_PROPERTY_* names, one a line. A name can't hold a line break.
awk 'BEGIN { for (n in ENVIRON) if (n ~ /^(SERVER|CALCITE)_PROPERTY_[A-Z0-9][A-Z0-9_]*$/) print n }' | sort |
while IFS= read -r name; do
    case "$name" in
        SERVER_PROPERTY_*) file=server.properties; suffix=${name#SERVER_PROPERTY_} ;;
        *) file=calcite.properties; suffix=${name#CALCITE_PROPERTY_} ;;
    esac
    key=$(printf '%s' "$suffix" | tr '[:upper:]' '[:lower:]' | sed 's/__/./g; s/_/-/g')
    case "$key" in
        *[!a-z0-9.-]* | '' | -* | .*) echo "Skipping $name: not a property name" >&2 ;;
        *) set_property "$file" "$key" "$name" ;;
    esac
done

exec /opt/calcite/calcite "$@"
