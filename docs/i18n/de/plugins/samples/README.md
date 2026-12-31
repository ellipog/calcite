---
title: Beispielplugins
description: Homes, Chat Filter, Teleport Requests, Zombie Heart, Supply Drops und Keeper mit dem Plugin-SDK kompilieren.
---

# Beispielplugins

Mit dem Plugin-SDK kannst du diese sechs Plugins als native Bibliotheken oder als WebAssembly-Module kompilieren. Calcite testet beide Varianten auf einem Testserver. Die [Host-API für Plugins](../api/HOST_API.md) und die zugehörigen Anleitungen erklären die verwendeten Attribute und Aufrufe.

| Plugin | Was es demonstriert | Datei |
| --- | --- | --- |
| Homes | Befehle, dauerhafte Spielerdaten und Teleportation | [`homes/homes.calx`](../../../../../plugins/samples/homes/homes.calx) |
| Chat Filter | Ereignisse, die Aktionen verhindern oder ändern können, und Zeichenkettenverarbeitung | [`chatfilter/chatfilter.calx`](../../../../../plugins/samples/chatfilter/chatfilter.calx) |
| Zombie Heart (eigene Mob-Beute) | Ereignisse für Entitäten und Beute, Erstellen eines Gegenstands | [`zombieheart/zombieheart.calx`](../../../../../plugins/samples/zombieheart/zombieheart.calx) |
| Teleport Requests (regionsübergreifende Teleportation) | Nachrichten zwischen Regionsinstanzen und Übergabe von Spielern an eine andere Region | [`tpa/tpa.calx`](../../../../../plugins/samples/tpa/tpa.calx) |
| Supply Drops (zeitgesteuertes Weltereignis) | Zeitplanung, globale Instanz und Nachrichten an alle Regionen | [`supplydrop/supplydrop.calx`](../../../../../plugins/samples/supplydrop/supplydrop.calx) |
| Keeper (Schutz, Protokollierung und Bearbeitung) | Schutzbereiche, Änderungsprotokoll und das Einreihen und Rückgängigmachen von Weltänderungen | [`keeper/keeper.calx`](../../../../../plugins/samples/keeper/keeper.calx) |

Standardmäßig erhält ein Plugin die im Manifest angeforderten Rechte. Eine gesonderte Freigabe brauchst du für die folgenden Beispiele nur bei `require-trusted-plugins=true`. Siehe [Berechtigungen und Limits](../../docs/plugins/capabilities-and-budgets.md).

Homes verwendet beim Kompilieren das SDK. Das Manifest findest du in [`homes/homes.toml`](../../../../../plugins/samples/homes/homes.toml), die Paketdefinition in [`homes/calx.toml`](../../../../../plugins/samples/homes/calx.toml).

Chat Filter verwendet [`chatfilter/chatfilter.toml`](../../../../../plugins/samples/chatfilter/chatfilter.toml) und [`chatfilter/calx.toml`](../../../../../plugins/samples/chatfilter/calx.toml). Kompiliere das Plugin im Verzeichnis `chatfilter/` mit `calx build --plugin chatfilter.calx` oder `calx build --target wasm32 chatfilter.calx`. Lege die Binärdatei neben `chatfilter.toml` ab. Die Einstellungen `words`, `action` (`mask`, `block` oder `strike`), `strikes_to_mute` und `mute_minutes` findest du in `plugins/chatfilter/config.toml`. Die Wortliste ist anfangs leer. Die Maskierung ändert nur die Anzeige beim Empfänger. Der signierte Text bleibt unverändert. Operatoren können `/chatfilter mute <player> [minutes]` und `/chatfilter unmute <player>` ausführen.

## Teleportanfragen {#teleport-requests}

