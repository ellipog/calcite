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
    echo "{ \"tag\": \"$tag\", \"minecraft\": \"26.4.1\", \"committed\": \"${4:-2000-01-01T03:00:00Z}\"${5:+, \"base\": \"$5\"} }" > "$at/nightly.json"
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
# The same list once stable releases are out. The nightly of the second is newer than 1.0.1.
release v1.0.0 0 "" 2000-01-01T12:00:00Z 2000-01-01T03:00:00Z
release v1.0.1 0 "" 2000-01-05T12:00:00Z 2000-01-01T03:00:00Z
release v1.1.0 0 "" 2000-01-07T12:00:00Z 2000-01-06T03:00:00Z
sed -i 's/"committed": "[^"]*"/"committed": "2000-01-02T03:00:00Z"/' "$work/releases/nightly-2000-01-02/nightly.json"
listed() { echo "{\"latest_version\":\"26.4.1\",\"lines\":[{\"version\":\"26.4.1\",\"tag\":\"nightly-2000-01-02\"},{\"tag\":\"26.4-2000-01-01\"}],\"releases\":[{\"version\":\"${1#v}\",\"tag\":\"$1\"},{\"version\":\"1.0.0\",\"tag\":\"v1.0.0\"}]}" > "$work/with-releases.json"; }
listed v1.0.1
export CALCITE_DOWNLOADS="file://$work/releases" CALCITE_RELEASES="file://$work/releases.json" CALCITE_LATEST="file://$work/latest.json" CALCITE_PROFILES="file://$work/profiles"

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
check "leaves nothing of its own behind" [ -z "$(find "$a" -name '.calcite-*.*')" ]
check "but the build it has" line "$a/.calcite-build" nightly-2000-01-02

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
check "and cleans up after it" [ -z "$(find "$a" -name '.calcite-*.*')" ]

# Stable releases.
refused "refuses --release while there's none" --yes --no-service --dir "$work/none" --release
check "says that there's none" said "there's no stable release yet"
echo '{ "tag": "v1.0.0" }' > "$work/latest.json"
check "takes GitHub's latest while the list names none" run --yes --no-service --dir "$work/latest" --release
check "and installs it" line "$work/latest/.calcite-build" v1.0.0
rm "$work/latest.json"
run_with() { CALCITE_RELEASES="file://$work/with-releases.json" run --yes --no-service "$@"; }
refused_with() { local what=$1; shift; if run_with "$@"; then bad "$what"; fi; ok "$what"; }
s="$work/stable"
check "installs the newest nightly once there are releases" run_with --dir "$s"
check "which it is" line "$s/.calcite-build" nightly-2000-01-02
check "goes on with nightlies" run_with --dir "$s"
check "which it does" line "$s/README.txt" "nightly-2000-01-02 README.txt"
echo update-channel=release > "$s/calcite.properties"
refused_with "doesn't go back to an older release by itself" --dir "$s"
check "says that it's older" said "Calcite 1.0.1 is older than nightly-2000-01-02"
check "and leaves the program" line "$s/README.txt" "nightly-2000-01-02 README.txt"
check "installs the older release when it's asked for" run_with --dir "$s" --release
check "and says it's older" said "Calcite 1.0.1 is older than nightly-2000-01-02"
check "with its number for a name" said "Installed Calcite 1.0.1 in $s"
check "installs the release" line "$s/README.txt" "v1.0.1 README.txt"
rm "$s/calcite.properties"
listed v1.0.0
refused_with "doesn't go back to an older stable release by itself" --dir "$s"
check "says that one's older too" said "Calcite 1.0.0 is older than 1.0.1"
check "installs an older release by its number" run_with --dir "$s" --build 1.0.0
check "and says it's older" said "Calcite 1.0.0 is older than 1.0.1"
listed v1.0.1
check "says nothing of a newer one" run_with --dir "$s"
if grep -q "older than" "$work/log"; then bad "a newer release isn't older"; fi
# What isn't known may be older: the server's nightly is gone, or a release says nothing.
echo nightly-2000-01-02 > "$s/.calcite-build"
check "names a release older than the server's nightly" run_with --dir "$s" --build v1.0.1
check "and says it's older" said "Calcite 1.0.1 is older than nightly-2000-01-02"
printf 'update-channel : nightly\nupdate-channel = release \r\n' > "$s/calcite.properties"
for gone in nightly-2000-01-02 v1.0.1; do
    echo nightly-2000-01-02 > "$s/.calcite-build"
    mv "$work/releases/$gone/nightly.json" "$work/kept.json"
    refused_with "doesn't take a release that may be older, without $gone's time" --dir "$s"
    check "says that it may be" said "Calcite 1.0.1 may be older than nightly-2000-01-02"
    mv "$work/kept.json" "$work/releases/$gone/nightly.json"
