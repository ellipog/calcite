---
title: Ältere Minecraft-Versionen auf deinen Server lassen
description: Lass Spieler mit Minecraft 1.8 und neuer auf einen Server, mit Refract auf Calcite oder mit ViaVersion, ViaBackwards und ViaRewind auf Paper, Velocity und Fabric.
---

# Ältere Minecraft-Versionen auf deinen Server lassen

Auf einen Minecraft-Server kommen nur Spieler, die dieselbe Version haben. Ein Plugin, das zwischen den Versionen übersetzt, lässt auch die anderen herein, und die Spieler installieren nichts:

| Server | Was du installierst | Wer beitreten kann |
| --- | --- | --- |
| [Calcite](#calcite) | Refract | 1.8 bis 26.4.1 |
| [Paper und Velocity](#paper-and-velocity) | ViaVersion und ViaBackwards, dazu ViaRewind für die ältesten | 1.7 und neuer |
| [Fabric](#fabric) | ViaFabric, ViaBackwards und ViaRewind | 1.7 und neuer |

## Calcite {#calcite}

[Refract](https://calcitemc.com/de/plugins/refract) läuft unter Linux und unter Windows x64. Eine Version für macOS gibt es nicht.

1. Gib Folgendes in der Konsole ein:

   ```text
   plugin install refract
   ```

2. Gib `restart` ein. Im Log steht `Plugin refract`.

Die Spieler treten über dieselbe Adresse bei wie immer. Es gibt keinen Proxy und keinen zusätzlichen Port.

### Chat für 1.19.2 und älter {#chat-for-1192-and-older}

Mit `online-mode=true` können Spieler mit 1.19.2 und älter beitreten und spielen, aber nicht chatten, weil ihr Spiel Nachrichten nicht so signieren kann, wie 26.4 es verlangt. Damit sie chatten können, trage Folgendes in `calcite.properties` ein und starte den Server neu:

```properties
unsigned-chat-for-older-versions=true
```

Alle anderen signieren ihre Nachrichten weiterhin. Die Nachrichten der Spieler mit älteren Versionen sind nicht signiert. Sie können deshalb nicht an Mojang gemeldet und im Spiel nicht unter „Soziale Interaktionen“ ausgeblendet werden. Jeder kann mit einer älteren Version beitreten. Ist die Einstellung an, entscheidet also jeder Spieler selbst, ob er signiert. Mehr dazu steht unter [Unsignierter Chat](configuration.md#unsigned-chat).

### Was Spieler mit älteren Versionen sehen {#what-players-on-older-versions-see}

Was ein Spiel nicht kennt, zeigt es als das Ähnlichste an, das es hat. Refract bietet den Spielern einmal ein kleines Ressourcenpaket an, mit dem neuere Blöcke, Gegenstände und Sounds so aussehen und klingen, wie sie sollen. Wer ablehnt, kann trotzdem spielen.

| Version | Mit dem Paket |
| --- | --- |
| 1.17 bis 26.3 | Fast alles sieht aus, wie es soll |
| 1.9 bis 1.16.5 | Die meisten Blöcke und Gegenstände sehen aus, wie sie sollen. Die Spieler sehen 256 der 384 Blöcke Höhe der Welt |
| 1.8 | Die meisten neueren Blöcke, Gegenstände und Mobs sehen wie ältere aus, und es gibt keine Zweithand. Die Spieler schalten das Paket selbst ein |

Auf der Seite von Refract steht [jede Version](https://github.com/TrygveDev/refract#compatibility) und wie viel von 26.4.1 sie zeigt.

### Gut zu wissen {#good-to-know}

- Viele Spieler mit älteren Versionen kosten Tick-Zeit. Im eigenen Test von Refract auf einem kleinen Rechner waren es bei 20 Spielern mit unterschiedlichen Versionen 10 bis 11 ms pro Tick und bei 50 Spielern 53 ms. Ein Tick hat 50 ms.
- Armbrüste laden mit 1.8 bis 1.13.2 zu schnell, was im PvP eine Rolle spielt.
- Unter Linux bleiben Spieler mit älteren Versionen bei einem `restart` verbunden. Unter Windows müssen alle neu beitreten.

## Paper und Velocity {#paper-and-velocity}

| Plugin | Was es hereinlässt |
| --- | --- |
| [ViaVersion](https://hangar.papermc.io/ViaVersion/ViaVersion) | Versionen, die neuer sind als dein Server |
| [ViaBackwards](https://hangar.papermc.io/ViaVersion/ViaBackwards) | Versionen, die älter sind als dein Server. Braucht ViaVersion |
| [ViaRewind](https://hangar.papermc.io/ViaVersion/ViaRewind) | 1.7 und 1.8. Braucht die beiden anderen |

1. Lade die herunter, die du brauchst. Am 27. Dezember 2026 waren die für 26.4.1 Beta-Builds. Das Projekt empfiehlt die neueste Beta und für alle drei dieselbe Art von Build.
2. Lege sie in `plugins` und starte den Server neu.

Mit ViaBackwards können Spieler mit Versionen vor 1.17 Blöcke unter y 0 oder über y 255 weder sehen noch benutzen.

## Fabric {#fabric}

Lege [ViaFabric](https://modrinth.com/mod/viafabric), [ViaBackwards](https://modrinth.com/mod/viabackwards) und für 1.7 und 1.8 auch [ViaRewind](https://modrinth.com/mod/viarewind) in den Ordner `mods` des Servers, zusammen mit der [Fabric API](https://modrinth.com/mod/fabric-api). Am 27. Dezember 2026 war ViaFabric für 26.4.1 ein Alpha-Build.

Das hilft nur, wenn deine anderen Mods keine Blöcke oder Gegenstände hinzufügen. Tun sie das, brauchen auch die Spieler diese Mods und die Minecraft-Version, für die sie gemacht sind.
