---
title: Karten von Welten und Generatoren
description: Erstelle PNG-Bilder einer gespeicherten Welt oder des Geländes eines Generators von oben, im Querschnitt oder in 3D. Prüfe, ob ein Generator immer dieselben Chunks erzeugt, und vergleiche die Bilder in der CI.
---

# Karten von Welten und Generatoren

Mit drei Befehlen kannst du Gelände ansehen und prüfen, ohne den Server oder das Spiel zu starten:

| Befehl | Funktion |
| --- | --- |
| `calcite --render WORLD` | Zeichnet eine gespeicherte Welt. |
| `calcite --render-generator PLUGIN` | Zeichnet das Gelände, das der Generator eines Plugins erzeugt. |
| `calcite --check-generator PLUGIN` | Erzeugt dieselben Chunks mehrmals und meldet, ob die Ergebnisse übereinstimmen. |

Gib für `PLUGIN` den Wert `vanilla` an, um den spielinternen Generator zu verwenden. Ohne `--out` landen die Bilder als PNG-Dateien im aktuellen Ordner.

![Karte von 512 × 512 Blöcken Vanilla-Gelände von oben](../../../../guide/images/map.png)

```sh
./calcite --render-generator vanilla --seed 5
```

```text
Drew 1024 chunks of minecraft:overworld, from -256, -256 to 255, 255, into vanilla-blocks.png (512 × 512 pixels)
```

## Eine gespeicherte Welt zeichnen {#draw-a-saved-world}

Gib den Ordner der Welt an:

```sh
./calcite --render world
```

Du erhältst eine Ansicht der gesamten gespeicherten Oberwelt von oben, mit Norden am oberen Bildrand. Dafür brauchst du nur die Welt. Weder eine Zustimmung zur EULA noch Plugins oder Spieldateien sind erforderlich.

- **Die Karte zeigt den gespeicherten Stand.** Läuft der Server, führe zuerst `save-all flush` in der Konsole aus. Während Calcite die Karte zeichnet, kann die Welt geöffnet bleiben.
- **Calcite liest die Welt nur aus.** Chunks aus älteren Versionen werden für das Bild aktualisiert. Die Welt bleibt unverändert.
- **Was sich nicht zeichnen lässt, bleibt transparent.** Das gilt für fehlende, unfertige und unlesbare Chunks sowie für Chunks, die eine neuere Version gespeichert hat. Für die letzten beiden Fälle gibt Calcite die Anzahl aus. Darunter können Chunks sein, die der Server gerade schreibt. Zeichne die Karte in diesem Fall noch einmal.

## Das Gelände eines Generators zeichnen {#draw-a-generator}

Für `PLUGIN` kannst du Folgendes angeben:

- eine fertige `.calcite`-Datei
- einen Ordner, den `calcite --pack-plugin` verarbeiten kann
- eine `.wasm`-Datei mit Manifest im selben Ordner
- den Ordner mit dem Quellcode des Plugins

```sh
./calcite --render-generator my_generator --seed 5 --area -512,-512,511,511
```

