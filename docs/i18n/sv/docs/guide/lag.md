---
title: Så fixar du lagg på servern
description: Ta reda på vad som får din Minecraft-server att lagga med /tps och /profile, och åtgärda det, vare sig det är mobbar, farmar, pluginer, ny terräng eller datorn.
---

# Så fixar du lagg på servern

En Minecraft-server kör 20 tickar i sekunden (TPS), så varje tick har 50 millisekunder på sig. När tickarna tar längre tid går mobbar, grödor och redstone långsammare för alla. `/profile` spelar in tickarna och visar vad som tar tid.

Kommandona här fungerar i chatten och, utan `/`, i serverns konsol. I chatten kräver `/tps` behörighetsnivå 2 och `/profile` nivå 3. Den du har gjort till operatör med `op` har nivå 4.

## 1. Kontrollera att det är servern {#1-check-that-its-the-server}

Kör `/tps` medan det laggar:

```text
TPS (5s, 10s, 1m, 5m, 15m): 2.2, 2.6, 14.0, 14.8, 14.8
MSPT (10s med/p95/max): 14.81 / 470.49 / 1388.99 ms  |  CPU 2.5%  |  RAM 939 MB / 42.75 GB
```

MSPT är hur många millisekunder en tick tar.

| Vad det visar | Vad det betyder |
| --- | --- |
| TPS på 20 och högsta MSPT under 50 | Servern hinner med. Om en spelare ändå laggar kontrollerar du spelarens anslutning eller dator. |
| TPS på eller nära 20 och högsta MSPT långt över 50 | Några få tickar är långsamma, och spelarna märker korta frysningar. |
| TPS under 20 | Servern hinner inte med. |

## 2. Spela in en profil {#2-record-a-profile}

1. Kör `/profile start 60s` medan det laggar.
2. Efter en minut stoppar den av sig själv och ger dig en länk.
3. Öppna länken och läs **Fynd** nära toppen. Där står de viktigaste orsakerna, med hur mycket av varje tick de tar.

Om lagget kommer och går kör du `/profile spikes`. Det listar de senaste långsamma tickarna och vad som tog tid i var och en, och servern spelar alltid in dem. `/profile monitor` visar långsamma tickar medan de händer, tills du kör `/profile monitor stop`.

Rapporten laddas upp till calcitemc.com och raderas efter att du stängt den. Klicka på **Dela i 24 timmar** för att visa den för någon annan. Vill du inte ladda upp något använder du `/profile start 60s --local` och släpper filen som den anger på [calcitemc.com/profile](https://calcitemc.com/sv/profile). [Profilering av lagg på servern](profiling.md#built-in-profiler) förklarar vad en rapport innehåller.

## 3. Åtgärda det den hittade {#3-fix-what-it-found}

### För många mobbar eller föremål {#too-many-mobs-or-items}

Fynd säger något i stil med ”Entiteter står för 98 % av ticktiden” eller ”villager använder 464,81 ms per tick”. ”Chunken (1, 0) i … kräver mycket tid” visar platsen, med ett kommando som tar dig dit.

- `/profile entities` räknar varje sorts mobb och föremål.
- `/profile chunks` listar chunkarna med mest i. Klicka på koordinaterna för att teleportera dit.

Ha färre djur och bybor på samma ställe. `/kill @e[type=minecraft:item]` tar bort alla föremål som ligger på marken i de inlästa chunkarna. Samma sak fungerar för en mobb, till exempel `minecraft:villager`, men då försvinner även de som har namn, och det går inte att ångra.

Siffrorna ovan kommer från ett test med 2 500 bybor i en och samma inhägnad. När de var borta var servern tillbaka på 20 TPS.

### Trattar och andra maskiner {#hoppers-and-other-machines}

Fynd nämner ett block, till exempel `hopper`. `/profile entities` räknar även dem, under ”Top Block Entities”. Riv dem du inte behöver.

Om gruvvagnar, båtar eller fallande sand sticker ut [begränsar två inställningar dem](configuration.md#lag-machines).

### Mycket av världen körs samtidigt {#much-of-the-world-running-at-once}

Mobbar, grödor och redstone körs i chunkarna inom `simulation-distance` från varje spelare. Om spelarna är utspridda och ingen enskild mobb eller chunk sticker ut sänker du det i `server.properties`, till exempel från 10 till 5, och kör `/restart`. För en spelare gick testservern då från 441 aktiva chunkar till 121. `/health` visar antalet som ”ticking”. Farmar längre bort än så står stilla tills någon kommer närmare.

### Spelare som ger sig av till nya platser {#players-going-to-new-places}

Ny terräng tar mycket processortid. Generera den innan spelarna kommer dit, med [`/pregen`](../pregen.md):

```text
pregen radius 5000
pregen start
```

### Pluginer {#plugins}

`/profile plugins` visar hur lång tid varje plugin tar per tick. Uppdatera en långsam plugin med `/plugin update <id>`, eller ta bort den med `/plugin remove <id>` och sedan `/restart`.

### För lite processortid {#too-little-processor-time}

Fynd säger ”Långsamma tickar med för lite CPU” eller ”Långsamma tickar som ströps av CPU-kvoten”. Tickarna var redo att köras, men datorn var upptagen eller så var CPU-gränsen i ditt hostingpaket förbrukad. Stoppa andra program på datorn, höj gränsen eller sänk `simulation-distance`. Rapporten visar det här bara när servern körs på Linux.

### En långsam disk {#a-slow-disk}

Fynd säger ”Långsamma tickar som väntade på disk eller en tråd”. Kontrollera om en säkerhetskopiering eller ett annat program använde disken då, och ha världen på en SSD.

## 4. Kontrollera att det hjälpte {#4-check-that-it-worked}

Kör `/tps` igen efter 10 sekunder. De två första TPS-talen och MSPT är från de senaste sekunderna, medan de andra fortfarande räknar med tiden då det laggade.

## Om du behöver hjälp {#if-you-need-help}

`/diag` profilerar servern i 10 sekunder och skriver en textfil i `debug/diag/` som du kan ge till någon. Det kräver behörighetsnivå 4. Läs filen innan du delar den. [En fil att lämna över](profiling.md#a-file-to-hand-over) förklarar vad den innehåller.
