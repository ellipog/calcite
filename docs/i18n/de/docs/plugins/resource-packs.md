---
title: Ressourcenpakete
description: Ressourcenpakete über ein Plugin veröffentlichen und den Spielern die Downloadadresse mitteilen.
---

# Ressourcenpakete

Dein Plugin kann bei laufendem Server Ressourcenpakete veröffentlichen. Die Spieler laden sie über denselben Port herunter, den sie zum Spielen verwenden. Weder dein Plugin noch der Serverbetreiber muss dafür einen Webserver betreiben. Prüfe mit `has_feature(FEATURE_RESOURCE_PACKS)`, ob der Host diese Funktion unterstützt.

Das folgende Plugin veröffentlicht beim Serverstart den Inhalt eines Ordners als Ressourcenpaket und teilt einem Spieler die Downloadadresse mit.

```calx
import calcite.{AbiError, GlobalCtx, LOG_LEVEL_WARN, RegionCtx}
import calcite.attrs.{command, io, on, plugin}
import calcite.kit.{Event, IoResult, PackSource, Source, Text, log, publish_pack}

@plugin(id: "lobby", name: "Lobby", version: "0.1.0")
pub struct Lobby {
    started: Started
    published: Published
    textures: Textures
}

@on("server_started")
pub fn started(ctx: GlobalCtx, _e: Event) ! AbiError {
    _ = try publish_pack(ctx, String("lobby"), PackSource.Folder(String("textures")), Published.callback())
}

@io
pub fn published(ctx: GlobalCtx, r: IoResult) ! AbiError {
    if not r.ok { try log(ctx, LOG_LEVEL_WARN, "{r.pack_name}: {r.error}") }
}

@command("textures")
pub fn textures(ctx: RegionCtx, src: Source) -> Text ! Text {
    let p = src.player() else fail Text.plain("Only players can download the pack.")
    let url = try ctx.resource_pack_url(try ctx.player_connection(p), String("lobby"))
    return Text.plain("Download: {url}")
}
```

Lege das Paket unter `plugins/lobby/files/textures/` ab. Die Datei `pack.mcmeta` muss direkt in diesem Ordner liegen. Das Beispiel benötigt die Berechtigungen `commands` und `events`. Für das Veröffentlichen selbst sind keine Berechtigungen erforderlich.

Das [Beispiel für Paketlinks](../../../../../plugins/samples/packlink/packlink.calx) veröffentlicht mehrere Pakete und zeigt dem Spieler für jedes Paket einen anklickbaren Link.

## Ressourcenpakete veröffentlichen {#publishing}

`kit.publish_pack(ctx, name, source, callback)` vereinfacht den Aufruf von `resource_pack_publish`. Du kannst die Funktion in globalen und regionalen Callbacks verwenden. Dabei stehen dir folgende Quellen zur Verfügung.

| Quelle | Inhalt des Pakets |
| --- | --- |
| `PackSource.File(path)` | Eine fertige ZIP-Datei unter `plugins/<id>/files/`, die Calcite unverändert ausliefert. |
| `PackSource.Folder(path)` | Ein Ordner im selben Verzeichnis, aus dem Calcite eine ZIP-Datei erstellt. Dateien und Ordner, deren Name mit einem Punkt beginnt, lässt Calcite aus. |
| `PackSource.Zip(bytes)` | Eine fertige ZIP-Datei, die das Plugin im Arbeitsspeicher hält. |
| `PackSource.Files(files)` | Dateien im Arbeitsspeicher des Plugins. Für jede Datei gibst du den Pfad im Paket und den Inhalt in Bytes an. Calcite erstellt daraus die ZIP-Datei. |
| `PackSource.Bundle(path)` | Eine fertige ZIP-Datei, die dem Plugin beiliegt: `PackSource.Bundle(String("lobby.zip"))` ist `assets/lobby.zip` in seiner `.calcite`-Datei. Lege sie direkt in `assets/` ab: Was dort in einem Unterordner liegt, wird allen Spielern angeboten. Benötigt Calcite 1.2. |

Die Verarbeitung läuft außerhalb des Ticks. Sobald das Paket verfügbar ist, wird der [`@io`](async-io.md)-Callback ausgeführt. Dann enthält `r.pack` die SHA-1-Prüfsumme, die Größe und den Pfad am Ende der Downloadadresse. Schlägt die Veröffentlichung fehl, ist `r.ok` falsch und `r.error` nennt die Ursache. In beiden Fällen enthält `r.pack_name` den Paketnamen.

