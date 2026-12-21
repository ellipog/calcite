---
title: Konsolen
description: Konsolens stilar, panelen, kommandon och loggfiler.
---

# Konsolen

Calcites konsol fungerar som vanillas, så hostingpaneler och wrappers som läser vanillas rader läser Calcites också. I en terminal kan den se ut som Calcite i stället.

## Två stilar {#two-styles}

`console-style` i `calcite.properties` väljer en:

- **`auto`**, standardvärdet: Calcites eget utseende i en terminal, och vanillas exakta rader i en fil, i en pipe eller under en hostingpanel (som Pterodactyl eller Pelican, som känns igen via `P_SERVER_UUID`). Hostingpaneler och wrappers som Pterodactyl, Pelican, AMP och Crafty läser rader som `Done (...)! For help`.
- **`calcite`** eller **`vanilla`**: alltid den.

`logs/latest.log` har alltid vanillas rader.

Calcites utseende börjar med kortet när servern är redo, i stället för vanillas rader från `Starting minecraft server version` till `Done`. Efter det är varje rad tiden, ett tecken för vad som hände och orden: `→` för en spelare som kommer in, `←` för en som går eller avvisas, `▲` för en varning och `×` för ett fel. Rader som inte säger den som kör servern något nytt, som `Loading properties`, visas inte. `NO_COLOR` stänger av färgerna och behåller layouten.

## Panelen {#the-dashboard}

`console-dashboard=bottom` eller `top` fäster en rad vid den kanten av terminalen, som ritas om en gång i sekunden medan loggen rullar förbi:

```text
            ›  stop
    calcite    20.0 TPS · 1.4 MSPT · 3.2% CPU · 214 MB / 16 GB RAM · 1/20 players · 441 chunks · up 12m 4s
```

- **TPS** är tick per sekund under de senaste 100 tickarna, och **MSPT** hur många millisekunder de tog i snitt. TPS blir bärnstensgul under 19,5 och röd under 15, MSPT bärnstensgul över 40 och röd över 50.
- **CPU** är processens andel av alla processorer under den senaste sekunden, och **RAM** hur mycket den håller av vad den får: datorns minne, eller en containers gräns.
- **Spelare**, **chunkarna** i deras synfält, och hur länge servern har varit **igång**.

Kommandon skrivs bredvid raden, efter `›`, med ett skals tangenter: piltangenterna, Home och End, Ctrl+vänster och höger ord för ord, upp och ned för tidigare kommandon. Ctrl+C stoppar servern, och en andra gång avslutar den direkt.

Raden ritas bara i en terminal som anger sin storlek och tar emot rå indata, aldrig i en fil, en pipe eller en hostingpanel, som får den vanliga loggen.

## Kommandon {#commands}

Konsolen tar emot det som en vanilla-konsol gör, mellan tickarna, så en hostingpanels `stop` fungerar. Varje kommando som en dedikerad vanilla-server har fungerar, läst från vanillas eget kommandoträd, med vanillas argument, fel, återkoppling och resultat, för konsolen och för spelare efter deras behörighetsnivå. Det den inte känner till får vanillas svar.

Där Calcite skiljer sig:

- **`locate`** hittar närmaste struktur, biom eller intressepunkt var som helst, och i den dimension där den finns, medan vanillas stannar vid den första den hittar ([locate structure](../../../../../rig/differences/locate-nearest.md), [locate biome](../../../../../rig/differences/locate-biome-nearest.md), [locate poi](../../../../../rig/differences/locate-poi-anywhere.md)). En lång sökning svarar när den är klar utan att hålla upp ticken.
- **`jfr`** misslyckas som på en JVM utan Flight Recorder, eftersom Calcite inte är en JVM ([jfr](../../../../../rig/differences/no-flight-recorder.md)). `perf` och `debug` spelar in det Calcite kan.
- **`test`** kör funktionstester. Blockbaserade tester misslyckas som tester som Calcite inte kör ännu (CAL-376).
- **`version`** avslutas med en rad om Calcite: vilken utgåva det är eller att det är en utvecklarversion, dess commit och plattformen.

Calcites egna kommandon kommer efter vanillas:

| Kommando | Vad det gör |
| --- | --- |
| `gmc`, `gms`, `gma`, `gmsp` `[<player>]` | Kort för `gamemode creative`, `survival`, `adventure` och `spectator` |
| `tps` | Aktuell TPS (5 s, 10 s, 1 min, 5 min, 15 min), MSPT för 10 s, CPU och RAM |
| `mspt` | Percentiler för ticktid (snitt, p50, p95, p99, max) över 10 s, 1 min och 5 min, plus de tyngsta tickfaserna |
| `health` | Ögonblicksbild av serverns hälsa: TPS, MSPT, CPU, RAM, antal per dimension, arbetarköer och toppar |
| `profile ...` | Inbyggd profilerare: `start`, `stop`, `status`, `cancel`, `spikes`, `entities`, `chunks`, `monitor`, `open`, `share` ([Profilering](profiling.md)) |
| `pregen ...` | Genererar ett område i förväg ([Förgenerera chunkar](../pregen.md)) |
| `flyspeed [<speed>]` | En spelares flyghastighet som en multipel av vanillas, upp till 1 000, för tester. Medan spelaren flyger växer hur långt en förflyttning får gå innan den är för snabb, så att en snabb flygtur inte skickas tillbaka |
| `dimension <dimension> [<player>]` | Tar en spelare till en annan dimension, för tester |
| `language [auto\|en\|zh\|ja\|es\|pt\|nb\|sv]` | Visar eller byter språk för Calcites kommandon, meddelanden i spelet och (från konsolen) Calcites konsolgränssnitt och serverloggar |

## Loggar {#logs}

Varje rad går till konsolen och till `logs/latest.log`, i Mojangs mönster, `[12:04:31] [Server thread/INFO]: ...`, och filen roteras som vanillas: vid starten och vid första raden varje dag, till `logs/<day>-<N>.log.gz`, högst sju per dag. Filen skrivs, roteras och komprimeras utanför servertråden, så en långsam disk håller aldrig upp en tick.
