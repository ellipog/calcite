---
title: Referenz für calcite_v1
description: So funktioniert die Plugin-API von Calcite. Hier findest du die Aufrufkonvention, Versionierung, Berechtigungen und Statuscodes sowie eine Seite für jede Funktionsgruppe.
---

# Referenz für calcite_v1

Von tools/gen_plugin_abi.calx aus plugins/api/v1/calcite_v1.toml generiert. Nicht bearbeiten.

Version 1.193, basierend auf [`plugins/api/v1/calcite_v1.toml`](../../../../../../plugins/api/v1/calcite_v1.toml). Den Entwurf findest du in [`docs/plugins/DESIGN.md`](../../../../../plugins/DESIGN.md) (D2274).

Die stabile, flache ABI zwischen Calcite und seinen Plugins. Native Plugins greifen über die an `calcite_v1_bind` übergebene Host-Tabelle darauf zu. WASM-Plugins importieren dieselben Funktionen aus dem Modul `calcite_v1`. Als Argumente dienen ausschließlich einfache C- und WASM-Werte: Ganzzahlen, Gleitkommazahlen, 64-Bit-Handles, ein Kontexttoken sowie Paare aus Zeiger und Länge für den eigenen Speicher des Plugins.

## Aufrufkonvention {#calling-convention}