- Der Name gilt nur innerhalb des Plugins und darf 1 bis 64 Zeichen lang sein. Erlaubt sind `a` bis `z`, `0` bis `9`, `_`, `-` und `.`. Zwei Plugins dürfen denselben Namen verwenden.
- Veröffentlichst du ein Paket erneut unter demselben Namen, ersetzt es das alte Paket, sobald das neue verfügbar ist. Schlägt die Veröffentlichung fehl, bleibt das alte Paket verfügbar.
- Ein Paket darf bis zu 250 MiB (128 MiB aus dem eigenen `assets/`-Ordner des Plugins) groß sein. Pro Plugin sind bis zu 128 Pakete mit einer Gesamtgröße von höchstens 1 GiB erlaubt.
- Der Browser speichert das Paket als `<name>.zip`. Über `file_name` kannst du einen anderen Dateinamen festlegen.
- Beim Neuladen des Plugins und bei einem Hot-Restart bleiben die Pakete erhalten. Nach einem normalen Serverstart musst du sie erneut veröffentlichen.

Calcite liefert eine eigene Kopie aus. Dein Plugin kann die ursprünglichen Dateien danach ändern oder löschen. Die Kopien liegen unter `cache/plugins/packs/`. Calcite löscht die jeweilige Kopie, wenn du das Paket ersetzt oder zurückziehst oder wenn das Plugin entladen wird. Beim Herunterfahren des Servers werden alle Kopien gelöscht. Entfernst du ein Plugin, bleiben keine Kopien davon zurück.

Mit `kit.packs(ctx)` listest du die aktuell veröffentlichten Pakete deines Plugins auf (`resource_pack_list`). Mit `ctx.resource_pack_withdraw(name)` ziehst du ein Paket zurück. Gib einen leeren Namen an, um alle Pakete zurückzuziehen. Bereits laufende Downloads werden abgeschlossen. Spieler, die das Paket schon geladen haben, behalten es.

## Downloadadresse {#the-address}

`ctx.resource_pack_url(connection, name)` liefert die Downloadadresse für einen bestimmten Spieler, zum Beispiel `http://play.example.org:25565/<sha1>.zip`. Die Adresse enthält den Host und den Port, die der Spieler beim Verbinden angegeben hat. Damit ist bekannt, dass der Spieler den Server darüber erreichen kann. Frage die Adresse für jeden Spieler neu ab und speichere sie nicht. Der Aufruf funktioniert in regionalen, globalen und Netzwerk-Callbacks sowie bei einem [Protokollübersetzer](raw-packets.md#protocol-translation-and-connection-state) im Aufruf von `frame`.

Hat der Serverbetreiber `plugin-resource-pack-url` festgelegt, beginnen alle Downloadadressen mit dem dort angegebenen Wert.

| Fehler | Ursache |
| --- | --- |
| `not_found` | Dein Plugin hat kein Paket mit diesem Namen oder das Paket ist noch nicht verfügbar. |
| `denied` | Die Adresse lässt sich nicht ermitteln. Entweder verwendet der Server Velocity-Forwarding oder die Hostangabe des Clients ist weder ein einfacher Hostname noch eine IP-Adresse. Der Betreiber muss `plugin-resource-pack-url` festlegen. |

Die Adresse enthält die SHA-1-Prüfsumme des Pakets. Ändert sich das Paket, erhält es eine neue Adresse. So verwechselt der Client keine alte Kopie mit der neuen Version. Bei einer HTTP-Anfrage mit dem Header `Range` liefert Calcite nur den angeforderten Teil des Pakets aus. Die Adresse ist kein Geheimnis. Jeder, der sie kennt, kann das Paket herunterladen. Lass deshalb alles weg, was Spieler nicht sehen dürfen.

Calcite bietet ein so veröffentlichtes Paket niemandem automatisch an. Dein Plugin entscheidet, wer die Adresse erhält und auf welchem Weg.

## Ein Ressourcenpaket für alle Spieler {#a-pack-for-every-player}

Sollen alle Spieler das Paket erhalten, brauchst du dafür keinen Plugin-Code. Lege die Dateien im Ordner `assets/` deines Plugins ab. Verwende wie bei jedem Ressourcenpaket einen Unterordner für den jeweiligen Namensraum, etwa `assets/lobby/textures/item/wand.png`. Lass `pack.mcmeta` weg. Calcite fasst die Inhalte der `assets/`-Ordner aller Plugins zu einem Paket zusammen und bietet es jedem Spieler beim Beitritt an. Spieler können das Angebot ablehnen. Dateien direkt in `assets/` sind vom Paket ausgenommen. Dasselbe gilt für die Dateien, die du mit `description_file` und `translations_file` für das [Plugin-Verzeichnis](packaging.md) angibst.

Der Serverbetreiber kann dieses Paket deaktivieren oder Pakete über eine andere Adresse bereitstellen. Mehr dazu findest du unter [Ressourcenpakete von Plugins](../guide/configuration.md#plugin-resource-packs).

Alle Funktionen findest du in der [API-Referenz für Ressourcenpakete](api/resource_pack.md).
