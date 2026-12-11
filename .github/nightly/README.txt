Calcite nightly for Minecraft MINECRAFT, DATE

A Minecraft: Java Edition server written from scratch in Calx (https://calcitemc.com).
Built from https://github.com/ellipog/calcite/commit/COMMIT
with Calx CALXVERSION, https://github.com/ellipog/calx/commit/CALX

This is a development build: the newest commit on BRANCH whose tests passed, and tested no further.
Back up a world before you open it with this build.

On Linux (x86-64 and ARM64) it needs libcurl (libcurl.so.4) and CA certificates, for its HTTPS
requests to Mojang. Most systems have them; on a minimal Debian or Ubuntu, apt install libcurl4t64
ca-certificates (libcurl4 before Ubuntu 24.04 and Debian 13).

On macOS (Apple Silicon) the build is signed ad hoc. If you downloaded it in a browser, clear
quarantine before starting it: xattr -dr com.apple.quarantine .

To run it, start the server in the folder you want its files in:

    Windows:  calcite.exe
    Linux:    ./calcite
    macOS:    ./calcite

The first time, it writes server.properties and eula.txt and stops, as vanilla does. Set eula=true
in eula.txt to agree to Minecraft's EULA (https://aka.ms/MinecraftEULA), and start it again. Then
it writes calcite.properties, and reads vanilla's data from Minecraft's client jar: from the game
if a launcher has installed it, or else by downloading the part of the jar that holds it from
Mojang. The whitelist is on, as vanilla's is by default. The guide: https://calcitemc.com/docs/start

Calcite is open source under the MIT License, in LICENSE, with NOTICE. The Wasmtime library
beside it, which WASM plugins run on, is under the Apache License 2.0, in THIRD_PARTY.txt.

Calcite contains no Mojang code or assets. Not an official Minecraft product. Not approved by or
associated with Mojang or Microsoft.
