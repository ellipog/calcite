---
title: Plugins neu laden
description: Mit /plugin reload auf einem laufenden Server die Plugin-Version wechseln. Was bleibt erhalten und wann lehnt der Server den Wechsel ab?
---

# Plugins neu laden

Mit `/plugin reload <id>` ersetzt du ein laufendes Plugin durch die Version, die gerade in `plugins/` liegt. Die Spieler können dabei online bleiben. Mit `/plugin reload <id> --cascade` lädst du anschließend auch die abhängigen Plugins neu (siehe [Dienste](#services)). `/plugin reload all` lädt alle laufenden Plugins in der ursprünglichen Ladereihenfolge neu. Den Befehl können Serverbesitzer (Berechtigungsstufe 4) und die Konsole ausführen.

Der Befehl startet auch ein Plugin wieder, das [wegen seiner Fehler deaktiviert](capabilities-and-budgets.md#faults) wurde, und zwar aus der Datei, wie sie jetzt ist. Es ist dann so frisch wie nach einem Serverneustart: Seine Fehler zählen ab null, und seine früheren Befehle, Berechtigungsknoten, Aufgaben, Bossleisten und offenen Menüs sind weg. Seine gespeicherten Datensätze bleiben. Frühere Handles auf seine Dienste liefern `stale_handle`, ein Plugin, das sie aufruft, muss sie also neu suchen. `/plugin reload` in der Konsole löst für das genannte Plugin kein `command_preprocess` aus, damit ein defektes Plugin das nicht als weiteren Fehler zählt.

## So läuft der Versionswechsel ab {#what-happens}

1. Du bekommst sofort eine Antwort. Der Host bereitet die neue Version außerhalb des Ticks vor. Wie beim Serverstart sucht er die Plugin-Datei anhand der ID, prüft sie und ermittelt die Berechtigungen. Dann entpackt, erstellt oder kopiert er die native Bibliothek oder kompiliert das WASM-Modul.
2. Am Ende eines Ticks ruft der Host für die [Live-Instanz](live-instance.md#the-life-of-an-instance) der alten Version, sofern vorhanden, `save` und `stop` auf. Danach folgen `on_unload` der alten und `on_load` der neuen Version. Bei einem Plugin mit `follows = "paper"` und `whole_world` kommt `on_unload` vor alldem, und die Welten und Spieler des Servers sind ihm dabei geliehen. Was es dort tut, geschieht, bevor die neue Version lädt.
3. Wenn alles klappt, übernimmt die neue Version den Platz der alten in der Ladereihenfolge. Ihre Funktion `@on_reload` erhält die bisherige Versionsnummer. Die Spieler bekommen den neuen Befehlsbaum.
4. Die Operatoren erfahren, von welcher Version auf welche der Server gewechselt hat und wie lange das gedauert hat. Schlägt der Wechsel fehl, erfahren sie den Grund.

Scheitert die Vorbereitung oder schlägt `on_load` der neuen Version fehl, läuft die alte Version wie bisher weiter. Der Host stellt ihre Befehle, Berechtigungsknoten, Aufgaben, Ereignisse, Zuständigkeiten für Mobs und Konfiguration wieder her. Alles, was die neue Version gespeichert, gesendet oder gezeichnet hat, verwirft er. Ist `on_unload` der alten Version bereits gelaufen, lädt der Host sie wie bei einem fehlgeschlagenen Neustart im laufenden Betrieb nicht noch einmal. Für ihre Live-Instanz ruft er erneut `start` auf.

## Was beim Neuladen erhalten bleibt {#what-the-new-version-keeps}

| Bleibt erhalten | Wird nicht übernommen |
| --- | --- |
| Dauerhaft gespeicherte Datensätze und Sitzungsdaten. Bei Datensätzen mit älterer `version` läuft beim Lesen `@migrate`. | Befehle und Berechtigungsknoten. Die neue Version registriert sie in `on_load` selbst. |
| Nachrichten, die auf die Verarbeitung durch das Plugin warten. | Geplante Aufgaben. Die neue Version plant sie selbst ein. |
| Die Zufallszahlenströme des Plugins. | Asynchrone Ein- und Ausgabevorgänge der alten Version. Der Host bricht sie wie beim Entladen ab. |
| Der Platz in der Ladereihenfolge und die Mob-Typen, für die das Plugin in `on_load` erneut die Zuständigkeit übernimmt. | Ereignisabonnements. Die neue Version meldet sich in `on_load` erneut für die Ereignisse an. |
| KI-Ziele, die das Plugin in `on_load` mit derselben Priorität, denselben Steueroptionen und in derselben Reihenfolge wieder hinzufügt. Sie behalten ihren Platz beim jeweiligen Mob, auch wenn sie gerade inaktiv sind. Die neue Version übernimmt ihre Aufrufe. | Änderungen an Zielen und Pfaden. Die neue Version nimmt sie in `on_load` selbst vor. Ziele, die sie weglässt oder anders hinzufügt, entfernt der Server beim nächsten Tick ohne `stop`-Aufruf aus den betroffenen Mobs. Für nicht mehr gesetzte Maluswerte und Pfadtypen gelten ab diesem Tick wieder die Vanilla-Werte. |
| Handles anderer Plugins für Dienste, die das Plugin erneut in einer angeforderten Version bereitstellt. | Verweise auf Dienste anderer Plugins. Die neue Version fragt diese Dienste erneut ab. |
| | Der Speicher der [Live-Instanz](live-instance.md#the-life-of-an-instance). Vorher erhält sie die Aufforderung, ihre Daten zu speichern. |
| | Virtuelle Objekte. Sobald die neue Version geladen ist, entfernt der Server sie bei allen Spielern. |

Vor `on_load` der neuen Version liest der Host die Konfiguration erneut ein. `Config.get` liefert also den aktuellen Dateiinhalt. Standardwerte, die die neue Version einträgt, speichert der Host erst nach dem erfolgreichen Wechsel. Lehnt er die Version nach `on_load` ab, bleibt die Datei unverändert.

```calx
import calcite.{AbiError, GlobalCtx, LOG_LEVEL_INFO}
import calcite.attrs.{on_reload}
import calcite.kit.{log}

@on_reload
pub fn reloaded(ctx: GlobalCtx, previous: String) ! AbiError {
    try log(ctx, LOG_LEVEL_INFO, "replaced {previous}")
}
```

Der Name der zugehörigen Struktur entspricht dem Funktionsnamen in `CamelCase`, hier also `Reloaded`. Nimm sie zusammen mit den anderen Teilen des Plugins in die `@plugin`-Struktur auf.

## Dienste {#services}

Wenn du ein Plugin neu lädst, das [Dienste](services.md) bereitstellt, laufen die aufrufenden Plugins weiter. Der Host merkt sich für jedes Plugin, welche Versionsanforderungen es bei der Abfrage eines Dienstes angegeben hat. Bei mehr als 16 verschiedenen Anforderungen für denselben Dienst akzeptiert das Plugin nur noch die exakt ermittelte Version. Bietet die neue Version den Dienst unter demselben Namen an und erfüllt die Dienstversion alle Anforderungen, bleibt das Handle gültig. Mit diesem Handle erreichen Aufrufe bis zum Wechsel die alte Version und ab dem nächsten Tick die neue.

Entfällt ein Dienst oder erfüllt seine Version die Anforderungen eines Aufrufers nicht mehr, würde dessen Handle ungültig und jeder Aufruf ergäbe `stale_handle`. Der Server lehnt das Neuladen deshalb ab und nennt den Aufrufer und den Dienst. Eine Ausnahme gilt, wenn im selben Vorgang anschließend auch der Aufrufer neu geladen wird. Er fragt den Dienst dann in `on_load` erneut ab. Die Ausnahme entfällt, wenn der Server die neue Version des Aufrufers aus einem anderen Grund ablehnen würde, etwa wegen geänderter Berechtigungen.

Mit `--cascade` lädt der Server nach dem Plugin alle laufenden Plugins neu, die es unter `[dependencies]` aufführen oder einen seiner Dienste abgefragt haben. Dasselbe gilt für deren abhängige Plugins und so weiter. Der Server hält die Ladereihenfolge ein und wechselt jedes Plugin einzeln aus. Dabei prüft er für jedes abhängige Plugin die Angaben unter `[dependencies]` der neuen Version. So können alle gemeinsam auf eine neue Hauptversion wechseln. Scheitert das Laden eines abhängigen Plugins, läuft dessen alte Version weiter. Ruft sie einen inzwischen inkompatiblen Dienst auf, erhält sie `stale_handle`. Bei `/plugin reload all` lädt der Server ohnehin alle Plugins neu. Ein Aufrufer, der später an der Reihe ist, verhindert den Wechsel also nicht.

Scheitert das Neuladen eines Aufrufers, nachdem er einen Dienst abgefragt hat, stellt der Host die bisherigen Versionsanforderungen des Aufrufers wieder her. Sie gelten auch dann noch, wenn du den Anbieter später erneut lädst.

## Wann der Server das Neuladen ablehnt {#when-its-refused}

In folgenden Fällen lehnt der Server das Neuladen ab. Die bisherige Version läuft dann weiter, sofern sie aktiv ist.

- Der Server zeichnet Eingaben auf oder gibt sie wieder. Eine Aufzeichnung kann den neuen Plugin-Code nicht enthalten.
- Der Server fährt gerade herunter oder startet neu.
- Der Server bereitet bereits einen anderen Versionswechsel vor.
- Das Plugin läuft weder, noch wurde es wegen seiner Fehler deaktiviert, seine Datei fehlt oder zwei Dateien haben dieselbe ID.
- In der laufenden oder der neuen Version steht `reloadable = false` in `plugin.toml`.
- Das Plugin dient als aktiver lokaler Identitätsanbieter oder übersetzt gerade das Protokoll einer bestehenden Verbindung.
- Das Plugin steht nach Abstürzen unter Quarantäne oder wurde als natives Plugin seit dem Serverstart schon 32-mal neu geladen.
- Die neue Version besteht die Prüfungen beim Serverstart nicht. Das kann an der API- oder Protokollversion, der Vertrauenseinstufung oder dem Build liegen.
- Das Plugin erzeugt Gelände, ändert Netzwerk-Hooks oder nimmt eine Änderung an der Registry vor, die die Richtlinie des Betreibers nicht erlaubt.
- Die neue Version erhält andere Berechtigungen, hat eine andere Vertrauenseinstufung, gibt ein anderes Datenverzeichnis an oder enthält ein anderes Datenpaket im Bundle.
- Ein abhängiges Plugin akzeptiert die neue Version nicht und wird anschließend auch nicht auf eine kompatible Version aktualisiert. Oder die neue Version benötigt selbst ein Plugin, das nicht in der geforderten Version läuft.
- Ein Plugin kann einen Dienst der neuen Version nicht mehr wie bisher aufrufen und wird anschließend nicht neu geladen.
- Die neue Version entfernt ein Feld aus einem selbst definierten Ereignis, ändert den Feldtyp oder legt neu fest, ob sich das Feld ändern lässt.
- Der Server kann die Konfigurationsdatei des Plugins nicht lesen.

Ist ein Neustart nötig, verweist die Meldung auf `/restart`. Würde `--cascade` das Neuladen ermöglichen, weist sie darauf hin.

Mit `reconfigure` kann ein Plugin bei `/plugin reload` eigene [Rezepte](registries.md#recipes) hinzufügen, ändern oder entfernen. Ändern sich nur Rezepte, spielen die Spieler ohne erneute Clientkonfiguration weiter.

Die alte Version führt `on_unload` aus, bevor die neue `on_load` ausführt. Sind die Registrierungen oder die angebotenen Dienste der neuen Version inkompatibel oder können die Worker nicht auf die neuen Registrys umstellen, läuft die alte Version mit ihren Registrierungen und Diensten weiter.

Mit der Standardeinstellung `plugin-reload-registry-policy=refuse` erfordern Änderungen an synchronisierten Registries einen Neustart mit `/restart`. Mit `reconfigure` kannst du Einträge hinzufügen und [kompatible Änderungen an Gegenständen](registries.md#items-on-vanilla-clients) vornehmen, ohne die Verbindung zu den Spielern zu trennen. Bestehende IDs, Wertebereiche für Blockzustände und Handles bleiben unverändert. Das Plugin kann auch eigene Gegenstände ersetzen, stilllegen oder wiederherstellen, wenn sie auf Vanilla-Gegenständen basieren. Andere Änderungen an bestehenden Einträgen außer den eigenen Rezepten sowie Änderungen an Netzwerk-Hooks erfordern weiterhin `/restart`. Während einer Aufzeichnung oder Wiedergabe lehnt der Server das Neuladen ab.

## Native Bibliotheken {#native-libraries}

Native Bibliotheken lassen sich nicht entladen. Deshalb bindet der Host bei jedem Neuladen eine eigene Kopie aus `cache/plugins/reload/<run>/` in den Speicher ein. Er schreibt sie zunächst unter einem temporären Namen im selben Verzeichnis und benennt sie anschließend um. So kann er nach einem Absturz keine unvollständige Bibliothek einbinden. Erst beim Wechsel am Ende eines Ticks bindet er die Kopie ein. Die Konstruktoren der Bibliothek laufen dadurch immer innerhalb des Ticks. Alte Versionen bleiben bis zum Serverstopp im Speicher. Deshalb kannst du ein natives Plugin pro Serverlauf höchstens 32-mal neu laden. Auch eine nach dem Einbinden abgelehnte Version zählt mit. Beim Start löscht der Host Kopien bereits beendeter Server und behält die Kopien laufender Server, die denselben Cache nutzen. Threads, die dein natives Plugin selbst startet, musst du in `on_unload` beenden. Sonst führen sie weiterhin den alten Code aus.

Beim Start bindet der Host eine einzelne native Bibliothek (`plugins/<id>.so`, `.dylib` oder `.dll`) direkt aus dem Plugin-Verzeichnis ein. Windows lässt dich eine eingebundene Datei weder ersetzen noch löschen. Benenne sie zuerst so um, dass der Name nicht mehr auf die Bibliotheksendung endet, etwa in `<id>.dll.old`. Lege dann die neue Version unter dem ursprünglichen Namen ab. Bundles und Plugins im Quellcode bindet der Host aus dem Cache ein. Du kannst sie direkt ersetzen.

## Neustart im laufenden Betrieb {#hot-restarts}

Bei einem `/restart` mit Vorbereitungsphase bereitet der neue Prozess native Builds vor, kompiliert WASM-Module und füllt den Cache für Datenpakete. Erst wenn der alte Prozess die Welt gespeichert und übergeben hat, führt der neue Prozess Plugin-Code aus. Er ruft `on_load` mit den wiederhergestellten Sitzungsdaten auf und lädt nur Pakete von erfolgreich gestarteten Plugins.

- Gespeicherte Daten bleiben auf dem Datenträger. Für erfolgreich geladene Plugins übernimmt der neue Prozess Sitzungsdaten, geplante Aufgaben, ausstehende Nachrichten und die Zufallszahlenströme des Spiels. Bei spielerbezogenen Daten gilt das nur für Spieler, deren Verbindung übergeben wird. Der Plugin-Speicher wird nicht übernommen.
- Laufende asynchrone Vorgänge werden nicht übernommen. Erst wenn der alte Prozess die Freigabe erteilt, startet der neue Prozess eigene Vorgänge und führt übernommene Aufgaben aus.
- Ändern sich nur Befehle, können die Clients im Spiel bleiben und erhalten den neuen Befehlsbaum. Andere Änderungen an den Schnittstellen können eine Neukonfiguration oder einen Transfer erfordern. Scheitert der neue Prozess während der Probephase, übernimmt der alte Prozess mit seinen Plugins wieder.
