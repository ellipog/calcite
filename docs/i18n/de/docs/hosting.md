---
title: Neustarts, Abstürze und Hosting
description: Hot Restarts, Wiederherstellung nach Abstürzen, Rettungsjournal und Hosting.
---

# Calcite hosten

Calcite ist quelloffen und steht unter der [MIT-Lizenz](../../../../LICENSE). Jeder darf Calcite betreiben oder anbieten, auch Hosting-Anbieter und Betreiber von Verwaltungspanels. Dafür brauchst du weder eine zusätzliche Lizenz noch eine Registrierung. Wenn du Kopien weitergibst, lege ihnen wie in der MIT-Lizenz vorgeschrieben `LICENSE` und `NOTICE` bei.

Informationen zum Plugin-Verzeichnis und zur Website für Veröffentlichungen findest du unter [Betrieb des Stores](../../../store-operations.md) (auf Englisch).

## Hot Restarts {#hot-restarts}

Bei einem Hot Restart übernimmt ein neuer Prozess mit demselben oder einem neuen Build den laufenden Server. Die Spieler bleiben verbunden und sehen keinen Ladebildschirm. Nur wenn Erzattrappen (`hide-ores-decoys`) aktiviert sind, erhalten sie ihre Chunks erneut. Die Welt hält kurz inne, etwa so lange wie bei einer Lag-Spitze. Dann geht das Spiel weiter.

So löst du einen Hot Restart aus:

- `restart` in der Konsole oder `/restart` als Operator der Stufe 4.
- `restart into <path>` in der Konsole startet das Programm am angegebenen Pfad anstelle von `restart-binary`. Über RCON ist das nur mit `restart-into-from-rcon=true` möglich. Spieler können diesen Befehl nicht ausführen.
- `restart transfer` übergibt die Spieler stattdessen per Transfer an den neuen Prozess. Das passiert auch, wenn die Verbindungen nicht übernommen werden können (siehe unten).
- SIGUSR2, etwa mit `kill -USR2 <pid>` oder `docker kill --signal USR2 <container>`.

SIGTERM, SIGINT und SIGHUP stoppen den Server nach wie vor.

