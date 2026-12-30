---
title: Testa en plugin
description: Testa en plugin på en riktig server med spelare, eller bara värden, i båda körmiljöerna och vid uppspelning.
---

# Testa en plugin

`plugins/test` i Calcites repo är ett paket för tester, och `plugins/samples/template` är en liten plugin som använder det. Ett kommando bygger pluginen som native och som WASM. Sedan körs varje test på en egen server med en egen värld och spelare på.

## Testa på en riktig server {#test-on-a-real-server}

Du behöver:

- En utcheckad kopia av Calcites repo och Calx.
- En nightly av Calcite som är nyare än 29 december 2026, eller Calcite 1.2 eller senare, uppackad med alla sina filer. Wasmtime ligger bredvid servern i arkivet.
- `wasm-ld` i din `PATH` för WASM-bygget. Det följer med `lld` på Linux och i Homebrew, och med LLVM på Windows.

Kör mallens tester:

```sh
cd plugins/samples/template
calx tests/welcome.calx --server /path/to/calcite --accept-eula
```

Med `--accept-eula` godkänner du [Minecrafts EULA](https://aka.ms/MinecraftEULA). Det behövs en gång per dator.

| Argument | Vad det gör |
| --- | --- |
| `gift` | Kör bara testerna med den här texten i namnet |
| `--native` | Testar bara native-bygget |
| `--wasm` | Testar bara WASM-bygget |
| `--server` | Calcite-servern som ska användas. Utan det används servern i variabeln `CALCITE`, eller `calcite` i din `PATH` |
| `--limit` | Hur många sekunder ett test får ta innan det avslutas och misslyckas, som standard 600 |

Kommandot avslutas med status 1 om ett test misslyckas, så det fungerar direkt i CI.

### Skriv ett test {#write-a-test}

Kopiera `plugins/samples/template` för att börja på en egen plugin. Låt `calcite` i `calx.toml` peka på `plugins/sdk` i din utcheckade kopia, och låt `calcite_test` i `tests/calx.toml` peka på `plugins/test`.

Ett test är en funktion som får ett `Game`:

```calx
import calcite_test.{Game, run_tests}

fn it_gives_one_gift(g: mut Game) {
    var bob = g.player("bob")
    bob.says("/gift")
    bob.has("bread", 3)
    bob.says("/gift")
    bob.hears("You've had your gift")
    bob.has("bread", 3)
}

fn main() {
    run_tests("..", [("gives one gift", it_gives_one_gift)])
}
```

Världen är platt med gräset på y -61, så spelarna står på y -60. Det är alltid mitt på dagen och klart väder. Inga mobbar spawnar, eld sprider sig inte och grödor växer inte om inte testet ändrar det. Spelarna är i överlevnadsläge och är inte operatörer. I kommandon heter `bob` `AI-bob`. En server har plats för 8 spelare.

| För att | Använd |
| --- | --- |
| Köra ett kommando | `g.command`, `g.command_fails`, `g.answers` |
| Låta tiden gå | `g.runs(200)` kör 200 ticks så fort det går |
| Kontrollera världen | `g.has_block`, `g.has_entities`, `g.logs` |
| Chatta och använda kommandon som spelare | `bob.says`, `bob.hears`, `bob.doesnt_hear` |
| Använda en meny | `bob.sees_menu`, `bob.clicks`, `bob.closes_menu`, `bob.sees_no_menu` |
| Kontrollera en spelare | `bob.has`, `bob.has_health`, `bob.is_at` |
| Gå och bygga | `bob.goes_to`, `bob.breaks`, `bob.holds`, `bob.uses` |
| Använda föremål och slåss | `bob.uses_item`, `bob.uses_on`, `bob.attacks` |
| Kontrollera något annat | `g.until("the shop is open", \|game\| ...)` |

En kontroll väntar tills den stämmer, i högst 100 ticks. Välj ett annat antal med `ticks`, till exempel `bob.hears("Time's up", ticks: 600)`. Alla funktioner beskrivs i `plugins/test/calcite_test.calx`.

### Filer och omstarter {#files-and-restarts}

- Filer i `tests/server/` kopieras till varje server innan den startar, till exempel `tests/server/plugins/welcome/config.toml`.
- `g.writes` skriver en fil medan servern kör. En plugin läser sina inställningar när den laddas, så anropa `g.restarts()` efteråt. Spelarna måste då gå med igen med `bob.joins()`.
- `g.restarts()` behåller världen och sparade data. Använd det för att testa vad din plugin kommer ihåg.
- `g.logs` hittar bara det som servern har skrivit sedan den senast startade.
- `data/` i själva pluginpaketet laddas bara för native-bygget. Vill du testa ett datapaket med båda lägger du dess namnrymder i `tests/server/plugins/<id>/data/`, till exempel `data/welcome/function/`.

### När ett test misslyckas {#when-a-test-fails}

Utskriften visar raden i testet, vad som väntades och vad som fanns där, steget före och vad din plugin loggade. Serverns mapp ligger kvar med sin värld och sina loggar, och den sista raden säger var den finns.

En plugin som får panik eller tar för lång tid gör att testet misslyckas, även om alla kontroller gick bra.

## Testa bara värden {#test-the-host-alone}

Resten av sidan handlar om att testa en plugin i ett program, utan server. Det är för arbete på själva Calcite och för sådant som en server inte kan visa, till exempel uppspelning.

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