Mit `/tpa <player>` fragst du einen anderen Spieler, ob du dich zu ihm teleportieren darfst. Er kann auf „Accept“ oder „Deny“ klicken oder `/tpaccept [player]` und `/tpdeny [player]` verwenden. Ohne Namen beziehen sich die beiden Befehle auf die neueste offene Anfrage. Alle drei Befehle erfordern `tpa.use`. Anfragen verfallen nach `expire_ticks` (standardmäßig 1200 Server-Ticks, etwa 60 Sekunden). Das Ziel ist die aktuelle Position des Empfängers, sobald die Zusage eintrifft. Hat einer der beiden Spieler den Server verlassen, entfällt die Teleportation.

[Manifest](../../../../../plugins/samples/tpa/tpa.toml) · [`calx.toml`](../../../../../plugins/samples/tpa/calx.toml)

Mit Zombie Heart können Zombies, die ein Spieler tötet, essbaren roten Farbstoff fallen lassen. Die Verzauberung Plünderung auf der beim Tod des Zombies gehaltenen Waffe erhöht die Chance. Kompiliere das Plugin in `zombieheart/` mit `calx build --plugin zombieheart.calx` oder `calx build --target wasm32 zombieheart.calx` und lege die Binärdatei neben [`zombieheart.toml`](../../../../../plugins/samples/zombieheart/zombieheart.toml) ab. Es benötigt die Berechtigung `registries`. Lege `chance`, `looting_bonus` und `heal` in `plugins/zombieheart/config.toml` fest.

Supply Drops platziert Beutetruhen in der Nähe angemeldeter Spieler und entfernt abgelaufene Truhen, die niemand geöffnet hat. Kompiliere das Plugin in `supplydrop/` mit `calx build --plugin supplydrop.calx` oder `calx build --target wasm32 supplydrop.calx`. [Erstelle das Paket](../../docs/plugins/packaging.md) mit [`supplydrop.toml`](../../../../../plugins/samples/supplydrop/supplydrop.toml) als `plugin.toml`. Nimm das mitgelieferte Verzeichnis `data/` ins native Paket auf oder kopiere es für beide Laufzeitumgebungen nach `plugins/supplydrop/data/`. Bei `require-trusted-plugins=true` lädt der Server das paketeigene `data/` nur, wenn das Plugin in `trusted-plugins` steht. Konfiguriere `every` und `lifetime` in Ticks, `min_players`, `radius` in Blöcken und `loot` in `plugins/supplydrop/config.toml`. Ist die gewählte Blockspalte nicht verfügbar, versucht das Plugin es in der Spalte des Spielers. Eine abgelaufene Truhe bleibt stehen, bis sich ein Spieler in einer Region befindet, die sie bearbeiten kann.

## Keeper {#keeper}

Keeper schützt mit `world_guards_set` einen festgelegten Bereich. Mit `world_changes_watch` und `world_changes_read` protokolliert es jede Blockänderung in dieser Welt samt Inhalt von Behältern und Blockentitäten im Serverlog. Es reiht eine Änderung an einem einzelnen Block per `world_edit` ein. Mit `/keeper undo` machst du sie anhand der gespeicherten Einträge rückgängig. Kompiliere Keeper in `keeper/` mit `calx build --plugin keeper.calx` oder `calx build --target wasm32 keeper.calx`, lege die Binärdatei neben [`keeper.toml`](../../../../../plugins/samples/keeper/keeper.toml) ab und definiere den Bereich in `plugins/keeper/config.toml`. Erteile die Rechte `action_audit` und `world_write` unter `[plugins.keeper]` in `plugins/capabilities.toml`, wenn `require-trusted-plugins=true` gesetzt ist. Die Befehle erfordern `keeper.admin`. [`keeper/README.md`](../../../../../plugins/samples/keeper/README.md) erklärt den Bereich, die Logeinträge und die Grenzen des Schutzes.

## Pack-Links {#pack-links}

Pack Links veröffentlicht Ressourcenpakete und stellt Spielern die Links bereit. `/pack` listet die Pakete auf. Ein Klick startet den Download im Browser. Der Befehl erfordert `packlink.use`.

