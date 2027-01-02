---
title: Welten und Blöcke
description: Welten suchen und erstellen, Weltgrenzen und Spielregeln ändern, Blöcke und Chunk-Abschnitte bearbeiten sowie Sounds und Partikel auslösen.
---

# Welten und Blöcke

Dein Plugin spricht jede geladene Dimension über ein eigenes `World`-Handle an. Für Blockzugriffe gibst du eine Welt und eine `BlockPos` innerhalb der aufrufenden Region an. Wie bei der [Weltgenerierung](worldgen.md) stehen die zur Laufzeit vergebenen Blockzustands-IDs für die Blöcke. Wenn Änderungen mehrerer Maschinen innerhalb eines Ticks voneinander abhängen, kann ein natives Plugin eine [Live-Instanz](live-instance.md) verwenden. Damit kann es Blöcke in jeder Welt sofort ändern.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event, Text, tell}

@plugin(id: "where", name: "Where", version: "0.1.0")
pub struct Where {
    join: Join
}

// Players who log in inside the Nether are told so.
@on("player_join")
pub fn join(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let here = try ctx.player_location(player)
    let nether = try ctx.world_by_name(String("minecraft:the_nether"))
    if here.world == nether.raw {
        let name = try ctx.world_name(nether)
        try tell(ctx, player, Text.plain("You are in {name}"))
    }
}
```

In Regionsaufrufen kannst du Welten nachschlagen sowie Blöcke und Höhenkarten lesen. Blöcke setzen kannst du dort ebenfalls, außer in Providern für [Mob-KI](providers.md#mob-ai), [Kampf](providers.md#combat) oder [Blockregeln](providers.md#block-rules). Bei einer [Berechtigungsprüfung](providers.md#permission-checks) ist keiner dieser Zugriffe möglich. Die Aufrufe liefern dann `wrong_phase`.

## Welten {#worlds}

| Aufruf | Rückgabewert | Fehler |
| --- | --- | --- |
| `world_by_name(name)` | Die geladene Welt zur angegebenen Dimensions-ID, etwa `minecraft:the_nether`. | `not_found`. Außerdem `wrong_phase`, wenn dem Host keine Weltliste vorliegt. |
| `world_name(world)` | Die Dimensions-ID der Welt. Funktioniert auch bei der Weltgenerierung. | `stale_handle`, wenn die Welt nicht geladen ist. |
| `world_top_y(world, x, z, heightmap)` | Die Y-Koordinate direkt über dem höchsten Block einer Spalte laut einer Vanilla-Höhenkarte wie `HEIGHTMAP_WORLD_SURFACE`. Die Berechnung berücksichtigt dieselben Blöcke wie `block_get`. | `bad_argument` für `HEIGHTMAP_WORLD_SURFACE_WG` und `HEIGHTMAP_OCEAN_FLOOR_WG`, die nur während der Chunk-Generierung vorliegen. `out_of_region` für eine andere Welt oder eine Spalte außerhalb der aufrufenden Region. `not_found`, wenn der Chunk der Spalte noch nicht vollständig geladen ist. `stale_handle`, wenn die Welt nicht geladen ist. `wrong_phase` in einem Provider für Berechtigungsprüfungen. |

## Welten erstellen {#creating-worlds}

Dein Plugin kann im laufenden Betrieb Welten erstellen, aus Vorlagen klonen, speichern, zurücksetzen und löschen. Diese Aufrufe laufen in der globalen Instanz und erfordern die Berechtigung `dynamic_worlds`. Fordert das Manifest sie an, wird sie gewährt, sofern der Serverbetreiber sie nicht verweigert. Bei `require-trusted-plugins=true` brauchst du eine ausdrückliche Freigabe per `grant` oder einen Eintrag für das Plugin in `trusted-plugins` (siehe [Berechtigungen](capabilities-and-budgets.md#capabilities)).

Jeder Aufruf reiht den Auftrag nur in die Warteschlange ein. Die Verarbeitung erfolgt außerhalb des Ticks. Bewahre das `World`-Handle auf und frage den Status in einem späteren Tick erneut ab.

| Aufruf | Funktion | Fehler |
| --- | --- | --- |
| `world_create(name, settings)` | Erstellt eine Welt im Namensraum des Plugins oder öffnet die bereits unter diesem Namen gespeicherte Welt. Das zurückgegebene Handle hat zunächst den Status „ausstehend“. | `denied` für den Namensraum eines anderen Plugins. `bad_argument` bei einem Namen mit mehr als 255 Bytes, einem ungültigen Ordnernamen, Einstellungen, die kein einzelnes Compound sind, einem fehlenden Schlüssel bzw. falschen Datentyp in den Einstellungen oder `like` zusammen mit `dimension_type`, `generator` oder `seed`. `bad_layout`, wenn die Einstellungen kein einzelnes NBT-Tag ergeben. `not_found` für ein `like`, das keine geladene Welt nennt. `conflict`, wenn die Welt bereits geladen ist oder gerade geladen wird. `unsupported` für `source` in Kombination mit einem anderen Wert für `storage`. `wrong_phase` beim Laden des Plugins, in einem Dienstaufruf oder in einem Ereignishandler während eines [Live-Aufrufs](live-instance.md). |
| `world_open_state(world)` | Liefert den Status an der letzten Tick-Grenze (`WORLD_OPEN_STATE_PENDING`, `WORLD_OPEN_STATE_READY` oder `WORLD_OPEN_STATE_FAILED`). Die Fehlerursache steht im Serverprotokoll. Erst wenn die Welt bereit ist, kannst du sie über ihren Namen finden. | `stale_handle` bei einem Handle, das nicht zu diesen Welten gehört, oder wenn die Welt nicht mehr existiert. |
| `world_unload(world, save)` | Speichert und entlädt eine vom Plugin erstellte Welt. `save` muss wahr sein. Solange du `pending` erhältst, wiederhole den Aufruf in späteren Ticks. | `conflict`, solange sich Spieler in der Welt befinden oder die Welt noch Chunks lädt oder speichert. Teleportiere die Spieler selbst hinaus und wiederhole den Aufruf. `bad_argument`, wenn `save` falsch ist. `denied` bei einer Welt eines anderen Plugins. `io_error`, wenn das Speichern scheitert. |
| `world_snapshot(world)` | Speichert und entlädt die Welt und erstellt anschließend eine Kopie. Diese ersetzt die bisherige Kopie. | Wie bei `world_unload`. Weitere Hinweise findest du unten. |
| `world_regenerate(world)` | Ersetzt vor der Neuerzeugung der leeren Welt den Schnappschuss. Einstellungen bleiben gleich. Wie bei `world_snapshot` abfragen. | Wie bei `world_snapshot`. Ein zweites Rettungsjournal führt zu `conflict`. Scheitert das Zurücksetzen nach dem Speichern, bleibt der neue Schnappschuss erhalten. |
| `world_rollback(world)` | Entlädt die Welt und stellt den Snapshot wieder her. | Wie oben. |
| `world_delete(world)` | Entlädt die Welt und löscht sie samt Snapshot. Die Vorlage bleibt erhalten. | Wie oben. |
| `world_open(name, settings)` | Öffnet eine Welt in einem beliebigen Namensraum, während der Aufruf wartet, und erstellt sie, wenn es keine gibt. Das Handle funktioniert sofort. | `conflict` für eine Welt, die offen ist oder gerade geöffnet wird. `bad_argument` wie bei `world_create`. `io_error`, wenn sie sich nicht erstellen oder lesen ließ. `wrong_phase` beim Laden, in einem Dienstaufruf und mitten in anderer Arbeit mit den Welten, etwa in einem Ereignis über einen Block, der sich von selbst ändert. `unsupported` in einem nativen Plugin und während Eingaben aufgezeichnet oder wiedergegeben werden. |
| `world_close(world, save)` | Schließt eine von einem Plugin geöffnete Welt, während der Aufruf wartet. Ohne `save` wird verworfen, was sich seit der letzten Speicherung geändert hat. Spieler, die derselbe Aufruf in eine andere Welt geschickt hat, sind vorher draußen. | `conflict`, solange ein Spieler in der Welt ist. `denied` für die Oberwelt und, wenn das Plugin kein `whole_world` hat, für den Nether oder das Ende des Servers. `io_error`, wenn sie sich nicht speichern ließ. Sonst wie `world_open`. |
| `world_remove(name)` | Löscht den Ordner einer nicht offenen Welt, während der Aufruf wartet. | `conflict` für eine Welt, die offen ist oder gerade geöffnet wird oder in deren Ordner eine andere Welt oder ein Link liegt. `denied` für die Oberwelt und, wenn das Plugin kein `whole_world` hat, für einen nicht vom Server angelegten Ordner. `not_found`, wenn es keinen gibt. `io_error`, wenn der Datenträger versagt. Sonst wie `world_open`. |
| `world_move_out(name, path)` | Verschiebt den Ordner einer nicht offenen Welt in den Datenordner des Plugins, während der Aufruf wartet, für ein Plugin, das die alte Welt behält, wenn es eine neue erstellt. | `conflict`, wenn am Pfad schon etwas liegt. `not_found`, wenn es die Welt nicht gibt oder der Ordner über dem Pfad fehlt. Sonst wie `world_remove` und `data_folder_make`. |
| `world_clone(from, to)` | Kopiert eine Welt unter einen neuen Namen, während der Aufruf wartet, mit Chunks, Mobs, Daten und Einstellungen. `world_open` öffnet die Kopie. Eine offene Welt wird zuerst gespeichert. | `conflict`, wenn der neue Name vergeben ist. Sonst wie `world_remove`. |

`settings` ist ein NBT-Compound mit folgenden Schlüsseln.

| Schlüssel | Inhalt |
| --- | --- |
| `dimension_type` | Die ID eines Dimensionstyps, etwa `minecraft:overworld` oder [ein eigener des Plugins](registries.md#biomes-and-dimension-types). |
| `generator` | Die ID einer Rauscheinstellung (etwa `minecraft:overworld`) oder `minecraft:flat`. |
| `seed` | Ein Wert vom Typ Long. |
| `like` | Ab API 1.11 kannst du anstelle der drei vorigen Angaben den Namen einer geladenen Welt verwenden. Die neue Welt wird genauso generiert, ohne dass dein Plugin den Seed erfährt. |
| `flat` | Für `minecraft:flat` erforderlich, z. B. `{biome:"minecraft:desert",layers:[{block:"minecraft:sandstone",height:4}]}` |
| `biome` | Optionales festes Biom für Rauschgeneratoren, etwa `minecraft:desert`. |
| `structures` | Optional. `0b` deaktiviert Strukturen, `1b` aktiviert sie. |
| `storage` | Optional. Entweder `anvil` (Standard) oder der Name eines vom Plugin registrierten [Speicherproviders](../../../../plugins/STORAGE.md). |
| `source` | Optional, nur mit `anvil`. Name der Vorlage, die der Server kopiert, falls die Welt noch nicht existiert. |
| `snapshot` | Ab API 1.188. Ältere Hosts ignorieren dieses Feld. Kopiert einen Snapshot in eine neue Anvil-Welt im selben Namensraum mit gleichen Einstellungen und ohne Anbieterbindung. `snapshot:"vault:arena"` |
| `seamless` | Optional. Mit dem Byte 1 wechseln Spieler ohne Ladebildschirm in die Welt und wieder hinaus, sofern beide Welten denselben Dimensionstyp haben. Ihr Client erfährt nicht, dass es eine andere Welt ist, und erhält nur andere Chunks und Entitäten. Die Angabe wird nicht mit der Welt gespeichert, übergib sie daher jedes Mal. Ein Server, der sie noch nicht kennt, ignoriert sie, und die Spieler sehen den Ladebildschirm. |

Lass `flat`, `biome` und `structures` bei `like` weg. Gib sonst bei jedem Öffnen dieselben Werte an.

`world_open` ist für Code gedacht, der die Welt im selben Aufruf braucht, etwa ein aus Java konvertiertes Plugin, und hält den Tick währenddessen auf. Es nimmt weder `storage` noch `source` an, eine schon gespeicherte Welt behält ihre Einstellungen, egal was angegeben ist, und es kennt acht weitere Schlüssel. Diese Einstellungen stehen in der `data/minecraft/world_gen_settings.dat` der Welt. Was ein Plugin dort ändert, während die Welt geschlossen ist, zählt also. Mit `minecraft:flat` als `generator` enthält das Compound `flat`, was in `server.properties` in `generator_settings` stünde, und `minecraft:debug` ergibt die Welt mit jedem Blockzustand. `biome` ist die ID des einzigen Bioms einer Welt mit Rauscheinstellungen. `stem` ist ein Compound mit `type` und `generator` der Welt, wie eine Dimension in einem Datenpaket sie hat, anstelle von `dimension_type`, `generator` und `flat`. `structures` ist ein Byte, 0 für eine Welt ohne Bauwerke. `temporary` ist ein Byte, 1 für eine Welt, die beim Schließen oder nach einem Absturz beim nächsten Start gelöscht wird und die `world_load` und `world_unload` nicht melden. `made` und `without` sind für eine Welt, deren Gelände das Plugin [selbst erzeugt](worldgen.md#in-the-running-plugin). `rules` ist ein Compound mit einem Byte, 1 oder 0, für `pvp`, `spawn_mobs` oder beide, die eine neue Welt dann für sich hat. Eine schon vorhandene oder aus einer älteren kopierte behält, was sie hat. `older` ist der Name einer Welt, die ein Plugin auf einem Bukkit-Server vor 26.1 erstellt hat und deren Ordner neben der Welt des Servers liegt. Hat `name` noch keinen Ordner, kopiert der Server zuerst jenen und ändert ihn nie. Dafür ist `whole_world` nötig. Eine neue Welt bekommt ihren Spawnpunkt dort, wo Vanilla ihn setzen würde, außer das Plugin erzeugt einen Teil ihres Geländes, und `world_look` liefert ihn als `spawn`.

Eine gespeicherte Welt lässt sich nur mit denselben Werten für `dimension_type`, `generator`, `seed` und `storage` öffnen, mit denen sie erstellt wurde. Für Spieler und Gelände gelten die gleichen Regeln wie in jeder anderen Welt. Nach einem Neustart erscheint die Welt erst wieder in der Liste, wenn das Plugin sie erneut erstellt. Dabei lädt der Server die gespeicherten Chunks.

`/duel` öffnet eine Kopie der Vorlage `duel`. Sobald die Welt bereit ist, begrenzt das Plugin die Arena auf einen kleinen Bereich.

```calx
import calcite.{AbiError, GlobalCtx, LOG_LEVEL_INFO, LOG_LEVEL_WARN, WORLD_OPEN_STATE_FAILED, WORLD_OPEN_STATE_READY, World}
import calcite.attrs.{Access, Owner, command, every, permission, plugin, session}
import calcite.kit.{Text, to_bytes}
import std.nbt.{Tag}

@plugin(id: "arenas", name: "Arenas", version: "0.1.0")
pub struct Arenas {
    open_arena: OpenArena
    opening: Opening
    duel: Duel
    watch: Watch
}

@permission("arenas.open", default: Access.Op, level: 2)
pub struct OpenArena {}

// The world on its way, or 0.
@session(per: Owner.Global)
pub struct Opening {
    pub world: u64 = 0
}

@command("duel", requires: "arenas.open")
pub fn duel(ctx: GlobalCtx) -> Text ! Text {
    var settings = LinkedMap<String, Tag>()
    settings.insert(String("dimension_type"), Tag.String(String("minecraft:overworld")))
    settings.insert(String("generator"), Tag.String(String("minecraft:overworld")))
    settings.insert(String("seed"), Tag.Long(0))
    settings.insert(String("source"), Tag.String(String("duel")))
    let world = try ctx.world_create(String("arenas:duel"), to_bytes(Tag.Compound(settings)))
    try (Opening { world: world.raw }).put(ctx)
    return Text.plain("Opening the arena.")
}

