---
title: Test en plugin
description: Test en plugin på en ekte server med spillere, eller bare hosten, i begge kjøremiljøene og ved avspilling.
---

# Test en plugin

`plugins/test` i Calcite-repoet er en pakke for tester, og `plugins/samples/template` er en liten plugin som bruker den. Én kommando bygger pluginen som native og WASM. Deretter kjøres hver test på en egen server med en egen verden og spillere på.

## Test på en ekte server {#test-on-a-real-server}

Du trenger:

- En utsjekket kopi av Calcite-repoet og Calx.
- En nightly av Calcite som er nyere enn 29. desember 2026, eller Calcite 1.2 eller nyere, pakket ut med alle filene. Wasmtime ligger ved siden av serveren i arkivet.
- `wasm-ld` i `PATH` for WASM-bygget. Den følger med `lld` på Linux og i Homebrew, og med LLVM på Windows.

Kjør testene til malen:

```sh
cd plugins/samples/template
calx tests/welcome.calx --server /path/to/calcite --accept-eula
```

Med `--accept-eula` godtar du [EULA-en til Minecraft](https://aka.ms/MinecraftEULA). Det trengs én gang per maskin.

| Argument | Hva det gjør |
| --- | --- |
| `gift` | Kjører bare testene med denne teksten i navnet |
| `--native` | Tester bare native-bygget |
| `--wasm` | Tester bare WASM-bygget |
| `--server` | Calcite-serveren som skal brukes. Uten dette brukes serveren i variabelen `CALCITE`, eller `calcite` i `PATH` |
| `--limit` | Hvor mange sekunder en test kan ta før den avsluttes og feiler, som standard 600 |

Kommandoen avslutter med status 1 hvis en test feiler, så den kan brukes direkte i CI.

### Skriv en test {#write-a-test}

Kopier `plugins/samples/template` for å begynne på din egen plugin. La `calcite` i `calx.toml` peke på `plugins/sdk` i den utsjekkede kopien, og la `calcite_test` i `tests/calx.toml` peke på `plugins/test`.

En test er en funksjon som får et `Game`:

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

Verdenen er flat med gresset på y -61, så spillerne står på y -60. Det er alltid midt på dagen og klart vær. Ingen mobs spawner, ild sprer seg ikke og avlinger vokser ikke, med mindre testen endrer på det. Spillerne er i overlevelsesmodus og er ikke operatører. I kommandoer heter `bob` `AI-bob`. En server har plass til 8 spillere.

| For å | Bruk |
| --- | --- |
| Kjøre en kommando | `g.command`, `g.command_fails`, `g.answers` |
| La tiden gå | `g.runs(200)` kjører 200 ticks så fort som mulig |
| Sjekke verdenen | `g.has_block`, `g.has_entities`, `g.logs` |
| Chatte og bruke kommandoer som spiller | `bob.says`, `bob.hears`, `bob.doesnt_hear` |
| Bruke en meny | `bob.sees_menu`, `bob.clicks`, `bob.closes_menu`, `bob.sees_no_menu` |
| Sjekke en spiller | `bob.has`, `bob.has_health`, `bob.is_at` |
| Gå og bygge | `bob.goes_to`, `bob.breaks`, `bob.holds`, `bob.uses` |
| Bruke items og slåss | `bob.uses_item`, `bob.uses_on`, `bob.attacks` |
| Sjekke noe annet | `g.until("the shop is open", \|game\| ...)` |

En sjekk venter til det den ser etter, stemmer, i høyst 100 ticks. Velg et annet antall med `ticks`, for eksempel `bob.hears("Time's up", ticks: 600)`. Alle funksjonene er beskrevet i `plugins/test/calcite_test.calx`.

### Filer og omstart {#files-and-restarts}

- Filer i `tests/server/` kopieres til hver server før den starter, for eksempel `tests/server/plugins/welcome/config.toml`.
- `g.writes` skriver en fil mens serveren kjører. En plugin leser innstillingene når den lastes, så kall `g.restarts()` etterpå. Spillerne må da bli med igjen med `bob.joins()`.
- `g.restarts()` beholder verdenen og lagrede data. Bruk den til å teste hva pluginen husker.
- `g.logs` finner bare det serveren har skrevet siden forrige oppstart.
- `data/` i selve pluginpakken lastes bare for native-bygget. Vil du teste en datapakke med begge, legger du navnerommene i `tests/server/plugins/<id>/data/`, for eksempel `data/welcome/function/`.

### Når en test feiler {#when-a-test-fails}

Utskriften viser linjen i testen, hva som var ventet og hva som faktisk var der, steget før, og hva pluginen logget. Servermappen blir liggende med verdenen og loggene, og den siste linjen sier hvor den er.

En plugin som krasjer med panic eller bruker for lang tid, får testen til å feile, selv om alle sjekkene gikk bra.

## Test bare hosten {#test-the-host-alone}

Resten av siden handler om å teste en plugin i et program, uten server. Det er for arbeid på selve Calcite og for det en server ikke kan vise, for eksempel avspilling.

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
