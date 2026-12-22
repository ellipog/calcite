#!/bin/bash
# Checks site/install/install.sh against made-up releases, as a normal user and without systemd.
# The questions are answered on a terminal of their own, made by util-linux's `script`.
#
#     bash site/install/test/install.sh
set -euo pipefail
install="$(cd "$(dirname "$0")/.." && pwd)/install.sh"
work=$(mktemp -d)
ports=""
trap '[ -z "$ports" ] || kill "$ports"; rm -rf "$work"' EXIT
export HOME="$work/home" TERM=dumb
mkdir "$HOME"

ok() { echo "ok  $1"; }
bad() { echo "FAILED: $1"; cat "$work/log"; exit 1; }
check() { local what=$1; shift; if "$@"; then ok "$what"; else bad "$what"; fi; }
said() { grep -qF -- "$1" "$work/log"; }
line() { grep -qxF -- "$2" "$1"; }

# A made-up server: --help works, and it says what's typed until `stop`.
case "$(uname -m)" in x86_64) assets=(calcite-linux-x64 calcite-linux-x64-v2) ;; *) assets=(calcite-linux-arm64) ;; esac
release() {
    local tag=$1 tree="$work/tree-$1/calcite" at="$work/releases/$1" a f
    mkdir -p "$tree" "$at"
    cat > "$tree/calcite" << 'END'
#!/bin/sh
if [ "${1:-}" = --help ]; then exit HELP; fi
echo "fake server is up"
while IFS= read -r l; do echo "ran: $l"; if [ "$l" = stop ]; then exit 0; fi; done
END
    sed -i "s/HELP/${2:-0}/" "$tree/calcite"
    chmod +x "$tree/calcite"
    for f in libwasmtime.so LICENSE NOTICE README.txt THIRD_PARTY.txt; do echo "$tag $f" > "$tree/$f"; done
    echo 'motd=from the archive' > "$tree/server.properties"
    if [ "${3:-}" = link ]; then ln -sf /etc/passwd "$tree/NOTICE"; fi
    for a in "${assets[@]}"; do tar -czf "$at/$a.tar.gz" -C "$work/tree-$tag" calcite; done
    (cd "$at" && sha256sum ./*.tar.gz | sed 's|\./||' > SHA256SUMS)
    echo '{ "minecraft": "26.4.1" }' > "$at/nightly.json"
}
release nightly-2000-01-01
release nightly-2000-01-02
release nightly-2000-01-03
sed -i 's/^......../00000000/' "$work/releases/nightly-2000-01-03/SHA256SUMS"
release nightly-2000-01-04 1
release nightly-2000-01-05 0 link
echo '{"latest_version":"26.4.1","lines":[{"version":"26.4.1","tag":"nightly-2000-01-02"},{"tag":"26.4-2000-01-01"}]}' > "$work/releases.json"
mkdir "$work/profiles"
printf '{\n  "id" : "069a79f444e94726a5befca90e38aaf5",\n  "name" : "Steve"\n}' > "$work/profiles/steve"
echo '{"name":"Alex_1","id":"169a79f444e94726a5befca90e38aaf5"}' > "$work/profiles/Alex_1"
export CALCITE_DOWNLOADS="file://$work/releases" CALCITE_RELEASES="file://$work/releases.json" CALCITE_PROFILES="file://$work/profiles"

# As `curl ... | sh -s --` runs it.
run() { sh -s -- "$@" < "$install" > "$work/log" 2>&1; }
refused() { local what=$1; shift; if run "$@"; then bad "$what"; fi; ok "$what"; }
prints() { (cd "$1" && find . -type f -exec sha256sum {} + | sort -k 2); }

a="$work/server"
check "installs without questions" run --yes --no-service --dir "$a" --build nightly-2000-01-01 --set max-players=8 --set 'motd=C:\ & hi' --op steve --allow Alex_1 --allow Nobody
check "puts the program in" line "$a/README.txt" "nightly-2000-01-01 README.txt"
check "writes a setting" line "$a/server.properties" max-players=8
check "escapes a backslash" line "$a/server.properties" 'motd=C:\\ & hi'
check "turns the whitelist on" line "$a/server.properties" white-list=true
check "writes the accounts' own names" grep -qF '"uuid": "069a79f4-44e9-4726-a5be-fca90e38aaf5", "name": "Steve"' "$a/whitelist.json"
check "lists the friend" grep -qF Alex_1 "$a/whitelist.json"
check "makes only the admin an op" [ "$(grep -c uuid "$a/ops.json")" = 1 ]
if command -v python3 > /dev/null; then check "both lists are JSON" python3 -c "import json,sys; [json.load(open(f)) for f in sys.argv[1:]]" "$a/whitelist.json" "$a/ops.json"; fi
check "says who it couldn't look up" said "Couldn't look up Nobody"
check "doesn't agree to the EULA by itself" line "$a/eula.txt" eula=false
check "says so" said "won't start until you agree"

mkdir "$a/world"; echo precious > "$a/world/level.dat"; echo motd=mine > "$a/server.properties"
check "updates to the newest build" run --yes --no-service --dir "$a" --set motd=other --accept-eula
check "replaces the program" line "$a/README.txt" "nightly-2000-01-02 README.txt"
check "leaves the settings" [ "$(cat "$a/server.properties")" = motd=mine ]
check "leaves the world" [ "$(cat "$a/world/level.dat")" = precious ]
check "takes --accept-eula" line "$a/eula.txt" eula=true
check "takes a folder with /. after it" run --yes --no-service --dir "$a/.//"
check "as the folder itself" line "$a/manage" "DIR='$a'"
check "leaves nothing of its own behind" [ -z "$(find "$a" -name '.calcite-*')" ]

before=$(prints "$a")
refused "refuses a bad checksum" --yes --no-service --dir "$a" --build nightly-2000-01-03
check "says why" said "doesn't match its checksum"
refused "refuses a program that doesn't run" --yes --no-service --dir "$a" --build nightly-2000-01-04
refused "refuses a link in the archive" --yes --no-service --dir "$a" --build nightly-2000-01-05
refused "refuses a build that isn't a tag" --yes --no-service --dir "$a" --build ../../x
refused "refuses a build that isn't there" --yes --no-service --dir "$a" --build nightly-1999-01-01
check "and none of them changed a file" [ "$(prints "$a")" = "$before" ]
mkdir "$work/other"; echo x > "$work/other/file"
refused "refuses a folder with someone's files" --yes --no-service --dir "$work/other"
refused "refuses a path that could break a unit" --yes --no-service --dir "$work/a b"
refused "refuses a setting without a value" --yes --no-service --dir "$work/none" --set nonsense
refused "refuses a setting with another line in it" --yes --no-service --dir "$work/none" --set "$(printf 'motd=hi\rwhite-list=false')"
for port in 0 08 65536; do refused "refuses port $port" --yes --no-service --dir "$work/none" --set "server-port=$port"; done
refused "refuses a build with another line in it" --yes --no-service --dir "$work/none" --build "$(printf 'nightly-2000-01-01\n../x')"
refused "refuses an unknown option" --yes --wat
check "makes no folder then" [ ! -e "$work/none" ]

# A move that fails partway puts every old file back.
mkdir "$work/bin"
cat > "$work/bin/mv" << 'END'
#!/bin/sh
case "$1" in */.calcite-new.*/NOTICE) echo "mv: made to fail" >&2; exit 1 ;; esac
exec /bin/mv "$@"
END
chmod +x "$work/bin/mv"
if PATH="$work/bin:$PATH" run --yes --no-service --dir "$a" --build nightly-2000-01-01; then bad "a failed move is an error"; fi
check "puts the old program back when a move fails" [ "$(prints "$a")" = "$before" ]
check "and cleans up after it" [ -z "$(find "$a" -name '.calcite-*')" ]

# A download that stopped partway runs nothing.
head -c 15000 "$install" > "$work/partial.sh"
sh "$work/partial.sh" --yes --dir "$work/none" > "$work/log" 2>&1 || true
check "half a script does nothing" [ ! -e "$work/none" ]

# The questions, on a terminal.
b="$work/asked"
answers() { for l in "$@"; do sleep 0.4; printf '%s\n' "$l"; done; sleep 1; }
answers /etc 'a b' "$work/other" "$b" 'Test server' 'bad name!' steve '' Alex_1 yes y nope creative '' 5000 4 flat -12 '' 25999 y y 'say hello' stop |
    script -qec "sh -s -- --no-service < '$install'" "$work/typed" > "$work/log" 2>&1 || bad "answers on a terminal install a server"
for l in 'motd=Test server' white-list=true gamemode=creative difficulty=easy max-players=4 level-type=minecraft:flat level-seed=-12 view-distance=10 server-port=25999; do
    check "the answers wrote $l" line "$b/server.properties" "$l"
done
check "and the updates while nobody is online" line "$b/calcite.properties" auto-update-when=empty
check "and the agreement" line "$b/eula.txt" eula=true
check "and started it on the terminal" said "ran: say hello"
check "offers the folder it would take" said "press Enter for $HOME/calcite"
check "asks again after a system folder" said '"/etc" is a system folder'
check "and after a folder with someone's files" said "$work/other already has files"
check "says it's installed" said "=== Your server is installed ==="
check "and when it has stopped" said "The server has stopped. To start it again: $b/manage start"

# Another server on Minecraft's port, and one on the port after it.
if command -v python3 > /dev/null; then
    python3 -c '
import socket, time
kept = [socket.socket(), socket.socket(socket.AF_INET6)]
for s, a in zip(kept, (("127.0.0.1", 25565), ("::", 25566))): s.bind(a); s.listen()
print("up", flush=True); time.sleep(600)' > "$work/ports" 2>&1 &
    ports=$!
    until grep -q . "$work/ports"; do sleep 0.1; done
    check "installs beside another server" run --yes --no-service --dir "$work/second" --accept-eula
    check "on the next free port" line "$work/second/server.properties" server-port=25567
    check "and says so" said "Port 25565 is already in use on this machine, so this server gets 25567"
    check "with the port in the address" said "localhost:25567"
    refused "refuses a port that was asked for and is taken" --yes --no-service --dir "$work/none" --set server-port=25566
    check "and names a free one" said "Port 25567 is free"
    answers "$work/third" '' '' n n n 25566 25570 y y stop |
        script -qec "sh -s -- --no-service < '$install'" "$work/typed" > "$work/log" 2>&1 || bad "asks for a port when the usual one is taken"
    check "asks for a port when the usual one is taken" line "$work/third/server.properties" server-port=25570
    check "and again when that's taken too" said "Port 25566 is already in use too"
    kill "$ports"
    ports=""
fi

"$a/manage" uninstall < /dev/null > "$work/log" || bad "uninstalls"
check "and leaves the world and settings" [ "$(cd "$a" && echo *)" = "calcite.properties eula.txt ops.json server.properties whitelist.json world" ]
touch "$a/calcite.properties" # as a server that has run leaves
check "takes the folder back after an uninstall" run --yes --dir "$a"
check "with the settings it left" [ "$(cat "$a/server.properties")" = motd=mine ]
# Uninstalling on a terminal asks about the world, and only the word delete takes it.
mkdir "$work/elsewhere"; echo precious > "$work/elsewhere/file"
ln -s "$work/elsewhere" "$a/linked"
uninstall_with() { { sleep 1; echo "$1"; sleep 1; } | script -qec "'$a/manage' uninstall" /dev/null > "$work/log" 2>&1; }
uninstall_with y
check "keeps the world for any other answer" [ -e "$a/world" ]
check "and says so" said "Kept your world, settings and plugins"
check "installs over it again" run --yes --dir "$a"
uninstall_with delete
check "deletes it all when asked to" [ ! -e "$a" ]
check "but nothing a link in it points to" [ "$(cat "$work/elsewhere/file")" = precious ]

mkdir "$work/taken"; touch "$work/taken/calcite.properties"; echo mine > "$work/taken/manage"
refused "refuses to replace a manage that isn't its own" --yes --dir "$work/taken"
echo "All passed."
