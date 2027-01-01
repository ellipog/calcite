---
title: Konfiguration
description: server.properties, calcite.properties, Serversymbol und Zugriffslisten.
---

# Konfiguration

Der Serverordner von Calcite ist genauso aufgebaut wie bei Vanilla. Calcite liest die Vanilla-Dateien nach denselben Regeln ein. Du kannst deinen bisherigen Serverordner also unverändert übernehmen. Die eigenen Einstellungen von Calcite stehen in einer separaten Datei namens `calcite.properties`.

## server.properties {#serverproperties}

Calcite liest die Vanilla-Datei wie Vanilla selbst als UTF-8 ein. Ist sie anders kodiert, verwendet Calcite ISO-8859-1. Für Escape-Sequenzen, Zeilenfortsetzungen und Kommentare gelten die Java-Regeln. Fehlt eine Einstellung oder lässt sie sich nicht auswerten, gilt der Standardwert.

Beim Start schreibt der Server die Datei wie Vanilla zurück. Ein neuer Server erhält dadurch alle Vanilla-Einstellungen mit ihren Standardwerten. Die einzige Ausnahme ist `white-list`. Bei Vanilla steht sie auf `true`, bei Calcite auf `false` ([Grund dafür](../../../../../rig/differences/properties-whitelist-default.md)). Schlüssel, die Vanilla nicht ausliest, bleiben unverändert.

