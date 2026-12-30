---
title: Host-Funktionen aufrufen
description: Logmeldungen, Ein- und Ausgaben, Spielzeit, Zufallswerte, IDs mit Namensraum und Text.
---

# Host-Funktionen aufrufen

Jeder Kontext stellt nur die Aufrufe bereit, die in seinem Geltungsbereich (Scope) zulässig sind. Die Tabellen zeigen, in welchen Scopes ein Aufruf fehlt und wann er in einem zulässigen Scope fehlschlagen kann. Du rufst jede Funktion als gleichnamige Methode des Kontexts auf, etwa `ctx.server_tick()` oder `ctx.id_resolve(...)`.

## Beispiel {#example}

Einmal pro Minute protokolliert die globale Instanz die Spielzeit und die Anzahl der Spieler, die gerade online sind. Anschließend wählt sie mithilfe des eigenen Zufallszahlengenerators des Plugins einen dieser Spieler aus.

```calx
import calcite.{AbiError, GlobalCtx, LOG_LEVEL_INFO, Player, REGISTRY_ITEM}
import calcite.attrs.{every, plugin}

@plugin(id: "census", name: "Census", version: "0.1.0")
pub struct Census {
    count: Count
}

@every(ticks: 1200)
pub fn count(ctx: GlobalCtx) ! AbiError {
    let players = try ctx.server_players()
    let tick = try ctx.server_tick()
    try ctx.log(LOG_LEVEL_INFO, "{players.len()} online at tick {tick}")
    if players.is_empty() {
        return
    }
    let pick = try ctx.random_u64()
    let lucky = players[usize.wrap(pick % u64(players.len()))].player
    let name = try ctx.player_name(Player { raw: lucky })
    let prize = try ctx.id_resolve(REGISTRY_ITEM, String("minecraft:cake"))
    let item = try ctx.id_name(prize)
    try ctx.log(LOG_LEVEL_INFO, "{name} wins {item}")
}
```

Der Host initialisiert den Zufallszahlengenerator für `random_u64` mit einem deterministischen Startwert. So fällt die Wahl bei `--replay` auf denselben Spieler. Verwende für alles, was das Spiel beeinflusst, diesen Generator anstelle der Zufallsquelle des Betriebssystems.

## Grundfunktionen {#core}

| Aufruf | Rückgabewert oder Wirkung | Mögliche Fehler |
| --- | --- | --- |
| `abi_version` | Die ABI-Version des Hosts, `major << 16 \| minor`. | |
| `has_feature` | Ob der Host eine Funktion wie `FEATURE_ASYNC_IO` anbietet. | |
| `has_capability` | Ob das Plugin eine bestimmte Berechtigung erhalten hat, etwa `CAP_FILES`. | |
| `plugin_limits` | Speicherlimit des Plugins und zulässiger Stackverbrauch pro Aufruf, jeweils in Byte. Für native Plugins beträgt der Stackwert 0. | |
| `late_mark` | Lässt den Server eine Zahl im Speicher des Plugins markieren, sobald ein Aufruf seine Zeit verbraucht hat, damit das Plugin den Aufruf selbst beenden kann. Für WebAssembly-Plugins, die für Paper gemacht sind und `hold_tick` haben. | `unsupported` für jedes andere Plugin. |
| `last_error` | Eine Beschreibung des letzten Fehlers bei einem Aufruf in diesem Handler oder eine leere Zeichenkette. | |
| `log` | Schreibt unter der Plugin-ID eine Zeile mit der Protokollstufe `LOG_LEVEL_*` ins Serverlog. | `budget_exceeded` bei mehr als 128 Zeilen oder 64 KiB pro Handler. |
| `console_send` | Schreibt eine Nachricht unverändert in die Konsole, auch mit Farben und ohne die ID des Plugins. Die Logdatei enthält ihren Text. Um auf einen Befehl zu antworten, verwende `command_reply`. | Wie `log` und `bad_argument`, wenn es keine Textkomponente ist. |
| `plugin_id` | Die Plugin-ID aus `plugin.toml`. | |
| `invocation_input` | Die Bytes, die der Host diesem Aufruf übergeben hat. Die Attribute lesen sie für dich aus. | |
| `invocation_output` | Legt das Ergebnis des Aufrufs fest, etwa die Antwort auf eine Provider-Operation. Das übernehmen die Attribute für dich. | |
| `scratch_read` | Ein Ausschnitt aus dem einzigen Scratch-Puffer des Plugins. Er enthält die Zieltabelle, die das SDK beim Laden veröffentlicht. Das SDK liest aus diesem schreibgeschützten Puffer, der bis zum Entladen des Plugins erhalten bleibt. | `bad_handle` bei jedem anderen Puffer. |
| `scratch_free` | Gibt einen Scratch-Puffer vor dem Ende des Handlers frei. | |
| `take_result` | Ein Ergebnis, das zu groß für den übergebenen Puffer war. Das SDK vergrößert den Puffer und ruft die Funktion auf. | `not_found`, wenn kein Ergebnis gespeichert ist. |

