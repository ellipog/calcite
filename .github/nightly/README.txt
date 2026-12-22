Calcite nightly for Minecraft MINECRAFT, DATE

A Minecraft: Java Edition server written from scratch in Calx (https://calcitemc.com).
Built from https://github.com/ellipog/calcite/commit/COMMIT
with Calx CALXVERSION, https://github.com/ellipog/calx/commit/CALX

This is a development build: the newest commit on BRANCH whose tests passed, and tested no further.
Back up a world before you open it with this build.

CPU_NOTICE

On Linux (x86-64 and ARM64) it needs libcurl (libcurl.so.4) and CA certificates, for its HTTPS
requests to Mojang. Most systems have them; on a minimal Debian or Ubuntu, apt install libcurl4t64
ca-certificates (libcurl4 before Ubuntu 24.04 and Debian 13).

On macOS (Apple Silicon) the build is signed ad hoc. If you downloaded it in a browser, clear
quarantine before starting it: xattr -dr com.apple.quarantine .

To run it, start the server in the folder you want its files in:

    Windows:  start.cmd
    Linux:    ./calcite
    macOS:    ./calcite

On Windows, point your service or panel at start.cmd (or run it with cmd.exe /c).
It can restore calcite.exe if an update is interrupted. Keep it beside calcite.exe.

On Windows, start.cmd asks a few questions the first time: the server's name, who may join, and
whether you agree to Minecraft's EULA (https://aka.ms/MinecraftEULA). It shows the address to join
with and starts the server. With arguments or no keyboard, as in a service, it asks nothing.
To remove Calcite, open uninstall.cmd. It asks before it deletes a world.

Elsewhere the first start writes server.properties and eula.txt and stops, as vanilla does. Set
eula=true in eula.txt to agree to Minecraft's EULA, and start it again. Then
it writes calcite.properties, and reads vanilla's data from Minecraft's client jar: from the game
if a launcher has installed it, or else by downloading the part of the jar that holds it from
Mojang. white-list in server.properties says whether only the players on whitelist.json may join.
The guide: https://calcitemc.com/docs/start

Calcite is open source under the MIT License, in LICENSE, with NOTICE. WASMTIME_NOTICE

Calcite contains no Mojang code or assets. Not an official Minecraft product. Not approved by or
associated with Mojang or Microsoft.