Hot Restarts setzen Linux oder macOS voraus und werden unter Linux getestet. Unter Windows und während der Server seine Eingaben aufzeichnet (`record-inputs`), hält `restart` den Server zuerst an und startet ihn dann neu (siehe [Neustart nach dem Anhalten](#restarts-that-stop-first)). Wer über ein Plugin zur Protokollübersetzung verbunden ist, bleibt ebenfalls verbunden, sofern das Plugin die Verbindung wieder aufnehmen kann. Andernfalls fordert der Server den Spieler auf, erneut beizutreten.

### Ablauf {#what-happens}

1. Bei einem Hot Restart mit direkter Übernahme startet der alte Server das neue Programm sofort als Kindprozess mit `--prewarm` und verarbeitet weiter Ticks. Der Kindprozess erbt den lauschenden Socket, die Sockets aller Spieler in der Welt, den Kanal des Halteprozesses und einen privaten Steuerkanal. Zuvor erstellt der alte Server Momentaufnahmen der Dateien, die der Kindprozess liest und die der laufende Server verändern kann (`server.properties`, `calcite.properties`, `ops.json`, `whitelist.json`, `banned-players.json`, `banned-ips.json` und `usercache.json`). Der Kindprozess öffnet den Weltordner, ohne ihn zu sperren, lässt `server.properties` unangetastet und hält seine Logeinträge zurück. Er lädt alles, was sich im laufenden Betrieb nicht ändert (Datenpakete, Register, Weltgeneratoren, Block- und Mob-Daten, Gegenstands-Codecs und Beutetabellen). Dann meldet er über den Steuerkanal, dass die Vorbereitung abgeschlossen ist, und wartet. Inzwischen speichert der alte Server bis zu 15 Sekunden lang Chunks, die sich seit der letzten Sicherung geändert haben. So bleibt beim Anhalten weniger zu speichern. Ein `stop` während der Vorbereitung bricht diese ab und beendet den Kindprozess. Ein weiteres `restart` wartet.
2. Sobald der Kindprozess die Vorbereitung bestätigt hat und der Speichervorgang abgeschlossen ist, hält der alte Server das Spiel an. Bei aktivierten `restart-messages` sehen die Spieler über der Schnellzugriffsleiste „Restarting… back in a moment“. Standardmäßig erscheint bei einem Hot Restart keine Meldung. Der Server verarbeitet keine weiteren Ticks und liest keine neuen Spielereingaben mehr. Diese bleiben in den Systempuffern. Bereits gelesene Eingaben verarbeitet er wie im nächsten Tick und sendet die seit dem letzten Tick geänderten Blöcke. Er nimmt keine neuen Verbindungen mehr an. Sie warten in der Warteschlange des Systems auf den Prozess, der weitermacht. Der Server schließt die offenen Menüs der Spieler. Gegenstände am Mauszeiger oder im Handwerksfeld landen wieder im Inventar. Wer sich noch anmeldet oder die Konfiguration durchläuft, soll gleich erneut beitreten.
3. Der Server speichert wie bei `stop` die Spieler, Chunks, Entitäten, interessanten Orte, Weltdaten und `level.dat`, ohne etwas zu entladen. Er wartet bis zu 30 Sekunden, bis alles auf dem Datenträger liegt. Damit die Verbindung bei langsamem Speichern nicht abbricht, sendet er den Clients alle 10 Sekunden die Uhrzeit und zum Abschluss noch einmal. Danach greift der alte Server auch für die Weltgenerierung nicht mehr auf die Weltdateien zu. Nur wenn der Neustart fehlschlägt und der alte Server weitermacht, liest er sie neu ein. Zuerst entfernt er wie beim regulären Herunterfahren sein Rettungsjournal. Der neue Prozess beginnt ein eigenes. Läuft der alte Server weiter, startet er sein Journal erneut. Dann gibt der alte Server die Sperre der Welt frei.
4. Vor der Übergabe prüft der alte Server, ob er dem Kindprozess zu Beginn der Vorbereitung bereits alle jetzt in der Welt befindlichen Spieler übergeben hat und ob die gesicherten Dateien seitdem unverändert geblieben sind. Hat jemand während der Vorbereitung die Welt verlassen, nennt der alte Server zuerst den betreffenden Socket, damit der Kindprozess ihn schließt. Über den Steuerkanal übermittelt er dann für jeden Spieler den Verbindungszustand. Dazu gehören der aktuelle Verschlüsselungszustand beider Richtungen im laufenden Datenstrom, der Komprimierungsschwellwert, eingetroffene ungelesene Pakete und bereits an die Verbindung übergebene Bytes, die das System noch nicht angenommen hat und die der Kindprozess zuerst sendet. Hinzu kommen Keep-Alive, Entitäts-ID des Spielers, Chunks auf dem Client, ausstehende Bestätigungen für Teleportationen und Blockänderungen, der gerade abgebaute Block, Behälter-IDs, Chatsitzung und Signaturkette, die vom Client vorgehaltenen Chatsignaturen sowie die Abklingzeiten von Gegenständen.
5. Nach der Übergabe schließt der Kindprozess die Sockets ausgeschiedener Spieler, schreibt die zurückgehaltenen Logeinträge und `server.properties`, sperrt die Welt und liest `level.dat` im zuletzt gespeicherten Zustand neu ein. Haben sich seit Beginn der Vorbereitung die aktivierten oder deaktivierten Datenpakete, die aktivierten Funktionen oder die Generatoreinstellungen geändert, nennt er den Grund und beendet sich, damit der alte Server weitermacht. Erst nach dieser Prüfung liest er die gespeicherten Daten (Spielregeln, Anzeigetafel, Überfälle und weitere) und die Spieler ein. So erhält er auch die letzten Änderungen. Er bereitet die Chunks und Fortschritte jedes Spielers vor und meldet sich bereit. Kann er den Betrieb nicht übernehmen, etwa wegen fehlerhafter Einstellungen des Verwaltungsservers oder einer nötigen Aktualisierung der Weltdateien, meldet er den Grund, bevor er in die Weltdateien schreibt. Bis zum Startsignal greift nur der alte Server auf die Spielersockets zu.
6. Der alte Server beendet RCON, den Query-Dienst und den Verwaltungsserver, damit der Kindprozess die Ports belegen kann, und gibt ihm das Startsignal. Der Kindprozess übernimmt die Sockets und meldet jeden Spieler mit dem Zustand an, den der Client schon kennt. Er vermeidet doppelte Übertragungen. Der Client erhält aktuelle Kopien der Entitäten in der Nähe, der Bossleisten, des Befehlsbaums und des Inventars sowie die Änderungen seit dem Beitritt (siehe unten). Der Server liest die Eingaben eines Spielers erst, wenn die umliegenden Chunks geladen sind. So landet keine Aktion in einem noch nicht geladenen Chunk. Bei aktivierten `restart-messages` sehen Spieler etwa „Back! (restart took 312 ms)“.
7. Nach 3 Sekunden Betrieb meldet der Kindprozess, dass er läuft. Bis dahin wartet der alte Server ohne weitere Ticks. Er liest die Konsole weiter und leitet die Eingaben zur Ausführung an den Kindprozess weiter, auch während des Speicherns eingegebene Befehle. Erst wenn der alte Server die Kontrolle abgegeben hat, liest der Kindprozess selbst aus der Konsole. So lesen nie beide gleichzeitig. Ein in dieser Zeit angeforderter Neustart wartet auf die Übergabe. Ein Stopp beendet den Kindprozess und der alte Server gibt die Kontrolle ab.

Falls sich der vorbereitete Prozess nicht verwenden lässt, gilt Folgendes:

- Meldet der Kindprozess nicht innerhalb von `restart-timeout` Sekunden, dass er vorbereitet ist, bricht der alte Server den Neustart ab und beendet ihn. Er protokolliert den Grund in einer Zeile mit dem Präfix `**** RESTART FAILED` und läuft mit allen Spielern ohne Unterbrechung weiter. Bei aktivierten `restart-messages` sehen Spieler „Restart failed, the server runs on“.
- Beendet sich der Kindprozess vorzeitig, meldet er etwas anderes als den Abschluss der Vorbereitung (etwa bei einem älteren Build ohne `--prewarm`) oder tritt während der Vorbereitung ein Spieler bei, bricht der alte Server die Vorbereitung ab und beendet den Kindprozess. Das gilt auch bei Wiederverwendung der Socketnummer eines ausgeschiedenen Spielers. Der Server startet dann ohne Vorbereitung neu. Er hält das Spiel an, speichert und startet erst dann das neue Programm.
- Lässt sich das neue Programm gar nicht zur Vorbereitung starten, protokolliert der alte Server eine Warnung mit der Ursache laut Betriebssystem und startet ohne Vorbereitung neu. Dabei versucht er nach dem Anhalten erneut, das Programm zu starten.
- Tritt während der Spielpause jemand bei oder hat sich eine der gesicherten Dateien (`server.properties`, `calcite.properties`, `ops.json`, `whitelist.json`, `banned-players.json`, `banned-ips.json` oder `usercache.json`) während der Vorbereitung oder der Pause geändert, bricht der alte Server die Übergabe ab und beendet den vorbereiteten Kindprozess. Er startet das Programm erneut und übergibt ihm den bereits angehaltenen Server.

Wenn der Kindprozess nach dem Anhalten meldet, dass er nicht weitermachen kann, nicht rechtzeitig bereit ist, sich vorher beendet oder gar nicht startet, beendet ihn der alte Server, holt sich die Weltsperre zurück und läuft mit allen verbundenen Spielern weiter. Das gilt auch, wenn das Speichern nach 30 Sekunden noch nicht abgeschlossen ist. Die Konsole nennt den Grund in einer Zeile mit dem Präfix `**** RESTART FAILED`. Bei aktivierten `restart-messages` sehen Spieler „Restart failed, the server runs on“. Die Bereitschaftsmeldung muss nach Abschluss des Speicherns innerhalb von `restart-timeout` Sekunden ab Versand der Übergabe eintreffen. Spätestens 27 Sekunden nach der letzten Zeitmeldung an die Clients muss sie vorliegen, damit die Verbindungen nicht abbrechen.

Fehlt einem hochgeladenen Programm das Ausführungsbit, setzt der Server es vor dem Start. Wenn das System das neue Programm trotzdem nicht startet, nennt die Zeile `**** RESTART FAILED` den Systemfehler und die nötigen Schritte.

| Fehler | Häufige Ursache |
|---|---|
| `EACCES` | Der Server kann das Ausführungsbit nicht setzen, sein Benutzer darf einen Ordner im Pfad nicht öffnen oder das Laufwerk ist mit `noexec` eingehängt. |
| `ENOEXEC` | Das System kann dieses Programm nicht ausführen. Es handelt sich etwa um einen Build für ein anderes System oder eine andere CPU, ein Skript ohne `#!`-Zeile oder einen unvollständigen Upload. |
| `ENOENT` | Die Datei existiert, aber eine Voraussetzung fehlt, etwa der Interpreter aus der `#!`-Zeile eines Skripts oder der für einen fremden Build nötige Programmlader oder die C-Bibliothek. |
| `EPERM` | Eine Sicherheitsrichtlinie wie SELinux, AppArmor oder das seccomp-Profil eines Containers oder die Dateiattribute verhindern die Ausführung. |
| `ETXTBSY` | Die Datei ist noch zum Schreiben geöffnet, etwa während eines Uploads. |

Beendet sich der Kindprozess nach dem Startsignal oder bestätigt er nicht innerhalb von 60 Sekunden, dass er läuft, übernimmt der alte Server wieder. Er beendet den Kindprozess, sperrt die Welt erneut, nimmt wieder Verbindungen an und startet RCON und den Query-Dienst neu. Der Verwaltungsserver bleibt bis zum nächsten Neustart aus. Die Spielerverbindungen sind im Kindprozess schon weitergelaufen. Der alte Server kann dort nicht anknüpfen und schließt sie. Die Spieler können sofort wieder beitreten. Hält der Supervisor die Verbindungen (siehe [Spieler bei einem Absturz](#players-through-a-crash)), bleiben sie offen. Der Supervisor hält die Spieler wie bei einem Absturz und der alte Server konfiguriert sie erneut und meldet sie an. Nur Verbindungen mit Protokollübersetzung durch ein Plugin werden geschlossen. Die Konsole nennt den Grund in einer Zeile mit dem Präfix `**** RESTART FAILED after the new process took over`.

Nach der Übergabe beendet sich der alte Server oder wird zum Halteprozess, wenn das Programm, das Calcite gestartet hat, auf ihn wartet (siehe unten). Der neue Prozess schreibt weiter in dieselbe Datei `logs/latest.log`. Stürzt ein neuer Build nach seiner Betriebsbestätigung ab, ist das ein gewöhnlicher Absturz. Siehe [Spieler bei einem Absturz](#players-through-a-crash).

### Dauer {#how-long-it-takes}

Der neue Prozess startet parallel zum laufenden Server. Erst wenn er die Vorbereitung bestätigt, hält der alte Server das Spiel an ([D2268](../../../decisions.md)). Die Spieler warten also nur auf das Speichern und die Übergabe.

Gemessen mit `src/rig/hot_restart.calx` im Release-Build unter Linux in Docker unter WSL 2 mit 16 Threads auf einem ansonsten unbeschäftigten Rechner. Zwei Spieler waren online, mit Verschlüsselung und Komprimierung, in einer neuen flachen Welt mit Sichtweite 4. Die letzte Spalte zeigt den Median aus 6 Durchläufen für die im Log gemessene Zeit vom letzten Tick des alten Servers bis zur Übernahme der Spieler durch den neuen Prozess.

| Spieler | Modus | Vom Anhalten bis zur Übergabe |
| --- | --- | --- |
| 2 | `restart` | 142 ms |
| 2 | SIGUSR2 über den Halteprozess | 140 ms |
| 2 | Ein Spieler liest keine Daten | 147 ms |
| 2 | Änderungen an `view-distance`, `simulation-distance` und `difficulty` im Spiel übernommen | 143 ms |
| 2 | Geänderte Einstellungen, deren alte Werte für verbundene Spieler weitergelten | 146 ms |
| 2 | Register durch ein Datenpaket geändert, beide Spieler neu konfiguriert | 140 ms |
| 2 | Wechsel zu einem anderen Build | 143 ms |

Vor D2268 startete der neue Prozess erst nach dem Anhalten. Dieselben sieben Fälle dauerten damals 386 bis 871 ms. Langsames Speichern verlängert die Pause weiterhin. Bei einem vor D2268 künstlich auf 25 s verlängerten Speichervorgang dauerte die Pause 25,3 s. Die Clients erhielten in dieser Zeit alle 10 Sekunden die Uhrzeit. Ein Client trennt die Verbindung, wenn er 30 Sekunden lang nichts vom Server hört. Deshalb beginnt die Wartefrist für den neuen Prozess mit der letzten Zeitmeldung an die Clients nach dem Speichern.

Während der neue Prozess die Welt lädt, hält der alte noch seine eigene Kopie. In diesen Sekunden braucht der Rechner Speicher für zwei Server. Plane bei einem Container mit Speicherlimit genug Platz für beide ein. Sonst beendet der OOM-Killer des Kernels möglicherweise einen davon. Trifft es den neuen Prozess, läuft der alte mit seinen Spielern weiter. Trifft es zuerst den alten, verlieren die Spieler die Verbindung.

### Einstellungen für Hot Restarts {#hot-restart-settings}

In calcite.properties:

| Einstellung | Standard | Wirkung |
| --- | --- | --- |
| `hot-restart` | `true` | Mit `false` schickt `restart` die Spieler stattdessen per Transfer zum neuen Prozess. |
| `restart-binary` | leer | Programm für den Neustart. Der Server liest den Wert vor jedem Neustart neu ein. Bei leerem Wert verwendet er denselben Pfad wie beim ursprünglichen Start. |
| `restart-into-from-rcon` | `false` | Erlaubt über RCON die Befehle `restart into <path>`, `update` und `upgrade`. Wird beim Serverstart eingelesen. |
| `restart-messages` | `false` | Die folgenden Meldungen informieren Spieler über der Schnellzugriffsleiste über Beginn, Ende, Dauer oder Fehlschlag des Neustarts. |
| `restart-message-start` | `Restarting… back in a moment` | Erscheint beim Anhalten des Spiels. Leer bedeutet keine Meldung. |
| `restart-message-back` | `Back! (restart took {ms} ms)` | Erscheint, sobald der neue Prozess die Spieler übernommen hat. `{ms}` steht für die Dauer des Neustarts. Leer bedeutet keine Meldung. |
| `restart-message-failed` | `Restart failed, the server runs on` | Erscheint, wenn der Neustart fehlschlägt und der Server weiterläuft. Leer bedeutet keine Meldung. |
| `restart-message-missing` | `Restart failed: the new build isn't there` | Erscheint, wenn das Programm für den Neustart fehlt. Leer bedeutet keine Meldung. |
| `restart-rejoin-message` | `The server is restarting. Join again in a moment.` | Grund für die Trennung, wenn Spieler nicht verbunden bleiben können und erneut beitreten müssen. Diese Meldung erscheint immer. Ist der Wert leer, gilt der Standardtext. |
| `restart-timeout` | 15 | Wartezeit in Sekunden, bis der neue Prozess bereit sein muss. Danach übernimmt der alte Server die Spieler wieder. Zulässig sind 1 bis 25. |

Die Antwort „Restarting the server“ auf `restart` ist wie „Stopping the server“ bei `stop` eine Befehlsrückmeldung. Wer den Befehl ausführt, sieht sie, sofern die Spielregel `send_command_feedback` es zulässt. Andere Operatoren sehen „[Name: Restarting the server]“, wie bei jedem Operatorbefehl in Vanilla. Bei aktiviertem `broadcast-console-to-ops` gilt das auch für Konsolenbefehle.

### Upgrade {#upgrading}

Lege den neuen Build am ursprünglichen Startpfad oder am unter `restart-binary` angegebenen Pfad ab und führe `restart` aus. Linux verhindert das Überschreiben laufender Programme („Text file busy“). Kopiere den neuen Build daher neben die alte Datei und benenne ihn dann um. Das geht mit `cp calcite-new /srv/mc/calcite.tmp && mv /srv/mc/calcite.tmp /srv/mc/calcite`. Fehlt nach einem Upload über SFTP oder den Dateimanager eines Panels das Ausführungsbit, setzt der Server es beim Neustart für den Eigentümer. Der laufende Prozess hält die alte Datei geöffnet, beim Neustart wird die neue ausgeführt. Dabei zählt der aktuelle Pfad. Du kannst also auch einen symbolischen Link auf den neuen Build umstellen. Mit `restart into /path/to/calcite` probierst du einen Build aus, ohne etwas zu ersetzen. Startet er nicht, läuft der alte Server weiter.

Muss der neue Build die Weltdateien auf dem Datenträger aktualisieren, kann er sie nicht übernehmen, solange der alte Server sie geöffnet hat. Der alte Server läuft weiter und meldet den Grund. Stoppe ihn und starte dann den neuen Build.

### Änderungen seit dem Beitritt der Spieler {#what-changed-since-the-players-joined}

Durch geänderte Einstellungen oder einen neuen Build müsste der neue Prozess den Clients unter Umständen andere Daten senden als beim Beitritt. Er nennt die Änderungen in einer Zeile mit dem Präfix `Changed since the clients joined` und übernimmt sie auf eine von drei Arten. Bei allen dreien bleibt die Verbindung bestehen.

**Im laufenden Spiel.** Der neue Prozess sendet die Pakete, die Vanilla bei derselben Änderung im laufenden Betrieb sendet.

| Änderung | Was die Spieler erhalten |
| --- | --- |
| `view-distance`, `force-view-distance` | Den neuen Radius und bei größerer Sichtweite die zusätzlichen Chunks. Bei kleinerer Sichtweite entfallen die Chunks außerhalb des Radius. |
| `simulation-distance` | Die neue Simulationsdistanz |
| `difficulty` | Die neue Schwierigkeit |
| `op-permission-level`, Operatoren | Die jeweilige Berechtigungsstufe und den Befehlsbaum |
| Die Spielregeln `reduced_debug_info`, `immediate_respawn` und `limited_crafting` | Die zugehörigen Entitäts- und Spielereignisse |
| `motd`, `server-icon.png` | Die Serverdaten |
| `bug-report-link` | Die Links des Servers |
| `resource-pack`, `resource-pack-sha1`, `resource-pack-id`, `resource-pack-prompt`, `require-resource-pack` | Der Server entfernt das alte Paket und bietet das neue an. Wer ein Pflichtpaket ablehnt, wird wie bei der Anmeldung getrennt. |
| Das Paket aus den `assets/`-Ordnern der Plugins, `plugin-resource-pack-assets` | Bei geändertem Inhalt entfernt der Server das alte Paket und bietet das neue an. Sonst behalten die Spieler ihr Paket. |
| `max-world-size`, Weltgrenze | Die Weltgrenze |
| `hide-ores`, `hide-ores-decoys`, `hide-ores-raycast`, `hide-ores-extra-blocks` | Erneut alle Chunks, die nächsten zuerst. Das Datenvolumen entspricht dem beim Beitritt. Bei aktiviertem `hide-ores-decoys` gilt das für jeden Hot Restart, weil jeder Prozess eigene Attrappen platziert. |
| Tags, Rezepte und Fortschritte aus Datenpaketen oder einem neuen Build | Die Tags, Rezepte, das Rezeptbuch und die Fortschritte |
| Von Plugins registrierte Kanäle | Die neue Liste |
| Sonstige Änderungen im Spiel | Erneut die Tab-Liste, Uhrzeit, Wetter, Spawnpunkt, Tick-Rate, Gesundheit, Erfahrung, Effekte, Attribute, Bossleisten, Befehle und Inventar |

Die folgenden Einstellungen gelten ab dem Start des neuen Prozesses ohne Mitteilung an die Clients. Dazu gehören `allow-flight`, `allowed-connection-ids`, `broadcast-console-to-ops`, `broadcast-rcon-to-ops`, `chat-spam-threshold-seconds`, `command-spam-threshold-seconds`, `enable-legacy-status`, `enable-status`, `entity-broadcast-range-percentage`, `function-permission-level`, `hide-online-players`, `key-rotation-period-seconds`, `log-ips`, `max-chained-neighbor-updates`, `max-tick-time`, `pause-when-empty-seconds`, `player-idle-timeout`, `rate-limit`, `region-file-compression`, `spawn-protection`, `status-contact-details`, `sync-chunk-writes`, `text-filtering-config` und `text-filtering-version` sowie die Netzwerkdienste mit `enable-query`, `query.port`, `enable-rcon`, `rcon.port`, `rcon.password`, `management-server-*` und `status-heartbeat-interval`. Das gilt auch für alle Einstellungen in calcite.properties, die in den anderen Tabellen dieses Abschnitts fehlen. `crash-guard` und `crash-keep-players` werden nur beim Start des von dir aufgerufenen Prozesses eingelesen. Ein Neustart ändert sie daher nicht.

**Für bereits verbundene Spieler unverändert.** Jede Verbindung behält die Werte von der Anmeldung. Neue Werte gelten erst für spätere Anmeldungen.

| Änderung | Auswirkung auf bereits verbundene Spieler |
| --- | --- |
| `network-compression-threshold` | Jede Verbindung behält ihren Schwellwert. |
| `enforce-secure-profile` | Die Vorgabe bei der Anmeldung gilt weiterhin für die Chatprüfung. |
| `online-mode`, `prevent-proxy-connections`, `velocity-forwarding`, `velocity-secret`, `login-throttle`, `pending-connections-per-address`, `accepts-transfers` | Keine. Die Anmeldung ist abgeschlossen. |
| `max-players` | Niemand wird getrennt. |
| `white-list`, `enforce-whitelist` | Niemand wird getrennt. |
| `gamemode`, `force-gamemode` | Keine. Sie gelten beim Beitritt. |
| `enable-code-of-conduct` und die zugehörigen Texte | Keine. Sie gelten beim Beitritt. |
| `server-ip`, `server-port` | Die Verbindung bleibt bestehen. Neue Verbindungen nutzen die neue Adresse und den neuen Port. |
| Bei jedem Start erzeugtes Schlüsselpaar des Servers | Jede Verbindung behält ihre bestehende Verschlüsselung. |
| Serverkennung mit dem Namen des Builds | Spieler sehen die neue Kennung im Debug-Bildschirm, wenn sie später beitreten oder neu konfiguriert werden. |

**Erneute Konfiguration.** Manche Angaben lassen sich dem Client nur während der Konfiguration und bei einer neuen Anmeldung übermitteln. Dafür durchläuft jeder Spieler auf derselben Verbindung die Konfiguration mit den Angaben des neuen Prozesses und meldet sich erneut an. Kurz erscheint ein Ladebildschirm. Die Verbindung bleibt bestehen und es erscheinen keine Meldungen zum Verlassen oder Beitreten. Die Spieler kehren an dieselbe Stelle, mit demselben Inventar und auf demselben Fahrzeug zurück. Maßgeblich ist der beim Anhalten gespeicherte Stand. Offene Menüs wurden wie bei jedem Hot Restart geschlossen.

| Änderung |
| --- |
| `hardcore` |
| Dimensionen, etwa wenn ein Datenpaket eine hinzufügt oder entfernt |
| Register, etwa wenn ein Datenpaket eine Gemäldevariante, ein Biom oder einen Dimensionstyp ändert oder ein neuer Build andere Register enthält |
| Aktivierte Funktionen, etwa durch ein Funktionspaket |
| Blöcke, Gegenstände, Entitäten und andere Plugin-Registrierungen, etwa nach dem Hinzufügen, Entfernen oder Aktualisieren eines Plugins |
| Ein Datenpaketregister, das ein Plugin an Clients mit der zugehörigen Mod sendet |
| `level-name`, also eine andere Welt |
| Angaben, die der alte Build den Clients übermittelt hat und die dieser Build nicht kennt |

`level-seed`, `level-type`, `generator-settings`, `generate-structures`, `initial-enabled-packs` und `initial-disabled-packs` gelten nur beim Erstellen einer Welt. Bestehende Welten bleiben unverändert. `use-native-transport` und `enable-jmx-monitoring` haben in Calcite keine Wirkung.

Spieler müssen die Verbindung nur wechseln, wenn der neue Prozess sie nicht übernehmen kann. Mögliche Gründe sind ein nicht unterstütztes Clientprotokoll (neue Spielversion), ein unlesbares Übergabeformat, der ausdrückliche Befehl `restart transfer`, eine ausstehende Wiederherstellung für eine Welt eines Speicher-Plugins, möglicherweise noch nicht auf dem Datenträger gespeicherte Daten, das Speichern der Welt ohne Rettungsjournal, Windows oder die Aufzeichnung der Eingaben (`record-inputs`). Die Konsole nennt den Grund in den Neustartmeldungen. Spieler gelangen per Transfer zurück oder werden bei deaktiviertem `accepts-transfers` zum erneuten Beitritt aufgefordert (siehe unten). Ein älterer Build kann die Übergabedaten eines neueren oft nicht lesen. Bei der Rückkehr zu einem älteren Build müssen Spieler daher meist die Verbindung wechseln.

### Neustart nach dem Anhalten {#restarts-that-stop-first}

Manchmal kann kein neuer Prozess den laufenden Server übernehmen. Dann hält `restart` den Server wie `stop` an und startet ihn erneut, sobald er die Welt freigegeben hat. Bei einem Update gilt das ebenfalls. Das betrifft folgende Fälle:

- unter Windows,
- während der Aufzeichnung der Servereingaben (`record-inputs`),
- wenn ein Speicher-Plugin die eigene Welt des Servers verwaltet,
- solange eine von einem Plugin erstellte Welt noch auf die Wiederherstellung wartet,
- bei `sync-chunk-writes=false`, wenn sich eine Regionsdatei nicht auf den Datenträger schreiben ließ,
- solange die Welt ohne Rettungsjournal gespeichert wird, weil es sich nicht schreiben ließ.

Die Spieler kommen per Transfer zurück oder werden zum erneuten Beitritt aufgefordert (siehe [Neustart per Transfer](#restarting-by-transfer)).

Der von dir gestartete Prozess bleibt bestehen, bis der letzte Server beendet ist. Container, Dienste, Hosting-Panels und Terminals erkennen also kein Prozessende und starten keinen zweiten Server. Fordert währenddessen jemand mit `stop`, Strg+C oder einem Signal das Anhalten an, bleibt der Server aus. Unter Linux und macOS startet der Supervisor den Server neu. Bei `crash-guard=false` ersetzt das neue Programm das alte unter derselben Prozess-ID.

Unter Windows startet der von dir aufgerufene Prozess den Server als zweite `calcite.exe` und wartet auf ihn. Deshalb zeigt der Task-Manager zwei Prozesse. Der erste belegt etwa 5 MB, überlässt die Konsole dem Server und beendet sich mit dessen Status. `--pidFile` erhält die Prozess-ID des ersten Prozesses. Beendest du einen der beiden im Task-Manager, stoppt der Server ohne zu speichern. Bei `crash-guard=false` gibt es nur einen Prozess. Dann hält `restart` den Server ohne erneuten Start an. Bei einem Update startet der neue Server als eigener Prozess.

### Der Halteprozess {#the-holder}

Ist `crash-guard` aktiviert, wie unter Linux und macOS üblich, übernimmt der Supervisor (siehe [Neustart nach einem Absturz](#starting-again-after-a-crash)) von Anfang an die Rolle des Halteprozesses. Er leitet Signale weiter, räumt beendete Prozesse auf und endet mit dem letzten Server. Dann entfällt das folgende Verfahren.

Bei `crash-guard=false` kann sich der alte Server beim ersten Hot Restart nicht einfach beenden, wenn etwas auf seinen Prozess wartet, etwa PID 1 im Container, ein systemd-Dienst oder die Shell im Terminal. Er ersetzt sich deshalb durch einen kleinen Prozess mit derselben PID. Dieser hat folgende Aufgaben:

- Er leitet SIGTERM, SIGINT, SIGHUP und SIGUSR2 an den aktuellen Server weiter. So stoppen `docker stop`, `systemctl stop` und Strg+C den Server wie gewohnt und SIGUSR2 startet ihn neu.
- Auch während der Übergabe gehen Stoppsignale nicht verloren. Erreicht ein Signal zuerst den alten Server, gelangt es mit der Übergabe zum neuen. Trifft es während des Wechsels zum Halteprozess ein, wartet es auf ihn.
- Er räumt beendete Prozesse auf, wie es für PID 1 erforderlich ist.
- Er endet mit dem letzten Server und übernimmt dessen Rückgabestatus.

Der Halteprozess belegt etwa 6 MB, öffnet kein Log und schreibt nichts. Weitere Neustarts verwenden denselben Prozess. Es gibt daher immer nur einen. Wird er abgebrochen, erkennt der Server den geschlossenen Kanal und fährt sauber herunter.

### Docker {#docker}

Wenn Calcite im Container als PID 1 mit `restart: unless-stopped` läuft, brauchst du keine zusätzliche Einrichtung.

- Der Halteprozess hält PID 1 über Neustarts hinweg aktiv und leitet `docker stop` an den Server weiter.
- Ein Neustart schreibt nur Dateien, die auch beim normalen Start geschrieben werden, und nichts außerhalb des Serverordners. Das Root-Dateisystem darf daher schreibgeschützt sein.
- Liegt der Build auf einem Volume, etwa bei `restart-binary=/data/calcite`, kopiere den neuen Build dorthin und führe `docker kill --signal USR2 calcite` aus.
- Gib `docker stop` wie gewohnt Zeit zum Speichern, etwa mit `--stop-timeout 60`.

### Sicherheit {#security}

Der Steuerkanal besteht aus einem Socketpaar ohne Datei oder benannten Socket. Andere Prozesse können sich daher nicht damit verbinden. Die Übergabedaten einschließlich der Verbindungsschlüssel gelangen nie auf den Datenträger. Schlüssel, Verschlüsselungszustände und Chat-Schlüssel erscheinen nie im Log. Die Client-Sockets sind nur im alten Server und im neuen Prozess geöffnet. Der Halteprozess behält lediglich seinen eigenen Kanal. `restart into` führt das angegebene Programm unter dem Benutzerkonto des Servers aus. Deshalb ist der Befehl nur in der Konsole und bei `restart-into-from-rcon=true` auch über RCON verfügbar. Vor der Prüfung löst Calcite Pfade relativ zum Serverordner in absolute Pfade auf. So startet es genau die geprüfte Datei.

### Was bei einem Hot Restart verloren geht oder sich ändert {#what-a-hot-restart-doesnt-carry-over}

- Offene Behälter schließen sich wie bei jeder Trennung. Ihr Inhalt wird gespeichert.
- Was Vanilla nicht speichert, wird wie beim Stoppen und erneuten Starten zurückgesetzt. Dazu zählen die laufende Verwendung eines Gegenstands, etwa das Spannen eines Bogens oder das Essen, und `/tick freeze`. Die Clients erfahren die Tick-Rate des neuen Prozesses und dass das Spiel weiterläuft.
- Da die Welt neu geladen wird, erhalten alle Entitäten außer Spielern neue IDs. Der Server sendet sie erneut an die Clients. Dabei können sie auf ihre genaue Position zurückspringen.
- Wer noch die Anmeldung oder Konfiguration durchläuft, wird zum erneuten Beitritt aufgefordert.
- Bei Spielern mit Protokollübersetzung durch ein Plugin lädt die Welt kurz neu. Da die Verbindungsdaten des Plugins im alten Prozess liegen, schickt der neue Prozess den Client erneut durch die Konfiguration. Die Spieler kehren an ihren bisherigen Ort zurück. Sie melden sich dabei neu an, daher gilt eine Änderung an `unsigned-chat-for-older-versions` für sie sofort.
- Dazu muss das Plugin eine laufende Verbindung übernehmen können. Andernfalls fordert der Server zum erneuten Beitritt auf. Die Spieler verlassen den Server beim Anhalten und ihre Daten werden wie bei jeder Trennung gespeichert. Auch bei einem anschließenden Fehlschlag des Neustarts müssen sie erneut beitreten.

## Neustart per Transfer {#restarting-by-transfer}

Kann der neue Prozess die Spielerverbindungen nicht übernehmen, schickt Calcite die Spieler mit dem Transferpaket von Vanilla zurück zum Server, statt sie einfach zu trennen. Das passiert, wenn der neue Build beim Hot Restart den Zustand des alten nicht lesen oder das Clientprotokoll nicht verwenden kann, sowie bei `restart transfer`, unter Windows und während der Eingabeaufzeichnung. Sonstige Änderungen übernimmt der Server für die verbundenen Spieler wie oben beschrieben. Scheitert der neue Prozess oder startet er gar nicht, findet kein Transfer statt. Der alte Server übernimmt seine Spieler wieder und läuft weiter. Bei einem Hot Restart schickt er sie erst weiter, wenn der neue Prozess 3 Sekunden gelaufen ist. Bis dahin behält er sie bei einem Fehler. Die Spieler sehen kurz „Connecting to the server“ und kehren an ihren bisherigen Ort zurück. Niemand sieht dabei die Meldungen „joined the game“ oder „left the game“.

So läuft ein Transfer ab:

1. Offene Menüs schließen sich, als hätten die Spieler sie selbst geschlossen. Gegenstände am Mauszeiger oder im Handwerksfeld landen wieder im Inventar. Schlafende Spieler wachen auf.
2. Der Hot Restart speichert die Welt vor dem Start des neuen Prozesses. Gibt es keinen neuen Prozess, speichert der Neustart selbst die Welt.
3. Wer bereits in der Welt ist oder noch die Konfiguration durchläuft, erhält ein Cookie namens `calcite:restart` und anschließend einen Transfer zur ursprünglichen Adresse samt Port oder zum eingestellten Ziel `restart-transfer-address`. Der Server hält die Verbindung bis zu 5 Sekunden offen, bis der Client den Transfer gelesen und die Verbindung geschlossen hat. Inzwischen liest und verwirft er eingehende Daten. Beim Schließen mit ungelesenen Daten würde die Verbindung zurückgesetzt. Dadurch könnte das Transferpaket vor dem Lesen verloren gehen.
4. Die Spieler verbinden sich erneut und durchlaufen die übliche Authentifizierung. Danach fragt der Server bei der Anmeldung nach dem Cookie. Mit gültigem Cookie kehrt der Spieler ohne Beitrittsmeldung an dieselbe Position zurück, mit derselben Blickrichtung und gegebenenfalls wieder auf seinem Reittier oder Fahrzeug.

Voraussetzungen:

- `accepts-transfers=true` in server.properties. Andernfalls würde der Server per Transfer zurückkehrende Spieler abweisen. Stattdessen fordert er sie mit dem Text aus `restart-rejoin-message` zum erneuten Beitritt auf.
- Beim Versand des Transfers muss die Zieladresse bereits Verbindungen annehmen. Ein Vanilla-Client versucht sofort und genau einmal, sich zu verbinden. Antwortet niemand, zeigt er „Failed to connect to the server“. Beim Hot Restart besitzt der neue Prozess zu diesem Zeitpunkt bereits den lauschenden Socket. Bei einem Neustart, der [den Server zuerst anhält](#restarts-that-stop-first), findet ein Transfer nur statt, wenn `restart-transfer-address` auf einen antwortenden Server verweist. Sonst erscheint die oben genannte Meldung.

Wer anstelle eines Transfers die Meldung erhält:

- Spieler, die sich noch anmelden. Im Anmeldeprotokoll gibt es kein Transferpaket.
- Spieler mit Versionen vor 1.20.5, die über ein Übersetzungsplugin verbunden sind. Diese Versionen kennen das Transferpaket noch nicht.
- Spieler mit einem Übersetzungsplugin, das die Verbindung bei der Prozessübernahme nicht wieder aufnehmen kann. Sie verlassen den Server beim Anhalten, bevor ein Transfer gesendet wird.
- Alle Spieler, wenn `accepts-transfers` deaktiviert ist.
- Alle Spieler hinter einem Velocity-Proxy (`velocity-forwarding=true`), weil sie den Proxy beim Transfer umgehen würden.

### restart-transfer-address {#restart-transfer-address}

Mit `restart-transfer-address` in calcite.properties gibst du das Ziel an, zu dem der Server die Spieler anstelle ihrer ursprünglichen Adresse schickt. Verwende `host` oder `host:port`. Der Standardport ist 25565. Setze IPv6-Adressen in eckige Klammern, etwa `[2001:db8::1]:25565`. Nutze diese Einstellung, wenn die Spieler während des Neustarts auf einen anderen Server wie eine Lobby wechseln sollen oder wenn sie über ihre eingegebene Adresse nicht zurückgeschickt werden können. Ein Neustart, der [den Server zuerst anhält](#restarts-that-stop-first), nimmt zunächst keine neuen Verbindungen mehr an und prüft dann, ob die Zieladresse eine Verbindung akzeptiert. So scheitert die Prüfung bei einer Adresse, die auf den herunterfahrenden Server selbst verweist. Ob die Spieler zum Ziel gelangen oder nicht, der Server startet hier wieder. Für einen dauerhaften Umzug verwende `stop`.

Damit Spieler ohne Beitrittsmeldung auf den Zielserver gelangen, braucht dieser dieselbe Datei `calcite-restart.secret`. Sonst treten sie wie gewöhnlich bei. Die Uhren der beiden Rechner sollten höchstens ein paar Sekunden voneinander abweichen.

### Cookie und geheimer Schlüssel {#the-cookie-and-the-secret}

Das Cookie enthält ein Token mit folgenden Angaben:

- UUID des Spielers,
- Erstellungszeit und Ablaufzeit (60 Sekunden später),
- einer zufälligen Nonce,
- dem Aufenthaltsort des Spielers mit Dimension, Position, Blickrichtung und der UUID der Entität, auf der er saß.

Calcite signiert das Token mit HMAC-SHA256 und einem 32 Byte langen geheimen Schlüssel aus `calcite-restart.secret` im Serverordner. Beim ersten Neustart, der sie benötigt, erstellt Calcite diese Datei mit Leserechten nur für den Serverbenutzer (Modus 0600) und behält sie anschließend. Können andere Benutzer die Datei lesen, verwendet Calcite sie nicht und vermerkt das im Log. Löschst du sie, erstellt der nächste Neustart eine neue. Weder der geheime Schlüssel noch ein Token erscheint im Log. Bei aktiviertem `record-inputs` enthält die Aufzeichnung neben dem privaten Serverschlüssel auch die gesendeten Tokens. Schütze sie deshalb genauso wie den geheimen Schlüssel.

Nur wenn der Spieler per Transfer ankommt und der Server einen geheimen Schlüssel hat, fragt er bei der Anmeldung nach dem Cookie. Er weist es in folgenden Fällen zurück:

- Die Signatur stimmt nicht.
- Das Token ist abgelaufen oder seine Erstellungszeit liegt mehr als 5 Sekunden in der Zukunft.
- Das Token gehört einem anderen Spieler.
- Es wurde schon verwendet. Jedes Token gilt nur einmal. Ein Hot Restart übernimmt die Liste der verwendeten Tokens.
- Der Inhalt ist gar kein Token.

Lehnt der Server ein Cookie ab, nennt er den Grund im Log und der Spieler tritt wie gewohnt bei. Das Cookie ersetzt nie die Authentifizierung. Im Onlinemodus prüft der Sitzungsserver von Mojang weiterhin jeden Spieler. Die UUID im Cookie muss zum authentifizierten Profil passen. Das Cookie bestimmt nur, ob der Beitritt ohne Meldung erfolgt und wo ein Spieler landet, in dessen gespeicherten Daten die Position fehlt. Das Inventar und alle übrigen Angaben stammen aus den gespeicherten Daten.

## Plugins bei Upgrades und Rollbacks {#plugins-across-upgrades-and-rollbacks}

Wurde ein Update oder Rollback der Programmdatei unterbrochen, ersetze sie nicht von Hand durch einen älteren Build. Dieser versteht möglicherweise das Austauschjournal nicht und verweigert dann den Start. Lass vor dem Wechsel zu einer älteren Version einen kompatiblen Build die Wiederherstellung abschließen. Lösche das Journal nicht, denn die Programmdatei und die Wasmtime-Bibliothek passen möglicherweise nicht zusammen.

Nach der Weltsicherung und vor dem Austausch des Programms kopiert `upgrade` die Ordner `plugins/` und `plugins-data/` nach `backups/pre-upgrade-<from>-<timestamp>-plugins/`. Bei WASM-Plugins ist die neue Version zu diesem Zeitpunkt bereits heruntergeladen, damit Calcite die Plugins mit ihrer Wasmtime-Bibliothek prüfen kann. Jede geschriebene Datei wird erneut gelesen und anhand ihrer SHA-256-Prüfsumme geprüft. Im Sicherungsordner listet `plugin-set.txt` alle Dateien mit SHA-256-Prüfsumme und Größe auf. Wie die Weltsicherung entsteht die Kopie im laufenden Betrieb. Die eigene Datenbank jedes Plugins, `plugins/<id>/plugin.sqlite`, und jede SQLite-Datenbank, die ein Plugin in seinem Datenordner geöffnet hat, werden vollständig kopiert, einschließlich aller bis dahin gespeicherten Daten. Bei anderen Dateien, in die ein Plugin gerade schreibt, kann die Kopie unvollständig sein. Scheitert das Kopieren, bricht das Upgrade ab. Am laufenden System hat sich dann nichts geändert.

Calcite spielt Upgrade-Sicherungen nicht automatisch zurück. Um zur vorherigen Version zurückzukehren, stoppe den Server und stelle die Welt und die Plugins gemeinsam aus derselben Sicherung wieder her. Verschiebe die aktuellen Ordner zuerst an einen anderen Ort. Verwende den Weltordner aus `backups/pre-upgrade-<from>-<timestamp>/` sowie `plugins` und `plugins-data` aus `backups/pre-upgrade-<from>-<timestamp>-plugins/` anstelle von `plugins/` und `plugins-data/`. Stellst du nur einen Teil wieder her, passen die Plugindaten nicht mehr zur Welt. `upgrade` nennt beim Sichern beide Ordner.

Jede Installation, Aktualisierung und Entfernung mit `plugin` (siehe [Plugins installieren](guide/installing-plugins.md)) und jedes Plugin-Update mit `update --plugins` ersetzt den bisherigen Wiederherstellungspunkt in `backups/`. Mit `plugin rollback confirm` oder, sofern Calcite seither kein separates Update erhalten hat, `update rollback` stellst du beim Neustart die Ordner `plugins/` und `plugins-data/` gemeinsam wieder her, bevor Plugins geladen werden. Calcite prüft die Sicherung zunächst anhand von `plugin-set.txt` und lehnt beschädigte Sicherungen ab. Beim Neustart kopiert es den aktuellen Stand nach `backups/plugins-replaced-<time>/`, prüft die Kopie und tauscht dann beide Ordner aus. Hält der alte Prozess noch eine Datei darin geöffnet, wartet Calcite bis zu 20 Sekunden auf die Freigabe. Bricht ein Start ab, nachdem ein Ordner dafür verschoben wurde, nennt das Log seinen Speicherort. Bis der Ordner wieder an seinem Platz ist, lädt kein Plugin. Ein Rollback überschreibt nie einen älteren `plugins-replaced`-Ordner. Der neue Prozess übernimmt keinen Pluginzustand aus dem alten. Scheitert der Austausch, bevor beide Ordner an ihrem Platz sind, macht Calcite die Verschiebungen rückgängig, protokolliert den Grund und startet mit den bisherigen Plugins. Kann es den Rollback-Vermerk anschließend nicht entfernen, lädt es bei diesem Start keine Plugins und versucht es beim nächsten vollständigen Start erneut. Kann es die Ordner nicht zurückverschieben, nennt es den Speicherort der Kopie im Log. Bis zum nächsten vollständigen Start lädt es auch nach einem Hot Restart keine Plugins. Beim nächsten vollständigen Start schließt es den Vorgang ab oder macht ihn rückgängig. Der Build nach dem Rollback muss diese Rollback-Funktion unterstützen. Ein älterer Build lässt den Vorgang bis zum nächsten Start eines geeigneten Builds offen.

Bei einem vorgemerkten Plugin-Rollback erfolgt auf jedem System ein vollständiger Neustart. Die Spieler werden getrennt und der Server startet neu. Bei einem Hot Restart könnte der alte Prozess die Kontrolle zurückerlangen und mit den inzwischen ausgetauschten Ordnern weiterlaufen. Ein vorher ausgelöster Hot Restart lässt das Rollback deshalb vorgemerkt und meldet dies. Vor jeder Änderung an Plugindateien legt Calcite den Wiederherstellungspunkt an. So führt `plugin rollback` auch nach einem Abbruch mitten in der Änderung zum vorherigen Stand zurück. Die oben beschriebene Upgrade-Sicherung spielst du von Hand zurück.

Nach der Sicherung geschriebene Plugindaten werden nicht in den wiederhergestellten Stand eingemischt. Sie bleiben im Ordner `plugins-replaced`. Möchtest du einzelne Daten zurückholen, halte den Server an, kopiere die benötigten Dateien aus `backups/plugins-replaced-<time>/plugins-data/<plugin>/` nach `plugins-data/<plugin>/` und starte den Server wieder. Kopiere nur Dateien, die die wiederhergestellte Plugin-Version lesen kann. Das Datenformat kann sich zwischen Versionen ändern.

## Nach einem Absturz {#after-a-crash}

### Was ein Absturz für Spieler bedeutet {#what-a-crash-costs-a-player}

Mit den Standardeinstellungen unter Linux oder macOS erlebt ein Spieler, der beim Absturz in der Welt ist, Folgendes:

1. Das Spiel zeigt „Reconfiguring“ an. Der [Supervisor](#the-supervisor-holds-the-connections) hält die Verbindung offen und der Chat bleibt erhalten.
2. Etwa eine Sekunde später ist der Spieler wieder dort, wo er kurz vor dem Absturz war.
3. Höchstens etwa eine Viertelsekunde Fortschritt geht verloren. Kein Gegenstand erscheint doppelt oder verschwindet.

Niemand muss erneut beitreten, den Server neu starten oder die Welt reparieren. Den Absturzbericht findest du unter `crash-reports/`. Der Auslöser des Absturzes bleibt aus der Welt ausgeschlossen, bis ein Operator ihn wieder zulässt.

Haben Spieler gerade viel neues Gelände erkundet, dauert es länger. Der Server schreibt zuerst jeden Chunk aus dem Journal in die Welt und prüft ihn. Bis dahin bleiben die Spieler verbunden und sehen „Reconfiguring“. In einem Test dauerte es 18 bis 27 Sekunden, 26.592 Chunks und 45.598 Entitäts-Chunks wiederherzustellen. In einem anderen dauerten 25.355 Chunks und 50.128 Entitäts-Chunks 19 bis 37 Sekunden. Beide Tests liefen auf vier Kernen eines Core i9-13900K mit btrfs. Ab 500 wiederherzustellenden Chunks nennt die Konsole zuerst die Anzahl und dann etwa alle 5 Sekunden den Fortschritt. Lass den Vorgang abschließen. Bei einem Abbruch beginnt er beim nächsten Start von vorn.

Gemessen mit `src/rig/crash_guard.calx --shipped`. Drei Spieler platzierten Blöcke, liefen umher, füllten eine Truhe, benannten ein Haustier um und ließen Gegenstände fallen. Über die Konsole wurden Punktestand und Uhrzeit gesetzt. Nach 22 bis 31 Sekunden stürzte der Server ab. Jede Variante lief zehnmal. Die letzte Spalte zeigt 20 Durchläufe mit kill -9 bei ausgeschaltetem Supervisor und Journal. Dabei speichert der Server wie Vanilla. Die letzte Speicherung lag beim Abbruch 20 bis 35 Sekunden zurück. Vanilla speichert alle 5 Minuten automatisch, entsprechend viel kann verloren gehen. Angegeben sind Median und schlechtester Wert in Sekunden.

| | Panic im Server-Thread | Panic beim Tick eines Mobs | kill -9 des Servers | kill -9 wie bei Vanilla |
| --- | --- | --- | --- | --- |
| Zurück im Spiel | 0,93 / 1,54 | 1,02 / 1,76 | 0,64 / 0,93 | Verbindung getrennt |
| Server läuft wieder | 0,55 / 0,95 | 0,63 / 1,12 | 0,26 / 0,45 | Sobald ihn jemand oder etwas startet |
| Längste Zeit ohne Paket | 0,41 / 0,61 | 0,55 / 0,81 | 0,45 / 0,75 | |
| **Zurückgesetzter Zeitraum** | | | | |
| Platzierte Blöcke | 0,0 / 0,2 | 0,1 / 0,2 | 0,0 / 0,1 | 7,5 / 9,4 |
| Von einem Spieler gefüllte Truhe | 0,0 / 0,2 | 0,0 / 0,2 | 0,0 / 0,0 | 6,5 / 9,7 |
| Spielerposition | 0,1 / 0,2 | 0,2 / 0,2 | 0,2 / 0,3 | 28,2 / 34,6 |
| Spielerinventar | 0,0 / 0,2 | 0,0 / 0,2 | 0,0 / 0,0 | 27,7 / 34,2 |
| Name eines Haustiers | 0,0 / 0,0 | 0,0 / 0,1 | 0,0 / 0,0 | 27,5 / 34,0 |
| Fallen gelassene Gegenstände | 0,0 / 0,0 | 0,0 / 0,0 | 0,0 / 0,0 | 27,3 / 33,8 |
| Punktestand | 0,0 / 0,0 | 0,0 / 0,0 | 0,0 / 0,1 | 28,1 / 34,6 |
| Uhrzeit | 0,0 / 0,0 | 0,0 / 0,0 | 0,0 / 0,0 | 25,7 / 32,2 |
| Verdoppelte oder verlorene Gegenstände | Keine | Keine | Keine | 15 bis 25 von 36 verdoppelt |

Der zurückgesetzte Zeitraum reicht vom sichtbaren Ergebnis der Aktion bis zum Absturz. Das kann ein neu platzierter Block, ein belegter Truhenplatz, der geänderte Name des Haustiers oder die Antwort der Konsole sein. Aktionen, die beim Absturz noch auf dem Weg zum Server waren, sind nicht mitgezählt. In allen Durchläufen blieben alle drei Spieler verbunden, `calcite --check-world` fand keine Fehler und der Server schrieb einen Absturzbericht. Bei den Tests mit dem Mob stellte das Journal den Mob wieder her und der neue Server entfernte ihn beim Laden.

So funktionieren die einzelnen Komponenten und so schaltest du sie in calcite.properties aus:

| Komponente | Aufgabe | Deaktivierung |
| --- | --- | --- |
| [Supervisor](#starting-again-after-a-crash) | Startet den Server nach einem Absturz neu und schreibt bei einem erzwungenen Abbruch oder Hänger den Bericht. | Mit `crash-guard=false` endet der Prozess wie bei Vanilla. Die folgenden Funktionen, die den Supervisor benötigen, fallen ebenfalls weg. |
| [Spieler verbunden halten](#players-through-a-crash) | Hält die Spielerverbindungen über den Absturz hinweg offen. | Bei `crash-keep-players=false` werden alle getrennt und treten erneut bei, sobald der Server wieder läuft. |
| [Rettungsjournal](#the-rescue-journal) | Sichert den Spielstand im Viertelsekundentakt. | Bei `rescue-journal=false` geht bei einem Absturz so viel verloren wie in Vanilla. |
| [Schutz vor Hängern](#hangs) | Beendet einen Server, der keine Ticks mehr verarbeitet, und startet ihn neu. | `crash-hang-seconds=0` |
| [Schutz vor Absturzschleifen](#crash-loops) | Nach 3 Abstürzen in 10 Minuten bleibt der Server aus. | Nicht abschaltbar. Am nächsten kommt dem `crash-loop-limit=100`. |
| [Quarantäne](#the-crash-report-and-the-quarantine) | Hält den Auslöser des Absturzes aus der Welt fern. | Keine Einstellung. Mit `quarantine release <id>` gibst du einen einzelnen Eintrag frei. |
| Meldungen | Informieren Spieler darüber, dass ihre Verbindung offen bleibt und warum sie zurück im Spiel sind. | Standardmäßig aus. Mit `crash-messages=true` schaltest du sie ein. |

Unterschiede zu Vanilla:

| | Vanilla | Calcite |
| --- | --- | --- |
| Nach einem Absturz | Der Prozess endet. Ein anderes Programm oder ein Benutzer muss ihn neu starten. | Der Supervisor startet ihn in etwa einer Sekunde neu. |
| Spieler | Werden getrennt und treten erneut bei, sobald der Server wieder läuft. | Bleiben verbunden und sind nach etwa einer Sekunde wieder im Spiel. |
| Verlust durch kill -9 oder den OOM-Killer | Bei Blöcken etwa 10 Sekunden, sonst alles seit der letzten automatischen Speicherung, bis zu 5 Minuten | Etwa eine Viertelsekunde |
| Verlust durch eine Ausnahme im Server-Thread | Keiner. Der Server speichert die Welt nach der Ausnahme in dem Zustand, den sie hinterlassen hat. | Etwa eine Viertelsekunde. Der Server speichert nichts aus der Welt, die der abgestürzte Thread gerade verändert hat. |
| Kurz vor kill -9 in eine Truhe gelegte Gegenstände | Erscheinen an beiden Orten. | Erscheinen genau einmal an ihrem letzten Ort. |
| Auslöser des Absturzes | Wird beim nächsten Start wieder geladen und verursacht oft den nächsten Absturz. | Kommt in Quarantäne. |

### Das Rettungsjournal {#the-rescue-journal}

Calcite führt ein Rettungsjournal. So geht bei einem Absturz nur ein Bruchteil einer Sekunde Spielzeit verloren statt des gesamten Fortschritts seit der letzten automatischen Speicherung. Gegenstände erscheinen weder doppelt noch verschwinden sie. Das ist eine bewusste Verbesserung gegenüber Vanilla.

Alle Viertelsekunde schreibt der Server am Ende eines Ticks die Änderungen nach `rescue/<level-name>/` im Serverordner neben der Welt. Wenn `level-name` ein Pfad ist, mit einem `.` oder Leerzeichen endet oder ein unter Windows unzulässiges Zeichen wie `:` enthält, verwendet der Server stattdessen `rescue-paths/<SHA-256 of level-name>/`. Bei solchen Welten ist im Folgenden mit `rescue/<level-name>/` dieser Ersatzordner gemeint. Alle Daten entsprechen dem Stand am Ende desselben Ticks:

- Spieler mit Position, Inventar, Endertruhe, Erfahrung, Effekten und Reittier oder Fahrzeug. Fortschritte und Statistiken kommen alle 30 Sekunden dazu.
- `level.dat` und geänderte gespeicherte Daten wie Punktestände, Karten, Befehlsspeicher, Überfälle, Weltgrenze und Uhrzeit.
- Alle im Spiel geänderten Chunks mit platzierten oder abgebauten Blöcken sowie geänderten Truhen und anderen Blockentitäten.
- Entitäten in der Nähe jedes Spielers, Entitäten, die den Chunk gewechselt haben, und alle 10 Sekunden sämtliche geladenen Entitäten.

Jeder Schreibvorgang fasst die Daten zu einem Paket mit Prüfsumme zusammen und synchronisiert es mit dem Datenträger. Der Spieler und die Truhe, in die er Gegenstände gelegt hat, oder die fallengelassenen Gegenstände gehören zum selben Paket. Bei einem Absturz werden sie daher gemeinsam wiederhergestellt. Bei hoher Serverlast oder einem langsamen Datenträger kann sich der Schreibvorgang um einige Sekunden verzögern, bis alle nötigen Daten in dasselbe Paket passen. Regulär gespeicherte Spieler- und Weltdaten gelangen zuerst ins Journal. Jede Dimension hat außerdem ein eigenes Journal für Entitäten. So ist das Journal nie älter als die Welt. Den Weltordner schreibt Calcite genau wie Vanilla. Beim sauberen Herunterfahren entfernt Calcite das Journal, bei einem Hot Restart ebenfalls, sobald die Daten auf dem Datenträger liegen. Ließ sich etwas nicht speichern, bleibt das Journal erhalten. Das Log weist darauf hin und beim nächsten Start stellt der Server die Daten daraus wieder her. Bei `sync-chunk-writes=false` bleibt ein Chunk im Journal, bis seine Regionsdatei auf dem Datenträger liegt. Scheitert das Schreiben der Datei, meldet das Log den Fehler und das Journal bleibt erhalten. Wird der Fehler erst nach dem Anhalten des Spiels entdeckt, scheitert der Hot Restart. Andernfalls [hält der Neustart den Server zuerst an](#restarts-that-stop-first) und beim Start werden die Daten aus dem Journal wiederhergestellt. Prüfe vor dem Neustart den Datenträger.

Beim nächsten Start spielt der Server das Journal vor dem Laden der Welt ein, sofern alle Pakete die Prüfung bestehen. Die Prüfsummen müssen stimmen, alle Dateien und Chunks lesbar sein, die Spielerdateien zu den jeweiligen Spielern und die Chunks zu ihren Koordinaten gehören. Auch die Datenversion muss zum Server passen und die `level.dat` der Welt muss dem Journal bekannt sein. So wird eine aus einem Backup wiederhergestellte Welt nicht überschrieben. Hat der Absturz das letzte Paket unterbrochen, entfällt es. Kann der Server eine Datei nicht lesen oder schreiben, etwa wegen eines vollen Datenträgers, einer unter Windows geöffneten Datei oder fehlender Rechte, macht er seine Änderungen rückgängig und versucht es fünf Sekunden lang erneut. Hält unter Windows ein anderes Programm die Datei offen, wartet er bis zu einer Minute und nennt die Datei sofort im Log. Dann genügt es, das Programm zu schließen. Andernfalls stoppt der Server und das Journal bleibt erhalten. Im Log stehen die Datei, der Grund und bei Platzmangel die ungefähre Zahl der fehlenden MB. Du hast zwei Möglichkeiten. Schaffe Platz oder behebe die Ursache und starte den Server erneut, um alles wiederherzustellen. Bestätigt das Log den Stand der letzten Speicherung, kannst du auch `rescue/<level-name>/` verschieben und ohne Journal starten. Dann geht alles seit der letzten vollständigen Speicherung verloren. Eine Datei mit zu langem Namen lässt sich auch in der Welt nicht speichern. Der Server überspringt sie, nennt sie im Log und stellt alles andere wieder her. Das gilt auch für Chunks mit mehr als 128 MiB an Daten. Der Server kann sie nicht lesen und greift auf einen älteren Journaleintrag zurück. Fehlt dieser oder ist der gespeicherte Stand neuer, bleibt der zuletzt gespeicherte Chunk erhalten. Entitäten stammen immer aus dem Eintrag, da ihre Speicherdaten keinen Zeitstempel haben. Das Log zeigt, welcher Stand verwendet wurde. Ist `level.dat` dauerhaft unlesbar, ersetze die Datei durch eine ältere Kopie, etwa aus einem Backup. Das Journal ist meist neuer und wird dann wie unten beschrieben verschoben. Alles seit der letzten Speicherung geht verloren. Ist das Journal fehlerhaft oder weichen zurückgelesene Daten von den geschriebenen ab und hat noch kein früherer Start mit dem Einspielen begonnen (siehe unten), verschiebt der Server das gesamte Journal nach `rescue/<level-name>/refused-<time>/`, protokolliert einen Fehler und startet mit dem letzten Speicherstand. Zuvor macht er bereits vorgenommene Änderungen rückgängig. Gelingt das etwa wegen Platzmangels nicht oder bricht der Start beispielsweise durch einen weiteren Absturz ab, bleibt das Journal erhalten. Der nächste Start setzt die Wiederherstellung fort. Der Server startet erst nach dem vollständigen Einspielen. Schaffe bei Platzmangel Speicherplatz und starte den Server erneut. Lass den Rettungsordner dann unbedingt an seinem Platz, sonst kann die Welt unvollständig sein. Ist der Weltordner leer, verschiebt der Server das Journal ebenfalls nach `refused-<time>/` und erstellt eine neue Welt. War nur der Datenträger des Ordners nicht eingehängt, liegt die alte Welt noch darauf. Stoppe den Server und hänge den Datenträger ein. Liegen direkt in `rescue/<level-name>/` `.bin`-Dateien, gehören sie zur neuen Welt: Verschiebe sie zuerst an einen anderen Ort. Verschiebe dann die Dateien aus `refused-<time>/` zurück nach `rescue/<level-name>/` und starte den Server neu. Vor dem Ersetzen kopiert der Server die betroffenen Dateien einschließlich der Regionsdateien nach `replaced/` unter `rescue/<level-name>/recovering-<id>/`. Nach Abschluss der Wiederherstellung heißt der Ordner `rescue/<level-name>/applied-<time>/`. Die letzten drei eingespielten Journale bleiben erhalten. Chunks kommen ohne Beleuchtung zurück. Diese wird beim Laden neu berechnet. Im Log siehst du, was wiederhergestellt wurde.

```
Nach unerwartetem Abbruch aus dem Rettungsjournal wiederhergestellt: 3 Spieler, level.dat, 7 Datendateien, 3 Fortschritts- und Statistikdateien, 9 Chunks und 105 Entitätschunks, Stand Tick 800. Ersetzte Dateien unter ./rescue/world/applied-2026-12-05_16-19-52/replaced
```

Ein nach dem letzten Paket gespeicherter Chunk wird auf dessen Stand zurückgesetzt, damit er zu den Spielerdaten passt. Startet der [Supervisor](#starting-again-after-a-crash) den Server neu, nennt die Zeile den Absturzbericht.

Speichert ein Plugin die Chunks oder Entitäten der Welt selbst, spielt der Server das Journal über diesen Speicher in Schritten ein, die ein späterer Start abschließen kann. Vor der ersten Änderung schreibt er `rescue/<level-name>/recovering-<id>/attempt.bin`. Darin stehen der Levelname, die Welt, für jeden Regionsordner die Angabe, ob er den Pluginspeicher nutzt, sowie alle einzuspielenden Journale samt Größe und SHA-256. Vor jeder Änderung kopiert er die zu ersetzenden Daten in den benachbarten Ordner `replaced/`. Lässt sich der Speicher nicht öffnen oder schlägt das Schreiben, Leeren der Puffer oder Zurücklesen fehl, macht der Server nichts rückgängig. Journal und Kopien bleiben erhalten. Das Log erklärt, warum sich das Journal nicht vollständig einspielen ließ. Der Server startet bewusst nicht, damit niemand in einer nur teilweise wiederhergestellten Welt spielt. Prüfe, ob das Plugin installiert ist und geladen wird und ob sein Speicher erreichbar ist. Starte dann den Server erneut. Er spielt das Journal erneut ein und setzt die Wiederherstellung nur über denselben Speicher fort. Ohne das Plugin ändert er nichts und startet auch nicht. Einen unlesbaren Chunk- oder Entitätsdatensatz überschreibt der Server wie einen lesbaren mit dem Eintrag aus dem Journal, behält aber keine Kopie und nennt ihn im Log. Sobald sich alles zurücklesen lässt, wird `recovering-<id>/` zu `applied-<time>/`.

Bearbeite die Datensätze in einem solchen Speicher weder im laufenden Betrieb noch nach einem Stopp mit verbliebenem Journal. Ändert etwas anderes als der Server einen Datensatz, etwa durch einen manuellen Datenbankeingriff, überschreibt ihn der Server nicht. Seine eigenen Änderungen bleiben im Journal. Das Log nennt Welt und Datensatz. Solange die Änderungen ausstehen, kann der Server nicht neu starten. Auch das Startprotokoll nennt den betroffenen Datensatz. Du hast zwei Möglichkeiten. Willst du die Serveränderungen speichern, stelle den ursprünglichen Datensatz einschließlich seiner Revision wieder her. Ein laufender Server versucht es innerhalb von etwa 30 Sekunden erneut, ein gestoppter beim Start. Willst du die externe Änderung behalten, stoppe den Server und verschiebe `rescue/<level-name>/`. Nach einem sauberen Stopp verlierst du nur, was der Speicher noch nicht übernommen hat. Nach einem Absturz verlierst du alles seit der letzten Speicherung.

Ist ein solcher Speicher erreichbar, lehnt aber bei jedem Start einen Datensatz ab, startet der Server nicht und es geht nichts verloren. Das Log nennt den Datensatz, den Grund der Ablehnung und eine Datei. Sorge nach Möglichkeit dafür, dass das Plugin den Datensatz annimmt, und starte den Server erneut. Geht das nicht, lege in `rescue/<level-name>/` die leere Datei `leave-out-refused` an und starte den Server. Er macht dann ohne die Datensätze weiter, die das Plugin ablehnt, spielt alles andere ein und nennt jeden ausgelassenen Datensatz im Log. Was das Journal davon enthält, bleibt in `rescue/<level-name>/left-out-<time>/`, wird später aber nicht mehr eingespielt. In der Welt bleiben der Chunk, die Entitäten oder die interessanten Orte eines solchen Datensatzes so, wie der Speicher sie zuletzt hatte. Neuere Änderungen daran fehlen also. Hatte der Speicher sie nie, beginnen sie von vorn: Der Chunk wird neu generiert, ohne das darin Gebaute. Ein Chunk kann dann älter sein als die Spieler und Entitäten um ihn herum, und Gegenstände können doppelt vorhanden oder verschwunden sein. Die Datei gilt für einen Start: Der Server entfernt sie nach der Wiederherstellung, auch wenn nichts ausgelassen wurde. Der Server startet weiterhin nicht, lässt nichts aus und behält die Datei, wenn das Plugin mehr als 64 Datensätze ablehnt, abstürzt oder nicht antwortet, wenn etwas anderes einen abgelehnten Datensatz geändert hat oder wenn sich der Ordner `left-out-<time>/` nicht schreiben lässt.

Hat ein früherer Start bereits mit dem Einspielen begonnen, kann sich die Welt schon verändert haben. Fehlt nun ein Journal oder hat es sich geändert, ist die `level.dat` der Welt dem Journal unbekannt oder hat sich die Datenversion des Servers geändert, lässt sich die Wiederherstellung nicht fortsetzen. Auch dann verschiebt der Server nichts und erklärt das Problem im Log. Stelle zum Starten die damals verwendeten Journale unverändert wieder her oder stelle den Weltordner, den Pluginspeicher und `rescue/<level-name>/` gemeinsam aus demselben Backup wieder her. Lass `recovering-<id>/` an seinem Platz. Daran erkennt der nächste Start eine möglicherweise unvollständige Wiederherstellung. Verschiebe `rescue/<level-name>/` nur dann, wenn dieser Ordner im Backup fehlt und du die gesamte Welt samt Pluginspeicher daraus wiederherstellst. Dann gibt es keine teilweise eingespielten Änderungen.

Jedes Journal eines Satzes kann den neuesten Eintrag für einen Chunk enthalten. Deshalb legt der Server alle gemeinsam ab. Vor dem ersten Verschieben schreibt er `rescue/<level-name>/retiring.bin` mit Größe, SHA-256 und Ziel jedes Journals. Nach dem letzten Verschieben entfernt er die Datei. Findet er sie beim Start, schließt er zuerst das Verschieben ab und protokolliert das. Inzwischen geänderte Journale bleiben erhalten und werden wie üblich eingespielt. Kann er ein Journal nicht verschieben, entfernt er es und protokolliert das. Ist `retiring.bin` unlesbar oder gehört zu einer anderen Welt, startet der Server nicht und verschiebt nichts. Ist ein aufgeführtes Journal unlesbar oder lässt es sich weder verschieben noch entfernen, startet der Server ebenfalls nicht. Bereits verschobene Journale bleiben am Ziel, `retiring.bin` bleibt erhalten und der nächste Start erledigt den Rest. In beiden Fällen steht im Log, was du tun musst.

Unabhängig vom Plugin startet der Server bei keiner Welt, wenn `rescue/<level-name>/` vorhanden, aber unlesbar ist. Er ändert dann nichts, damit er ein enthaltenes Journal nie für verschwunden hält. Sorge dafür, dass der Server den Ordner lesen kann, und starte ihn erneut. Er startet auch nicht, wenn der Ordner ein für eine andere Welt begonnenes `recovering-<id>/` enthält, etwa nach einer Kopie von einem anderen Server. Starte zuerst die andere Welt, damit die Wiederherstellung abgeschlossen wird, oder stelle diesen Weltordner samt Speicher und `rescue/<level-name>/` gemeinsam aus demselben Backup wieder her.

Suche im Startprotokoll nach „The rescue journal in … couldn't be applied in full“. Prüfe vor dem nächsten Versuch, ob `level-name` und Serverversion mit denen übereinstimmen, mit denen das Journal geschrieben wurde. Meldet das Log stattdessen, dass alles Wiederherstellbare in der Welt ist, aber der letzte Schritt fehlgeschlagen ist, starte den Server noch einmal.

Ist der ursprüngliche Speicher endgültig verloren, stelle nach Möglichkeit ein passendes Backup wieder her. Als letzten Ausweg kannst du bei gestopptem Server die Welt und den restlichen Pluginspeicher sichern und dann den gesamten im Log genannten Rettungsordner (meist `rescue/<level-name>/`) verschieben. So überspringst du die Wiederherstellung. Ein fehlender Anbieter wird dadurch nicht geladen. Lässt sich die Welt ohne Journal öffnen, kann sie zwischen dem letzten Speicherstand und dem Stand des Journals liegen. Sobald du in diesem Zustand spielst, kannst du das durch Zurückverschieben des Ordners nicht mehr rückgängig machen.

| Einstellung (calcite.properties) | Standard | Wirkung |
| --- | --- | --- |
| `rescue-journal` | `true` | `false` deaktiviert das Journal. Bei einem Absturz gehen so viele Daten verloren wie in Vanilla. |
| `rescue-interval-ticks` | 5 | Ticks zwischen Schreibvorgängen im Journal, von 1 bis 1200. 5 entspricht einer Viertelsekunde. |
| `rescue-journal-max-mb` | 256 | Größe in MiB, ab der das Journal auf die letzte Kopie jeder Datei und jedes Chunks reduziert wird, von 16 bis 65536. Bis dahin kann es etwa doppelt so viel Platz belegen, bei einem Fehler auch mehr. |

Kann der Datenträger das Journal vorübergehend nicht aufnehmen, etwa bei Platzmangel, läuft der Server weiter und nennt den Grund im Log. Ausstehende Daten bleiben im Arbeitsspeicher. Der Server versucht es zunächst nach einer Sekunde erneut, später alle 30 Sekunden. Im Log steht, wann das Schreiben gelingt. Bis dahin gelangen auch Chunks und Spielerdateien nicht in die Welt. Bei einem Absturz geht daher alles seitdem verloren, und `save-all` meldet, dass das Speichern fehlgeschlagen ist. Bei einer einzelnen nicht schreibbaren Spielerdatei versucht es der Server genauso erneut, ohne andere Vorgänge aufzuhalten.

Stoppst du inzwischen den Server, speichert er die Welt ohne Journal. Zuvor legt er im Weltordner die leere Datei `rescue-past-…` an. Sie signalisiert beim nächsten Start, dass das Journal älter ist als die Welt. Lass sie dort liegen. Der nächste Start entfernt sie.

Hat das Journal 5 Minuten lang nichts aufgenommen, obwohl Änderungen darauf warten, oder warten 256 MiB davon, wartet der Server nicht länger und speichert die Welt ohne Journal, wie bei `rescue-journal=false`. Bei einem Absturz geht dann verloren, was noch nicht gespeichert ist. Auch dabei legt der Server die leere Datei im Weltordner an. Das alte Journal bleibt, bis die ganze Welt gespeichert ist. Danach beginnt von selbst ein neues. Jeder dieser Schritte steht im Log. Lässt sich auch die Welt nicht speichern, etwa weil der Datenträger voll ist, warten ihre Chunks und Entitäten im Arbeitsspeicher und der Server versucht es erneut. Ab insgesamt 512 MiB gehen die ältesten verloren und das Log nennt jeden einzelnen. Schaffe also vorher Platz. Sind Chunks verloren gegangen und nie wieder gespeichert worden, beginnt ein neues Journal erst, nachdem du den Server gestoppt und neu gestartet hast. Bis ein neues Journal beginnt, [hält ein Neustart den Server zuerst an](#restarts-that-stop-first).

Gemessen mit 20 laufenden Bots und einigen geänderten Chunks pro Sekunde schreibt der Server beim Standardintervall von einer Viertelsekunde etwa 110 KiB/s und synchronisiert 3,5-mal pro Sekunde. Bei einer Sekunde (`rescue-interval-ticks=20`) sind es etwa 45 KiB/s und eine Synchronisierung. Bei 20 Spielern kostet jeder Schreibvorgang im Standardintervall etwa eine Millisekunde eines Server-Ticks, bei einer Sekunde wegen der größeren Datenmenge etwa fünf. Bei 100 Spielern an acht Orten sind es im Standardintervall etwa 2,8 MiB/s und vier Synchronisierungen pro Sekunde. Jeder Schreibvorgang kostet etwa drei Millisekunden eines Ticks. Der Server speichert Chunks zur selben Zeit wie Vanilla in der Welt und schreibt sie auf den Datenträger, sobald der nächste Journaleintrag dort steht, meist innerhalb einer Viertelsekunde. So ist die Welt dem Journal nie voraus.

### Was bei einem Absturz verloren geht {#what-a-crash-loses}

| Daten | Maximaler Verlust bei einem Absturz |
| --- | --- |
| Spielerposition, Inventar, Endertruhe, XP und Effekte | etwa eine Viertelsekunde |
| Fortschritte und Statistiken | 30 Sekunden |
| `level.dat` und gespeicherte Daten | etwa eine Viertelsekunde |
| Im Spiel geänderte Blöcke und Blockentitäten, darunter Truheninhalte | etwa eine Viertelsekunde |
| Entitäten in Spielernähe oder mit Chunkwechsel, etwa Haustiere, fallengelassene Gegenstände, Rahmen und Loren | etwa eine Viertelsekunde |
| Position und Zustand anderer Entitäten, etwa eines Mobs, der in seinem Chunk umherläuft | 10 Sekunden |

Ein Schreibvorgang verzögert sich, wenn sich mehr Chunks geändert haben, als sich in einem Tick kopieren lassen, oder wenn die letzten beiden Schreibvorgänge noch nicht auf dem Datenträger angekommen sind. Bei 100 Spielern folgten 99 von 100 Schreibvorgängen innerhalb von 6 Ticks (0,3 Sekunden) auf den vorigen, während des gleichzeitigen Beitritts aller Spieler innerhalb von 8 Ticks (0,4 Sekunden). Die längsten Pausen verursacht der Datenträger. Auf einem anderweitig ausgelasteten Rechner dauerte ein Schreibvorgang 3 Sekunden. Automatisches Speichern verlängert die Pausen kaum, da das Journal parallel weiterläuft. Mit einem Drittel der Kopierzeit zur Simulation eines langsameren Rechners lagen 99 von 100 Abständen bei höchstens 7 Ticks, beim Beitritt bei höchstens 10. Der längste Abstand betrug 17 Ticks.

Mit `rescue-journal=false` gehen bei einem Absturz so viele Daten verloren wie in Vanilla. Bei Blöcken sind es etwa 10 Sekunden, bei allem anderen die Zeit seit der letzten automatischen Speicherung (bis zu 5 Minuten). Gegenstände, die in den letzten Minuten in eine Truhe gelegt wurden, tauchen an beiden Orten wieder auf. Die Messwerte mit und ohne Journal findest du unter [Was ein Absturz einen Spieler kostet](#what-a-crash-costs-a-player).

### Absturzbericht und Quarantäne {#the-crash-report-and-the-quarantine}

Bei einer Panic oder einem Absturz durch ein Signal wie SIGSEGV oder SIGABRT führt ein eigener Thread vor dem Beenden folgende Schritte aus.

1. Er schreibt `crash-reports/crash-<time>-server.txt` im Vanilla-Format und protokolliert `This crash report has been saved to: <path>`. Beschreibung und Kategorie nennen die aktuelle Tätigkeit des Servers, etwa „Ticking entity“ mit UUID und Position der Entität, „Ticking block entity“ mit Position, „Executing command block“, einen Block-, Flüssigkeits- oder Zufallstick, eine Funktion oder einen Befehl samt Ausführendem und Level. Der Ausnahmeabschnitt enthält die Panic-Meldung und den Calx-Stacktrace als `at`-Zeilen im Java-Format.
2. Er gibt den Speicherthreads bis zu 7 Sekunden, um bereits übergebene Daten zu schreiben (Spieler, `level.dat`, gespeicherte Daten, Chunks, Entitäten, interessante Orte). Aus der Welt, die der abgestürzte Thread gerade geändert hat, speichert er nichts, da Änderungen unvollständig sein könnten. Vanilla speichert nach einem Absturz die ganze Welt. Calcite verzichtet bewusst darauf.
3. Er stellt den im Bericht genannten Auslöser unter Quarantäne. Der Server endet mit Status 101.

Vanilla lädt den Auslöser beim nächsten Start erneut und stürzt wieder ab. Calcite verhindert das.

| Auslöser | Beim nächsten Start |
| --- | --- |
| Entität | Wird nicht geladen. Ihre Daten werden unter `debug/quarantine/entity-<uuid>.nbt` gesichert und die Entfernung wird protokolliert. |
| Blockentität | Wird geladen, erhält aber keine Ticks. |
| Block-, Flüssigkeits- oder Zufallstick | Entfällt an dieser Stelle. |
| Befehlsblock | Wird nicht ausgeführt. |
| Funktion | Wird nicht ausgeführt. |

Die Liste steht in `calcite-quarantine.json` neben `server.properties`. Einträge bleiben auch bei Neustarts und neuen Builds erhalten, bis du sie freigibst.

- `quarantine list` zeigt alle Einträge mit ihrer Nummer an.
- `quarantine release <id>` entfernt einen Eintrag. Eine freigegebene Entität wird aus ihren gesicherten Daten wiederhergestellt, sobald ihr Chunk geladen ist (`forceload add` oder ein Spieler in der Nähe).

Beide Befehle erfordern wie `stop` Berechtigungsstufe 4. Befehle, die Spieler oder die Konsole eingegeben haben, kommen nicht in Quarantäne. Im Bericht steht, wer sie ausgeführt hat.

Bei kill -9, einem Eingriff des OOM-Killers oder einem Absturz vor dem Laden der Welt läuft dieser Thread nicht. Startet der Server mit `--after-crash <report>`, wie es ein Supervisor veranlasst, stellt er die in den `while:`-Zeilen des Berichts genannten Auslöser unter Quarantäne.

### Weltdateien prüfen {#checking-the-worlds-files}

```
calcite --check-world <folder>
```

Der Befehl liest alle Dateien der Welt in `<folder>`, dem Ordner mit `level.dat`. Er gibt für jede unlesbare Datei eine Zeile aus und anschließend eine Zusammenfassung. Ist mindestens eine Datei unlesbar, endet er mit Status 1, andernfalls mit 0. Er prüft Folgendes.

- Bei Regions-, Entitäts- und POI-Dateien prüft er den Header und die Position jedes Chunks. Er prüft, dass sich keine zwei Chunks überschneiden und dass jeder Chunk lesbar ist und zu seiner Position passt.
- `level.dat`, Spielerdaten und gespeicherte Daten einschließlich der `.dat_old`-Kopien
- Dateien für Fortschritte und Statistiken

Der Befehl ändert nichts und sperrt die Welt nicht. Führe ihn bei gestopptem Server aus, da eine gerade geschriebene Datei als fehlend erscheinen kann. Zurückgebliebene temporäre Dateien (`*.tmp`) werden gezählt, gelten aber nicht als Fehler.

### Regionsdateien der Welt reparieren {#repairing-the-worlds-region-files}

```
calcite --repair-world <folder>
```

repariert die Regions-, Entitäts- und POI-Dateien der Welt in `<folder>`, dem Ordner mit `level.dat` oder `level.dat_old`. Führe ihn bei gestopptem Server aus, als der Benutzer, der den Server startet: Geänderte Dateien gehören dem, der den Befehl ausführt.

**Was er tut.** Er belegt währenddessen die `session.lock` der Welt und bricht ab, wenn ein anderer Server sie hält. Einen Ordner ohne `level.dat` oder `level.dat_old` und eine Welt, die ein Speicher-Plugin verwaltet, lehnt er ab und nennt das Plugin. Er überspringt `datapacks/`, `storage/`, `dimensions/<namespace>/<name>/storage/anvil/` (wo eine Speicherumwandlung die alten Dateien ablegt), seinen eigenen Ordner `repair-backups/`, den auch `--check-world` überspringt, sowie verlinkte Dateien und Ordner und gibt für jeden übersprungenen Link eine Zeile aus. Behaltene Chunks behalten ihre Speicherzeit und werden ab dem ersten Sektor nach dem Header neu geschrieben, wodurch gemeinsame Sektoren und ungenutzter Platz kompakt werden. Ein Chunk, dessen Bytes in seiner `c.X.Z.mcc`-Datei liegen, behält diese Datei und sein Stub wird neu geschrieben; eine `c.X.Z.mcc`-Datei der Region, die kein behaltener Chunk nutzt, wird entfernt.

**Was er verwirft.** Er verwirft einen Chunk, dessen Header-Eintrag in den Header, hinter die Datei oder auf keinen Sektor zeigt, dessen Stream abgeschnitten ist oder nicht entpackt wird, dessen Kompression unbekannt ist oder der nicht als NBT seiner Art lesbar ist. Ein Chunk, der angibt, woanders hinzugehören, wird nur verworfen, wenn der Chunk, den er zu sein behauptet, ebenfalls in der Datei ist und dieselben Daten hat; bei anderen Daten wird er mit einer Warnung behalten.

**Was er behält.** Ein lesbarer Chunk mit falscher oder fehlender gespeicherter Position wird mit einer Warnung behalten. Ein Chunk über 128 MiB wird mit einer Warnung behalten.

**Wo die Sicherung liegt.** Vor dem Neuschreiben, das einen Chunk verwirft oder eine externe Datei entfernt, werden die ursprüngliche Regionsdatei und jede entfernte `.mcc`-Datei kopiert, synchronisiert und in einem datierten Ordner unter `repair-backups/` abgelegt, und der Befehl gibt dessen Pfad aus. Geänderte Regionsdateien werden in einem Schritt ersetzt und behalten ihren Dateimodus.

**So spielst du eine Sicherung zurück.** Stoppe den Server. Kopiere die Regionsdatei aus `<folder>/repair-backups/<date>/` zurück an ihren alten Pfad in `<folder>` (zum Beispiel `dimensions/minecraft/overworld/region/r.0.0.mca`) und kopiere alle `.mcc`-Dateien aus demselben Ordner zurück. Das Zurückspielen einer Regionsdatei macht auch alles rückgängig, was seit der Reparatur in dieser Region gebaut wurde. Starte den Server dann erneut.

Der Befehl gibt für jeden verworfenen oder mit Warnung behaltenen Chunk, jede entfernte Datei, jeden übersprungenen Link, Backup-Ordner, reparierte oder kompaktierte Datei und jeden Fehler eine Zeile aus, dann eine Zusammenfassung, die reparierte und kompaktierte Dateien getrennt zählt. Er endet mit Status 1, wenn eine Datei nicht gelesen, aufgelistet oder geschrieben werden konnte, nicht `r.X.Z.mca` heißt, der Ordner keine Welt ist oder gesperrt ist oder ein Speicher-Plugin die Welt verwaltet, sonst mit 0.

## Neustart nach einem Absturz {#starting-again-after-a-crash}

Nach einem Absturz beendet sich Vanilla. Wer den Server gestartet hat, muss ihn erneut starten. Calcite startet sich selbst neu. Mit `crash-guard=true`, der Standardeinstellung unter Linux und macOS, ist der von dir gestartete Prozess ein Supervisor. Er führt den Server als eigenen Prozess aus und startet ihn nach einem Absturz erneut. Die Prozess-ID des Supervisors bleibt gleich. So können PID 1 im Container, ein systemd-Dienst oder ein Terminal weiter auf ihn warten. Bei Hot Restarts ist er der [Halteprozess](#the-holder).

Unter Windows gibt es keinen Supervisor. Ein Absturz beendet den von dir gestarteten Prozess. Wer ihn gestartet hat, muss ihn erneut starten. Dort sorgt `crash-guard=true` nur dafür, dass der Server [nach einem Stopp zum Neustart](#restarts-that-stop-first) wieder hochfährt.

- **Signale** laufen über den Supervisor. SIGTERM, SIGINT und SIGHUP stoppen den Server, SIGUSR2 startet ihn neu. Der Supervisor endet mit dem Status des Servers.
- **Die Konsole** gehört weiterhin dem Server. Der Supervisor leitet die Standardfehlerausgabe des Servers an seine eigene weiter und behält die letzten 256 KB.
- **`--pidFile`** erhält die Prozess-ID des Supervisors, weil sie gleich bleibt.
- **Vollständige Neustarts** durch `upgrade`, `update --plugins` und `plugin rollback` laufen ebenfalls über ihn. Er hält den Port offen, wartet auf das Ende des alten Servers und startet den neuen. Die Spieler treten erneut bei.

### Wenn der Server abstürzt {#when-the-server-crashes}

Endet der Server ohne `stop` oder Stoppsignal, gilt das als Absturz. Ursachen sind etwa eine Panic, ein Abbruch, kill -9, der OOM-Killer oder der [Schutz vor Hängern](#hangs). Der Supervisor geht dann wie folgt vor.

1. Er schreibt einen Absturzbericht im Vanilla-Format nach `crash-reports/crash-<time>-server.txt` und protokolliert `This crash report has been saved to: <path>`. Bei einer Panic erscheinen die Panic-Meldung und der Calx-Stacktrace mit `at`-Zeilen im Java-Format sowohl im Ausnahmeabschnitt als auch unter `-- Head --`. Bei einem Signal nennt der Bericht das Signal und die letzten 20 Zeilen der Standardfehlerausgabe des Servers. Beide Berichte enthalten die zuletzt im Abstand von 5 Sekunden übermittelten Angaben zu Spielerzahl, Datenpaketen, Feature-Flags und Seed. Hat der Server selbst einen Bericht geschrieben, übernimmt der Supervisor ihn unverändert. Der Server schreibt bei einer Panic oder einem abgefangenen Absturzsignal selbst einen Bericht ([Absturzbericht und Quarantäne](#the-crash-report-and-the-quarantine)), der Watchdog bei `max-tick-time`.
2. Er protokolliert `**** The server crashed (<how>). The crash report is at <path>` und die Zahl der bisherigen Abstürze.
3. Er startet den Server neu. Der neue Server protokolliert, dass er nach einem Absturz gestartet wurde und wo der Bericht liegt.

Die Spieler bleiben verbunden (siehe [Spielerverbindungen bei einem Absturz](#players-through-a-crash)). Mit `crash-keep-players=false` wird die Verbindung getrennt und die Spieler können wieder beitreten, sobald der Server läuft. Mit `crash-messages=true` erhält jeder Spieler, der innerhalb von 2 Minuten nach dem Neustart beitritt, `crash-message-back` im Chat. Stürzt der Server beim Herunterfahren ab, startet er nicht neu. Der Supervisor schreibt den Bericht und endet mit Status 1. Das gilt auch dann, wenn jemand `stop` oder `/stop` in der Konsole eingegeben hat und der Server vor der Ausführung abstürzt oder hängen bleibt. Das kann etwa passieren, wenn ein Hosting-Panel `stop` an einen hängenden Server sendet. Nach Eingabe von `stop` überwacht der Schutz vor Hängern den Server auch ohne aktive Spieler. Während des Starts zählt der spätere von zwei Zeitpunkten, die Eingabe von `stop` oder der letzte Startfortschritt. So kann ein langsamer Start mit laufenden Fortschritten abgeschlossen und der Stopp anschließend ausgeführt werden. Beim nächsten Start stellt der Server die Welt wie nach jedem Absturz aus dem Rettungsjournal wieder her.

Vor dem Laden der Welt spielt der neue Server die Daten aus dem [Rettungsjournal](#the-rescue-journal) ein. So geht nur ein Sekundenbruchteil des Spiels verloren.

### Panics ohne Serverabsturz {#panics-that-dont-crash-it}

Manche Panics lassen nur den betroffenen Vorgang scheitern. Der Server läuft weiter, wenn der betroffene Code nichts anderes verändert haben kann.

| Ort | Folge |
| --- | --- |
| Lesen eines Chunks aus der Regionsdatei | Die Chunkdaten werden nach `debug/quarantine/<dimension>/<x>.<z>.chunk` kopiert und bleiben in der Regionsdatei erhalten. Der Server generiert den Chunk neu, überschreibt die Originaldaten während der Laufzeit aber nie. Vanilla überschreibt unlesbare Chunks mit neu generierten. |
| Kodieren eines Chunks zum Speichern | Der Chunk wird diesmal ausgelassen und beim nächsten Speichern erneut berücksichtigt. |
| Generieren eines Chunks | Kleine Aufträge werden einmal wiederholt. Andernfalls bestehen die betroffenen Chunks aus Luft und werden nicht gespeichert, damit sie beim nächsten Start neu generiert werden. |
| Lesen eines Spielerpakets | Der Spieler wird mit der Meldung `Internal Exception` getrennt. |
| Kodieren von Paketen für einen Spieler | Die Verbindung dieses Spielers wird geschlossen. |
| Einlesen eines Befehls | Der Absender erhält „An unexpected error occurred while trying to execute that command“. |
| Beleuchten von Chunks | Die Lichtberechnung der Dimension beginnt von vorn und beleuchtet alle geladenen Chunks neu. Bis dahin behalten sie ihre bisherige Beleuchtung. Inzwischen gespeicherte Chunks werden ohne Licht gespeichert und beim nächsten Laden neu beleuchtet. |
| Abfrage von Plugins zu einem Treffer oder einer Heilung während eines [Live-Aufrufs](plugins/live-instance.md) eines Plugins | Der Treffer oder die Heilung wird so verarbeitet, als wäre kein Plugin gefragt worden. |
| Den Spieler eines KI-Agenten steuern | Der Spieler verlässt das Spiel, und sein Agent erfährt es. Nach 20 Malen können Spieler von Agenten erst nach einem Neustart des Servers wieder beitreten |

Jeder Fall erzeugt einen Bericht unter `crash-reports/contained-<time>-<where>.txt`, bei einem Chunk unter `debug/`. Der Pfad steht im Log. Mehr als 20 solcher Panics pro Minute an derselben Stelle führen zum Absturz, bei der Beleuchtung bereits mehr als 3. Eine Panic an jeder anderen Stelle führt sofort zum Absturz.

### Der Supervisor hält die Verbindungen offen {#the-supervisor-holds-the-connections}

Mit der Standardeinstellung `crash-keep-players=true` hält der Supervisor auch den Serverport und alle Spielerverbindungen offen. Er nimmt jede Verbindung an, leitet sie über einen privaten lokalen Socket an den Server weiter und übermittelt dessen Daten zurück. Verschlüsselung und Komprimierung übernimmt weiterhin der Server. Der Supervisor liest eine Kopie der wenigen Daten, die jeder Client sendet. So kennt er die Paketgrenzen und den Verschlüsselungsstand in beiden Richtungen. Daten vom Server entschlüsselt er nie. RCON, Query-Port und Verwaltungsserver bleiben beim Server.

Der Aufwand ist gering. Bei 8 laufenden Spielern mit Sichtweite 10 beanspruchte der Supervisor pro Spieler etwa 0,12 % eines CPU-Kerns. Ein Ping der Serverliste dauerte 13 bis 17 µs länger.

Auch Hot Restarts laufen über den Supervisor. Wie zuvor die Sockets übergibt der alte Server nun die lokalen Verbindungen an den neuen. Liest ein Client währenddessen keine Daten mehr, puffert der Supervisor die ausgehenden Daten anstelle des Servers. Lehnt der neue Prozess die Übergabe ab, werden die Spieler per Transfer über den Port des Supervisors zurückgeleitet oder zum erneuten Beitritt aufgefordert.

Mit `crash-keep-players=false` lauscht der Server selbst auf dem Port. Ein Absturz trennt dann alle Verbindungen. Die Funktion ist auch während der Eingabeaufzeichnung (`record-inputs`) und bei deaktiviertem `crash-guard` ausgeschaltet.

### Spielerverbindungen bei einem Absturz {#players-through-a-crash}

Da der Supervisor die Verbindungen offen hält, geht bei einem Absturz keine davon verloren. In Vanilla trennt ein Absturz alle Verbindungen. Bei einem Absturz führt der Supervisor folgende Schritte aus.

1. Er fordert alle aktiven Spieler auf, zur Konfiguration zurückzukehren, wie beim Senden neuer Registrys. Der Client zeigt „Reconfiguring“ an, verwirft die Welt und behält den Chat. Schreibt der Server einen Speicherauszug, übernimmt der Supervisor die Spieler schon zu Beginn des Schreibvorgangs.
2. Er hält die Clients mit Keep-alive-Paketen verbunden, solange das Schreiben des Berichts und der Neustart dauern.
3. Nach dem ersten Tick des neuen Servers übergibt er ihm die Clients. Der neue Server konfiguriert sie erneut und meldet die Spieler mit ihren gespeicherten Daten an. Dabei erscheinen keine Beitritts- oder Abschiedsmeldungen.

Die Spieler sehen etwa für die Dauer des Serverstarts einen Ladebildschirm. Anschließend sind sie wieder an ihrer zuletzt gespeicherten Position in der Welt. Mit `crash-messages=true` sehen sie während der Wartezeit zusätzlich `crash-message-held` über der Schnellzugriffsleiste und nach der Rückkehr `crash-message-back` im Chat. Bei einer Messung mit zwei Spielern in einer Flachlandwelt waren beide nach kill -9 in 0,8 Sekunden, nach einer Panic in 1,3 Sekunden und nach einem Abbruch in 2,2 Sekunden zurück im Spiel. Bei einem Hänger dauert es länger, da SIGQUIT zunächst einen Speicherauszug auslöst. Auf einem ausgelasteten Rechner dauerte das hier 23 bis 53 Sekunden. In dieser Zeit wurde alle 10 Sekunden ein Keep-alive-Paket gesendet.

Manche Verbindungen kann der Supervisor nicht halten, weil der Client mitten in einem Vorgang steckt, der sich nicht neu starten lässt.

| Verbindung | Folge |
| --- | --- |
| Im Spiel | Bleibt bestehen, anschließend erneute Anmeldung. |
| Anmeldung oder Konfiguration, noch keine Antwort vom Server | Wird dem neuen Server als neue Verbindung übergeben. |
| Anmeldung oder Konfiguration, Server hat geantwortet | Wird nach der Meldung `crash-message-rejoin` geschlossen. Der Spieler kann sofort wieder beitreten. |
| Ein Plugin übersetzt die Protokollversion des Clients, Server hat geantwortet | Wird ohne Meldung geschlossen, da der Supervisor die Pakete dieser Version nicht kennt. Der Spieler kann sofort wieder beitreten. |
| Ping der Serverliste | Solange kein Server läuft, erfolgt die Antwort mit dem letzten vom Server übermittelten Status. |
| Verbindungsaufbau bei ausgefallenem Server | Der Client wartet auf dem Anmeldebildschirm, bis der Server läuft. |

Bleibt der Server nach `crash-loop-limit` Abstürzen gestoppt, erhalten alle wartenden Spieler `crash-loop-message` und die Verbindung wird getrennt. Wer über 3 Abstürze hinweg nicht zurück ins Spiel gelangt, wird ebenfalls getrennt.

Auch ein Hänger zählt als Absturz. Der Schutz vor Hängern beendet einen festgefahrenen Server nach `crash-hang-seconds` Sekunden, standardmäßig 25. So lange haben die Clients keine Nachricht vom Server erhalten. Nach 30 Sekunden geben sie auf. Halte den Wert daher unter 28. Nur ein langsamer Rechner mit schweren, von Paper konvertierten Plugins braucht eventuell 60, damit der Neustart kein langes Speichern abbricht. Dabei können Spieler allerdings die Verbindung verlieren.

Stürzt der neue Prozess bei einem Hot Restart nach der Spielerübernahme ab, hält der Supervisor die Verbindungen auf dieselbe Weise offen. Der alte Server übernimmt wieder, konfiguriert die Clients erneut und meldet die Spieler an. Auch hier werden Spieler getrennt, deren Protokollversion ein Plugin übersetzt.

### Absturzschleifen {#crash-loops}

Stürzt der Server innerhalb der durch `crash-loop-limit` und `crash-loop-minutes` festgelegten Grenzen ab (standardmäßig 3 Abstürze in 10 Minuten), startet der Supervisor ihn nicht mehr neu. Der Supervisor selbst läuft weiter, damit ihn ein Container oder eine Dienstverwaltung nicht in einer Endlosschleife neu startet.

- Er schreibt `crash-reports/crash-loop-<time>.txt` mit einer Liste der Berichte.
- Er lauscht am Serverport. Die Serverliste zeigt `crash-loop-message` an, und jeder Anmeldeversuch wird mit derselben Meldung abgewiesen. Standardmäßig lautet sie „The server crashed 3 times in 10 minutes and has stopped. The crash reports are in crash-reports/.“ Da niemand beitreten kann, lässt sich die Meldung nicht abschalten. Den Text kannst du ändern.
- Bei SIGUSR2 (`kill -USR2 <pid>`, `docker kill --signal USR2 <container>`) setzt er den Zähler zurück und startet den Server erneut.
- Bei SIGTERM, SIGINT oder SIGHUP endet er mit Status 1.

### Hänger {#hangs}

Bleibt bei aktiven Spielern der nächste Tick für `crash-hang-seconds` Sekunden aus (standardmäßig 25), beendet der Supervisor den Server. Er sendet zuerst SIGQUIT, damit das System einen Speicherauszug anlegen kann, und 2 Sekunden später SIGKILL. Solange das System den Auszug schreibt, wartet er bis zu einer Minute. Der Bericht heißt wie beim Watchdog „Watching Server“. Der Neustart erfolgt wie nach jedem Absturz. Eine Sekunde vor SIGQUIT fragt der Supervisor für den Bericht ab, woran der Server arbeitet. Ist SIGQUIT schon zu Beginn der Überwachung fällig, etwa nach Eingabe von `stop` auf einem hängenden Server ohne aktive Spieler, fragt er sofort und wartet vor SIGQUIT bis zu eine Sekunde auf die Antwort. Clients geben nach 30 Sekunden ohne Rückmeldung auf. Ein Hot Restart kündigt dem Supervisor an, dass er bis zu 150 Sekunden dauern kann. So gilt langsames Speichern nicht als Hänger. Dasselbe gilt für `save-all flush` und das Speichern einer Pluginwelt vor dem Entladen oder Erstellen eines Snapshots. Ein Tick mit Speichervorgang wird trotzdem nach `max-tick-time` abgebrochen, standardmäßig nach 60 Sekunden. Ohne aktive Spieler oder mit `crash-hang-seconds=0` übernimmt wie in Vanilla allein `max-tick-time` die Überwachung. Nach Eingabe von `stop` oder `/stop` in der Konsole beendet ein Hänger stattdessen den Supervisor, auch ohne aktive Spieler (siehe [Wenn der Server abstürzt](#when-the-server-crashes)).

Der Bericht zeigt wie der von `max-tick-time` erzeugte Bericht, wo der Server hängen geblieben ist.

- Nach der Ausnahme folgen die Aufrufe des Serverthreads mit Datei und Zeilennummer, der innerste zuerst. Dazu gehören auch Pluginaufrufe.
- „Server thread“ zeigt, woran der Thread gearbeitet hat, etwa an einer Entität, einem Befehl oder einem Plugin, und wie viel Prozessorzeit er während der Beobachtung verbraucht hat. Fast kein Verbrauch bedeutet, dass er gewartet hat.
- „Chunk generator“ und „Light and entities“ zeigen die ausstehenden Aufgaben der Threads jeder Dimension und worauf die Lese- und Speichervorgänge für Chunks gewartet haben.
- „Calcite“ enthält Version und Build, Speicher, Threads, leistungsrelevante Einstellungen, Distanzen, geänderte Chunks, die Positionen der einzelnen Spieler und die Plugins.
- „Thread Dump“ enthält die Aufrufe aller Threads.

Du kannst den Bericht öffentlich teilen. Calcite nimmt keine Spieleradressen und keine Pfade außerhalb des Serverordners auf. Bei eingegebenen Befehlen erscheint nur der Befehlsname. Wie in Vanilla enthält der Bericht allerdings Spielernamen, Positionen und den Seed der Welt. Der Bericht des Supervisors enthält außerdem die letzten Zeilen, die der Server oder ein Plugin in die Standardfehlerausgabe geschrieben hat. Liegen die Namen der Aufrufe nicht innerhalb einer Sekunde vor, enthält der Bericht für den Serverthread stattdessen die Stellen in den Calcite-Dateien und die zum Nachschlagen erforderliche Build-ID.

### Einstellungen für Abstürze {#crash-settings}

Diese Einstellungen stehen in calcite.properties. Der Server liest sie beim Start und erneut vor jedem Neustart nach einem Absturz.

| Einstellung | Standard | Wirkung |
| --- | --- | --- |
| `crash-guard` | `true` | Mit `false` läuft der Server wie in Vanilla im gestarteten Prozess und startet nach einem Absturz nicht neu. Unter Windows stoppt `restart` dann den Server, ohne ihn erneut zu starten. Wird nur beim Prozessstart gelesen. |
| `crash-loop-limit` | 3 | Anzahl der Abstürze innerhalb von `crash-loop-minutes` Minuten, ab der der Server nicht mehr neu startet, von 1 bis 100. |
| `crash-loop-minutes` | 10 | Zeitraum in Minuten, in dem Abstürze gezählt werden, von 1 bis 1440. |
| `crash-hang-seconds` | 25 | Sekunden ohne Tick bei aktiven Spielern, nach denen der Server beendet und neu gestartet wird, von 3 bis 600. 0 deaktiviert die Funktion. |
| `crash-messages` | `false` | Informiert alle Spieler, die innerhalb von 2 Minuten nach einem Neustart wegen eines Absturzes oder Hängers beitreten, über den Neustart nach einem Absturz. |
| `crash-message-back` | `The server restarted after a crash.` | Meldung bei aktiviertem `crash-messages`. |
| `crash-loop-message` | `The server crashed {count} times in {minutes} minutes and has stopped. The crash reports are in crash-reports/.` | Meldung in der Serverliste und beim Anmelden, solange der Server gestoppt bleibt. `{count}` und `{minutes}` werden durch die jeweiligen Werte ersetzt. |
| `crash-keep-players` | `true` | Der Supervisor hält den Port und die Spielerverbindungen auch bei einem Absturz offen ([siehe oben](#players-through-a-crash)). Wird nur beim Prozessstart gelesen. |
| `crash-message-held` | `Back in a moment` | Meldung über der Schnellzugriffsleiste während der Wartezeit nach einem Absturz bei aktiviertem `crash-messages`. |
| `crash-message-rejoin` | `The server restarted. Join again.` | Meldung für Spieler, die beim Absturz noch im Beitrittsvorgang waren. Wird immer angezeigt. |

### Docker und systemd {#docker-and-systemd}

Behalte `restart: unless-stopped` oder `Restart=on-failure` bei. Der Supervisor kümmert sich selbst um Abstürze. Er endet erst beim Stopp des Servers mit dessen Status. Erhält er selbst ein Stoppsignal, während er den Server nach einer Absturzschleife gestoppt hält, endet er mit Status 1. Gib `docker stop` wie bisher mit `--stop-timeout 60` genug Zeit zum Speichern.

Wie Java erhöht Calcite die Obergrenze für offene Dateien so weit wie vom System erlaubt. Liegt sie dann noch unter 4096, erscheint beim Serverstart eine Warnung im Log. Erhöhe sie mit `LimitNOFILE=` in der systemd-Unit oder mit `docker run --ulimit nofile=`.

## Mehrere Server hinter einem Port {#several-servers-behind-one-port}

Liegt eine `network.toml` daneben, betreibt der von dir gestartete Prozess mehrere Server hinter einem Port ([So funktioniert ein Netzwerk aus Servern](../../../network-design.md), auf Englisch). Er hält den Port und startet für jeden Server einen Supervisor. Was auf dieser Seite steht, gilt deshalb für jeden Server einzeln. Das ist anders:

- **SIGUSR2** an den von dir gestarteten Prozess tut dasselbe wie `restart` in seiner Konsole: Alle laufenden Server starten nacheinander neu. Außerdem starten die Server wieder, die von selbst geendet haben, etwa nach zu vielen Abstürzen. Ein von dir angehaltener Server bleibt angehalten, ein schlafender schläft weiter. SIGUSR1 bewirkt nichts.
- **SIGTERM, SIGINT und SIGHUP** halten alle Server an. Danach endet der Prozess.
- **Ein Server, der zu oft abstürzt,** endet, und die anderen laufen weiter. `start SERVER`, `restart` oder SIGUSR2 startet ihn wieder. Ist es der Einstiegsserver, erfahren neue Spieler bis dahin, dass der Server geschlossen ist.
- **Ein Server, der für einen Neustart [zuerst anhalten](#restarts-that-stop-first) muss,** wird von seinem Supervisor wieder gestartet. Seine Spieler kommen auf den Einstiegsserver. Ist er selbst der Einstiegsserver, werden sie gebeten, erneut beizutreten. Wer währenddessen beitritt, wartet, bis er läuft.
- **`update`** installiert den neuen Build für alle Server, da sie sich ein Programm teilen. In der Konsole des Netzwerks eingegeben, geht es an den Eingang oder, wenn der nicht läuft, an den ersten Server, der läuft. Auf einem Server oder im Spiel eingegeben, geht es an diesen. Dieser Server startet zuerst neu, und sobald er mit dem neuen Build läuft, starten auch die anderen nacheinander neu. Startet der neue Build nicht, bleiben sie bei dem, den sie haben. Der von dir gestartete Prozess, der den Port hält, wechselt zuletzt auf den neuen Build. Er bleibt derselbe Prozess, und niemand wird getrennt. Kann der neue Build nicht von ihm übernehmen, steht das im Log, und er bleibt beim alten, bis du das Netzwerk anhältst und wieder startest.
- **`upgrade`** tauscht das Programm ebenfalls für alle Server aus, prüft die Plugins und sichert die Welt aber nur für den Server, auf dem du es eingibst. Sichere vorher die anderen Server. Halte danach das Netzwerk an und starte es wieder, damit alle auf die neue Minecraft-Version wechseln.
- **`auto-update=apply`** wird in einem Netzwerk abgelehnt, da ein Server das Programm der anderen austauschen würde.
- **Das Log.** Was das Netzwerk selbst meldet, etwa einen Absturz oder Neustart, steht in `logs/latest.log` neben der `network.toml`. Jeder Server hat ein eigenes Log in seinem Ordner.
- **Der Exit-Status** ist nach einem Stopp 0. Enden die Server von selbst, ist es der Status des letzten davon. Konnte keiner gestartet werden, ist er 1.

## Die Welt in einem Speicher-Plugin aufbewahren {#keeping-the-world-in-a-storage-plugin}

Chunks, Entitäten und interessante Orte liegen in den Regionsdateien von Vanilla, sofern kein Speicher-Plugin sie verwaltet. Lege das Plugin in `plugins/` ab und erteile ihm in `plugins/capabilities.toml` die Berechtigungen `providers` und `dynamic_worlds`. Starte damit eine neue Welt oder ziehe die vorhandene um.

| Einstellung (calcite.properties) | Standard | Wirkung |
| --- | --- | --- |
| `world-storage` | `anvil` | Wo eine bei diesem Start erstellte Welt gespeichert wird: `anvil` für die Regionsdateien von Vanilla oder die ID eines Speicher-Plugins. Eine vorhandene Welt bleibt, wo sie ist. Weicht das von der Einstellung ab, warnt der Server |

Um eine Welt umzuziehen, stoppe den Server, lege ein Backup an und starte ihn einmal mit `--convert-storage <plugin ID>`. Mit `--convert-storage anvil` ziehst du sie zurück. Der Server kopiert jeden Datensatz, liest alle noch einmal und vergleicht sie. Erst danach verwendet er die neuen. Bricht er vorher ab, bleibt die Welt unverändert, und der nächste Start mit dieser Option beginnt von vorn. Fortschritt und Ergebnis stehen im Log.

- Du brauchst Platz für zwei Kopien der Welt. Die alten Dateien bleiben im Ordner `storage/` jeder Dimension, die von Anvil in `storage/anvil/`. Lösche sie, sobald mit der Welt alles in Ordnung ist.
- Von Plugins erstellte Welten bleiben, wo sie sind.
- Diese Version muss die Welt schon einmal geöffnet haben, und `rescue-journal` muss aktiviert bleiben.
- Beschädigte Datensätze lässt der Server aus. Welche und wie viele es sind, steht im Log. Schlägt ein Lesevorgang fehl oder lässt sich eine Regionsdatei nicht öffnen, bricht die Umwandlung ab.
- Solange ein Plugin die Welt verwaltet, ist jeder Neustart vollständig: Die Verbindungen der Spieler werden getrennt, und der Server startet nur mit dem Plugin. Vanilla und Werkzeuge, die Regionsdateien lesen, sehen die Chunks erst wieder, wenn du die Welt zurückziehst.
- Bevor du zu einem älteren Calcite zurückgehst, stoppe den Server normal und prüfe, dass das Log keine Speicherungen meldet, die noch im Rettungsjournal stehen. Sind welche übrig, kann eine Version vor 1.2 beim Start anhalten und `truncated section value` melden. Beschädigt ist dann nichts. Behalte den Ordner `rescue/` und starte die neuere Version erneut.

## Tiefschlaf {#deep-sleep}

Mit `deep-sleep=true` in `calcite.properties` fährt der Server herunter, wenn niemand online ist, und startet erneut, sobald jemand beitritt. Die Funktion ist standardmäßig deaktiviert und für Rechner mit vielen Servern gedacht. Bei einer neuen Welt belegte ein lediglich pausierter Server (`pause-when-empty-seconds`) noch etwa 120 MB Arbeitsspeicher, ein schlafender Server unter Linux weniger als 0,1 MB. Ein schlafender Server unter Linux benötigt bis zum nächsten Verbindungsversuch keine Prozessorzeit. Ist `execveat` nicht verfügbar, versucht Calcite, sich über `/proc/self/exe` neu zu starten. Unter macOS oder wenn das System den Neustart oder `memfd_create` untersagt, bleibt der gesamte Supervisor im Arbeitsspeicher. Unter Linux sind das etwa 11 MB.

Ist seit `deep-sleep-after-seconds` Sekunden niemand mehr online, speichert und stoppt der Server wie bei `stop`. Der [Supervisor](#when-the-server-crashes) läuft mit derselben Prozess-ID weiter. Für ein Hosting-Panel oder einen Container läuft der Server daher weiterhin. Während der Server schläft, übernimmt der Supervisor folgende Aufgaben.

- Er beantwortet Anfragen der Serverliste mit dem letzten Serverstatus. Der Server erscheint online und leer.
- Er startet den Server, sobald ein Spieler beitritt. Der Spieler wartet auf dem Anmeldebildschirm, bis der Server läuft. Bei einer kleinen Flachlandwelt dauert das weniger als eine Sekunde, bei einer größeren Welt so lange wie ein normaler Start.
- Er startet den Server bei einer Konsoleneingabe und führt diese anschließend aus. Auch SIGUSR2 startet den Server.
- Bei SIGTERM, SIGINT oder SIGHUP endet er mit Status 0.

Ein Blick in die Serverliste weckt den Server ebenso wenig wie eine Zustandsprüfung, die nur eine Verbindung herstellt. Jeder Anmeldeversuch weckt ihn, auch der eines Bots oder eines Spielers, der nicht auf der Whitelist steht.

Beachte vor dem Aktivieren Folgendes.

- **Die Welt steht still.** Wie bei einem pausierten Server wächst und bewegt sich nichts.
- **Auch Plugins stoppen.** Beim Einschlafen werden sie entladen und beim Aufwachen wieder geladen. Dazwischen sind sie inaktiv, und der Server sucht nicht nach Updates. Ändert ein Plugin die Anzeige in der Serverliste, erscheint seine letzte Antwort bei leerem Server.
- **Kein Plugin darf [Webseiten](plugins/web-pages.md) anbieten**, da niemand ihre Anfragen beantworten würde. Solange eines das tut, bleibt der Server wach und vermerkt das im Log. Mit `plugin-web=false` schaltest du sie aus.
- **RCON, Query, Verwaltungsserver und `agent-tools` müssen deaktiviert sein**, da niemand ihre Anfragen beantworten würde. Ist eine dieser Funktionen aktiv, bleibt der Server wach und vermerkt das im Log. Er bleibt auch wach, solange ein Plugin einen TCP-Port offen hat, etwa für eine Webkarte oder für Votes.
- **Der Supervisor muss die Verbindungen offen halten.** Dafür brauchst du Linux oder macOS mit aktiviertem `crash-guard` und `crash-keep-players` sowie deaktiviertem `record-inputs`. Andernfalls bleibt der Server wach und vermerkt das im Log.
- Ein Befehl, den du während des Speicherns vor dem Einschlafen eingibst, geht verloren. Eine Ausnahme ist `stop`.
- Während der Suche nach Updates und beim Herunterladen bleibt der Server wach. Ist das Herunterfahren nach 10 Minuten noch nicht abgeschlossen, beendet der Supervisor den Server und startet ihn wie nach einem [Absturz](#when-the-server-crashes) neu. `crash-hang-seconds=0` deaktiviert dieses Zeitlimit.

Beide Einstellungen stehen in calcite.properties und werden beim Serverstart gelesen.

| Einstellung | Standard | Wirkung |
| --- | --- | --- |
| `deep-sleep` | `false` | Mit `true` fährt der Server herunter, wenn niemand online ist, und startet beim nächsten Beitritt erneut. |
| `deep-sleep-after-seconds` | 60 | Anzahl der Sekunden, die der Server leer sein muss, bevor er einschläft. Mindestwert 1. |
