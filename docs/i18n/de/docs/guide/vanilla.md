---
title: Umzug von Vanilla oder Paper
description: Übertrage deine Minecraft-Welt von einem Vanilla- oder Paper-Server und wieder zurück. Mit Ersatz für Plugins von Paper und den Prüfungen, mit denen Calcite an Vanilla gemessen wird.
---

# Umzug von Vanilla oder Paper

Calcite liest und schreibt das Weltformat von Vanilla, einschließlich Regionsdateien, `level.dat`, Spielerdaten und aller weiteren Dateien. Du kannst also mit einer Welt von einem Vanilla- oder Paper-Server zu Calcite wechseln und wieder zurück.

## Eine Welt übertragen {#moving-a-world}

### Zu Calcite {#to-calcite}

1. Stoppe den alten Server und kopiere seinen gesamten Ordner an einen sicheren Ort.
2. [Installiere Calcite](start.md) in einem neuen Ordner, starte es einmal und stoppe es wieder.
3. Lösche die neue Welt, also `world` im Ordner von Calcite, und kopiere die alte an ihre Stelle. Heißt sie anders, trage den Namen in `server.properties` bei `level-name` ein.
4. Um die Einstellungen und Spielerlisten zu behalten, kopiere auch `server.properties`, `ops.json`, `whitelist.json`, `banned-players.json` und `banned-ips.json`.
5. Starte Calcite.

