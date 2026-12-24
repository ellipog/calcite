---
title: Testa en plugin
description: Kontrollera en plugins notiser och loggar, och testa sedan dess beteende i båda körmiljöerna och vid uppspelning.
---

# Testa en plugin

Börja med [Din första native Calx-plugin](first-plugin.md). Använd dess tillfälliga katalog och körprogrammet `src/try_hello.calx`, inte `plugins`-katalogen på en server som används.

En världsgenerator kan också [ritas och kontrolleras](../guide/maps.md#check-a-generator) utan ett testprogram.

## Kontrollera notiser och loggar {#check-notices-and-logs}

Anropa `PluginHost.start` med testpluginens inställningar. Hämta notiser direkt efter starten och efter varje anrop du testar. Misslyckas vid `Notice.Refused` eller `Notice.Faulted`. Kontrollera att `Notice.Loaded` namnger den förväntade pluginen och versionen, och att `Notice.Log` har det förväntade plugin-id:t och meddelandet. För `hello`, förvänta dig `0.1.0` och `Hello from Calx!`. Jämför de fälten, inte konsolens formaterade rad eller en tidsstämpel. Stäng av värden i slutet.

En [liveinstans](live-instance.md#testing) behöver en server med världar, så testa den med kommandon på en testserver.

## Spela in och spela upp {#record-and-replay}

För ett uppspelningstest, starta värden med `PluginHost.before_packs_with_inputs` och en inspelande `Link`. Driv samma indata på en ny värd med en uppspelande `Link` byggd från den inspelningen. Kontrollera resultaten och notiserna igen, och kontrollera att uppspelningen förbrukade de inspelade besluten. Om beteendet beror på en tidsgräns, injicera en klocka i stället för att vänta på att maskinen ska vara långsam.

## Kör samma test i båda körmiljöerna {#run-the-same-test-in-both-runtimes}

Kör klockans uppspelningstest från roten av den utcheckade Calcite. Körprogrammet bygger native- och WASM-fixturerna separat och använder en barnprocess per körmiljö, så att Windows kan släppa det native biblioteket före städningen.

Hämta först den låsta vanilla-serverns jar.

```sh
calx oracle/fetch.calx
calx src/test/plugin_clock_replay.calx
```

Lägg `wasm-ld` i `PATH` och gör Wasmtime tillgängligt som beskrivs i [Bygga en WASM-plugin](wasm.md). Kontrollera att testet faktiskt körde båda körmiljöerna: leta efter `native ok` och `wasm ok`, utan något meddelande om att Wasmtime hoppades över. Fixturen i `src/test/plugin_clock_replay.calx` visar hur man kontrollerar vilken plugin som laddades, driver dess anrop och jämför dess inspelade och uppspelade utslag.