Kompiliere [`packlink.calx`](../../../../../plugins/samples/packlink/packlink.calx) in `packlink/` mit `calx build --plugin packlink.calx` oder `calx build --target wasm32 packlink.calx`. Lege die Binärdatei neben [`packlink.toml`](../../../../../plugins/samples/packlink/packlink.toml) ab. Speichere fertige ZIP-Dateien oder Ordner mit einer `pack.mcmeta` in `plugins/packlink/files/` und trage sie in `plugins/packlink/config.toml` ein, zum Beispiel `packs = ["blocks.zip", "sounds"]`. Der Download läuft über den Spielport. Siehe [Ressourcenpakete](../../docs/plugins/resource-packs.md).

## Web-Link {#web-link}

Web Link stellt die Seiten eines Programms auf diesem Rechner unter der Adresse bereit, über die Spieler beitreten, und gibt ihnen einen Link dorthin. `/web` zeigt den Link an. Ein Klick öffnet ihn im Browser. Der Befehl erfordert `weblink.use`.

Kompiliere [`weblink.calx`](../../../../../plugins/samples/weblink/weblink.calx) in `weblink/` mit `calx build --plugin weblink.calx` oder `calx build --target wasm32 weblink.calx`. Lege die Binärdatei neben [`weblink.toml`](../../../../../plugins/samples/weblink/weblink.toml) ab. Lege in `plugins/weblink/config.toml` den Pfad `path` fest, etwa `"/"`, und mit `address` die Adresse des Programms, etwa `"127.0.0.1:8000"`. Bei `require-trusted-plugins=true` musst du die Berechtigung `web` erteilen. Siehe [Webseiten](../../docs/plugins/web-pages.md).

## Servers {#servers}

Servers bringt Spieler von einem Server eines [Netzwerks](../../docs/guide/network.md) zum anderen. Das Esc-Menü bekommt eine Schaltfläche, die die anderen Server auflistet, `/server` zeigt dieselbe Liste, und `/server <id>` führt direkt zu einem Server. Die Befehle erfordern `servers.use`.

Kompiliere [`servers.calx`](../../../../../plugins/samples/servers/servers.calx) in `servers/` mit `calx build --plugin servers.calx` oder `calx build --target wasm32 servers.calx`. Lege die Binärdatei und [`servers.toml`](../../../../../plugins/samples/servers/servers.toml) in `plugins/` des Netzwerks neben `network.toml` ab: Von dort bekommen sie alle Server. In `plugins/servers/config.toml` legen `button`, `title` und `icon` die Texte und das Symbol daneben fest, `icons` gibt Servern ein Symbol, etwa `["survival=iron_sword"]`, und `hidden` lässt Server in der Liste weg. Mit `require-trusted-plugins=true` braucht es die Freigaben `player_admin` und `virtual`.

## Beispiel für modifizierte Clients {#modded-client-showcase}

Kompiliere [`modded_showcase.calx`](../../../../../plugins/samples/modded_showcase/modded_showcase.calx) in `modded_showcase/` mit `calx build --plugin modded_showcase.calx` oder `calx build --target wasm32 modded_showcase.calx`. Lege die Binärdatei neben [`modded_showcase.toml`](../../../../../plugins/samples/modded_showcase/modded_showcase.toml) ab. Erteile die Berechtigungen `registries` und `modded_clients` unter `[plugins.modded_showcase]` in `plugins/capabilities.toml`.

Verwende einen Testserver. Clients müssen vor der Antwort auf „Select Known Packs“ den Kanal `modded_showcase:version` über `minecraft:register` anmelden, sonst können sie nicht beitreten. Der Server synchronisiert den Schadenstyp `modded_showcase:resonance` und sendet eine Versionsabfrage von einem Byte (`1`) auf `modded_showcase:version`. Der Client prüft den Registrierungseintrag und antwortet auf demselben Kanal mit seiner unterstützten Version als einzelnes Byte. Nur mit Version `1` lässt sich die Konfiguration abschließen. Der TCP-Test simuliert den Client. Eine Client-Mod für Fabric oder NeoForge ist nicht enthalten.