@every(ticks: 10)
pub fn watch(ctx: GlobalCtx) ! AbiError {
    let opening = try Opening.of(ctx)
    if opening.world == 0 { return }
    let world = World { raw: opening.world }
    let state = try ctx.world_open_state(world)
    if state == WORLD_OPEN_STATE_READY {
        try ctx.world_set_border_size(world, 60.0, 0)
        try ctx.log(LOG_LEVEL_INFO, String("The arena is ready."))
        try Opening.clear(ctx)
    } else if state == WORLD_OPEN_STATE_FAILED {
        try ctx.log(LOG_LEVEL_WARN, String("The arena didn't open."))
        try Opening.clear(ctx)
    }
}
```

Das Plugin fordert `commands`, `dynamic_worlds`, `persistence` und `world_write` an.

### Vorlagen {#templates}

Um eine Vorlage zu klonen, gib für `world-templates` in `calcite.properties` ein Verzeichnis an. Der Pfad kann absolut oder relativ zum Weltverzeichnis des Servers sein. Lege eine nicht geladene Anvil-Welt in einem eigenen Unterordner ab. Übergib dessen Namen als optionalen NBT-String `source` an `world_create`. Erlaubt sind ASCII-Kleinbuchstaben, Ziffern, `_` und `-`. Calcite bereitet `region`, `entities`, `poi` und `data` außerhalb des Ticks vor und stellt die Welt an einer Tick-Grenze bereit. Ein vorhandenes Ziel öffnet Calcite erneut, ohne es zu überschreiben. Die `level.dat` und die Spielerdateien der Vorlage kopiert Calcite nicht. Dimension und Generator richten sich weiterhin nach den Einstellungen beim Erstellen.

Zum Wiederherstellen kann der Betreiber dort datierte Kopien eines Dimensionsordners ablegen, etwa `daily-2026-12-30`. Ab API 1.186 liefert `world_template_list` ihre Namen und Zeitpunkte. Mit `source_area` in den Einstellungen werden nur die Regionsdateien um den gewünschten Bereich kopiert, sodass auch ein großes Backup schnell geöffnet ist. Öffne die Kopie mit `like` und `source`, lies den Bereich mit `copy_area` aus und füge ihn als rückgängig machbare Bearbeitung in die eigentliche Welt ein. Lösche die Kopie danach mit `world_delete`. Chunks, die im Backup fehlen, werden generiert. Prüfe also, ob der Bereich damals schon erkundet war. Kopiere ein Backup zuerst unter einem anderen Namen hinein und benenne es um, sobald es vollständig ist, denn auch ein Ordner, der noch kopiert wird, steht in der Liste. Der Zeitpunkt gibt an, wann im Ordner `region` zuletzt Dateien hinzukamen oder entfernt wurden. Ein an Ort und Stelle aktualisiertes Backup behält deshalb den alten. Gibt es die Welt schon, werden `source` und `source_area` ignoriert. Lösche eine alte Kopie also zuerst oder öffne die neue unter einem anderen Namen.

### Snapshots, Zurücksetzen und Löschen von Welten {#snapshots-rollback-and-deletion}

Für Welten, die ein Plugin selbst speichert, liefern `world_snapshot`, `world_rollback` und `world_delete` den Fehler `unsupported`. Der Server muss die Welt selbst erstellt haben, entweder neu oder aus einer Vorlage. War der Ordner schon vorher vorhanden, erhältst du `conflict`. Das gilt auch, wenn sich Spieler in der Welt befinden, die Welt beschäftigt ist oder bereits eine dieser Operationen oder das Entladen aussteht.

Solange der Vorgang läuft, erhältst du `pending`. Wiederhole deshalb denselben Aufruf in späteren Ticks. Nach Abschluss ist das Handle ungültig. Öffne die Welt mit `world_create` erneut über ihren Namen, um ein neues Handle zu erhalten.

Bei `io_error` gehen keine Daten verloren. Konnte der Server die Welt nicht speichern, bleibt sie geöffnet. Konnte er ihre Dateien nicht ändern, ist die Welt unverändert, aber geschlossen. Öffne sie dann erneut über ihren Namen. Die Ursache steht im Protokoll. Kann der Server zuvor gespeicherte Daten nicht schreiben, etwa weil der Datenträger voll ist, liefern diese Aufrufe so lange `io_error`, bis das Schreiben wieder möglich ist. Dasselbe gilt, solange ein [Speicherplugin](../../../../plugins/STORAGE.md) den Speichervorgang ablehnt.

Mit der Standardeinstellung `rescue-journal=true` sind diese Operationen auch bei einem Absturz sicher. Vor dem Löschen oder Zurücksetzen entfernt der Server alle Einträge der Welt aus dem Journal. So kann ein späterer Absturz weder die gelöschte Welt zurückbringen noch neuere Chunks in die zurückgesetzte Welt einfügen. Bei einem Absturz vor der Dateiänderung bleibt die Welt so erhalten, wie sie beim Schließen war. Kann der Server eine ältere Journaldatei nicht entfernen, liefern `world_delete` und `world_rollback` den Fehler `conflict` und die Welt bleibt geöffnet. Beim nächsten vollständigen Speichern versucht der Server erneut, die Datei zu entfernen.

Dazu schreibt der Server das Journal außerhalb des Ticks ohne die Einträge der betroffenen Welt neu. Auf dem Testrechner dauerte das bei 32 MiB bis zu einer Viertelsekunde, bei 256 MiB etwa eine Sekunde und bei 500 MiB zwei bis drei Sekunden. Oberhalb von 256 MiB führt der Server die Journaldateien standardmäßig zusammen. Rund 500 MiB entsprechen etwa der maximalen Größe. Bei hoher CPU- und Datenträgerauslastung kann es ein Vielfaches dieser Zeit dauern. Entlädst du währenddessen eine andere Welt oder rufst eine dieser Funktionen für sie auf, wartet der Tick bis zum Abschluss. Bearbeite deshalb mehrere Welten nacheinander.

Ein Snapshot hält auch fest, welche Plugins die Welt generiert haben, und nach dem Zurücksetzen machen sie dort weiter. Passt eines davon nicht mehr, etwa weil es fehlt oder seine Version die alte nicht fortsetzt, liefert `world_rollback` den Fehler `conflict` und die Welt bleibt geöffnet. Die Ursache steht im Protokoll. Siehe [Weltgenerierung](worldgen.md#when-it-runs).

Die [gespeicherten Datensätze](data-and-config.md) eines Plugins bleiben beim Löschen oder Zurücksetzen der Welt unverändert. Die Daten der Welt und ihrer Chunks sind unter dem Weltnamen gespeichert. Eine neue Welt mit demselben Namen übernimmt sie daher. Entferne unerwünschte Daten vor dem Löschen der Welt oder nach dem Öffnen der neuen Welt.

### Speicherung {#storage}

Mit `rescue-journal=true` führt der Server für dynamische Anvil-Welten ein Journal. Nach einem Absturz stellt er die Dateien wieder her, bevor ein Plugin die Welten erneut öffnen kann. Welten im Speicher eines Plugins lassen sich nur mit aktiviertem Journal öffnen. Eingabeprotokolle halten die Ergebnisse aller Öffnungs-, Entlade- und Dateioperationen fest. Bei der Wiedergabe verwendet der Server diese Ergebnisse, ohne auf die Dateien zuzugreifen.

Speichert dein Plugin Welten selbst, ruft es beim Laden `storage_claim(target, format)` mit einem Namen und einer Formatversion größer als 0 auf. Die Namen `anvil` und `memory` sind reserviert. Bei `world_create` wählst du den Speicherprovider über diesen Namen in `storage` aus. Während eines Speicheraufrufs des Plugins liefert `storage_current_handle` das Handle des geöffneten Speichers. Die Funktionen `storage_file_read`, `storage_file_read_at`, `storage_file_write_at`, `storage_file_replace`, `storage_file_rename`, `storage_file_remove`, `storage_file_size` und `storage_file_sync` greifen ausschließlich auf Dateien in dessen Ordner zu. Die genauen Anforderungen findest du unter [Speicherprovider für Welten](../../../../plugins/STORAGE.md).

## Tatsächliche Weltgrenzen {#real-world-borders}

Diese Aufrufe laufen in der globalen Instanz. Du kannst jede geladene Welt auswählen. Änderungen betreffen nur die gewählte Welt und erfordern `world_write`. Der Host prüft sie sofort und übernimmt sie nach erfolgreichem Aufruf an der Tick-Grenze. Schlägt der Aufruf fehl, verwirft er sie.

| Aufruf | Funktion | Fehler |
| --- | --- | --- |
| `world_border(world)` | Ein `WorldBorderState` mit Mittelpunkt, aktuellem Durchmesser, Zieldurchmesser `target` und verbleibender Zeit in Ticks (`remaining_ticks`). Bereits im selben Aufruf vorgemerkte Änderungen sind enthalten. | `stale_handle`, wenn die Welt nicht geladen ist. |
| `world_set_border_center(world, x, z)` | Verschiebt den Mittelpunkt. | `bad_argument` bei Koordinaten außerhalb des Bereichs von −29.999.984 bis 29.999.984. |
| `world_set_border_size(world, diameter, ticks)` | Ändert den Durchmesser über `ticks` Ticks, bei 0 sofort. Mit `40.0, 600` schrumpft die Grenze in 30 Sekunden auf 40 Blöcke. | `bad_argument` bei einem Durchmesser außerhalb von 1 bis 59.999.968 oder einer negativen Tickzahl. |

Anders als die [virtuelle Grenze](virtual-objects.md#camera-and-border) hält die tatsächliche Weltgrenze Spieler auf und fügt ihnen Schaden zu.

## Spielfunktionen {#game-features}

`world_game_features(world)` (API 1.135)

Listet die in einer geladenen Welt aktivierten Spielfunktionen auf. Mit `calcite.worlds.game_features(ctx, world)` prüfst du, ob ein Experiment wie `minecraft:minecart_improvements` aktiv ist. `has_feature` prüft die Fähigkeiten des Hosts. Für diesen Aufruf gelten dieselben Gültigkeitsbereiche und Fehler wie für `world_state`.

## Regeln, Zeit und Wetter {#rules-time-and-weather}

Seit API 1.23 kannst du mit diesen Funktionen aus einer Region oder der globalen Instanz jede geladene Welt abfragen. Dafür brauchst du keine besondere Berechtigung.

| Aufruf | Funktion | Fehler |
| --- | --- | --- |
| `world_state(world)` | Ein `WorldState` mit Uhrzeit (`time`), aktuellem Tag (`day`), Tageslänge (`day_length`), Mondphase (`moon_phase`), Schwierigkeitsgrad (`difficulty`) und `WORLD_FLAG_`-Bits unter anderem für Regen, Gewitter, PvP und das Spawnen von Mobs. | `stale_handle` für eine nicht geladene Welt, `pending` während des Öffnens und `io_error`, wenn das Öffnen fehlgeschlagen ist. `bad_handle`, wenn das Handle zu keiner Welt gehört. `wrong_phase` beim Laden des Plugins. |
| `world_game_rule(world, rule)` | Der Wert der Spielregel, wie ihn `/gamerule` anzeigt, also `true`, `false` oder eine Zahl. Für `pvp`, `spawn_mobs` und `natural_health_regeneration` gelten die weltspezifischen Werte, sofern ein Plugin sie gesetzt hat oder `/gamerule` in einer von einem Plugin erstellten Welt. | Wie oben, zusätzlich `not_found` für eine dem Server unbekannte Spielregel. |

Beide Abfragen berücksichtigen bereits Änderungen, die du im selben Aufruf mit den unten beschriebenen Funktionen vorgemerkt hast. Nur die Mondphase folgt der neuen Uhrzeit erst, wenn diese tatsächlich gilt. `WORLD_FLAG_TIME_RUNNING` bleibt auch während `/tick freeze` gesetzt. Für häufige Abfragen bietet `calcite.worlds` Hilfsfunktionen.

```calx
import calcite.{AbiError, GlobalCtx, World}
import calcite.worlds.{is_night, rule_on}

fn dark_and_dangerous(ctx: GlobalCtx, world: World) -> bool ! AbiError {
    let state = try ctx.world_state(world)
    return is_night(state) and state.difficulty != 0 and try rule_on(ctx, world, "spawn_mobs")
}
```

Über [`"world_state_change"` und `"game_rule_change"`](events.md#world) erfährt dein Plugin von Änderungen.

Die folgenden Funktionen ändern die Einstellungen einer beliebigen geladenen Welt. Sie laufen in der globalen Instanz und erfordern `world_write`. Nach erfolgreichem Aufruf übernimmt der Server die Änderungen an der Tick-Grenze.

| Aufruf | Funktion | Fehler |
| --- | --- | --- |
| `world_set_pvp(world, enabled)` | Legt fest, ob Spieler einander in dieser Welt Schaden zufügen können. | `stale_handle`. |
| `world_set_game_rule(world, "natural_health_regeneration", value)` | Natürliche Heilung überschreiben. Leer bedeutet erben. | `not_found`, `bad_argument` |
| `world_set_border_effects(world, distance, ticks, buffer, damage)` | Warnabstand, Warnzeit, Puffer und Schaden pro Block setzen. | `bad_argument` |
| `world_set_spawning(world, enabled)` | Legt fest, ob in dieser Welt Mobs spawnen. | `stale_handle`. |
| `world_set_difficulty(world, difficulty)` | Wählt den Schwierigkeitsgrad (0 friedlich, 1 einfach, 2 normal, 3 schwer). | `bad_argument` für andere Werte. |
| `world_set_time(world, ticks)` | Stellt die Standarduhr der Welt. Ab dann hat die Welt eine eigene Zeit, die du auch mit `/time` in dieser Welt ändern kannst. | `bad_argument` bei negativer Tickzahl. `unsupported` für eine Welt ohne Uhr. |
| `world_set_weather(world, weather, ticks)` | Stellt das Wetter für die angegebene Dauer ein (0 klar, 1 Regen, 2 Gewitter). Löst `"weather_change"` aus. | `bad_argument` für andere Werte oder eine Dauer unter einem Tick. `unsupported` für eine Welt ohne Wetter. |
| `world_set_biome_remap(world, pairs)` | Seit API 1.178: Zeigt Spielern andere Biome, ohne gespeicherte Chunks zu ändern. `pairs` enthält Little-Endian-`u32`-Paare, die ID eines Bioms und die, die stattdessen gezeigt wird, höchstens 65.536 Bytes. Eine neue Tabelle ersetzt die alte der Welt, auch die eines anderen Plugins. Benötigt `virtual`, nicht `world_write`. | `bad_argument` bei falscher Länge, zu vielen Bytes oder einer ID außerhalb des Bereichs. |
| `world_clear_biome_remap(world)` | Seit API 1.178: Zeigt wieder die echten Biome, wenn dieses Plugin die Tabelle gesetzt hat. Benötigt `virtual`, nicht `world_write`. | |

### Schaden durch die Leere {#void-damage}

Mit API 1.148 liest `world_void_damage(world)` die Regel. Nur die globale Instanz oder die Instanz für die ganze Welt darf sie mit `world_write` über `world_set_void_damage(world, enabled, amount, offset)` ändern. Die Änderung gilt ab der Tick-Grenze bis zum Entladen der Welt.

Die Schadensgrenze ergibt sich aus der niedrigsten Bauhöhe plus `offset`. Bei negativen Werten liegt sie unter der Baugrenze. Der Standardwert ist `-64`. Lebewesen erleiden standardmäßig 4 Schaden, sobald sie diese Grenze unterschreiten. Ein Rüstungsständer wird bei positivem Schaden weiterhin zerstört. Versatz und Schaden müssen endlich sein, der Schaden mindestens null. Beim Ausschalten bleiben die übrigen Werte erhalten. Wann Gegenstände und Geschosse verschwinden, bleibt unverändert.

```calx
import calcite.{AbiError, GlobalCtx, World, WorldInfo}
import calcite.worlds.{void_damage_at}

fn suspend_void(ctx: GlobalCtx, world: World) ! AbiError {
    let rule = try ctx.world_void_damage(world)
    try ctx.world_set_void_damage(world, false, rule.amount, rule.offset)
}

fn base_damage(ctx: GlobalCtx, info: WorldInfo, y: f64) -> f32 ! AbiError {
    let rule = try ctx.world_void_damage(World { raw: info.world })
    return void_damage_at(rule, info, y)
}
```

### Uhren und Zeitachsen {#clocks-and-timelines}

Mit `calcite.clocks` erstellst du Dateien für ein Datenpaket. Speichere den ersten JSON-Wert als `data/market/world_clock/bell.json` und den zweiten als `data/market/timeline/day.json`. Die Uhrdatei enthält ein leeres Objekt. Die laufende Zeit verwaltet der Server. Das letzte Argument von `add_marker` sorgt dafür, dass `market:open` in den Befehlsvorschlägen erscheint.

```calx
import calcite.{AbiError}
import calcite.clocks.{Timeline, WorldClock}
import std.json.{Json}

pub fn market_day() -> (Json, Json) ! AbiError {
    let clock = WorldClock { id: "market:bell" }
    var day = Timeline { clock: clock.id.copy(), period_ticks: some(1200) }
    try day.add_marker("market:open", 100, true)
    try day.add_marker("market:close", 900)
    return (try clock.json(), try day.json())
}
```

`WorldClock.live` und `Timeline.live` lesen die Dateien der ausgewählten Pakete. Vorhandenes JSON liest du mit `Timeline.read`. Markenschlüssel müssen pro Uhr eindeutig sein. Marken müssen vor dem Ende der Periode liegen, das letzte Schlüsselbild einer Spur darf genau auf das Ende fallen. Setze `period_ticks` für einmalige Marken auf `none`. Übergib `occurs_at` und `resolve_to` die Ticks der zugehörigen Uhr. Verwende `WorldState.time` nur für die Standarduhr der Welt. An einer wiederkehrenden Marke springt `resolve_to` eine ganze Periode weiter.

Übergib nach dem Laden des Datenpakets den zweiten JSON-Wert aus `market_day()` als `file`. `Timeline.sample` liest in dieser Welt `market:bell` aus, auch wenn eine andere Uhr die Standarduhr ist. Bei Tick 100 liefert das Beispiel 1300, den absoluten Tick der nächsten Öffnung. Pausen und Tempoänderungen beeinflussen, wann die Uhr ihn erreicht.

```calx
import calcite.{AbiError, RegionCtx, World}
import calcite.clocks.{Timeline}
import std.json.{Json}

pub fn next_market_open(ctx: RegionCtx, world: World, file: Json) -> i64 ! AbiError {
    let day = try Timeline.read(file)
    let bell = try day.sample(ctx, world)
    return try day.resolve_to("market:open", bell.ticks)
}
```

In `RegionCtx`, `ServerCtx`, `GlobalCtx` oder `LiveCtx` liefert `default_clock(ctx, world)` (ABI `world_clock`) für eine Welt ohne Standarduhr `none`. Fehlt eine benannte Uhr, melden `WorldClock.state` und `Timeline.sample` den Fehler `not_found`. `ClockState` enthält `name`, ganze Ticks (`ticks`) und den Bruchteil eines Ticks (`fraction`). `is_default` kennzeichnet die Standarduhr. `own_clocks` zeigt an, ob die Welt einen eigenen Satz Uhren hat. `rate` ist das eingestellte Tempo. `shown_rate()` liefert null, wenn `paused` wahr oder `advance_time` falsch ist.

Verwende `PlayerSky.read(ctx, player)` (ABI `player_sky`) in `RegionCtx` für einen Spieler der Region oder in `ServerCtx` oder `LiveCtx`. Du erhältst die übernommenen Einstellungen einschließlich der Änderungen, die dieser Callback bereits vorgemerkt hat. Mit `mode` und `ticks` lässt sich nur die Standarduhr anhalten oder verschieben. `clock` enthält die Werte, die der Server senden würde, oder `none` ohne Standarduhr. Die Darstellung bestimmt der Client. `weather` gibt die Wettervorgabe an (`-1` übernimmt das Wetter der Welt), `has_weather` zeigt an, ob die Welt Wetter unterstützt.

## Ziel vor dem Teleportieren prüfen {#looking-at-a-place-before-a-teleport}

`block_get` erfasst nur die aufrufende Region. Mit den folgenden Funktionen kannst du aus einer Region oder der globalen Instanz jede geladene Welt abfragen. So findest du einen sicheren Ort, bevor du jemanden dorthin teleportierst.

| Aufruf | Funktion | Fehler |
| --- | --- | --- |
| `terrain_request(world, x, z)` | Fordert den Server auf, nach erfolgreichem Aufruf den Chunk an den Blockkoordinaten `x`, `z` zu laden. Dabei wird niemand bewegt. Eine erneute Anfrage für denselben Chunk kostet nichts. Erfordert `world_write`. | `budget_exceeded`, sobald alle Plugins zusammen so viele Chunks halten, wie `plugin-terrain-tickets` erlaubt (Standardwert 16). `wrong_phase` beim Laden des Plugins oder in einem Dienstaufruf. |
| `terrain_request_batch(world, chunks)` | Fordert 1 bis 16 Chunks an. Doppelte Einträge zählen mit. Der Server nimmt die gesamte Anfrage an oder lehnt sie ab. Beim Laden kann neues Gelände entstehen. | `bad_argument` bei ungültiger Anzahl oder Koordinate. `budget_exceeded`, wenn neue Tickets oder die Anfrage ein Limit überschreiten würden. |
| `terrain_top_y(world, x, z, heightmap)` | Die Y-Koordinate direkt über dem höchsten Block der Spalte. | `pending`, bis der Chunk vollständig geladen ist. `bad_argument` für die beiden Höhenkarten, die nur während der Chunk-Generierung vorliegen. |
| `terrain_block_get(world, pos)` | Der Blockzustand an der angegebenen Position. | `pending`, bis der Chunk vollständig geladen ist. `bad_argument` oberhalb oder unterhalb der Welt. |

Fordere den Chunk in einem Tick an und lies ihn in einem späteren Tick aus. Warte nie innerhalb eines Aufrufs. Der Server gibt den Chunk `plugin-terrain-ready-ticks` Ticks nach dem Laden wieder frei (standardmäßig 100). Beide Einstellungen findest du in `calcite.properties`. Für X und Z gilt jeweils der Bereich von −30.000.000 einschließlich bis 30.000.000 ausschließlich.

Ab API 1.154 brauchst du `world_write` und `events`. Abonniere zuerst [`"terrain_result"`](events.md#world). Stelle die Anfrage während eines Ticks in einem regionalen, globalen oder serverweiten Aufruf. Verwende auf beiden Achsen **Chunkkoordinaten** von `-1875000` bis einschließlich `1874999`. In `calcite.terrain` nimmt `request` eine Liste von Koordinatenpaaren vom Typ `TerrainChunk` entgegen. `request_area` schließt beide Ecken ein. Die Funktion geht jede Zeile in aufsteigender X-Richtung durch und erhöht dann Z. So forderst du neun Chunks um den Ursprung an.

```calx
import calcite.{AbiError, RegionCtx, World}
import calcite.terrain.{request_area}