- Jede Funktion erwartet zuerst das Kontexttoken und gibt einen `i32` zurück. Ein negativer Wert ist ein [Statuscode](#statuses). Ein nicht negativer Wert bedeutet Erfolg. Je nach Funktion ist das 0, eine Anzahl, ein boolescher Wert oder die Länge des Ergebnisses in Byte.
- Ein `bool` ist ein `u32` mit dem Wert 0 oder 1, ein Enum ist ein `u32` und Handles sowie Kontexttoken sind `u64`.
- Ein Argument vom Typ `str`, `bytes` oder einem Layout besteht aus einem Zeiger in den eigenen Speicher des Plugins und einer Länge. Ein `str` ist UTF-8-kodiert. Ein Layout besteht aus den Bytes eines Datensatzes in Little-Endian-Reihenfolge. `layouts:` bezeichnet mehrere aufeinanderfolgende Datensätze.
- Ein skalares Ergebnis wird über einen als letztes Argument übergebenen Ausgabezeiger geschrieben. Ergebnisse vom Typ `str`, `bytes` oder einem Layout landen in einem Puffer, dessen Zeiger und Kapazität zuletzt übergeben werden. Die Funktion gibt die vollständige Ergebnislänge zurück. Überschreitet sie die Kapazität, wird nichts geschrieben. Der Host hält die Bytes bis zum Ende dieses Aufrufs vor. Der Aufrufer kann den Puffer vergrößern und die Bytes mit `take_result` abholen, ohne die Funktion erneut auszuführen. Das SDK erledigt dies automatisch.
- Native Plugins verwenden die an `calcite_v1_bind` übergebene Tabelle `CalciteHostV1`. Ihre Slots folgen der Reihenfolge der Funktions-IDs und erwarten zuerst den `host`-Zeiger der Tabelle. WASM-Plugins importieren jede Funktion unter ihrem Namen aus dem Modul `calcite_v1`. Das SDK-Modul `calcite.abi` ruft in beiden Fällen `calcite_v1_<name>` auf. Die native Adapterschicht definiert diese Funktionen über die Tabelle, auf `wasm32` sind es die Importe.
- Der Host ruft ein Plugin nur über dessen [Exporte](#exports) auf. Das Plugin holt die Eingabe jedes Aufrufs mit `invocation_input` ab. Der Host schreibt also nie ungefragt in den Speicher des Plugins.
- Native und WASM-Plugins durchlaufen bei jedem Aufruf dieselben Prüfungen. Das Token muss exakt dem vom Host für einen aktiven Aufruf erzeugten Token entsprechen. Geprüft werden außerdem der erlaubte Gültigkeitsbereich, gegebenenfalls die Ladephase, das Funktionsmerkmal und die erforderliche Berechtigung.

## Versionierung {#versioning}

- Ein für Hauptversion N kompiliertes Plugin lässt sich auf jedem Host mit Hauptversion N laden (D35). Der Host liest zuerst `calcite_v1_plugin_abi` und lehnt andere Hauptversionen mit einer klaren Meldung ab.
- Eine neue Nebenversion fügt ausschließlich Funktionen, Ereignisse, Provider, Enum-Werte, Statuscodes, Funktionsmerkmale und Berechtigungen hinzu. Jeder Eintrag nennt die Version, in der er hinzugekommen ist. Funktions-IDs sind lückenlos und werden nie wiederverwendet.
- Prüfe mit `has_feature`, ob ein Merkmal verfügbar ist, bevor du es verwendest. Nur `core` ist immer vorhanden. Eine Funktion aus einer neueren Nebenversion liefert auf einem älteren Host `unsupported`. Die native Adapterschicht prüft `fn_count`, `struct_size` und die Slot-Zeiger der Tabelle auf gültige Werte beziehungsweise auf Nicht-NULL. Für unbekannte WASM-Importe bindet der Host eine Ersatzfunktion ein, die diesen Status zurückgibt.
- Als protokollgebunden gekennzeichnete Funktionen lesen oder schreiben rohe Pakete. Ein Plugin, das sie verwendet, gibt in `plugin.toml` seinen `protocol`-Bereich an. Liegt das Serverprotokoll außerhalb dieses Bereichs, lehnt der Host das Laden ab und `/upgrade` bricht standardmäßig ab. Der Rest ist versionsunabhängig. IDs werden beim Laden anhand ihres Namens aufgelöst und nie fest ins Plugin eingebaut.

## Seiten {#pages}

| Seite | Inhalt |
| --- | --- |
| [Grundfunktionen](core.md) | ABI-Version, Funktionen, Berechtigungen, Fehler, Logging sowie Ein- und Ausgabe des aktuellen Aufrufs. |
| [Server, Zeit und Zufall](server.md) | Spielzeit, Zeitstempel des Ticks, Spielerverzeichnis, Rundnachrichten und deterministische Zufallszahlenfolgen pro Plugin (D44). |
| [IDs mit Namensraum](id.md) | Beim Laden werden IDs mit Namensraum in Laufzeit-Handles aufgelöst. So enthalten kompilierte Plugins keine fest eingebauten numerischen Vanilla-IDs und müssen nach Minecraft-Updates nicht neu kompiliert werden. |
| [Text](text.md) | Textkomponenten werden im NBT-Format über die ABI übertragen, wie es auch das Protokoll verwendet. |
| [Spieler](player.md) | Spieler per Handle ansprechen: Namen, Positionen, Nachrichten, Teleportationen, Spielmodi und Verbindungen. |
| [Entitäten](entity.md) | Zugriff auf Entitäten per Handle und Sammelabfragen von Entitätsmomentaufnahmen. |
| [Welten](world.md) | Welten, Höhenkarten, Geräusche, Partikel und zur Laufzeit erstellte Welten. |
| [Blöcke und Chunks](block.md) | Blockzustände einzeln oder gesammelt in Quadern und Chunk-Abschnitten sowie NBT-Daten von Blockentitäten. |
| [Inventare und Gegenstände](inventory.md) | Zugriff auf Inventare per Handle, virtuelle Container und Gegenstandsstapel im NBT-Format. |
| [Ereignisfunktionen](event.md) | Ereignisabonnements, Änderungen und Abbruch des aktuellen Ereignisses sowie von Plugins definierte Ereignisse. |
| [Befehle](command.md) | Beim Laden registrierte Brigadier-Befehlsbäume, Antworten an Absender und Konsolenbefehle. |
| [Berechtigungen](permission.md) | Berechtigungsknoten mit Standardwerten je Operatorstufe und deren Prüfung. |
| [Dauerhafte Daten und Sitzungsdaten](data.md) | Vom Host verwaltete NBT-Datensätze pro Spieler, Entität, Chunk, Welt oder globaler Instanz. Sie werden zusammen mit der Welt und im Rettungsjournal gespeichert (D36). |
| [Konfiguration](config.md) | Die Datei `config.toml` des Plugins. |
| [Aufgaben](task.md) | Verzögerte und wiederkehrende Aufgaben, die ihrem Besitzer über Regionsgrenzen hinweg folgen. |
| [Nachrichten](message.md) | Nachrichten zwischen den Instanzen eines Plugins und an andere Plugins. Die Zustellung erfolgt an der Barriere in fester Reihenfolge (D16, D50). |
| [Dienste](service.md) | Typisierte Dienste, die ein Plugin exportiert und andere aufrufen, unabhängig davon, ob sie nativ oder als WASM laufen. |
| [Eigene Registrys](registry.md) | Plugins registrieren ihre Einträge beim Laden. Neue IDs stehen am Ende der synchronisierten Register. Die Regeln für das Neuladen findest du unter `registry_register` und `recipe_register`. |
| [Provider-Funktionen](provider.md) | Spielsysteme erweitern oder ersetzen und den nächsten Provider oder die Vanilla-Implementierung aufrufen. |
| [Weltgenerierung](worldgen.md) | Abschnitte, Höhenkarten, Entitäten und Blockentitäten einer Chunk-Generierungsphase im Kontext der Weltgenerierung. |
| [Virtuelle Objekte](virtual.md) | Rein paketbasierte Objekte für ausgewählte Spieler. |
| [Asynchrone Ein- und Ausgabe](async.md) | Ein- und Ausgabe außerhalb des Ticks. Die Ergebnisse fließen als aufgezeichnete Eingaben in den Tick ein, sodass `--replay` sie ohne externe Zugriffe reproduziert (D21). |
| [Protokoll und Verbindungen](net.md) | Rohe Pakete, Handshake, eigene Nutzdatenkanäle, Konfigurationsaufgaben, Neuzuordnung von Registry-IDs und Anmeldeentscheidungen. Funktionen für rohe Pakete sind an die Protokollversion gebunden. |
| [Verwaltungs-RPC](rpc.md) | Methoden, die ein Plugin der JSON-RPC-API des Verwaltungsservers hinzufügt und die dessen Clients aufrufen. |
| [Ressourcenpakete](resource_pack.md) | Ressourcenpakete, die ein Plugin im laufenden Betrieb veröffentlicht, und die zugehörigen Downloadadressen für Spieler. |
| [Aktive Instanz](live.md) | Aufrufe der aktiven Plugin-Instanz. Jede Funktion wirkt sofort und sieht die Auswirkungen der vorherigen Aufrufe. Positionen dürfen in jedem geladenen Chunk jeder Welt liegen. Ein übergebener oder zurückgegebener Stapel besteht aus der Laufzeit-ID des Gegenstands als `u32` und der Anzahl als `i32`, jeweils in Little-Endian-Reihenfolge. Falls vorhanden, folgt der Komponenten-Patch als namenloses binäres NBT-Compound. Entfernte Komponenten werden mit `!` und ihrer ID angegeben. Eine leere Bytefolge steht für einen leeren Stapel. Bei der Rückgabe entfallen Komponenten, die sich nicht kodieren lassen. Ein nicht registrierter Gegenstand ergibt einen leeren Stapel. Positionen jenseits von 30,000,000 Blöcken auf der x- oder z-Achse oder 20,000,000 auf der y-Achse sowie NBT-Daten mit mehr als 496 Ebenen ergeben `bad_argument`. Schützt ein anderes Plugin einen Bereich mit `world_guards_set` vor Plugins, lautet das Ergebnis `conflict` oder false, falls die Funktion angibt, ob sich etwas geändert hat. Aktionen bereits vorhandener Entitäten und Blöcke dieses Plugins bleiben erlaubt, neue darf es dort nicht platzieren. |
| [Datenordner](data_folder.md) | Ein Ordner unter `plugins/` mit synchronem Lese- und Schreibzugriff. Pfade sind relativ zu diesem Ordner, mit `/` als Trennzeichen. Ist `data_folder` in der `plugin.toml` eine Liste, beginnt ein Pfad mit dem Namen seines Ordners. Fehlt die Datei oder ein Ordner im Pfad, liefert der Aufruf `not_found`. Bei einem Pfad außerhalb des Ordners oder einer Zugriffsverweigerung durch das System lautet das Ergebnis `denied`, bei Überschreitung der Aufruf- oder Bytegrenzen `budget_exceeded` und bei allen anderen Fehlern `io_error`. `last_error` beschreibt den Grund. Die Dauer dieser Aufrufe wird nicht auf die Budgets des Plugins angerechnet. |
| [Datenbanken im Datenordner](database.md) | SQLite-Datenbanken im Datenordner des Plugins, Aufruf für Aufruf gesteuert wie über die eigene Schnittstelle von SQLite. Das ist für Code gedacht, der einen Datenbanktreiber mitbringt, etwa ein aus Java konvertiertes Plugin. `async_sql` ist einfacher und hält den Tick nicht auf. SQL erreicht keine Datei außerhalb des Ordners: Ein `ATTACH`, das `database_run` allein erhält, nimmt einen Pfad darin an, und jedes andere, ebenso wie `VACUUM INTO`, nur eine Datenbank im Speicher. Jeder Aufruf liefert eine Antwort, die mit 33 Bytes in Little-Endian-Reihenfolge beginnt: der Ergebniscode von SQLite (`i32`), Flags (`u8`: 1 für eine offene Transaktion, 2, wenn der Aufruf fehlschlug, weil SQLite auf eine Sperre gewartet hätte, die eine andere Verbindung des Plugins haben kann, 4 für einen Aufruf, der außerhalb des Ticks weiterläuft), `changes()`, `total_changes()` und die ID der zuletzt eingefügten Zeile (je `i64`) sowie die Länge des Fehlertexts von SQLite (`u32`), der am Ende der Antwort steht. Auch ein Fehler von SQLite ist eine solche Antwort. Ein fehlgeschlagener Aufruf liefert `bad_handle` für eine unbekannte Datenbank oder Anweisung, `denied` für einen Pfad außerhalb des Ordners und `budget_exceeded` jenseits der Grenzen des Datenordners. Die Dauer dieser Aufrufe wird nicht auf die Budgets des Plugins angerechnet. |
| [Webseiten](web.md) | Pfade auf dem Port des Servers, deren Anfragen an ein Programm auf diesem Rechner gehen, und die Adresse, unter der der Browser eines Spielers sie findet. |
| [Ereignisse](events.md) | Alle Ereignisse mit ihren Gültigkeitsbereichen und Feldern. |
| [Provider](providers.md) | Alle ersetzbaren Spielsysteme und ihre Operationen. |
| [Typen](types.md) | Enums und Speicherlayouts für die stapelweise Verarbeitung von Datensätzen. |

## Statuscodes {#statuses}

| Status | Code | Bedeutung |
| --- | --- | --- |
| `ok` | 0 | Der Aufruf war erfolgreich. |
| `bad_argument` | -1 | Ein Argument liegt außerhalb des gültigen Bereichs, ein Enum-Wert ist nicht definiert oder Zeiger und Länge passen nicht in den Speicher des Plugins. |
| `bad_handle` | -2 | Ein erforderliches Handle ist null oder hat die falsche Art. |
| `stale_handle` | -3 | Die Generation eines Handles passt nicht mehr zum Slot. Der Spieler hat den Server verlassen, die Entität wurde entfernt oder die Aufgabe ist beendet. |
| `unsupported` | -4 | Der Host bietet die Funktion oder das zugehörige Merkmal nicht an, oder die Funktion stammt aus einer neueren Nebenversion. Prüfe zuerst `has_feature`. |
| `wrong_scope` | -5 | Die Funktion kann im Gültigkeitsbereich dieses Kontexttokens nicht aufgerufen werden, etwa eine Regionsfunktion auf einem Arbeitsthread für die Weltgenerierung. |
| `wrong_phase` | -6 | Die Funktion ist hier nicht zulässig. Möglicherweise ist die erforderliche Ladephase des Plugins vor dem Laden der Welt bereits beendet. Auch Änderungen in einem reinen Leseaufruf wie der `mob_ai`-Operation `sense` sind unzulässig. Ein Provider-Aufruf darf nur während seiner Ausführung und nur einmal weitergereicht werden. |
| `missing_capability` | -7 | Dem Plugin fehlt die für diese Funktion erforderliche Berechtigung. |
| `stale_context` | -8 | Das Kontexttoken gehört zu keinem aktiven Aufruf oder der Aufruf ist bereits beendet. Seine Ansichten sind daher nicht mehr verfügbar. |
| `not_found` | -9 | Der angegebene Eintrag existiert nicht. Das kann eine ID, eine Welt, ein Spieler, ein Dienst oder ein gespeicherter Datensatz sein. |
| `denied` | -10 | Der Host hat die Anfrage abgelehnt, etwa weil ein anderes Plugin die Teleportation abgebrochen hat oder dem Spieler eine Berechtigung fehlt. |
| `out_of_region` | -11 | Eine Position oder Entität befindet sich außerhalb der Chunks der aufrufenden Region. Sende stattdessen eine Nachricht dorthin. |
| `conflict` | -12 | Ein anderes Plugin belegt bereits den Namen, die ID oder das Ziel des exklusiven Providers. |
| `bad_utf8` | -13 | Ein String-Argument enthält kein gültiges UTF-8. |
| `bad_layout` | -14 | Die Länge eines Sammelpuffers passt nicht zum Layout oder die NBT-Bytes lassen sich nicht dekodieren. |
| `budget_exceeded` | -15 | Das Plugin hat sein Budget für den Tick oder die Weltgenerierung überschritten. Der Host hat den Aufruf gestoppt. Auch ein Aufruf für den Container oder Speicher eines anderen Plugins ergibt das, wenn die Zeit im Tick dafür aufgebraucht ist: Das andere Plugin wurde nicht gefragt, und der Aufrufer läuft weiter. |
| `protocol_mismatch` | -16 | Ein protokollgebundener Aufruf passt nicht zur Protokollversion des Servers oder zum vom Plugin angegebenen `protocol`-Bereich. |
| `io_error` | -17 | Ein asynchroner Vorgang ist außerhalb des Plugins fehlgeschlagen, etwa im Netzwerk, auf dem Datenträger oder in der Datenbank. |
| `pending` | -18 | Ein asynchroner Vorgang ist noch nicht abgeschlossen. |
| `internal` | -19 | Beim Host ist ein Fehler aufgetreten, den das Plugin nicht beheben kann. Der Host protokolliert die Details. |
| `service_failed` | -20 | Der über `service_call` erreichte Dienst oder der über `provider_call_next` erreichte Provider hat eine Panic oder einen Trap ausgelöst, das eigene Budget überschritten oder mehr als 1 MiB zurückgegeben. Alle Änderungen werden verworfen. Ebenso, wenn das Plugin scheiterte, nach dessen Container oder Speicher gefragt wurde. Es kann vorher etwas geändert haben. |

## Gültigkeitsbereiche {#scopes}

| Gültigkeitsbereich | Tokenwert | SDK-Typ | Inhalt |
| --- | --- | --- | --- |
| `region` | 1 | `RegionCtx` | Der Tick einer Region umfasst Ereignisse, Spielerbefehle, Aufgaben für Spieler, Entitäten und Chunks sowie Nachrichten an eine Position. Ansichten von Objekten der Region bleiben bis zur Rückkehr des Handlers gültig (D16, D50). |
| `global` | 2 | `GlobalCtx` | Die globale Phase auf einem Thread umfasst Laden und Entladen, `@every`-Timer, Nachrichten an die globale Instanz und Konsolenbefehle. Regionen sind nur über Nachrichten erreichbar. |
| `worldgen` | 3 | `WorldgenCtx` | Ein Arbeitsthread für Chunks während einer Generierungsphase oder eines Zugriffs auf den Chunk-Speicher. Er ist zustandslos. Der Zufallsstartwert hängt von Welt-Seed, Plugin, Chunk und Phase ab, sodass Aufrufe parallel und in beliebiger Reihenfolge laufen können. |
| `net` | 4 | `NetCtx` | Netzwerkverarbeitung einer Verbindung vor oder außerhalb des Regionsticks: Statusabfragen, Anmeldung, Konfiguration, rohe Pakete und eigene Nutzdaten. |
| `storage` | 5 | `StorageCtx` | Der Speicherthread einer fest zugeordneten Provider-Instanz. Ihr Speicher-Handle ist in anderen Aufrufen ungültig. |
| `server` | 6 | `ServerCtx` | Der gesamte Server auf einem Thread, während keine Region einen Tick ausführt. Für Plugins mit `whole_world` ersetzt dieser Bereich bei allen Ereignissen, Befehlen, Aufgaben, Nachrichten und asynchronen Ergebnissen den regionalen oder globalen Bereich. Alle verbundenen Spieler, Blöcke und Entitäten sämtlicher Regionen und Welten gelten als lokal. Änderungen eines Aufrufs sind bei späteren Lesezugriffen desselben Aufrufs sichtbar und werden bei erfolgreicher Rückkehr übernommen. Laden, Entladen, Provider und Dienste behalten ihre üblichen Gültigkeitsbereiche. Hinzugefügt in 1.20. |
| `live` | 7 | `LiveCtx` | Die aktive Plugin-Instanz läuft zwischen den einzelnen Schritten des Servers auf dem Serverthread, entweder als `LiveCall` oder als Callback des Plugins. Änderungen an der Welt werden sofort wirksam. Erfordert die Berechtigung `live`. |

## Kontexttoken {#context-tokens}

Für jeden Aufruf erzeugt der Host ein Kontexttoken vom Typ `u64`. Bits 0 bis 31 enthalten den Aufrufslot, Bits 32 bis 55 dessen Seriennummer. Der Host kodiert den Gültigkeitsbereich (1 region, 2 global, 3 worldgen, 4 net, 5 storage, 6 server, 7 live) in Bits 56 bis 59 und die Flags in Bits 60 bis 63. Bit 60 kennzeichnet die Ladephase. Jede Funktion erwartet das Token als erstes Argument. Stimmt es nicht exakt mit dem vom Host für einen aktiven Aufruf erzeugten Token überein, lautet das Ergebnis `stale_context`.

## Handles {#handles}

Ein Handle ist ein `u64`. Bits 0 bis 31 enthalten den Slotindex, Bits 32 bis 55 die Generation des Slots und Bits 56 bis 63 die Art des Handles. Null bezeichnet das Null-Handle. Passt die Generation nicht mehr zum Slot, lautet das Ergebnis `stale_handle`. Bei Handles vom Typ `registry_entry` ist der Index die numerische Laufzeit-ID des Eintrags in seiner Registry. Sammelpuffer enthalten sie als `u32`. Eine Ausnahme gilt während der Paketerkennung. Bei einem eigenen Eintrag in einer paketbasierten Registry ist dann Bit 31 im Index gesetzt. Das Handle bleibt für `id_name` gültig. Löse den Namen nach dem Laden erneut auf, um die numerische ID zu erhalten.

| Art | Code | Speicherbar | Bedeutung |
| --- | --- | --- | --- |
| `player` | 1 | ja | Ein verbundener oder dem Server bekannter Spieler. |
| `entity` | 2 | ja | Eine Entität in einem geladenen Chunk. |
| `world` | 3 | ja | Eine geladene Welt (eine Dimension). |
| `chunk` | 4 | ja | Eine Chunk-Spalte für Chunk-Daten und Chunk-Aufgaben. |
| `inventory` | 5 | nein | Das Inventar eines Containers oder Spielers oder ein virtueller Container. |
| `registry_entry` | 6 | ja | Ein für diesen Serverlauf gültiger Eintrag. Sein Index entspricht der Laufzeit-ID, außer wenn bei der Paketerkennung Bit 31 gesetzt ist. Löse den Namen nach dem Laden auf, um die endgültige ID zu erhalten. |
| `task` | 7 | ja | Eine geplante Aufgabe. |
| `scratch` | 8 | nein | Ein temporärer Puffer des Hosts für ein umfangreiches Ergebnis. Lies ihn mit `scratch_read` ab einem Offset abschnittsweise aus und gib ihn mit `scratch_free` frei. Andernfalls wird er am Aufrufende freigegeben. |
| `connection` | 9 | nein | Eine Clientverbindung ab dem Handshake. Bei einem Netzwerkaufruf bezeichnet `0x0900000000000000` (Art 9, Generation und Slot null) die aktuelle Verbindung. Regionale und globale Aufrufe benötigen ein gültiges Handle. |
| `config_task` | 10 | ja | Eine vom Plugin registrierte Konfigurationsaufgabe. |
| `virtual_object` | 11 | ja | Ein rein paketbasiertes Objekt für ausgewählte Spieler. |
| `async_op` | 12 | ja | Ein laufender oder abgeschlossener asynchroner Ein- oder Ausgabevorgang. |
| `service` | 13 | ja | Ein Dienst, den ein Plugin für andere exportiert. |
| `subscription` | 14 | ja | Ein Ereignis- oder Paketabonnement. |
| `provider` | 15 | ja | Die Übernahme eines Spielsystems. |
| `command` | 16 | ja | Ein registrierter Befehl. |
| `rpc_method` | 17 | ja | Eine in der JSON-RPC-API des Verwaltungsservers registrierte Methode. |
| `filter` | 18 | nein | Welche Entitäten ein Plugin berücksichtigen will. Der Filter entsteht beim Laden des Plugins. |

## Funktionsmerkmale {#features}

| Merkmal | Bit | Seit | Inhalt |
| --- | --- | --- | --- |
| `core` | 0 | 1.0 | Logging, Zeit, IDs, Text, Spieler, Entitäten, Welten, Blöcke, Inventare, Ereignisse, Befehle, Berechtigungen, Daten, Konfiguration, Aufgaben und Nachrichten. Auf jedem Host verfügbar. |
| `worldgen` | 1 | 1.0 | Provider für die Weltgenerierung und Funktionen zum Lesen und Schreiben der Abschnitte einer Chunk-Generierungsphase. |
| `dynamic_worlds` | 2 | 1.0 | Welten zur Laufzeit erstellen und entladen, auch mit eigenen Generatoren und eigenem Chunk-Speicher. |
| `custom_registries` | 3 | 1.0 | Eigene Blöcke, Blockzustände, Gegenstände, Datenkomponenten, Entitäten, Blockentitäten, Flüssigkeiten, Menüs, Rezepte, Partikel und Geräusche vor dem Laden der Welt registrieren. |
| `providers` | 4 | 1.0 | Ersetzbare Spielsysteme übernehmen: Mob-KI, Wegfindung, Spawning, Kampf, Physik, Blockregeln, Beute, Rezepte, Handel, Chunk-Speicher, Authentifizierung, Berechtigungen und spielerspezifische Ansichten. |
| `virtual` | 5 | 1.0 | Rein paketbasierte Objekte für ausgewählte Spieler: simulierte Blöcke und Entitäten, Hologramme, Bossleisten, Anzeigetafeln in der Seitenleiste, Teams, Einträge in der Spielerliste, Kameras und individuelle Weltgrenzen. Andere Arten liefern `unsupported`. |
| `async_io` | 6 | 1.0 | HTTP, Dateien im Plugin-Ordner, eine eigene SQLite-Datenbank pro Plugin und Sockets außerhalb des Ticks. Die Ergebnisse fließen als aufgezeichnete Eingaben in den Tick ein (D21). |
| `raw_packets` | 7 | 1.0 | Protokollgebundener Zugriff auf rohe Pakete und den Handshake. Das Plugin gibt dafür in `plugin.toml` den unterstützten Bereich von `protocol` an. |
| `modded_clients` | 8 | 1.0 | Konfigurationsaufgaben, eigene Nutzdatenkanäle und verbindungsspezifische Zuordnung von Registry-IDs für serverseitige Portierungen von Client-Mods. |
| `services` | 9 | 1.0 | Dienste, die ein Plugin exportiert und andere aufrufen, auch zwischen nativen und WASM-Plugins. |
| `plugin_events` | 10 | 1.0 | Ereignisse, die ein Plugin definiert und auslöst und die andere Plugins abonnieren. Für native Plugins und WebAssembly-Plugins verfügbar, für andere Laufzeitumgebungen nicht. |
| `management_rpc` | 11 | 1.0 | Methoden, die ein Plugin der JSON-RPC-API des Verwaltungsservers hinzufügt. |
| `resource_packs` | 12 | 1.8 | Ressourcenpakete, die ein Plugin im laufenden Betrieb veröffentlicht und die Spieler über den Serverport oder die vom Betreiber angegebene Adresse herunterladen. |
| `live` | 14 | 1.22 | Eine aktive Instanz behält ihren Speicher zwischen den Aufrufen des Plugins, ausgenommen Weltgenerierung und rohe Pakete. Ihre Funktionen lesen und ändern die Welt unmittelbar. Nur für native Plugins. |
| `feature_types` | 15 | 1.22 | Feature-Typen des Plugins für Datenpakete zur Weltgenerierung. Auch eine vorkompilierte native Bibliothek erhält diese Funktion. |
| `storage_jobs` | 17 | 1.44 | Aufträge für einen `storage_claim`-Provider: Der Server teilt ihm mit, welche Datensätze er bald liest, führt die vom Provider vergebene Arbeit in anderen Threads aus und fragt nach Wartungsarbeiten, solange sonst nichts ansteht. Die Operationen stehen im Leitfaden für Speicherprovider. |
| `data_folder` | 13 | 1.20 | Ein Ordner unter `plugins/`, den das Plugin synchron liest und beschreibt, etwa sein bisheriger Ordner als Java-Plugin. |
| `web` | 16 | 1.28 | Webseiten über den Port des Servers oder einen vom Betreiber festgelegten Port, die ein Programm auf diesem Rechner beantwortet. Ein Host mit `plugin-web=false` hat das Merkmal nicht. |
| `complete_worldgen` | 18 | 1.132 | Nur --render-generator und --check-generator mit einem Plugin bieten diese Stufe an. Auf einem Server ist sie nicht verfügbar. |

## Berechtigungen {#capabilities}

Ein Plugin fordert seine Berechtigungen in `plugin.toml` an. Standardmäßig erhält es alle, die der Betreiber in `plugins/capabilities.toml` nicht verweigert. Für `ore_settings`, `recovery_read`, `recovery_history`, `recovery_write`, `recovery_compensate` und `pause_hold` ist dort immer eine ausdrückliche Freigabe nötig. Bei `require-trusted-plugins=true` genügt für die entsprechend gekennzeichneten Berechtigungen die Anforderung. Die anderen muss der Betreiber dort freigeben oder, soweit zulässig, das Plugin in `trusted-plugins` eintragen (D15, D2514).

| Berechtigung | Bit | Auf Anfrage erteilt | Erlaubt |
| --- | --- | --- | --- |
| `events` | 0 | ja | Ereignisse abonnieren und ihr Ergebnis ändern. |
| `commands` | 1 | ja | Befehle registrieren und den Absendern antworten. |
| `world_write` | 2 | ja | Blöcke, Blockentitäten, Entitäten und Inventare ändern. |
| `player_admin` | 3 | ja | Spieler vom Server werfen, auf andere Server übertragen, ihren Spielmodus oder ihre Fähigkeiten ändern und ihnen Berechtigungen geben, auch die für alle Minecraft-Befehle wie `/op`. Bei `require-trusted-plugins=true` zählt ein auf true gesetzter Knoten eines Minecraft-Befehls oder `minecraft.commandblock` nur, wenn das Plugin auch `session_op` hat. |
| `persistence` | 4 | ja | Dauerhafte Daten und Sitzungsdaten zusammen mit der Welt speichern (D36). |
| `messaging` | 5 | ja | Nachrichten an andere Plugins senden, Plugin-Ereignisse definieren sowie Dienste exportieren und aufrufen. |
| `virtual` | 6 | ja | Spielern rein paketbasierte Objekte und virtuelle Container anzeigen. |
| `files` | 7 | ja | Dateien im eigenen Plugin-Ordner lesen und schreiben. |
| `sqlite` | 8 | ja | Die eigene SQLite-Datenbank des Plugins verwenden. |
| `registries` | 9 | nein | Eigene Inhalte registrieren. Das verändert gespeicherte Welten und die Anforderungen an die Clients. Außerdem ein Datenpaket hinzufügen, das die Spieldaten ändert, solange das Plugin geladen ist. |
| `providers` | 10 | nein | Ein Spielsystem um eigene Logik erweitern oder ersetzen. Bei `require-trusted-plugins=true` zählt die Zustimmung eines Berechtigungsproviders zu einem Minecraft-Befehl nur, wenn das Plugin auch `session_op` hat. Eine Ablehnung gilt immer. |
| `dynamic_worlds` | 11 | nein | Welten erstellen und entladen. |
| `console` | 12 | nein | Befehle als Serverkonsole ausführen und Funktionen, Strukturen und Weltgenerierung, die Befehle ausführen können, in ein vom Plugin erstelltes Datenpaket aufnehmen. |
| `net_http` | 13 | nein | HTTP- und HTTPS-Anfragen an andere Hosts senden. |
| `sockets` | 14 | nein | TCP-, UDP- und WebSocket-Verbindungen öffnen. |
| `raw_packets` | 15 | nein | Rohe Pakete von und zu Clients lesen, ändern und verwerfen, selbst rohe Pakete senden und Handshakes verändern. |
| `auth` | 16 | nein | Als Authentifizierungsanbieter über Anmeldungen entscheiden oder einen Spieler unter einem anderen Namen oder einer anderen UUID beitreten lassen. |
| `modded_clients` | 17 | nein | Eigene Nutzdatenkanäle und Konfigurationsaufgaben registrieren, eigene Nutzdaten senden und Registry-IDs je Verbindung neu zuordnen. Außerdem lassen sich Gegenstände ohne `base` registrieren, die nur modifizierte Clients anzeigen, Blöcke, die einem Vanilla-Client anders angezeigt würden als auf dem Server, sowie Entitäten, deren Abmessungen von ihrer Vanilla-Vorlage `template` abweichen. |
| `session_op` | 18 | nein | Die Operatorstufe verbundener Spieler bis zur Trennung überschreiben. Bei `require-trusted-plugins=true` braucht ein Plugin diese Berechtigung auch, um Spielern mit `player_set_permissions` Minecraft-Befehle zu geben. In diesem Modus ist selbst für vertrauenswürdige Plugins eine ausdrückliche Freigabe nötig. Auch ein Berechtigungsprovider braucht sie dann, damit seine Zustimmung zu einem Minecraft-Befehl zählt. Mit `require-trusted-plugins=true` ist also immer eine Freigabe durch den Operator erforderlich. |
| `management_rpc` | 19 | nein | Methoden für die JSON-RPC-API des Verwaltungsservers registrieren. Seine Clients rufen sie mit dem gemeinsamen Verwaltungsschlüssel auf. |
| `moderation` | 20 | nein | Spielersperren abfragen, verhängen und unter bestimmten Bedingungen aufheben. |
| `mine_as_player` | 21 | nein | Weitere Abbauaktionen im Überlebensmodus anfordern, nachdem ein Spieler einen Block abgebaut hat. Bei `require-trusted-plugins=true` ist selbst für vertrauenswürdige Plugins eine ausdrückliche Freigabe nötig. |
| `protect_mining` | 22 | nein | Den Blockabbau durch Spieler verhindern, bevor der Block entfernt wird. Bei `require-trusted-plugins=true` ist selbst für vertrauenswürdige Plugins eine ausdrückliche Freigabe nötig. |
| `action_audit` | 23 | nein | Daten von Blockentitäten und Inventaren in Aktionsprotokollen einsehen und den Blockabbau vor der Simulation verhindern. Bei `require-trusted-plugins=true` ist selbst für vertrauenswürdige Plugins eine ausdrückliche Freigabe nötig. |
| `udp_listen` | 24 | nein | UDP-Datagramme im laufenden Betrieb empfangen und kürzlich aktiven Gegenstellen antworten. Bei `require-trusted-plugins=true` ist selbst für vertrauenswürdige Plugins eine ausdrückliche Freigabe nötig. |
| `mine_from_origin` | 25 | nein | `try_break_as_player` außerhalb der normalen Reichweite zulassen, bis zu 16 Blöcke von der ursprünglichen Abbaustelle entfernt oder bis zu der vom Operator für das Plugin festgelegten Entfernung. Erfordert zusätzlich `mine_as_player`. Bei `require-trusted-plugins=true` müssen beide Berechtigungen selbst für vertrauenswürdige Plugins ausdrücklich erteilt werden. |
| `mining_observer` | 26 | nein | Begrenzte Beobachtungsdaten zum Blockabbau und zur Darstellung benachbarter Blöcke lesen. Im strengen Modus brauchen selbst vertrauenswürdige Plugins eine ausdrückliche Freigabe. |
| `visibility_control` | 27 | nein | Für einen lokalen Spieler vorübergehend strengere Sichtbarkeitsregeln verwalten. Im strengen Modus brauchen selbst vertrauenswürdige Plugins eine ausdrückliche Freigabe. |
| `whole_world` | 28 | nein | Aus jedem Aufruf auf alle Spieler, Blöcke und Entitäten des Servers zugreifen. Ereignisse, Befehle, Aufgaben, Nachrichten und asynchrone Ergebnisse des Plugins werden im Gültigkeitsbereich `server` auf einem einzigen Thread verarbeitet, während keine Region einen Tick ausführt. |
| `live` | 31 | nein | Speicher zwischen Aufrufen behalten und auf dem Serverthread ohne Tick-Budget direkt auf alle Welten, Entitäten und Spieler schreibend zugreifen. Plugins mit dieser Berechtigung müssen nativ und mit SDK 1.22 oder neuer erstellt sein, sonst werden sie nicht geladen. |
| `hold_tick` | 30 | nein | Bis zu 5 Sekunden für einen Tick beanspruchen, wie es bei Code für Paper vorkommen kann. Andere Plugins würden bereits beim Erreichen ihres Tick-Budgets gestoppt. Der Server wartet auf das Plugin und vermerkt solche Wartezeiten im Log. Bei `require-trusted-plugins=true` muss der Operator dies erlauben oder das Plugin als vertrauenswürdig einstufen. |
| `data_folder` | 29 | nein | Den unter `data_folder` in `plugin.toml` angegebenen Ordner `plugins/<data_folder>/` mit synchronen Aufrufen lesen und beschreiben. Bei `require-trusted-plugins=true` muss der Operator dies erlauben oder das Plugin als vertrauenswürdig einstufen. |
| `world_files` | 61 | nein | Mit `world_file_open` die Dateien aller Welten auf diesem Server lesen. Dazu gehören Inventar, Endertruhe und Position jedes Spielers. Bei `require-trusted-plugins=true` ist die Freigabe durch den Operator oder ein vertrauenswürdiges Plugin nötig. |
| `server_log` | 62 | nein | Jede Zeile hören, die der Server ins Log schreibt, über das Ereignis `log_lines`. Das Log kann Privates enthalten: die IP-Adressen von Spielern, was sie sagen und welche Befehle sie ausführen, samt Passwörtern darin. Bei `require-trusted-plugins=true` ist die Freigabe durch den Operator oder ein vertrauenswürdiges Plugin nötig. |
| `tcp_listen` | 60 | nein | TCP-Ports öffnen und eingehende Verbindungen annehmen, soweit `listen` in `plugins/capabilities.toml` es erlaubt. Bei `require-trusted-plugins=true` ist selbst für vertrauenswürdige Plugins eine ausdrückliche Freigabe nötig. |
| `web` | 32 | nein | Webanfragen von außen an ein Programm auf diesem Rechner weiterleiten, das zuvor nur dieser Rechner erreichen konnte. |
| `reserved_loot` | 33 | nein | Ungeöffnete Truhen und Fässer anhand ihrer Beutetabelle reservieren. Im strengen Modus brauchen selbst vertrauenswürdige Plugins eine ausdrückliche Freigabe. |
| `ore_settings` | 34 | nein | Ändert vier Erzeinstellungen in `calcite.properties` für den nächsten Start. Der Betreiber muss dies ausdrücklich erlauben, auch bei vertrauenswürdigen Plugins mit `require-trusted-plugins=false`. |
| `pause_hold` | 35 | nein | Lässt einen leeren Server weiterticken. Auch bei vertrauenswürdigen Plugins ist eine ausdrückliche Freigabe durch den Betreiber nötig. Ein Verbot hat Vorrang. |
| `broadcast_filter` | 36 | nein | Systemnachrichten von `server_broadcast` lesen und filtern, einschließlich Berechtigung und Empfänger. Im strengen Modus müssen Betreiber dies auch vertrauenswürdigen Plugins ausdrücklich erlauben. |
| `recovery_read` | 37 | nein | Momentaufnahmen und Ergebnisse der Wiederherstellung lesen. In beiden Modi muss der Betreiber dies ausdrücklich erlauben, auch für vertrauenswürdige Plugins. Eine Ablehnung hat Vorrang. |
| `recovery_history` | 38 | nein | Übernommene Inventaränderungen und Todesfälle verfolgen. In beiden Modi muss der Betreiber dies ausdrücklich erlauben, auch für vertrauenswürdige Plugins. Eine Ablehnung hat Vorrang. |
| `recovery_write` | 39 | nein | Eine Wiederherstellung mit Prüfung des aktuellen Zustands anfordern. In beiden Modi muss der Betreiber dies ausdrücklich erlauben, auch für vertrauenswürdige Plugins. Eine Ablehnung hat Vorrang. |
| `recovery_compensate` | 40 | nein | Einem Plugin mit Schreibzugriff auf die Wiederherstellung erlauben, Entschädigungen zu gewähren. In beiden Modi muss der Betreiber dies ausdrücklich erlauben, auch für vertrauenswürdige Plugins. Eine Ablehnung hat Vorrang. |

### Importe nach Berechtigung {#imports-by-capability}

Importiert eine `plugin.wasm` eine dieser `calcite_v1`-Funktionen, muss sie die zugehörige Berechtigung in `plugin.toml` anfordern. Das Plugin-Verzeichnis gleicht die Importe eines Uploads vor der Prüfung mit dieser Tabelle ab. Nicht aufgeführte Funktionen benötigen keine Berechtigung.

| Berechtigung | Importe |
| --- | --- |
| `events` | `event_subscribe`, `event_lookup`, `event_subscribe_filtered`, `event_set_required`, `event_levels` |
| `commands` | `command_register`, `command_add`, `command_remove` |
| `world_write` | `player_teleport`, `entity_spawn`, `entity_remove`, `entity_teleport`, `entity_set_velocity`, `entity_damage`, `entity_heal`, `entity_add_effect`, `entity_nbt_merge`, `block_set`, `blocks_write`, `block_entity_nbt_merge`, `chunk_section_write`, `inventory_set`, `team_create`, `team_remove`, `team_format`, `player_set_team`, `entity_remove_effect`, `player_heal`, `container_set_loot_table`, `player_merchant_reset`, `player_give_experience`, `player_set_food`, `world_set_border_size`, `world_set_border_center`, `world_set_pvp`, `world_set_spawning`, `world_set_difficulty`, `world_set_time`, `world_set_weather`, `terrain_request`, `world_restore`, `player_grant_sequence`, `player_grant_items`, `player_teleport_cost`, `player_equipment_effects`, `world_guards_set`, `world_edit`, `world_edit_read`, `world_edit_end`, `world_copy`, `player_teleport_cost_points`, `player_give_levels`, `player_set_experience`, `block_decay_leaves`, `chunk_load`, `player_move_by`, `crafting_transfer`, `world_guards_read`, `player_merchant_preview`, `player_item_sequence`, `player_item_transaction`, `player_set_enchantment_seed`, `player_set_post_effects`, `player_change_post_effect`, `player_resend_post_effects`, `entity_swing`, `entity_hurt_animation`, `player_spin_attack`, `projectile_hit_entity`, `player_teleport_request`, `entity_nbt_remove`, `player_ally_rules`, `player_set_ally_rule`, `player_remove_ally_rule`, `entity_damage_with`, `world_set_void_damage`, `terrain_request_batch`, `entity_display_update`, `player_drop_slot`, `player_drop_stack`, `world_drop_item`, `world_feature_preview`, `world_set_game_rule`, `world_set_border_effects`, `scoreboard_change`, `player_advancement_change`, `menu_open`, `menu_close`, `menu_set_title`, `menu_set_property`, `player_select_slot`, `player_set_cooldown`, `recipe_add`, `recipe_remove`, `recipe_reset`, `recipe_book_change`, `menu_set_offers`, `entity_act`, `world_act`, `block_act`, `world_change`, `map_change`, `menu_leave`, `block_update`, `chunks_load`, `connection_go_on`, `connection_act`, `advancement_load`, `advancement_remove`, `player_add`, `brew_mix_add`, `brew_mix_remove`, `brew_mix_reset` |
| `player_admin` | `player_set_game_mode`, `player_kick`, `player_transfer`, `player_set_abilities`, `player_reconfigure`, `player_change_server`, `player_run_command`, `player_set_permissions`, `player_run_command_now`, `permission_answers` |
| `persistence` | `data_read`, `data_write`, `data_remove`, `player_data_read`, `player_data_write` |
| `messaging` | `event_define`, `event_fire`, `message_send_plugin`, `service_export`, `service_lookup`, `service_call`, `server_plugins`, `plugin_services`, `plugin_description` |
| `virtual` | `inventory_open_virtual`, `virtual_create`, `virtual_update`, `virtual_show`, `virtual_hide`, `virtual_destroy`, `player_set_prefix`, `player_set_prefix_layer`, `player_open_book`, `inventory_track_virtual`, `inventory_edit_virtual`, `inventory_close_virtual`, `inventory_set_virtual_title`, `player_set_skin`, `player_reset_skin`, `inventory_set_virtual_interactive`, `player_set_suffix`, `pause_dialog_set`, `dialog_show`, `world_set_biome_remap`, `world_clear_biome_remap` |
| `files` | `async_file` |
| `sqlite` | `async_sql` |
| `registries` | `registry_register`, `block_states_register`, `recipe_register`, `data_pack_file`, `loot_table_add`, `data_pack_put`, `data_pack_read` |
| `providers` | `provider_claim`, `permission_invalidate`, `mob_navigate`, `mob_stop`, `mob_look_at`, `mob_set_target`, `mob_attack`, `goal_remove`, `goal_move`, `goal_add`, `path_malus_set`, `path_block_type_set`, `provider_claim_ops`, `worldgen_claim`, `brain_sensor_edit`, `brain_behavior_edit`, `worldgen_generator` |
| `dynamic_worlds` | `world_create`, `world_unload`, `storage_claim`, `world_open_state`, `storage_file_read`, `storage_file_replace`, `storage_file_rename`, `storage_file_remove`, `storage_file_sync`, `world_snapshot`, `world_rollback`, `world_delete`, `storage_file_read_at`, `storage_file_write_at`, `storage_file_size`, `storage_current_handle`, `world_template_list`, `world_regenerate`, `world_open`, `world_close`, `terrain_next`, `terrain_make`, `world_move_out`, `world_remove`, `world_clone` |
| `console` | `command_run_console`, `server_set_setting`, `command_run_now` |
| `net_http` | `async_http`, `player_profile_by_name`, `player_profile_by_uuid` |
| `sockets` | `async_socket`, `async_start_tls` |
| `raw_packets` | `packet_intercept`, `packet_read`, `packet_replace`, `packet_cancel`, `packet_send`, `handshake_read`, `handshake_replace`, `packet_intercept_for`, `connection_translate`, `frame_replace`, `frame_emit`, `connection_protocol_set`, `connection_disconnect`, `connection_set_encryption`, `connection_set_compression`, `connection_login_complete`, `registry_remap_fallback`, `connection_server_steers`, `connection_clicks_by_item`, `connection_use_once`, `connection_resend`, `connection_resend_chunk`, `connection_resend_light`, `frame_next`, `connection_loads_pack` |
| `auth` | `auth_complete` |
| `modded_clients` | `channel_register`, `custom_payload_send`, `config_task_register`, `config_task_finish`, `registry_remap`, `custom_payload_channel`, `pack_registry_send`, `recipe_stream`, `recipe_holders_stream`, `net_payload_kind`, `channel_open`, `channel_close`, `player_send_payload`, `channel_open_quietly` |
| `session_op` | `player_set_op_level`, `player_clear_op_level` |
| `management_rpc` | `rpc_register` |
| `moderation` | `player_ban_create`, `player_ban_read`, `player_ban_pardon`, `access_read`, `access_change` |
| `mine_as_player` | `try_break_as_player`, `break_blocks_as_player`, `break_batch_result` |
| `action_audit` | `world_changes_watch`, `world_changes_read` |
| `udp_listen` | `async_udp_listen` |
| `mining_observer` | `player_mining_views`, `mining_visibility_settings`, `mining_visibility_stats` |
| `visibility_control` | `player_visibility_profile`, `player_set_visibility_profile` |
| `whole_world` | `argument_look` |
| `live` | `live_event`, `live_block_get`, `live_blocks_read`, `live_block_set`, `live_block_break`, `live_block_update`, `live_signal`, `live_signal_set`, `live_tick_schedule`, `live_block_entity_read`, `live_block_entity_write`, `live_chunk_state`, `live_worlds`, `live_world`, `live_clip`, `live_collide`, `live_level_event`, `live_destroy_progress`, `live_sound`, `live_particles`, `live_game_event`, `live_explode`, `live_drops`, `live_loot`, `live_light`, `live_biome`, `live_survives`, `live_entities`, `live_entity`, `live_entity_by_uuid`, `live_entity_spawn`, `live_item_spawn`, `live_entity_remove`, `live_entity_place`, `live_entity_move`, `live_entity_motion`, `live_entity_set`, `live_entity_read`, `live_entity_write`, `live_entity_kept`, `live_entity_keep`, `live_entity_client`, `live_entity_slot`, `live_entity_hurt`, `live_entity_ride`, `live_entity_riders`, `live_entity_stack`, `live_entity_stack_set`, `live_watchers`, `live_chunk_watchers`, `live_player`, `live_player_stack`, `live_player_stack_set`, `live_player_give`, `live_player_cooldown`, `live_player_grant`, `live_player_stat_add`, `live_player_using`, `live_menu_open`, `live_menu_slots`, `live_menu_slot`, `live_menu_number`, `live_menu_close`, `live_container`, `live_container_read`, `live_container_set`, `live_container_side`, `live_container_may`, `live_tag`, `live_resources`, `live_resource`, `live_item`, `live_burn_time`, `live_act`, `live_stack_encode`, `live_stack_decode`, `live_stack_json`, `live_may_build`, `live_craft`, `live_player_stacks`, `live_block_shape`, `live_block_entity_client`, `live_portal_exit`, `live_entity_effect`, `live_fluid_tick`, `live_scores`, `live_objective_add`, `live_score_set`, `live_player_stat_value`, `live_text_resolve`, `live_entity_level`, `live_entity_box`, `live_entity_seat`, `live_entity_held`, `live_entity_spawn_data`, `live_entity_numbered`, `live_entity_extra`, `live_entity_watch`, `live_block_projectile`, `live_entity_attacked`, `live_entity_event`, `live_tree`, `live_entity_through`, `live_dispense`, `live_entity_block_effects`, `live_may_build_as`, `live_block_boxes`, `live_may_use`, `live_entity_swing`, `live_map`, `live_map_mark`, `live_map_unmark`, `live_map_mark_data`, `live_data_fix`, `live_block_placed`, `live_guarded`, `live_chunk_pause`, `live_storage_read`, `live_storage_move`, `live_entity_swing_animation`, `live_entity_get`, `live_entity_hurt_animation`, `live_minecart_explode`, `live_raider`, `live_raider_join`, `live_raider_leave`, `live_player_hook`, `live_hook_pull`, `live_hook_retrieve`, `live_craft_preview`, `live_item_info`, `live_fluid_info`, `live_sign_editor`, `live_sign_editor_set`, `live_explode_with_source`, `live_score_triggerable`, `live_score_set_triggerable`, `live_player_stack_cooldown`, `live_environment`, `live_environment_at`, `live_entity_sounds`, `live_clip_hits`, `live_entity_weapon`, `live_player_stat_edit`, `live_team`, `live_team_of`, `live_team_entry`, `live_team_members`, `live_team_edit`, `live_team_move`, `live_spawner`, `live_cart_spawner`, `live_spawner_edit`, `live_cart_spawner_edit`, `live_spawner_reset`, `live_cart_spawner_reset`, `live_trial_spawner`, `live_entity_active_item`, `live_actor_controls`, `live_projectile_state`, `live_arrow_edit`, `live_projectile_can_hit`, `live_objective`, `live_objective_edit`, `live_score`, `live_score_edit`, `live_score_reset`, `live_equipment_apply`, `live_conversion_state`, `live_conversion_edit`, `live_mob_timer`, `live_mob_timer_set`, `live_creeper_fuse`, `live_creeper_fuse_edit`, `live_bee_timers`, `live_bee_timers_edit`, `live_explode_at`, `live_storage_slot_move`, `live_player_revoke`, `live_scoreboard_names`, `live_display_slot`, `live_objective_remove`, `live_team_page`, `live_entry_reset`, `live_item_storage_read`, `live_item_storage_move`, `live_mob_link`, `live_mob_link_set`, `live_mob_spot`, `live_mob_spot_set`, `live_raids`, `live_raid_heroes`, `live_raid_set` |
| `hold_tick` | `async_wait` |
| `data_folder` | `data_folder_read`, `data_folder_write`, `data_folder_append`, `data_folder_stat`, `data_folder_list`, `data_folder_make`, `data_folder_remove`, `data_folder_rename`, `database_open`, `database_close`, `database_run`, `database_prepare`, `database_step`, `database_reset`, `database_set`, `database_columns`, `database_copy`, `database_result`, `data_folder_space`, `data_folder_set_modified`, `world_folder_stat`, `world_folder_list`, `data_folder_read_part` |
| `world_files` | `world_file_open`, `world_file_read`, `world_file_close` |
| `tcp_listen` | `async_tcp_listen` |
| `web` | `web_route`, `web_url` |
| `ore_settings` | `ore_setting` |
| `pause_hold` | `server_pause_hold` |
| `recovery_read` | `recovery_query`, `recovery_result` |
| `recovery_history` | `recovery_watch` |
| `recovery_write` | `recovery_apply` |

## Exporte {#exports}

| Symbol | C-Signatur | Rückgabewert | Funktion |
| --- | --- | --- | --- |
| `calcite_v1_plugin_abi` | `uint32_t calcite_v1_plugin_abi(void)` | Die ABI-Version, mit der das Plugin kompiliert wurde, als `major << 16 \| minor`. | Wird vor allem anderen gelesen. Weicht die Hauptversion des Plugins von der des Hosts ab, lehnt der Host das Plugin mit einer klaren Meldung ab (D35). |
| `calcite_v1_bind` | `uint32_t calcite_v1_bind(const CalciteHostV1* host)` | Bei Erfolg die ABI-Version des Plugins, bei ungültiger Tabelle oder abweichender Hauptversion 0. | Nur für native Plugins. Übergibt dem Plugin die Host-Tabelle. Die native Adapterschicht des SDK speichert sie und führt darüber Aufrufe aus. Der Host ruft die Funktion einmal nach `calx_init` und vor `on_load` auf. Nur nativ. |
| `calcite_v1_on_load` | `int32_t calcite_v1_on_load(uint64_t ctx)` | Bei Erfolg null oder größer. Bei negativem Status schlägt das Laden fehl und der Host protokolliert den Fehler. | Beim Laden des Plugins in einem globalen Kontext der Ladephase. Registriere hier Befehle, Berechtigungen, Ereignisse, Registrys, Provider und Dienste. |
| `calcite_v1_on_unload` | `int32_t calcite_v1_on_unload(uint64_t ctx)` | Bei Erfolg null oder größer. | Beim Entladen des Plugins im globalen Kontext vor einer Neuladung, der Übergabe bei einem Hot Restart oder dem Herunterfahren. Daten des Hosts verbleiben beim Host. |
| `calcite_v1_on_call` | `int32_t calcite_v1_on_call(uint64_t ctx, uint32_t kind, uint64_t target, uint32_t input_len)` | Bei Erfolg null oder größer. Ein negativer Status zählt als Fehler für die automatische Deaktivierung (D25). | Alle weiteren Aufrufe vom Host an das Plugin: Ereignisse, Befehle, Aufgaben, Nachrichten, Provider-Operationen, Dienste, abgeschlossene asynchrone Vorgänge, Pakete und Konfigurationsaufgaben. |