## Live-Showcase {#live-showcase}

[`live_showcase.calx`](../../../../../plugins/samples/live_showcase/live_showcase.calx) fügt ein Messgerät mit einer [Live-Instanz](../../docs/plugins/live-instance.md) hinzu. Bei jeder Benutzung steigt der Wert dieses Geräts und aller verbundenen Geräte um eins, bis er nach 15 wieder auf 0 springt. Die Geräte leuchten, zählen jede Sekunde um eins herunter und lassen sich mit einem Komparator auslesen. Die Werte werden in den Blockentitäten gespeichert. Mit `/give @s live_showcase:gauge` erhältst du ein Messgerät.

Kompiliere das Plugin in `live_showcase/` mit `calx build --plugin --release live_showcase.calx`. Es läuft nur nativ. Lege die Bibliothek neben [`live_showcase.toml`](../../../../../plugins/samples/live_showcase/live_showcase.toml) ab und kopiere für die Beutetabelle `data/` nach `plugins/live_showcase/data/`. Bei `require-trusted-plugins=true` sind die Berechtigungen `live` und `registries` erforderlich.

## Beispiele für Weltgenerierung, Mob-KI und Kampf {#world-generation-and-mob-aicombat-showcases}

- [Weltgenerierung](../../../../../plugins/samples/worldgen_showcase/README.md) ersetzt das Gelände der Oberwelt durch Granitrücken mit Dioritadern, deren Verlauf vom Seed abhängt.
- [Eroded highlands](../../../../../plugins/samples/worldgen_generator/README.md) erzeugt die ganze Oberwelt mit erodierten Bergen, Höhlen, Biomen und Dörfern.
- [Mob-KI und Kampf](../../../../../plugins/samples/mob_ai_showcase/README.md) lässt Zombies Schweine jagen und halbiert den Schaden, den die Zombies erleiden.

## Erkenntnisse aus den Entwürfen {#what-the-drafts-found}

Die ersten Entwürfe der fünf Beispiele verwendeten eine ausgedachte Calx-Syntax (`P0.1`). Damals gab es weder den Compiler noch den Host. Die folgenden Erkenntnisse verwenden die Namen und die Syntax der Entwürfe. Die daraus abgeleiteten Entscheidungen findest du in [`../../docs/decisions.md`](../../../../decisions.md).

