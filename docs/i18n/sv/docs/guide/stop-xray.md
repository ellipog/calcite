---
title: Så stoppar du x-ray på en Minecraft-server
description: Dölj malm för x-ray-klienter och resurspaket på Calcite, Paper, Fabric och NeoForge, och hindra spelarna från att hitta diamanter med hjälp av världens seed.
---

# Så stoppar du x-ray på en Minecraft-server

Varje spelare får alla block runt sig från servern, även nedgrävd malm. En klient eller ett resurspaket med x-ray utelämnar stenen, så att bara malmen syns. För att stoppa det måste servern sluta skicka den malm som ingen kan se:

| Server | Vad som döljer malmen | Så ställer du in det |
| --- | --- | --- |
| [Calcite](#calcite) | Inbyggt, av som standard | En inställning |
| [Paper](#paper) | Inbyggt, av som standard | Ett läge, och en lista med block för varje dimension |
| [Fabric och NeoForge](#fabric-and-neoforge) | Modden AntiXray | Samma lägen som Paper |
| Vanilla | Ingenting | |

Ingen av dem kräver att spelarna installerar något, och de som spelar ärligt märker ingenting.

## Calcite {#calcite}

1. Öppna `calcite.properties`, som ligger bredvid servern, och ställ in:

   ```properties
   hide-ores=true
   ```

2. Skriv `restart` i konsolen. Då står det `Anti-xray: på. Extra block: inga` i loggen.

Malm, kistor och spawners med hela block på alla sex sidor skickas nu som stenen runt dem. När någon bryter ett block bredvid en av dem skickas det dolda blocket som det är i samma tick.

### Dölj mer {#hide-more}

Alla de här kräver `hide-ores=true`:

| Inställning | Vad den lägger till | Vad den kostar |
| --- | --- | --- |
| `hide-ores-decoys=veins` | Små ådror av falsk malm djupt i berget, så att x-ray inte kan se vilka som är äkta | Lite bandbredd |
| `hide-ores-decoys=full` | Allt berg som ligger tillräckligt djupt skickas som malm, så att x-ray visar en vägg av malm | Ungefär dubbelt så mycket bandbredd under jord |
| `hide-ores-raycast=true` | Döljer malm och kistor på mörka grottväggar också, tills spelaren kan se dem | Mest processortid av de här, på egna trådar |
| `hide-ores-extra-blocks=vault,trial_spawner` | Döljer fler block, efter id | Nästan ingenting |

Med `hide-ores-raycast` kan malm i en mörk grotta dyka upp ett ögonblick för sent. Med båda sorternas falska malm får spelarna sina chunkar skickade igen vid en `restart`.

Skriv `mspt` för att se hur mycket av varje tick det tar. Alla detaljer finns under [Anti-xray](configuration.md#anti-xray).

### Vad som fortfarande syns {#what-still-shows}

- Malm på grottväggar, om du inte använder `hide-ores-raycast`.
- [Distant Horizons](distant-horizons.md) och Voxy får sin terräng på ett annat sätt. Om du använder Ridgeline ställer du in `anti_xray = 1` i `plugins/ridgeline/config.toml` innan spelarna ansluter, och skriver `restart`.

## Hindra seeden från att avslöja malmen {#keep-the-seed-from-giving-ores-away}

Den som känner till världens seed kan slå upp var diamanterna och fästningarna finns, utan x-ray. Vissa klientmoddar räknar ut seeden från det de ser.

På Calcite ställer du in det här i `calcite.properties` innan du skapar världen:

```properties
seed-protection=true
```

Malm, strukturer och loot placeras då efter en hemlig nyckel i stället för seeden. Terräng och biomer blir som förut. I en värld du redan har placeras bara nya chunkar på det här sättet. Säkerhetskopiera `data/calcite/worldgen_secret.dat` tillsammans med världen, och utelämna filen när du delar världen. Se [Seed cracking](configuration.md#seed-cracking).

På Paper ställer du in `feature-seeds` i världskonfigurationen och strukturernas seeds i `spigot.yml`. Paper säger att det inte är en fullständig lösning.

## Paper {#paper}

1. Öppna `config/paper-world-defaults.yml` och ställ in de här under `anticheat`, `anti-xray`:

   ```yaml
   enabled: true
   engine-mode: 1
   ```

2. Kopiera blocklistorna för Övervärlden, Nether och End från [Papers guide](https://docs.papermc.io/paper/anti-xray/).
3. Starta om servern. Ändringen börjar inte gälla med `/reload`.

| Läge | Vad x-ray ser |
| --- | --- |
| `1` | Sten i stället för malm som är täckt på alla sidor. Det lättaste för spelarnas datorer |
| `2` | Slumpmässig malm överallt |
| `3` | Slumpmässig malm, en sort för varje lager i en chunk. Tar mindre bandbredd än `2` |

Malm ovanför `max-block-height` döljs inte, och malm bredvid luft syns i alla lägen om du inte lägger till `air` i `hidden-blocks` i läge 2 eller 3. Paper varnar för att `air` i listan kan ge spelarna lägre FPS.

## Fabric och NeoForge {#fabric-and-neoforge}

[AntiXray](https://modrinth.com/mod/anti-xray) är en porterad version av Papers anti-xray, med samma tre lägen. Den har versioner för Minecraft 26.4.1. Lägg den i serverns mapp `mods`. Moddens sida förklarar inställningarna och rekommenderar läge 3.

## Hitta spelare som ändå gör det {#find-players-who-still-do-it}

Räkna diamantmalmen i djupskiffer som varje spelare bryter. Det här fungerar på alla Java Edition-servrar:

```text
scoreboard objectives add diamonds minecraft.mined:minecraft.deepslate_diamond_ore
scoreboard objectives setdisplay list diamonds
```

Siffran står bredvid varje namn i spelarlistan, och den börjar på 0 när du lägger till den. En spelare som hittar mycket mer än alla andra på samma tid är värd att hålla ögonen på. Gå in i åskådarläge och se om deras tunnlar leder rakt till malmen.