## Zeit und Zufallswerte {#time-and-randomness}

| Aufruf | Rückgabewert oder Wirkung | Mögliche Fehler |
| --- | --- | --- |
| `server_tick` | Anzahl der Ticks seit Erstellung der Welt. Das entspricht der Spielzeit in Vanilla. | `unsupported` auf Worker-Threads der Weltgenerierung. |
| `server_now_millis` | Millisekunden seit Beginn der Unix-Epoche. Der Host liest und speichert den Wert einmal zu Beginn jedes Ticks, damit alle Aufrufer im selben Tick dieselbe Zeit erhalten. Bei der Weltgenerierung nicht verfügbar. | |
| `server_time_zone` | Der Name der Zeitzone, in der der Rechner des Servers steht, laut tz-Datenbank, etwa `Europe/Oslo`. `UTC`, wenn der Rechner keinen angibt. | |
| `server_players` | Je ein `PlayerInfo` für alle Spieler, die zu Beginn des Ticks online waren, in fester Reihenfolge. Bei der Weltgenerierung nicht verfügbar. | `wrong_phase`, wenn dem Host kein Spielerverzeichnis vorliegt, etwa beim Laden. |
| `server_broadcast` | Reiht eine Systemnachricht für alle angemeldeten Spieler oder nur für Spieler mit einer bestimmten Berechtigung ein. Die Konsole erhält standardmäßig eine Kopie. In den Scopes region, global und server verfügbar. | `bad_argument`, wenn die Bytes keine Textkomponente bilden, die Nachricht über 1 MiB groß ist oder der Berechtigungsknoten ungültig ist. `budget_exceeded`, wenn dem Aufruf die Effektbytes ausgehen. `denied` während `plugin_broadcast`, auch in Diensten, die der Handler aufruft. |
| `server_protocol` | Die vom Server verwendete Protokollversion. | |
| `server_game_version` | Die Minecraft-Version, etwa `26.4.1`. | |
| `server_build` | Lies den Veröffentlichungskanal, die Versionen und die verfügbaren Build-Angaben des Servers. | |
| `server_plugins` | Aktivierte Plugins in Ladereihenfolge, pro Zeile ein Paar `id version` ohne Build-Metadaten. Außerhalb der Weltgenerierung. Benötigt `messaging`. | `budget_exceeded` bei mehr als 1 MiB. |
| `server_data_version` | Die Zahl, die das Spiel dem Format seiner gespeicherten Daten gibt. Sie steigt mit jeder Version: 5141 für 26.4.1. | |
| `server_data_packs` | Die vom Server gefundenen Datenpakete und welche davon aktiviert sind, als NBT. Mit `refresh` sucht er vorher neu danach, was nur im Server-Scope geht. | `wrong_scope` für `refresh` in einem anderen Scope, `wrong_phase`, solange der Server nicht bereit dafür ist. |
| `plugin_description` | Mit `messaging` die deklarierte API-Version, den Anzeigenamen und die Abhängigkeiten lesen. | Eine ungültige ID ergibt `bad_argument`. Bei einem fehlenden oder deaktivierten Plugin ergibt sich `not_found`. |
| `random_u64` | 64 Bit aus dem eigenen Zufallsdatenstrom des Plugins für diese Region, die globale Instanz oder diese Phase der Chunk-Generierung. Im Netzwerk-Scope nicht verfügbar. | |
| `random_bytes` | `len` Bytes aus demselben Zufallsdatenstrom. Im Netzwerk-Scope nicht verfügbar. | `bad_argument` bei mehr als 65.536 Bytes. |

