---
title: Wie viel RAM braucht ein Minecraft-Server?
description: Wie viel Arbeitsspeicher ein Minecraft-Server mit Calcite und Vanilla belegt, gemessen mit 1 bis 20 Spielern, wie viel Paper empfiehlt und was am meisten braucht.
---

# Wie viel RAM braucht ein Minecraft-Server?

Das hängt vor allem davon ab, wie viel von der Welt geladen ist, also wie weit die Spieler sehen und wie weit sie voneinander entfernt sind.

## Calcite {#calcite}

Calcite ist kein Java-Programm, du musst also keine Speichermenge festlegen. Es nimmt sich, was es braucht, und gibt es wieder frei, wenn Spieler gehen.

Calcite 1.0.0 unter Linux mit 4 Prozessor-Threads, in einer neuen Welt mit Sichtweite 10:

| Spieler online | Belegter Speicher | Lief mit einem Limit von |
| --- | --- | --- |
| 1 | 300 MiB | 512 MiB |
| 20 an einem Ort | 320 MiB | 512 MiB |
| 5, weit voneinander entfernt | 800 bis 900 MiB | 1 GiB |
| 10, weit voneinander entfernt | 1,2 bis 1,3 GiB | 2 GiB |
| 20, weit voneinander entfernt | 1,9 bis 2,2 GiB | 3 GiB. Mit 2 GiB ging dem Server der Speicher aus |

Wenn niemand online war, belegte der Server 105 MiB.

Die Spieler waren Bots, die herumliefen. Die weit voneinander entfernten waren über 6.000 Blöcke neues Gelände verteilt. Für jeden war also ein eigener Teil der Welt geladen, den er mit niemandem teilte. Es gab keine Plugins, und der Prozessor war ein i9-13900K. Mit allen 32 Threads dieses Prozessors belegten 20 weit voneinander entfernte Spieler 2,2 bis 2,6 GiB.

- **Lass Speicher für einen Neustart frei.** Der neue Server startet, bevor der alte stoppt, deshalb laufen einige Sekunden lang zwei. Mit 10 weit voneinander entfernten Spielern auf 32 Threads stieg der Speicherverbrauch bei einem Neustart von 1,6 auf 2,3 GiB.
- **Sieh nach, was der Server gerade belegt.** Gib dazu `tps` in der Konsole ein.

### Weniger Speicher belegen, wenn niemand online ist {#use-less-while-nobody-is-online}

Setze unter Linux und macOS Folgendes in `calcite.properties`:

```properties
deep-sleep=true
```

Der Server fährt herunter, wenn eine Minute lang niemand online war, und startet wieder, sobald jemand beitritt. Im Tiefschlaf belegt er unter Linux weniger als 1 MB. Die Welt steht währenddessen still. Siehe [Tiefschlaf](../hosting.md#deep-sleep).

## Paper und andere Java-Server {#paper-and-other-java-servers}

Wie viel ein Java-Server bekommt, legst du mit `-Xms` und `-Xmx` fest, beide mit demselben Wert:

```sh
java -Xms6G -Xmx6G -jar paper.jar --nogui
```

Im laufenden Betrieb füllt er das alles auf, behält es, wenn Spieler gehen, und braucht darüber hinaus noch mehr. Der Server von Mojang für 26.4.1, mit denselben Bots auf denselben 4 Threads:

| Spieler online | `-Xmx` | Belegter Speicher |
| --- | --- | --- |
| 1 | `1G` | 1,4 GiB |
| 20 an einem Ort | `1G` | 1,4 GiB |
| 5, weit voneinander entfernt | `1G` | 1,6 GiB |

Die [Dokumentation von Paper](https://docs.papermc.io/paper/aikars-flags/) empfiehlt mindestens 6 bis 10 GB, egal wie wenige Spieler es sind. Bei einem Modpack richte dich nach den Angaben auf dessen Seite.

- **Gib ihm nicht alles.** Paper empfiehlt, `-Xmx` 1.000 bis 1.500 MB niedriger zu setzen als das, was dir dein Hoster gibt, bei einem Server mit 8 GB also `-Xmx6500M`.
- **Mehr ist nicht immer besser.** Hat der Server genug, hilft zusätzlicher Speicher nicht gegen Lags.

## Was am meisten braucht {#what-uses-the-most}

- **Sichtweite.** Bei 10 hat jeder Spieler 473 Chunks um sich herum. Bei 16 sind es 1.057. Senke zuerst `view-distance` in `server.properties`.
- **Weit voneinander entfernte Spieler.** Jeder braucht einen eigenen Teil der Welt. 20 Spieler an einem Ort brauchten etwa so viel wie einer.
- **Mods und Plugins.** Sieh nach, welchen Bedarf sie jeweils angeben.

Wenn der Server laggt, aber noch Speicher frei hat, hilft mehr Speicher nicht. Sieh dir stattdessen den [Profiler](profiling.md) an.
