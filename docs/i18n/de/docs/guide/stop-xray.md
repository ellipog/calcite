---
title: Xray auf einem Minecraft-Server verhindern
description: Verbirg Erze vor Xray-Clients und Ressourcenpaketen auf Calcite, Paper, Fabric und NeoForge und verhindere, dass Spieler mit dem Seed der Welt Diamanten finden.
---

# Xray auf einem Minecraft-Server verhindern

Ein Server sendet jedem Spieler alle Blöcke um ihn herum, auch vergrabene Erze. Ein Xray-Client oder ein Xray-Ressourcenpaket lässt das Gestein weg, sodass nur die Erze zu sehen sind. Um das zu verhindern, darf der Server die Erze, die niemand sehen kann, gar nicht erst senden:

| Server | Was die Erze verbirgt | Einrichtung |
| --- | --- | --- |
| [Calcite](#calcite) | Eingebaut, standardmäßig aus | Eine Einstellung |
| [Paper](#paper) | Eingebaut, standardmäßig aus | Ein Modus und eine Liste von Blöcken für jede Dimension |
| [Fabric und NeoForge](#fabric-and-neoforge) | Die Mod AntiXray | Dieselben Modi wie bei Paper |
| Vanilla | Nichts | |

Die Spieler müssen für nichts davon etwas installieren, und wer ehrlich spielt, merkt nichts.

## Calcite {#calcite}

1. Öffne `calcite.properties` neben dem Server und trage Folgendes ein:

   ```properties
   hide-ores=true
   ```

2. Gib `restart` in der Konsole ein. Im Log steht dann `Anti-Xray: an, zusätzliche Blöcke: keine`.

Erze, Truhen und Spawner, die auf allen sechs Seiten von festen Blöcken umgeben sind, sendet der Server jetzt als das Gestein um sie herum. Baut jemand einen Block daneben ab, sendet er den echten Block noch im selben Tick.

### Mehr verbergen {#hide-more}

Alle diese Einstellungen brauchen `hide-ores=true`:

| Einstellung | Was sie zusätzlich tut | Was sie kostet |
| --- | --- | --- |
| `hide-ores-decoys=veins` | Kleine Adern aus falschem Erz tief im Gestein, sodass Xray nicht zeigt, welche echt sind | Etwas Bandbreite |
| `hide-ores-decoys=full` | Sendet alles Gestein ab einer gewissen Tiefe als Erz, sodass Xray eine Wand aus Erz zeigt | Unter der Erde etwa die doppelte Bandbreite |
| `hide-ores-raycast=true` | Verbirgt Erze und Truhen auch an dunklen Höhlenwänden, bis der Spieler sie sehen kann | Von diesen Einstellungen die meiste Rechenzeit, auf eigenen Threads |
| `hide-ores-extra-blocks=vault,trial_spawner` | Verbirgt weitere Blöcke, die du mit ihrer ID angibst | Fast nichts |

Mit `hide-ores-raycast` kann ein Erz in einer dunklen Höhle einen Moment zu spät erscheinen. Mit beiden Arten von falschem Erz sendet ein `restart` den Spielern ihre Chunks noch einmal.

Gib `mspt` ein, um zu sehen, wie viel von jedem Tick der Schutz braucht. Alle Einzelheiten stehen unter [Anti-Xray](configuration.md#anti-xray).

### Was trotzdem zu sehen ist {#what-still-shows}

- Ohne `hide-ores-raycast` Erze an Höhlenwänden.
- [Distant Horizons](distant-horizons.md) und Voxy bekommen ihr Gelände auf einem anderen Weg. Wenn du Ridgeline verwendest, setze `anti_xray = 1` in `plugins/ridgeline/config.toml`, bevor sich Spieler verbinden, und gib `restart` ein.

## Verhindern, dass der Seed Erze verrät {#keep-the-seed-from-giving-ores-away}

Wer den Seed der Welt kennt, kann auch ohne Xray nachschlagen, wo ihre Diamanten und Festungen sind. Manche Client-Mods ermitteln den Seed aus dem, was sie sehen.

Auf Calcite trägst du dafür Folgendes in `calcite.properties` ein, bevor du die Welt erstellst:

```properties
seed-protection=true
```

Erze, Bauwerke und Beute werden dann anhand eines geheimen Schlüssels statt des Seeds platziert. Gelände und Biome bleiben, wie sie waren. In einer bestehenden Welt gilt das nur für neue Chunks. Sichere `data/calcite/worldgen_secret.dat` zusammen mit der Welt und lass die Datei weg, wenn du die Welt weitergibst. Siehe [Schutz vor dem Ermitteln des Seeds](configuration.md#seed-cracking).

Auf Paper setzt du `feature-seeds` in der Weltkonfiguration und die Seeds für Bauwerke in `spigot.yml`. Laut Paper ist das keine vollständige Lösung.

## Paper {#paper}

1. Öffne `config/paper-world-defaults.yml` und setze unter `anticheat`, `anti-xray` Folgendes:

   ```yaml
   enabled: true
   engine-mode: 1
   ```

2. Kopiere die Blocklisten für die Oberwelt, den Nether und das Ende aus der [Anleitung von Paper](https://docs.papermc.io/paper/anti-xray/).
3. Starte den Server neu. `/reload` übernimmt die Änderung nicht.

| Modus | Was Xray zeigt |
| --- | --- |
| `1` | Stein anstelle von Erzen, die auf allen Seiten verdeckt sind. Belastet die Computer der Spieler am wenigsten |
| `2` | Überall zufällige Erze |
| `3` | Zufällige Erze, eine Sorte pro Schicht eines Chunks. Braucht weniger Bandbreite als `2` |

Erze oberhalb von `max-block-height` werden nicht verborgen. Erze neben Luft sind in jedem Modus zu sehen, außer du fügst in Modus 2 oder 3 `air` zu `hidden-blocks` hinzu. Paper warnt, dass `air` in der Liste die FPS der Spieler senken kann.

## Fabric und NeoForge {#fabric-and-neoforge}

[AntiXray](https://modrinth.com/mod/anti-xray) ist eine Portierung des Xray-Schutzes von Paper mit denselben drei Modi. Es gibt Versionen für Minecraft 26.4.1. Lege die Mod in den Ordner `mods` des Servers. Ihre Seite erklärt die Einstellungen und empfiehlt Modus 3.

## Spieler finden, die es trotzdem tun {#find-players-who-still-do-it}

Zähle das Tiefenschiefer-Diamanterz, das jeder Spieler abbaut. Das funktioniert auf jedem Server der Java Edition:

```text
scoreboard objectives add diamonds minecraft.mined:minecraft.deepslate_diamond_ore
scoreboard objectives setdisplay list diamonds
```

Die Zahl steht in der Spielerliste neben jedem Namen und beginnt bei 0, wenn du die Zählung hinzufügst. Wer in derselben Zeit viel mehr findet als alle anderen, ist einen genaueren Blick wert. Wechsle in den Zuschauermodus und sieh nach, ob die Tunnel dieses Spielers direkt zu Erzen führen.