Calcite kopiert das Plugin vor dem Laden. So bleibt sein Ordner unverändert. Fehlt die WebAssembly-Version, baut Calcite das Plugin aus dem Quellcode. Dafür brauchst du Calx und das SDK. Das SDK muss an dem in der `calx.toml` des Plugins angegebenen Ort, neben dem Plugin-Ordner oder in `plugins/sdk` liegen. Der Plugin-Code läuft dann auf deinem Rechner ohne Sandbox. Gib daher nur Plugins an, denen du vertraust. Wie auf einem Server kann eine vorkompilierte native Bibliothek kein Gelände erzeugen. Mehr dazu unter [Weltgenerierung](../plugins/worldgen.md#when-it-runs).

Calcite erzeugt die Chunks wie bei `/pregen` in einem temporären Ordner, den es anschließend löscht. Die Spieldaten stammen aus dem Unterordner `cache` des aktuellen Ordners, wo auch der Server sie ablegt. Fehlen sie dort, stimmst du mit `eula=true` in `eula.txt` der [Minecraft-EULA](https://aka.ms/MinecraftEULA) zu und erlaubst so den Download.

## Optionen {#options}

Für `--render` und `--render-generator` stehen diese Optionen zur Verfügung:

| Option | Funktion | Standard |
| --- | --- | --- |
| `--view blocks` | Zeigt den höchsten Block jeder Säule. Hänge sind schattiert und Wasser wird mit zunehmender Tiefe dunkler. | Diese Ansicht |
| `--view biomes` | Gibt jedem Biom eine eigene Farbe. | |
| `--view heights` | Zeigt die Geländehöhe an. Bis zum Meeresspiegel ist die Karte blau, darüber folgen Grün, Gelb, Braun und Weiß. | |
| `--area X1,Z1,X2,Z2` | Legt die Blöcke an zwei gegenüberliegenden Ecken fest. | Der gesamte gespeicherte Bereich, bei Generatoren 512 × 512 Blöcke um 0, 0 |
| `--slice X1,Z1,X2,Z2` | Schneidet das Gelände entlang einer Linie auf und zeigt den Schnitt von der Seite. | Ansicht von oben |
| `--look YAW,PITCH` | Zeigt die Blöcke in 3D aus beliebiger Richtung. Dafür gibt es [weitere Optionen](#look-at-it-in-3d). | Ansicht von oben |
| `--y LOW,HIGH` | Legt den untersten und obersten Block für einen Querschnitt oder ein 3D-Bild fest. | Gesamte Höhe der Dimension |
| `--only BLOCKS` | Zeigt nur [diese Blöcke](#show-only-some-blocks). | Alle Blöcke |
| `--without BLOCKS` | Blendet diese Blöcke aus. | Alle Blöcke |
| `--dimension ID` | Wählt die Dimension, etwa `minecraft:the_nether`. | `minecraft:overworld` |
| `--scale N` | Fasst je N × N Blöcke zu einem Pixel zusammen. N darf höchstens 1024 sein. | 1 |
| `--out FILE.png` | Legt die Bilddatei fest. Eine vorhandene Datei wird überschrieben. | Ein neuer Name, etwa `world-the_nether-biomes.png` |

Für `--render-generator` gibt es außerdem diese Optionen:

| Option | Funktion | Standard |
| --- | --- | --- |
| `--seed N` | Legt den Seed der Welt fest, als Zahl oder Text wie in `server.properties`. | 0 |
| `--view density` | Zeichnet die mit `--function` angegebene Dichtefunktion. | |
| `--function ID` | Wählt die Dichtefunktion, etwa `minecraft:overworld/final_density`. | |
| `--y N` | Legt fest, auf welcher Höhe die Karte die Dichtefunktion zeigt. | 64 |

Die Farbnummer für Karten bestimmt die Farbe eines Blocks. Jedes Biom hat eine eigene Farbe. Calcite verwendet dafür eine eigene Farbpalette, die von der des Spiels abweicht. Bei Blöcken und Biomen aus Plugins oder Datenpaketen leitet Calcite die Farbe aus dem Namen ab. So bleibt sie in allen Bildern gleich.

## Einen Querschnitt zeichnen {#cut-through-the-ground}

Ein Querschnitt zeigt Höhlen, Überhänge und den Aufbau des Untergrunds. Der Anfang der Schnittlinie liegt links im Bild:

```sh
./calcite --render-generator vanilla --seed 5 --slice -256,0,255,0 --y -64,160
```

![Querschnitt durch 512 Blöcke Vanilla-Gelände mit unterirdischen Höhlen](../../../../guide/images/slice.png)

Die Linie kann in jede Richtung verlaufen. Das Bild ist so breit, wie die Linie lang ist. Luft ist transparent. Bei `--view biomes` ist die Farbe des Bioms dort heller, wo kein Block ist. `--view heights` und `--area` lassen sich nicht mit einem Querschnitt kombinieren.

## Eine Dichtefunktion darstellen {#look-at-a-density-function}

Der Vanilla-Generator und Datenpakete wie Terralith formen das Gelände mit Dichtefunktionen. Bei Werten über 0 entsteht Stein, darunter Luft oder Wasser. Mit `--view density` siehst du die Werte einer solchen Funktion. Werte über 0 sind braun, Werte darunter blau und 0 ist weiß. Hier siehst du denselben Querschnitt wie oben:

```sh
./calcite --render-generator vanilla --seed 5 --slice -256,0,255,0 --y -64,160 --view density --function minecraft:overworld/final_density
```

![Werte der endgültigen Dichtefunktion im selben Querschnitt, im Boden braun und in der Luft blau](../../../../guide/images/density.png)

```text
Drew a slice of minecraft:overworld/final_density, from -256, 0 to 255, 0 and height -64 to 160, into vanilla-density-slice.png (512 × 225 pixels)
Its values go from -0.45833334 to 0.43309215: blue below 0, brown above 0, and white at 0
```

Die kräftigste Farbe entspricht dem Wert im Bild, der am weitesten von 0 entfernt ist. Deshalb können zwei Bilder trotz unterschiedlicher Werte gleich aussehen. Die letzte Ausgabezeile zeigt den Unterschied.

## Gelände in 3D ansehen {#look-at-it-in-3d}

Mit `--look` siehst du die Blöcke in ihrer tatsächlichen Form. Gib die horizontale Blickrichtung und die Neigung in Grad an. Das sind die beiden Zahlen hinter „Facing“ in der F3-Anzeige des Spiels. Bei einer Blickrichtung von 0 schaust du nach Süden, bei 90 nach Westen, bei 180 nach Norden und bei -90 nach Osten. Mit einer Neigung von 90 schaust du senkrecht nach unten.

```sh
./calcite --render-generator vanilla --seed 5 --area -128,-128,127,127 --look 45,30
```

![256 × 256 Blöcke Vanilla-Gelände in 3D mit Höhlen und Seen an den Schnittflächen](../../../../guide/images/3d.png)

Ohne weitere Angaben erhältst du eine isometrische Ansicht des gesamten Bereichs. Diese Optionen kannst du zusätzlich verwenden:

| Option | Funktion | Standard |
| --- | --- | --- |
| `--fov DEGREES` | Zeichnet eine perspektivische Ansicht mit einem vertikalen Blickwinkel von 1 bis 170 Grad. | Isometrisch, mit `--from` 70 Grad |
| `--from X,Y,Z` | Legt die Kameraposition fest. | So, dass alles ins Bild passt |
| `--size W,H` | Legt Breite und Höhe des Bildes in Pixeln fest. | 1280,960 |
| `--structures` | Zeichnet je einen Rahmen um jedes Bauwerk und um jedes seiner Teile. | Keine Rahmen |
| `--structure ID` | Zeigt ein einzelnes Bauwerk ohne Umgebung. | Gesamter Bereich |

- **Jeder Block hat eine Farbe.** Es ist seine Kartenfarbe, oben etwas heller als an den Seiten. Texturen, Beleuchtung, Schatten, Kreaturen und andere Entitäten fehlen.
- **Wasser, Glas, Eis und Schleim sind durchscheinend.** Die Transparenz bleibt unabhängig von der Schichtdicke gleich.
- **Für einen Blick unter die Oberfläche** blendest du mit `--y` die oberen Schichten aus, etwa mit `--y -64,30`.
- **Um näher heranzurücken,** erstelle zuerst ein Bild mit `--fov`. Calcite gibt dann die Kameraposition aus. Davon ausgehend kannst du mit `--from` eine neue Position wählen.
- **Weitere Ansichten.** Mit `--view biomes` und `--view heights` änderst du die Farben bei gleicher Form. `--view density`, `--slice` und `--scale` lassen sich nicht mit `--look` kombinieren.

`--structure` sucht im angegebenen Bereich nach dem Bauwerk. Gibt es mehrere Treffer, wählt Calcite das Bauwerk, das der Mitte am nächsten liegt:

```sh
./calcite --render-generator vanilla --seed 5 --area 0,512,511,1023 --look 45,30 --structure minecraft:village_plains
```

![Ein einzelnes Dorf im Ebenenbiom in 3D mit Häusern, Wegen und Feldern](../../../../guide/images/village.png)

Gibt es keinen Treffer, listet Calcite die vorhandenen Bauwerke auf.

## Nur bestimmte Blöcke anzeigen {#show-only-some-blocks}

Mit `--only` und `--without` kannst du auf Karten, in Querschnitten und in 3D Blöcke und Block-Tags angeben. Trenne die Einträge durch Kommas. Ein Tag beginnt mit `#`. Setze es in Anführungszeichen, da die meisten Shells sonst den Rest der Zeile als Kommentar behandeln. So findest du Diamanten:

```sh
./calcite --render-generator vanilla --seed 5 --area -64,-64,63,63 --look 45,30 --only "#minecraft:diamond_ores"
```

Bei gespeicherten Welten braucht Calcite für Tags die Spieldaten aus derselben Quelle wie bei Generatoren. Tags aus den Datenpaketen der Welt erkennt Calcite nicht.

## Einen Generator prüfen {#check-a-generator}

Ein Generator muss denselben Chunk immer gleich erzeugen, unabhängig von der Reihenfolge der Anfragen und der Anzahl der beteiligten Threads. Sonst erhalten zwei Server mit demselben Seed unterschiedliche Welten.

```sh
./calcite --check-generator my_generator --seed 5
```

```text
The same with --workers 1,4,8, and with --workers 8 in reverse order. Chunks: 1024 of minecraft:overworld, from -256, -256 to 255, 255
```

Calcite erzeugt die Chunks mit 1, 4 und 8 Threads und anschließend noch einmal mit 8 Threads in umgekehrter Reihenfolge. Dabei vergleicht es Blöcke, Biome und Entitäten mit denen des ersten Durchlaufs. Mit `--workers 1,16` kannst du andere Threadzahlen ausprobieren. Bis zu 8 Werte sind möglich. Auch `--seed`, `--area` und `--dimension` stehen zur Verfügung.

Bei einer Abweichung nennt Calcite den betroffenen Chunk und den ersten abweichenden Block oder das erste abweichende Biom. Der Befehl endet mit Status 1:

```text
Chunk 3, -2 isn't the same with --workers 4 as with --workers 1
The block at 51, 64, -27 was minecraft:granite and is now minecraft:diorite
```

Meist liegt es daran, dass das Plugin zwischen Chunks einen Zustand beibehält, etwa einen Zähler oder einen eigenen Zufallsgenerator. Verwende stattdessen [`worldgen_seed()`](../plugins/worldgen.md#calls).

Eine Ausnahme deckt die Prüfung nicht ab. Auf einem Server mit Spielern werden Bäume und Erze wie in Vanilla in der Reihenfolge platziert, in der die Chunks angefordert werden. An Chunkgrenzen kann sich das Ergebnis daher von Lauf zu Lauf unterscheiden. Die Prüfung platziert sie wie `/pregen` nach Position.

## Bilder in der CI vergleichen {#compare-pictures-in-ci}

Dieselben Chunks ergeben eine bis aufs Byte identische Datei. An einem Bild im Plugin-Repository kannst du daher erkennen, wenn sich das Gelände ändert. Erstelle das Bild mit festem Seed und festem Bereich, checke es ein und lass die CI die Datei mit einem neu erzeugten Bild überschreiben:

```sh
set -e
curl -fsSL https://calcitemc.com/download/archive/calcite-linux-x64.tar.gz | tar xz
cd calcite
echo eula=true > eula.txt
./calcite --check-generator ../my_generator.calcite --seed 5
./calcite --render-generator ../my_generator.calcite --seed 5 --out ../maps/blocks.png
./calcite --render-generator ../my_generator.calcite --seed 5 --slice -256,0,255,0 --out ../maps/slice.png
cd ..
git diff --exit-code -- maps
```

Das Skript bricht beim ersten fehlgeschlagenen Befehl ab. Sobald sich ein Bild geändert hat, schlägt `git diff` fehl. Ist die Änderung beabsichtigt, checke die neuen Bilder ein. Im Pull Request siehst du sie dann neben den alten.

- Behalte den Ordner `cache` zwischen den Durchläufen bei. So werden die Spieldaten nur einmal heruntergeladen.
- Auch eine neuere Calcite- oder Minecraft-Version kann ein Bild verändern. Erzeuge die Bilder bei einem Versionswechsel neu.
- Mit [ImageMagick](https://imagemagick.org) kannst du die Unterschiede zwischen zwei Bildern sichtbar machen. Führe dazu `compare before.png after.png difference.png` aus.

Ein Bild erfasst nur den sichtbaren Ausschnitt. `--check-generator` vergleicht jeden Block, allerdings nur zwischen den eigenen Durchläufen. Änderungen zwischen zwei Plugin-Versionen erkennt die Prüfung nicht.

## Grenzen {#limits}

- **Bildgröße.** Maximal 67.108.864 Pixel, etwa 8.192 × 8.192. Größere Bilder lehnt Calcite vor dem Zeichnen ab. Bei Karten und Querschnitten nennt die Meldung den kleinsten passenden Wert für `--scale`. In 3D verringerst du `--size`.
- **Chunks pro Generatorlauf.** Maximal 262.144, das entspricht 8.192 × 8.192 Blöcken.
- **Arbeitsspeicher.** Für das größtmögliche Bild einer gespeicherten Welt braucht Calcite etwa 700 MB. Ein Generator braucht für 1.024 Chunks etwa 600 MB und für 16.384 etwa 1,1 GB.
- **Dauer.** Auf einem Intel Core i9-13900K mit 32 Threads dauert das Zeichnen einer Generatorkarte mit 1.024 Chunks weniger als eine Sekunde, mit 16.384 Chunks 4,5 Sekunden. Die Prüfung von 1.024 Chunks dauert etwa 6 Sekunden.
- **In 3D.** Maximal 4.096 Chunks, also 1.024 × 1.024 Blöcke, bei höchstens 16.384 Pixeln pro Bildseite. Auf demselben Prozessor brauchen 1.024 Chunks etwa 600 MB und 1,3 Sekunden, 4.096 Chunks etwa 900 MB und 2,5 Sekunden. Bei maximaler Bildgröße sind es für Letztere 1 GB und 10 Sekunden.

Lässt sich ein Befehl nicht ausführen, gibt er den Grund an und endet mit Status 1. Mit Strg+C brichst du den Befehl ab. Dabei entfernt er die angelegten Dateien.
