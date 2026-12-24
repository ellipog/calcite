---
title: Test en plugin
description: Sjekk varsler og logger fra pluginen. Test deretter hvordan den oppfører seg i begge kjøremiljøene og ved avspilling.
---

# Test en plugin

Begynn med [Din første native Calx-plugin](first-plugin.md). Bruk den midlertidige mappen og testprogrammet `src/try_hello.calx` derfra. Hold deg unna `plugins`-mappen på en server i drift.

En verdensgenerator kan også [tegnes og sjekkes](../guide/maps.md#check-a-generator) uten et testprogram.

## Sjekk varsler og logger {#check-notices-and-logs}

Kall `PluginHost.start` med innstillingene til testpluginen. Hent varslene rett etter oppstart og etter hvert kall du tester. La testen feile ved `Notice.Refused` eller `Notice.Faulted`. Sjekk at `Notice.Loaded` oppgir forventet plugin og versjon, og at `Notice.Log` har forventet plugin-ID og melding. For `hello` skal du få `0.1.0` og `Hello from Calx!`. Sammenlign disse feltene i stedet for den formaterte konsollinjen eller et tidsstempel. Slå av hosten til slutt.

En [live-instans](live-instance.md#testing) trenger en server med verdener, så test den med kommandoer på en testserver.

## Opptak og avspilling {#record-and-replay}

Start hosten med `PluginHost.before_packs_with_inputs` og en `Link` som tar opp. Send de samme inndataene til en ny host med en `Link` for avspilling laget fra opptaket. Kontroller resultatene og varslene på nytt, og sjekk at avspillingen har brukt opp de registrerte avgjørelsene. Avhenger oppførselen av et tidsavbrudd, sender du inn en klokke i stedet for å vente på at maskinen skal bli treg.

## Kjør samme test i begge kjøremiljøene {#run-the-same-test-in-both-runtimes}

Kjør testen av klokkeavspilling fra rotmappen i den utsjekkede Calcite-kopien. Testprogrammet bygger testpluginene for native og WASM hver for seg og bruker én underprosess per kjøremiljø. Da kan Windows frigjøre det native biblioteket før opprydding.

Hent først serverens fastsatte vanilla-JAR.

```sh
calx oracle/fetch.calx
calx src/test/plugin_clock_replay.calx
```

Legg `wasm-ld` i `PATH` og gjør Wasmtime tilgjengelig som beskrevet i [Bygg en WASM-plugin](wasm.md). Kontroller at begge kjøremiljøene faktisk ble testet. Du skal se `native ok` og `wasm ok` uten melding om at Wasmtime ble hoppet over. Eksempelet i `src/test/plugin_clock_replay.calx` viser hvordan du sjekker hvilken plugin som ble lastet, kjører kallene og sammenligner avgjørelsene fra opptak og avspilling.