1. **Regionen speichern keinen Plugin-Zustand (D42).** Regionen teilen sich und verschmelzen wieder (D22). Bei regional gespeichertem Zustand müssten Plugins diese Vorgänge selbst nachvollziehen. Keines der fünf Beispiele brauchte das. Der Zustand gehört zu Spielern, Chunks oder Entitäten und wandert mit ihnen mit. Alternativ liegt er in der globalen Instanz oder in der Konfiguration. Auf die daraus abgeleiteten Werte greifen alle nur lesend zu.
2. **Views und Handles (D43).** `Player`, `Region`, Chunkdaten und andere aktive Objekte sind *Views*. Diese Referenzen lassen sich weder speichern noch in Closures festhalten oder versenden. Sie gelten nur in dem Handler, der sie erhalten hat. So kann der Compiler die Regionsgrenzen prüfen. `PlayerRef` und andere Handles (D24) lassen sich speichern und versenden. Beim Auflösen erhältst du nur in der Region des Objekts eine View. Im Plugin-Code musst du keine Lebensdauer angeben.
3. **Später ausgeführte Closures dürfen nur übertragbare Werte erfassen.** Wenn eine Aufgabe oder ein Callback ausgeführt wird, kann der Spieler bereits die Region gewechselt haben. Deshalb erhält der Code eine neue View des Spielers (`p.after(...) |p| { ... }`). Der Compiler prüft die erfassten Werte.
4. **Zufall und Zeit kommen vom Host (D44).** Jedes Plugin hat pro Region und in der globalen Instanz je einen eigenen Zufallszahlengenerator. Dadurch ändert die Installation eines Plugins nichts an der nächsten Zufallszahl von Vanilla. `server.now()` liefert die Uhrzeit, die einmal zu Beginn des Ticks erfasst und im Eingabeprotokoll gespeichert wird. So stimmen auch Wiederholungen überein (D21).
5. **Der Chatfilter maskiert Text (D45).** Änderungen an signierten Chatnachrichten machen die Signatur ungültig. Der Filter markiert deshalb mit der Filtermaske von Vanilla die Bereiche, die der Client als `####` anzeigt. Der Host rechnet UTF-8-Bytebereiche in die vom Protokoll verwendeten UTF-16-Positionen um.
6. **Für die Zustellung von Nachrichten gelten klare Regeln (D46, D50).** Das Ziel verarbeitet eine Nachricht, sobald es das nächste Mal ausgeführt wird. Sendet eine Region während der Paketverarbeitung an `global`, geschieht das später im selben Tick. Nachrichten der globalen Instanz an eine Region kommen in deren Weltphase desselben Ticks an, Nachrichten zwischen Regionen im nächsten Tick. Nachrichten an Spieler folgen ihnen an ihren aktuellen Ort. Ist der Spieler offline, verfällt die Nachricht oder wartet mit `offline: keep` bis zur Anmeldung. Bei einer Positionsangabe ist die Region zuständig, der der Chunk bei der Zustellung gehört. Ist er nicht geladen, bestimmt der Absender mit `load: true`, dass er vor der Zustellung geladen wird. Mit `load: false` wartet die Nachricht, bis er das nächste Mal geladen wird.
7. **Ereignisse enthalten Momentaufnahmen aus anderen Regionen.** Ein Pfeil aus einer anderen Region kann einen Zombie töten. Deshalb enthält `EntityDeath` den Angreifer als `PlayerRef` und eine Kopie der Waffe. Der Handler muss nicht auf die andere Region zugreifen.
8. **Teleportationsanfragen werden an der Tick-Barriere verarbeitet.** `p.teleport(location)` und `p.teleport_to(player_ref)` laden bei Bedarf zuerst die Chunks und übergeben den Spieler an eine andere Region oder Dimension. `teleport_to` verwendet die Zielposition zum Zeitpunkt der Barriere. Fehler gehen an einen Callback in der Region des Spielers.
9. **Jede Region kann das Spielerverzeichnis lesen.** Zu Beginn jedes Ticks werden Namen, Handles, Welten und Positionen in einer festen Reihenfolge erfasst. Befehle lösen damit Spielerargumente auf, die globale Instanz wählt damit Spieler aus.
10. **Weniger Ereignisse entlasten die Handler.** `PlayerMoveBlock` wird nur ausgelöst, wenn ein Spieler einen neuen Block betritt. Auf anderen Servern verursachen Bewegungshandler am häufigsten Verzögerungen durch Plugins.
11. **Attribute brauchen Codegenerierung in Calx.** Fast alle hier verwendeten Funktionen der Host-API beruhen auf Attributen wie `@command`, `@save` und `@message`. Damit die Host-API nicht fest im Compiler verankert sein muss, können Bibliotheken in Calx inzwischen Attribute definieren, die beim Kompilieren Code erzeugen. Die SDK-Attribute verwenden diesen Mechanismus.
12. **Abgleich der globalen Systeme mit Vanilla (`P0.4`).** Entitätsselektoren (`@a[distance=..10]`, `@p`) und Argumente für Spielernamen müssen Spieler in allen Regionen berücksichtigen. Rundnachrichten müssen alle Regionen im selben Tick erreichen.
