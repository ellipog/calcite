---
title: Server-Lags beheben
description: Finde mit /tps und /profile heraus, warum dein Minecraft-Server laggt, und behebe die Ursache, ob Mobs, Farmen, Plugins, neues Gelände oder der Rechner.
---

# Server-Lags beheben

Ein Minecraft-Server verarbeitet 20 Ticks pro Sekunde (TPS). Für jeden Tick bleiben ihm also 50 Millisekunden. Dauern Ticks länger, werden Mobs, Pflanzen und Redstone für alle langsamer. `/profile` zeichnet die Ticks auf und zeigt, was Zeit kostet.

Die Befehle funktionieren im Chat und ohne `/` auch in der Konsole des Servers. Im Chat benötigt `/tps` Berechtigungsstufe 2 und `/profile` Stufe 3. Wen du mit `op` zum Operator gemacht hast, der hat Stufe 4.

## 1. Prüfen, ob es am Server liegt {#1-check-that-its-the-server}

Führe `/tps` aus, während es laggt:

```text
TPS (5 s, 10 s, 1 min, 5 min, 15 min): 2,2, 2,6, 14,0, 14,8, 14,8
MSPT (10 s Median/p95/max.): 14,81 / 470,49 / 1.388,99 ms  |  CPU 2,5 %  |  RAM 939 MB / 42,75 GB
```

MSPT gibt an, wie viele Millisekunden ein Tick dauert.

| Anzeige | Bedeutung |
| --- | --- |
| TPS bei 20 und höchste MSPT unter 50 | Der Server kommt mit. Laggt es bei jemandem trotzdem, prüfe die Verbindung oder den Rechner dieser Person. |
| TPS bei oder nahe 20 und höchste MSPT weit über 50 | Einzelne Ticks sind langsam, und Spieler bemerken kurze Hänger. |
| TPS unter 20 | Der Server kommt nicht mit. |

## 2. Ein Profil aufzeichnen {#2-record-a-profile}

1. Führe `/profile start 60s` aus, während es laggt.
2. Nach einer Minute stoppt die Aufzeichnung von selbst, und du erhältst einen Link.
3. Öffne den Link und lies den Abschnitt **Ergebnisse** weit oben. Dort stehen die wichtigsten Ursachen und ihr Anteil an jedem Tick.

Wenn die Lags kommen und gehen, führe `/profile spikes` aus. Der Befehl listet die letzten langsamen Ticks auf und zeigt, was in jedem davon Zeit gekostet hat. Der Server zeichnet sie immer auf. `/profile monitor` zeigt langsame Ticks, sobald sie auftreten, bis du `/profile monitor stop` ausführst.

Der Bericht wird auf calcitemc.com hochgeladen und gelöscht, nachdem du ihn geschlossen hast. Um ihn jemandem zu zeigen, klicke auf **Für 24 Stunden teilen**. Wenn du nichts hochladen möchtest, verwende `/profile start 60s --local` und ziehe die genannte Datei auf [calcitemc.com/profile](https://calcitemc.com/de/profile). Was ein Bericht enthält, steht unter [Integrierter Profiler](profiling.md#built-in-profiler).

## 3. Die Ursache beheben {#3-fix-what-it-found}

### Zu viele Mobs oder Gegenstände {#too-many-mobs-or-items}

Unter „Ergebnisse“ steht etwa „Entitäten beansprucht 98 % der Tick-Dauer“ oder „villager benötigt 464,81 ms pro Tick“. „Zeitintensiver Chunk (1, 0)“ nennt den Ort und einen Befehl, der dich dorthin bringt.

- `/profile entities` zählt alle Arten von Mobs und Gegenständen.
- `/profile chunks` listet die vollsten Chunks auf. Klicke auf die Koordinaten, um dich dorthin zu teleportieren.

Halte weniger Tiere und Dorfbewohner an einem Ort. `/kill @e[type=minecraft:item]` entfernt alle Gegenstände, die in den geladenen Chunks auf dem Boden liegen. Das geht auch mit einem Mob wie `minecraft:villager`. Dabei verschwinden aber auch alle mit Namen, und du kannst es nicht rückgängig machen.

Die Zahlen stammen aus einem Test mit 2.500 Dorfbewohnern in einem Gehege. Als sie weg waren, lief der Server wieder mit 20 TPS.

### Trichter und andere Maschinen {#hoppers-and-other-machines}

Unter „Ergebnisse“ steht ein Block, zum Beispiel `hopper`. `/profile entities` zählt auch diese Blöcke, und zwar unter „Häufigste Blockentitäten“. Baue ab, was du nicht brauchst.

Fallen Loren, Boote oder fallender Sand auf, [begrenzen zwei Einstellungen sie](configuration.md#lag-machines).

### Ein großer Teil der Welt läuft gleichzeitig {#much-of-the-world-running-at-once}

Mobs, Pflanzen und Redstone laufen in den Chunks, die innerhalb der `simulation-distance` um jeden Spieler liegen. Sind die Spieler weit verteilt und fällt kein einzelner Mob oder Chunk auf, senke den Wert in `server.properties`, zum Beispiel von 10 auf 5, und führe `/restart` aus. Bei einem Spieler sank die Zahl der aktiven Chunks auf dem Testserver dadurch von 441 auf 121. `/health` zeigt sie als „aktiv“ an. Farmen außerhalb dieser Entfernung stehen still, bis jemand näher kommt.

### Spieler, die neue Gebiete erkunden {#players-going-to-new-places}

Neues Gelände kostet viel Prozessorzeit. Generiere es mit [`/pregen`](../pregen.md), bevor Spieler dorthin kommen:

```text
pregen radius 5000
pregen start
```

### Plugins {#plugins}

`/profile plugins` zeigt, wie viel Zeit jedes Plugin pro Tick benötigt. Aktualisiere ein langsames Plugin mit `/plugin update <id>` oder entferne es mit `/plugin remove <id>` und anschließend `/restart`.

### Zu wenig Prozessorzeit {#too-little-processor-time}

Unter „Ergebnisse“ steht „Langsame Ticks mit zu wenig CPU-Zeit“ oder „Durch das CPU-Kontingent gedrosselte langsame Ticks“. Die Ticks waren bereit, aber der Rechner war ausgelastet oder die CPU-Grenze deines Hosting-Tarifs erreicht. Beende andere Programme auf dem Rechner, erhöhe die Grenze oder senke `simulation-distance`. Ein Bericht enthält diese Angaben nur, wenn der Server unter Linux läuft.

### Ein langsamer Datenträger {#a-slow-disk}

Unter „Ergebnisse“ steht „Langsame Ticks mit Wartezeit auf Datenträger oder Thread“. Prüfe, ob zu dieser Zeit eine Sicherung oder ein anderes Programm auf den Datenträger zugegriffen hat, und speichere die Welt auf einer SSD.

## 4. Prüfen, ob es geholfen hat {#4-check-that-it-worked}

Führe `/tps` nach 10 Sekunden noch einmal aus. Die ersten beiden TPS-Werte und die MSPT stammen aus den letzten Sekunden. In die anderen Werte fließt die Zeit mit den Lags noch ein.

## Wenn du Hilfe brauchst {#if-you-need-help}

`/diag` untersucht den Server 10 Sekunden lang und schreibt eine Textdatei nach `debug/diag/`, die du weitergeben kannst. Der Befehl benötigt Berechtigungsstufe 4. Lies die Datei, bevor du sie teilst. Was sie enthält, steht unter [Eine Diagnosedatei weitergeben](profiling.md#a-file-to-hand-over).
