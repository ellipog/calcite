---
title: Chunks vorgenerieren
description: Generiere die Chunks einer Minecraft-Welt mit /pregen, bevor Spieler sie erkunden, damit niemand auf neues Gelände warten muss. Die Unterbefehle sind die der Mod Chunky.
---

# Chunks vorgenerieren

Wie mit der Mod Chunky kannst du mit Calcite die Chunks eines Gebiets im Voraus generieren. Wer das Gebiet später erkundet, muss dann nicht auf die Weltgenerierung warten. Die Funktion ist eingebaut, du musst nichts installieren. Der Befehl lautet `/pregen`. Die Unterbefehle kennst du vielleicht schon von Chunky. Nur die Konsole und Operatoren der Stufe 4 können ihn verwenden, da er alle Threads für die Weltgenerierung stundenlang auslasten kann.

## Schnellstart {#quick-start}

```
pregen radius 5000
pregen start
```

Damit generierst du alle Chunks in einem Quadrat mit einem Radius von 5.000 Blöcken um 0, 0. Im Spiel gilt das für die Dimension, in der du dich befindest, in der Konsole für die Oberwelt. Die Konsole meldet alle 5 Sekunden den Fortschritt. Das Dashboard zeigt Fortschritt und Geschwindigkeit. Bei einem Radius von 2.000 Blöcken sieht die deutsche Konsolenausgabe zum Beispiel so aus:

```
Vorgenerierung in minecraft:overworld: 36.466 von 62.500 Chunks (58,35 %), 2.071 pro Sekunde, 19 s vergangen, noch 13 s, bei 63, 30
Vorgenerierung in minecraft:overworld abgeschlossen: 62.500 Chunks in 31 s, 1.956 pro Sekunde
```

## Gebiet auswählen {#choosing-what-to-generate}

Jeder Spieler und die Konsole haben eine eigene Auswahl. Wie bei Chunky ist anfangs ein Quadrat mit einem Radius von 500 Blöcken um 0, 0 ausgewählt, das Region für Region generiert wird. Wenn ein Spieler den Server verlässt, verfällt seine Auswahl. Mit den folgenden Befehlen änderst du die Auswahl für den nächsten Aufruf von `pregen start`.

| Befehl | Wirkung |
| --- | --- |
| `pregen dimension <dimension>` | Wählt die Dimension, etwa `minecraft:the_nether`. Auch der Chunky-Befehl `pregen world <dimension>` funktioniert. Bis du eine Dimension festlegst, gilt die, in der du dich befindest. |
| `pregen center [<x> <z>]` | Setzt den Mittelpunkt in Blockkoordinaten. Ohne `x` und `z` wird deine aktuelle Position zum Mittelpunkt. |
| `pregen spawn` | Setzt den Mittelpunkt auf den Spawnpunkt der Welt. |
| `pregen radius <radius> [<radius_z>]` | Legt den Radius in Blöcken fest. Für ein Rechteck oder eine Ellipse kannst du entlang der `z`-Achse einen anderen Radius angeben. |
| `pregen shape <shape>` | Wählt die Form. Möglich sind `square`, `rectangle`, `circle`, `ellipse`, `diamond`, `triangle`, `pentagon`, `hexagon` und `star`. Beim Dreieck, Fünfeck, Sechseck und Stern zeigt die erste Spitze nach Norden. |
| `pregen pattern <pattern>` | Bestimmt die Reihenfolge. `region` verarbeitet jeweils die 32 × 32 Chunks einer Regionsdatei und schreibt jede Datei in einem Durchgang. Das ist am schnellsten. `concentric` arbeitet sich in quadratischen Ringen von innen nach außen vor, `spiral` in einer Spirale vom Mittelpunkt aus und `loop` Zeile für Zeile. |
| `pregen worldborder` | Wählt ein Quadrat in der Größe der größtmöglichen Weltgrenze, mit einem Radius von 29.999.984 Blöcken um 0, 0. Die tatsächliche Weltgrenze spielt dabei keine Rolle. |
| `pregen selection` | Zeigt die aktuelle Auswahl und die Anzahl der darin enthaltenen Chunks an. |

Ein Chunk gehört zum Gebiet, wenn sein Mittelpunkt innerhalb der gewählten Form liegt.

## Aufgaben steuern {#running-tasks}