done
echo nightly-1999-12-31 > "$s/.calcite-build"
check "takes one from after the day of a nightly that's gone" run_with --dir "$s"
if grep -q "older than" "$work/log"; then bad "it isn't older"; fi
refused "refuses both kinds at once" --yes --no-service --dir "$s" --release --nightly
check "says to pick one" said "pick one of --release and --nightly"
rm "$s/calcite.properties"
listed v1.1.0
check "updates a release to the next one" run_with --dir "$s"
check "which it has then" line "$s/.calcite-build" v1.1.0
echo update-channel=release > "$s/calcite.properties"
check "takes --nightly" run_with --dir "$s" --nightly
check "installs the nightly" line "$s/README.txt" "nightly-2000-01-02 README.txt"
check "and says what the server's own updates go by" said "update channel nightly"
check "goes to a newer release by its setting" run_with --dir "$s"
check "installs that release" line "$s/README.txt" "v1.1.0 README.txt"
check "takes a release by its number" run_with --dir "$s" --build 1.0.0
check "installs that one" line "$s/README.txt" "v1.0.0 README.txt"
refused_with "refuses a release that isn't there" --dir "$s" --build 9.9.9
refused_with "refuses half a number" --dir "$s" --build v1.0
"$s/manage" uninstall < /dev/null > "$work/log" || bad "uninstalls a release"
check "takes the build's name with the program" [ ! -e "$s/.calcite-build" ]

# install-stable.sh, made from the same file as site/src/lib/install.ts makes it.
sed 's/^DEFAULT_CHANNEL=""$/DEFAULT_CHANNEL=release/' "$install" > "$work/install-stable.sh"
check "the stable script has one other line" [ "$(diff "$install" "$work/install-stable.sh" | grep -c '^>')" = 1 ]
nightly=$install
install="$work/install-stable.sh"
t="$work/from-stable"
check "the stable script installs without an option" run_with --dir "$t"
check "the newest stable release" line "$t/.calcite-build" v1.1.0
check "takes --release too" run_with --dir "$t" --release
check "takes --nightly" run_with --dir "$t" --nightly
check "and installs the nightly" line "$t/.calcite-build" nightly-2000-01-02
check "takes --build" run_with --dir "$t" --build 1.0.0
check "and installs that build" line "$t/.calcite-build" v1.0.0
refused_with "still refuses both kinds at once" --dir "$t" --release --nightly
install=$nightly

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

# The question about builds, which is only asked once there's a stable release.
check "asks nothing about builds while there's no release" [ "$(grep -c 'Which builds should it run' "$work/typed")" = 0 ]
for pick in '' stable; do
    q="$work/asked-${pick:-nightly}"
    answers "$q" odd "$pick" '' '' n n n n |
        CALCITE_RELEASES="file://$work/with-releases.json" script -qec "sh -s -- --no-service < '$install'" "$work/typed" > "$work/log" 2>&1 || bad "asks which builds to run"
    check "asks which builds to run" said "A stable one, now 1.1.0,"
    check "and again after another word" said "Please type one of: nightly stable"
done
check "Enter is the nightly" line "$work/asked-nightly/.calcite-build" nightly-2000-01-02
check "and stable the release" line "$work/asked-stable/.calcite-build" v1.1.0
check "which isn't said to have a nightly's bugs" [ "$(grep -c 'Nightly builds can have bugs' "$work/typed")" = 0 ]
# Through a pipe, as `curl ... install-stable.sh | sh` runs it.
answers "$work/piped-stable" '' '' n n n n |
    CALCITE_RELEASES="file://$work/with-releases.json" script -qec "cat '$work/install-stable.sh' | sh -s -- --no-service" "$work/typed" > "$work/log" 2>&1 || bad "the stable script installs through a pipe"
check "the stable script installs the release through a pipe" line "$work/piped-stable/.calcite-build" v1.1.0
check "without asking about builds" [ "$(grep -c 'Which builds should it run' "$work/typed")" = 0 ]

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