pub fn request_square(ctx: RegionCtx, world: World) -> i64 ! AbiError {
    return try request_area(ctx, world, -1, -1, 1, 1)
}
```

Merke dir die positive Anfragenummer. Für die Tickets gilt dasselbe Limit wie für `terrain_request`. Bei einem neuen Ticket prüft der Server das Gelände bis zu 101 Mal. In einer pausierten Welt können mehrere Prüfungen dieselbe Ticknummer haben. Eine erneute Anfrage nutzt normalerweise die Restzeit. Mit `renew: true` bei `request` oder `request_area` beginnt `plugin-terrain-ready-ticks` für bereite Chunks von vorn. Die Ladefrist bleibt gleich. Über dem Ticketlimit erfolgt keine Verlängerung. Ältere Server melden für diese Option `bad_argument`. Bis zur Zustellung dürfen pro Plugin 8 und auf dem gesamten Server 256 Sammelanfragen offen sein. Solange sich eine Welt öffnet, liefert der Aufruf `pending`. Konnte sie nicht geöffnet werden, liefert er `io_error`. Das Ticketlimit gilt für den ganzen Server, ein einzelnes Plugin kann es also aufbrauchen. Fordere wenige Chunks auf einmal an und versuche es nach `budget_exceeded` erneut. Ein bereiter Chunk bleibt geladen, bis das Ergebnis zugestellt ist, und normalerweise noch 20 Ticks danach. Lädt das Plugin vorher neu, kommt kein Ergebnis. Frage dann erneut an.

Ohne Abonnement, beim Laden und Herunterfahren sowie in Live-, Provider-, Dienst- und Vorschlagsaufrufen erhältst du `wrong_phase`. Meldet ein Befehl einen Fehler, verwirft der Server die Sammelanfrage auch dann, wenn sie schon eine Nummer hat.

## Blöcke {#blocks}

Wie bei [`BlockUpdate`](api/types.md#blockupdate) beschrieben, verwenden Schreibzugriffe dieselben Flags wie `setBlock` in Vanilla. Üblich ist `BLOCK_UPDATE_NEIGHBORS | BLOCK_UPDATE_CLIENTS`. Zum Schreiben brauchst du `world_write`.

| Aufruf | Funktion | Fehler |
| --- | --- | --- |
| `block_get(world, pos)` | Liefert den Blockzustand an der angegebenen Position zum Zeitpunkt des Aufrufs. Bei `mob_ai` sieht `sense` die Welt vor der ersten Bewegung einer Entität in diesem Tick. `act` sieht den Stand zu Beginn des Zugs dieses Mobs einschließlich der Änderungen aus früheren Zügen. Bei `combat` zählt der Zeitpunkt des Treffers. Oberhalb und unterhalb der Welt erhältst du `minecraft:void_air`. | `out_of_region` für eine andere Welt oder eine Position außerhalb der aufrufenden Region. `not_found`, wenn der Chunk nicht vollständig geladen ist. `stale_handle`, wenn die Welt nicht geladen ist. `wrong_phase` in einem Provider für Berechtigungsprüfungen. |
| `block_set(world, pos, state, flags)` | Setzt nach erfolgreichem Aufruf den Blockzustand an der angegebenen Position wie `setBlock` in Vanilla mit den angegebenen `flags`. Siehe [Wann der Server Blöcke setzt](#when-blocks-are-set). | `bad_argument` für eine Position oberhalb oder unterhalb der Welt, einen ungültigen Zustand oder ein unbekanntes Flag. `out_of_region` für eine andere Welt oder eine Position außerhalb der aufrufenden Region. `not_found`, wenn der Chunk nicht vollständig geladen ist. `budget_exceeded` bei mehr als 32.768 Blöcken pro Aufruf einschließlich aller Dienstaufrufe oder bei mehr als 262.144 im Scope `server`. `stale_handle`, wenn die Welt nicht geladen ist. `wrong_phase` bei Aufrufen von `mob_ai`, `combat`, `block_rules` oder einem Provider für Berechtigungsprüfungen. |
| `block_conditions(world, pos)` | Blockzustand, Biom, Temperatur, Niederschlagswert und Erstickungsregel an dieser Position. | `bad_argument`, `out_of_region`, `not_found`, `conflict`, `wrong_phase`, `stale_handle`, `unsupported`. |
| `block_decay_leaves(world, pos, state)` | Plant einen natürlichen Tick für nicht dauerhaftes Laub mit Abstand 7 ein. Beim Ausführen muss der Zustand noch übereinstimmen. Es gelten die üblichen Schutzregeln, Tick-Regeln und Drops. Geht die Anfrage während der Zufallsticks der Chunks ein, wird sie danach ausgeführt. | Wie bei `block_set`. |
| `blocks_read(world, box)` | Alle Zustände in einer `BlockBox` einschließlich beider Eckpunkte als `u32`-Werte im Little-Endian-Format. Die Reihenfolge ist Y, Z, X. X ändert sich also am schnellsten. Zulässig sind höchstens 4096 Blöcke, etwa ein Würfel aus 16 × 16 × 16 Blöcken. Jeder Zustand entspricht dem Ergebnis von `block_get`. | `bad_argument` bei mehr als 4096 Blöcken oder vertauschten Grenzen einer Achse. `out_of_region` für eine andere Welt oder wenn der Quader einen Chunk außerhalb der aufrufenden Region berührt. `not_found`, wenn ein betroffener Chunk nicht vollständig geladen ist. Dann wird nichts gelesen. `stale_handle`, wenn die Welt nicht geladen ist. `wrong_phase` in einem Provider für Berechtigungsprüfungen. |
| `blocks_write(world, box, states, flags)` | Setzt in derselben Reihenfolge jeden Blockzustand im Quader wie `block_set`. Höchstens 4096 Blöcke. | `bad_argument` bei mehr als 4096 Blöcken, vertauschten Grenzen einer Achse oder einer Datenlänge ungleich vier Bytes pro Block. Würde `block_set` auch nur einen Block ablehnen, wird kein Block im Quader gesetzt. |
| `block_entity_nbt_read(world, pos)` | Die NBT-Daten einer Blockentität, wie sie `/data get block` anzeigt. | `out_of_region`, `not_found`. |
| `block_entity_nbt_merge(world, pos, nbt)` | Führt NBT-Daten wie `/data merge block` mit denen einer Blockentität zusammen und sendet das Ergebnis an die Clients. | `out_of_region`. `not_found`, wenn keine Blockentität vorhanden ist. `bad_layout`, wenn die Bytes nicht genau ein NBT-Tag ergeben, `bad_argument`, wenn dieses kein Compound ist. `denied` ohne `console` bei Blöcken, deren Daten in Vanilla nur Operatoren ändern dürfen. Dazu gehören Befehlsblöcke, Lesepulte, Schilder, Hängeschilder, Spawner und Prüfungs-Spawner. `budget_exceeded` bei mehr als 1 MiB. |
| `container_set_loot_table(world, pos, table, seed)` | Legt wie `/data merge block` die noch nicht ausgewertete Beutetabelle und ihren Seed für einen geladenen Behälterblock in dieser Region fest. Erfordert `world_write`. Rufe die Funktion nach `block_set` auf, um einen gerade platzierten Behälter im selben Aufruf auszustatten. Beim Wert 0 kommt die übliche Zufallsquelle zum Einsatz. | `bad_argument` für eine ungültige Tabellen-ID oder einen Block, der keine Beutetabelle speichert. |

### Biom, Klima und Ersticken an einem Block {#biome-climate-and-suffocation-at-a-block}

Seit API 1.144 können `RegionCtx` und `ServerCtx` [`BlockConditions`](api/types.md#blockconditions) aus einem vollständig geladenen Chunk lesen. `ChunkView.biome` prüft auf jeder Achse jeden vierten Block. `block_conditions` liest das an den genauen Koordinaten ermittelte Biom einschließlich Änderungen durch `fillbiome`. Ein Regionsaufruf sieht den bisherigen Block, bis die vorgemerkten Änderungen wirksam sind.

```calx
import calcite.{AbiError, BlockPos, RegionCtx, RegistryEntry, World}

fn biome_name(ctx: RegionCtx, world: World, pos: BlockPos) -> String ! AbiError {
    let here = try ctx.block_conditions(world, pos)
    return try ctx.id_name(RegistryEntry { raw: here.biome })
}
```

`temperature` berücksichtigt den Meeresspiegel dieser Welt. `downfall` kann auch bei erfolgreicher Abfrage null sein. Fehlende Klimadaten ergeben `not_found`. Für `suffocating` gilt die aktuelle Regel des Blocks, bei einer Shulkerkiste zählt also auch die Deckelstellung. Ob ein Wesen Schaden nimmt, hängt auch von seiner Position und Immunität ab. Meldet ein Serveraufruf nach einer Änderung `conflict`, wiederhole die Abfrage, sobald die Änderung wirksam ist.

### Platzierte Banner {#placed-banners}

`placed_banner_layers` liest die `BannerLayer` eines stehenden oder an der Wand hängenden Banners der Reihe nach. Bei einem einfarbigen Banner ist die Liste leer. `set_placed_banner_layers` erfordert `world_write` und ersetzt nur die Muster. Mit `[]` entfernst du sie. Name, Grundfarbe und Ausrichtung bleiben erhalten.

Vor dem Einreihen von `block_entity_nbt_merge` prüft das SDK die gesamte nicht leere Liste mit dem Gegenstands-Codec, einschließlich benannter Muster aus Datenpaketen. Das Inventar bleibt unverändert. Das gesamte Banner muss weiterhin in das Leselimit von 1 MiB passen. In einem Regionsaufruf liest du bis zu dessen erfolgreichem Abschluss noch die alten Muster. Eine spätere Ersetzung kann deine Änderung überschreiben. Ein mit `block_set` gesetztes Banner lässt sich ab dem nächsten Aufruf bemalen. Ohne Blockentität an der Stelle erhältst du `not_found`, bei einer anderen Art `bad_argument`. Steht vor dem Schreiben dort ein anderes Banner, bekommt dieses die Muster.

```calx
import calcite.{AbiError, BlockPos, RegionCtx, World}
import calcite.artwork.{BannerLayer, BannerPatternRef, placed_banner_layers, set_placed_banner_layers}

pub fn add_border(ctx: RegionCtx, world: World, pos: BlockPos) ! AbiError {
    var layers = try placed_banner_layers(ctx, world, pos)
    layers.push(BannerLayer { pattern: BannerPatternRef.Named("border"), color: "cyan" })
    try set_placed_banner_layers(ctx, world, pos, layers)
}
```

## Blockdaten und Seiten {#block-data-and-faces}

`BlockFace.relative` zählt Schritte im Blockraster und liefert bei einem Koordinatenüberlauf `none`. Nur die sechs Seiten eines Blocks haben eine Achse (`axis()`) und eine ID (`id()`). Dieses Beispiel füllt die Eichentreppe über einem Block mit Wasser. Form und Ausrichtung bleiben erhalten.

```calx
import calcite.{AbiError, BLOCK_UPDATE_CLIENTS, BLOCK_UPDATE_NEIGHBORS, BlockPos, RegionCtx, World}
import calcite.block_data.{BlockData}
import calcite.blocks.{BlockFace}

fn waterlog(ctx: RegionCtx, world: World, at: BlockPos) ! AbiError {
    let above = BlockFace.Up.relative(at) else return
    let stairs = try BlockData.at(ctx, world, above)
    let dry = try BlockData.parse(ctx, "oak_stairs[waterlogged=false]")
    if not stairs.matches(dry) { return }
    let wet = try stairs.with_property(ctx, "waterlogged", "true")
    try wet.place(ctx, world, above, BLOCK_UPDATE_CLIENTS | BLOCK_UPDATE_NEIGHBORS)
}
```

Bei `BlockData.parse` ergänzt der Server die Standardwerte. `matches` prüft nur die im Muster angegebenen Eigenschaften. `merge` übernimmt genau diese Eigenschaften und verlangt ein eingelesenes Muster für denselben Blocktyp. `text(true)` lässt die nicht angegebenen Standardwerte weg. Ein gelesener, geänderter, zusammengeführter oder transformierter Block gilt nicht mehr als Muster: Er passt nur auf genau seinen Zustand, und `merge` lehnt ihn ab. `transform` wendet `blocks_transform` auf einen einzelnen Zustand an. Nur `place` ändert die Welt und benötigt dafür wie `block_set` die Berechtigung `world_write`.

## Leuchtfeuer {#beacons}

`Beacon.read` liest den Zustand einmal in der aktuellen Region oder auf dem Server mit `whole_world`. Menü und Zahlung bleiben unverändert. `tier` ist die zuletzt ermittelte Stufe der Pyramide von 0 bis 4. Ein frisch geladenes Leuchtfeuer beginnt bei null. Bei einem verdeckten Strahl kann die vorige Stufe erhalten bleiben. `primary` und `secondary` enthalten die ausgewählten `BeaconPower`-Werte, auch wenn die Pyramide inzwischen kleiner ist. Fehlt die Blockentität, ergibt das `not_found`. Ein anderer Typ ergibt `bad_argument`.

```calx
import calcite.{AbiError, BlockPos, RegionCtx, World}
import calcite.beacons.{Beacon}

pub fn beacon_label(ctx: RegionCtx, world: World, pos: BlockPos) -> String ! AbiError {
    let beacon = try Beacon.read(ctx, world, pos)
    var label = "{beacon.tier}"
    for effect in beacon.pulse_effects() {
        label.push_str(" {effect.power.id()} {effect.amplifier + 1} ({effect.ticks})")
    }
    return label
}
```

`pulse_effects()` zeigt die Effekte, die ein Impuls verleihen würde. Ob der Strahl frei ist oder wer einen Effekt erhalten hat, lässt sich daraus nicht ablesen. Stufe null oder ein fehlender Primäreffekt ergibt eine leere Liste. Nur auf Stufe vier zählt die zweite Wahl. Wählt man den Primäreffekt erneut, steigt sein `amplifier` von 0 auf 1. Ein anderer Sekundäreffekt folgt auf den Primäreffekt. Jeder Effekt hält `ticks` Spielticks an. `Beacon.decode(bytes)` liest einen gespeicherten NBT-Verbund vom Typ `minecraft:beacon` bis 1 MiB. Fehlende oder unbekannte Kräfte ergeben `none`. Fehlt `Levels`, gilt null. Ein ungültiger Stufenwert ergibt `bad_layout`.

## Gespeicherter Maschinenzustand {#saved-machine-state}

`Machine.read` liest einmal die gespeicherten Daten einer Blockentität in dieser Region oder mit `whole_world` auf dem Server. Menü und Inventar bleiben unverändert.

```calx
import calcite.{AbiError, BlockPos, RegionCtx, World}
import calcite.machines.{FurnaceProgress, Machine}

pub fn furnace_progress(ctx: RegionCtx, world: World, pos: BlockPos) -> FurnaceProgress? ! AbiError {
    let Machine.Furnace(furnace) = try Machine.read(ctx, world, pos) else return none
    return some(furnace.progress)
}
```

- `Furnace` umfasst Öfen, Schmelzöfen und Räucheröfen. `progress` enthält die verbleibende Brenndauer, die verstrichene Garzeit und beide Gesamtzeiten in Ticks. `fuel_speed` gehört zum aktuellen Brennstoff. `recipes_used` zählt die Vorgänge pro Rezept-ID bis zur Entnahme des Ergebnisses. Eine gespeicherte Null unterscheidet sich von einem fehlenden Schlüssel.
- `HopperState.cooldown` verzögert den Transport, solange der Wert positiv ist. Ein neuer Trichter kann den Wert −1 haben. `Crafter` liefert die verbleibenden Animationsticks, den Auslösestatus und die neun Sperrschalter in Zeilenfolge. Nur der Wert 1 setzt `triggered`. Doppelte oder ungültige Indizes in `disabled_slots` haben keine Wirkung. Belegte Plätze bleiben aktiviert.
- `Jukebox` enthält die Schallplatten-ID und die Position in der Wiedergabeliste (−1, wenn sie fehlt). `elapsed` zählt die gespeicherten Ticks. Null bezeichnet den Liedanfang. Bei gestoppter Wiedergabe kann die Platte ohne Zeitangabe eingelegt bleiben. Ohne Schallplatte wird `ticks_since_song_started` ignoriert.
- `Hive` enthält alle gespeicherten Bewohner eines Bienenstocks oder Bienennests mit ihren Entitäts-IDs und Zeiten sowie die optionale Blumenposition. Die Mindestdauer allein verrät nicht, wann eine Biene ausfliegt. `flower_pos` akzeptiert eine Liste oder ein Array von Zahlen.

`Machine.decode(bytes)` liest eine gespeicherte NBT-Verbundstruktur bis 1 MiB. Ein unbekannter Blockentitätstyp ergibt `bad_argument`, fehlerhafte Felder ergeben `bad_layout` und zu große Daten ergeben `budget_exceeded`. Spätere Versionen können weitere Fälle für `Machine` hinzufügen.

## Eigenschaften eines Blocks {#what-a-block-is-like}

Die folgenden Aufrufe beschreiben einen Blockzustand unabhängig davon, wo er platziert ist. Das gilt für Vanilla-Blöcke und für Blöcke von Plugins. Es gibt sie seit API 1.39. Sie brauchen weder eine Welt noch eine Berechtigung und funktionieren in jedem Bereich, sobald die Plugins geladen sind. Nur Speicheraufrufe, `init` und `shutdown` eines Providers für die Weltgenerierung und die Handler der [Ereignisse zur Aktionsprotokollierung](events.md#blocks-items-and-inventories) erhalten `wrong_phase`.

| Aufruf | Rückgabewert | Fehler |
| --- | --- | --- |
| `block_info(state)` | Ein [`BlockInfo`](api/types.md#blockinfo) mit dem Block, seiner Härte und seinem Explosionswiderstand, dem abgegebenen und dem geschluckten Licht, seiner Flüssigkeit und Blockentität, seiner Brennbarkeit, seinen tragfähigen Seiten, der Wirkung eines Kolbens, dem Gegenstand zum Platzieren, seiner Rutschigkeit, seiner Farbe auf Karten und `BLOCK_FLAG_`-Bits, etwa für feste, ersetzbare oder fallende Blöcke und solche, die ein Werkzeug erfordern. | `bad_argument` für eine Zahl, die kein Zustand ist. `wrong_phase` während des Ladens. |
| `block_shape(state, kind)` | Die Quader seiner Kollisionsform bei `BLOCK_SHAPE_KIND_COLLISION` oder des Umrisses, auf den ein Spieler zielt, bei `BLOCK_SHAPE_KIND_OUTLINE`. Jeder Quader belegt 48 Byte. Bei einer leeren Form gibt es keine. | Wie bei `block_info`, außerdem `bad_argument` für eine andere Art. |
| `block_traits(state)` | Seit API 1.176: was ein Block von einem Kolben verlangt, seine Geräusche und welche Seiten eine Laterne oder eine Schiene tragen. | Wie bei `block_info`, außerdem `wrong_phase`, solange die Datenpakete nicht gelesen sind. |

`calcite.blocks` wertet die Ergebnisse für dich aus. `breakable`, `burns`, `waterlogged`, `pushable`, `has(info, flags)` und `sturdy(info, face)` nehmen ein `BlockInfo` entgegen. `collision(ctx, state)` und `outline(ctx, state)` liefern eine Liste von `ShapeBox`-Werten und `top(boxes)` die Höhe, bis zu der sie reichen.

Feuer und Lava sind getrennte Fragen. `catches_fire(info)` sagt, ob Feuer auf einen Block übergreifen kann, und `burns_away(info)`, ob es ihn zerstören kann. Bei einem gefluteten Block geschieht beides nicht. `lit_by_lava(info)` sagt, ob Lava in der Nähe ihn in Brand setzen kann. Lava entzündet eine Truhe, auf die Feuer nicht übergreift, aber keinen Strohballen, obwohl der brennt.

```calx
import calcite.{AbiError, BlockPos, RegionCtx, World}
import calcite.blocks.{breakable, collision, top}

fn drills(ctx: RegionCtx, world: World, pos: BlockPos) -> bool ! AbiError {
    let state = try ctx.block_get(world, pos)
    let info = try ctx.block_info(state)
    return breakable(info) and info.hardness <= 1.5f32
}

// How high someone stands on the block there, none for one they'd fall through.
fn floor_height(ctx: RegionCtx, world: World, pos: BlockPos) -> f64? ! AbiError {
    let high = top(try collision(ctx, try ctx.block_get(world, pos))) else return none
    return some(f64(pos.y) + high)
}
```

`BlockTraits.read(ctx, state)` liest `block_info` und `block_traits` zusammen. `reaction` sagt, was der Block von einem Kolben verlangt, und `info.push`, was ein Kolben mit ihm macht. Eine Truhe verlangt nichts Besonderes und bleibt wegen ihrer Blockentität trotzdem stehen. `supports(face, support)` sagt, ob eine Seite einen Hebel, eine Laterne oder eine Schiene trägt. `sounds` enthält die Geräusche des Blocks, wie die geladenen Datenpakete sie festlegen.

Die Form ist die des Blocks selbst, ohne Rücksicht auf seine Umgebung. In der Welt stehen Blumen, Bambus, spitzer Tropfstein und einige andere Blöcke etwas außerhalb der Mitte. Bei Shulkerkisten, bewegten Kolben, Gerüsten und Pulverschnee hängt die Form davon ab, was sie enthalten oder wer sie abfragt. Um die Form in der Welt geht es unter [Ein Block an seinem Platz](#a-block-where-it-stands).

Beim ersten dieser Aufrufe berechnet der Server einmalig alle Zustände. Diese Zeit zählt nicht zum Tick-Budget des Plugins.

### Blocknamen {#block-names}

`block_name(ctx, state)` aus `calcite.item_names` liefert den Namen, unter dem Spieler einen Block kennen, als Text, den jeder Client in seiner eigenen Sprache anzeigt. Dafür ist API 1.176 nötig.

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.item_names.{block_name}
import calcite.kit.{to_bytes}

pub fn show_block(ctx: RegionCtx, player: Player, state: u32) ! AbiError {
    try ctx.player_send(player, to_bytes(try block_name(ctx, state)), true)
}
```