`PluginList` aus `calcite.plugins` liest eine Momentaufnahme. `entries` behält die Reihenfolge bei, `enabled` prüft die genaue ID und `version` liefert für ein fehlendes Plugin `none`. In `on_load` gibt es zur eigenen ID aus `plugin_id` noch keine Version, beim Neuladen noch die alte. Scheitert der Austausch, bleibt die alte Version aktiv. Nach `plugin_enabled` oder `plugin_disabled` erneut lesen.

```calx
import calcite.{AbiError, GlobalCtx}
import calcite.plugins.{PluginList}

pub fn enabled_version(ctx: GlobalCtx, id: String) -> String? ! AbiError {
    let active = try PluginList.decode(try ctx.server_plugins())
    return active.version(id)
}
```

`[soft-dependencies]` legt die Reihenfolge für vorhandene kompatible Plugins fest. Ein aufgeführtes Plugin muss keinen Dienst anbieten. `plugin_services` zeigt die Versionen. Zum Aufrufen eines Dienstes holst du dir das Handle mit `service_lookup`.

`PluginDescription.lookup` liefert eine Momentaufnahme. `reloadable` ist die Angabe im Manifest. Eine Abhängigkeit kann fehlen, in einer inkompatiblen Version vorliegen oder passen. Eine passende Version liefert kein Service-Handle. Nach einer Änderung die Beschreibung erneut abfragen. In `on_load` sieht ein Plugin noch seine alte Beschreibung, beim ersten Laden keine. Spätere Versionen können weitere Zustände für Abhängigkeiten ergänzen. Sie kommen als `DependencyState.Other` an.

`ServerBuild.read` erfordert keine Berechtigung. `commit_time` und `base_time` geben die Zeitpunkte des Build-Commits und des letzten enthaltenen Commits von main an. `pins_match` prüft die angegebene API-Hauptversion und eine eventuell vorgegebene Minecraft-Version. Prüfe Berechtigungen und die Unterstützung einzelner Aufrufe gesondert. `channel` ist `release`, `nightly`, `maintenance`, `custom` oder `dev`. Spätere Versionen können weitere ergänzen. Ein selbst kompilierter Server ist `dev` und hat weder Tag noch Commit noch Zeitangaben.

```calx
import calcite.{AbiError, GlobalCtx}
import calcite.plugins.{DependencyState, PluginDescription, ServerBuild}

pub fn accepts_shop(ctx: GlobalCtx, id: String) -> bool ! AbiError {
    let plugin = try PluginDescription.lookup(ctx, id)
    let server = try ServerBuild.read(ctx)
    if not plugin.pins_match(server) { return false }
    let shop = plugin.dependency("shop") else return false
    return shop.soft and shop.state == DependencyState.Matched
}
```

Die Beschreibung erlaubt bis zu 128 Abhängigkeiten und 512 Versionsvergleiche. Für den geprüften Text und das Ergebnis gelten je 64 KiB. Eine Überschreitung ergibt `budget_exceeded`. `server_plugins` bleibt verfügbar.

## IDs und Text {#ids-and-text}

Die Konstanten `REGISTRY_*` bezeichnen die einzelnen Registries. Für die Aufrufe, die jede Registry des Servers erreichen, verwendest du ihre eigenen Namen, etwa `minecraft:enchantment`. Ein mit `id_resolve` abgerufenes Handle bleibt während der gesamten Serverlaufzeit gültig. Löse Namen daher beim Laden auf und bewahre die Handles auf.