Der [Generator für server.properties](https://calcitemc.com/de/server-properties-generator) erstellt die Datei für einen neuen Server, der [MOTD-Editor](https://calcitemc.com/de/minecraft-motd-editor) die Zeile `motd` und das Icon.

Die folgende Tabelle erklärt die einzelnen Einstellungen.

| Einstellung | Wirkung |
| --- | --- |
| `server-ip`, `server-port` | Adresse und Port, auf denen der Server Verbindungen annimmt. Lass `server-ip` leer, um alle IPv4- und IPv6-Adressen zu verwenden. Standardport ist 25565 |
| `online-mode` | Prüft Spielerkonten bei Mojang. Standardmäßig aktiviert |
| `motd`, `max-players`, `enable-status`, `hide-online-players` | Bestimmen, was in der Serverliste erscheint |
| `enable-legacy-status`, `status-contact-details` | Legen fest, ob der Server auf Serverlistenanfragen von Clients vor Version 1.7 antwortet (standardmäßig aktiviert) und welche Kontaktdaten er mit dem Status sendet |
| `white-list` | Lässt nur Spieler aus `whitelist.json` und Operatoren auf den Server. Standardmäßig deaktiviert |
| `enforce-whitelist` | Trennt auch bereits verbundene Spieler, die nicht auf der Whitelist stehen, sobald du die Liste aktivierst, neu lädst oder jemanden daraus entfernst. Standardmäßig deaktiviert |
| `level-name`, `level-seed`, `level-type`, `generate-structures` | Bestimmen den Weltordner und wie eine neue Welt generiert wird |
| `generator-settings` | Schichten und Biom einer neuen Flachlandwelt als JSON bei `level-type=minecraft:flat` |
| `initial-enabled-packs`, `initial-disabled-packs` | Durch Kommas getrennte IDs der Datenpakete, die beim Erstellen einer Welt aktiviert oder deaktiviert sind |
| `max-world-size` | Maximaler Abstand der Weltgrenze vom Punkt 0, 0 in Blöcken. Der Standardwert 29999984 ist zugleich der Höchstwert |
| `gamemode`, `difficulty`, `hardcore` | Ein Name wie `creative` oder die entsprechende Vanilla-Nummer |
| `force-gamemode` | Versetzt Spieler bei jedem Beitritt in den unter `gamemode` festgelegten Spielmodus. Standardmäßig deaktiviert |
| `spawn-protection` | Umkreis in Blöcken um den Spawnpunkt, in dem nur Operatoren bauen dürfen. Gilt nur, wenn es Operatoren gibt. Standardwert 16, mit 0 deaktiviert |
| `allow-flight` | Verhindert, dass der Server Spieler wegen Fliegens im Überlebensmodus trennt. Standardmäßig deaktiviert |
| `player-idle-timeout` | Trennt Spieler nach so vielen Minuten Inaktivität vom Server. Beim Standardwert 0 bleiben sie verbunden |
| `op-permission-level`, `function-permission-level` | Berechtigungsstufe für neue Operatoren (Standardwert 4) und für Funktionen in Datenpaketen (Standardwert 2) |
| `broadcast-console-to-ops`, `broadcast-rcon-to-ops` | Informieren Operatoren über die Ergebnisse von Befehlen aus der Konsole und über RCON. Standardmäßig aktiviert |
| `pause-when-empty-seconds` | Pausiert die Welt, wenn so viele Sekunden lang niemand online war. Standardwert 60, bei 0 oder weniger deaktiviert. Der [Tiefschlaf](../hosting.md#deep-sleep) fährt den Server stattdessen herunter |
| `max-chained-neighbor-updates` | Anzahl der Blockaktualisierungen, die eine einzelne Änderung auslösen darf. Standardwert 1000000, unter 0 unbegrenzt |
| `view-distance`, `simulation-distance` | Sichtweite der Spieler und Simulationsdistanz der Welt in Chunks |
| `network-compression-threshold`, `rate-limit` | Pakete über dem Schwellenwert werden komprimiert. Wer pro Sekunde mehr Pakete sendet, als `rate-limit` erlaubt, wird vom Server getrennt |
| `enforce-secure-profile`, `prevent-proxy-connections`, `accepts-transfers` | Signierter Chat, Proxy-Prüfungen und Serverwechsel wie bei Vanilla |
| `chat-spam-threshold-seconds`, `command-spam-threshold-seconds` | Begrenzen, wie viele Chatnachrichten und Befehle ein Spieler in kurzer Folge senden darf |
| `log-ips` | Bei `false` steht für jede Adresse `IP hidden` im Log |
| `resource-pack`, `resource-pack-sha1`, `resource-pack-id`, `require-resource-pack`, `resource-pack-prompt` | Bestimmen, welches Ressourcenpaket der Server den Spielern anbietet |
| `enable-code-of-conduct` | Zeigt jedem Spieler die `.txt`-Dateien aus `codeofconduct/` in seiner Sprache an. Vor dem Beitritt muss er die Regeln akzeptieren |
| `bug-report-link` | Link zum Melden von Fehlern im Pausenmenü des Spiels |
| `region-file-compression`, `sync-chunk-writes` | Bestimmen, wie der Server Regionsdateien schreibt |
| `entity-broadcast-range-percentage` | Entfernung, bis zu der Spieler Entitäten sehen, in Prozent der Reichweite des jeweiligen Entitätstyps |
| `max-tick-time` | Dauert ein einzelner Tick so viele Millisekunden zu lange, stoppt der Server und schreibt einen Absturzbericht nach `crash-reports/`. Ist der Server lediglich im Rückstand, läuft er weiter. Standardwert 60000, mit `-1` deaktiviert |
| `enable-rcon`, `rcon.port`, `rcon.password` | Fernkonsole. Standardmäßig und bei leerem Passwort deaktiviert. Port 25575 |
| `enable-query`, `query.port` | Beantwortet GameSpy-4-Anfragen über UDP. Standardmäßig deaktiviert. Port 25565. `query-plugins` in `calcite.properties` bestimmt, ob die Antwort Plugins auflistet |
| `management-server-enabled`, `management-server-host`, `management-server-port`, `management-server-secret`, `management-server-allowed-origins`, `status-heartbeat-interval` | Der Verwaltungsserver ist standardmäßig deaktiviert. Du legst seine Adresse (standardmäßig `localhost`), den Port (0 wählt einen freien Port), das Anmeldegeheimnis für Clients, die zulässigen Webursprünge und den Abstand zwischen Statusmeldungen in Sekunden fest (0 für keine Meldungen). Beim ersten Schreiben der Datei entsteht ein Anmeldegeheimnis aus 40 Buchstaben und Ziffern |
| `management-server-tls-enabled`, `management-server-tls-keystore`, `management-server-tls-keystore-password` | TLS für den Verwaltungsserver ist standardmäßig aktiviert und verwendet einen PKCS-#12-Schlüsselspeicher. Das Passwort kannst du auch über die Umgebungsvariable `MINECRAFT_MANAGEMENT_TLS_KEYSTORE_PASSWORD` angeben. Nur TLS 1.3 wird unterstützt ([Grund dafür](../../../../../rig/differences/management-server-tls.md)) |
| `text-filtering-config`, `text-filtering-version` | Textfilterdienst für Chat, Schilder und Bücher. Die voreingestellte Version 0 funktioniert. Bei Version 1, dem Player Safety Service, ist die Anmeldung noch nicht möglich |
| `allowed-connection-ids` | Lässt nur Verbindungen zu, deren Adresse einen der durch Kommas getrennten `_id`-Werte enthält. Eine leere Liste lässt alle zu |
| `key-rotation-period-seconds` | Abstand in Sekunden, in dem der Server den Schlüssel für die Anmeldeverschlüsselung wechselt. Standardwert 60, bei 0 bei jeder Anmeldung |
| `use-native-transport`, `enable-jmx-monitoring` | In Calcite ohne Wirkung. Diese Einstellungen konfigurieren die JVM von Vanilla |

Zum Schutz vor einer Flut von Verbindungen hält Calcite höchstens `max-players` + 256 Spielverbindungen, 32 RCON-Verbindungen und 32 Verbindungen zu Verwaltungsclients gleichzeitig offen. Weitere Verbindungen schließt der Server.

## calcite.properties {#calciteproperties}

Für die eigenen Einstellungen von Calcite gelten dasselbe Dateiformat und dieselben Leseregeln. Fehlt die Datei, legt der Server sie an. Zu jeder Einstellung enthält sie den Standardwert und einen Kommentar zur Funktion.

<!-- calcite.properties -->

Verhindert eine Einstellung den Serverstart, etwa eine aktivierte Weiterleitung ohne gemeinsames Geheimnis, erscheint im englischen Log `Failed to start the minecraft server: ...`.

## Serversymbol {#the-server-icon}

Das Bild in der Serverliste heißt `server-icon.png` und liegt neben `server.properties`. Wie bei Vanilla muss es eine PNG-Datei mit 64 × 64 Pixeln sein.

## Wer beitreten darf {#who-may-join}

Beim Start liest Calcite die Listen im Vanilla-Format ein. Fehlt eine Liste, legt Calcite sie leer an.

| Datei | Inhalt |
| --- | --- |
| `whitelist.json` | Spieler, die bei `white-list=true` beitreten dürfen, mit UUID und Namen |
| `ops.json` | Operatoren mit ihrer Stufe (`level`) und der Angabe, ob sie einem vollen Server beitreten dürfen (`bypassesPlayerLimit`) |
| `banned-players.json` | Gesperrte Spieler mit Sperrgrund und bei befristeten Sperren dem Ablaufzeitpunkt |
| `banned-ips.json` | Gesperrte IP-Adressen |

Spieler erhalten dieselben Meldungen wie bei Vanilla. Sie erfahren, warum und bis wann sie gesperrt sind, dass sie nicht auf der Whitelist stehen oder dass der Server voll ist. `ban`, `pardon`, `whitelist`, `op` und `deop` ändern und speichern die Listen wie bei Vanilla. Von Hand bearbeitete Listen liest der Server beim nächsten Start neu ein. Die Whitelist kannst du auch mit `whitelist reload` neu laden.

## Anmeldeversuche {#tries-to-log-in}

Bei Vanilla sind beliebig viele Anmeldeversuche von derselben Adresse aus möglich. Auf einem öffentlichen Server kannst du in `calcite.properties` mit `login-throttle=4000` dafür sorgen, dass der Server einen Versuch ablehnt, wenn der letzte Versuch von dieser Adresse weniger als 4 Sekunden zurückliegt. Der Spieler wird gebeten, kurz zu warten.

Pro Adresse dürfen außerdem höchstens 32 Verbindungen offen sein, bei denen noch kein Spieler beigetreten ist. Dazu zählen auch Statusabfragen. Weitere Verbindungen schließt der Server sofort. Pro Adresse vermerkt er das höchstens einmal pro Minute im Log. Bei IPv6 zählt das gesamte /48-Netz als eine Adresse. Bereits beigetretene Spieler zählen nicht mit. Es können also beliebig viele Spieler von derselben Adresse aus spielen. Mit `pending-connections-per-address` legst du das Limit fest. `0` hebt es wie bei Vanilla auf.

Für `127.0.0.1` und private Netze einschließlich des Tailscale-Netzes `100.64.0.0/10` gilt dieses Limit nicht, weil ein eigener Proxy oder Tunnel allen Spielern eine solche Adresse zuweisen kann. Bei aktiviertem `velocity-forwarding` entfällt das Limit für alle Adressen. Wenn ein externer Proxy oder Tunnel alle Spieler unter derselben öffentlichen Adresse erscheinen lässt, erhöhe das Limit.

## Langsame Ressourcenpakete {#slow-resource-packs}

Ein Spiel bis 1.12.2, das ein Plugin wie [Refract](older-versions.md#calcite) hereinlässt, steht still, während es ein Ressourcenpaket lädt, und antwortet erst, wenn es fertig ist. Auf einem langsamen Computer kann das länger dauern als die 15 bis 30 Sekunden, die Vanilla auf eine Antwort wartet. Deshalb wartet Calcite bei Spielern mit einer dieser Versionen, denen ein Paket angeboten wurde, länger.

| Einstellung | Standardwert | Wirkung |
| --- | --- | --- |
| `resource-pack-load-seconds` | `120` | Wie viele Sekunden Minecraft 1.12.2 und älter, wenn ein Plugin sie hereinlässt, beim Laden eines Ressourcenpakets nicht antworten müssen, von 0 bis 600. Für alle anderen gilt die Zeit von Vanilla, bei `0` auch für sie |

Bricht die Verbindung währenddessen ab, kann der Spieler so lange noch als online erscheinen. Ab 1.13 antworten die Spiele beim Laden, deshalb bekommen sie keine zusätzliche Zeit.

## Verspätete Bewegungen {#late-moves}

Stockt der Server oder die Verbindung eines Spielers kurz, kommen mehrere seiner Bewegungen auf einmal an. Vanilla setzt dann schnelle Spieler zurück, etwa mit einem Sog-Dreizack oder Elytren. Calcite akzeptiert diese Bewegungen, wenn es nicht mehr sind, als der Spieler in der Zeit machen konnte, und keine länger ist als eine einzelne Bewegung sein darf.

| Einstellung | Standardwert | Wirkung |
| --- | --- | --- |
| `late-move-ticks` | `10` | Wie viele Ticks verspäteter Bewegungen auf einmal akzeptiert werden, von 0 bis 20. Ein höherer Wert hilft Spielern mit schlechter Verbindung, lässt aber auch modifizierte Clients weiter auf einmal kommen. Mit `0` werden Bewegungen genau wie in Vanilla geprüft |

## Unsignierter Chat {#unsigned-chat}

Mit `enforce-secure-profile=true` muss jede Chatnachricht vom Spiel des Spielers signiert sein. Spieler mit 1.19.2 und älter, die ein Plugin wie [Refract](older-versions.md#calcite) hereinlässt, können nicht so signieren, dass es sich prüfen lässt. Ihre Nachrichten werden deshalb abgelehnt.

| Einstellung | Standardwert | Wirkung |
| --- | --- | --- |
| `unsigned-chat-for-older-versions` | `false` | Lässt Spieler mit 1.19.2 und älter ohne Signatur chatten. Alle anderen müssen weiterhin signieren |

Darauf verzichtest du:

- Jeder Spieler kann das nutzen, wenn er mit einer älteren Version beitritt oder mit einem veränderten Spiel, das sich als eine ausgibt. Ist die Einstellung an, entscheidet jeder Spieler selbst, ob er signiert.
- Ihre Nachrichten können nicht an Mojang gemeldet und im Spiel nicht unter „Soziale Interaktionen“ ausgeblendet werden. Sie erscheinen auch bei Spielern, die „Nur sicheren Chat anzeigen“ gewählt haben oder deren Konto nur Chat mit Freunden erlaubt. Banns, `/msg` und Chat-Plugins funktionieren wie bei allen anderen.
- Nur die Anmeldung am Server zeigt, wer sie geschrieben hat. Im Log steht vor ihrem Chat und vor `/me` `[Not Secure]`. Geflüsterte Nachrichten und Teamnachrichten stehen nicht im Log.

Mit `enforce-secure-profile=false` oder `online-mode=false` muss niemand signieren, und die Einstellung bewirkt nichts.

## Anti-Xray {#anti-xray}

Ein Xray-Client blendet das Gestein aus und zeigt so alle Erze und vergrabenen Truhen, die der Server übermittelt. Mit Anti-Xray sendet Calcite nur noch das, was Spieler sehen können. Der Schutz ist standardmäßig deaktiviert. Du kannst die einzelnen Funktionen in `calcite.properties` einschalten. Alle weiteren Funktionen setzen `hide-ores=true` voraus.

- Mit `hide-ores=true` tarnt der Server wertvolle Blöcke wie Erze, Truhen, andere Behälter und Spawner, wenn sie auf allen sechs Seiten von undurchsichtigen Vollblöcken umschlossen sind. Er sendet sie als das übliche Gestein der Dimension, etwa Erz in Granit als Stein und Erz unterhalb von y 0 in der Oberwelt als Tiefenschiefer. Alle anderen Blöcke übermittelt er unverändert. Wird ein Nachbarblock abgebaut, verbrannt, weggesprengt oder verschoben, sendet der Server den verborgenen Block noch im selben Tick in seiner echten Form. Spieler sehen dadurch jederzeit den richtigen Block. Auch die Blockentität einer verborgenen Truhe wird nicht übertragen. In der Palette des Chunk-Abschnitts tauchen verborgene Blocktypen ebenfalls nicht auf.
- `hide-ores-decoys=veins` fügt tief im Gestein vereinzelt kleine Adern aus vorgetäuschten Erzen ein, die auf dieser Höhe natürlich vorkommen. Bei `full` sendet der Server ab einer gewissen Tiefe jeden Gesteinsblock als Erz. Die echten Erze gehen für den Xray-Client in einer Wand aus Erz unter. Im Umkreis von 5 Blöcken um Luft, Flüssigkeiten oder durchsichtige Blöcke gibt es keine Attrappen. Näherst du dich ihnen beim Graben, übermittelt der Server die echten Blöcke, bevor du sie erreichst. Beim Abbau siehst du daher keine Attrappen.
- `hide-ores-raycast=true` verbirgt dieselben Blocktypen auch an Höhlenwänden ohne Tageslicht. Im Umkreis von 3 Chunk-Abschnitten (48 Blöcken) um den Abschnitt des Spielers sendet der Server diese Blöcke nur, wenn vom Auge des Spielers aus eine freie Sichtlinie zu ihnen besteht. Weiter draußen bis zur Sichtweite sendet er die Blöcke in Höhlen, die mit der Höhle des Spielers verbunden sind. Diese Prüfung läuft für jeden Spieler in jedem Tick auf zwei Hintergrundthreads und kostet daher am meisten Rechenzeit.
- Unter `hide-ores-extra-blocks` kannst du weitere Blöcke angeben, die der Server verbergen soll. Trenne die Block-IDs durch Kommas.

Welche Blöcke ein Chunk verbirgt, hängt allein von seinem Inhalt ab und ist für alle Spieler gleich. Die Threads für die Paketkodierung berechnen das Chunk-Paket deshalb nur einmal und verwenden es für alle Empfänger. Bei deaktiviertem Anti-Xray bleibt jedes Paket Byte für Byte unverändert.

| Einstellung | Standardwert | Wirkung |
| --- | --- | --- |
| `hide-ores` | `false` | Tarnt vollständig umschlossene Erze, Truhen, Spawner und ähnliche Blöcke als umgebendes Gestein |
| `hide-ores-decoys` | `false` | `false`, `veins` oder `full` steuern die Erzattrappen tief im Gestein. `true` entspricht `veins` |
| `hide-ores-raycast` | `false` | Verbirgt diese Blöcke auch an dunklen Höhlenwänden, bis ein Spieler sie sehen kann |
| `hide-ores-extra-blocks` | leer | Durch Kommas getrennte IDs weiterer zu verbergender Blöcke, etwa `vault,trial_spawner` |

Änderungen gelten ab dem nächsten Start. Beim Start meldet der Server, welche Funktionen aktiviert sind. Solange Anti-Xray aktiv ist, zeigt `/mspt` in einer eigenen Zeile den Zeitaufwand an.

Ein Plugin kann in `calcite.properties` nur diese vier Einstellungen ändern. Es muss `ore_settings` in `plugin.toml` anfordern und du musst die Berechtigung in `plugins/capabilities.toml` erteilen, auch bei `require-trusted-plugins=false` oder einem vertrauenswürdigen Plugin. Ersetze `oretools` durch die Plugin-ID.

```toml
[plugins.oretools]
grant = ["ore_settings"]
```

Steht die Berechtigung auch unter `deny`, wird sie verweigert. Starte den Server neu, damit die Freigabe gilt. Im Log stehen die Plugin-ID und die alten und neuen Werte oder ein Schreibfehler. Gespeicherte Änderungen gelten ab dem nächsten Start. Die Datei `calcite.properties` muss vorhanden, beschreibbar und in UTF-8 kodiert sein. Sie darf höchstens 256 KiB groß sein. Definiere jeden zu ändernden Schlüssel genau einmal und in einer einzigen Zeile.

## Schutz vor dem Ermitteln des Seeds {#seed-cracking}

Der Seed einer Welt bestimmt, wo sich Erze, Bauwerke und Beute befinden. Wer den Seed kennt oder aus den Daten seines Spielclients ableitet, kann die ganze Welt offline kartieren und direkt zu Diamanten, Festungen und antiken Städten gehen. Da Calcite quelloffen ist, ist auch bekannt, wie aus einem Seed eine Welt entsteht.

Mit `seed-protection=true` in `calcite.properties` verwendet Calcite für die Platzierung von Erzen einschließlich großer Eisen- und Kupferadern, weiteren Landschaftsmerkmalen, Bauwerken sowie deren Räumen und Schätzen einen geheimen Schlüssel anstelle des Seeds. Das gilt auch für zufällige Beute ohne eigenen Seed, etwa Belohnungen aus Tresoren, Angelfänge und fallengelassene Gegenstände. Gelände, Biome und Höhlen richten sich weiterhin nach dem Seed. Für Spieler sieht die Welt also genauso aus und spielt sich wie gewohnt. Ein bekannter oder ermittelter Seed verrät dann zwar die Lage der Hügel, aber keine wertvollen Fundorte. Gegen Xray hilft diese Einstellung nicht.

- Beim ersten Start mit aktiviertem Schutz erzeugt der Server den Schlüssel und speichert ihn sofort im Weltordner unter `data/calcite/worldgen_secret.dat`. Er sendet ihn nie an Spieler, schreibt ihn nie ins Log und zeigt ihn nirgends an. Sichere die Datei zusammen mit der Welt. Entferne sie aus Kopien der Welt, die du weitergibst. Mit dem Schlüssel kann jeder die Platzierung wieder berechnen.
- Der Schutz gilt nur für Chunks, die bei aktivierter Einstellung entstehen. In einer bereits bespielten Welt bleiben vorhandene Chunks unverändert. An der Grenze zwischen alten und neuen Chunks können wie bei jedem Seed-Wechsel Erzadern oder Bäume abgeschnitten sein. `/locate` und Enderaugen finden nur Bauwerke, die mit dem Schlüssel platziert wurden. Ein zuvor generiertes Dorf in bereits erkundetem Gelände lässt sich so beispielsweise nicht mehr finden.
- Schaltest du den Schutz aus, richten sich neue Chunks wieder nach dem Seed. Schaltest du ihn wieder ein, verwendet der Server denselben Schlüssel weiter.
- Geht die Schlüsseldatei verloren, erstellt der Server beim nächsten Start mit aktiviertem Schutz einen neuen Schlüssel. Die Platzierung in neuen Chunks passt dann nicht mehr zu den alten. Ist die Datei vorhanden, aber unlesbar, startet der Server nicht. Er fordert dich auf, eine Sicherung der Datei wiederherzustellen oder die Datei zu entfernen.
- Die Welt bleibt eine ganz normale Minecraft-Welt. Vanilla kann sie öffnen, ignoriert die Schlüsseldatei und generiert neue Chunks anhand des Seeds.
- `/seed` zeigt Operatoren weiterhin den Seed an.
- Der Schutz kostet nur bei der Generierung wenige Mikrosekunden pro Chunk.

## Große TNT-Explosionen {#big-tnt-explosions}

Wenn Tausende TNT-Blöcke gleichzeitig explodieren, berechnet Vanilla jede Explosion in dem Tick, in dem sie ansteht. Bis alle Explosionen berechnet sind, steht der Server still. Mit `tnt-max-tick-time=20` in `calcite.properties` läuft der Server weiter. Sobald ein Tick 20 Millisekunden gedauert hat, wartet das übrige TNT bis zum nächsten Tick.

- Alles TNT explodiert weiterhin und Explosionen schleudern auch wartendes TNT weg. Bis zur letzten Explosion dauert es länger. Spieler sehen wartendes TNT in der Luft schweben.
- Jeder TNT-Block wartet gleich viele Ticks. Für TNT stehen in jedem Tick mindestens 5 Millisekunden zur Verfügung.
- Nach dem TNT folgt der Rest des Ticks. Ein Tick dauert daher länger als der eingestellte Wert. Für die meisten Server eignet sich deshalb 20 besser als 50.
- Solange die Zeit für das gesamte TNT reicht, explodiert es im selben Tick wie bei Vanilla. Andernfalls kann eine TNT-Kanone ihr Ziel verfehlen. Wenn dir die Genauigkeit wichtiger ist als die Vermeidung von Lag, lass die Einstellung deaktiviert.

Die Einstellung ist standardmäßig deaktiviert und hat keine Wirkung, solange der Server seine Eingaben aufzeichnet.

## Lag-Maschinen {#lag-machines}

Manche Maschinen sollen einen Server absichtlich ausbremsen, bei manchen Farmen passiert es aus Versehen. Zwei Einstellungen in `calcite.properties` begrenzen, wofür Vanilla keine Grenze hat. Beide sind standardmäßig deaktiviert.

| Einstellung | Standard | Wirkung |
| --- | --- | --- |
| `vehicle-crowd-limit` | `0` | Wie viele andere Loren und Boote jedes Fahrzeug pro Tick wegschiebt. In Vanilla schiebt in einem Haufen jedes alle anderen, sodass doppelt so viele viermal so lange brauchen. Für die meisten Server eignet sich `24`. `0` hebt das Limit auf |
| `falling-block-limit` | `0` | Wie viele Blöcke wie Sand, Kies und Ambosse in einer Dimension gleichzeitig fallen können. Weitere bleiben, wo sie sind, bis andere gelandet sind. Für die meisten Server eignet sich `5000`. `0` hebt das Limit auf |

- Mit `vehicle-crowd-limit` bewegen sich Loren und Boote über dem Limit in diesem Tick durcheinander hindurch. Kleinere Ansammlungen verhalten sich wie in Vanilla.
- Mit `falling-block-limit` fällt der gesamte Sand weiterhin, nur später. Bis zum Limit fallen Blöcke wie in Vanilla. Fällt ein Stalaktit, während das Limit erreicht ist, kann er in Stücke zerbrechen, und jedes lässt einen Gegenstand fallen.

## Multithreading {#multithreading}

Eigene Threads generieren, beleuchten, laden und speichern Chunks und kodieren und komprimieren Pakete. Ab drei Prozessoren verteilt der Server außerdem einen Teil jedes Ticks auf mehrere Threads, wenn die Spieler in einer Dimension weit voneinander entfernt sind, etwa 30 Chunks oder mehr. Das betrifft das natürliche Spawnen, zufällige Ticks wie das Wachsen von Feldfrüchten sowie Regen und Schnee. Entitäten laufen in jedem Fall auf einem Thread. Solange alle am selben Ort sind, ändert sich also nichts.

Mobs spawnen und Feldfrüchte wachsen dann nach den Regeln und in den Raten von Vanilla, aber nicht genau an den Stellen, die Vanilla wählen würde.

Um das auszuschalten, setze `parallel-regions=false` in `calcite.properties` und starte den Server neu. Der Standardwert `auto` richtet sich danach, wie viele Prozessoren der Server nutzen darf. Mit `true` ist die Funktion auch bei einem oder zwei Prozessoren aktiv. Beim Start schreibt der Server `Parallele Regionen: an` oder `Parallele Regionen: aus` ins Log.

## Sprache {#language}

Die eigenen Befehle von Calcite, Hinweise im Spiel (Meldungen über der Schnellzugriffsleiste bei Neustarts und Abstürzen, Gründe für einen erneuten Beitritt oder ein Upgrade sowie Fortschrittsmeldungen zur Vorgenerierung), die Konsole im Calcite-Stil und die Serverlogs sind in folgenden Sprachen verfügbar: Englisch (`en`), vereinfachtes Chinesisch (`zh`), Japanisch (`ja`), Spanisch (`es`), brasilianisches Portugiesisch (`pt`), Norwegisch Bokmål (`nb`), Schwedisch (`sv`), Deutsch (`de`) und Polnisch (`pl`).

In `calcite.properties` ist `language=auto` voreingestellt.

- Im Spiel sieht jeder Spieler die Calcite-Meldungen in der Sprache seines Minecraft-Clients. Unterstützt Calcite diese Sprache noch nicht, erscheinen die Meldungen auf Englisch.
- Interaktive Terminals erkennen die Systemsprache anhand von `LC_ALL`, `LC_MESSAGES` und `LANG`. Die Ausgabe für Pipes, Hosting-Panels und `logs/latest.log` bleibt mit Vanilla kompatibel.
- Mit `language=zh`, `ja`, `es`, `pt`, `nb`, `sv`, `de`, `pl` oder `en` legst du die Serversprache ausdrücklich fest. Du kannst auch Sprachcodes wie `zh-CN`, `pt-BR`, `nb-NO` und `sv-SE` verwenden.
- Operatoren und die Konsole können die Sprache im laufenden Betrieb mit `/language [auto|en|zh|ja|es|pt|nb|sv|de|pl]` wechseln.
- Eigene Neustart- oder Absturzmeldungen aus `calcite.properties` übernimmt Calcite unverändert und übersetzt sie nicht.

## Heartbeat {#heartbeat}

Um aktive Calcite-Server zu zählen, ohne Messdaten zu sammeln, sendet jeder Server 3 Minuten nach dem Start und danach einmal pro Stunde eine kleine HTTPS-POST-Anfrage an `https://calcitemc.com/api/heartbeat`. Die Anfrage enthält als Nutzdaten nur eine zufällige UUID, die für jede Installation separat erzeugt und unter `cache/heartbeat-id` gespeichert wird:

```json
{"id":"123e4567-e89b-42d3-a456-426614174000"}
```

Weitere Daten werden nicht gesendet. Dazu gehören Angaben zu Betriebssystem und Hardware, Spielerzahl und Spielernamen, Weltname, MOTD, Port und Adresse. Der Empfänger hat die HTTP-Zugriffsprotokollierung deaktiviert, entfernt Header mit weitergeleiteten IP-Adressen und speichert nur `(id, last_seen)`. So zählt er jeden Server, der innerhalb von 90 Minuten aktiv war, nur einmal. Außerdem speichert er den Höchststand jedes Tages. Die [Startseite](https://calcitemc.com/de) zeigt beide Zahlen.

Der Heartbeat läuft mit kurzen Zeitlimits auf einem Hintergrundthread. Ist der Server offline, bleibt ein Fehlschlag ohne Meldung. Bei `--replay` und in der Testumgebung ist der Heartbeat immer deaktiviert. Um ihn ganz abzuschalten, setze `heartbeat=false` in `calcite.properties`.

## Updates und Upgrades {#updates-and-upgrades}

Calcite unterscheidet zwischen Updates innerhalb derselben Minecraft-Version und Upgrades auf eine neuere Minecraft-Version.

- `update` lädt den neuesten Nightly-Build für deine aktuelle Minecraft-Version herunter, oder die neueste stabile Version, wenn der Server diesen folgt, und prüft die SHA-256-Prüfsumme direkt anhand von `https://github.com/ellipog/calcite/releases/download/<tag>/SHA256SUMS`. Die bisherige Programmdatei und die dazugehörige Wasmtime-Bibliothek sichert Calcite im selben Ordner als `calcite.prev` und `libwasmtime.so.prev` (unter Windows `wasmtime.dll.prev` und `calcite.pdb.prev`, unter macOS `libwasmtime.dylib.prev`). Dann ersetzt es beide Dateien zusammen. Unter Linux und macOS folgt ein Hot Restart, bei dem die Spieler verbunden bleiben. Windows benennt die laufende `.exe` um und startet den Server regulär neu. Enthält der Build keine Wasmtime-Bibliothek, wie bei den Builds für 26.3, bleibt die Bibliothek neben dem Serverprogramm unverändert. Mit `update check` prüfst du die Verfügbarkeit, mit `update <tag>` installierst du einen bestimmten Build, etwa mit `update 1.0.0`, und mit `update rollback` stellst du die vorherige Programmdatei und Bibliothek wieder her. Wurde ein Update abgebrochen und rückgängig gemacht, laufen bereits wieder die alten Dateien. Dann meldet `update rollback`, dass es kein Update zum Zurücksetzen gibt, und lässt die Dateien unverändert. Waren an der letzten Änderung Plugins beteiligt, stellt `update rollback` beim Neustart auch `plugins/` und `plugins-data/` wieder her. Betraf sie nur Plugins, bleibt die Programmdatei unverändert (siehe [Plugins bei Upgrades und Rollbacks](../hosting.md#plugins-across-upgrades-and-rollbacks)). `update --plugins` aktualisiert auch die installierten Plugins. Zuerst prüft der Befehl das in `calcite.properties` festgelegte Verzeichnis (siehe [Das Plugin-Verzeichnis](#the-plugin-directory)). Schlägt die Prüfung fehl, bricht das Update ab.
- `update channel` zeigt, ob der Server Nightly-Builds oder stabilen Versionen folgt. Mit `update channel release` und `update channel nightly` wechselst du. Die Befehle ändern `update-channel` in `calcite.properties`. Der Standardwert `auto` bedeutet Nightly-Builds auf einem Nightly-Build und stabile Versionen auf einer stabilen Version. Der Wechsel allein installiert nichts. Läuft auf dem Server ein Nightly-Build mit Änderungen, die der neuesten stabilen Version fehlen, meldet `update` das und installiert nichts, außer du fügst `--force` hinzu ([Nightly-Builds und stabile Versionen](start.md#nightlies-and-stable-releases)).
- `upgrade` (oder `upgrade <version>`) wechselt zu einer neueren Minecraft-Version. Ein Wechsel zu einer älteren Version ist ausgeschlossen. Vor der ersten Sicherung oder dem ersten Download prüft Calcite für jedes Plugin in `plugins/`, ob die Hauptversion der Plugin-API aus `api_version` sowie fest vorgegebene Werte für `mc_version` und `protocol` zur Zielversion passen. Calcite listet alle inkompatiblen Plugins mit Begründung auf. Für jedes Plugin, das sich wegen einer unbekannten Plugin-API-Version oder Protokollnummer der Zielversion nicht prüfen lässt, erscheint eine eigene Zeile. Danach bricht das Upgrade ab. Bei älteren Releases, für die `releases.json` noch keine Protokollnummer enthält, verhindert ein Plugin mit festem `protocol` daher immer das Upgrade. Mit `upgrade <version> --force` kannst du trotzdem fortfahren. `--no-plugins` überspringt die Prüfung nicht. Laufen Plugins als WASM, lädt Calcite anschließend das Release herunter und prüft, ob sich alle mit dessen Wasmtime-Bibliothek kompilieren lassen. Schlägt das bei einem Plugin fehl, bricht das Upgrade auch mit `--force` ab. Standardmäßig sichert Calcite danach den Weltordner unter `backups/pre-upgrade-<from>-<timestamp>/` und bei vorhandenen Plugins auch `plugins/` und `plugins-data/` unter `backups/pre-upgrade-<from>-<timestamp>-plugins/`. Mit `--no-backup` entfallen beide Sicherungen. Anschließend trennt Calcite die Spielerverbindungen mit einem Hinweis auf die neue Version und startet das neue Serverprogramm. Ein Upgrade aktualisiert derzeit keine Plugins. Mit `upgrade check` listest du neuere Minecraft-Versionen auf.

Ein Legacy-Build für x86-64-v2 (siehe [Nightly-Build herunterladen](start.md#download-a-nightly)) wechselt bei Updates und Upgrades nur zu anderen Legacy-Builds. Fehlt für das gewünschte Release ein Legacy-Archiv, brechen `update` und `upgrade` mit einer Meldung ab, bevor sie etwas sichern oder herunterladen. Sie installieren niemals den Standard-Build für x86-64-v3, der AVX2 benötigt.

Calcite ruft die Liste der Releases über `https://calcitemc.com/api/releases.json` ab. So umgehen Server mit gemeinsam genutzter Hosting-IP das Anfragelimit der GitHub-API. Alle Archive und Prüfsummen lädt Calcite direkt von GitHub Releases herunter.

Nur `upgrade` wechselt zu einer neueren Minecraft-Version. Mit zwei Einstellungen in `calcite.properties` kannst du `update` automatisch ausführen lassen.

- Für `auto-update` ist `check` voreingestellt. Damit erscheint in der Konsole ein Hinweis, wenn ein neuerer Build verfügbar ist. `apply` installiert ihn und `off` deaktiviert beides. Die erste Prüfung erfolgt 15 Sekunden nach dem Start, danach alle 6 Stunden. Ist die Umgebungsvariable `CI` oder `GITHUB_ACTIONS` gesetzt, sind automatische Updates deaktiviert.
- Für `auto-update-when` ist `anytime` voreingestellt. Mit `empty` wartet `apply`, bis niemand mehr online ist.

Über RCON benötigen `update` und `upgrade` die Einstellung `restart-into-from-rcon=true`. Für `update check`, `upgrade check` und `update channel` ohne weitere Angabe ist sie nicht erforderlich.

## Plugins {#plugins}

Plugins können ausgewählten Spielern virtuelle HUD-Elemente anzeigen, ohne die Anzeigetafel der Welt zu verändern.

Mit der Standardeinstellung `plugin-reload-registry-policy=refuse` erfordern Änderungen an synchronisierten Registries einen Neustart mit `/restart`. Mit `reconfigure` kannst du Einträge hinzufügen und [kompatible Änderungen an Gegenständen](../plugins/registries.md#items-on-vanilla-clients) vornehmen, ohne die Verbindung zu den Spielern zu trennen. Bestehende IDs, Wertebereiche für Blockzustände und Handles bleiben unverändert. Das Plugin kann auch eigene Gegenstände ersetzen, stilllegen oder wiederherstellen, wenn sie auf Vanilla-Gegenständen basieren. Andere Änderungen an bestehenden Einträgen außer den eigenen Rezepten sowie Änderungen an Netzwerk-Hooks erfordern weiterhin `/restart`. Während einer Aufzeichnung oder Wiedergabe lehnt der Server das Neuladen ab.

Mit `reconfigure` kann ein Plugin bei `/plugin reload` eigene [Rezepte](../plugins/registries.md#recipes) hinzufügen, ändern oder entfernen. Ändern sich nur Rezepte, spielen die Spieler ohne erneute Clientkonfiguration weiter.

Exportiert ein Plugin Dienste, prüft Calcite beim [Neuladen im laufenden Betrieb](../plugins/reloading.md#services) auch, ob die neue Version die Handles beibehalten kann, die andere Plugins für ihre Aufrufe verwenden.

Mit `/plugin install <id>` installierst du ein Plugin aus dem Store (siehe [Plugins installieren](installing-plugins.md)). Für eine manuelle Installation legst du das Plugin im Ordner `plugins/` neben `server.properties` ab.

| Datei oder Ordner | So lädt Calcite das Plugin |
| --- | --- |
| `name.calcite` | ZIP-Archiv mit `plugin.toml` und einem oder mehreren Builds in Form von `plugin.wasm`, nativen Bibliotheken unter `native/` oder Quellcode unter `src/`. `data/` und `assets/` sind optional |
| `name.wasm` | Einzelnes WASM-Modul mit optionalem Manifest `name.toml` im selben Ordner |
| `name.so`, `name.dll`, `name.dylib` | Native Bibliothek. Falls vorhanden, liegt das Manifest `plugin.toml` unter dem Namen `name.toml` daneben |
| Ordner mit `plugin.toml` und `calx.toml` | Vertrauenswürdiger Quellcode. Wenn `compile-source-plugins` aktiviert ist oder der Server mit `--dev` läuft, kompiliert Calcite ihn und speichert den Build in `cache/plugins/` zwischen |

Wähle für ein WASM-Plugin **genau eine Installationsart**. Lege entweder `plugins/hello.calcite` als ZIP-Archiv ab, dessen oberste Ebene nur `plugin.toml` und `plugin.wasm` enthält, oder lege `plugins/hello.wasm` und `plugins/hello.toml` nebeneinander ab.

Steht ein Plugin nicht in `trusted-plugins`, führt Calcite standardmäßig dessen `plugin.wasm` aus, sofern vorhanden, andernfalls den passenden nativen Build. Bei einem eingetragenen Plugin bevorzugt Calcite den nativen Build für das Betriebssystem und die CPU des Servers (etwa `native/linux-x64.so`). Fehlt ein passender nativer Build, verwendet Calcite `plugin.wasm`, sofern vorhanden.

Mit `require-trusted-plugins=true` aktivierst du den strikten Modus. Calcite lehnt vorkompilierte native Bibliotheken nicht eingetragener Plugins ab, verlangt für erweiterte Fähigkeiten ausdrückliche Freigaben in `plugins/capabilities.toml` und lädt mitgelieferte `data/`-Pakete nur von vertrauenswürdigen nativen Plugins. In diesem Modus lehnt Calcite ein nicht eingetragenes Plugin-Paket mit passendem nativen Build selbst dann ab, wenn es `plugin.wasm` enthält. Eine Ausnahme gilt, wenn `wasm-plugins` die Ausführung als WASM vorgibt.

Um die `plugin.wasm` eines Plugins auszuführen, trage seine ID in `wasm-plugins` ein. Trenne mehrere IDs durch Kommas. Das Plugin läuft dann auch als WASM, wenn ein nativer Build vorhanden ist oder das Plugin nicht in `trusted-plugins` steht. Fehlt bei einem ausdrücklich eingetragenen Plugin die Datei `plugin.wasm`, lädt Calcite es nicht. `wasm-plugins=*` wählt WASM für alle Plugins mit einer `plugin.wasm`. Plugins ohne diese Datei lädt Calcite wie ohne die Einstellung und warnt bei nativer Ausführung einmal in der Konsole. Du kannst `*` mit IDs kombinieren. Ein ausdrücklich genanntes Plugin ohne `plugin.wasm` wird weiterhin abgelehnt.

Ein Plugin behält seine Fähigkeiten, wenn du WASM erzwingst. Bei `require-trusted-plugins=true` erhält ein vertrauenswürdiges Plugin wie bei nativer Ausführung alle angeforderten Fähigkeiten außer `session_op`, `action_audit`, `udp_listen`, `tcp_listen`, `mine_from_origin`, `mining_observer`, `visibility_control`, `reserved_loot`, `ore_settings`, `pause_hold`, `mine_as_player` und `protect_mining`. Auch diese Fähigkeiten funktionieren unter WASM. Das mitgelieferte `data/`-Paket wird nicht geladen, weil nur native Plugins ein solches `data/`-Paket laden können. Bei der Ausführung gibt es weitere Unterschiede.

- `usize` und `isize` sind 32 statt 64 Bit breit.
- `plugin-heap-mb` begrenzt den Speicher jeder einzelnen Instanz statt den eines einzelnen Aufrufs. Dieser Speicher bleibt zwischen Aufrufen erhalten und schrumpft nie. Alle Aufrufe verwenden dieselbe Instanz. Ein Gelände-Plugin kann für die Phasen der Weltgenerierung bis zu 16 weitere Instanzen haben.
- Überschreitet ein Aufruf sein Zeitbudget, bricht Calcite ihn etwa 1 ms nach Ablauf an der aktuellen Stelle ab (unter Windows nach 16 ms). Einen nativen Aufruf bricht Calcite nur ab, wenn sein Ausführungskontingent („Fuel“) erschöpft ist und der Build diese Begrenzung unterstützt. Eine verspätete Rückkehr zählt als Fehler.
- Nach einer Panic, einem Trap oder einem Abbruch wegen Zeitüberschreitung läuft der nächste Aufruf in einer neuen Instanz. Dabei gehen alle Daten im eigenen Speicher des Plugins verloren. Was der Server für das Plugin verwaltet, etwa Daten und Aufgaben, bleibt erhalten. Ein Plugin, das `hold_tick` anfordert, etwa ein aus Java konvertiertes, wird am Ende des Ticks von vorn gestartet und verliert, was es nicht gespeichert hatte.

Bei einer Wiedergabe laufen die Plugins aus `plugins/` mit der aktuellen `calcite.properties`, unabhängig von der Konfiguration bei der Aufzeichnung. Bei einer abweichenden Einstellung für `wasm-plugins` stimmt das Ergebnis nur dann überein, wenn sich beide Builds gleich verhalten.

Wasmtime ist eine dynamische Bibliothek, die vom Plugin-Manifest unabhängig ist. Beim Laden des ersten WASM-Plugins prüft der Server zunächst die unter `CALCITE_WASMTIME` angegebene Datei. Danach sucht er neben dem Serverprogramm nach `libwasmtime.so`, `wasmtime.dll` oder `libwasmtime.dylib`. Er lädt Wasmtime nicht automatisch herunter.

Die Einträge eines Plugin-Pakets müssen eindeutige Namen haben. Das Paket darf sowohl auf dem Datenträger als auch entpackt höchstens 512 MiB groß sein. Pro entpacktem Eintrag gilt ein Limit von 128 MiB, für `plugin.wasm` von 256 MiB und für `plugin.toml` von 1 MiB. Ein natives Plugin darf pro Aufruf höchstens 128 Zeilen und 64 KiB ins Log schreiben. Zeilenumbrüche innerhalb von Meldungen zählen mit.

Beim Start liest der Server die Plugins parallel ein und lädt sie in der Reihenfolge, die ihre Abhängigkeiten vorgeben. In der Konsole siehst du, wie lange jedes Plugin dafür gebraucht hat. Löst ein Aufruf eine Panic aus oder überschreitet er `plugin-tick-budget-ms`, bricht der Server den Aufruf ab, läuft selbst weiter und legt einen Bericht unter `crash-reports/plugin-<time>-<id>.txt` ab. Nach `plugin-fault-limit` solchen Fehlern innerhalb von `plugin-fault-window-seconds` deaktiviert er das Plugin und benachrichtigt die Operatoren im Chat. Mit `plugin-fault-limit=0` deaktiviert er kein Plugin. Über `fault-limit` in `plugins/capabilities.toml` legst du die Grenze für ein einzelnes Plugin fest ([Fehler](../plugins/capabilities-and-budgets.md#faults)). Wird der Berechtigungsanbieter deaktiviert, behalten nur Operatoren der Stufe 4 die sonst verfügbaren Plugin-Rechte, bis er wieder geladen wird oder ein anderes Plugin übernimmt. Mit `plugin-permission-fallback=true` gilt der Standardwert jeder Berechtigung. Dadurch können Spieler zuvor verweigerte Rechte erhalten. Dasselbe gilt, wenn `permissions` in `plugins/overrides.toml` eine gültige Plugin-ID nennt, aber kein Plugin die Rechteverwaltung übernimmt. Trifft das beim Start zu, schreibt Calcite eine Warnung ins Log. Starte den Server nach der Korrektur der Zuordnung neu. Calcite prüft die Zuordnung beim Start und wenn ein Plugin beim Neuladen diese Aufgabe übernimmt, behält oder abgibt.

Für das Zeitbudget zählt die CPU-Zeit, die Plugin-Aufrufe auf ihrem Thread verbrauchen. Zeit, die das System etwa bei Überlastung oder beim Auslagern von Speicher mit anderen Aufgaben verbringt, geht nicht zulasten des Plugins. Überschreitet die tatsächlich verstrichene Zeit das Vierfache des Budgets, mindestens aber die Wartezeit-Grenze, gilt das Budget unabhängig von der CPU-Zeit als überschritten. Die Wartezeit-Grenze ist `plugin-call-wait-ms` in `calcite.properties` (standardmäßig 1000 ms, 50 bis 10000), und `wait-ms` unter `[plugins.<id>]` in `plugins/capabilities.toml` legt sie für ein einzelnes Plugin fest. Plugins, die den Tick aufhalten dürfen, und Live-Instanzen behalten ihre längere Grenze. So erfasst Calcite auch Aufrufe, die schlafen oder auf eine Sperre oder Ein- und Ausgabe warten. Unter Linux und Windows wird die Zeit abgezogen, in der das System dem Thread keine CPU-Zeit zugeteilt hat, etwa weil alle Prozessoren ausgelastet waren oder das CPU-Limit eines Containers erreicht war. Unter Windows zählt diese Zeit mit, wenn der Thread ungefähr zeitgleich auch geschlafen oder auf etwas gewartet hat. Unter macOS zählt sie immer mit. In diesen Fällen meldet das Betriebssystem die Dauer der Verzögerung nicht. Bricht der Server einen Aufruf vor Ablauf des Plugin-Budgets ab, um seinen eigenen Tick rechtzeitig abzuschließen, verwirft er die Auswirkungen des Aufrufs, ohne einen Fehler zu zählen. `plugin-worldgen-budget-ms` (Standardwert 500) legt das Budget für jede Generierungsphase pro Chunk fest, den ein Plugin erzeugt.

`plugin-terrain-tickets` begrenzt die Gesamtzahl der wartenden und aktiven [Geländeanfragen](../plugins/api/world.md#terrain_request) aller Plugins. Der Standardwert ist 16, das Minimum 1. Jedes Ticket wartet bis zu 100 Ticks, bis sein Chunk vollständig geladen ist. Danach bestimmt `plugin-terrain-ready-ticks` (Standardwert 100, Minimum 1), wie lange das Ticket aktiv bleibt. Werte bis einschließlich 100 begrenzen die Restlaufzeit, ohne sie zu verlängern. Werte über 100 halten den fertigen Chunk für die angegebene Zahl von Ticks geladen. Kurze Laufzeiten eignen sich für die Generierung im Hintergrund. Allerdings kann der Server den Chunk dann entladen, bevor ein Plugin ihn liest. Erhöhst du einen der beiden Werte, können mehr Chunks gleichzeitig geladen bleiben oder generiert werden. Dadurch können Speicherbedarf und Weltgröße steigen.

Standardmäßig (`require-trusted-plugins=false`) erteilt Calcite die bekannten Berechtigungen aus `plugin.toml` mit Ausnahme von `ore_settings`, `pause_hold` und den Einträgen unter `deny`. Calcite protokolliert beim Start, welche erweiterten Berechtigungen erteilt wurden. Bei `require-trusted-plugins=true` gibst du erweiterte Fähigkeiten in `plugins/capabilities.toml` frei. Dort kannst du auch Fähigkeiten entziehen oder einem Plugin eigene Budgets zuweisen. Ist die Datei vorhanden, lässt sich aber nicht lesen oder auswerten, lädt der Server keine Plugins, bis du den Fehler behoben hast.

```toml
[plugins.homes]
grant = ["console"]
deny = ["files"]
tick-budget-ms = 20
heap-mb = 512
```

Ein Plugin, das Dienste anbietet, läuft innerhalb der Aufrufe anderer Plugins. Jedes Plugin kann seine Dienste aufrufen. Für jeden Dienstaufruf gilt der kleinere von zwei Werten als Grenze, das Tick-Budget des Dienstes oder das Restbudget des Aufrufers abzüglich 1 ms. An dieser Grenze leitet der Server den Abbruch ein und rechnet dem Aufrufer höchstens diese Zeit an. Überschreitet die CPU-Zeit des Dienstes die Grenze um mehr als 2 ms (bei einem WebAssembly-Dienst unter Windows um 18 ms), zählt der Fehler für den Dienst statt für den Aufrufer. Dasselbe gilt, wenn die tatsächlich verstrichene Zeit mehr als das Vierfache der Grenze und mindestens die Wartezeit-Grenze beträgt. In diese Zeit fließen auch weitere Dienste ein, die der Dienst selbst aufruft. Das Zeitlimit ist höchstens so groß wie der verbleibende Teil der Wandzeit-Grenze des Aufrufers (das Vierfache seines Tick-Budgets oder die Wartezeit-Grenze, je nachdem, welches größer ist). Davon geht auch die verstrichene Zeit früherer Dienstaufrufe ab. Das Limit liegt jedoch mindestens 2 ms über der Grenze des Dienstes. Hat der Aufrufer keine Zeit mehr übrig, lehnt der Server weitere Dienstaufrufe ab. Der Tick wartet, bis der Dienst tatsächlich endet. Bei WebAssembly dauert das etwa 1 ms über die Grenze hinaus, unter Windows bis zu 16 ms, weil der Systemtimer dort in Schritten von 15,6 ms läuft. Ein nativer Dienst endet, wenn sein Fuel aufgebraucht ist. Je langsamer der Code sein Fuel verbraucht, desto später endet er. Ein Dienst, der die Grenze so weit überschreitet, dass ein Fehler zählt, etwa ein schlafender nativer Dienst, verzögert jeden betroffenen Tick, bis ihn die Fehler deaktivieren. Standardmäßig geschieht das nach 5 Fehlern in einer Minute.

Bereits beim Öffnen einer vorkompilierten nativen Bibliothek kann Code laufen, bevor Calcite ihn prüfen kann. Nativer Code läuft ohne Sandbox im Serverprozess, auch bei nicht eingetragenen Plugins. Calcite warnt beim Laden einer nicht eingetragenen nativen Bibliothek und protokolliert alle erweiterten Fähigkeiten, die es bei `require-trusted-plugins=false` automatisch gewährt. Trage eine ID nur dann in `trusted-plugins` ein, wenn du der Programmdatei vertraust. Im strikten Modus (`require-trusted-plugins=true`) erhalten nicht eingetragene Plugins nur die 9 auf Anfrage verfügbaren Fähigkeiten und ausdrückliche Freigaben aus `plugins/capabilities.toml`. Eingetragene Plugins erhalten alle angeforderten Fähigkeiten außer `session_op`, `action_audit`, `udp_listen`, `tcp_listen`, `mine_from_origin`, `mining_observer`, `visibility_control`, `reserved_loot`, `ore_settings`, `pause_hold`, `mine_as_player` und `protect_mining`. Diese musst du ausdrücklich in `plugins/capabilities.toml` freigeben.

Trage für die Entwicklung in `trusted-source-plugins` nur IDs von Plugins ein, deren Quellcode du vertraust. Trenne die IDs durch Kommas. Damit erlaubst du Builds mit `--safe-only`, ohne zusätzliche Host-Fähigkeiten zu gewähren oder vorkompilierte Bibliotheken zuzulassen. Der Code läuft dabei ohne Sandbox. Schon ein Hilfsmodul kann Dateien schreiben oder den Server stoppen. Quellcode mit `unsafe`, `extern`, C (`[c]`) oder zusätzlichen Abhängigkeiten erfordert stattdessen einen Eintrag in `trusted-plugins`.

Plugins gelten weder durch `--dev` noch durch `compile-source-plugins` automatisch als vertrauenswürdig. Calcite prüft den Vertrauensstatus bei Ordnern, mitgeliefertem Quellcode und zwischengespeicherten Builds. Bibliotheken im Cache gleicht Calcite mit dem Build-Protokoll ab. Sorge dafür, dass nur der Server `plugins/` und `cache/plugins/` verwaltet. In `cache/plugins/compiled/` liegt der kompilierte Code von WebAssembly-Plugins, damit sie nicht bei jedem Start neu kompiliert werden. Der Ordner braucht bis zu dreimal so viel Platz wie ihre `.wasm`-Dateien und kann gelöscht werden, solange der Server gestoppt ist. Bringt ein Plugin den Server zum Absturz, bleibt es in Quarantäne, bis du es mit `quarantine release <id>` freigibst.

[Kameras und Weltgrenzen](../plugins/virtual-objects.md#camera-and-border) gelten pro Spieler. [Geräusche und Partikel](../plugins/worlds-and-blocks.md) können an einen einzelnen Spieler oder an Spieler in der Nähe gerichtet sein.

### Ressourcenpakete für Plugins {#plugin-resource-packs}

Plugins können Spielern auf zwei Wegen Ressourcenpakete bereitstellen. In beiden Fällen laden die Spieler die Pakete über den Spielport herunter. Dafür musst du nichts einrichten.

**Das gemeinsame Paket aus den `assets/`-Ordnern der Plugins** bietet der Server jedem Spieler beim Beitritt getrennt vom eigenen `resource-pack` an. Spieler können es ablehnen. Calcite führt die Inhalte von `assets/` aus den Paketen oder Quellordnern aller aktivierten Plugins zusammen. Liefern zwei Plugins denselben Pfad, hat das zuletzt geladene Plugin Vorrang und Calcite vermerkt den Konflikt im Log. Nach dem Neuladen eines Plugins oder einem Hot Restart erhalten bereits verbundene Spieler nur dann ein neues Paket, wenn sich der Inhalt geändert hat. Der Vanilla-Befehl `/reload` erstellt das Paket nicht neu. Um auf das Paket zu verzichten, setze `plugin-resource-pack-assets` auf `false`.

**Pakete, die ein Plugin im laufenden Betrieb veröffentlicht**, erhalten die Spieler, denen das Plugin die Adresse mitteilt. Wenn du Plugins entwickelst, findest du mehr dazu unter [Ressourcenpakete](../plugins/resource-packs.md).

Calcite speichert von jedem Paket, das es über den Spielport ausliefert, eine Kopie in `cache/plugins/packs/`. Sobald das Paket ersetzt oder zurückgezogen wird, das zugehörige Plugin nicht mehr läuft oder der Server stoppt, löscht Calcite die Kopie. Beim Entfernen eines Plugins bleiben also keine Pakete zurück. Für diese Pakete gelten folgende Einstellungen in `calcite.properties`.

| Einstellung | Standardwert | Wirkung |
| --- | --- | --- |
| `plugin-resource-pack-assets` | `true` | Legt fest, ob der Server den Spielern das gemeinsame Paket aus den `assets/`-Ordnern der Plugins anbietet |
| `plugin-resource-pack-url` | leer | Gemeinsamer Anfang aller Paketadressen für den Fall, dass Spieler über die Beitrittsadresse keine Pakete herunterladen können. Anfragen unter diesem Pfad beantwortet der Server am Spielport oder, falls angegeben, an der Adresse aus `plugin-resource-pack-bind` |
| `plugin-resource-pack-bind` | leer | Eigene Adresse mit Port für die Pakete, etwa `127.0.0.1:8660`, an die ein Webserver oder Reverse-Proxy Anfragen weiterleitet. Setze auch `plugin-resource-pack-url` auf die für Spieler erreichbare Adresse. Der Proxy muss den Pfad der URL unverändert lassen |
| `plugin-resource-pack-downloads-per-address` | `16` | Anzahl der Pakete, die eine IP-Adresse gleichzeitig über den Spielport herunterladen darf. `0` hebt das Limit auf |

- **Velocity:** Die Spielclients verbinden sich mit dem Proxy, der keine Pakete ausliefern kann. Solange `plugin-resource-pack-url` fehlt, bietet der Server das Paket aus den `assets/`-Ordnern nicht an und Plugins erhalten keine Adresse für ihre eigenen Pakete. Gib eine Adresse an, über die dieser Server direkt erreichbar ist, etwa `http://203.0.113.5:25566/`, oder die Adresse eines Webservers, der Anfragen an ihn weiterleitet.
- **Tunnel und andere TCP-Proxys:** Leiten sie Verbindungen unverändert weiter, ist keine Einrichtung nötig. Erscheinen alle Spieler unter derselben IP-Adresse, erhöhe `plugin-resource-pack-downloads-per-address` oder setze den Wert auf `0`. Lassen sie nur Minecraft-Datenverkehr durch, schlagen Downloads fehl und du musst `plugin-resource-pack-url` festlegen.
- **Bandbreite:** Downloads und Spielbetrieb teilen sich die Serververbindung. Alle Downloads zusammen erhalten höchstens 80 MiB pro Sekunde. Höchstens 256 Downloads laufen gleichzeitig. Diese Grenzen schützen den Server vor Überlastung. Das Limit pro Adresse verhindert lediglich, dass ein einzelner Client alle Plätze belegt.
- **Neustarts:** Bei aktiviertem `crash-keep-players` läuft ein Download während eines Hot Restarts weiter. Andernfalls bricht er ab und der Spieler muss ihn erneut starten.
- **Zugriff:** Der Spielport liefert Pakete über unverschlüsseltes HTTP aus. Jeder, der die Adresse eines Pakets kennt, kann es herunterladen.

### Aus Java konvertierte Plugins {#plugins-converted-from-java}

Ein Plugin, das aus einem Java-Plugin für Paper entstanden ist, hat `follows = "paper"` in seiner `plugin.toml`. Das trägt der Konverter ein. Solange ein solches Plugin läuft, macht der Server Folgendes wie Paper:

| Was | Im Spiel | Wie bei Paper |
| --- | --- | --- |
| Was die anderen erfahren, wenn ein Spieler gekickt wird | Der Name ist anklickbar | Der Name ist einfacher Text |
| Der Name dessen, der im Chat schreibt | Der Name ist anklickbar | Der Name ist einfacher Text |
| Wann ein Spieler zum ersten Mal beigetreten ist und sich zuletzt angemeldet hat | Nicht gespeichert | In der Datei des Spielers gespeichert, in `bukkit` und `Paper` |
| Der Slot der Schnellzugriffsleiste, den ein Spieler nach Tod und Respawn hält | Der erste | Der zuvor gehaltene |
| Der Weg eines Spielers seit seinem letzten Schrittgeräusch, nach Tod und Respawn | Zählt ab null | Zählt weiter |
| Was der Client eines Spielers nach einem Respawn oder Weltwechsel mit dem Inventar erhält | Keine Attribute | Auch die Attribute des Spielers |
| Was ein Spieler beim Tod durch `keepInventory` behält, für Fortschritte über Gegenstände im Inventar | Gilt nach dem Respawn als neu | Gilt nicht als neu |
| Selektoren, Punktestände und Daten in einem Buch, wenn es geöffnet oder auf ein Lesepult gelegt wird | Sie werden eingesetzt, und das Buch wird als fertig markiert | Das Buch bleibt, wie es ist |
| Was `/time` und Schlafen in einer Welt ändern, der ein Plugin eine eigene Zeit gegeben hat | Die Zeit dieser Welt und die, die sich alle anderen Welten teilen | Nur die Zeit dieser Welt |
| Auf einem Spieler reiten | Das kann nichts | Ein Plugin kann einen Spieler oder eine Entität darauf setzen |
| Ein Monster, das ein solches Plugin im friedlichen Modus spawnt | Es lässt sich nicht spawnen | Es wird gespawnt und ist einen Tick später weg |
| Wo ein Spieler landet, wenn er absteigt | Plugins erfahren nichts davon | Plugins erfahren davon als Teleport und können ihn ablehnen oder einen anderen Ort wählen |
| Was ein Spieler zu einem Befehl erfährt, der sich nicht lesen lässt | Zwei Nachrichten | Eine Nachricht mit beiden Zeilen |
| Vorschläge zu einem Befehl, wenn es keine gibt | Eine leere Antwort | Keine Antwort |
| Ein Spieler, der tot ist und noch keinen Respawn hatte | Kann chatten und Befehle ausführen | Kann es nicht |
| Was zuerst in die Welt kommt, wenn ein Mob stirbt | Seine Gegenstände | Seine Erfahrung |
| Was zuerst kommt, wenn ein Spieler stirbt | Die Nachricht, dann seine Gegenstände | Seine Gegenstände, dann die Nachricht |
| Ein offenes Menü, wenn sein Spieler stirbt | Bleibt offen, bis der Körper eine Sekunde später verschwindet | Schließt sofort, und was am Mauszeiger oder im Handwerksfeld ist, wird geworfen |
| Der Schaden eines geworfenen Dreizacks, der einen eigenen Wert `damage` gespeichert hat | 8, vor Verzauberungen | Der gespeicherte Wert, vor Verzauberungen |
| Wer die Rechte bekommt, wenn `/op` jemanden nennt, der noch nie da war, auf einem Server ohne Kontoprüfung | Wer diesen Namen in Kleinbuchstaben hat | Wer den Namen genau so geschrieben hat |
| Wo andere hören, dass ein Block platziert wird | Beim neuen Block | Beim angeklickten Block |
| Die UUID einer neuen Welt, die ein solches Plugin anlegt | Für eine Welt dieses Namens immer dieselbe | Eine zufällige, die im Ordner der Welt gespeichert wird |
| Eine Kopie des Ordners einer offenen Welt, die noch deren UUID hat | Ein Plugin kann sie öffnen | Sie wird nicht geöffnet, und die Konsole nennt den Grund |
| Was ein Plugin einem Spieler in die Hand legt oder daraus nimmt, wenn ein Block gleich abgebaut wird | Ändert sich erst nach dem Abbau | Ändert sich vorher: Danach richtet sich, was der Block fallen lässt, und dieser Gegenstand nutzt sich ab |
| Was ein Plugin ins Inventar eines Spielers legt, während einer seiner Gegenstände abgenutzt oder repariert wird | Es kann dann nichts hineinlegen | Es liegt dort, bevor der Gegenstand abgenutzt oder repariert wird |
| Was ein geworfener Gegenstand, ein Feuerball, ein Shulker-Geschoss oder eine Rakete an einem Block bewirkt, wenn ein solches Plugin den Treffer abbricht | Verschwindet wirkungslos, eine Rakete fliegt weiter | Wirkt wie immer, nur der Block bleibt unberührt |
| Die Zeiten eines Ofens oder Braustands, die ein Plugin über das geöffnete Menü eines Spielers setzt | Nur angezeigt, bis der Block einen Tick später seine eigenen sendet | Im Block gesetzt, der von dort aus weitermacht |
| Was andere von einer Shulkerkiste, einer Truhe, einem Bündel oder einer geladenen Armbrust gesendet bekommen, die jemand hält oder trägt, die am Boden liegt oder in einem Rahmen hängt | Alles, was darin ist | Eine leere Kiste, ein Bündel mit so viel Papier, wie es voll ist, und eine Armbrust mit einem einfachen Pfeil oder einer einfachen Rakete. Wer den Gegenstand im Inventar hat, sieht alles |
| Was der Client eines Spielers erfährt, wenn sich bei offenem Menü die Rüstung oder die Nebenhand ändert | Nichts, bis das Menü geschlossen wird | Jede Änderung, einen Tick später |
| Der Name, unter dem ein Spieler zu sehen ist | Der, mit dem er beigetreten ist | Ein Plugin kann ihn ändern, bis der Spieler geht. Rechte und gespeicherte Daten gehören weiter zu seinem eigenen Konto |

Alles andere bleibt wie im Spiel, und auf einem Server ohne ein solches Plugin auch das hier. Soll auch das mit einem solchen Plugin wie im Spiel bleiben, setze `follow-paper=false` in `calcite.properties`. Standard ist `true`. Ein konvertiertes Plugin, das sich auf etwas davon verlässt, kann dann anders funktionieren als auf Paper.

Manche Plugins brauchen einander. Einige verwenden die Klassen eines anderen Plugins, und einige fragen andere Plugins, bevor sie manches selbst tun. Eines, das ganze Bäume fällt, fragt bei jedem Block, damit ein Plugin, das Land schützt, ablehnen kann. Auf Calcite geht beides nur innerhalb eines Bündels. Getrennt konvertiert baut das erste also Blöcke auf geschütztem Land ab. Um alle Plugins eines Servers zu konvertieren, lege ihre Jars in einen Ordner und führe `calx tools/jar2calcite.calx FOLDER --each plugins` aus. Plugins, die einander brauchen, kommen dann in ein gemeinsames Bündel, und jedes andere bekommt ein eigenes. Der Konverter sagt, welche zusammenkommen und warum, und welche Plugins trotzdem bei etwas nicht gefragt werden. Auch das Log des Servers nennt diese.

Um ein Plugin zu aktualisieren, das mit anderen in einem Bündel ist, ersetze sein altes Jar durch das neue und führe denselben Befehl noch einmal aus, denn alle Plugins eines Bündels müssen zusammen konvertiert werden. Ein Aufruf, der zu lange dauert, endet mit einem Fehler im Log, und die Plugins laufen weiter. Standardmäßig ist das nach 12,5 Sekunden, der Hälfte von `crash-hang-seconds`. Auf einem langsamen Rechner mit schweren Plugins setzt du in `calcite.properties` `crash-hang-seconds=60`, dann darf ein Aufruf 30 Sekunden dauern. Spieler, deren Client 30 Sekunden lang nichts hört, verlieren trotzdem die Verbindung. Stürzt eines ab oder endet sein Aufruf auch dann nicht, stehen alle in diesem Bündel still, bis du es neu lädst. In ein Bündel passen höchstens 256 MiB Code. Passen nicht alle Plugins hinein, die einander fragen, bleiben zuerst die zusammen, die nach Blöcken fragen, dann die, die nach Schaden und Teleportationen fragen. Mit dem Zusatz `--apart` teilen sich nur Plugins ein Bündel, die die Klassen eines anderen brauchen. Um alle Plugins in ein Bündel zu packen, führe `calx tools/jar2calcite.calx FOLDER plugins/converted.calcite` aus. Das braucht mehr Arbeitsspeicher und lädt länger.

Der erste Start mit einem neuen oder aktualisierten Plugin kompiliert es. Das dauert länger und braucht mehr Arbeitsspeicher als spätere Starts. Sechs Plugins brauchten auf einem i9-13900K mit 8 Threads etwa 30 Sekunden und mit je einem eigenen Bündel höchstens 0,8 GiB. In einem gemeinsamen Bündel brauchten sie etwa 40 Sekunden und 2 GiB. Spätere Starts dauerten weniger als eine Sekunde und brauchten höchstens 0,4 GiB. Das Log warnt, bevor der Server ein Plugin kompiliert, das mehr Arbeitsspeicher braucht, als frei ist.

Meldet das Log, dass ein Plugin mit einem älteren Konverter konvertiert wurde, konvertiere sein Jar erneut.

### Webseiten von Plugins {#plugin-web-pages}

Plugins mit der Berechtigung `web` können unter der Adresse, über die Spieler beitreten, Webseiten anbieten, etwa eine Karte: `http://play.example.com:25565`. Die Seiten laufen über den Spielport, du musst also keinen weiteren Port öffnen. Für Plugin-Entwickler gibt es die Anleitung [Webseiten](../plugins/web-pages.md).

| Einstellung | Standardwert | Wirkung |
| --- | --- | --- |
| `plugin-web` | `true` | Legt fest, ob Plugins Webseiten anbieten dürfen |
| `plugin-web-url` | leer | Adresse, unter der Browser die Seiten finden, wenn sie die Adresse zum Beitreten nicht nutzen können. Damit beginnen die Links, die Plugins ausgeben. Enthält sie einen Pfad, muss der vorgeschaltete Server ihn beim Weiterleiten entfernen |
| `plugin-web-bind` | leer | Eigene Adresse mit Port für die Seiten, etwa `0.0.0.0:8100`. Ist der Wert leer, laufen sie über den Spielport. Erreicht nur dieser Rechner die Adresse, setze auch `plugin-web-url` |
| `plugin-web-connections-per-address` | `32` | Wie viele Verbindungen eine öffentliche IP-Adresse gleichzeitig zu den Seiten haben darf. `0` hebt das Limit auf |

- **HTTPS:** Die Seiten kommen über unverschlüsseltes HTTP. Jeder auf dem Weg kann sie mitlesen, auch Anmeldungen. Für HTTPS schaltest du einen Webserver wie Caddy oder nginx davor. Er leitet die Anfragen mit unverändertem `Host`-Header an den Spielport oder an `plugin-web-bind` weiter. Setze `plugin-web-url` auf seine `https://`-Adresse. Alle Besucher scheinen dann vom Webserver zu kommen.
- **Velocity:** Browser erreichen die Seiten nicht über den Proxy. Setze `plugin-web-url` auf eine Adresse, die direkt zu diesem Server führt, oder auf einen Webserver, der Anfragen an ihn weiterleitet.
- **Sicherheit:** Ein Plugin mit `web` wählt ein Programm auf diesem Rechner aus, das Besucher dann erreichen. Mit `require-trusted-plugins=true` erhalten diese Berechtigung nur Plugins in `trusted-plugins` und solche, denen du sie erteilst.
- **Last:** Die Seiten haben einen eigenen Thread. Besucher bremsen das Spiel daher nicht, teilen sich aber die Bandbreite des Servers. Alle Seiten zusammen haben höchstens 1.000 Verbindungen und 64 MiB Arbeitsspeicher für Daten, die auf den Versand warten. Unter Linux und macOS belegt jede Verbindung zwei Dateideskriptoren. Calcite erhöht dafür sein eigenes Limit. Liegt `ulimit -Hn` unter 2.512, sind weniger Verbindungen möglich.
- **Neustarts:** Ist `crash-keep-players` aktiviert, bleiben die Seiten unter Linux und macOS bei einem Absturz und einem Hot Restart erreichbar. Andernfalls werden offene Seiten getrennt und Browser müssen sich neu verbinden.
- **Windows:** Seiten auf dem Spielport können durch einen langen Tick aufgehalten werden. Mit `plugin-web-bind` passiert das nicht.

### KI-Agenten {#ai-agents}

Mit `agent-tools=true` können KI-Agenten wie Claude Code und Codex den Server über MCP nutzen, jeder mit einem eigenen Schlüssel. Standardmäßig ist das aus.

1. Setze `agent-tools=true` und starte neu. Im Log steht, wo sich Agenten verbinden: `http://localhost:25585/mcp` oder auf `management-server-port`, falls du einen Port gesetzt hast.
2. Gib `agents add <name> <level>` in der Konsole ein. Der Schlüssel wird in `agents/<name>.key` geschrieben.
3. Gib dem Agenten die Adresse und den Schlüssel als Bearer-Token: `Authorization: Bearer <key>`.

Die Stufe ist `look`, `play` oder `full`. Jede hat auch die Werkzeuge der Stufen davor.

- **`look`** zeigt, wie es dem Server geht und wer online ist, Tickzeiten, Speicher und was jedes Plugin kostet, das Log und die Einstellungen sowie die Blöcke, die Entitäten und eine Karte eines Bereichs. Es ändert nichts.
- **`play`** hat außerdem einen eigenen Spieler namens `AI-<name>`, der beitritt, sich umsieht, läuft, chattet, Blöcke abbaut und setzt, Gegenstände benutzt, kämpft, Behälter öffnet und Dinge herstellt. Er braucht kein Minecraft-Konto und wird nicht mit der Whitelist abgeglichen, aber du kannst ihn kicken und sperren. Er nimmt keinem Spieler den Platz weg, und zum Schlafen wird nicht auf ihn gewartet. Höchstens 8 spielen gleichzeitig. Jeder Agent hat einen Spieler. Für einen zweiten fügst du also einen weiteren Agenten hinzu. Er geht, wenn sein Agent ihn 10 Minuten nicht benutzt hat und wenn der Server neu startet oder zu einem Moment zurückkehrt. Der Spieler sieht nicht durch Wände, die Werkzeuge von `look` aber schon.
- **`full`** führt Befehle wie die Konsole aus, ändert Einstellungen und lässt Ticks laufen. Gib es nur einem Agenten, dem du auch die Konsole anvertrauen würdest. Operatoren erfahren, was seine Befehle tun. `/agents` kann er nicht verwenden. Wie über RCON kann er Calcite nur mit `restart-into-from-rcon=true` aktualisieren und Plugins ändern. Außerdem kann er [einen Moment](#moments) des Servers speichern und zu ihm zurückkehren.
- **Plugins:** Mit `full` kann ein Agent auch Plugins in Calx schreiben, bauen und auf den Server bringen. Dafür muss [Calx](https://calxlang.com) auf dem Computer des Servers installiert sein. Ein Plugin kann im Spiel alles ändern. Gib `full` also nur einem Agenten, dem du den ganzen Server anvertrauen würdest. Die Plugins der Agenten laufen als WebAssembly in einer Sandbox, und ihr Quellcode liegt in `agents/plugins/`. Ein neues startet beim nächsten Neustart. Deine anderen Plugins lassen diese Werkzeuge in Ruhe. `restart-into-from-rcon` braucht es dafür nicht.

- **Wer sich verbinden kann:** Nur Programme auf diesem Rechner. Für andere setzt du `management-server-host` auf eine Adresse, die sie erreichen, und `management-server-tls-keystore` auf dein Zertifikat. Ohne TLS können sich Agenten dort nicht verbinden.
- **Bei aktivem Verwaltungsserver:** Agenten nutzen dessen Adresse und Port. Setze `management-server-port`, denn 0 wählt bei jedem Start einen neuen.
- **Log:** Was jeder Agent tut, steht in `logs/agents/<name>.log`.
- **Geheimnisse:** Agenten sehen nie Passwörter oder Schlüssel. Text von Spielern ist als solcher markiert, damit ein Agent ihn von deinem unterscheiden kann. Den Rest des Logs und der Einstellungen sehen sie, etwa die IP-Adressen der Spieler und den Seed der Welt.
- **Einen entfernen:** `agents remove <name>`. Der Schlüssel funktioniert sofort nicht mehr.

### Momente {#moments}

`/moment save <name>` speichert den ganzen Server, wie er gerade ist: alle Dimensionen, die Spieler und was Plugins speichern. `/moment back <name>` versetzt den Server dorthin zurück, während die Spieler verbunden bleiben. Sie sehen einen Ladebildschirm. So kannst du etwas ausprobieren und rückgängig machen. Du brauchst dafür Berechtigungsstufe 4 oder die Konsole.

- **Nach der Rückkehr:** Das Spiel ist bis `/tick unfreeze` eingefroren. Mit `/moment back <name> run` läuft es sofort weiter.
- **Was bleibt, wie es jetzt ist:** Calcite, Plugins und ihre `config.toml`, die Einstellungen, Operatoren, die Whitelist, Sperren und Agenten.
- **Rückgängig machen:** Der Server von vorher bleibt als Moment `before-going-back` erhalten. Die nächste Rückkehr ersetzt ihn.
- **Was sich nicht rückgängig machen lässt:** Was ein Plugin über das Netz getan hat, und Dateien, die ein natives Plugin selbst anlegt. `save_moment` und `list_moments` sagen einem Agenten, welche Plugins das getan haben können.
- **Was von vorn beginnt:** Was ein Mob verfolgt hat, eine offene Truhe oder ein halb abgebauter Block, wie nach einem Neustart.
- **Platz:** Die Momente liegen im Ordner `moments`, höchstens 10, dazu `before-going-back`. Unveränderte Dateien teilen sie sich, wo das Laufwerk es kann. 1 GB muss frei bleiben.
- **Wann es abgelehnt wird:** Ein Speicher-Plugin verwaltet die Welt des Servers, Eingaben werden aufgezeichnet, das Laufwerk ist zu voll, oder ein Ordner, der verschoben werden muss, enthält einen Link oder ist ein eigenes Laufwerk. Die Rückkehr wird auch abgelehnt, wenn der Moment aus einer anderen Welt oder Minecraft-Version stammt oder ein Plugin fehlt, das sein Gelände erzeugt hat.
- **Unter Windows und mit `hot-restart=false`:** Der Server hält für die Rückkehr an und startet neu, also müssen Spieler wieder beitreten. Mit `crash-guard=false` geht es nicht.

Momente sind keine Backups, denn sie liegen auf demselben Laufwerk wie die Welt.

### Das Plugin-Verzeichnis {#the-plugin-directory}

`update --plugins` ruft eine signierte Schlüsselliste und einen signierten Index aus einem Plugin-Verzeichnis ab. Für installierte `.calcite`-Pakete, die im Index stehen, installiert der Befehl neuere freigegebene Versionen, auch wenn das Serverprogramm bereits aktuell ist. Vor der Installation prüft er, ob ID, Version und SHA-256-Prüfsumme genau mit der Freigabe übereinstimmen. Auch `--force` umgeht diese Prüfung nicht. Hat das Verzeichnis eine installierte Version inzwischen zurückgezogen, meldet der Server das und behält sie bei. Laufende Plugins lädt er nach Möglichkeit im Betrieb neu. Andernfalls läuft die alte Version bis zum nächsten Neustart weiter. Der Server startet nur dann selbstständig neu, wenn auch Calcite ein Update erhält. Geplante Updates installieren nie Plugins. [`/plugin`](installing-plugins.md) installiert Plugins ausschließlich aus dem offiziellen Verzeichnis.

Mit drei Einstellungen in `calcite.properties` wählst du das Verzeichnis aus.

| Einstellung | Standardwert | Wirkung |
| --- | --- | --- |
| `plugin-directory-url` | `https://plugins.calcitemc.com/` | Basisadresse für `keys.json`, `index.json` und `blobs/`. Sie muss mit `https://` beginnen und auf `/` enden. `http://` ist nur auf demselben Rechner erlaubt |
| `plugin-directory-id` | `official` | ID, die in den Signaturen des Verzeichnisses steht |
| `plugin-directory-root-keys` | leer | Stammschlüssel für ein anderes als das offizielle Verzeichnis. Jeder Eintrag besteht aus einer Schlüssel-ID, einem Leerzeichen und dem öffentlichen Schlüssel als 64 Hexadezimalstellen mit Kleinbuchstaben. Trenne die Einträge durch Kommas |

Beim offiziellen Verzeichnis `official` vertraut Calcite ausschließlich den fest eingebauten Stammschlüsseln. Über die Einstellungen kannst du keine weiteren hinzufügen. Gibst du dafür eigene Stammschlüssel an, bricht `update --plugins` ab. Eine abweichende Adresse behandelt Calcite als Spiegelserver und prüft sie mit denselben eingebauten Schlüsseln.

Für ein eigenes Verzeichnis benötigst du eine eigene ID, die Adresse und mindestens einen Stammschlüssel. `calx src/directory/keys.calx public ROOT.pem` gibt den öffentlichen Teil eines Stammschlüssels aus. IDs, die sich nur durch Groß- und Kleinschreibung von `official` unterscheiden, etwa `Official`, lehnt Calcite ab.

Ungültige Einstellungen verhindern den Serverstart nicht. Der Server protokolliert beim Start, was falsch ist. Bis du den Fehler behebst, bricht `update --plugins` mit dieser Begründung ab, ohne Calcite zu aktualisieren. Den zuletzt bekannten Stand jedes Verzeichnisses speichert Calcite unter dessen ID in `plugin-directory/` neben dem Weltordner.

#### Ein statisches Verzeichnis signieren {#signing-a-static-directory}

Für ein eigenes Verzeichnis reichen einfache Dateien auf einem statischen Webserver. Mit `keys.calx sign-index` erstellst und signierst du den Index aus einem Ordner mit `.calcite`-Paketen.

1. Erzeuge die Schlüssel. `calx src/directory/keys.calx dev --dir DIR` legt in `DIR` einen temporären Stammschlüssel, einen Online-Schlüssel und eine Schlüsselliste für Tests an. Der Befehl gibt die Verzeichnis-ID `dev` und den Stammschlüssel für `plugin-directory-root-keys` aus. Für ein produktives Verzeichnis erzeugst du beide Schlüssel mit `keys.calx new`, bewahrst den Stammschlüssel offline auf und signierst die Schlüsselliste mit `keys.calx sign-keys`. Die Optionen findest du am Anfang von `src/directory/keys.calx`.
2. Signiere den Index:

   ```sh
   calx src/directory/keys.calx sign-index --online ONLINE.pem --online-id ID --keys keys.json \
       --directory ID --bundles BUNDLES --state STATE --out OUT
   ```

   Jedes neue Paket in `BUNDLES` durchläuft dieselben Prüfungen wie ein Upload ins offizielle Verzeichnis und wird in den Index aufgenommen. In `OUT` entstehen `keys.json`, `index.json` und `blobs/`.
3. Lade `OUT` unverändert hoch. Trage unter `plugin-directory-url` die Adresse ein, unter `plugin-directory-id` die ID und unter `plugin-directory-root-keys` den Stammschlüssel.

Bewahre `STATE` auf und mache die Datei nicht öffentlich zugänglich. Die Nummer jedes neuen Index baut auf der Nummer des zuletzt signierten Index auf. Calcite lehnt ältere Indizes und abweichende Indizes mit derselben Nummer ab. Geht `STATE` verloren, signiere mit dem Stammschlüssel eine Schlüsselliste, deren `--index-floor` über der letzten Indexnummer liegt. Ein Index gilt 7 Tage, mit `--days` auch kürzer, höchstens jedoch bis zum Ablaufdatum des Online-Schlüssels in der Schlüsselliste. Signiere ihn rechtzeitig neu. Neue Pakete werden nach Dateinamen sortiert aufgenommen. Calcite betrachtet den letzten Eintrag für ein Plugin als dessen neuestes Release. Auch wenn du das Paket aus `BUNDLES` entfernst, bleibt das Release im Index, bis du es mit `--withdraw SHA256` endgültig zurückziehst. Mit `--reason TEXT` speicherst du die Begründung für jedes zurückgezogene Release in `STATE`. `sign-index` schreibt nichts nach `OUT`, wenn ein Paket abgelehnt wird oder im dortigen Index bereits zurückgezogen wurde. Dasselbe gilt, wenn die Schlüsselliste älter als die dort vorhandene ist, die neue Indexnummer nicht höher als die bisherige wäre oder `OUT` andere Dateien als die des Verzeichnisses enthält.

### Plugin-Dateien verschieben {#migrating-plugin-files}

Wenn du von einer Version wechselst, in der die Datei-API für Plugins direkt auf `plugins/<id>/` zugegriffen hat, verschiebt Calcite vorhandene Dateien nicht automatisch.

1. Stoppe den Server und sichere `plugins/`.
2. Verschiebe nur die Datendateien, auf die das Plugin über die Datei-API zugreift, nach `plugins/<id>/files/`. Lass Manifeste (`plugin.toml`), Programmdateien, Konfigurationsdateien (`config.toml`) und SQLite-Datenbanken (`plugin.sqlite`) an ihrem bisherigen Ort.
3. Behalte alle relativen Pfade bei. Erstelle beispielsweise bei Bedarf `plugins/maps/files/tiles/` und verschiebe `plugins/maps/tiles/spawn.json` nach `plugins/maps/files/tiles/spawn.json`. Ist die Zieldatei schon vorhanden, überschreibe sie nicht. Vergleiche beide Kopien und kläre alle Unterschiede vor dem Neustart.
