---
title: Distant Horizons auf einem Server verwenden
description: Sende Spielern mit Distant Horizons oder Voxy weit entferntes Gelände, mit Ridgeline auf Calcite, einem Plugin auf Paper oder der Mod selbst auf Fabric und NeoForge.
---

# Distant Horizons auf einem Server verwenden

Distant Horizons funktioniert auf jedem Server, zeigt allein aber nur Orte, an denen der Spieler schon war. Mit Hilfe des Servers zeigt es auch Gelände, das er noch nicht besucht hat:

| Server | Was du darauf installierst | Minecraft |
| --- | --- | --- |
| [Calcite](#calcite) | Ridgeline | 26.4.1 |
| [Fabric und NeoForge](#fabric-and-neoforge) | Distant Horizons selbst | Jede Version, für die es die Mod gibt, auch 26.4.1 |
| [Paper](#paper) | Distant Horizons Support | Bis 26.2, Stand 27. Dezember 2026 |

Spieler ohne die Mod können allen drei beitreten.

## Calcite {#calcite}

[Ridgeline](https://calcitemc.com/de/plugins/ridgeline) sendet Gelände an Distant Horizons 3.4.1 und 3.5.0 und an [Voxy](#voxy).

1. Gib Folgendes in der Konsole ein:

   ```text
   plugin install ridgeline
   ```

2. Gib `restart` ein. Im Log steht `Loaded plugin ridgeline`.
3. Wenn du [Erze vor Xray verbirgst](stop-xray.md), setze `anti_xray = 1` in `plugins/ridgeline/config.toml`, bevor sich Spieler verbinden, und gib noch einmal `restart` ein. Ridgeline sendet das Gelände, wie es ist, `hide-ores` wirkt dort also nicht.

### Was die Spieler tun {#what-players-do}

1. [Distant Horizons](https://modrinth.com/mod/distanthorizons) für Minecraft 26.4.1 installieren, auf Fabric oder NeoForge.
2. In den Einstellungen der Mod die Generierung von entferntem Gelände (Distant Generation) einschalten.
3. Beitreten. Das Gelände füllt sich von der Mitte aus.

### Einstellungen {#settings}

Sie stehen in `plugins/ridgeline/config.toml`. Starte den Server neu, nachdem du sie geändert hast.

| Name | Standardwert | Wirkung |
| --- | --- | --- |
| `radius` | 64 | Wie weit gesendet wird, in Chunks, bis zu 512. 64 Chunks sind 1.024 Blöcke |
| `generation` | 1 | Generiert Gelände, das noch niemand besucht hat. Mit `0` wird nur Gelände gesendet, das schon geladen oder zwischengespeichert ist |
| `generation_radius` | 0 | Generiert neues Gelände nur bis zu so vielen Chunks von der Mitte entfernt. `0` heißt überall |
| `anti_xray` | 0 | Mit `1` wird nur die Oberfläche gesendet, ohne Höhlen und vergrabene Erze |
| `requests_per_second` | 2 | Abschnitte von 4 mal 4 Chunks pro Spieler und Sekunde |
| `slices_per_tick` | 24 | Wie viel Gelände Ridgeline in einem Tick liest |

**Die Welt wächst auf der Festplatte**, wenn für Spieler mit großer Sichtweite Gelände generiert wird. Um das zu begrenzen, [generiere ein Gebiet vor](../pregen.md) und setze dann `generation_radius` auf dessen Radius in Chunks. Ein Chunk ist 16 Blöcke breit.

### Schneller laden {#load-it-faster}

Distant Horizons nimmt von einem Server standardmäßig 500 KB pro Sekunde an. Die Spieler können `playerBandwidthLimit` in den Einstellungen der Mod erhöhen. Erhöhe auf dem Server passend dazu `requests_per_second` und `slices_per_tick`. Wenn `mspt` langsame Ticks zeigt, senke die beiden wieder.

### Voxy {#voxy}

Die Spieler brauchen [Voxy](https://modrinth.com/mod/voxy) und [LOD Server Support](https://modrinth.com/mod/lod-server-support) 0.25.0 oder neuer. Am 27. Dezember 2026 gab es Veröffentlichungen von Voxy nur bis Minecraft 26.3. Für 26.4.1 ist deshalb ein Entwicklungs-Build nötig.

## Fabric und NeoForge {#fabric-and-neoforge}

1. Lege [Distant Horizons](https://modrinth.com/mod/distanthorizons) in den Ordner `mods` des Servers, in derselben Version, die die Spieler haben.
2. Lass Distant Generation in den Einstellungen von Distant Horizons auf dem Server eingeschaltet. Sonst sendet der Server nichts.
3. Die Spieler installieren die Mod ebenfalls und schalten Distant Generation ein.

## Paper {#paper}

1. Lege [Distant Horizons Support](https://modrinth.com/plugin/distant-horizons-support) in den Ordner `plugins` und starte den Server neu.
2. Wenn deine Welten nicht `world`, `world_nether` und `world_the_end` heißen, trage ihre Namen in den Einstellungen des Plugins ein.
3. Gib `dhs pregen` ein, um das entfernte Gelände im Voraus zu erstellen.

Setze `generate_new_chunks: false`, wenn die Welt nicht wachsen soll.
