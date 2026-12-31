---
title: Slik fikser du lag på serveren
description: Finn ut hva som får Minecraft-serveren din til å lagge, med /tps og /profile, og fiks det, enten det er mobs, farmer, plugins, nytt terreng eller maskinen.
---

# Slik fikser du lag på serveren

En Minecraft-server kjører 20 ticks i sekundet (TPS), så hver tick har 50 millisekunder på seg. Når ticks tar lengre tid, går mobs, avlinger og redstone saktere for alle. `/profile` tar opp ticks og viser hva som tar tid.

Kommandoene her virker i chatten og, uten `/`, i konsollen til serveren. I chatten krever `/tps` tillatelsesnivå 2 og `/profile` nivå 3. En du har gjort til operatør med `op`, har nivå 4.

## 1. Sjekk at det er serveren {#1-check-that-its-the-server}

Kjør `/tps` mens det lagger:

```text
TPS (5s, 10s, 1m, 5m, 15m): 2.2, 2.6, 14.0, 14.8, 14.8
MSPT (10s med/p95/max): 14.81 / 470.49 / 1388.99 ms  |  CPU 2.5%  |  RAM 939 MB / 42.75 GB
```

MSPT er hvor mange millisekunder en tick tar.

| Hva den viser | Hva det betyr |
| --- | --- |
| TPS på 20 og høyeste MSPT under 50 | Serveren henger med. Hvis en spiller fortsatt lagger, sjekker du nettforbindelsen eller datamaskinen til spilleren. |
| TPS på eller nær 20 og høyeste MSPT langt over 50 | Noen få ticks er trege, og spillerne merker korte frys. |
| TPS under 20 | Serveren henger ikke med. |

## 2. Ta opp en profilering {#2-record-a-profile}

1. Kjør `/profile start 60s` mens det lagger.
2. Etter et minutt stopper den av seg selv og gir deg en lenke.
3. Åpne lenken og les **Funn** nær toppen. Der står de viktigste årsakene, med hvor mye av hver tick de tar.

Kommer og går lagget, kjører du `/profile spikes`. Den viser de siste trege tickene og hva som tok tid i hver av dem, og serveren tar dem alltid opp. `/profile monitor` viser trege ticks mens de skjer, til du kjører `/profile monitor stop`.

Rapporten lastes opp til calcitemc.com og slettes etter at du lukker den. Klikk **Del i 24 timer** for å vise den til noen andre. Vil du ikke laste opp noe, bruker du `/profile start 60s --local` og slipper filen den oppgir på [calcitemc.com/profile](https://calcitemc.com/nb/profile). [Profilering av lag på serveren](profiling.md#built-in-profiler) forklarer hva en rapport inneholder.

## 3. Fiks det den fant {#3-fix-what-it-found}

### For mange mobs eller ting på bakken {#too-many-mobs-or-items}

Funn sier noe som «Entiteter står for 98 % av tick-tiden» eller «villager bruker 464,81 ms per tick». «Chunken (1, 0) i … krever mye tid» viser stedet, med en kommando som tar deg dit.

- `/profile entities` teller hver type mob og ting.
- `/profile chunks` viser chunkene med mest i. Klikk på koordinatene for å teleportere dit.

Ha færre dyr og landsbyboere på samme sted. `/kill @e[type=minecraft:item]` fjerner alle ting som ligger på bakken i de innlastede chunkene. Det samme virker for en mob, for eksempel `minecraft:villager`, men da forsvinner også de som har navn, og du kan ikke angre.

Tallene over er fra en test med 2500 landsbyboere i én innhegning. Da de var borte, var serveren tilbake på 20 TPS.

### Hoppere og andre maskiner {#hoppers-and-other-machines}

Funn nevner en blokk, for eksempel `hopper`. `/profile entities` teller også disse, under «Top Block Entities». Riv dem du ikke trenger.

Hvis gruvevogner, båter eller fallende sand skiller seg ut, [begrenser to innstillinger dem](configuration.md#lag-machines).

### Mye av verdenen kjører samtidig {#much-of-the-world-running-at-once}

Mobs, avlinger og redstone kjører i chunkene innenfor `simulation-distance` fra hver spiller. Er spillerne spredt, og ingen enkelt mob eller chunk skiller seg ut, senker du den i `server.properties`, for eksempel fra 10 til 5, og kjører `/restart`. For én spiller gikk testserveren da fra 441 aktive chunker til 121. `/health` viser tallet som «ticking». Farmer lenger unna enn det står stille til noen kommer nærmere.

### Spillere som drar til nye steder {#players-going-to-new-places}

Nytt terreng tar mye prosessortid. Generer det før spillerne kommer dit, med [`/pregen`](../pregen.md):

```text
pregen radius 5000
pregen start
```

### Plugins {#plugins}

`/profile plugins` viser hvor lang tid hver plugin tar per tick. Oppdater en treg plugin med `/plugin update <id>`, eller fjern den med `/plugin remove <id>` og så `/restart`.

### For lite prosessortid {#too-little-processor-time}

Funn sier «Trege tick med for lite CPU» eller «Trege tick som ble strupet av CPU-kvoten». Tickene var klare til å kjøre, men maskinen var opptatt, eller CPU-grensen i hostingavtalen din var brukt opp. Stopp andre programmer på maskinen, hev grensen eller senk `simulation-distance`. Rapporten viser dette bare når serveren kjører på Linux.

### Treg disk {#a-slow-disk}

Funn sier «Trege tick som ventet på disk eller en tråd». Sjekk om en sikkerhetskopiering eller et annet program brukte disken da, og ha verdenen på en SSD.

## 4. Sjekk at det hjalp {#4-check-that-it-worked}

Kjør `/tps` igjen etter 10 sekunder. De to første TPS-tallene og MSPT er fra de siste sekundene, mens de andre fortsatt regner med tiden det lagget.

## Hvis du trenger hjelp {#if-you-need-help}

`/diag` profilerer serveren i 10 sekunder og skriver en tekstfil i `debug/diag/` som du kan gi til noen. Den krever tillatelsesnivå 4. Les filen før du deler den. [En fil å gi videre](profiling.md#a-file-to-hand-over) forklarer hva den inneholder.