Leite den Übersetzungsschlüssel nicht aus der ID des Blocks ab. Eine Fackel, ein Schild, ein Kopf oder ein Banner an einer Wand trägt den Namen der stehenden Variante, und für ein Banner an einer Wand haben Clients gar keinen Text. [`id_translation_key`](api/id.md#id_translation_key) liefert den richtigen Schlüssel für einen Block, einen Gegenstand oder einen Entitätstyp.

Der Block eines Plugins bekommt einen Schlüssel im Namensraum des Plugins, `block.smith.deco.lamp` für `smith:deco/lamp`, den dein Ressourcenpaket übersetzen kann. Ohne Übersetzung sehen Spieler den Pfad mit großen Anfangsbuchstaben, `Deco Lamp`.

### Orte von Interesse {#points-of-interest}

Seit API 1.120 liefert `point_of_interest(ctx, state)` aus `calcite.blocks` ein `PointOfInterest` oder `none`. Am Kopfende eines roten Betts ist `kind` gleich `minecraft:home`. Das Fußende und ein Strohbett haben keinen solchen Ort. Der Block eines Plugins hat derzeit keinen, egal was seine Vorlage hat. Spätere Versionen können das ändern.

Bei einer Glocke ist `kind` gleich `minecraft:meeting`, `max_tickets` ist 32 und `valid_range` beträgt 6 Blöcke. Die Grenze bleibt gleich, wenn Mobs Tickets belegen. Ein Bienenstock ist ein solcher Ort mit einer Grenze von null. Die Funktion übersetzt `not_found` von `block_poi(state)` in `none` und reicht andere Fehler weiter. Wie `block_info` braucht sie weder Welt noch Berechtigung.

### Flüssigkeitshöhe {#fluid-height}

`FluidState.of(info)` liest ein `BlockInfo` ohne Serveraufruf aus. Bei einem trockenen Block ist `entry` gleich `none` und `amount` gleich 0. Sowohl eine Quelle (`source`) als auch eine fallende Flüssigkeit haben die Menge 8. Mit `is_falling()` prüfst du, ob die Flüssigkeit fällt.

`own_height()` gibt die Menge in Neunteln eines Blocks an. `height(above)` liefert 1, wenn der Block direkt darüber dieselbe Flüssigkeit enthält, sonst die eigene Flüssigkeitshöhe des Blocks. Eine Quelle und ihre fließenden Zustände teilen sich einen Registereintrag. Auch Wasser in einem gefluteten Block zählt als Wasser.

```calx
import calcite.{AbiError, BlockPos, RegionCtx, STATUS_BAD_ARGUMENT, World}
import calcite.blocks.{BlockFace, FluidState}

pub fn fluid_height(ctx: RegionCtx, world: World, pos: BlockPos) -> f32 ! AbiError {
    let here = FluidState.of(try ctx.block_info(try ctx.block_get(world, pos)))
    if here.entry == none { return 0.0f32 }
    let up = BlockFace.Up.relative(pos) else fail AbiError { code: STATUS_BAD_ARGUMENT }
    let above = FluidState.of(try ctx.block_info(try ctx.block_get(world, up)))
    return here.height(above)
}
```

### Strömung einer Flüssigkeit {#fluid-current}

Seit API 1.119 gibt `block_fluid_current(world, pos, state)` an, in welche Richtung eine Flüssigkeit an einer Stelle fließt und Entitäten dort schiebt. Das Ergebnis ist ein Vektor der Länge 1 oder null bei einem trockenen Block oder ruhender Flüssigkeit. Es sagt nichts über die Stärke des Schubs aus. Übergib das Ergebnis von `block_get` für die jetzige Strömung oder einen anderen Zustand, um ihn auszuprobieren. Eine Kante kann die Strömung seitwärts lenken und eine Wand fallendes Wasser nach unten.

Nur bereits übernommene Nachbarblöcke zählen. Im Server-Bereich zeigt `block_get` einen Block, den der Aufruf gerade gesetzt hat. Die Strömung ist aber noch die von vorher.

Die Funktion gibt `bad_argument` bei ungültigem Zustand oder ungültiger Höhe zurück, `out_of_region` an einer Regionsgrenze, `not_found`, wenn ein benachbarter Chunk nicht geladen ist oder gerade entladen wird, und `wrong_phase` im Aufruf eines Providers oder bei einer Berechtigungsprüfung.

### Ein Block an seinem Platz {#a-block-where-it-stands}

Seit API 1.176 lesen diese Aufrufe einen Block an seiner Position, in einer Region oder im Server-Bereich. Sie laden nie einen Chunk und halten einen fehlenden nie für Luft. In einer Berechtigungsprüfung oder einem `mob_ai`-Aufruf geben sie `wrong_phase` zurück.

| Aufruf | Rückgabewert | Fehler |
| --- | --- | --- |
| `block_shape_at(world, pos, state, kind)` | Die Quader, die `state` dort hätte, im Format von `block_shape`. Blumen stehen außerhalb der Mitte, und eine Shulkerkiste ist so weit offen wie die dort. | `bad_argument` für einen Zustand, eine Art oder eine Höhe, die es nicht gibt. `not_found`, wenn der Chunk nicht vollständig ist oder gerade entladen wird. `out_of_region` außerhalb der aufrufenden Region. |
| `block_ray(world, pos, from, to, blocks, fluids)` | Wo und auf welcher Seite eine Linie diesen einen Block und seine Flüssigkeit trifft, der nähere Treffer zuerst. Blöcke dazwischen halten sie nicht auf. | Ebenso, außerdem `conflict` bei einem Block, den dieser Serveraufruf gerade gesetzt hat. |
| `block_signals(world, pos)` | Die Redstone-Signale auf seinen sechs Seiten als [`BlockSignals`](api/types.md#blocksignals). | `not_found` oder `out_of_region` für jeden Chunk im Umkreis von 3 Blöcken. `conflict`, wenn `block_rules` eines Plugins die Stärke in der Nähe bestimmt. |
| `block_check(world, pos, state)` | [`BlockCheck`](api/types.md#blockcheck)-Bits: ob `state` dort bestehen könnte und ob jemand darin ersticken würde. | `not_found` oder `out_of_region` für jeden Chunk im Umkreis von 1 Block. |

```calx
import calcite.{AbiError, BlockPos, LIVE_CLIP_OUTLINE, LiveRayHit, RegionCtx, Vec3, World}
import calcite.placed_blocks.{Signals, fit, passable}
import calcite.rays.{Ray}

pub fn has_room(ctx: RegionCtx, world: World, pos: BlockPos, state: u32) -> bool ! AbiError {
    return (try passable(ctx, world, pos)) and (try fit(ctx, world, pos, state)).survives
}

pub fn looked_at(ctx: RegionCtx, world: World, eye: Vec3, look: Vec3) -> LiveRayHit? ! AbiError {
    var ray = try Ray.directed(eye, look, 5.0)
    ray.blocks = LIVE_CLIP_OUTLINE
    return try ray.first_loaded(ctx, world, |_hit| true)
}

pub fn would_light(ctx: RegionCtx, world: World, pos: BlockPos) -> bool ! AbiError {
    return (try Signals.read(ctx, world, pos)).powered()
}
```

`passable` richtet sich nach der Kollision, `bounding_box` nach dem Umriss. Ein offenes Zauntor hat einen Quader, hält aber niemanden auf. `collision_at` und `outline_at` liefern alle Quader in Weltkoordinaten.

`Signals` enthält für jede Seite, was der Block dort diesem gibt (`received`), womit er ihn direkt versorgt (`direct`), was dieser Block dorthin gibt (`given`), und die Stärke des Staubs dort (`dust`). `power()` ist der stärkste Staub, der ihm ein Signal gibt, oder 15, wenn das nur etwas anderes tut. Blöcke, die derselbe Aufruf vorher gesetzt hat, zählen noch nicht, auch nicht für `block_check`.

`Ray.on_block` prüft einen Block. `Ray.first_loaded` geht höchstens `limit` Blöcke durch, standardmäßig 256, und schlägt beim ersten fehl, den es nicht lesen kann. Ein Treffer liegt also nie hinter einer Lücke. Eine Linie durch mehr als `limit` Blöcke schlägt mit `bad_argument` fehl, bevor sie einen liest. Live-Instanzen nutzen stattdessen `Ray.first_block` und `Signals.live`. Im Serverkontext geht der Strahl durch Blöcke, die dieser Aufruf entfernt hat. An einem Block, den der Aufruf auf einen anderen Zustand als Luft gesetzt hat, endet die Suche mit `conflict`, bis die Änderung wirksam wird.

## Schilder lesen {#reading-signs}

`Sign.read(ctx, world, pos)` liest ein geladenes Schild oder Hängeschild in dieser Region. Im Serverkontext ist dafür `whole_world` erforderlich. `Sign.decode(ctx, bytes)` liest in jedem `Ctx` ein einzelnes gespeichertes Compound-Tag bis 1 MiB. Die Momentaufnahme enthält `hanging`, `waxed` und `allow_op_features`. Vorderseite `front` und Rückseite `back` enthalten jeweils die Färbung `color`, den Leuchtstatus `glowing`, vier Zeilen in `messages` und gegebenenfalls `filtered_messages`. Jede Zeile behält die ursprüngliche Komponente `component` und den Klartext `plain`.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.kit.{Event}
import calcite.signs.{SignView}

pub fn filtered_first_line(ctx: RegionCtx, e: Event) -> String? ! AbiError {
    let side = (try SignView.for_command(ctx, e)) else return none
    return some(side.filtered_lines[0].copy())
}
```

In `player_sign_command` liest `SignView.for_command` die angeklickte Seite vor jedem Befehl erneut. Ein früherer Befehl kann das Schild geändert haben. Hat er es entfernt, gibt der Aufruf `none` zurück und die übrigen Befehle können weiterhin ausgeführt werden. Das Ereignis enthält keine Filtereinstellung des Spielers. Die gespeicherten Flags erteilen keine Rechte. Für das Ändern des Befehls ist weiterhin `console` erforderlich.

`Sign.filtered_side(front)` liefert dieselbe Ansicht aus einer Momentaufnahme. `filtered_lines` enthält immer vier Zeilen. `has_filtered_copy` ist nur wahr, wenn diese Seite eine gültige Liste `filtered_messages` hat. Fehlt die Liste oder ist sie fehlerhaft, stammen alle vier Zeilen aus `messages` auf dieser Seite.

## Lagerfeuer {#campfires}

`Campfire.read` liest ein Lagerfeuer oder Seelenlagerfeuer einmal in der aktuellen Region oder auf dem Server mit `whole_world`. Der Gegenstandscodec prüft jeden Stapel. `slots` liefert alle vier Plätze, `slot(index)` prüft den Index von 0 bis 3. Auf einem leeren Platz gilt `item == none`, doch `elapsed` und `total` können noch Tickwerte enthalten. Änderungen an einem `ItemEdit` der Momentaufnahme lassen den Block unverändert.

```calx
import calcite.{AbiError, BlockPos, RegionCtx, World}
import calcite.campfires.{Campfire}

pub fn cooking(ctx: RegionCtx, world: World, pos: BlockPos, index: i32) -> String? ! AbiError {
    let fire = try Campfire.read(ctx, world, pos)
    let part = try fire.slot(index)
    let stack = part.item else return none
    return some("{stack.item_id()} {part.elapsed}/{part.total}")
}
```

`Campfire.decode(ctx, bytes)` akzeptiert einen gespeicherten NBT-Verbund vom Typ `minecraft:campfire` bis 1 MiB. `Items` darf fehlen oder Lücken haben. Jeder Stapel braucht einen eigenen `Slot` als Byte von 0 bis 3. Fehlende Werte in `CookingTimes` oder `CookingTotalTimes` beginnen bei null. Nur die ersten vier Ganzzahlen jedes Arrays zählen. Ein anderer Blockentitätstyp ergibt `bad_argument`, fehlerhafte Plätze oder Zeitangaben ergeben `bad_layout`. Fehler beim Lesen des Blocks oder Prüfen der Gegenstände werden weitergegeben.

## Braustände {#brewing-stands}

`BrewingStand.read(ctx, world, pos)` liest die vier Menüwerte einmal in der aktuellen Region oder auf dem Server mit `whole_world`. Das erste Wertepaar zeigt die verbleibende Zeit und die Gesamtdauer in Ticks. Das zweite zeigt die übrigen Ladungen und die Gesamtzahl der Ladungen beim letzten Nachfüllen. Im Brennstoffplatz kann noch ungenutzter Brennstoff liegen.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.brewing_stands.{BrewingStand}
import calcite.kit.{Event}

pub fn brew_status(ctx: RegionCtx, event: Event) -> String ! AbiError {
    let stand = try BrewingStand.from_event(ctx, event)
    return "{stand.ticks_left}/{stand.total_ticks} {stand.fuel}/{stand.total_fuel}"
}
```

Bei `brew_start` hat der Braustand bereits eine Ladung verbraucht. Eine Änderung der vorgeschlagenen Dauer wird erst nach der Rückkehr der Handler wirksam. Bei `brew` bleibt noch ein Tick, bevor der Braustand in diesem Tick gegebenenfalls Brennstoff nachfüllt und die Zutat verbraucht.

`BrewingStand.decode(bytes)` akzeptiert einen gespeicherten `minecraft:brewing_stand`-Verbund bis 1 MiB. Fehlen Werte für `ticks_left` (`BrewTime`), `total_ticks` (`total_brew_time`), `fuel` (`Fuel`) oder `total_fuel`, gelten in dieser Reihenfolge 0, 400, 0 und 20. Ein neuer Stand speichert für beide Gesamtwerte 0, bis er zum ersten Mal braut und nachfüllt. Prüfe sie also, bevor du teilst. Ein nicht numerischer Wert ergibt `bad_layout`, eine andere Blockentität `bad_argument`.

## Wann der Server Blöcke setzt {#when-blocks-are-set}

Während eines Aufrufs prüft der Host jeden Schreibzugriff sofort und merkt ihn für diesen Aufruf vor. Er setzt die Blöcke erst, wenn der Aufruf erfolgreich war. Gibt der Aufruf einen Fehler zurück, tritt ein Laufzeitfehler auf oder läuft die Zeit ab, entfällt der gesamte Schreibvorgang dieses Aufrufs. Änderungen aus einem früheren erfolgreichen Aufruf im selben Schritt bleiben erhalten.

Der Server setzt die Blöcke am Ende des Schritts, der den Aufruf ausgelöst hat. Als einzelne Schritte zählen ein Befehl, ein Paket samt ausgelösten Ereignissen, eine Antwort mit Befehlsvorschlägen, das Verlassen des Servers oder der Tick eines einzelnen Blocks oder einer Entität. Auch der Eintritt ins Spiel ist ein eigener Schritt. Pro Tick laufen die Spieler-Callbacks in drei Schritten ab. Zuerst verarbeitet der Server abgeschlossene Ein- und Ausgaben, die zu Tick-Beginn zugestellten Nachrichten, noch ausstehende Beitritts-Callbacks und `tick_start`. Es folgt der globale Tick mit seinen globalen Nachrichten und Aufgaben. Den Abschluss bilden die übrigen in diesem Tick fälligen Nachrichten und Aufgaben. Spätere Schritte sehen die zuvor gesetzten Blöcke. Aufgaben im selben Schritt sehen die Änderungen der jeweils anderen Aufgaben noch nicht. Der Server setzt die Blöcke in der Reihenfolge der Schreibzugriffe, nachdem er die zuvor im Schritt vorgemerkten Aktionen ausgeführt hat. Die Folgen verarbeitet er Runde für Runde. Dazu gehören Aktualisierungen von Nachbarblöcken, Block-Callbacks und deren Schreibzugriffe. Nach 512 Runden bricht der Server die Kette ab und protokolliert die Zahl der übersprungenen Blöcke. Das Setzen eines Blocks und der dadurch ausgelöste Callback brauchen jeweils eine Runde. Ein Callback, der durch das Setzen eines Blocks sich selbst erneut auslöst, läuft also etwa 256-mal.

Die Handler für `tick_end` bilden einen eigenen Schritt, nachdem die Welten und Verbindungen ihren Tick abgeschlossen haben. Der Server übernimmt alle vorgemerkten Schreibzugriffe zusammen, sobald der globale Handler fertig ist.

Was Handler eines Ereignisses über einen Block an Blöcken geändert haben, ist da, bevor der Server mit dem Ereignis fortfährt. Das sind `block_break`, `explosion_blocks`, `sign_change`, `player_interact_block`, `player_hit_block`, `bucket_use` und `block_harvest`. Setzt ein `block_break`-Handler einen Block an die Stelle des abgebauten, wird dieser abgebaut und lässt seine Drops fallen. Setzt er Luft, fällt nichts.

Weder der Aufruf selbst noch nachfolgende Handler im selben Schritt können seine Änderungen schon lesen. `block_get` direkt nach `block_set` liefert also den alten Zustand. Erst nach dem Setzen steht fest, welchen Zustand `setBlock` tatsächlich hinterlässt. Sand fällt, wenn du ihn in der Luft platzierst, eine Fackel ohne Halt löst sich und ein Block kann sich durch seinen eigenen `onPlace`-Callback verändern. Da der Server die Blöcke erst nach erfolgreichem Abschluss setzt, bleibt die Welt auch dann unverändert, wenn der Aufruf mittendrin scheitert.

## Prüfungs-Spawner und Tresore {#trial-spawners-and-vaults}

`TrialSpawner.read` und `Vault.read` lesen jeweils einen geladenen Block und seine gespeicherte Blockentität in der aktuellen Region oder auf dem Server mit `whole_world`. Der Block liefert `phase` und `ominous`. Die Momentaufnahmen enthalten nur diese Werte, Zeitangaben und Reichweiten. Spielerlisten und Belohnungen bleiben außen vor.

`cooldown_ends_at`, `next_mob_spawns_at` und `state_updating_resumes_at` beim Tresor sind absolute Spielticks. Null bedeutet, dass kein Zeitpunkt gesetzt ist. Übergib für alle Fristen denselben Wert von `server_tick()` an `ticks_until`. Ist eine Frist abgelaufen, kommt null zurück. Aus dem Zeitpunkt allein lässt sich kein Spawn und keine Belohnung vorhersagen.

```calx
import calcite.{AbiError, BlockPos, RegionCtx, World}
import calcite.trials.{TrialPhase, TrialSpawner, Vault, ticks_until}

pub fn timers(ctx: RegionCtx, world: World, spawner: BlockPos, vault: BlockPos) -> (i64, i64) ! AbiError {
    let trial = try TrialSpawner.read(ctx, world, spawner)
    let lock = try Vault.read(ctx, world, vault)
    let now = try ctx.server_tick()
    let cooldown = if trial.phase == TrialPhase.Cooldown { ticks_until(now, trial.cooldown_ends_at) } else { 0i64 }
    return (cooldown, ticks_until(now, lock.state_updating_resumes_at))
}
```

Beim Spawner beträgt `target_cooldown_length` standardmäßig 36.000 Ticks und `required_player_range` 14 Blöcke (1–128). Beim Tresor gelten für `activation_range` und `deactivation_range` standardmäßig 4 und 4,5 Blöcke. Verwende für `decode(state, bytes)` passende `BlockData` und den vollständigen gespeicherten Tag aus demselben Tick bis 1 MiB. Unterschiedliche Typen ergeben `bad_argument`, ungültige Zeiten oder Reichweiten `bad_layout`.

### Spawner-Einstellungen {#spawner-settings}

Mit `calcite.spawners` bearbeitest du eine Momentaufnahme. `SpawnerSettings.read` liest einen gewöhnlichen Kreaturen-Spawner. `decode(bytes)` erwartet den vollständigen gespeicherten Tag mit der ID `minecraft:mob_spawner`. Eine Verzögerung von `-1` fordert eine neue Ziehung an. Bei einer Spielerreichweite von `0` bleibt der Spawner inaktiv. Negative Werte schalten die Entfernungsprüfung ab.

`TrialSettings.read` hält `normal` und `ominous` getrennt. `TrialConfig.Named` behält den Registrierungsschlüssel bei. `TrialConfig.Inline` enthält Spawn-Regeln und gewichtete Belohnungen. `targets(additional_players)` zählt die zusätzlichen Spieler nach dem ersten hinzu und rundet erst dann ab. Das Beispiel bereitet die Änderung nur für eine direkt angegebene ominöse Konfiguration vor.

```calx
import calcite.{AbiError, BlockPos, RegionCtx, World}
import calcite.spawners.{TrialConfig, TrialSettings}

pub fn wave_delay(ctx: RegionCtx, world: World, pos: BlockPos) -> List<u8>? ! AbiError {
    var settings = try TrialSettings.read(ctx, world, pos)
    let TrialConfig.Inline(current) = settings.ominous.copy() else return none
    var wave = current
    wave.ticks_between_spawn = 80
    settings.ominous = TrialConfig.Inline(wave)
    return some(try settings.patch())
}
```

Beim Lesen werden die Feldtypen geprüft, damit du auch ungewöhnliche gespeicherte Werte korrigieren kannst. `patch()` prüft und liefert nur Felder, die vom ursprünglich gelesenen Stand abweichen. Ohne Änderungen erhältst du einen leeren Verbund-Tag. Eine geänderte Liste ersetzt die gesamte Liste. Zusätzliche Felder übernommener Einträge bleiben erhalten.

Rufe `block_entity_nbt_merge` im selben Callback für den gelesenen Block auf. Damit reihst du die Änderung ein. Dafür brauchst du `world_write` und `console`. Der Server prüft den Block und wendet seine eigenen Speicherregeln an. Lies den Block nach jedem Zusammenführen erneut, bevor du ihn weiter bearbeitest.

Bei beiden Spawner-Arten bleibt die bereits ausgewählte Kreatur erhalten, wenn du `potentials` änderst. Beim Zusammenführen lassen sich keine Schlüssel löschen. Würden beim Ersetzen von `next_spawn` eines gewöhnlichen Spawners Regeln, Ausrüstung oder andere Daten verloren gehen, liefert `patch()` den Fehler `bad_argument`. Ersetze stattdessen `potentials` und setze `delay = -1`, damit bei der Aktivierung neu gezogen wird. `SpawnPotential.of` prüft die Schreibweise der ID, ohne die Kreatur nachzuschlagen. Bei Prüfungs-Spawnern kannst du die Abklingzeit und die Spielerreichweite nur lesen.

## Änderungen rückgängig machen {#restoring-changes}

Seit API 1.5 kannst du mit `world_restore(world, plan)` zusammengehörige Änderungen rückgängig machen. So kannst du etwa eine zerstörte Truhe mitsamt den herausgefallenen und den bereits von Spielern aufgesammelten Gegenständen wiederherstellen. Der Server führt den Plan nur aus, wenn Blöcke, Gegenstände und Inventarplätze noch den erwarteten Zustand haben. Andernfalls meldet er einen Konflikt und ändert nichts.

Für eine [Wiederherstellung mit Zustandsprüfung](inventories.md#inventory-recovery) kombiniere `Recovery.world` mit `Recovery.set_block`, `Recovery.held` mit `Recovery.set_held` oder `Recovery.entity` mit `Recovery.invert_entity`. Übergib die vollständige Momentaufnahme. Der Server kann ungeladene Ziele oder eine unsichere Umkehrung ablehnen. Prüfe bei jedem Blockbeleg `status` und `durability`. Zeilen in verschiedenen Welten werden unabhängig voneinander übernommen.

Du brauchst `world_write` und `action_audit`. Für Letzteres brauchst du eine [Freigabe](events.md#events-that-need-another-capability) des Serverbetreibers, wenn `require-trusted-plugins=true` gilt. Registriere außerdem einen Handler für `"world_restore_result"`, denn nur dort erhältst du das Ergebnis. Starte die Wiederherstellung aus einem Regionsaufruf, etwa einem Befehl oder einer Aufgabe. Aus den Handlern der [Ereignisse zur Aktionsprotokollierung](events.md#blocks-items-and-inventories) ist das nicht möglich. Speichere ihre Datensätze mit `data_write` und erstelle daraus später den Plan.

Der Plan ist ein NBT-Compound mit folgenden Schlüsseln.

| Schlüssel | Inhalt |
| --- | --- |
| `key` | Optionaler Long-Wert, den du im Ergebnis zurückerhältst. |
| `flags` | Optionale `BlockUpdate`-Flags für die Blöcke als Int. Sie müssen `BLOCK_UPDATE_SUPPRESS_DROPS` und `BLOCK_UPDATE_SKIP_BLOCK_ENTITY_SIDEEFFECTS` enthalten, damit beim Ersetzen eines Behälters nichts herausfällt. Standardmäßig kommt `BLOCK_UPDATE_NEIGHBORS \| BLOCK_UPDATE_CLIENTS` hinzu. |
| `blocks` | Die zu setzenden Blöcke. Jeder Eintrag enthält `pos` (drei Ganzzahlen), `expect` (erwarteter Zustand im Format von `after` im Abbauprotokoll) und `state` (Zielzustand im Format von `before`). Optional gibt `expect_entity` die erwartete Blockentität an. Fehlt die Angabe, darf keine vorhanden sein. Das optionale Feld `entity` ersetzt die bisherigen Daten der Blockentität. Ein Behälter enthält danach nur die angegebenen `Items`. Ein Tresor behält seine `server_data`, wenn sie in den neuen Daten fehlen. Ohne `entity` bleibt die Blockentität so, wie sie nach dem Setzen des Blocks ist. |
| `items` | Wieder einzusammelnde Gegenstände, die in der Welt liegen. Jeder Eintrag enthält `uuid` (UUID der Gegenstandsentität als String wie in `spills` und den Aufsammelprotokollen), `expect` (erwarteter Stapel einschließlich Anzahl) und optional `take` (zu entnehmende Menge von 1 bis zur Stapelgröße, standardmäßig der ganze Stapel). |
| `slots` | Zu ändernde Inventarplätze. Jeder Eintrag enthält `player` (UUID als String) und `slot` (Menüplatz 9 bis 45 wie im Aufsammelprotokoll). Gib optional mit `expect` den erwarteten Stapel an. Lass das Feld weg, wenn der Platz leer sein muss. Mit dem optionalen Feld `set` legst du den neuen Stapel fest. Lass es weg, um den Platz zu leeren. |

Ein Plan darf höchstens 4096 Einträge enthalten und keinen davon doppelt. Der Host prüft ihn direkt beim Aufruf.

- `bad_argument` erhältst du bei einem leeren oder fehlerhaft aufgebauten Plan, einem unlesbaren Zustand, einem ungültigen Stapel, einem Wert für `take` außerhalb des erlaubten Bereichs oder einem Inventarplatz, dessen `set` mit `expect` übereinstimmt. Auch wenn in `flags` eines der Pflichtflags `BLOCK_UPDATE_SUPPRESS_DROPS` und `BLOCK_UPDATE_SKIP_BLOCK_ENTITY_SIDEEFFECTS` fehlt, tritt dieser Fehler auf. Für eine `entity` muss jeder Eintrag in `Items` ein Stapel mit eigenem `Slot` und mindestens einem Gegenstand sein. Die Blockentität darf sich auch nicht selbst befüllen. Deshalb sind `LootTable` und `ejecting_loot_table` sowie die Komponenten `container` und `container_loot` mit oder ohne Präfix `minecraft:` unzulässig.
- `conflict` erhältst du, wenn der Plan die Anzahl eines Gegenstands erhöhen würde. Für jede Gegenstandsart (ID und Komponenten) addiert der Server den Zuwachs in den `entity`-Tags gegenüber `expect_entity` und den Zuwachs in den `set`-Stapeln gegenüber `expect`. Die Summe darf die unter `items` entnommene Menge nicht übersteigen. Bei einer `entity` zählen die Stapel in `Items`, `Book`, `RecordItem` und `item`, bei einem Tresor auch die in `server_data.items_to_eject`. Ein Block ohne Blockentität zählt nicht mit. Bei `expect_entity` bleiben die Daten in `server_data` unberücksichtigt, wenn die `entity` keine enthält, weil der Tresor sie dann behält. Die Blöcke selbst, ihre Bestandteile wie die `sherds` eines verzierten Krugs und Gegenstände in anderen Gegenständen wie der Inhalt einer Shulkerkiste zählen ebenfalls nicht mit. Sammle daher neben dem Inhalt eines zerstörten Behälters auch den Behälter selbst wieder ein. Diese Prüfung verhindert, dass beim Rückgängigmachen Gegenstände dupliziert werden. Sie schränkt nicht ein, was du sonst mit `world_write` erzeugen kannst.
- `out_of_region` erhältst du für einen Block außerhalb der aufrufenden Region. `wrong_phase` und `stale_handle` treten unter denselben Bedingungen wie bei `block_set` auf. Gegenstände dürfen überall in der Welt liegen und Inventarplätze jedem Spieler gehören, der online ist. Hat das Plugin `"world_restore_result"` nicht abonniert oder ist dies im aktuellen Aufruf nicht möglich, erhältst du ebenfalls `wrong_phase`.
- `budget_exceeded` erhältst du bei mehr als 4096 Einträgen, mehr als 1 MiB oder wenn bereits 256 Wiederherstellungen ausstehen.

Der Server arbeitet die Pläne ab Beginn des nächsten Ticks in der Reihenfolge ihres Eingangs ab, höchstens 16 pro Tick. Über alle Plugins hinweg dürfen maximal 256 Wiederherstellungen ausstehen. Dazu zählen auch die im aktuellen Tick fälligen Pläne und noch nicht zugestellte Ergebnisse. Bei der Ausführung vergleicht der Server jeden Eintrag mit der Welt.

- Bei einem Block entsteht ein Konflikt, wenn sein Chunk nicht vollständig geladen ist (`unloaded`), sein Zustand oder seine Blockentität von der Erwartung abweicht (`changed`), für die angegebene `entity` im Zielzustand `state` keine Blockentität vorgesehen ist (`no_block_entity`) oder ein Schutzbereich eines anderen Plugins die Änderung verbietet (`guarded`).
- Bei einem Gegenstand entsteht ein Konflikt, wenn in dieser Welt kein fallengelassener Gegenstand mit seiner UUID existiert (`missing`), sein Stapel von `expect` abweicht (`changed`) oder ein Schutzbereich eines anderen Plugins die Änderung verbietet (`guarded`). Als fehlend gilt auch ein Gegenstand, der mit einem anderen Stapel verschmolzen ist, in einem Trichter gelandet ist oder nicht mehr in der Welt liegt, weil seine Zeit abgelaufen ist.
- Bei einem Inventarplatz entsteht ein Konflikt, wenn der Spieler nicht online ist (`offline`) oder der Inhalt von `expect` abweicht (`changed`). Eine doppelte Spieler-UUID ergibt `ambiguous`.

Schon bei einem einzigen Konflikt ändert der Server nichts. Andernfalls entnimmt er die Gegenstände, aktualisiert die Inventarplätze und setzt dann die Blöcke der Reihe nach, jeweils mit ihrer `entity`. Erst wenn alle Blöcke gesetzt sind, benachrichtigt er in derselben Reihenfolge die Nachbarblöcke, sofern `BLOCK_UPDATE_NEIGHBORS` gesetzt ist. So zerstört das Entfernen eines Blocks keinen anderen Block des Plans, etwa die Kolbenbasis nach dem Entfernen des Kolbenkopfs. Die Blockform wird weiterhin bei jedem Setzen aktualisiert. Entfernst du einen Block samt dem, was darauf steht, führe deshalb den oberen Block zuerst auf. In beiden Fällen erhält jeder Handler des Plugins für `"world_restore_result"` genau einmal einen `record`. Reicht das Budget des Plugins für einen Handler nicht mehr aus, erhält dieser das Ergebnis einen Tick später.

| Schlüssel | Inhalt |
| --- | --- |
| `schema` | Int mit dem Wert 1. |
| `key` | Der Wert von `key` aus dem Plan, sofern angegeben. |
| `tick`, `time` | Der Server-Tick und die Unix-Zeit in Millisekunden. |
| `world` | Die Dimensions-ID. Entfällt, wenn die Welt entladen wurde. |
| `outcome` | `"applied"` oder `"conflict"`. |
| `status` | Seit 1.192 `applied`, `partial`, `failed` oder `conflict`. Das ältere Feld `outcome` kann auch bei fehlgeschlagenen Zeilen `applied` enthalten. |
| `entries`, `failed_count`, `complete` | Anzahl aller Einträge und der erfolglosen Einträge, jeweils Int. `complete` ist nur bei vollständigem Erfolg Byte 1. |
| `conflicts` | Ein Compound pro Konflikt mit `kind` (`"block"`, `"item"`, `"slot"` oder `"world"`), `index` (Position in der Liste des Plans) und `reason` (`"unloaded"`, `"changed"`, `"missing"`, `"offline"`, `"ambiguous"`, `"no_block_entity"` oder `"guarded"`). Bei `changed` enthält `found` den vorgefundenen Zustand als Text oder die vorgefundene Blockentität, den Stapel oder den Inventarplatz. Wurde nichts gefunden, ist das Compound leer. Bei ausgeführtem Plan ist die Konfliktliste leer. |
| `op` | Bei ausgeführtem Plan die sitzungsinterne Aktionsnummer aus demselben Zähler wie `op` in den Protokolleinträgen. |
| `failed` | Bei ausgeführtem Plan ein Compound pro fehlgeschlagenem Eintrag mit `kind`, `index` und `reason` mit dem Wert `"failed"` oder `"not_applied"`. Das betrifft Gegenstände, deren Anzahl sich nicht setzen ließ, sowie Blöcke, die nach Abschluss aller Änderungen nicht den Zustand `state` hatten, etwa sofort gezündetes TNT. Auch wenn sich die `entity` nicht laden ließ oder ein übergebener Stapel verloren ging, etwa weil der Behälter den angegebenen Platz nicht hat, erscheint hier ein Eintrag. Das Feld entfällt, wenn alle Einträge erfolgreich waren. Scheitert das Abziehen von Gegenständen, erhalten übersprungene Zeilen den Grund `not_applied`. |
| `trimmed` | Byte mit dem Wert 1, wenn der Datensatz die Ereignisgrenze von 1 MiB überschreiten würde. In diesem Fall entfällt `found` bei allen Konflikten. |

```calx
import calcite.{AbiError, GlobalCtx, LOG_LEVEL_INFO}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event}
import std.nbt.{Tag}

@plugin(id: "undo", name: "Undo", version: "0.1.0")
pub struct Undo {
    restored: Restored
}

@on("world_restore_result")
pub fn restored(ctx: GlobalCtx, e: Event) ! AbiError {
    let Tag.Compound(record) = e.fields.find("record") else return
    let Tag.String(status) = record.find("status") else return
    let Tag.Byte(complete) = record.find("complete") else return
    let Tag.Int(failures) = record.find("failed_count") else return
    let request: i64? = e.get("request")
    try ctx.log(LOG_LEVEL_INFO, "Restore {request ?? 0} {status}, complete={complete}, failed={failures}")
}
```

## Eine Welt schützen, Änderungen protokollieren und Bereiche bearbeiten {#protect-log-and-edit-a-world}

Seit API 1.11 gibt es eigene Funktionen für den Schutz von Regionen, die Protokollierung von Änderungen und umfangreiche Bearbeitungen. `calcite.world_tools` bietet dafür eine typisierte Schnittstelle. Fordere zum Lesen der Änderungen `action_audit` an, für die übrigen Funktionen `world_write`. Die zugrunde liegenden Aufrufe sind `world_changes_watch`, `world_changes_read`, `world_guards_set`, `world_guards_read`, `world_edit`, `world_edit_read`, `world_edit_end`, `world_feature_preview` und `world_copy`.

Mit `set_guards` ersetzt du alle Schutzbereiche deines Plugins in einer Welt. Der Server setzt den Schutz selbst durch, ohne das Plugin aufzurufen. Das gilt für Explosionen, Feuer, Flüssigkeiten, Kolben, Mobs, Wachstum und die weiteren unter [`world_guards_set`](api/world.md#world_guards_set) aufgeführten Ursachen. Mit `deny_from_outside` hältst du Wasser oder Kolben von außen an der Grenze auf, ohne sie im Inneren einzuschränken. Überlappen sich Bereiche, gilt die Regel mit der höchsten Priorität, die die jeweilige Ursache nennt. Der Schutz übersteht ein Neuladen und bleibt auch dann erhalten, wenn der Server das Plugin wegen eines Fehlers deaktiviert. Setze die Bereiche daher nur bei Änderungen neu. Der Server speichert sie mit der Welt, sodass sie nach einem Neustart ab dem ersten Tick gelten. Fehlt ein Plugin, bleiben seine Bereiche bis zu seiner Rückkehr gespeichert. Ist die Datei `data/calcite/guards.dat` im Dimensionsordner beschädigt, greift der Schutz erst wieder, wenn das Plugin die Bereiche erneut festlegt. Der Server nennt die betroffene Welt im Protokoll und bewahrt die Datei als `guards.dat_old` auf.

Dieselben Bereiche können Spielern verbieten, Blöcke abzubauen oder zu setzen, Behälter zu öffnen, Türen zu benutzen, Tiere zu verletzen und weitere Aktionen von `ACT_BREAK` bis `ACT_WARP` auszuführen. `all_player_acts` fasst die üblichen Aktionen zusammen. Mit `members` wählst du aus den an `set_guards` übergebenen Listen diejenige aus, deren Mitglieder diese Aktionen ausführen dürfen. `exempt` enthält Spieler, die von allen Verboten der Bereiche ausgenommen sind. Wer abgewiesen wird, sieht die höchstens 65.535 Bytes lange Nachricht `message`. Mit `corners` begrenzt du die Grundfläche eines Bereichs auf ein Polygon.

Du kannst auch das Betreten (`ACT_ENTER`) und Verlassen (`ACT_LEAVE`), das Wegwerfen und Aufheben von Gegenständen sowie die Verwendung von Enderperlen und Chorusfrüchten verbieten. Mit `all_commanded` erfasst du Änderungen durch Befehle und andere Plugins. Die eigenen Schutzbereiche schränken ein Plugin nie ein. Befehle und Bearbeitungen im Auftrag eines Mitglieds sind erlaubt. Das gilt auch für das Hinzufügen, Ändern und Entfernen von Entitäten, etwa mit `/summon` oder `/kill`. `ACT_ARRIVE` verhindert die Ankunft per Teleportbefehl, beim Beitritt oder beim Respawn. Wer dort dem Spiel beitreten oder respawnen würde, landet stattdessen am Weltspawn. `ACT_HEAL` und `ACT_HUNGER` unterbinden natürliche Heilung und Hunger auch für Mitglieder. Mit `mobs` beschränkst du die Spawnregeln auf bestimmte Entitätstypen. Gibst du dem Bereich ein `tag`, benachrichtigt `"player_boxes_changed"` dein Plugin jedes Mal, wenn ein Spieler den Bereich betritt oder verlässt, unabhängig davon, wie er die Grenze überquert. Um im Einzelfall selbst zu entscheiden, brich `"block_break"`, `"block_place"`, `"player_interact_block"`, `"player_interact_entity"` oder [`"player_attack_entity"`](events.md) ab.

Ab API 1.40 kann ein Schutzbereich auf bestimmte Dinge beschränkt sein. `types` nennt Blöcke, Entitätstypen und Gegenstände oder nach einem `#` deren Tags, auch solche eines Plugins. Alles, was der Bereich festlegt, gilt dann nur dafür oder mit `all_but` für alles andere. Über den Rest entscheiden Bereiche mit niedrigerer Priorität. So kann ein Grundstück das Bauen verbieten und trotzdem allen erlauben, Fackeln aufzustellen. Dafür legst du einen zweiten Bereich darüber, den `Guard.about` aus dem ersten erstellt. Bei Mobs und Explosionen kommt es auf die Entität an, die dahintersteht. Bei Vorgängen der Welt kommt es auf den Block an, der wächst, sich ausbreitet, abstirbt oder schmilzt, oder auf das, was an seiner Stelle entsteht. Womit ein Spieler baut, was er platziert oder verändert, betrifft sowohl den Gegenstand als auch den Block oder die Entität. Es genügt, wenn eines davon in `types` steht. Spielt der Gegenstand keine Rolle, etwa beim Einstellen eines Verstärkers, beim Drehen eines Gegenstands im Rahmen oder beim Sitzen auf einem Kissen, zählt nur der Block oder die Entität. Dasselbe gilt für das Abbauen, Schlagen, Öffnen und Benutzen. Eine leere Liste betrifft nichts. `all_typed` enthält die Ursachen, die ein solcher Bereich nennen darf. Bei einer anderen schlägt `set_guards` mit `bad_argument` fehl. Ein Name, den der Server nicht kennt, betrifft nichts. Tags richten sich nach `/reload`.

Verwende `types`, um eigene Mobs eines Plugins vor Angriffen durch Spieler zu schützen. Wie in 1.0 schützen Bereiche ohne `types` Objekte mit `pickable` über `ACT_BREAK` und `ACT_PLACED_HURT` weiterhin vor direkten Treffern und Projektilen. Tags und Namen wie `:bat` gelten nur in `types`. Die alte Liste `mobs` nimmt weiterhin Entitätstyp-IDs nur für das Spawnen entgegen. Zum Limit von 65.536 Namen pro Aufruf zählen nur Listen, die `types` verwendet. Jede gemeinsam genutzte Liste zählt einmal.

Einige übliche Flags von Regions-Plugins lassen sich so als Schutzbereiche ausdrücken:

| Flag | Ursache | `types` |
| --- | --- | --- |
| `enderman-grief` | `CAUSE_MOB` | `minecraft:enderman` |
| `snowman-trails` | `CAUSE_MOB` | `minecraft:snow_golem` |
| `snow-fall` | `CAUSE_FREEZE` | `minecraft:snow`, `minecraft:powder_snow_cauldron` |
| `ice-form` | `CAUSE_FREEZE` | `minecraft:ice` |
| `leaf-decay` | `CAUSE_DECAY` | `#minecraft:leaves` |
| `crop-growth` | `CAUSE_GROWTH` | `#minecraft:crops` |
| `sleep` | `ACT_USE` | `#minecraft:beds` |
| `lighter` | `ACT_BUILD` | `minecraft:flint_and_steel`, `minecraft:fire_charge` |
| `item-frame-rotation` | `ACT_BUILD` | `minecraft:item_frame`, `minecraft:glow_item_frame` |
| `enderpearl` | `ACT_WARP` | `minecraft:ender_pearl` |
| `chorus-fruit-teleport` | `ACT_WARP` | `minecraft:chorus_fruit` |

Der Server prüft einen Bereich für den Block, den ein Spieler abbaut oder platziert, samt dessen anderer Hälfte, aber nicht für das, was dabei mit verschwindet. Schützt ein Bereich Schilder, Fackeln oder Schienen, kann jemand trotzdem den Block darunter oder dahinter abbauen, sodass sie herunterfallen. Schützt er niedriges Gras, Schnee oder Wasser, kann jemand trotzdem hineinbauen. Nenne auch die tragenden Blöcke oder brich `"block_break"` und `"block_place"` ab. Macht ein anderes Plugin in `"block_place"` aus einem Block etwas anderes, folgt keine erneute Prüfung. Einen Creeper anzuzünden ist `ACT_USE_ENTITY` und betrifft den Creeper. `lighter` verhindert das also nicht. Golems und Wither sind die Ausnahme: Lehnt ein Bereich die Änderung eines Blocks im Muster oder die Truhe ab, die ein Kupfergolem hinterlässt, entsteht nichts und alle Blöcke bleiben stehen.

Einen Gegenstand in einen Rahmen zu legen und ihn dort zu drehen, ist dieselbe Aktion. Dasselbe gilt für das Reiten und Füttern eines Mobs. Verhindert ein Bereich das Wachsen von `#minecraft:logs`, entsteht ein Baum ohne Stamm. Nenne den Setzling, um das Wachstum ganz zu verhindern. Hinter der Explosion eines Betts oder Seelenankers steht keine Entität. Nur ein Bereich mit `all_but` oder ohne `types` verhindert sie.

`joined` fasst Bereiche mit derselben Nummer für `deny_from_outside` zu einem Ort zusammen. Wasser, Lava und Kolben gelangen dann von einem in den anderen, aber weiterhin nicht von anderswo hinein. Das ist für Grundstücke aus mehreren Bereichen gedacht. Bereiche eines anderen Plugins mit derselben Nummer bleiben von deinen getrennt.

`message` ist reiner Text. Für Farben, Übersetzungen oder einen Hover-Text übergibst du stattdessen `text` mit einer Komponente, etwa `try Text.parse("<red>This plot is taken").component(ctx)`. Ein `translate` mit `fallback` zeigt jedem Spieler seine eigene Sprache, sofern ein Ressourcenpaket sie enthält. Der Server sendet die Komponente bei jedem abgelehnten Klick erneut. Halte sie daher kurz. Bei einem `text` über 64 KiB schlägt `set_guards` mit `bad_argument` fehl.

`read_guards` liefert die Schutzbereiche dieses Plugins in der Form, die `set_guards` erwartet, beginnend mit der höchsten Priorität. Damit prüfst du, was in einer Welt nach einem Neustart noch vorhanden ist. Auch für ein Plugin, das selbst nichts speichert, ist die Funktion gedacht. Sie liefert den aktuell gültigen Stand, also nicht das, was derselbe Aufruf gerade gesetzt hat. Da sie jedes Mal alle Bereiche liest, rufe sie nicht in jedem Tick auf.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{command, plugin}
import calcite.kit.{Text}
import calcite.world_tools.{read_guards, set_guards}

@plugin(id: "signs", name: "Signs", version: "0.1.0", api: "1.40")
pub struct Signs {
    sign: Sign
}

@command("sign")
pub fn sign(ctx: RegionCtx) -> Text ! Text {
    let count = match repaint(ctx) { ok(n) => n, err(e) => fail Text.plain("failed {e.code}") }
    return Text.plain("{count} boxes")
}

// Puts one message on every box this plugin has in the world.
fn repaint(ctx: RegionCtx) -> usize ! AbiError {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    var mine = try read_guards(ctx, world)
    let text = try Text.parse("<red>This plot is taken").component(ctx)
    for i in 0..mine.guards.len() { mine.guards[i].text = text.copy() }
    try set_guards(ctx, world, mine.guards, mine.members, mine.exempt)
    return mine.guards.len()
}
```

Schutzbereiche unterscheiden keine Schadensarten. Das kann [`"entity_damage"`](events.md). Brich in diesem Fall stattdessen dieses Ereignis ab. Das folgende Beispiel legt ein Grundstück mit zwei Bereichen und zwei Ausnahmen an:

```calx
import calcite.{AbiError, BlockPos, RegionCtx}
import calcite.attrs.{command, plugin}
import calcite.kit.{Text}
import calcite.world_tools.{ACT_BUILD, ACT_USE, CAUSE_MOB, Guard, all_fluids, all_player_acts, mask_of, set_guards}

@plugin(id: "plots", name: "Plots", version: "0.1.0", api: "1.40")
pub struct Plots {
    plot: Plot
}

@command("plot")
pub fn plot(ctx: RegionCtx) ! Text {
    match lay_out(ctx) { ok => {}, err(e) => fail Text.plain("failed {e.code}") }
}

fn lay_out(ctx: RegionCtx) ! AbiError {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    let house = Guard {
        min: BlockPos { x: 0, y: -64, z: 0 },
        max: BlockPos { x: 31, y: 319, z: 31 },
        deny: all_player_acts(),
        deny_from_outside: all_fluids(),
        message: "This plot is taken",
        joined: 1,
    }
    // Water may run from the house into the garden, but not in from the street.
    var garden = house.copy()
    garden.min.x = 32
    garden.max.x = 47
    // Anyone may put down torches and beds in the house, and sleep there.
    var guests = house.about(["minecraft:torch", "#minecraft:beds"], allow: mask_of([ACT_BUILD, ACT_USE]))
    guests.priority = 1
    // Endermen leave the garden alone. A snow golem still leaves its trail.
    let endermen = garden.about(["minecraft:enderman"], deny: mask_of([CAUSE_MOB]))
    try set_guards(ctx, world, [house, garden, guests, endermen])
}
```

`watch_changes` protokolliert ab diesem Zeitpunkt jede Blockänderung in der Welt. Solange `data` nicht falsch ist, erfasst die Funktion auch Änderungen an Behälterplätzen und Blockentitätsdaten. Jeder Eintrag nennt die Ursache und, soweit bekannt, den verantwortlichen Spieler oder die Entität, das Plugin und den auslösenden Block. Bei Befehlen steht dort der Spieler, der den Befehl ausgeführt hat. Die Weltgenerierung wird nicht protokolliert. Mit `items` verfolgst du anhand der UUID aus `ItemIds.of` auch, wann Gegenstände in die Welt gelangen, aufgesammelt werden, mit anderen Stapeln verschmelzen oder verloren gehen. Wirft ein Spieler etwas weg, baut einen Block ab oder tötet einen Mob im Nahkampf, gilt er als Ursache für die jeweiligen Drops. Nur geworfene Gegenstände haben einen `thrower` in ihren `ItemIds`. Das ist der Spieler oder Mob, der sie geworfen hat. Ist ein Spieler die Ursache, aber nicht der `thrower`, hat ein Mob seinetwegen den Gegenstand geworfen, etwa ein Hilfsgeist oder ein Kupfergolem. Beim Durchqueren eines Portals verzeichnet das Protokoll in der einen Welt einen Verlust und in der anderen einen neuen Gegenstand, jeweils mit `CAUSE_PORTAL`. Der Werfer bleibt erhalten. Bei einem Weltwechsel durch einen Befehl oder ein Plugin gilt dieser Befehl bzw. dieses Plugin als Ursache. Mit `entities` erfasst du außerdem das Platzieren und Entfernen von Rahmen, Gemälden, Rüstungsständern, Booten, Loren und Endkristallen samt den Daten für die Wiederherstellung.

Mit `held` (ab API 1.42) erfasst du außerdem jeden geänderten Slot in Rahmen, Rüstungsständern, Truhenbooten, Güterloren, Trichterloren und der Endertruhe eines Spielers. Eine solche Änderung liest du mit `HeldChange.of` aus. Du erhältst die UUID der Entität oder des Besitzers der Endertruhe, den Slot, den Stapel davor und danach und die Drehung des Gegenstands in einem Rahmen. `held` schaltet auch `entities` ein, denn wenn ein solches Objekt mit Gegenständen darin platziert wird oder verloren geht, entsteht nur eine einzige Änderung, deren Daten den gesamten Inhalt enthalten. Das Laden und Entladen eines Chunks gilt nicht als Änderung. Wandert ein Stapel zwischen einer Entität und einem Block oder einem fallengelassenen Gegenstand, kann die Änderung der Entität nach der anderen kommen. Die Änderung einer Endertruhe steht am Ort ihres Besitzers in dessen aktueller Welt. Esel und andere Tiere mit Truhen sowie die Ausrüstung von Mobs werden nicht erfasst. Ein älterer Server lehnt `held` mit `bad_argument` ab.

Prüfe vor dem Zurücklegen eines solchen Stapels, ob der Slot noch enthält, was die Änderung darin hinterlassen hat. Keiner der folgenden Aufrufe prüft das für dich.

- Rahmen: `entity_nbt_merge` mit `Item` und `ItemRotation`. Mit `minecraft:air` als `Item` leerst du ihn.
- Truhenboot oder Lore: `entity_nbt_merge` mit `Items`. Das ersetzt die ganze Liste. Lies sie mit `entity_nbt_read` und ändere darin den Slot.
- Nicht mehr vorhandenes Objekt: `Edit.add_entity` mit den Daten aus seinem `CHANGE_ENTITY_GONE`, die den gesamten Inhalt enthalten.
- Endertruhe, solange ihr Besitzer online ist: `item replace entity <name> enderchest.<slot> with <item>`, ausgeführt mit `command_run_console`.

Lies das Protokoll mit `read_changes` seitenweise. Speichere jede Seite, bevor du ab ihrem `next` weiterliest, denn danach darf der Server frühere Einträge verwerfen. Ist `missed` ungleich 0, hat das Plugin zu langsam gelesen und entsprechend viele Änderungen verpasst. Der Sonderwert `MISSED_UNKNOWN` steht für eine Nummer aus einem früheren Protokoll und gibt keine Anzahl an.

Jede Welt hat ein eigenes, fortlaufend nummeriertes Protokoll, das der Server nicht speichert. Ein neues Protokoll beginnt bei jedem Serverstart einschließlich eines Hot-Restarts, beim erneuten Laden der Welt und wenn ein Plugin eine zuvor von keinem Plugin beobachtete Welt überwacht. Mit einem `next` aus einem früheren Protokoll erhältst du eine Seite ab der ältesten noch verfügbaren Änderung. Dabei steht `missed` auf `MISSED_UNKNOWN`, selbst wenn das Plugin zuvor alles gelesen hatte. Ein Neuladen des Plugins beginnt kein neues Protokoll. In `"server_stopping"` kannst du das Protokoll noch lesen. Lies es dort bis zum Ende und auch in `"tick_end"`, wenn bei einem Absturz nichts verloren gehen darf. In `on_unload` geht das nicht. Speichere zu jeder Seite, ob `waiting` den Wert 0 hatte. So erkennst du nach einem Neustart, ob dein Plugin im Rückstand war. Änderungen nach dem letzten Lesen, während die Spieler den Server verlassen und der Server herunterfährt, bleiben für kein Plugin erhalten.

In `Edit` sammelst du Blöcke für `queue`. Diese Funktion verteilt die Arbeit auf mehrere Ticks und lädt die benötigten Chunks. Gib jeden Block nur einmal an, da Teile einer großen Bearbeitung parallel laufen. `read_edit` liefert den Fortschritt und nach Abschluss die Zeilen zum Rückgängigmachen. Mit `queue_rows` wendest du sie an. Inzwischen veränderte Blöcke bleiben dabei unberührt. Hat eine Bearbeitung manche Blöcke zweimal gesetzt und umfasst das Rückgängigmachen mehr als eine Seite, merke jede Seite erst vor, wenn die Bearbeitung der vorigen abgeschlossen ist. Sonst bleiben einige dieser Blöcke unverändert. Beim Herunterfahren des Servers gehen laufende Bearbeitungen verloren. Verhindert ein Schutzbereich eines anderen Plugins eine Blockänderung, zählt das als Konflikt. Ab API 1.31 zählt `refused` ausschließlich diese Konflikte, allerdings nur mit `stream: true`. Sonst bleibt der Wert 0. `set_line` und `fill` benötigen für jede nach Osten verlaufende Zeile nur so viel Speicher wie ein einzelner Block. Mit `set_biome` setzt du Biome, mit `add_entity` und `remove_entity` fügst du Entitäten hinzu oder entfernst sie. Auch diese Änderungen kannst du rückgängig machen. Eine Zelle mit mehreren Biomen bekommt dabei nur das Biom ihrer Ecke mit den kleinsten Werten zurück. Kann eine Bearbeitung mit Rückgängig-Zeilen die NBT-Daten einer Blockentität nicht schreiben, lässt sie den Block unverändert und zählt in `failed` einen Fehlschlag. Nur mit `stream: true` überspringt sie auch Blöcke und Entitäten, deren Rückgängig-Zeile zusammen mit dem 64 Byte großen Seitenkopf 1 MiB überschreiten würde, und zählt dafür jeweils einen Fehlschlag. Was neben einer Bearbeitung zerbricht, kannst du mit ihren Zeilen nicht wiederherstellen. Das betrifft etwa eine Fackel an einer entfernten Wand oder die andere Hälfte einer Tür. Übergib `flags: BLOCK_UPDATE_CLIENTS | BLOCK_UPDATE_KNOWN_SHAPE`, damit solche Blöcke unverändert bleiben.

`copy_area` kopiert einen beliebig weit entfernten Quader mit bis zu 268.435.456 Blöcken einschließlich der Blockentitätsdaten und auf Wunsch auch der Biome und Entitäten. Lies die Zeilen nach Abschluss mit `read_edit` aus und füge jede Seite mit `paste` um den gewünschten Abstand versetzt ein. Mit `rows_in` kannst du die Zeilen vorher durchlaufen, drehen oder filtern. Solange in einer Welt eine Bearbeitung oder ein Kopiervorgang läuft, fallen Gemälde und Rahmen dort auch ohne Wand nicht herunter. Du kannst sie also vor der Wand einfügen. Pro Plugin und Welt stehen für Kopien, Bearbeitungen und Zeilen zum Rückgängigmachen zusammen höchstens 64 MiB zur Verfügung. Reicht der Platz nicht mehr aus, endet der laufende Vorgang an dieser Stelle mit `EDIT_STOPPED`. Mit `stream: true` wartet er stattdessen, bis seine Zeilen gelesen werden. Mit `stream: true` stoppt die Kopie vor einer Zeile, die zusammen mit dem 64 Byte großen Seitenkopf 1 MiB überschreiten würde. Die Abfrage eines Schutzbereichs dauert unabhängig von der Zahl der Bereiche deutlich weniger als eine Mikrosekunde. Die Überwachung verursacht bei jeder Blockänderung einen geringen Mehraufwand. Beobachtet kein Plugin eine Welt, zeichnet der Server dort nichts auf.

Ab API 1.186 erprobt `preview_feature` ein Feature wie `minecraft:oak` an einer Position, ohne die Welt zu ändern. Das geht auch mit Features aus Datenpaketen und Plugins. Lies danach mit `read_edit` die Zeilen aus. Sie enthalten die Blöcke, die das Feature setzen würde. Platziere sie mit `queue_rows` oder verschoben und gedreht mit `paste`. Dabei gelten die Schutzbereiche anderer Plugins, und du kannst alles wie jede Bearbeitung rückgängig machen. Derselbe Seed liefert dieselben Zeilen, solange sich die Welt dort nicht ändert. `failed` zählt die Entitäten, die das Feature hinzufügen würde. Sie fehlen in den Zeilen ebenso wie Block-Ticks und Nachbar-Updates. Endet eine Vorschau mit `EDIT_STOPPED`, steht in `failed` -1, wenn es das Feature nicht gibt, und -2, wenn es mittendrin fehlgeschlagen ist. Bei 0 oder mehr hat der Platz nicht gereicht und die Zeilen sind unvollständig. In einer Welt können 64 Vorschauen eines Plugins warten.

Jede Zeile aus `rows_in` lässt sich mit `edit.row(row)` übernehmen oder überspringen. Überspringe `ROW_ADD_ENTITY`, um eine kopierte Entität wegzulassen. Bei mindestens fünf Blöcken in einer Reihe übernimmt `edit.row(try row.block_span(3, 2))` den vierten und fünften Block, vor der Drehung nach Osten gezählt. Mit `edit.row(try row.block_span(3, 1, some(stone)))` ersetzt du den vierten. Ein einzelner Block hat den Offset 0. Das Ergebnis behält `expect` und lässt die Daten der Blockentität nur bei einem Zustandswechsel weg. Um eine Truhe zu drehen und ihre Gegenstände zu behalten, setze die Daten mit `data: row.data.copy()` wieder ein.

`tree_rows(bytes, origin)` aus `calcite.world_tools` liest ein vorhandenes Ergebnis von `live_tree` der Reihe nach, einschließlich Luft. Gib die Position des Setzlings als `origin` an, um Weltkoordinaten zu erhalten. Ohne sie erhältst du relative Positionen. Ein Aufruf von `live_tree` lässt den Zufallsgenerator der Welt weiterlaufen. Beim Lesen der Zeilen bleibt sein Zustand erhalten. Die Zeilen enthalten nur Blockzustände, ein Bienennest ist darin also leer.

Um einen Bereich in seinen ursprünglich generierten Zustand zurückzuversetzen, öffne mit `world_like` eine temporäre Welt. Die Funktion setzt in den oben beschriebenen Einstellungen das Feld `like`. Kopiere dort mit `copy_area` denselben Quader. Füge die Zeilen ohne Versatz in die eigentliche Welt ein und entferne die temporäre Welt mit `world_delete`. Dafür brauchst du `dynamic_worlds`.

```calx
import calcite.{AbiError, BlockPos, LOG_LEVEL_INFO, RegionCtx}
import calcite.attrs.{command, plugin}
import calcite.kit.{Text}
import calcite.world_tools.{ACT_PVP, Edit, Guard, all_explosions, all_fire, all_fluids, all_player_acts, mask_of, read_changes, set_guards, watch_changes}

@plugin(id: "keeper")
pub struct Keeper {
    keep: Keep
    floor: Floor
    recent: Recent
}

@command("keep")
pub fn keep(ctx: RegionCtx) ! Text {
    match protect(ctx) { ok => {}, err(e) => fail Text.plain("failed {e.code}") }
}

fn protect(ctx: RegionCtx) ! AbiError {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    try watch_changes(ctx, world)
    try set_guards(ctx, world, [Guard {
        min: BlockPos { x: -64, y: -64, z: -64 },
        max: BlockPos { x: 63, y: 319, z: 63 },
        deny: all_player_acts() | all_explosions() | all_fire() | mask_of([ACT_PVP]),
        deny_from_outside: all_fluids(),
        message: "This is spawn",
    }])
}

@command("floor")
pub fn floor(ctx: RegionCtx) ! Text {
    match lay(ctx) { ok => {}, err(e) => fail Text.plain("failed {e.code}") }
}

fn lay(ctx: RegionCtx) ! AbiError {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    let stone = try ctx.block_state_resolve(String("minecraft:stone"))
    var edit = Edit.new()
    edit.fill(BlockPos { x: 0, y: 80, z: 0 }, BlockPos { x: 63, y: 80, z: 63 }, stone)
    _ = try edit.queue(ctx, world, rate: 2048)
}

@command("recent")
pub fn recent(ctx: RegionCtx) ! Text {
    match list(ctx) { ok => {}, err(e) => fail Text.plain("failed {e.code}") }
}

fn list(ctx: RegionCtx) ! AbiError {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    let page = try read_changes(ctx, world, most: 256)
    for change in page.changes {
        let cause = page.causes[change.cause].copy()
        try ctx.log(LOG_LEVEL_INFO, "{change.pos.x} {change.pos.y} {change.pos.z}: cause {cause.kind}")
    }
}
```

Dieses Beispiel zeigt, wer was aus Truhenbooten, Loren, Rahmen, Rüstungsständern und Endertruhen genommen hat:

```calx
import calcite.{AbiError, LOG_LEVEL_INFO, RegionCtx}
import calcite.attrs.{command, plugin}
import calcite.kit.{Text}
import calcite.world_tools.{HeldChange, read_changes, watch_changes}

@plugin(id: "carts")
pub struct Carts {
    watch: Watch
    held: Held
}

@command("cartwatch")
pub fn watch(ctx: RegionCtx) ! Text {
    match start(ctx) { ok => {}, err(e) => fail Text.plain("failed {e.code}") }
}

fn start(ctx: RegionCtx) ! AbiError {
    try watch_changes(ctx, try ctx.world_by_name(String("minecraft:overworld")), held: true)
}

@command("carts")
pub fn held(ctx: RegionCtx) ! Text {
    match list(ctx) { ok => {}, err(e) => fail Text.plain("failed {e.code}") }
}

fn list(ctx: RegionCtx) ! AbiError {
    let page = try read_changes(ctx, try ctx.world_by_name(String("minecraft:overworld")), most: 100)
    for change in page.changes {
        let was = HeldChange.of(change) else continue
        if was.before.is_empty() { continue }
        let who = page.causes[change.cause].actor else continue
        try ctx.log(LOG_LEVEL_INFO, "{who.most} {who.least} changed slot {was.slot} of a {was.entity}")
    }
}
```

### Gegenstände in einen Behälter zurücklegen {#put-items-back-into-a-container}

`Edit.set_slot` (ab API 1.33) setzt einen einzelnen Slot eines beliebig weit entfernten Behälters und lässt die übrigen unberührt. Gib mit `expect` an, was dann im Slot liegen soll, oder mit `none`, dass der Inhalt beliebig ist. Hat inzwischen jemand den Slot benutzt, bleibt er unverändert und zählt als Konflikt. `undo_slot` erledigt das für eine Änderung aus `read_changes`. Die Funktion legt den früheren Inhalt des Slots zurück oder stellt den Text eines Schilds oder die Schallplatte in einem Plattenspieler wieder her, sofern noch vorhanden ist, was an deren Stelle trat.

- Ein Stapel besteht wie in einer protokollierten Änderung aus NBT-Daten ohne Slot. Leere Daten stehen für einen leeren Slot.
- Es gelten die Slots der Blockentität selbst. Jede Hälfte einer großen Truhe hat also die Slots 0 bis 26.
- Selbst für einen einzelnen Slot liest und schreibt der Server den gesamten Inhalt des Behälters. Für `rate` zählt deshalb jede Zeile einen Block pro Slot und einen weiteren pro 8 Byte an Behälterdaten. Das gilt auch, wenn du einen ganzen Block mit Daten oder eine Entität entfernst oder setzt. Eine Truhe voller gefüllter Shulkerkisten kann für über 10.000 Blöcke zählen.
- Der Block selbst bleibt unverändert. Ausgenommen sind gemeißelte Bücherregale, Plattenspieler und Lesepulte, deren Zustand anzeigt, ob etwas darin ist.
- Ein Behälter, dessen Beutetabelle noch nicht ausgewertet ist, lehnt alles als Konflikt ab. Ein für den Server unlesbarer Gegenstand, ein Slot, den der Behälter nicht hat, und eine Beutetabelle zählen in `failed`. Der bisherige Inhalt bleibt dann erhalten. Eine Truhe mit bereits ausgewerteter Beutetabelle kannst du also wieder leeren, aber die Auswertung nicht rückgängig machen.
- Ein geöffnetes Menü zeigt den neuen Stapel noch im selben Tick. Hat ein Spieler den Stapel vorher genommen, behält er ihn. Die Bearbeitung stößt dann auf einen Konflikt, sodass nichts verdoppelt wird.
- Die Rückgängig-Zeilen einer solchen Bearbeitung liest du und merkst sie vor wie alle anderen.

Um die Änderungen vor dem Rückgängigmachen zu prüfen, ruf für jede Zeile aus `rows_in` die Methode `row.slots()` auf. Jeder `SlotEdit` enthält den Slot, den wiederherzustellenden Stapel und den erwarteten Inhalt. Slot `-1` enthält die übrigen Daten der Blockentität. Ein leerer `stack` leert den Slot. Bei `expect` lässt `none` jeden Inhalt zu, während `some([])` einen leeren Slot voraussetzt. Zeilen anderer Art liefern eine leere Liste.

Bewahre jede einzeln gelieferte Rückgängig-Zeile einschließlich der optionalen Prüfung der Blockentität auf. `rows_in` trennt die Prüfung von `EditRow.data`. Übergib die Zeile an `Edit.row`, um beides zu erhalten.

`/guard_chests` startet die Protokollierung und `/give_back` macht rückgängig, was seither bewegt wurde. Ein mehrfach geänderter Slot wird nur einmal gesetzt, da Teile einer großen Bearbeitung parallel laufen:

```calx
import calcite.{GlobalCtx}
import calcite.attrs.{Access, command, permission, plugin}
import calcite.kit.{Text}
import calcite.world_tools.{CHANGE_DATA, CHANGE_SLOT, Change, Edit, read_changes, watch_changes}

@plugin(id: "give_back", name: "Give back", version: "0.1.0")
pub struct GiveBack {
    use_it: UseIt
    guard_chests: GuardChests
    give_back: GiveBackCommand
}

@permission("give_back.use", default: Access.Op, level: 2)
pub struct UseIt {}

@command("guard_chests", requires: "give_back.use")
pub fn guard_chests(ctx: GlobalCtx) -> Text ! Text {
    try watch_changes(ctx, try ctx.world_by_name(String("minecraft:overworld")))
    return Text.plain("Logging.")
}

@command("give_back", requires: "give_back.use")
pub fn give_back_command(ctx: GlobalCtx) -> Text ! Text {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    // What each slot held before the first of its changes and after the last.
    var slots = LinkedMap<String, Change>()
    var from = 0i64
    loop {
        // Reading on lets the server forget the page before.
        let page = try read_changes(ctx, world, from: from)
        if page.changes.is_empty() { break }
        for change in page.changes {
            // Not what this command put back earlier, or it would take that out again.
            if page.causes[change.cause].plugin == "give_back" { continue }
            if change.kind != CHANGE_SLOT and change.kind != CHANGE_DATA { continue }
            let key = "{change.pos.x} {change.pos.y} {change.pos.z} {change.slot}"
            var whole = change.copy()
            if let first = slots.find(key) { whole.before = first.before.copy() }
            slots.insert(key, whole)
        }
        from = page.next
    }
    var edit = Edit.new()
    for (_, change) in slots { _ = try edit.undo_slot(change) }
    if edit.len() > 0 { _ = try edit.queue(ctx, world) }
    return Text.plain("Putting back {edit.len()} changes.")
}
```

Das Plugin fordert `action_audit`, `commands`, `permissions` und `world_write` an.

### Eine Kopie gespiegelt oder gedreht einfügen {#paste-a-copy-mirrored-or-turned}

Übergibst du `paste` ein `turn` (ab API 1.34), platziert der Server die Zeilen selbst. Er spiegelt sie, dreht sie um den Block `about` und verschiebt sie dann um `by`. Das Plugin reicht jede Seite so weiter, wie es sie gelesen hat, unabhängig von ihrem Inhalt.

- Für `mirror` und `rotation` gelten dieselben Werte wie bei [`blocks_transform`](#mirror-and-rotate-a-selection), darunter `BLOCK_MIRROR_UPSIDE_DOWN`. Auch die Blöcke drehen sich wie dort. Truhen behalten ihre Gegenstände und Schilder ihren Text.
- Rahmen und Gemälde drehen sich mit ihrer Wand, andere Entitäten zusammen mit ihren Passagieren. Beim Umdrehen auf den Kopf bleiben diese anderen Entitäten aufrecht und behalten ihre Höhe innerhalb ihres Blocks.
- Verweise auf andere Orte in den Daten behalten ihre ursprünglichen Koordinaten, etwa `hive_pos` einer Biene oder `exit_portal` eines Endtransitportals.
- `Turn {}` verschiebt die Zeilen nur. Das geht schneller als `paste` ohne `turn`, bei dem das Plugin jede Zeile einzeln durchläuft.
- `Turn.place` gibt an, wohin ein Block gelangt. So findest du die Ecken des Bereichs, den die eingefügte Kopie einnehmen wird.
- Biome liegen in Zellen mit einer Kantenlänge von 4 Blöcken. Sie passen genau, wenn die Ecke einer gedrehten Zelle auf die Ecke einer anderen fällt. Andernfalls kommen sie in die Zelle, in der die Ecke landet.
- `Edit.turn` bewirkt dasselbe für die Zeilen, die du danach zu einem `Edit` hinzufügst. Ein darin erwarteter Zustand wird so verglichen, wie du ihn angegeben hast, und nicht gedreht.
- Eine Bearbeitung, die einen Block oberhalb oder unterhalb der Welt setzen würde, wird vollständig mit `bad_argument` abgelehnt.

`/copy_house` kopiert einen Bereich. `/paste_house` fügt ihn um eine Vierteldrehung gedreht mit seiner Ecke an der angegebenen Stelle ein:

```calx
import calcite.{BLOCK_ROTATION_CLOCKWISE_90, BlockPos, GlobalCtx}
import calcite.attrs.{Access, Owner, command, permission, plugin, session}
import calcite.kit.{Text}
import calcite.world_tools.{EDIT_DONE, Turn, copy_area, paste, read_edit}

@plugin(id: "house", name: "House", version: "0.1.0")
pub struct House {
    use_it: UseHouse
    copied: Copied
    copy_house: CopyHouse
    paste_house: PasteHouse
}

@permission("house.use", default: Access.Op, level: 2)
pub struct UseHouse {}

@session(per: Owner.Global)
pub struct Copied {
    pub number: i64 = 0
}

@command("copy_house", requires: "house.use")
pub fn copy_house(ctx: GlobalCtx) -> Text ! Text {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    let number = try copy_area(ctx, world, BlockPos { x: 0, y: 64, z: 0 }, BlockPos { x: 15, y: 79, z: 15 }, entities: true)
    try (Copied { number: number }).put(ctx)
    return Text.plain("Copying.")
}

@command("paste_house", requires: "house.use")
pub fn paste_house(ctx: GlobalCtx, x: i32, y: i32, z: i32) -> Text ! Text {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    let number = (try Copied.of(ctx)).number
    if (try read_edit(ctx, world, number)).phase != EDIT_DONE { return Text.plain("Copy it first, and wait until that's done.") }
    let turn = Turn { rotation: BLOCK_ROTATION_CLOCKWISE_90, about: BlockPos { x: 0, y: 64, z: 0 } }
    // The corner of the house then is where its south-west one goes.
    let corner = turn.place(BlockPos { x: 0, y: 64, z: 15 })
    var next = 0i64
    loop {
        let page = try read_edit(ctx, world, number, next, 65536)
        if page.undo.is_empty() { break }
        _ = try paste(ctx, world, page.undo, BlockPos { x: x - corner.x, y: y - corner.y, z: z - corner.z }, turn: some(turn))
        next = page.next
    }
    return Text.plain("Pasting.")
}
```

Das Plugin fordert `commands`, `permissions`, `persistence` und `world_write` an.

### Blöcke in einem großen Bereich ersetzen und mischen {#replace-and-mix-blocks-in-a-large-area}

`Edit.fill_box` (ab API 1.32) belegt unabhängig von der Größe nur eine Zeile einer Bearbeitung. Das Plugin hat also mit zehn Blöcken genauso viel Arbeit wie mit zehn Millionen. `states` nennt die Blöcke, die ersetzt werden dürfen, und `mix` die Blöcke, die an ihre Stelle treten. Der Server wählt für jeden Block einen davon aus.

- `states` nimmt Bereiche von Zustands-IDs entgegen. `states_of` liefert die IDs eines Blocks in allen Ausrichtungen. Mit `except: true` sind alle Zustände außer diesen gemeint.
- Blöcke, die nicht zur Menge gehören, bleiben stehen und gelten nicht als Konflikte. Alle Bearbeitungen einer Welt ändern zusammen höchstens 65.536 Blöcke pro Tick. Je acht Blöcke, die eine Bearbeitung unverändert lässt, zählen dabei und für `rate` wie einer. Ein Quader von 100 × 100 × 100 Blöcken dauert mindestens 16 Ticks, wenn sich alles ändert, und 2, wenn sich nichts ändert.
- `mix` nimmt Zustände mit ihrer jeweiligen Gewichtung entgegen. Mit derselben Mischung und demselben Seed erhält eine Position immer denselben Block. Du kannst einen Bereich also in Teilen oder noch einmal bearbeiten.
- Die Ergebnisse von `states` und `mix` gelten nur in dem `Edit`, für das du die Funktionen aufgerufen hast, und nur für danach hinzugefügte Blöcke, Reihen und Quader. Ein `Edit` darf von beiden jeweils höchstens 64 enthalten.
- Eine Zeile fasst einen Quader von höchstens 268.435.456 Blöcken. Größere Quader teilt `fill_box` auf.
- Um eine Mischung rückgängig zu machen, sind etwa 24 Byte pro Block nötig. Ab rund 2,8 Millionen Blöcken sind die 64 MiB daher erreicht. Merke eine solche Bearbeitung mit `stream: true` vor und lies ihre Zeilen schon während der Ausführung, wie unten gezeigt, oder verwende `undo: false`.

`/weather_walls` verwandelt den Stein in einem Bereich in eine alt aussehende Mischung und lässt alles andere stehen:

```calx
import calcite.{BlockPos, GlobalCtx}
import calcite.attrs.{Access, command, permission, plugin}
import calcite.kit.{Text}
import calcite.world_tools.{Edit, states_of}

@plugin(id: "weathering", name: "Weathering", version: "0.1.0")
pub struct Weathering {
    use_it: UseWeathering
    weather: WeatherWalls
}

@permission("weathering.use", default: Access.Op, level: 2)
pub struct UseWeathering {}

@command("weather_walls", requires: "weathering.use")
pub fn weather_walls(ctx: GlobalCtx) -> Text ! Text {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    let whole = try ctx.block_state_resolve(String("minecraft:stone_bricks"))
    let cracked = try ctx.block_state_resolve(String("minecraft:cracked_stone_bricks"))
    let mossy = try ctx.block_state_resolve(String("minecraft:mossy_stone_bricks"))
    var edit = Edit.new()
    let stone = try edit.states([try states_of(ctx, String("minecraft:stone")), try states_of(ctx, String("minecraft:stone_bricks"))])
    let old = try edit.mix([(whole, 6), (cracked, 3), (mossy, 1)], seed: 42)
    edit.fill_box(BlockPos { x: 0, y: 60, z: 0 }, BlockPos { x: 199, y: 99, z: 199 }, old, expect: some(stone))
    _ = try edit.queue(ctx, world, rate: 16384)
    return Text.plain("Weathering {edit.len()} blocks.")
}
```

Das Plugin fordert `commands`, `permissions` und `world_write` an.

### Rückgängig-Zeilen über einen Absturz hinweg behalten {#keep-an-edits-undo-through-a-crash}

Liest du die Zeilen erst nach Abschluss einer Bearbeitung, gehen sie verloren, wenn der Server vorher stoppt oder abstürzt. Die bis dahin geänderten Blöcke bleiben dagegen geändert. Merke die Bearbeitung deshalb mit `stream: true` vor (ab API 1.31). Dann liefert `read_edit` die Zeilen schon während der Bearbeitung. Lies sie in jedem Tick und speichere jede Seite im selben Aufruf mit `save_rows`. Die Blöcke ändern sich, bevor `@every` und `tick_start` laufen, und das Rettungsjournal sichert die Blöcke und Datensätze eines Ticks gemeinsam. Nach einem abrupten Ende des Servers ist also beides vorhanden oder keines von beiden. Auch beim regulären Herunterfahren wird beides gespeichert.

- Die Zeilen kommen in der Reihenfolge, in der sich die Blöcke geändert haben. Beginne beim Rückgängigmachen mit der letzten Seite. Kehre jede Seite mit `last_first` um und merke sie erst vor, wenn die vorige Bearbeitung abgeschlossen ist.
- Liest du ab `next` weiter, bestätigst du dem Server, dass du die Zeilen davor hast. Er verwirft sie dann. Das gibt ihren Anteil an den 64 MiB frei, sodass die Rückgängig-Zeilen einer Bearbeitung insgesamt beliebig groß werden können. Die Zeilen, mit denen du die Bearbeitung vorgemerkt hast, zählen weiter, bis sie abgearbeitet sind. Liest du ab einer Stelle vor den noch vorhandenen Zeilen, erhältst du keine Zeilen. `next` nennt dann die erste vorhandene.
- Zeilen, die ein Plugin nicht gespeichert hat, gehen bei einem Absturz verloren. Das gilt auch für die Zeilen des letzten Ticks, wenn der Aufruf des Plugins darin fehlschlug, ausfiel oder abgebrochen wurde, weil [seine Zeit abgelaufen war](capabilities-and-budgets.md). Vor dem Herunterfahren kannst du in `"server_stopping"` die letzten Zeilen lesen und speichern.
- Kommt das Plugin nicht hinterher und sind die 64 MiB voll, wartet die Bearbeitung, bis es weiterliest. Nach 1.200 Ticks ohne Platz stoppt sie. Sie stoppt sofort, wenn das Plugin keine gestreamten Zeilen mehr zu lesen hat, und sobald es deaktiviert wird. Solange in einer Welt eine gestreamte Bearbeitung oder Kopie eines Plugins läuft, warten seine später eingereihten, sobald sie weniger als 32 MiB frei lassen. So kann es sie nacheinander lesen.
- Das Lesen und Speichern einer Seite kostet Zeit deines Plugins. Ihm stehen 10 ms pro Tick zu, sofern der Serverbetreiber ihm nicht mehr gibt. Überschreitet ein Plugin diese Zeit fünfmal in einer Minute, wird es deaktiviert und seine Bearbeitungen mit `stream: true` bleiben stehen, wo sie sind. Blöcke, die sich von ihren Nachbarn unterscheiden, belegen jeweils eine eigene Zeile. Setze `rate` für eine solche Bearbeitung daher auf höchstens 8.192.
- Eine Bearbeitung mit `stream: true` wartet, solange der Server ohne Spieler pausiert, da dann kein Plugin läuft.
- Die Reihenfolge der beiden Speichervorgänge ist nur mit dem Rettungsjournal garantiert, das standardmäßig aktiviert ist. Mit `rescue-journal=false` können nach einem Absturz Blöcke ohne ihre Zeilen zurückbleiben.
- Alle Datensätze einer Welt liegen in einer Datei, die der Server bei jeder Änderung neu schreibt. Schreibe bei mehr als einigen MiB an Zeilen jede Seite zusätzlich einzeln in eine [Datei](async-io.md). Rufe `forget_rows` erst auf, wenn `@io` den Schreibvorgang bestätigt hat, niemals vorher.

Die Nummer einer Bearbeitung gilt nur, bis der Server stoppt. Speichere sie in einem Datensatz mit `@session` und alles, was du zum Rückgängigmachen brauchst, in dauerhaften Datensätzen.

`/pave` legt einen Boden an und merkt sich, was dort vorher war. `/unpave` stellt es wieder her, auch nach einem Absturz mitten in `/pave`:

```calx
import calcite.{AbiError, BlockPos, GlobalCtx}
import calcite.attrs.{Access, Owner, command, every, permission, plugin, save, session}
import calcite.kit.{Text}
import calcite.world_tools.{EDIT_DONE, Edit, forget_rows, last_first, queue_rows, read_edit, save_rows, saved_rows}

@plugin(id: "paver", name: "Paver", version: "0.1.0")
pub struct Paver {
    use_paver: UsePaver
    kept: Kept
    work: Work
    pave: Pave
    unpave: Unpave
    go_on: GoOn
}

@permission("paver.use", default: Access.Op, level: 2)
pub struct UsePaver {}

// How many pages undo the floor.
@save(per: Owner.Global)
pub struct Kept {
    pub pages: i32 = 0
}

// The edit that's running, and the next of its rows to keep.
@session(per: Owner.Global)
pub struct Work {
    pub edit: i64 = 0
    pub next: i64 = 0
    pub undoing: bool = false
}

@command("pave", requires: "paver.use")
pub fn pave(ctx: GlobalCtx) -> Text ! Text {
    if (try Work.of(ctx)).undoing or (try Work.of(ctx)).edit != 0 or (try Kept.of(ctx)).pages > 0 { fail Text.plain("Use /unpave first.") }
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    let stone = try ctx.block_state_resolve(String("minecraft:smooth_stone"))
    var floor = Edit.new()
    floor.fill(BlockPos { x: 0, y: 80, z: 0 }, BlockPos { x: 255, y: 80, z: 255 }, stone)
    let numbers = try floor.queue(ctx, world, rate: 2048, stream: true)
    try (Work { edit: numbers[0] }).put(ctx)
    return Text.plain("Paving.")
}

@command("unpave", requires: "paver.use")
pub fn unpave(ctx: GlobalCtx) -> Text ! Text {
    if (try Work.of(ctx)).edit != 0 { fail Text.plain("Wait until it's done.") }
    try (Work { undoing: true }).put(ctx)
    return Text.plain("Putting it back.")
}

@every(ticks: 1)
pub fn go_on(ctx: GlobalCtx) ! AbiError {
    var work = try Work.of(ctx)
    var kept = try Kept.of(ctx)
    if work.edit == 0 and not work.undoing { return }
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    if work.undoing {
        if work.edit != 0 and (try read_edit(ctx, world, work.edit)).phase < EDIT_DONE { return }
        if work.edit != 0 {
            kept.pages -= 1
            try forget_rows(ctx, world, "floor {kept.pages}")
            try kept.put(ctx)
        }
        work.edit = 0
        if kept.pages == 0 {
            work.undoing = false
        } else {
            let rows = try saved_rows(ctx, world, "floor {kept.pages - 1}")
            work.edit = try queue_rows(ctx, world, try last_first(rows))
        }
    } else {
        let page = try read_edit(ctx, world, work.edit, work.next, 65536)
        if not page.undo.is_empty() {
            try save_rows(ctx, world, "floor {kept.pages}", page.undo)
            kept.pages += 1
            try kept.put(ctx)
            work.next = page.next
        } else if page.phase >= EDIT_DONE {
            work.edit = 0
        }
    }
    try work.put(ctx)
}
```

Das Plugin fordert `commands`, `permissions`, `persistence` und `world_write` an.

## Chunks {#chunks}

| Aufruf | Funktion | Fehler |
| --- | --- | --- |
| `chunk_section_read(world, chunk_x, section_y, chunk_z)` | Liefert die Blockzustände und Biome eines ganzen Abschnitts als `ChunkSection`. | `bad_argument` für eine Chunk-Koordinate außerhalb von -134217728 bis 134217727 oder einen Abschnitt über oder unter der Welt. `out_of_region`, `not_found`. |
| `chunk_section_write(world, chunk_x, section_y, chunk_z, section, flags)` | Ersetzt einen ganzen Abschnitt, berechnet die Beleuchtung neu und sendet ihn an die Clients. Erfordert `world_write`. | `bad_argument` für eine Chunk-Koordinate außerhalb von -134217728 bis 134217727, einen Abschnitt über oder unter der Welt oder eine Blockzustands- oder Biomnummer, die es nicht gibt. `bad_layout` bei falscher Länge von `states` oder `biomes` oder wenn `reserved` ungleich 0 ist. `out_of_region`, `not_found`. |
| `chunk_at(world, chunk_x, chunk_z)` | Liefert den Chunk an den angegebenen Chunk-Koordinaten, damit du auf seine NBT-Daten, [Datensätze](data-and-config.md#owners-and-lifetimes) und Aufgaben zugreifen kannst. | `bad_argument` für eine Chunk-Koordinate außerhalb von -134217728 bis 134217727. `out_of_region`, `not_found`. Außerdem `budget_exceeded`, wenn der Server keine freien Chunk-Handles mehr hat. |
| `chunk_nbt_read(chunk)` | Liefert die NBT-Daten des Chunks im Anvil-Speicherformat in einem temporären Puffer für `scratch_read`. | `out_of_region`, `not_found`. Außerdem `stale_handle` bei einem nicht mehr gültigen Chunk-Handle und `budget_exceeded` bei zu vielen temporären Puffern. |
| `chunk_structure_starts(chunk)` | Indizierte Strukturen mit Start in diesem Chunk. | `out_of_region`, `not_found`, `stale_handle`, `budget_exceeded` bei mehr als 65536 Bytes. |

Importiere `ChunkStarts` aus `calcite.structure_starts`. Übergib das Handle aus `chunk_at` oder dem aktuellen Ereignis `"chunk_load"` an `ChunkStarts.read(try ctx.chunk_structure_starts(chunk))`. Die Momentaufnahme enthält die Chunkkoordinaten `chunk_x` und `chunk_z` sowie `starts` in Speicherreihenfolge. Jeder Start hat eine ID `structure`, einen Verweiszähler `references`, die Grenzen `bounds` einschließlich der Ränder und ein Feld `pieces` vom Typ `List<StartPiece>`. Jedes Teil hat eine Kennung `kind`, die bei fehlender Angabe leer ist, und ein Feld `bounds` vom Typ `BlockBox`, das die Ränder einschließt. Der Aufruf überspringt Starts ohne Begrenzungsboxen, lädt keine Chunks und folgt keinen Verweisen. Teile können in andere Chunks reichen. Aus dem Index allein geht nicht hervor, welche Blöcke platziert wurden.

Beim Schreiben von `ChunkSection` erhält jeder Block seinen eigenen Wert aus `states`. Die 64 Einträge in `biomes` geben für jede 4×4×4-Zelle das Biom an der Ecke mit den kleinsten X-, Y- und Z-Werten an. `/fillbiome` kann einen einzigen Block ändern, sodass eine Zelle mehrere Biome enthält. Beim Schreiben eines Abschnitts oder bei einer Biomänderung aus der Warteschlange füllt der Server die ganze Zelle nur bei geändertem Eckwert. In unveränderten oder geschützten Zellen behält jeder Block sein Biom. Die Zeile zum Rückgängigmachen der eingereihten Änderung speichert nur den alten Eckwert und kann die Mischung nicht wiederherstellen.

Für den Zugriff auf Blockentitäten und Chunk-Daten brauchst du einen gewöhnlichen Regionsaufruf und einen vollständig geladenen Chunk in dieser Region. Schreibzugriffe werden erst nach erfolgreichem Aufruf wirksam. Lesezugriffe liefern die bereits übernommenen Daten. Ein von `chunk_at` zurückgegebenes Handle kannst du über mehrere Aufrufe hinweg behalten. Ein Handle aus einem Chunk-Ereignis gilt nur während des zugehörigen Callbacks. Bei jedem Lesezugriff prüft der Server, ob der Chunk noch vollständig in der aufrufenden Region geladen ist. Lies die unkomprimierten Anvil-NBT-Daten mit `scratch_read` und gib den Puffer mit `scratch_free` frei.

Bei einem Regions- oder `whole_world`-Aufruf speichert `calcite.chunk_view.ChunkView` eine Kopie eines geladenen Chunks. Mit `ChunkView.section(ctx, world, cx, sy, cz)` liest du einen einzelnen Abschnitt bei `sy = y >> 4`. `ChunkView.capture(ctx, world, cx, cz)` liest alle Abschnitte der Reihe nach. Beide Aufrufe laden kein Gelände nach. Scheitert ein Lesezugriff, bricht die Aufnahme ab.

`state(x, y, z)` und `biome(x, y, z)` erwarten lokale X- und Z-Koordinaten von 0 bis 15 und die Y-Koordinate der Welt. Außerhalb der Kopie liefern sie `none`. `section_non_air(sy)` zählt die Blöcke im Abschnitt, die keine Luft sind. `contains_state` und `contains_biome` durchsuchen die Kopie. Diese Abfragen greifen nicht erneut auf die Welt zu.

Für die Spaltenhöhen übergib `some(HEIGHTMAP_WORLD_SURFACE)` als letztes Argument an `capture`. Das erfordert 256 weitere Lesezugriffe. `top_y(x, z)` liefert die Y-Koordinate direkt über dem höchsten passenden Block, bei fehlender Höhenkarte oder außerhalb des Chunks `none`.

## Mehr zu Blöcken, Chunks und Welten {#more-about-blocks-chunks-and-worlds}

Seit API 1.193. In der Referenz zu jedem Aufruf steht, was er annimmt, was er liefert und welche Fehler es gibt.

| Aufruf | Funktion |
| --- | --- |
| [`block_table()`](api/id.md#block_table) | Alle Blöcke mit ihren Zuständen und deren Eigenschaften, zum einmaligen Lesen: Damit kann ein Plugin selbst mit Zustandsnummern arbeiten. |
| [`block_facts()`](api/id.md#block_facts) | Wie jeder Blockzustand ist, unabhängig von seinem Ort, zum einmaligen Lesen. |
| [`block_look(world, pos, state)`](api/block.md#block_look) | Biom, Licht, Redstone-Signale und Klima eines Blocks und ob ein Zustand dort bleiben könnte. |
| [`block_outline(state, x, z)`](api/block.md#block_outline) | Der Umriss eines Blockzustands, wie ihn ein Spieler sieht, der ihn anschaut. |
| [`block_drops(world, pos, state, how)`](api/block.md#block_drops) | Was ein Block beim Abbauen fallen ließe, ohne ihn abzubauen. |
| [`block_act(world, pos, act)`](api/block.md#block_act) | Tut etwas mit einem Block, wie das Spiel es tut, am Ende des Schritts, der den Aufruf ausgelöst hat, der Reihe nach mit den Blöcken, die der Aufruf setzt. |
| [`block_update(world, pos, flags)`](api/block.md#block_update) | Tut, was das Setzen eines schon vorhandenen Blocks täte, ohne ihn zu setzen: benachrichtigt seine Nachbarn, die Clients oder beide. |
| [`feature_look(world, pos, feature, is_placed)`](api/world.md#feature_look) | Was ein Merkmal, etwa ein Baum, an einer Stelle setzen würde, ohne es zu setzen. |
| [`structure_look(world, pos, structure, chunk_x, chunk_z)`](api/world.md#structure_look) | Was ein an einer Stelle erzeugtes Bauwerk in einem Chunk setzen würde, ohne es zu setzen. |
| [`loot_look(world, roll)`](api/world.md#loot_look) | Was eine Beutetabelle ergibt, ausgelost mit einem Zufallszustand des Plugins, ohne es irgendwo hinzulegen. |
| [`template_read(name)`](api/world.md#template_read) | Liest eine Bauwerksvorlage so, wie ihre Datei sie enthält: eine aus den Datenpaketen oder aus dem Ordner `generated` der Welt. |
| [`template_look(world, template)`](api/world.md#template_look) | Was eine Bauwerksvorlage an einer Stelle setzen würde, ohne es zu setzen. |
| [`data_upgrade(kind, data, version)`](api/world.md#data_upgrade) | Ein Stück einer älteren Welt, etwa ein Blockzustand oder eine Entität, wie diese Version es speichert. |
| [`map_look(map, part)`](api/world.md#map_look) | Liest einen Teil einer Karte. |
| [`map_change(act)`](api/world.md#map_change) | Erstellt oder ändert sofort eine Karte. |
| [`chunk_look(world, chunk_x, chunk_z, part)`](api/world.md#chunk_look) | Liest einen Teil des jetzigen Stands eines Chunks, ohne ihn zu laden. |
| [`chunk_layer(world, chunk_x, chunk_z, layer)`](api/world.md#chunk_layer) | Die Blöcke, die Biome oder das Licht eines ganzen geladenen Chunks in einem Aufruf. |
| [`world_look(world, part)`](api/world.md#world_look) | Liest einen Teil einer geladenen Welt, einschließlich dessen, was dieser Aufruf und die davor an ihr geändert haben. |
| [`world_change(world, act)`](api/world.md#world_change) | Ändert nach einem erfolgreichen Aufruf an der Tick-Barriere etwas an einer geladenen Welt. |

## Eine Auswahl spiegeln und drehen {#mirror-and-rotate-a-selection}

`blocks_transform(box, states, mirror, rotation)` übernimmt die Bytes, die `blocks_read` für einen Quader geliefert hat, spiegelt die Auswahl, dreht sie anschließend und gibt die Bytes für `blocks_write` zurück. Treppen, Türen und ähnliche Blöcke drehen sich wie bei Vanilla-Strukturen mit. Die Funktion selbst ändert keine Blöcke. Die Bytes enthalten weder Blockentitäten noch andere Entitäten. Eine kopierte Truhe ist daher leer.

- Für `mirror` stehen `BLOCK_MIRROR_NONE`, `BLOCK_MIRROR_LEFT_RIGHT` und `BLOCK_MIRROR_FRONT_BACK` zur Wahl, für `rotation` die Werte `BLOCK_ROTATION_NONE`, `BLOCK_ROTATION_CLOCKWISE_90`, `BLOCK_ROTATION_CLOCKWISE_180` und `BLOCK_ROTATION_COUNTERCLOCKWISE_90`.
- `BLOCK_MIRROR_UPSIDE_DOWN` stellt den Quader auf den Kopf. `BLOCK_MIRROR_UPSIDE_DOWN_LEFT_RIGHT` und `BLOCK_MIRROR_UPSIDE_DOWN_FRONT_BACK` spiegeln ihn zusätzlich seitlich. Stufen, Treppen, Falltüren, Türen und hohe Pflanzen, Tropfstein, Glocken, Laternen, Werker, Verbundblöcke, Knöpfe, Hebel, Schleifsteine und alles, was nach oben oder unten zeigt, wird mit umgedreht. Dasselbe gilt für die Ober- und Unterseiten von Pilzblöcken, Choruspflanzen und Blöcken wie Leuchtflechten. Ein Block ohne einen solchen Zustand, etwa eine Schiene, eine Ranke, eine Fackel oder ein Trichter, behält seinen Zustand. Kann ein Block an seiner neuen Stelle nicht bestehen, bricht er wie üblich, wenn du ihn mit Blockaktualisierungen schreibst. Die drei Werte gibt es ab API 1.34. Ein älterer Server liefert für sie `bad_argument`.
- Bei `box` kommt es nur auf die Abmessungen an. Der Quader darf höchstens 4096 Blöcke enthalten. Eine Vierteldrehung vertauscht die Ausdehnungen entlang der X- und Z-Achse. Vertausche sie daher auch beim Zielquader.
- Bei einem ungültigen Quader, einer falschen Byteanzahl, einem ungültigen Zustand oder einer unzulässigen Spiegelung oder Drehung erhältst du `bad_argument`, außerhalb einer Region `wrong_phase`.

`/turned` kopiert einen Würfel von 5 × 5 × 5 Blöcken um den Spieler acht Blöcke nach Osten und dreht ihn dabei um 90 Grad.

```calx
import calcite.{BLOCK_MIRROR_NONE, BLOCK_ROTATION_CLOCKWISE_90, BLOCK_UPDATE_CLIENTS, BLOCK_UPDATE_NEIGHBORS, BlockBox, RegionCtx, World}
import calcite.attrs.{Access, command, permission, plugin}
import calcite.kit.{Source, Text}

@plugin(id: "turner", name: "Turner", version: "0.1.0")
pub struct Turner {
    use_turned: UseTurned
    turned: Turned
}

@permission("turner.use", default: Access.Op, level: 2)
pub struct UseTurned {}

@command("turned", requires: "turner.use")
pub fn turned(ctx: RegionCtx, src: Source) -> Text ! Text {
    let player = src.player() else fail Text.plain("Only players can use this.")
    let at = try ctx.player_location(player)
    let world = World { raw: at.world }
    let (x, y, z) = (i32.saturate(at.x.floor()), i32.saturate(at.y.floor()), i32.saturate(at.z.floor()))
    let from = BlockBox { min_x: x - 2, min_y: y, min_z: z - 2, max_x: x + 2, max_y: y + 4, max_z: z + 2 }
    let to = BlockBox { min_x: x + 6, min_y: y, min_z: z - 2, max_x: x + 10, max_y: y + 4, max_z: z + 2 }
    let states = try ctx.blocks_transform(from, try ctx.blocks_read(world, from), BLOCK_MIRROR_NONE, BLOCK_ROTATION_CLOCKWISE_90)
    try ctx.blocks_write(world, to, states, BLOCK_UPDATE_NEIGHBORS | BLOCK_UPDATE_CLIENTS)
    return Text.plain("Copied.")
}
```

## Geräusche und Partikel {#sounds-and-particles}

| Aufruf | Funktion | Fehler |
| --- | --- | --- |
| `world_play_sound(world, sound, at, volume, pitch)` | Spielt ein Klangereignis für alle Spieler innerhalb der in Vanilla üblichen Reichweite ab. Der Normalwert für Lautstärke und Tonhöhe ist jeweils 1. | `bad_argument` für negative oder nicht endliche Werte für Lautstärke oder Tonhöhe sowie für eine Position außerhalb der Welt. `bad_handle`, wenn das Handle kein Klangereignis bezeichnet. `out_of_region`. |
| `world_particles(world, particle, at, spread, count, speed)` | Zeigt allen Spielern im Umkreis von 32 Blöcken Partikel an. | `bad_argument` bei negativer Anzahl oder Geschwindigkeit oder bei einer Position außerhalb der Welt. `bad_handle`, wenn das Handle keinen Partikeltyp bezeichnet. `out_of_region`. Außerdem `unsupported` bei einem Partikel, das Optionen benötigt. |
| `particle_show(world, particle, at, spread, count, speed, flags, player)` | Zeigt ein Partikel mit seinen Optionen allen Spielern im Umkreis von 32 Blöcken oder einem einzelnen `player` an. Setzt du `PARTICLE_FLAG_FORCE` in `flags`, ist es wie bei `/particle` mit `force` bis zu 512 Blöcke weit und auch für Spieler mit reduzierter Partikelanzeige sichtbar. Ohne dieses Flag zeigt der Client jenseits von 32 Blöcken keine Partikel an. | `bad_argument` bei einem für Vanilla unlesbaren Typ oder unlesbaren Optionen, einem nicht übertragbaren Gegenstand, einem Partikel über 1 MiB, einem unbekannten Flag, negativer Anzahl oder Geschwindigkeit, einer Position außerhalb der Welt oder wenn `world` nicht die Welt von `player` ist. `bad_layout` bei fehlerhaften NBT-Daten. `out_of_region` auch dann, wenn sich `player` in einer anderen Region oder Welt befindet. `stale_handle`, wenn `player` den Server verlassen hat oder gestorben ist. `unsupported` für einen von einem Plugin registrierten Partikeltyp. |

`player_play_sound(player, sound, at, volume, pitch)` und `player_particles(player, particle, at, spread, count, speed)` senden unabhängig von der Entfernung zur angegebenen Position nur an einen Spieler. Es gelten dieselben Fehlerbedingungen. Die Position liegt in der Welt des Spielers.

Die Partikel `block`, `block_marker`, `falling_dust`, `dust_pillar`, `block_crumble`, `dust`, `dust_color_transition`, `effect`, `instant_effect`, `entity_effect`, `tinted_leaves`, `flash`, `item`, `vibration`, `trail`, `shriek`, `sculk_charge`, `dragon_breath`, `current_down`, `bubble_column_up` und die vier `geyser`-Varianten benötigen Optionen. Nur `particle_show` kann sie anzeigen. `particle` ist ein NBT-Compound mit `type` und den zugehörigen Optionen. Die Namen entsprechen denen in `/particle`. Mit `calcite.kit.Particle` erstellst du dieses Compound.

| Methode | Partikel |
| --- | --- |
| `Particle.dust(color, scale: 1.0)` | Staub in der Farbe `0xRRGGBB` mit einem Skalierungsfaktor von 0,01 bis 4. |
| `Particle.dust_transition(from, to, scale: 1.0)` | Staub, dessen Farbe allmählich in eine andere übergeht. |
| `Particle.block(state, name: "minecraft:block")` | Bruchstücke eines Blocks. Gib den Zustand im Format von `block_state_name` an. Mit `name` wählst du einen anderen blockbasierten Partikeltyp. |
| `Particle.item(stack)` | Bruchstücke eines Gegenstands im Format von `item_make`. |
| `Particle.of(name)` | Beliebiger Typ. Mit `set(option, value)` legst du eine Option fest. |

In diesem Beispiel sehen alle Spieler in der Nähe orangefarbenen Staub um den Spieler, der den Befehl ausführt.

```calx
@command("glow")
pub fn glow(ctx: RegionCtx, src: Source) ! Text {
    let player = src.player() else fail Text.plain("Only players can use this.")
    let here = try ctx.player_location(player)
    let at = Vec3 { x: here.x, y: here.y + 1.0, z: here.z }
    let spread = Vec3 { x: 0.3, y: 0.5, z: 0.3 }
    let dust = Particle.dust(0xff8000)
    try ctx.particle_show(World { raw: here.world }, dust.bytes(), at, spread, 20, 0.0, 0, none)
}
```

`particle_show` ist ab API 1.18 verfügbar. Ältere Server laden sowohl native als auch WASM-Plugins weiterhin, doch der Aufruf liefert dort `unsupported` und zeigt nichts an. `unsupported` erhältst du auch bei einem vom Plugin selbst registrierten Partikeltyp. Prüfe daher zuerst, ob `ctx.abi_version()` mindestens `0x10012` entspricht, also API 1.18.

Referenz zu [world](api/world.md) und [block](api/block.md).
