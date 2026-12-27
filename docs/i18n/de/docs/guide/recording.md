---
title: Aufzeichnung und Wiedergabe
description: So zeichnest du Servereingaben auf und gibst sie deterministisch wieder.
---

# Aufzeichnung und Wiedergabe

Calcite kann alle Eingaben aufzeichnen, die der Server von außen erhält, und sie wiedergeben. Wenn ein Spieler einen Fehler entdeckt, kannst du ihn beliebig oft im selben Tick mit denselben Paketen reproduzieren. Nach einer Korrektur kannst du mit derselben Aufzeichnung prüfen, ob der Fehler behoben ist.

## Eingaben aufzeichnen {#record}

Trage in `calcite.properties` Folgendes ein:

```properties
record-inputs=true
```

Bei jedem Start legt der Server dann in `recordings/` ein neues Eingabeprotokoll mit dem Tagesdatum im Namen an. Auf `2026-10-28-1.inputs` folgt `-2` und so weiter. Das Protokoll erfasst, was der Server wann vom Netzwerk erhalten hat, jeden Tick, die Uhrzeit, die abgerufenen Zufallsbytes, Mojangs Antworten, jede Konsoleneingabe und die gelesenen Inhalte der Weltdateien. Alles steht in der Reihenfolge, in der der Server die Daten angefordert hat. Dazu kommt je ein Hash für jedes gesendete Paket und jede ausgegebene Protokollzeile.

Sind Plugins geladen, hält das Protokoll auch fest, welche Entscheidungen von der Zeitmessung abhingen. Das gilt für Aufrufe während eines Ticks ebenso wie beim Laden und Entladen. Erfasst wird, welche Aufrufe ihr Zeitlimit überschritten, welche der Server wegen eines aufgebrauchten Tickbudgets des Plugins übersprang und wann welcher Fehler auftrat. Bei der Wiedergabe gelten die aufgezeichneten Entscheidungen. So bricht der Server auch auf schnelleren oder langsameren Rechnern dieselben Aufrufe ab, überspringt dieselben Aufrufe und deaktiviert Plugins an denselben Stellen. Während der Aufzeichnung kannst du Plugins im laufenden Betrieb nicht neu laden.

Ein Plugin mit der Berechtigung `world_files`, etwa eines für Sicherungen, liest ganze Welten. Das Log enthält nur, wie viele Bytes jeder solche Lesevorgang geliefert hat, und deren Prüfsumme. Eine Wiedergabe kann dem Plugin den Inhalt nicht geben. Sie meldet das deshalb, sobald sie zu einem kommt, und stimmt ab dort nicht mehr überein.

Nach jedem Schleifendurchlauf schreibt ein eigener Thread das Protokoll auf die Festplatte. Der Tick muss darauf nie warten. Bei aktiver Aufzeichnung dauert die Hashberechnung für jeden gesendeten Chunk von 7 KB etwa eine Mikrosekunde. Bei ausgeschalteter Aufzeichnung entfällt dieser Aufwand.

Das Protokoll enthält die von Spielern gesendeten Daten und den privaten Schlüssel des Servers. Gib es nicht weiter.

## Aufzeichnung wiedergeben {#replay}

Starte den Server im selben Ordner mit der Protokolldatei:

```sh
./calcite --replay recordings/2026-10-28-1.inputs
```

Der Server läuft ohne Netzwerkzugriff. Alle externen Daten bezieht er aus dem Protokoll. Dabei prüft er, ob er dieselben Pakete sendet und dieselben Protokollzeilen ausgibt wie bei der Aufzeichnung:

```text
Replayed recordings/2026-10-28-1.inputs: 55 ticks, 8 packets and lines compared, 0 different
```

Bei der ersten Abweichung bricht die Wiedergabe ab und meldet die genaue Stelle, etwa `at tick 5, connection 2 was sent packet 0x02 of 40 bytes, where the recording sent connection 2 packet 0x03 of 3 bytes`.

Die Dateien, die der Server beim Start liest, fehlen im Protokoll. Verwende daher für die Wiedergabe dieselben Einstellungen und dieselbe Welt. Bei der Wiedergabe bleibt die Welt unverändert und alle Protokollausgaben gehen ausschließlich an die Konsole.

Der Plugin-Host hat ein eigenes Verfahren zur Wiedergabe. Mehr dazu findest du unter [Asynchrone Ein- und Ausgabe](../plugins/async-io.md).

## Warum das funktioniert {#why-it-works}

Ein Servertick läuft deterministisch ab. Bei gleichen Eingaben in gleicher Reihenfolge tut der Server immer dasselbe, ob auf einem Thread oder auf mehreren. Alle externen Daten durchlaufen eine zentrale Stelle. Dort setzt die Aufzeichnung an und bei der Wiedergabe übernimmt das Protokoll deren Rolle. Jeder Netzwerktest in Calcites eigener Testsuite zeichnet sein Szenario auf und spielt es wieder ab. So wird für jeden durchlaufenen Codepfad geprüft, ob sich das Ergebnis exakt reproduzieren lässt.
