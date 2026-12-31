---
title: Server-Lags mit dem Profiler untersuchen
description: Finde mit dem integrierten Profiler von Calcite heraus, warum ein Minecraft-Server laggt. Was /tps, /mspt, /health und /profile zeigen, der Bericht im Browser und perf unter Linux.
---

# Server-Lags mit dem Profiler untersuchen

Wenn du Lags Schritt für Schritt finden und beheben möchtest, beginne mit [Server-Lags beheben](lag.md). Diese Seite beschreibt alle Befehle und den Inhalt eines Berichts.

Calcite bietet einen integrierten Profiler, zeichnet Verzögerungsspitzen laufend auf und zeigt mit mehreren Befehlen aktuelle Leistungsdaten an. Unter [calcitemc.com/de/profile](https://calcitemc.com/de/profile) kannst du Profile im Browser auswerten. Das funktioniert unter Linux, Windows und macOS ohne zusätzliche Berechtigungen oder Shell-Zugriff.

## Live-Befehle {#live-commands}

| Befehl | Berechtigungsstufe | Anzeige |
| --- | --- | --- |
| `/tps` | 2 (gamemaster) | Gleitende TPS-Werte (5 s, 10 s, 1 min, 5 min, 15 min), Median, p95 und Maximum der MSPT über 10 s, CPU- und RAM-Nutzung des Prozesses sowie bei geladenen Plugins deren Zeit pro Tick |
| `/mspt` | 2 (gamemaster) | Kennzahlen zur Tickdauer (Mittelwert, p50, p95, p99, Maximum) über 10 s, 1 min und 5 min, die zeitaufwendigsten Tickphasen, der Anteil der Plugins am Tick, die drei langsamsten Plugins und bei aktivem Anti-Xray dessen Anteil am Tick |
| `/health` | 2 (gamemaster) | Vollständiger Zustandsbericht mit TPS, MSPT, CPU, RAM, geladenen und aktiv verarbeiteten Chunks, Entitäten, Blockentitäten, Warteschlangen der Worker, jüngsten Verzögerungsspitzen, geladenen und deaktivierten Plugins, deren Zeit pro Tick, Fehlern und Heap. Bei aktivem Anti-Xray auch dessen Schutzschichten, Zeit pro Tick auf dem Tick-Thread und außerhalb davon sowie Speicherverbrauch |
| `/profile ...` | 3 (admin) | Integrierter Profiler für Detailanalysen und die Untersuchung von Verzögerungsspitzen |

## Integrierter Profiler {#built-in-profiler}

Im Chat oder in der Konsole kannst du eine Aufzeichnung starten und beenden:

```text
/profile start 30s
/profile stop
/profile stop --share
/profile stop --local
```

Bei `start` kannst du eine Dauer wie `30s` oder `2m` angeben. Danach endet die Aufzeichnung automatisch. Außerdem kannst du `--share` oder `--local` angeben und diese Wahl mit `stop` ändern. Ohne Zeitangabe läuft die Aufzeichnung bis zu `/profile stop`. Mit `/profile stop --private` lädst du das Profil unabhängig von den Angaben bei `start` ohne Freigabe hoch.

Während der Aufzeichnung misst Calcite für jede Dimension die Dauer aller Tickphasen. Dazu gehören die Zeit zwischen Ticks, geplante Aufgaben, Datenpaketfunktionen, Block- und Flüssigkeitsticks, die einzelnen Phasen der Chunkverarbeitung, Blockereignisse, Entitäten, Blockentitäten, Netzwerk und Datenspeicherung. Calcite erfasst auch den Zeitaufwand je aktivem Entitäts- und Blockentitätstyp, besonders rechenintensive Bereiche auf Chunkebene, Datenpaketfunktionen, die Zeit jedes Plugins pro Handler und die Zeit der einzelnen Anti-Xray-Komponenten.

Calcite misst auch die übrigen Schritte eines Ticks, etwa die Ausführung von Plugins und Abfragen bei Mojangs Diensten, sowie die längsten Schritte innerhalb der Phasen, etwa das Speichern und den Chunkversand. Unter Linux zeigt der Bericht für jeden Tick, wie lange der Tick-Thread lief und wie lange er auf CPU-Zeit wartete. Hat der Server ein CPU-Kontingent, siehst du auch, wie oft er es ausgeschöpft hat. Bestand ein langsamer Tick überwiegend aus Wartezeit auf die CPU, fehlte dem Rechner Rechenleistung oder das Kontingent war aufgebraucht. Lief der Thread weder auf der CPU noch wartete er darauf, kann ein Datenträger oder ein anderer Thread ihn aufgehalten haben. Bei einem virtuellen Server kann auch der Host die Zeit beansprucht haben. Der Bericht gibt an, wie viel Zeit höchstens auf den Host entfallen sein kann. Für jeden langsamen Tick zeigt die Webansicht die Ursache an, sofern die Messwerte einen eindeutigen Schluss zulassen, und listet die längsten Schritte auf. Diese Messungen verlängern jeden Tick während der Aufzeichnung um etwa 0,01 ms, mit CPU-Kontingent um 0,03 ms.

Der Bericht zeigt auch die Arbeit der anderen Serverthreads. Für jede Gruppe, etwa die Threads zur Chunkgenerierung oder zum Schreiben von Regionsdateien, nennt er die Anzahl der Threads. Bei einigen Gruppen siehst du auch, wie viel Arbeit am Ende jedes Ticks noch anstand. Unter Linux kommen die Auslastung und die Wartezeit auf CPU-Zeit hinzu. Außerdem siehst du, wie viele angeforderte Chunks noch nicht bereit waren und worauf der Tick-Thread selbst wie oft und wie lange wartete, etwa auf einen sofort benötigten Chunk oder einen Schreibvorgang auf der Festplatte. Bei langsamen Ticks zeigt die Webansicht Wartezeiten ab einem Zehntel der Tickdauer an. Unter Linux werden die Threadwerte alle 10 Sekunden ausgelesen. Bei 60 Threads dauert das etwa 0,5 ms. Dadurch verlängert sich kein Tick im Bericht. Außerdem zählt der Bericht die in jedem Tick gelesenen, generierten, beleuchteten, gespeicherten und gesendeten Chunks und wie viel dieser Arbeit am Ende des Ticks noch offen war. Die Webansicht zeigt die Summen und was in jedem langsamen Tick geschah.

Etwa alle 5 Sekunden hält der Bericht fest, wie viele Chunks, Entitäten, tickende Blockentitäten und Spieler es gibt und wie viel Arbeitsspeicher der Server belegt, samt dem Anteil von geladenen Chunks, Plugins, Anti-Xray und eingeblendeten Dateien. Bei einem Plugin ist das der Höchstwert seit dem Laden. Bei einem langen Profil geschieht das seltener. Er zählt, wie oft Regionsdateien und das Rettungsjournal per fsync auf den Datenträger geschrieben wurden und wie lange das dauerte. Unter Linux enthält er außerdem, was der Server vom Datenträger gelesen und darauf geschrieben hat, seine Seitenfehler und wie oft seine Threads einen Prozessor abgeben mussten. Wenn die Zeit für Entitäten, Blockentitäten, Chunks oder das Netzwerk oder der Speicherbedarf um mindestens ein Viertel stärker gewachsen ist als die zugehörige Anzahl, nennt die Webansicht das unter „Ergebnisse“. Dafür braucht es ein Profil von etwa 40 Sekunden oder mehr.

Er zählt auch die gesendeten und empfangenen Pakete: wie viele es von jeder Art waren, ihre Größe vor der Komprimierung und bei den gesendeten auch danach, und wie viel die bis zu 100 Spieler mit den meisten Daten bekamen. Spieler sind nur Nummern in der Reihenfolge, in der das Profil ihnen begegnet ist, und wer erneut beitritt, bekommt eine neue Nummer. Dazu kommen die Zeit, die alle Threads zusammen mit dem Kodieren und Komprimieren von Paketen verbracht haben, und die Zeit, in der der Tick-Thread sie an das Netzwerk übergeben hat. Ein Spieler mit einer anderen Spielversion, den ein Plugin hereinlässt, hat Paketarten, die der Server nicht kennt. Sie stehen als unbekannt in der Liste.

Wenn die Aufzeichnung endet, gilt Folgendes:

- Calcite speichert den vollständigen Bericht lokal unter `debug/profiling/calcite-<timestamp>.calcite-profile.json`. Daneben liegt eine gleichnamige Datei mit der Endung `.txt`. Sie beschreibt in reinem Text, was Zeit gekostet hat, für einen KI-Agenten oder alle, die lieber lesen, als die Webansicht zu öffnen.
- Sofern du weder `--local` angibst noch `profile-upload=false` in `calcite.properties` setzt, lädt Calcite im Hintergrund eine mit gzip komprimierte Kopie an die unter `profile-url` angegebene Adresse hoch (Standardwert `https://calcitemc.com`) und gibt einen anklickbaren Link aus. Der Upload blockiert keinen Tick.
- Hochgeladene Profile sind standardmäßig **nur vorübergehend verfügbar**. Wer die zufällig erzeugte URL kennt, kann das Profil lesen, solange die Sitzung offen ist (höchstens 2 Stunden). Der erste Tab, der den Link öffnet, übernimmt die Sitzung. 15 Sekunden nach dem Schließen dieses Tabs wird die Sitzung gelöscht. Öffnet niemand den Link, verfällt er nach 15 Minuten. Klicke in der Webansicht auf **Für 24 Stunden teilen** oder führe `/profile stop --share` aus, um einen öffentlich lesbaren Link zu erstellen, der 24 Stunden gültig ist.
- Profile enthalten niemals Spielernamen, UUIDs oder IP-Adressen. Sie enthalten die Koordinaten stark ausgelasteter Chunks, Dimensions-IDs, IDs von Datenpaketfunktionen, Angaben zu Betriebssystem, CPU und RAM sowie den Server-Commit.
- Außerdem erfährst du, mit welchem Build der Server lief, einschließlich Commit, Branch und Angaben zu lokalen Änderungen. Das Profil nennt das Prozessormodell, ob der Server einen Container erkannt hat, die Anzahl der Threads je Pool sowie leistungsrelevante Einstellungen und Spielregeln. Einstellungen mit Freitext, Pfaden, Adressen oder Ports und der Name der Welt bleiben immer außen vor. Vanilla-Datenpakete werden namentlich aufgeführt, andere nur gezählt.

Weitere Unterbefehle von `/profile`:

| Unterbefehl | Funktion |
| --- | --- |
| `/profile status` | Zeigt die verstrichene Zeit und die Anzahl der erfassten Ticks. |
| `/profile cancel` | Verwirft die laufende Aufzeichnung ohne Speichern oder Hochladen. |
| `/profile spikes` | Listet die zuletzt automatisch erfassten Verzögerungsspitzen auf. Die laufende Überwachung erfasst Ticks ab `profile-spike-ms` (Standardwert 50 ms). |
| `/profile entities` | Zeigt die aktuelle Anzahl der Entitäten und aktiven Blockentitäten nach Typ und Dimension. |
| `/profile chunks` | Zeigt die geladenen Chunks mit der höchsten Dichte und anklickbaren `/tp`-Koordinaten. |
| `/profile plugins` | Zeigt für jedes Plugin die Zeit pro Tick, die Anzahl der Aufrufe, die mittlere und längste Aufrufdauer, Budgetüberschreitungen, Fehler, Heap und die zeitaufwendigsten Handler. Bei laufender Aufzeichnung gelten die Werte seit deren Beginn. |
| `/profile xray` | Zeigt für jede Anti-Xray-Komponente Zeitaufwand und Ausführungsort sowie Zähler und Speicherbedarf von Anti-Xray. Die Werte gelten seit Beginn der laufenden Aufzeichnung, sonst seit dem Serverstart. |
| `/profile monitor [ms\|stop]` | Meldet Ticks, die länger als `ms` dauern (Standardwert 50), höchstens einmal pro Sekunde im Chat oder in der Konsole. |

Dauert bei einem langsamen Tick die Phase `chunks` am längsten, zeigen `/profile spikes` und `/profile monitor` in Klammern an, welcher Teil dieser Phase am meisten Zeit beansprucht hat. Im Bericht von `/diag` und in der Datei `debug/snapshots/stall-<time>.txt` stehen ebenfalls der Name und die Dauer dieses Teils. Diese Zeit ist in der Summe für `chunks` über alle Dimensionen bereits enthalten. Zum Beispiel misst `chunk_unload` das Entladen von Chunks. `tick_and_events` umfasst die Zeit zwischen dem Aktualisieren der Tickets und dem Versenden der Änderungen, einschließlich der Verarbeitung von Chunk-Ticks, fallengelassenen Gegenständen und Ereignissen.

Der Vanilla-Befehl `/perf start|stop` verwendet denselben Profiler für die einzelnen Codeabschnitte. Er schreibt die vollständige hierarchische Aufschlüsselung in `server/profiling.txt` und `server/profile.json` im Archiv `debug/profiling/*.zip`. Das Archiv kannst du direkt auf [`calcitemc.com/profile`](https://calcitemc.com/de/profile) ziehen.

## Eine Diagnosedatei weitergeben {#a-file-to-hand-over}

Wenn der Server verzögert reagiert, hängen bleibt oder abgestürzt ist, erstellt `/diag` eine einzelne Textdatei für die Fehlersuche. Der Befehl erfordert Berechtigungsstufe 4 und funktioniert auch in der Konsole. Er zeichnet 10 Sekunden lang ein Serverprofil auf, schreibt dann `debug/diag/diag-<time>.txt` in den Serverordner und meldet, welcher Teil der Ticks am längsten gedauert hat. Es wird nichts hochgeladen.

Die Datei enthält folgende Angaben:

- dieselben Angaben zu Version, Rechner, Speicher, Threads, Einstellungen und Spielregeln wie ein Profil
- Tickzeiten, die letzten Verzögerungsspitzen, Entitäten, die aktivsten Chunks mit Koordinaten und den Zeitaufwand jedes Plugins
- die letzten drei Absturzberichte aus den vergangenen 30 Tagen
- die letzten drei Momentaufnahmen langer Ticks aus den vergangenen 30 Tagen
- die letzten Warnungen und Fehler aus dem Protokoll, bis zu 500 Zeilen, sowie die aus dem vorherigen Protokoll, falls der Server vor weniger als einer halben Stunde gestartet wurde
- was im Profil steht, in reinem Text
- das Profil, das du in der Webansicht öffnen kannst, wenn du diesen Abschnitt als eigene Datei speicherst

Läuft bereits eine andere Profilaufzeichnung, erstellt Calcite die Datei sofort ohne Profil.

Spielernamen, UUIDs und Adressen, Chat, Befehle, der Seed der Welt und Pfade außerhalb des Serverordners fehlen in der Datei. Aus dem Protokoll übernimmt Calcite nur Zeilen, die es als unbedenklich für die Weitergabe erkennt. Bei anderen Warnungen, etwa von Plugins, bleibt der Zeitstempel erhalten und anstelle des Textes steht `[left out]`. So findest du die Meldung im Serverprotokoll wieder. Gibt eine Zeile eine vertrauliche Einstellung wie ein Passwort wieder, steht dort `[setting]`. Lies die Datei durch, bevor du sie weitergibst.

`/diag full` übernimmt alle Protokollzeilen samt Namen, Adressen, Chat, Befehlen und Pfaden. Der Seed und die Werte der Einstellungen bleiben weiterhin außen vor.

## Plugins {#plugins}

Calcite misst die Dauer jedes Plugin-Aufrufs auch ohne laufende Profilaufzeichnung. Jedem Plugin wird nur seine eigene Laufzeit zugerechnet. Ruft ein Handler den Dienst eines anderen Plugins auf, erscheint die dafür benötigte Zeit in der Zeile des Anbieters. Bei `plugin-tick-budget-ms` zählt die Wartezeit für solche Dienste hingegen zum Budget des aufrufenden Plugins, da es den Aufruf veranlasst hat. Arbeitsschritte auf Worker-Threads wie die Weltgenerierung laufen außerhalb des Ticks und werden getrennt erfasst.

Für jedes Plugin gibt es je Handler (`on_load`, `command`, `task`, jedes Ereignis und weitere) eine Zeile mit Anzahl der Aufrufe, Gesamtdauer, längstem Aufruf, Budgetüberschreitungen und Fehlern. Die Zeit pro Tick ist ein gleitender Mittelwert über etwa die letzte Minute.

Der Heap eines Plugins, den `/health`, `/profile plugins`, der Profilbericht und `calcite:plugins` anzeigen, entspricht der höchsten gleichzeitig belegten Speichermenge. Bei nativen Plugins wird der Heap nach jedem Aufruf geleert. Der Wert entspricht daher dem höchsten Speicherbedarf eines einzelnen Aufrufs seit dem Laden des Plugins, einschließlich der temporären Heaps für die Weltgenerierung. Bei WASM-Plugins zählt die höchste Speicherbelegung seit dem Laden, auch wenn das Plugin nach einem Fehler inzwischen eine neue Instanz erhalten hat. `/health` addiert die Höchstwerte aller Plugins. Die Summe kann daher höher sein als der jemals gleichzeitig belegte Speicher.

- Waren Plugins an einem Tick beteiligt, nennen die Meldungen zu Verzögerungsspitzen und die Ausgabe von `/profile monitor` das Plugin mit dem größten Zeitanteil und dessen langsamsten Handler.
- Der Profilbericht enthält eine Liste namens `plugins` mit den Zeilen jedes Plugins für den Aufzeichnungszeitraum, einschließlich der Laufzeit auf Worker-Threads, Budgetüberschreitungen und Fehler. Außerdem enthält er die Plugin-Zeit für jeden Tick und jede Verzögerungsspitze. In der Zusammenfassung steht `plugin_ns` für die Plugin-Zeit innerhalb der Ticks und `plugin_between_ns` für die Zeit dazwischen, etwa für Ereignisse aus Spielerpaketen. Zusammen ergeben sie die Gesamtzeit der Zeilen.
- Beim [Neuladen im laufenden Betrieb](../plugins/reloading.md) bleiben die Zeilen eines Plugins erhalten. Die Zeit zählt über beide Versionen hinweg. Für `on_reload` gibt es eine eigene Zeile.
- Die Statusleiste der Konsole zeigt die Anzahl der aktivierten Plugins und ihre Zeit pro Tick.
- Mit `enable-query` liefert die vollständige Abfrage wie bei Bukkit eine Liste der aktivierten Plugins samt Versionen. Mit `query-plugins=false` in `calcite.properties` bleibt die Liste wie in Vanilla leer.
- Auf `calcite:plugins` antwortet der Verwaltungsserver mit den Zeilen jedes Plugins einschließlich der Arbeitsschritte auf Worker-Threads und den vom Plugin registrierten Verwaltungs-RPC-Methoden im JSON-Format. `rpc.discover` führt die Methode nicht auf. So bleibt die Ausgabe mit Vanilla identisch.

## Anti-Xray {#anti-xray}

Bei aktiviertem Anti-Xray misst Calcite auch ohne laufende Profilaufzeichnung den Zeitaufwand von zehn Komponenten. Sie verteilen sich auf drei Ausführungsorte. Nur an einem davon können sie den Server verzögern:

| Ausführungsort | Komponenten | Können sie Ticks verlangsamen? |
| --- | --- | --- |
| Tick-Thread | `rays` (Ergebnisse der Sichtprüfung übernehmen und Änderungen zurückmelden), `sight` (versteckte Blöcke einblenden, sobald Spieler sie sehen können), `far` (entfernte Abschnitte einblenden), `keep` (Pakete zum Aufdecken vorhalten), `block_changes` (Blockänderungen an die Sichtprüfung melden), `repair` (durch eine Änderung freigelegte Blöcke übermitteln und dadurch entfallene Erzattrappen korrigieren) | Ja. Diese Zeit fällt innerhalb des Ticks an, vor allem in der Netzwerk- und der Chunkphase. |
| Threads für die Strahlberechnung | `watch` (Strahlen für die Sichtprüfung), `reach` (entfernte Abschnitte der Sichtprüfung) | Nein, sie laufen parallel zum Tick. |
| Threads zum Schreiben von Chunks | `writer` (Blöcke beim Schreiben der Chunkpakete verbergen), `decoys` (Erzattrappen in diesen Paketen) | Nein, sie laufen parallel zum Tick auf denselben Threads, die alle Chunkpakete schreiben. |

- `/mspt` zeigt den Anteil von Anti-Xray an der Arbeit des Tick-Threads über 10 s, 1 min und 5 min sowie die Zeit pro Tick auf den Threads für die Strahlberechnung und das Schreiben von Chunks.
- `/health` zeigt die Schutzschichten, die Zeit pro Tick je Schicht in der letzten Minute und den aktuellen Speicherverbrauch an. Eine Schaltfläche führt zu `/profile xray`.
- Beansprucht Anti-Xray mindestens ein Zehntel eines Ticks, nennen die Meldungen zu Verzögerungsspitzen und die Ausgabe von `/profile monitor` Anti-Xray und seine langsamste Komponente.
- Der Abschnitt `hide_ores` im Profilbericht enthält Modus und Schutzschichten sowie die Zeit auf dem Tick-Thread insgesamt, pro Tick, als Anteil an der Arbeit der Ticks und im langsamsten Tick von Anti-Xray. Hinzu kommen die Zeiten für Strahlberechnung und Chunkversand, die Gesamtdauer, Tickzahl und längste Dauer je Komponente, die Zähler für den Aufzeichnungszeitraum sowie der aktuelle und der höchste Speicherverbrauch seit dem Serverstart. Die Zusammenfassung enthält `xray_ns`, `xray_share` und `xray_off_tick_ns`, jeder Tick enthält `xray_ns` und jede Verzögerungsspitze enthält `xray_ns`, `xray_part` und `xray_part_ns`. In der Baumansicht findest du die beim Chunkversand ausgeführten Komponenten in der Netzwerkphase unter `send_chunks` als `hide_ores`.
- Die Zähler erfassen gesendete Chunks mit verborgenen Blöcken, als andere Blöcke übermittelte Blöcke und mitgesendete Erzattrappen. Für die Sichtprüfung zählen sie Schritte, geprüfte Sichtlinien, wegen des Zeitbudgets abgebrochene Schritte und Durchläufe durch entfernte Abschnitte. Außerdem zählen sie aufgedeckte und wieder verborgene Blöcke, auf einmal aufgedeckte Abschnitte, gesendete Blockentitäten und deren Byteumfang sowie Änderungen, die einen Tick zu spät sichtbar wurden. Du siehst auch, wie oft der Server Clientanfragen zu verborgenen Blöcken beantwortet hat und wie oft dabei die Begrenzung griff.
- Die Speicherübersicht erfasst die überwachten Bereiche und entfernten Abschnitte der Sichtprüfung, die für die Strahlberechnung gelesenen Geländedaten, die Caches für aufgedeckte Blöcke je Welt und die darin vorgehaltenen Chunkpakete, jeweils mit Höchstwert. Sie zeigt auch, wie viele ursprünglich im Chunk verborgene Blöcke den Spielern angezeigt wurden.
- Bei deaktiviertem Anti-Xray entfallen diese Messungen und Anzeigen. Das Profil enthält dann keinen Abschnitt `hide_ores`.
- Keine Zeile nennt Spieler beim Namen. Alle Zähler und Zeiten sind Gesamtwerte.

## Profiling bei der Wiedergabe und A/B-Vergleiche {#replay-profiling-and-ab-diffs}

Du kannst den integrierten Profiler bei der deterministischen Wiedergabe mitlaufen lassen:

```sh
./calcite --replay recordings/2026-12-10-1.inputs --profile before.calcite-profile.json
```

Ziehe `before.calcite-profile.json` auf [`calcitemc.com/profile`](https://calcitemc.com/de/profile), klicke auf **Mit Datei vergleichen** und wähle `after.calcite-profile.json` aus. So siehst du bei identischen Eingaben die genauen Unterschiede je Phase und Entität. Den Inhalt in reinem Text findest du daneben in `before.calcite-profile.txt` und `after.calcite-profile.txt`.

## Warnungen bei Überlastung {#overload-warnings}

Wie Vanilla warnt Calcite, wenn die Tickschleife um mehr als `1 s + 20 * step` zurückliegt (2 s bei 20 TPS) und seit der letzten Warnung mindestens `10 s + 100 * step` Spielzeit vergangen sind (15 s oder 300 Ticks bei 20 TPS). In `logs/latest.log` und bei `console-style=vanilla` bleibt der Wortlaut von Vanilla erhalten: `Can't keep up! Is the server overloaded? Running Xms or Y ticks behind`.

Wegen dieses Mindestabstands von 300 Ticks gibt die Warnung bei anhaltender Überlastung den gesamten aufgelaufenen Rückstand an. Er kann sich aus vielen kleinen Verzögerungen zusammensetzen. Bei durchschnittlich 85 ms pro Tick dauern 300 Ticks in Echtzeit etwa 25,5 s, während im Spiel 15 s vergehen. So erscheint ungefähr alle 25 s eine Warnung über rund 10.500 ms Rückstand (etwa 210 Ticks). Mit `console-style=calcite` zeigt die Warnung die Dauer des Zeitfensters und die mittlere Tickdauer direkt an, etwa `In den letzten 25 s um 10500 ms zurückgefallen (Ø 85 ms/Tick). Überspringe 210 Ticks`. Mit `/mspt` oder `/profile spikes` kannst du anhaltende Überlastung von einzelnen Aussetzern unterscheiden.

Die Warnung nennt auch die zeitaufwendigste Tickphase während des Rückstands und ihren Anteil, den längsten Tick, die Anzahl geladener Chunks und den Speicherverbrauch des Servers. Für die Phase und den längsten Tick berücksichtigt Calcite höchstens die letzten 600 Ticks. In `logs/latest.log` und bei `console-style=vanilla` stehen diese Angaben in einer eigenen Zeile direkt nach der Vanilla-Meldung, etwa `Slowest part: entities, 62%. Worst tick: 412 ms. Loaded chunks: 2304. Memory: 3.10 GB`. Bei `console-style=calcite` stehen sie am Ende derselben Zeile. `The delay came between two ticks` bedeutet, dass der größte Teil der Verzögerung zwischen zwei Ticks entstand, etwa weil der Rechner pausiert war.

Dauert ein Tick mindestens 5 Sekunden und kann der Server ihn abschließen, schreibt Calcite außerdem `debug/snapshots/stall-<time>.txt` und vermerkt das im Protokoll. Die Datei enthält die Dauer jeder Phase dieses Ticks und der 100 vorangegangenen Ticks. Die Daten stammen aus der laufenden Überwachung. Du musst den Aussetzer also nicht mit aktivem Profiler reproduzieren. Calcite schreibt höchstens eine Datei pro Minute und behält die fünf neuesten. Wird ein Tick nie abgeschlossen, findest du ihn im Absturzbericht des Watchdogs.

## Natives CPU-Profiling mit Linux-`perf` {#native-cpu-profiling-with-linux-perf}

Die Nightly-Builds für Linux behalten die Frame-Pointer aller Funktionen bei. Dadurch kann `perf record -g` bei jeder Stichprobe den gesamten Aufrufstapel verfolgen. Auch die Symbole bleiben erhalten, sodass du die Funktionsnamen siehst. Für die Frame-Pointer ließ sich kein zusätzlicher Zeitaufwand messen. Bei sechs Wiedergaben derselben aufgezeichneten Sitzung dauerte ein Durchlauf mit Frame-Pointern 8,7 bis 10,4 Sekunden und ohne 9,2 bis 10,6 Sekunden.

### Der Serverthread {#the-server-thread}

Die Ticks laufen auf dem ersten Thread des Prozesses. Seine ID entspricht der Prozess-ID. Mit diesem Befehl nimmst du 15 Sekunden lang 499 Stichproben pro Sekunde von diesem Thread:

```sh
perf record -F 499 -g -t "$(pidof calcite)" -o calcite.data -- sleep 15
```

Mit `-p` anstelle von `-t` erfasst du alle Threads, einschließlich der Worker für die Chunkgenerierung und das Netzwerk. Führe während der Aufzeichnung `tick query` oder `tps` in der Konsole aus.

So wertest du die Aufzeichnung aus:

| Befehl | Anzeige |
| --- | --- |
| `perf report -i calcite.data --children --sort symbol -g none` | Anteil der Stichproben je Funktion einschließlich der von ihr aufgerufenen Funktionen |
| `perf report -i calcite.data --no-children --sort symbol -g none` | Anteil der Stichproben im eigenen Code jeder Funktion |
| `perf report -i calcite.data --no-children --sort symbol -g caller --symbol-filter=NAME` | Aufrufstapel, die zu `NAME` geführt haben |

Der Funktionsname setzt sich aus dem Modulpfad und dem Pfad der Funktion zusammen, verbunden durch `__`. So steht `server_level__Level__structure_starts_at` für `Level.structure_starts_at` in `src/server/level.calx`.

### Warum du `--call-graph dwarf` vermeiden solltest {#not---call-graph-dwarf}

`--call-graph dwarf` kopiert bei jeder Stichprobe höchstens 64 KB des Stacks und rekonstruiert daraus die Aufrufkette. Einige Funktionen, die bei jedem Tick durchlaufen werden, belegen allein schon mehr Platz auf dem Stack, etwa `Network.tick_level` mit 150 KB. Deshalb bricht die Aufrufkette schon ein oder zwei Frames oberhalb der Messstelle ab. Mit `-g` folgt perf den Frame-Pointern.

### In Docker {#in-docker}

Um perf im Container zu verwenden, starte den Container mit `--cap-add PERFMON`. Du kannst den Server auch vom Host aus mit perf untersuchen. Verwende dazu die Prozess-ID, die der Host sieht.

### Eigener Build {#your-own-build}

Wenn du Calcite selbst aus dem Quellcode baust, bleiben mit `CALX_PROFILE=1` die Frame-Pointer erhalten:

```sh
CALX_PROFILE=1 calx build --release src/calcite.calx -o calcite
```

Windows-Builds kommen ohne Frame-Pointer aus. Profiler unter Windows rekonstruieren die Aufrufkette anhand der Tabellen, die jedes x64-Programm enthält.