| Befehl | Wirkung |
| --- | --- |
| `pregen start` | Startet die Generierung der Auswahl. Pro Dimension kann jeweils eine Aufgabe laufen. |
| `pregen pause` | Pausiert alle Aufgaben, sobald die gerade bearbeiteten Chunks fertig sind. |
| `pregen continue` | Setzt alle pausierten Aufgaben fort. |
| `pregen cancel` | Bricht alle Aufgaben ab. |
| `pregen progress` | Zeigt den Fortschritt jeder Aufgabe an. |
| `pregen quiet <seconds>` | Legt fest, wie oft die Konsole den Fortschritt meldet. Standardmäßig alle 5 Sekunden. |
| `pregen silent` | Schaltet die Fortschrittsmeldungen in der Konsole und im Chat des Spielers, der die Aufgabe gestartet hat, aus oder wieder ein. Start, Abschluss, Pausen und Abbruch werden weiterhin gemeldet. |

Wer eine Aufgabe startet, erhält im Chat nach jedem weiteren Zehntel und beim Abschluss eine Meldung. Wie bei anderen Vanilla-Befehlen erfahren Operatoren, wenn jemand eine Aufgabe startet, pausiert, fortsetzt oder abbricht.

## So funktioniert es {#how-it-works}

Eine Aufgabe hält bis zu 1.024 Chunks gleichzeitig geladen. Ist niemand online, sind es 64 pro Generierungsthread, insgesamt mindestens 192 und höchstens 1.536. Die Aufgabe lädt jeden Chunk mit einem eigenen Ticket und gibt es frei, sobald der Chunk vollständig generiert und beleuchtet ist. Anschließend speichert und entlädt der Server den Chunk. So bleibt der Speicherbedarf auch bei großen Gebieten konstant. Bereits vollständig generierte und gespeicherte Chunks liest der Server von der Festplatte.

Aufgaben überstehen Neustarts und Abstürze. Calcite speichert den Fortschritt in der Datei `data/calcite/pregen.dat` im Weltordner, wenn eine Aufgabe startet, pausiert, fortgesetzt, abgebrochen oder abgeschlossen wird. Außerdem speichert Calcite ihn während der Ausführung alle 30 Sekunden und bei jedem Speichern der Welt. Beim Serverstart arbeiten die Aufgaben an der letzten Stelle weiter. Pausierte Aufgaben bleiben pausiert. Die zuletzt bearbeiteten Chunks werden erneut generiert oder eingelesen.

Wird ein Plugin deaktiviert, das die Chunks einer Dimension generiert, pausiert die Aufgabe dort und meldet das. Repariere das Plugin, starte den Server neu und führe `pregen continue` aus.

Spieler haben Vorrang. Während in der Dimension Chunks für einen Spieler geladen werden, etwa beim Beitritt oder beim Erkunden neuer Gebiete, beginnt die Aufgabe keine neuen Chunks. In der deutschen Fortschrittsmeldung steht dann `Spieler haben Vorrang`. Sobald die Chunks des Spielers geladen sind, geht es weiter. Auf unserem Testrechner hatte ein echter Client mit Sichtweite 32 beim Beitritt ohne Vorgenerierung nach 2,8 s bereits 90 % seiner Chunks erhalten. Mit laufender Vorgenerierung dauerte es 3,5 bis 3,7 s.

Ein vorgenerierter Chunk ist der Chunk, der beim Erkunden durch einen Spieler entstanden wäre, abgesehen von Einzelheiten wie Erzen und Granitflecken. Diese hängen wie bei Vanilla von der Reihenfolge ab, in der Chunks generiert werden. Sie können sich dort unterscheiden, wo zwei Vorgenerierungen aneinandergrenzen oder eine neu gestartet wurde.

Auf unserem Testrechner generieren 32 Threads in der Oberwelt einer neuen Welt rund 2.000 Chunks pro Sekunde. Bei einem Radius von 2.000 Blöcken sind das 62.500 Chunks in 31 Sekunden. Der Server belegt dabei höchstens 764 MB. Die Vorgenerierung läuft so schnell, wie Calcite Chunks generieren kann. Mehr Kerne beschleunigen sie also. Mit `chunk-workers` in calcite.properties legst du die Anzahl der Threads für die Chunk-Generierung fest.

