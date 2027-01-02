---
title: Berechtigungen und Budgets
description: Welche Berechtigungen Plugins anfordern, wie viel Zeit und Speicher ein Aufruf erhält und was bei Fehlern passiert.
---

# Berechtigungen und Budgets

In `plugin.toml` fordert ein Plugin die Berechtigungen an, die es braucht. Für jeden Plugin-Aufruf gelten Zeit- und Speichergrenzen. Eine Panic oder eine Zeitüberschreitung zählt als Fehler. Treten zu viele Fehler auf, deaktiviert der Server das Plugin, bis du es neu lädst oder der Server neu startet.

## Plugin-Berechtigungen {#capabilities}

Eine Berechtigung (Capability) legt fest, was ein Plugin tun darf. Die benötigten Berechtigungen wie `files` oder `net_http` führt das Plugin in `plugin.toml` auf.

```toml
id = "notes"
version = "0.1.0"
api_version = "1.0"
capabilities = ["files", "net_http"]
```

Standardmäßig (`require-trusted-plugins=false`) erteilt Calcite die bekannten Berechtigungen aus `plugin.toml` mit Ausnahme von [`ore_settings`](data-and-config.md#server-ore-settings), `pause_hold`, `recovery_read`, `recovery_history`, `recovery_write`, `recovery_compensate` und den Einträgen unter `deny` in `plugins/capabilities.toml`. Alle sechs Berechtigungen muss der Betreiber auch vertrauenswürdigen Plugins ausdrücklich erteilen. Dabei hat `deny` Vorrang vor `grant`. Erteilt Calcite beim Start automatisch Berechtigungen, die über die neun Basisberechtigungen hinausgehen und die du noch nicht selbst erteilt hast, führt es sie im Protokoll auf.

Mit `require-trusted-plugins=true` in `calcite.properties` aktivierst du den strengen Modus. Dann erhält ein Plugin 9 der 44 Berechtigungen auf Anfrage. Die übrigen 35 musst du in `plugins/capabilities.toml` selbst erteilen. Mit `deny` entziehst du eine Berechtigung.

```toml
[plugins.notes]
grant = ["net_http"]
deny = ["files"]
```

Steht die ID eines Plugins in `trusted-plugins`, erhält es auch im strengen Modus alle angeforderten Berechtigungen mit sechzehn Ausnahmen. `session_op`, `action_audit`, `udp_listen`, `tcp_listen`, `mine_from_origin`, `mining_observer`, `visibility_control`, `reserved_loot`, `broadcast_filter`, `ore_settings`, `pause_hold`, `recovery_read`, `recovery_history`, `recovery_write`, `recovery_compensate`, `mine_as_player` und `protect_mining` musst du immer noch ausdrücklich erteilen. Das Berechtigungssystem bietet keine Sandbox für nativen Code. In der [Referenz](api/README.md#capabilities) siehst du, welche Berechtigungen Plugins auf Anfrage erhalten. Bei `require-trusted-plugins=true` kann ein Berechtigungsanbieter einen Minecraft-Befehl nur erlauben, wenn das Plugin selbst `session_op` hat. Verbietet er den Befehl, gilt das immer.

Auch wenn einem Plugin eine angeforderte Berechtigung fehlt, lädt der Server es. In der Konsole siehst du, welche Berechtigungen fehlen. Für sie liefert `has_capability` den Wert false. Jede Funktion, die eine solche Berechtigung braucht, gibt `missing_capability` zurück. Würde die neue Version andere Berechtigungen erhalten, lehnt der Server das [Neuladen](reloading.md) ab. Dann musst du ihn neu starten. Entzieht eine gültige Konfiguration Berechtigungen zur Wiederherstellung, verliert das Plugin sie beim nächsten Neuladen, auch wenn das Laden der neuen Version scheitert.

Fordere in `plugin.toml` nur `recovery_read` an, wenn dein Plugin [Inventaraufnahmen lesen](inventories.md#inventory-recovery) soll. Dem Plugin `records` kann der Betreiber diese Berechtigung in `plugins/capabilities.toml` erteilen.

```toml
[plugins.records]
grant = ["recovery_read"]
```

Deaktiviert ein Fehler ein Plugin, gelten dessen `reserved_loot`-Regeln weiter. Fehlt das Plugin oder die Freigabe oder scheitert das Laden, bleiben die Behälter ungeschützt.

### Einen leeren Server weiterticken lassen {#keeping-an-empty-server-ticking}

Fordere `pause_hold` an und bitte den Betreiber um die Freigabe in `plugins/capabilities.toml`. Soll ein Auftrag weiterlaufen, nachdem alle Spieler gegangen sind, rufe `server_pause_hold(PAUSE_HOLD_UNTIL_RELEASED)` in `on_load`, einem globalen Befehl oder einer globalen Aufgabe auf. Rufe zum Abschluss `server_pause_hold(PAUSE_HOLD_RELEASE)` auf. Eine Wiederholung zählt nicht doppelt. War der Server bereits pausiert, laufen die Welten ab dem nächsten Tick weiter. Sobald die letzte Anforderung entfällt und niemand spielt, beginnt die Wartezeit aus `pause-when-empty-seconds` von vorn.

Statt `PAUSE_HOLD_UNTIL_RELEASED` kannst du eine Anzahl Server-Ticks angeben. Die Anforderung endet dann von selbst. Ein Plugin hat nur eine Anforderung, jeder Aufruf ersetzt also den Rest der vorigen. Der Server protokolliert Beginn und Ende. All das braucht API 1.123.

Für eine Welt ohne Spieler gilt weiterhin die Regel des Spiels: Nach 300 Ticks stehen ihre Entitäten und Blockentitäten still und `level_tick` bleibt aus. Braucht dein Auftrag sie, halte mit `/forceload` einen Chunk dieser Welt geladen.

`server_paused()` liest die letzte Entscheidung zur Pause bei leerem Server. Die Abfrage lässt den Countdown unverändert. Eine Anforderung wirkt bei der nächsten Entscheidung. `/tick freeze` ist davon unabhängig.

```toml
[plugins.nightwatch]
grant = ["pause_hold"]
```

Wird ein Plugin deaktiviert, entfällt seine Anforderung. Nach erfolgreichem Neuladen oder einem Neustart muss das Plugin sie erneut stellen. Schlägt das Neuladen fehl, bleibt die alte Version aktiv. Änderungen der Freigaben erfordern einen Neustart. Die Anforderung hebt `/tick freeze` nicht auf und verhindert kein Herunterfahren. Solange sie gilt, geht der Server nicht in den [Tiefschlaf](../hosting.md#deep-sleep).

### Welche Ports ein Plugin öffnen darf {#which-ports-a-plugin-may-open}

Ein Plugin mit `tcp_listen` kann TCP-Ports ab 1024 öffnen, für eine Webseite oder eine eigene API. Die Konsole nennt jeden Port, den es öffnet, an welcher Adresse und ob andere Rechner ihn erreichen. Mit `listen` in `plugins/capabilities.toml` beschränkst du das Plugin auf die genannten Ports:

```toml
[plugins.map]
grant = ["tcp_listen"]
listen = ["127.0.0.1:8100"]
```

Jeder Eintrag besteht aus einer Adresse und einem Port. Bei `127.0.0.1:8100` können sich nur Programme auf demselben Rechner verbinden. `*:8100` öffnet den Port an jeder Adresse, sodass andere Rechner ihn erreichen, wenn keine Firewall sie aufhält. `listen = []` erlaubt gar keinen Port. Ein Port unter 1024 muss immer aufgeführt sein.

`listen` erteilt die Berechtigung nicht: Bei `require-trusted-plugins=true` braucht das Plugin auch `tcp_listen` unter `grant`. Fordert ein Plugin einen Port an, den es nicht öffnen darf, scheitert der Aufruf mit `denied`, und die Konsole nennt den Eintrag, der ihn erlaubt.

### Ein Server mit einem Zertifikat, das niemand signiert hat {#a-server-whose-certificate-nobody-signed}

Calcite prüft das Zertifikat jedes Servers, mit dem sich ein Plugin über TLS verbindet. Eine Datenbank erstellt sich bei der Installation oft selbst eines, das keine vertrauenswürdige Stelle signiert hat. Auf demselben Rechner oder in einem privaten Netzwerk kann ein Plugin auf die Prüfung verzichten. Für einen Server an einem anderen Ort erlaubst du mit `certificates` ein einzelnes Zertifikat anhand seiner SHA-256-Prüfsumme:

```toml
[plugins.homes]
certificates = ["db.example.net:3306 9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08"]
```

Calcite kann die SHA-256-Prüfsumme für dich ermitteln. Gib dazu nur den Host an, so wie er in den Einstellungen des Plugins steht, und den Port: `certificates = ["db.example.net:3306"]`. Die Verbindung scheitert dann, und die Fehlermeldung enthält die ganze Zeile zum Kopieren. Vergewissere dich zuerst, dass das Zertifikat von deinem Server stammt. `openssl x509 -in server-cert.pem -noout -fingerprint -sha256` zeigt die Prüfsumme auf dem Server selbst an.

Ab dann akzeptiert das Plugin von diesem Host und Port dieses Zertifikat und kein anderes. Zeigt der Server eines Tages ein anderes, scheitert die Verbindung, und die Fehlermeldung sagt, dass es sich geändert hat. Das kann ein Angriff sein. Erlaube das neue erst, wenn du auf dem Server selbst gesehen hast, dass die Prüfsumme stimmt. Ein Plugin kann nichts davon selbst ändern.

## Zeitbudgets {#budgets}

| Aufruf | Zeitbudget |
|---|---|
| Die meisten Aufrufe innerhalb eines Ticks, etwa für Ereignisse, Befehle und Aufgaben | Alle Aufrufe des Plugins in diesem Tick teilen sich das Tick-Budget von standardmäßig 10 ms. Jeder Aufruf erhält die noch verfügbare Zeit. |
| Dieselben Aufrufe bei einem Plugin mit [`hold_tick`](#plugins-that-may-be-slow) sowie dessen Aufrufe für eingehende Client-Daten | 5 s oder, falls kürzer, ein Fünftel von `crash-hang-seconds` oder `max-tick-time`. Ein für Paper gemachtes Plugin hat die Hälfte des kleineren der beiden Werte: standardmäßig 12,5 s |
| Verarbeitung eingehender Client-Daten, etwa durch einen `"player_move"`-Handler, oder Aufruf einer [RPC-Methode](services.md#management-rpc-methods) des Plugins durch einen Verwaltungsclient | Pro Aufruf ein Tick-Budget. Für alle Aufrufe eines Clients zusammen steht höchstens dessen Anteil an einem weiteren Tick-Budget zur Verfügung (siehe [Anfragefluten](events.md#floods)). |
| Einzelner Schritt der Weltgenerierung | Pro Chunk und Schritt ein Budget von standardmäßig 500 ms für die Weltgenerierung |
| Aufruf eines Speicher-Plugins für die von ihm verwaltete Welt | Pro Aufruf das Budget für die Weltgenerierung und mindestens 10 s Echtzeit (siehe [Zeitmessung](#what-a-budget-measures)) |
| Aufruf eines Netzwerk-Hooks für ein ausgehendes Rohpaket | Alle Aufrufe des Plugins für ausgehende Pakete im selben Tick teilen sich ein eigenes Tick-Budget (siehe [Rohpakete](raw-packets.md#budget)). |
| Ein anderes Plugin ruft einen [Dienst](services.md#time) des Plugins auf oder das Plugin verarbeitet ein [Ereignis eines anderen Plugins](events.md#a-plugins-own-events). | Pro Aufruf ein eigenes Tick-Budget, unabhängig von den übrigen Aufrufen im Tick. Die Obergrenze ist die Restzeit des Aufrufers abzüglich 1 ms. |
| Eine `"mob_ai"`-[Schicht](providers.md#wraps) übernimmt einen Aufruf von der vorherigen Schicht. | Wie bei anderen Aufrufen im Tick gilt das verbleibende Tick-Budget des Plugins, höchstens jedoch die Restzeit des Aufrufers abzüglich 1 ms. Die Laufzeit geht nicht zulasten des Aufrufers. |
| Alle Aufrufe eines Plugins mit [Live-Instanz](live-instance.md#limits) außer den beiden vorigen Fällen, Weltgenerierung, Rohpaket-Frames, `on_load` und `on_unload` | Unabhängig vom Tick-Budget pro Aufruf 5 s oder, falls kürzer, ein Fünftel von `crash-hang-seconds` oder `max-tick-time`. Für `start` der Instanz gilt die doppelte Zeit. |
| `on_load`, `on_unload`, `on_reload` und die Handler für `"server_started"`, `"server_stopping"` und `"restart_handoff"` | 5 s oder das `load-budget-ms` des Plugins |
| Dieselben Aufrufe eines Plugins mit [`hold_tick`](#plugins-that-may-be-slow) | 60 s beim Starten und Stoppen des Servers, für jedes Java-Plugin in der Datei, höchstens 5 Minuten. Beim Neuladen teilen sie sich 15 s oder weniger, solange Spieler online sind. |

Sobald das Tick-Budget eines Plugins aufgebraucht ist, überspringt der Server dessen weitere Aufrufe im selben Tick. Das zählt nicht als Fehler. Nachrichten, einmalige Aufgaben und die Ergebnisse [asynchroner Vorgänge](async-io.md) gehen dabei nicht verloren. Sie [warten bis zum nächsten Tick](tasks-and-messages.md#messages).

Für den Tick selbst setzt der Server unabhängig vom Plugin-Budget eine Frist. Befehle über die Konsole oder RCON laufen auch dann, wenn der Tick schon im Verzug ist. Bricht der Host wegen dieser Frist einen Aufruf ab, bevor das Plugin sein Budget ausgeschöpft hat, verwirft er die ausstehenden Änderungen des Aufrufs. Eine Nachricht oder einmalige Aufgabe bekommt im nächsten Tick [einen zweiten Versuch](tasks-and-messages.md#messages). Der Abbruch zählt nicht als Fehler und deaktiviert das Plugin auch nicht. Bei der Wiedergabe endet der Aufruf an der aufgezeichneten Stelle. Das Log nennt Plugin und Handler, je Handler höchstens einmal pro Minute. Ein Plugin, das länger braucht, kann `hold_tick` anfordern. Auf einem Server, der nicht hinterherkommt, bleibt Plugins trotzdem das erste Zehntel jedes Ticks, also 5 ms bei 20 Ticks pro Sekunde. Für Handler eines Ereignisses, das sie abbrechen können, gilt die Frist nicht. Der Server ruft sie auch in einem verspäteten Tick auf, `Observe`-Handler dagegen nicht. Das eigene Budget des Plugins zählt weiterhin. Ist es aufgebraucht, werden seine Handler übersprungen. Was sie hätten abbrechen können, geschieht dann, außer ein Paket eines Spielers hat es ausgelöst.

Die Standardwerte legst du mit `plugin-tick-budget-ms` (1 bis 1000), `plugin-call-wait-ms` (50 bis 10000) und `plugin-worldgen-budget-ms` (1 bis 60000) in `calcite.properties` fest. Für einzelne Plugins kannst du in `plugins/capabilities.toml` mit `tick-budget-ms` bis zu 60000 ms, mit `wait-ms` 50 bis 10000 ms und mit `worldgen-budget-ms` und `load-budget-ms` bis zu 600000 ms einstellen.

```toml
[plugins.notes]
tick-budget-ms = 20
wait-ms = 250
worldgen-budget-ms = 1000
load-budget-ms = 20000
heap-mb = 512
```

Für Protokollübersetzer legt `frame-budget-ms` ein eigenes Zeitlimit von 1 bis 60000 ms fest. Es gilt jeweils für einen eingehenden oder ausgehenden Frame und für die Meldung zum Verbindungsende. Bei einer Neuinstallation sind es 20 ms pro Frame und 10 ms für reguläre Aufgaben im Tick. Fehlt `frame-budget-ms`, gilt zunächst ein ausdrücklich für das Plugin gesetztes `tick-budget-ms`, danach ein vom Standard abweichendes Tick-Limit des Servers. Eingehende Frames zählen weiterhin zum Anteil des sendenden Clients. Ein Fehler im Übersetzer trennt nach wie vor die Verbindung zum Client.

### Plugins, die mehr Zeit brauchen {#plugins-that-may-be-slow}

Für Paper geschriebener Code blockiert den Server, bis er fertig ist. Paper bricht ihn nicht ab. Deshalb fordern aus Java konvertierte Plugins `hold_tick` an. Damit wartet der Server auf jeden Aufruf, statt ihn nach 10 ms abzubrechen. Auch die Frist für den Tick selbst greift hier nicht. Ein Aufruf darf halb so lange dauern wie `crash-hang-seconds` oder, falls niedriger, `max-tick-time`: standardmäßig 12,5 Sekunden. Ein Plugin mit `hold_tick`, das nicht für Paper gemacht ist, hat 5 Sekunden. Legst du für das Plugin ausdrücklich `tick-budget-ms` fest, gilt stattdessen dieser Wert. Liegt er unter 5 Sekunden, teilen sich alle Aufrufe des Plugins in einem Tick diese Zeit. Die Budgets aller anderen Plugins bleiben unverändert.

Hält ein solches Plugin den Server in einem Tick mindestens 50 ms auf, vermerkt der Server die Dauer und den betroffenen Handler im Protokoll, höchstens einmal in 10 Sekunden. Dauert ein Aufruf eines für Paper gemachten Plugins schon 5 Sekunden, steht im Protokoll, auf welches Plugin und welchen Handler der Server wartet. Dauert ein Aufruf eines konvertierten Plugins zu lange, bekommt er einen Java-Fehler, der im Protokoll steht, und das Plugin läuft weiter. Endet er auch dann nicht, wird das Plugin endgültig gestoppt. Alle Aufrufe zusammen enden, bevor `crash-hang-seconds` einen Neustart auslöst. Einer, der spät in einem langsamen Tick beginnt, hat deshalb weniger Zeit. Sobald diese Plugins einen Tick zusammen um eine Sekunde verzögert haben, warten einige ihrer Aufrufe auf den nächsten: `player_move`, `mob_move`, `vehicle_tick`, `tab_complete`, `tick_start`, `tick_end`, Nachrichten und Aufgaben, die einmal laufen. Sie kommen von selbst wieder oder gehen nicht verloren. Alle anderen Aufrufe beginnen weiterhin, wie bei Paper, bis Plugins in diesem Tick 15 Sekunden gearbeitet und gewartet haben. Spätere überspringt der Server, und was ein Handler hätte abbrechen können, lehnt er ab. Im Protokoll steht dann, welcher Aufruf der erste war und wie viele es noch waren, höchstens einmal pro Minute und Plugin.

Ein solches Plugin hat beim Serverstart eine Minute zum Laden und beim Stoppen eine Minute zum Speichern. Eine Datei mit mehreren Java-Plugins hat für jedes davon eine Minute, höchstens aber 5. Nach 5 Sekunden nennt das Log das Plugin, auf das der Server wartet, und danach alle 15 Sekunden erneut. Lädst du eines neu, während Spieler online sind, stehen alle still. Deshalb teilen sich `on_unload`, `on_load` und `on_reload` dann 15 Sekunden oder, falls das weniger ist, drei Fünftel von `crash-hang-seconds` oder `max-tick-time`. Ist niemand online, teilen sie sich eine Minute oder drei Fünftel von `max-tick-time`. Gibst du dem Plugin ein `load-budget-ms`, gilt es anstelle der Minute, verlängert aber nicht die gemeinsame Zeit beim Neuladen.

Plugins stoppen, bevor die Welten gespeichert werden. Beendet dein Container oder Panel den Server einige Zeit nach der Aufforderung zum Stoppen gewaltsam, wie Docker nach `--stop-timeout`, stelle diese Zeit höher ein, als dein langsamstes Plugin braucht. Bei einem [Hot Restart](../hosting.md) müssen die Plugins des neuen Prozesses innerhalb von `restart-timeout` laden, sonst läuft der alte Server weiter.

Ein solches Plugin kann mit [`async_wait`](async-io.md#the-calls) auch mitten in einem Aufruf auf das Web, eine Datenbank oder einen anderen Server warten, wie der Hauptthread von Paper. Der ganze Server steht währenddessen still. Diese Zeit zählt nicht zum Budget des Plugins. In einem Tick kann jedes Plugin 5 Sekunden warten, und alle Plugins zusammen 15 Sekunden, einschließlich der Dateien und Chunks, auf die sie warten. Es ist weniger, wenn `crash-hang-seconds` oder `max-tick-time` unter 25 Sekunden liegt. Was sie im Tick über die erste Sekunde hinaus gearbeitet haben, geht von diesen 15 ab. Beim Serverstart, vor dem ersten Tick, hat jedes eine Minute.

Bei `require-trusted-plugins=true` musst du `hold_tick` ausdrücklich erteilen oder das Plugin als vertrauenswürdig einstufen. Ohne diese Berechtigung lädt das Plugin mit den üblichen 10 ms. Die Konsole warnt dich, dass es möglicherweise nicht mehr funktioniert.

### Welche Zeit zum Budget zählt {#what-a-budget-measures}

Das Budget erfasst die CPU-Zeit, die der Plugin-Thread für den Aufruf einschließlich der aufgerufenen Host-Funktionen benötigt. Wartezeiten, bis der Thread wieder laufen kann, etwa bei Überlastung oder Speicherauslagerung, zählen nicht dazu. Zusätzlich gilt eine Grenze für die tatsächlich verstrichene Zeit. Dauert ein Aufruf länger als das Vierfache seines Budgets und mindestens so lange wie seine Wartezeit-Grenze, gilt das Budget unabhängig von der CPU-Zeit als überschritten. Schlafende Threads oder Wartezeiten auf Sperren oder Ein- und Ausgabe können den Tick daher bis zu ihrer Wartezeit-Grenze aufhalten, aber nicht länger. Die Grenze beträgt standardmäßig eine Sekunde; `plugin-call-wait-ms` (50 bis 10000 ms) in `calcite.properties` und `wait-ms` unter `[plugins.<id>]` in `plugins/capabilities.toml` legen sie fest. Die Wartezeit-Grenze kann länger sein als `crash-hang-seconds` oder `max-tick-time`; der Neustart bei einem Hänger stoppt den Server trotzdem zuerst. Plugins, die den Tick aufhalten dürfen, und Live-Instanzen behalten ihre längere Grenze von anderthalbmal dem Budget. Unter Linux und Windows wird die Zeit abgezogen, in der das System dem Thread keine CPU-Zeit zugeteilt hat, etwa weil alle Prozessoren ausgelastet waren oder das CPU-Limit eines Containers erreicht war. Unter Windows zählt diese Zeit mit, wenn der Thread ungefähr zeitgleich auch geschlafen oder auf etwas gewartet hat. Unter macOS zählt sie immer mit. In diesen Fällen meldet das Betriebssystem die Dauer der Verzögerung nicht. Für jeden Frame hat ein Protokollübersetzer mindestens 1 Sekunde Echtzeit, weil jede Überschreitung die Verbindung eines Spielers trennt. Aufrufe für den [Datenordner](data-and-config.md#the-data-folder) zählen weder zur CPU-Zeit noch zur Echtzeit.

Für Aufrufe, die seine Welt betreffen, erhält ein Speicher-Plugin mindestens 10 Sekunden Echtzeit, weil es auf den Datenträger warten muss. Nach einem Fehler des Plugins gilt für die in `plugin-fault-window-seconds` festgelegte Dauer wieder das Vierfache des Budgets. So blockiert ein Plugin, das bei jedem Aufruf hängen bleibt, `save-all flush` nur kurz.

### Wie der Server Aufrufe abbricht {#how-a-call-is-stopped}

- **Nativer Code.** Mit `--plugin` kompilierter Code verbraucht bei Schleifenrücksprüngen und beim Eintritt in Funktionen Recheneinheiten (Fuel). Pro Millisekunde Budget stehen 1.000.000 Einheiten zur Verfügung. Sind sie aufgebraucht, endet der Aufruf sofort. Überschreitet er sein Zeitbudget, obwohl noch Einheiten übrig sind, etwa weil er die Zeit im Host oder im Schlafzustand verbringt, endet er beim nächsten Aufruf einer Host-Funktion. Ruft er keine mehr auf, läuft er bis zum Ende. Beides zählt als Fehler.
- **WebAssembly.** Hier zählt der Fuel-Zähler Anweisungen. Pro Millisekunde Budget sind es 2.000.000. Dadurch endet eine Endlosschleife auf jedem Rechner bei derselben Anweisung. Zusätzlich prüft die Laufzeitumgebung jede Millisekunde die Zeit. Etwa 1 ms nach Überschreiten des Gesamtbudgets oder der Echtzeitgrenze bricht sie den Aufruf ab (unter Windows nach 16 ms). Hat der Aufruf bei der Rückkehr mehr als das verbleibende Tick-Budget verbraucht, zählt das als Fehler. Bei einem Plugin mit [`hold_tick`](#plugins-that-may-be-slow) wird kein Fuel gezählt, denn das Zählen kostet ein Drittel bis die Hälfte seiner Zeit. Nur die Zeit stoppt es, und alle seine Aufrufe von `sense` für `mob_ai` laufen, wenn sie an der Reihe sind, nicht vorab auf einem Worker. Fuel wird aber gezählt, während der Server seine Eingaben aufzeichnet (`record-inputs`) oder ein Log wiedergibt.

Ein Plugin aus mehreren Teilen, etwa ein Bündel konvertierter Plugins, kann mit `part_running(name)` sagen, welcher Teil ab dieser Stelle im Aufruf läuft. Wird der Aufruf gestoppt oder schlägt er fehl, nennen Log und Bericht diesen Teil und den mit dem größten Zeitanteil am Aufruf, falls das ein anderer ist.

Ein Plugin, das prüft, wer spielen darf, etwa weil es Spieler nach einem Passwort fragt, meldet das mit `guards_logins(name, on)`. Wird es deaktiviert, wegen seiner Fehler oder auf eigenen Wunsch, erfahren Log und Operatoren, dass keine Anmeldung geprüft wird oder welches andere Plugin es noch tut. Ohne einen Proxy, der die Spieler weiterleitet, lässt ein Server im Offline-Modus dann jeden unter jedem Namen herein. Auch das steht in der Meldung.

## Speicher {#memory}

Mit `plugin-heap-mb` in `calcite.properties` begrenzt du den Speicher auf 1 bis 1024 MiB (Standardwert 256 MiB). Für einzelne Plugins kannst du mit `heap-mb` ein eigenes Limit setzen, höchstens 2048 MiB. Solange `plugin-heap-mb` auf 256 steht, erhalten Plugins mit [`hold_tick`](#plugins-that-may-be-slow) ohne eigenen `heap-mb`-Wert 512 MiB. Eine Datei mit mehreren Java-Plugins hat für jedes weitere 256 MiB mehr, höchstens 2048 MiB. Belegt ein konvertiertes Plugin auch nach dem Aufräumen noch vier Fünftel seines Speichers, steht das im Protokoll.

- **Nativer Code.** Jeder Aufruf nutzt einen eigenen Heap des Plugins, der bis zum Speicherlimit wachsen kann. Bei der Rückkehr setzt der Host ihn zurück. Ist der Heap voll, löst der Aufruf eine Panic aus. Das zählt als Fehler. Was zwischen Aufrufen erhalten bleiben soll, liegt beim Host, etwa [Daten und Konfiguration](data-and-config.md), oder in den Handles, die das Plugin bei der Registrierung in `on_load` setzt. Ein Plugin mit der Berechtigung `live` hat zusätzlich eine [Live-Instanz](live-instance.md), deren Speicher erhalten bleibt.
- **WebAssembly.** Das Limit gilt für den linearen Speicher jeder Instanz. Dieser bleibt zwischen Aufrufen erhalten und wird nie kleiner. Alle Aufrufe des Plugins teilen sich eine Instanz. Für die Schritte der Weltgenerierung kann ein Gelände-Plugin bis zu 16 weitere Instanzen nutzen. Das Modul kann seinen Speicher nicht über das Limit hinaus vergrößern. Versucht ein Calx-Plugin das, löst es eine Panic aus, die als Fehler zählt.

Für native Plugins in einer anderen Sprache wie C oder Rust gelten diese Grenzen nicht. Ihre Aufrufe laufen direkt im Speicher des Servers: Es wird kein Fuel gezählt, es gibt kein Speicherlimit, und was ein Aufruf belegt, wird nicht freigegeben, wenn er endet oder fehlschlägt. Überschreitet ein Aufruf sein Budget, endet er zwar beim nächsten Aufruf einer Host-Funktion, lässt aber alles so zurück, wie er es geöffnet oder gesperrt hat. Ruft er keine Host-Funktion auf, läuft er bis zum Ende. Eine Endlosschleife hält den Server also auf, bis `crash-hang-seconds` ihn neu startet. Installiere ein solches Plugin nur, wenn du dem Autor vertraust, oder kompiliere es für WebAssembly. Dort gelten die Grenzen für jede Sprache.

## Fehler {#faults}

In folgenden Fällen zählt ein Aufruf als Fehler.

- Er löst eine Panic aus oder bei einem WebAssembly-Aufruf tritt ein Trap auf.
- Er verbraucht alle Recheneinheiten oder überschreitet sein Zeitbudget.
- Seine Funktion `on_call` gibt einen negativen Status zurück. Bei einem Dienst oder einem Handler für das Ereignis eines anderen Plugins geht dieser Status stattdessen an den Aufrufer zurück.

Außer bei einem negativen Status schreibt der Server einen Bericht nach `crash-reports/plugin-<time>-<id>.txt`. Der Aufbau entspricht den Absturzberichten von Vanilla.

Bei einem Fehler fällt zunächst nur der betroffene Aufruf aus. Der nächste läuft wie gewohnt. Nach einer Panic, einem Trap oder einem Abbruch wegen Zeitüberschreitung erhält ein WebAssembly-Plugin für den nächsten Aufruf eine neue Instanz.

- Alles, was der Host verwaltet, bleibt erhalten. Dazu gehören Datensätze, Aufgaben, Handler, Befehle, Zuständigkeiten, Dienste und Handles des Plugins sowie alles, worauf es wartet, etwa eine Datei.
- Alles, was das Modul zwischen Aufrufen im eigenen Speicher abgelegt hat, geht verloren. Bei einem Calx-Plugin betrifft das nur `Global` aus `std.memory`. Dieser Speicher ist danach leer. In C- und Rust-Plugins erhalten alle statischen Variablen wieder ihren Anfangswert. `on_load` läuft nicht erneut, um sie zu initialisieren. Lege dauerhafte Daten in einem [Datensatz](data-and-config.md) ab. Fehlt ein Wert im Cache, sollte der Code, der ihn braucht, ihn erneut einlesen. Auch `on_unload` läuft in der neuen Instanz. Bevor du dort statische Variablen speicherst, prüfe, ob sie geladen wurden. Sonst überschreibst du den Datensatz mit den Anfangswerten.

Ein Plugin, das [`hold_tick`](#plugins-that-may-be-slow) anfordert, wird stattdessen von vorn gestartet. Ein aus Java konvertiertes Plugin hält seinen gesamten Zustand in diesem Speicher. In einer neuen Instanz würde es nichts mehr tun und auch keinen Fehler melden. Für den Rest des Ticks wird es nicht aufgerufen. Danach wird es aus dem laufenden Code [neu geladen](reloading.md), mit `on_load`, aber ohne `on_unload`. Was es nicht gespeichert hatte, ist verloren. Der Fehler zählt wie jeder andere zur Fehlergrenze, und ein Plugin, das sich nicht neu starten lässt, wird deaktiviert. Solange der Server seine Eingaben aufzeichnet, geschieht das nicht, ebenso wenig bei einem Plugin mit `reloadable = false`, einem, das Gelände erzeugt, oder einem, das seinem Datenpaket Dateien hinzufügt. Deren weitere Aufrufe schlagen fehl, bis du den Server neu startest oder er sie beim Erreichen der Fehlergrenze deaktiviert.

Ein Plugin, das [Welten speichert](../../../../plugins/STORAGE.md), nutzt dafür eine eigene Instanz. Bei einem Fehler während eines Speicheraufrufs schließt der Server diese Instanz und öffnet eine neue. Das gilt für nativen Code und WebAssembly gleichermaßen.

Bricht der Server eine [Live-Instanz](live-instance.md#faults) ab, verliert sie ihren Speicherinhalt und startet neu.

Tritt bei der Verarbeitung eines Frames ein Fehler im Protokollübersetzer auf, nennen Protokolleintrag und Bericht auch das Paket, den Spieler und die Größe der Nutzdaten, etwa `in play/minecraft:container_set_content to Steve, 214312 bytes`. Bei einem Paket von einem älteren Client erscheint die Paketnummer aus dessen Protokoll.

Nach `plugin-fault-limit` Fehlern (standardmäßig 5) innerhalb von `plugin-fault-window-seconds` Sekunden (standardmäßig 60) deaktiviert der Server das Plugin. Er ruft es nicht mehr auf, gibt seinen Heap frei und meldet den Vorfall im Terminal, im Protokoll und den Operatoren im Chat. Hat es bis dahin etwas zum Schutz verhindert, steht im Protokoll, dass es jetzt offen ist. `/plugin reload <id>` [startet es wieder](reloading.md), so frisch wie nach einem Serverneustart. Ist die Weltgenerierung des Plugins noch im Gange, wartet der Server damit bis zu ihrem Abschluss. Wird der Berechtigungsanbieter deaktiviert, behalten nur Operatoren der Stufe 4 die sonst verfügbaren Plugin-Rechte, bis er wieder geladen wird oder ein anderes Plugin übernimmt. Mit `plugin-permission-fallback=true` gilt der Standardwert jeder Berechtigung. Dadurch können Spieler zuvor verweigerte Rechte erhalten. Dasselbe gilt, wenn `permissions` in `plugins/overrides.toml` eine gültige Plugin-ID nennt, aber kein Plugin die Rechteverwaltung übernimmt. Trifft das beim Start zu, schreibt Calcite eine Warnung ins Log. Starte den Server nach der Korrektur der Zuordnung neu. Calcite prüft die Zuordnung beim Start und wenn ein Plugin beim Neuladen diese Aufgabe übernimmt, behält oder abgibt.

Ein Protokollübersetzer kann jeder Verbindung einen eigenen Heap geben (`TRANSLATE_FLAG_CONNECTION_HEAP`). Löst er dann in einem Aufruf für einen Client eine Panik aus oder gibt er einen Fehler zurück, trennt der Server nur diesen Client. Der Fehler zählt nicht für das Limit, sodass die anderen Spieler mit einer älteren Version verbunden bleiben. Pro Zeitfenster gibt es nur für die ersten fünf solchen Fehler einen eigenen Protokolleintrag und Absturzbericht. Eine weitere Zeile fasst zusammen, wie viele danach aufgetreten sind. Ein Aufruf, der sein Budget überschreitet, zählt dagegen, denn er hält den Server für alle auf.

Mit `plugin-fault-limit=0` verhinderst du, dass der Server Plugins wegen Fehlern deaktiviert. Das kann etwa für einen Übersetzer sinnvoll sein, auf den alle Spieler mit einer älteren Version angewiesen sind. Für ein einzelnes Plugin kannst du `fault-limit` (0 bis 1000) unter `[plugins.<id>]` in `plugins/capabilities.toml` setzen. Dieser Wert ersetzt für das Plugin das serverweite Limit.

Auch bei einem Limit von 0 bricht der Server fehlerhafte Aufrufe ab. Scheitert ein Übersetzer an einem Frame, trennt der Server weiterhin die Verbindung zum betreffenden Client. Pro Zeitfenster gibt es nur für die ersten fünf Fehler einen eigenen Protokolleintrag und Absturzbericht. Eine weitere Zeile fasst zusammen, wie viele Fehler danach aufgetreten sind.

## Quarantäne {#quarantine}

Die Isolation eines vertrauenswürdigen nativen Plugins hat Grenzen. Ein Absturz in seinem `unsafe`-Code, etwa durch einen ungültigen Speicherzugriff, beendet den Server. Jeder Aufruf läuft im Kontext `plugin:<id>:<handler>`. So nennt der Absturzbericht das Plugin und der Server stellt es [unter Quarantäne](../hosting.md#the-crash-report-and-the-quarantine). Beim nächsten Start lädt es erst wieder, wenn ein Operator den Eintrag mit `quarantine release` entfernt hat. Die nötige Nummer findest du mit `quarantine list`.
