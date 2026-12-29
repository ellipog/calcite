---
title: Slik stopper du x-ray på en Minecraft-server
description: Skjul malm for x-ray-klienter og resource packs på Calcite, Paper, Fabric og NeoForge, og hindre spillerne i å finne diamanter ved hjelp av seedet til verdenen.
---

# Slik stopper du x-ray på en Minecraft-server

En server sender hver spiller alle blokkene rundt dem, også nedgravd malm. En klient eller resource pack med x-ray utelater steinen, så bare malmen vises. For å stoppe det må serveren slutte å sende malmen ingen kan se:

| Server | Hva som skjuler malmen | Oppsett |
| --- | --- | --- |
| [Calcite](#calcite) | Innebygd, av som standard | Én innstilling |
| [Paper](#paper) | Innebygd, av som standard | En modus, og en liste med blokker for hver dimensjon |
| [Fabric og NeoForge](#fabric-and-neoforge) | Modden AntiXray | De samme modusene som Paper |
| Vanilla | Ingenting | |

Ingen av disse krever at spillerne installerer noe, og de som spiller ærlig, merker ingenting.

## Calcite {#calcite}

1. Åpne `calcite.properties`, som ligger ved siden av serveren, og sett:

   ```properties
   hide-ores=true
   ```

2. Skriv `restart` i konsollen. Da står det `Anti-xray: på. Ekstra blokker: ingen` i loggen.

Malm, kister og spawnere med hele blokker på alle seks sider sendes nå som steinen rundt dem. Når noen knuser en blokk ved siden av en av dem, sendes den skjulte blokken som den er i samme tick.

### Skjul mer {#hide-more}

Alle disse krever `hide-ores=true`:

| Innstilling | Hva den legger til | Hva den koster |
| --- | --- | --- |
| `hide-ores-decoys=veins` | Små årer med falsk malm dypt inne i steinen, så x-ray ikke kan se hvilke som er ekte | Litt båndbredde |
| `hide-ores-decoys=full` | Sender all stein som ligger dypt nok, som malm, så x-ray viser en vegg av malm | Omtrent dobbelt så mye båndbredde under bakken |
| `hide-ores-raycast=true` | Skjuler også malm og kister på mørke hulevegger, helt til spilleren kan se dem | Mest prosessortid av disse, på egne tråder |
| `hide-ores-extra-blocks=vault,trial_spawner` | Skjuler flere blokker, etter ID | Nesten ingenting |

Med `hide-ores-raycast` kan malm i en mørk hule dukke opp et øyeblikk for sent. Med begge typene falsk malm får spillerne chunkene sine sendt på nytt ved en `restart`.

Skriv `mspt` for å se hvor mye av hver tick det tar. Alle detaljene står under [Anti-xray](configuration.md#anti-xray).

### Hva som fortsatt vises {#what-still-shows}

- Malm på hulevegger, hvis du ikke bruker `hide-ores-raycast`.
- [Distant Horizons](distant-horizons.md) og Voxy får terrenget sitt på en annen måte. Bruker du Ridgeline, setter du `anti_xray = 1` i `plugins/ridgeline/config.toml` før spillerne kobler til, og skriver `restart`.

## Hindre at seedet røper malmen {#keep-the-seed-from-giving-ores-away}

Alle som kjenner seedet til verdenen, kan slå opp hvor diamantene og festningene er, uten x-ray. Noen klientmods regner ut seedet fra det de ser.

På Calcite setter du dette i `calcite.properties` før du lager verdenen:

```properties
seed-protection=true
```

Da plasseres malm, strukturer og loot etter en hemmelig nøkkel i stedet for seedet. Terreng og biomer blir som før. I en verden du allerede har, plasseres bare nye chunker på denne måten. Ta sikkerhetskopi av `data/calcite/worldgen_secret.dat` sammen med verdenen, og utelat filen når du deler verdenen. Se [Beskyttelse av seedet](configuration.md#seed-cracking).

På Paper setter du `feature-seeds` i verdenskonfigurasjonen og seedene for strukturer i `spigot.yml`. Paper sier at det ikke er en fullstendig løsning.

## Paper {#paper}

1. Åpne `config/paper-world-defaults.yml` og sett disse under `anticheat`, `anti-xray`:

   ```yaml
   enabled: true
   engine-mode: 1
   ```

2. Kopier blokklistene for Oververdenen, Nether og Enden fra [guiden til Paper](https://docs.papermc.io/paper/anti-xray/).
3. Start serveren på nytt. `/reload` tar ikke endringen i bruk.

| Modus | Hva x-ray ser |
| --- | --- |
| `1` | Stein i stedet for malm som er dekket på alle sider. Den letteste for datamaskinene til spillerne |
| `2` | Tilfeldig malm overalt |
| `3` | Tilfeldig malm, én type for hvert lag i en chunk. Bruker mindre båndbredde enn `2` |

Malm over `max-block-height` skjules ikke, og malm ved siden av luft vises i alle modusene med mindre du legger til `air` i `hidden-blocks` i modus 2 eller 3. Paper advarer om at `air` i listen kan gi spillerne lavere FPS.

## Fabric og NeoForge {#fabric-and-neoforge}

[AntiXray](https://modrinth.com/mod/anti-xray) er en portert versjon av anti-xray fra Paper, med de samme tre modusene. Den har versjoner for Minecraft 26.4.1. Legg den i `mods`-mappen på serveren. Siden til modden forklarer innstillingene og anbefaler modus 3.

## Finn spillere som fortsatt gjør det {#find-players-who-still-do-it}

Tell diamantmalmen i dypskifer som hver spiller graver ut. Dette virker på alle Java Edition-servere:

```text
scoreboard objectives add diamonds minecraft.mined:minecraft.deepslate_diamond_ore
scoreboard objectives setdisplay list diamonds
```

Tallet står ved siden av hvert navn i spillerlisten, og det starter på 0 når du legger det til. En spiller som finner langt mer enn alle andre på samme tid, er verdt å følge med på. Gå i spectator og se om tunnelene deres går rett til malmen.
