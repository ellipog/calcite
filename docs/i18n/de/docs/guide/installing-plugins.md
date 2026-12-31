---
title: Plugins installieren
description: Mit /plugin findest, installierst, aktualisierst und entfernst du Plugins und machst Änderungen rückgängig.
---

# Plugins installieren

Mit `/plugin` installierst du Plugins aus dem [Plugin-Store](https://calcitemc.com/plugins) und hältst sie auf dem neuesten Stand. Den Befehl können nur Serverbesitzer (Berechtigungsstufe 4) und die Konsole verwenden. Erkennt dein Server `/plugin list` nicht, führe zuerst `/update` aus.

## Befehle {#commands}

| Befehl | Wirkung |
| --- | --- |
| `/plugin list` oder `/plugin` | Zeigt alle installierten Plugins mit Version an. Du siehst, für welche es Updates gibt, welche nicht mehr im Store sind und welche Änderungen noch auf einen Neustart warten |
| `/plugin browse [<page>]` | Listet die Plugins im Store auf |
| `/plugin search <words>` | Durchsucht den Store. Hänge für die nächste Seite `--page 2` an |
| `/plugin info <id>` | Zeigt, wer das Plugin entwickelt hat, welche Versionen es gibt, womit es kompatibel ist, was es benötigt und welche Rechte es anfordert |
| `/plugin install <id>[@<version>]` | Installiert das Plugin. Ohne Versionsangabe erhältst du die neueste Version, die zu deinem Server passt |
| `/plugin update check` | Listet verfügbare Updates auf |
| `/plugin update <id>`, `/plugin update all` | Aktualisiert ein einzelnes Plugin oder alle Plugins |
| `/plugin remove <id> [--data]` | Entfernt ein Plugin. Nur mit `--data` werden auch seine Daten gelöscht |
| `/plugin rollback` | Zeigt, was passiert, wenn du die letzte Änderung rückgängig machst. Mit `/plugin rollback confirm` führst du den Rollback aus |
| `/plugin reload <id>`, `/plugin reload all` | Lädt die Datei eines Plugins im laufenden Betrieb neu ([Plugins neu laden](../plugins/reloading.md)) |

Klicke im Chat auf den Namen eines Plugins, um mehr darüber zu lesen. Der Titel dieser Antwort öffnet seine Seite im Store. Mit der Schaltfläche rechts gehst du zum nächsten Schritt. Würde eine Aktion den Server verändern, fügt die Schaltfläche den Befehl nur ins Eingabefeld ein. Erst wenn du ihn abschickst, wird er ausgeführt.

Bei Befehlen über RCON stehen die Antworten im Serverlog. Nur mit `restart-into-from-rcon=true` kannst du über RCON Plugins installieren, aktualisieren oder entfernen und Änderungen rückgängig machen.

## Wann ein Neustart nötig ist {#what-needs-a-restart}

| Änderung | Wann sie wirksam wird |
| --- | --- |
| Installation | Beim nächsten Neustart |
| Update | Sofort, wenn sich das Plugin neu laden lässt. Andernfalls läuft die alte Version bis zum nächsten Neustart weiter und der Server nennt den Grund |
| Entfernen | Beim nächsten Neustart. Bis dahin läuft das Plugin weiter |
| Rollback | Sofort. Der Server startet neu und trennt alle Spielerverbindungen |

Nur bei einem Rollback startet der Server von selbst neu. Für alle anderen Änderungen kannst du `/restart` ausführen, wenn es dir passt. Unter Linux und macOS bleiben deine Spieler dabei verbunden.

## Vor der Installation {#before-you-install}

- **Benötigte Plugins** listet der Server vorab auf und installiert sie in zueinander passenden Versionen mit. Gibt es keine Versionen, die untereinander und mit deinem Server kompatibel sind, wird nichts installiert.
- **Angeforderte Rechte** zeigt der Server an, bevor er die Datei installiert. Bei einem Update nennt er nur die Rechte, die deine bisherige Version noch nicht angefordert hat.
- **Versionen, die ein neueres Calcite benötigen**, installiert der Server nicht. Er weist dich darauf hin und wählt die neueste kompatible Version, falls es eine gibt. Mit `/update` aktualisierst du Calcite.
- **Mit `require-trusted-plugins=true`** weist dich der Server darauf hin, wenn du das Plugin vor dem Laden zu `trusted-plugins` hinzufügen musst oder ihm bestimmte Fähigkeiten gewähren musst. Siehe [Plugins](configuration.md#plugins).

Alle Plugins stammen aus dem offiziellen Store. Vor der Installation prüft der Server die Signatur des Stores und die SHA-256-Prüfsumme der Datei. Diese Prüfung lässt sich nicht überspringen. Wenn du ein eigenes [Plugin-Verzeichnis](configuration.md#the-plugin-directory) eingerichtet hast, kannst du daraus mit `/plugin` keine Plugins installieren. Verwende dafür `/update --plugins`.

Dauert der Download länger, zeigt die Konsole alle 10 Sekunden den Fortschritt an. Wer den Befehl im Spiel ausgeführt hat, sieht ihn über der Schnellzugriffsleiste. Verwendest du währenddessen `/restart`, meldet der Server, dass er auf das Plugin wartet, und startet neu, sobald die Änderung abgeschlossen ist.

## Ein Plugin entfernen {#removing-a-plugin}

Wenn ein anderes Plugin von diesem Plugin abhängt, musst du zuerst das abhängige Plugin entfernen.

`/plugin remove <id>` behält die Einstellungen in `plugins/<id>/` und die Daten in `plugins-data/<id>/`. Bei einer erneuten Installation stehen sie wieder zur Verfügung. Mit `--data` löschst du beides. Ein laufendes Plugin würde seine Daten erneut schreiben. Führe den Befehl deshalb nach dem Neustart noch einmal mit `--data` aus. Manche Plugins, etwa aus Java-Plugins konvertierte, haben zusätzlich einen anderen Ordner in `plugins/`. Die Konsole nennt ihn, sobald sie ihn erhalten. `--data` löscht auch diesen Ordner, sofern ihn kein anderes Plugin nutzt. Heißt er, abgesehen von Groß- und Kleinschreibung, nicht wie die ID des Plugins, bleibt er auch dann erhalten, wenn vorher schon Dateien darin lagen.

`/plugin` entfernt Dateien mit der Endung `.calcite`. Besteht das Plugin aus einem Ordner, einer Verknüpfung oder einer einzelnen Bibliothek, musst du es selbst entfernen.

## Sicherungen und Rollback {#backups-and-rollback}

Bevor du ein Plugin installierst, aktualisierst oder entfernst, kopiert der Server `plugins/` und `plugins-data/` in einen neuen Ordner unter `backups/` und zeigt dir den Pfad an. Schlägt die Sicherung fehl, bleibt alles unverändert.

`/plugin rollback confirm` setzt beide Ordner auf den Stand vor der letzten Änderung zurück. Das betrifft auch alle Daten, die deine Plugins seitdem gespeichert haben. Den Stand unmittelbar vor dem Rollback sichert der Server unter `backups/plugins-replaced-<time>/`. So kannst du nur die letzte Änderung rückgängig machen. Wenn du zuletzt Plugins geändert hast, bewirkt `/update rollback` dasselbe und behält die aktuelle Calcite-Version bei. Hast du danach nur Calcite aktualisiert, setzt der Befehl Calcite zurück und lässt die Plugins unverändert.

Lässt sich ein Plugin nach einem Neustart nicht laden, startet der Server ohne dieses Plugin. Den Grund findest du im Log. Mit `/plugin rollback` kannst du die alte Version wiederherstellen.

Generiert ein Plugin einen Teil deiner Welt, startet der Server nicht ohne dieses Plugin und nicht mit einer Version, die die alte nicht fortsetzt. Im Log steht, wie es weitergeht. Siehe [Weltgenerierung](../plugins/worldgen.md).

Der Server löscht keine alten Sicherungen.

## Calcite und Plugins zusammen aktualisieren {#updating-calcite-and-plugins-together}

`/update --plugins` aktualisiert Calcite und alle Plugins. Gibt es einen neuen Calcite-Build, startet der Server mit diesem Build neu. Sind nur für Plugins Updates verfügbar, wirkt der Befehl wie `/plugin update all` und der Server läuft ohne Neustart weiter. Automatische Updates lassen Plugins immer unverändert.