Der [Rechner für die Vorgenerierung](https://calcitemc.com/de/pregeneration-calculator) zeigt Chunks, Dauer und Speicherplatz für einen Radius oder eine Weltgrenze.

## Mit einer Grafikkarte {#with-a-graphics-card}

Eine Grafikkarte kann einen Großteil des Geländes jedes neuen Chunks berechnen, darunter Gestein, Höhlen sowie Wasser und Lava darin. Der Prozessor übernimmt weiterhin Biome, Oberfläche, Erze, Strukturen, Pflanzen und Licht. Als der Server auf vier Kernen eines Core i9-13900K lief, nahm eine RTX 4090 dem Prozessor bei der Vorgenerierung der Oberwelt 5 bis 10 % der Arbeit ab. Je größer der Anteil der Geländeberechnung, desto größer die Entlastung. Eine im Prozessor integrierte Grafikeinheit kann dafür zu langsam sein.

Standardmäßig ist die Funktion deaktiviert. Du steuerst sie über `gpu-worldgen` in calcite.properties.

| `gpu-worldgen` | Wann die Grafikkarte zum Einsatz kommt |
| --- | --- |
| `off` | Nie. Das ist die Standardeinstellung. |
| `pregen` | Solange `/pregen` läuft. Eine Minute danach gibt Calcite die Karte frei und generiert Chunks wieder auf dem Prozessor. |
| `always` | Für jeden neuen Chunk, auch während des Spiels. |

Um eine Welt vor der Freigabe des Servers zu generieren, setze `gpu-worldgen=pregen`, starte den Server und gib vor dem ersten Beitritt in der Konsole `pregen start` ein. Anschließend musst du nichts zurückstellen. Nach Abschluss der Aufgabe verwendet der Server die Karte nicht mehr.

Mit und ohne Grafikkarte entstehen dieselben Chunks. Vor dem ersten Einsatz lässt Calcite die Karte einige Tausend Berechnungen durchführen. Weicht auch nur ein Ergebnis von dem des Prozessors ab, verwendet Calcite die Karte nicht. Danach berechnet die Karte jeden Chunk zweimal. Die ersten 16 Chunks und anschließend jeden 16. Chunk berechnet zusätzlich der Prozessor. Weichen zwei Ergebnisse für denselben Chunk voneinander ab, setzt Calcite die Karte bis zum nächsten Serverstart außer Betrieb und vermerkt das im Log. So fallen sporadische Fehler auf, bevor ein fehlerhafter Chunk in die Welt gelangt. Macht die Karte aber zweimal denselben Fehler, fällt das erst auf, wenn auch der Prozessor den Chunk berechnet. Bis dahin können fehlerhafte Chunks in die Welt gelangen. Im Log stehen dann die Regionsdateien mit Chunks, die die Karte generiert hat. So kannst du sie erneut generieren lassen. Verwende keine instabile oder zu stark übertaktete Karte.

Die Karte braucht einen OpenCL-Treiber. Unter Windows gehört er üblicherweise zum Grafiktreiber, unter Linux gibt es dafür unter Umständen ein eigenes Paket. Außerdem muss die Karte mit doppelter Genauigkeit rechnen können. Apples Grafikeinheiten unterstützen das nicht. Getestet wurde die Funktion auf je einer Karte von NVIDIA und AMD. Hast du mehrere Karten, kannst du mit `gpu-worldgen-device` einen Teil des Namens angeben, etwa `nvidia`. Beim ersten Einsatz braucht der Treiber einige Sekunden zum Kompilieren. Bis dahin generiert der Prozessor die Chunks.

Der Server wartet nie auf die Karte. Wird ein Chunk nicht rechtzeitig fertig, generiert ihn der Prozessor. Fehlt die Karte oder der Treiber, nennt der Server den Grund und lässt alles auf dem Prozessor laufen. Der Treiber läuft in einem eigenen Prozess. Stürzt er ab oder hängt er, läuft der Server weiter. Nach einigen Sekunden versucht er es erneut. Nach drei Fehlschlägen in Folge verzichtet er auf die Karte.

Manche Chunks generiert immer der Prozessor. Dazu gehören Chunks, deren Gelände an benachbarte Chunks aus älteren Versionen angepasst wird, und Chunks in Dimensionen, deren Datenpaket Berechnungen erfordert, die die Karte nicht exakt ausführen kann. Bei manchen Datenpaketen berechnet die Karte nur einen Teil des Geländes einer Dimension, wodurch die Entlastung geringer ausfällt. Im Log steht, welche Dimensionen ganz oder teilweise ausgelassen werden und warum.
