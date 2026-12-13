#!/bin/sh
# Starts Calcite in /data after writing the settings given in the environment:
#   EULA=true                          eula=true in eula.txt
#   MOTD, MAX_PLAYERS, DIFFICULTY, ...  the server.properties keys listed below
#   SERVER_PROPERTY_<KEY>=value        any server.properties key
#   CALCITE_PROPERTY_<KEY>=value       any calcite.properties key
# <KEY> is lowercased, with __ read as . and _ as -: SERVER_PROPERTY_QUERY__PORT is query.port.
# Settings from the environment are written on every start, over what the files say.
set -eu

cd /data || exit 1
if [ ! -w /data ]; then
    echo "/data isn't writable by uid $(id -u). Give the volume or folder to uid 1000, as in: chown -R 1000:1000 <folder>" >&2
    exit 1
fi

# Sets `key` to `value` in the properties file `file`, replacing the line that sets it or adding
# one. A backslash is written as \\, as java.util.Properties reads it.
set_property() {
    file=$1
    key=$2
    value=$(printf '%s' "$3" | tr '\n\r' '  ' | sed 's/\\/\\\\/g')
    tmp="$file.entrypoint-$$"
    if [ -f "$file" ]; then
        KEY="$key" VALUE="$value" awk '
            BEGIN { key = ENVIRON["KEY"]; value = ENVIRON["VALUE"]; done = 0 }
            {
                line = $0
                sub(/^[ \t]+/, "", line)
                first = substr(line, 1, 1)
                at = index(line, "=")
                if (first != "#" && first != "!" && at > 0) {
                    name = substr(line, 1, at - 1)
                    sub(/[ \t]+$/, "", name)
                    if (name == key) {
                        if (!done) print key "=" value
                        done = 1
                        next
                    }
                }
                print
            }
            END { if (!done) print key "=" value }
        ' "$file" > "$tmp"
    else
        printf '%s=%s\n' "$key" "$value" > "$tmp"
    fi
    mv -f "$tmp" "$file"
}

# The environment variable `name`'s value, if it's set.
is_set() {
    eval "[ \"\${$1+x}\" = x ]"
}
value_of() {
    eval "printf '%s' \"\${$1}\""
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
        set_property server.properties "${pair#*:}" "$(value_of "$name")"
    fi
done

# The image's version is its tag: Calcite doesn't update itself, and a restart is a container
# restart. CALCITE_PROPERTY_AUTO_UPDATE and CALCITE_PROPERTY_HOT_RESTART override these. Calcite
# writes its commented defaults only where there's no calcite.properties, so a new one says where
# they are.
if [ ! -e calcite.properties ]; then
    printf '%s\n' "# Calcite's own settings. Unset ones take their defaults, listed in https://calcitemc.com/docs/configuration" > calcite.properties
fi
set_property calcite.properties auto-update off
set_property calcite.properties hot-restart false

for name in $(env | sed -n 's/^\(\(SERVER\|CALCITE\)_PROPERTY_[A-Za-z0-9_]*\)=.*/\1/p'); do
    case "$name" in
        SERVER_PROPERTY_*) file=server.properties; suffix=${name#SERVER_PROPERTY_} ;;
        *) file=calcite.properties; suffix=${name#CALCITE_PROPERTY_} ;;
    esac
    key=$(printf '%s' "$suffix" | tr '[:upper:]' '[:lower:]' | sed 's/__/./g; s/_/-/g')
    if [ -n "$key" ]; then
        set_property "$file" "$key" "$(value_of "$name")"
    fi
done

exec /opt/calcite/calcite "$@"