Hast du Calcite unter Linux als root installiert oder verwendest du Docker, müssen die kopierten Dateien dem Benutzer gehören, unter dem der Server läuft. Beim Installationsprogramm ist das `calcite`, im [Docker-Image](docker.md#data) die UID 1000.

Beim Wechsel von Paper:

- Plugins für Bukkit, Spigot und Paper laufen nicht auf Calcite. Auch ihre Daten und die eigenen Einstellungen von Paper liest Calcite nicht. Hier steht, [was du stattdessen verwenden kannst](#plugins-to-use-instead-of-papers).
- Eine Welt aus Paper 26.4.1 kannst du direkt öffnen. Paper speichert Seed, Spielregeln, Wetter, Zeit, den fahrenden Händler und geplante Funktionen für jede Dimension im jeweiligen Ordner. Calcite übernimmt die Werte der Oberwelt für die ganze Welt. Die Paper-eigenen Dateien bleiben unverändert.
- Ein [aus Java konvertiertes Plugin](configuration.md#plugins-converted-from-java) findet wieder, was es für jede Welt gespeichert hat, zum Beispiel Homes. Es bekommt die UUID jeder Welt aus Papers `data/paper/metadata.dat` im Ordner der Dimension. Kopiere diese Datei also mit.
- Paper vor 26.1 bewahrt den Nether und das Ende außerhalb des Weltordners auf. Kopiere `world_nether/DIM-1` und `world_the_end/DIM1` als `DIM-1` und `DIM1` in den Weltordner, bevor Calcite die Welt zum ersten Mal öffnet. Sonst erzeugt Calcite einen neuen Nether und ein neues Ende.
- Hat Calcite eine solche Welt bereits geöffnet und war noch niemand im neuen Nether und Ende, stoppe es. Kopiere dann die Ordner `region`, `entities` und `poi`, soweit vorhanden, aus `world_nether/DIM-1` nach `world/dimensions/minecraft/the_nether` und aus `world_the_end/DIM1` nach `world/dimensions/minecraft/the_end`. Dauerhaft geladene Chunks und Weltgrenzen werden so nicht übernommen.

### Zurück zu Vanilla oder Paper {#back-to-vanilla-or-paper}

1. Stoppe Calcite mit `stop`. Ist es abgestürzt, starte es noch einmal und stoppe es dann. Beim Start überträgt es die letzten Momente vor dem Absturz zurück in die Welt.
2. Kopiere den gesamten Ordner an einen sicheren Ort.
3. Kopiere den Weltordner in den anderen Server und ersetze damit dessen Welt. Dieser Server muss dieselbe Minecraft-Version wie Calcite oder eine neuere verwenden.

Blöcke, die Plugins von Calcite hinzugefügt haben, fehlen dort.

Eine Welt, die aus Paper 26.4.1 stammt, läuft dort mit den Spielregeln, der Zeit, dem Wetter und den geplanten Funktionen weiter, die Paper zuletzt gespeichert hat. In Calcite vorgenommene Änderungen daran werden nicht übernommen.

### Ältere Welten {#older-worlds}

Calcite aktualisiert ältere Welten genauso wie Vanilla und wendet dabei die Datenkorrekturen von Vanilla ab Version 1.9 an. Wie Vanilla behandelt Calcite ältere Daten so, als stammten sie aus Version 1.9. Welten im McRegion-Format aus der Zeit vor Version 1.2 lassen sich nicht öffnen. Eine einmal aktualisierte Welt lässt sich in der älteren Version nicht mehr öffnen.

## Ersatz für Plugins von Paper {#plugins-to-use-instead-of-papers}

Plugins für Bukkit, Spigot und Paper laufen nicht auf Calcite. Die Plugins in der Tabelle erledigen dieselbe Aufgabe oder einen Teil davon. Installiere sie mit `/plugin install` und dem Namen aus der Tabelle und führe dann `/restart` aus ([Plugins installieren](installing-plugins.md)).

| Auf Paper | Auf Calcite | Funktion |
| --- | --- | --- |
| Chunky | Eingebaut: [`/pregen`](../pregen.md) | Generiert Chunks, bevor Spieler sie erreichen, mit den Unterbefehlen von Chunky |
| spark | Eingebaut: [`/profile`](profiling.md) | Zeigt, was Zeit kostet, wenn der Server laggt |
| Anti-Xray von Paper, Orebfuscator | Eingebaut: [`hide-ores`](configuration.md#anti-xray) | Verbirgt Erze und Truhen vor Spielern, bis sie sie sehen können |
| EssentialsX | [`calcentials`](https://calcitemc.com/de/plugins/calcentials) | Homes, Warps, Spawn, `/back`, Teleportanfragen, Post, Geld, Kits, Gefängnisse, Stummschalten und AFK |
| LuckPerms | [`luxperms`](https://calcitemc.com/de/plugins/luxperms) | Ränge, Berechtigungen, Präfixe und Suffixe, im Spiel oder in einem Web-Editor. Importiert Exporte aus LuckPerms. Benötigt Calcite 1.2 |
| WorldEdit | [`caledit`](https://calcitemc.com/de/plugins/caledit) | Auswählen, Setzen, Ersetzen, Kopieren, Einfügen und Rückgängigmachen, mit Pinseln und den `.schem`-Dateien von WorldEdit. Befehle haben nur einen Schrägstrich: `/set` statt `//set` |
| ViaVersion, ViaBackwards | [`refract`](https://calcitemc.com/de/plugins/refract) | Lässt Spieler mit Java Edition 1.8 und neuer beitreten |
| Geyser, Floodgate | [`bedrock`](https://calcitemc.com/de/plugins/bedrock), [`bedrock_identity`](https://calcitemc.com/de/plugins/bedrock_identity) | Lässt Bedrock-Spieler beitreten. Der Server braucht dafür Java 21 und muss unter Windows oder Linux mit einem x86-64-Prozessor laufen. Es ist eine Vorabversion und benötigt `hot-restart=false` in `calcite.properties` |
| dynmap, BlueMap, squaremap | [`atlas`](https://calcitemc.com/de/plugins/atlas) | Eine Karte der Welt mit den Spielern, in einem Browser auf dem Rechner des Servers |
| dynmap, BlueMap, squaremap | [`sunstone`](https://calcitemc.com/de/plugins/sunstone) | Eine 3D-Karte im Browser unter der Adresse, über die Spieler beitreten. Benötigt Calcite 1.2 |
| AuctionHouse, QuickShop | [`mercato`](https://calcitemc.com/de/plugins/mercato) | Auktionen, Truhenläden und Handel zwischen Spielern |
| PlaceholderAPI | [`placeholderapi`](https://calcitemc.com/de/plugins/placeholderapi) | Platzhalter wie `%player_name%` für Plugins von Calcite. Erweiterungen für Paper funktionieren nicht |
| SkinsRestorer | [`calskins`](https://calcitemc.com/de/plugins/calskins) | Ändert die Skins der Spieler |
| Plugins, die die Gegenstände toter Spieler in ein Grab legen | [`universal_graves`](https://calcitemc.com/de/plugins/universal_graves) | Bewahrt Gegenstände und XP in einem Grab am Todesort auf |
| GriefPrevention | [`chunkclaim`](https://calcitemc.com/de/plugins/chunkclaim) | Lässt Spieler Chunks beanspruchen, damit andere dort nicht bauen können. Nur Windows |
| DecentHolograms, FancyHolograms | [`fancyholograms`](https://calcitemc.com/de/plugins/fancyholograms) | Schwebende Texte, Gegenstände und Blöcke. Nur Windows |
| Citizens, FancyNpcs | [`fancynpcs`](https://calcitemc.com/de/plugins/fancynpcs) | Figuren, die in der Welt stehen und beim Anklicken Befehle ausführen. Nur Windows |
| InvSee++ | [`invseeplusplus`](https://calcitemc.com/de/plugins/invseeplusplus) | Öffnet das Inventar und die Endertruhe anderer Spieler. Nur Windows |
| TAB, MiniMOTD | [`tabmotd`](https://calcitemc.com/de/plugins/tabmotd) | Text über und unter der Spielerliste und der Text des Servers in der Serverliste. Nur Windows |

Im Store gibt es kein Plugin für geschützte Gebiete (wie WorldGuard), ein Protokoll der Blockänderungen zum Zurücksetzen (CoreProtect) oder weitere Welten (Multiverse).

[Minecraft-Server-Software](https://calcitemc.com/de/minecraft-server-software) vergleicht Calcite mit Paper und anderen Servern.

## So prüft Calcite die Übereinstimmung {#how-its-checked}

Überall dort, wo Spieler, Farmen oder Datenpakete einen Unterschied bemerken könnten, soll sich Calcite bis aufs Bit genau wie Vanilla verhalten. Ausnahmen sind Fehler und Exploits in Vanilla, die Calcite behebt und dokumentiert.

Ein Testsystem führt den Servercode von Vanilla und Calcite mit denselben Eingaben aus und vergleicht die Ergebnisse Bit für Bit. Auch bei Gleitkommazahlen vergleicht es die Bitmuster, sodass schon die kleinste Abweichung als Fehler zählt. Die Vanilla-Ergebnisse werden einmal aufgezeichnet und ihre Hashwerte ins Repository eingecheckt. Bei jeder Änderung wird Calcite daran gemessen. Die Tests decken unter anderem folgende Bereiche ab:

- **Weltgenerierung.** Für alle Seeds im Testraster stimmen Oberwelt, Nether und Ende in den Tests zur Weltgenerierung Block für Block mit Vanilla überein. Mit Terralith und Terratonic stimmen in allen 264 stichprobenartig geprüften Chunks sämtliche Blöcke überein, für die Vanilla ein eindeutiges Ergebnis vorgibt. Unterschiede gibt es nur bei Blöcken, deren Platzierung von der Reihenfolge abhängt, in der die Chunks dekoriert werden. Auch Vanilla legt diese Reihenfolge nicht fest.
- **Licht.** In allen Tests erhält jeder Block dieselbe Lichtstufe von 0 bis 15 wie in Vanilla.
- **Protokoll.** In den Tests zur Anmeldung und Konfiguration stimmt jedes Paket mit Vanilla überein. Mit Mojangs eigenem Client kannst du dem Server beitreten, herumlaufen und chatten.
- **Spielstände.** Eine in Vanilla erstellte Welt lässt sich in Vanilla wieder öffnen, nachdem Calcite sie geladen und gespeichert hat.
- **Synchronität.** Spielst du eine auf mehreren Threads aufgezeichnete Sitzung auf einem einzigen Thread ab, erhältst du dieselben Pakete und Protokollzeilen.

Wie das Testsystem funktioniert und wie du es ausführst, erfährst du in der [README des Testsystems](../../../../../rig/README.md).

## Datenpakete {#data-packs}

Calcite lädt die Datenpakete aus dem Ordner `datapacks` der Welt samt Overlays und Filtern genauso wie Vanilla. Auch Pakete zur Weltgenerierung wie Terralith und Terratonic erzeugen dasselbe Gelände wie in Vanilla. Die Vanilla-Daten stammen aus Mojangs Client-JAR. Calcite liest sie aus einer vorhandenen Spielinstallation oder lädt sie bei der ersten Verwendung herunter. Calcite enthält weder Code noch Spielinhalte von Mojang.

## Bewusste Abweichungen {#deliberate-differences}

Jede bewusste Abweichung von Vanilla ist zusammen mit den zugehörigen Testfällen dokumentiert. So kann keine Korrektur einen fehlgeschlagenen Test verdecken und kein fehlgeschlagener Test als Korrektur durchgehen. Jede Abweichung gehört zu einer Kategorie. Calcite behebt einen Vanilla-Fehler (`bug`), schließt eine ausnutzbare Lücke (`exploit`), bietet zusätzliche Funktionen (`feature`), gibt sich als Calcite zu erkennen (`identity`) oder nutzt eine Optimierung, die nur das Testsystem bemerkt (`performance`). Unter `platform` fallen Fälle, in denen Vanillas Verhalten von der JVM oder dem System abhängt.

<!-- differences -->

Die Liste aller Abweichungen mit den jeweiligen Testfällen findest du unter [`rig/differences/`](../../../../../rig/differences/README.md).