| Aufruf | Rückgabewert oder Wirkung | Mögliche Fehler |
| --- | --- | --- |
| `id_resolve` | Ein Handle für eine ID mit Namensraum in einer Registry, etwa `minecraft:stone`. | `not_found` |
| `id_name` | Die zum Handle gehörende ID mit Namensraum. | `bad_handle` |
| `id_in_tag` | Ob ein Eintrag laut den aktuellen Datenpaketen zu einem Tag gehört. Ein [`"feature"`-Callback](worldgen.md#feature-types) prüft nur Blöcke, und zwar anhand der Momentaufnahme der Registry am Platzierungsort. Fehlt das Tag dort, lautet das Ergebnis `0`. | `bad_handle` bei einem ungültigen Eintrag und `wrong_phase` während des Ladens. In einem `"feature"`-Callback `unsupported` für alles außer Blöcken. Sonst `unsupported` für `loot_table` und `dimension`, `bad_argument` bei einer ungültigen Tag-ID und `not_found` bei einem unbekannten Tag. |
| `entity_type_flags` | Ob sich Entitäten eines Typs erzeugen lassen, ob sie Feuer aushalten, fern von Spielern spawnen und in einer friedlichen Welt sein können. | `not_found` |
| `registry_names` | Die IDs in einer beliebigen Registry oder die ihrer Tags. | `not_found` |
| `registry_read` | Was die Datei eines Datenpakets über einen Eintrag sagt, etwa eine Verzauberung, als NBT. Enthalten sind die eigenen Einträge der Datenpakete und die von Minecraft. | `not_found`. `unsupported` für das, was das Spiel im Code definiert, etwa Gegenstände. |
| `tag_entries` | Die IDs in einem Tag einer beliebigen Registry, wie die Datenpakete ihn jetzt definieren. | `not_found` |
| `block_state_resolve` | Die Laufzeit-ID eines Blockzustands in Befehlssyntax, etwa `minecraft:oak_stairs[facing=east]`. Für fehlende Eigenschaften gelten die Standardwerte. | `not_found` bei unbekanntem Block. `bad_argument` bei ungültiger Syntax. `wrong_phase` beim Laden eines benutzerdefinierten Blocks, dessen Zustände noch nicht festgelegt sind. |
| `block_state_name` | Der Blockzustand mit sämtlichen Eigenschaften, etwa `minecraft:chest[facing=north,type=single,waterlogged=false]`. | `bad_argument` bei einer ID oberhalb der letzten gültigen Zustands-ID. |
| `text_parse` | Eine Textkomponente im NBT-Format aus Markup wie `<green>Hi <bold>{name}`. `kit.Text.parse` kapselt diesen Aufruf. | `unsupported` auf Worker-Threads der Weltgenerierung. |
| `text_plain` | Der Klartext einer Komponente mit englischen Übersetzungen wie im Serverlog. Fehlt ein Schlüssel in Vanilla, erhältst du den Ersatztext der Komponente oder den Schlüssel selbst. Beim Laden der Plugins während des Serverstarts wurden die Vanilla-Texte noch nicht eingelesen. Dann erhältst du für Übersetzungen immer den Ersatztext oder den Schlüssel. | `bad_argument`, wenn die Bytes keine Textkomponente bilden. `unsupported` auf Worker-Threads der Weltgenerierung. |

## Vektoren und Quader {#vectors-and-boxes}

Mit `calcite.geometry` kannst du mit `Vec3`, `Location` und `Aabb` rechnen, ohne den Server aufzurufen. `rotate` erwartet Winkel im Bogenmaß. `direction` liest Gier- und Nickwinkel in Grad. Für verschiedene Welten gibt `location_distance` den Wert `none` zurück.

```calx
import calcite.{Aabb, Location}
import calcite.geometry.{RayHit, direction, position, ray_trace}

fn aim(eyes: Location, target: Aabb) -> RayHit? {
    return ray_trace(target, position(eyes), direction(eyes), 6.0)
}
```

`contains` schließt die Flächen an den kleineren Koordinaten ein und die an den größeren aus. `ray_trace` liefert die erste Fläche in Reichweite, bei einem Start im Inneren die Austrittsfläche. Bei einem Fehlschuss oder einem Nullvektor als Richtung ist das Ergebnis `none`. Geprüft wird nur der angegebene Quader. Blöcke im Weg halten den Strahl nicht auf. `player_location` liegt an den Füßen des Spielers. Erhöhe `y` vor dem Zielen also auf Augenhöhe, bei einem stehenden Spieler um 1,62 Blöcke.

`block_path(start, end, limit)` durchläuft ganze Blöcke einschließlich der beiden Endpunkte. Bei einer ungültigen Koordinate oder mehr als `limit` Blöcken erhältst du `none`. Durchlaufe das Ergebnis mit `for` oder rufe für jede Position `next()` auf. `remaining()` liefert die Anzahl der übrigen. Trifft die Linie mehrere Flächen zugleich, folgt sie erst Z, dann Y und zuletzt X. Ein Punkt auf einer Fläche gehört zum Block auf der Seite mit der höheren Koordinate. Endet die Linie dort, wo `live_clip` eine Ost-, Süd- oder Oberseite getroffen hat, fehlt deshalb der getroffene Block. Dabei werden weder Blöcke gelesen noch Chunks geladen.

## Zugriff auf die gesamte Welt {#the-whole-world}

Normalerweise laufen Plugin-Aufrufe in einer einzelnen Region oder ohne Regionszuordnung im globalen Scope. Den übrigen Server erreichen sie über [Nachrichten](tasks-and-messages.md#messages). Code für Server mit nur einem Thread, etwa ein portiertes Bukkit-Plugin, muss mitunter bei jedem Aufruf auf beliebige Spieler, Blöcke und Entitäten zugreifen können. Fordere dafür in `plugin.toml` die Berechtigung `whole_world` an.

```toml
api_version = "1.20"
capabilities = ["commands", "events", "world_write", "whole_world"]
```

Ereignisse, Befehle, Aufgaben, Nachrichten, asynchrone Ergebnisse, Dialoge, Callbacks und RPC-Methoden laufen dann im Server-Scope. Sie erhalten einen `ServerCtx` mit den Methoden von `RegionCtx` und `GlobalCtx`. Wo die Referenz „in dieser Region“ angibt, kannst du nun auf jede Region in jeder Welt zugreifen. Für das Laden und Entladen sowie für Provider und Dienste gelten weiterhin die üblichen Scopes. Die Aufrufe laufen auf dem Server-Thread, während keine Region einen Tick verarbeitet. Zwischen den Aufrufen verarbeiten die Regionen ihre Ticks weiterhin parallel.

```calx
import calcite.{AbiError, Location, Player, ServerCtx}
import calcite.attrs.{command, plugin}
import calcite.kit.{Source, Text}

@plugin(id: "visit", name: "Visit", version: "0.1.0", api: "1.20")
pub struct VisitPlugin {
    visit: Visit
}

@command("visit")
pub fn visit(ctx: ServerCtx, src: Source, target: Player) -> Text ! Text {
    let me = src.player() else fail Text.plain("Only players can visit.")
    let entity = try ctx.player_entity(target)
    let there = try ctx.entity_snapshot(entity)
    let world = try ctx.entity_world(entity)
    try ctx.player_teleport(me, Location { world: world.raw, x: there.x, y: there.y, z: there.z, yaw: there.yaw, pitch: there.pitch })
    return Text.plain("Visiting {try ctx.player_name(target)} in {try ctx.world_name(world)}.")
}
```

Ein Aufruf sieht seine eigenen Änderungen sofort. Das gilt für verschobene Spieler und Entitäten, gesetzte Blöcke, erzeugte oder entfernte Entitäten sowie Änderungen an Gegenständen, Spielmodi, Fähigkeiten, Nahrung und Erfahrung. Schaden, Heilung, Effekte, Blockentitätsdaten und Höhenkarten sind erst in späteren Aufrufen sichtbar. In einem `whole_world`-Aufruf berücksichtigen Höhenabfragen dagegen die zuvor gesetzten Blöcke. Der Host übernimmt die Änderungen nach erfolgreicher Rückkehr aus dem Aufruf. Spieler versetzt er am Ende des Ticks und lädt dabei die Zielchunks.

| Aufruf | Rückgabewert oder Wirkung | Mögliche Fehler |
| --- | --- | --- |
| `server_worlds` | Ein `WorldInfo` pro geladener Welt mit Handle, niedrigster Y-Koordinate und Höhe. Auch im regionalen und globalen Scope verfügbar. | `wrong_phase` beim Laden. |
| `chunk_loaded` | Ob ein bestimmter Chunk in einer beliebigen Welt geladen ist. Auch im regionalen und globalen Scope verfügbar. Mit [`terrain_request`](worlds-and-blocks.md) kannst du einen fehlenden Chunk anfordern. Er steht einige Ticks später zur Verfügung. | `bad_argument` für eine Chunk-Koordinate außerhalb von -134217728 bis 134217727. `stale_handle`, wenn die Welt nicht geladen ist. |
| `chunk_entities_loaded` | Prüft, ob der Chunk vollständig geladen ist und seine Entitäten bereitstehen. Auch ein pausierter oder leerer Chunk kann bereit sein. Die Abfrage lädt keinen Chunk und stößt keinen Lesevorgang an. Sie gilt für jede Welt und ist auch im regionalen und globalen Scope verfügbar. Sie bleibt falsch, wenn die gespeicherten Entitäten eines Chunks nicht gelesen werden können. Entitäten können auch verschwinden und neu gelesen werden, während der Chunk geladen bleibt. Prüfe und suche daher im selben Aufruf. | `bad_argument` für eine Chunk-Koordinate außerhalb von -134217728 bis 134217727. `stale_handle`, wenn die Welt nicht geladen ist. |
| `entity_world` | Die Welt, in der sich eine Entität befindet. Auch im regionalen Scope verfügbar. | `stale_handle` |
| `entity_by_uuid` | Die geladene Entität oder die Entität eines angemeldeten Spielers zur angegebenen UUID. Nur im Server-Scope verfügbar. | `not_found` |
| `player_has_played` | Ob ein Spieler schon einmal auf diesem Server war. Auch im Netzwerk-Scope verfügbar. | |
| `players_known` | Alle mit gespeicherten Daten auf dem Server und wann sie zuletzt gespeichert wurden. Es werden die Dateinamen gelesen, also nicht in jedem Tick verwenden. Nur im Server-Scope verfügbar. | |
| `chunk_load` | Lädt den Chunk vor der Rückkehr aus dem Aufruf und generiert ihn bei Bedarf. Die Wartezeit des Servers wird dem Plugin nicht angerechnet. Der Aufruf gibt 0 zurück, wenn der Server nicht warten kann, etwa mitten im Tick einer Entität, oder wenn er in diesem Tick bereits 15 Sekunden auf [Dateien](data-and-config.md) und Chunks für Plugins gewartet hat. Der Chunk kann in einem späteren Tick verfügbar sein. Erfordert `world_write`. Nur im Server-Scope verfügbar. | `stale_handle`, wenn die Welt nicht geladen ist. `bad_argument` außerhalb der Weltgrenze. `unsupported` in nativen Plugins, wenn der Chunk noch nicht geladen ist. |
| `chunks_load` | Lädt bis zu 4096 Chunks so, wie `chunk_load` einen lädt, und erzeugt die neuen parallel. Gibt zurück, wie viele davon danach geladen sind. | Wie `chunk_load`, aber in einem nativen Plugin immer `unsupported`. `budget_exceeded` bei mehr Chunks. |
| `world_uuid` | Die UUID der Welt bleibt bei einem Neustart erhalten. Ist Bukkits `uid.dat` im Weltordner vorhanden, stammt die UUID aus dieser Datei. Auch im regionalen und globalen Scope verfügbar. | `wrong_phase` beim Laden. `stale_handle` |
| `player_op_level` | Die Operatorstufe zur angegebenen UUID, auch für abgemeldete Spieler. Für Spieler ohne Operatorrechte ist der Wert 0. Auch im regionalen, globalen und Netzwerk-Scope verfügbar. | `wrong_phase` beim Laden. |
| `player_sound`, `world_sound` | Spielt einen Sound mit einem Namen wie bei `/playsound` ab. Die Lautstärke richtet sich nach dem Regler für die jeweilige Kategorie `SOUND_CATEGORY_*`. Auch im regionalen Scope verfügbar. | `bad_argument` bei einer ungültigen Sound-ID oder einem unbekannten Regler. |
| `player_sound_with`, `world_sound_with` | Ergänze den jeweiligen Soundaufruf um `SoundOptions`. Verfügbar in `RegionCtx`, `ServerCtx` und `LiveCtx`. | `bad_argument` bei ungültigen Flags, ungültiger Reichweite oder falsch belegten ungenutzten Feldern. |
| `permission_check_default` | Wie `permission_check`, verwendet aber für Knoten, die kein Plugin registriert hat, den vom Aufrufer vorgegebenen Standardwert. Auch im regionalen, globalen und Netzwerk-Scope verfügbar. | `bad_handle`, wenn das Handle nicht zu einem Spieler gehört. `stale_handle`, wenn der Server den Spieler nicht kennt. `bad_argument` bei einem Standardwert über 6. `denied` innerhalb der eigenen Prüfung eines Berechtigungsanbieters. |
| `server_online_mode`, `server_max_players`, `server_level_name` | `online-mode`, `max-players` und `level-name`. Auch im regionalen, globalen und Netzwerk-Scope verfügbar. | `wrong_phase` beim Laden. |
| `network_servers` | Die Server des [Netzwerks](../guide/network.md), zu dem dieser gehört, er selbst eingeschlossen, als NBT-Liste. `servers(ctx)` aus dem SDK liest sie. Leer für einen Server ohne Netzwerk. Auch im regionalen und globalen Scope verfügbar. | `wrong_phase` beim Laden. |

## Positionsabhängige Sounds {#positional-sounds}

Verwende `calcite.sounds.SoundEvent` in `RegionCtx` oder `ServerCtx`. `play_to` sendet die Vorschau ohne serverseitige Entfernungsprüfung an einen Spieler. Die Position `at` liegt in seiner Welt. `play_at` sendet den Glockenton an Spieler in `world`, die weniger als 24 Blöcke entfernt sind. Die Reichweite bestimmt, wer den Sound erhält. Der Client blendet ihn dann über `16 × max(1, volume)` Blöcke aus, sofern das Paket keine andere `attenuation_distance` angibt. Deshalb hat die Glocke eine Lautstärke von 1,5, damit sie so weit zu hören ist.

```calx
import calcite.{AbiError, Player, RegionCtx, SOUND_CATEGORY_BLOCK, Vec3, World}
import calcite.sounds.{SoundEvent}

pub fn ring_bell(ctx: RegionCtx, world: World, at: Vec3, preview: Player? = none) ! AbiError {
    let bell = SoundEvent.Inline("minecraft:block.bell.use", some(24.0f32))
    if let player = preview {
        try bell.play_to(ctx, player, SOUND_CATEGORY_BLOCK, at, seed: some(0i64))
    } else {
        try bell.play_at(ctx, world, SOUND_CATEGORY_BLOCK, at, 1.5f32, seed: some(0i64))
    }
}
```

Der Standardradius für `SoundEvent.Named` und Inline-Sounds ohne feste Reichweite beträgt `16 × max(1, volume)` Blöcke. Für einen Sound, den dein Plugin mit einer Reichweite registriert hat, gilt diese Reichweite. Mit `SoundEvent.Inline` kannst du den Radius auch für einen eingebauten Sound festlegen. Lautstärke und Tonhöhe sind standardmäßig 1. Mit einem expliziten `i64`-Seed, auch null, kann der Client dieselbe Variante wählen, ohne dass der Server eine Zufallszahl aus der Welt zieht. Ohne Seed zieht er eine Zahl pro Sound.

Kombiniere bei direkten Aufrufen die Bits von `SoundFlag` in `SoundOptions.flags` (`u32`). Setze `1` für einen vorgegebenen `seed`, `2` für einen Inline-Sound und `4` für eine feste Reichweite `range` in Blöcken (endlicher, nicht negativer `f32`-Wert). Bit `4` erfordert `2`. Lasse ungenutzte Felder und Bits auf null.

Signaturen, Geltungsbereiche und Datenlayouts findest du in der Referenz unter [Grundfunktionen](api/core.md), [Server, Zeit und Zufallswerte](api/server.md), [IDs mit Namensraum](api/id.md) und [Text](api/text.md).
