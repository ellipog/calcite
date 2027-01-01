---
title: Registries
description: Beim Laden eines Plugins Blöcke, Gegenstände, Entitätstypen und Rezepte registrieren und ihre Darstellung auf dem Client steuern.
---

# Registries

Beim Laden eines Plugins, noch vor dem Laden der Welt, kannst du den Registries des Spiels Blöcke mit ihren Zuständen, Gegenstände, Entitätstypen und weitere Einträge hinzufügen. Neue Einträge werden ausschließlich angehängt. Ihre numerischen IDs folgen auf alle Vanilla-IDs der jeweiligen Registry, sodass sich keine Vanilla-ID verschiebt. Spielstände verwenden IDs mit Namensraum. Dadurch behält eine Welt ihre eigenen Blöcke und Gegenstände auch dann, wenn ein Plugin-Update die Nummerierung ändert. Nach dem Laden der Plugins sind die Registries gesperrt. Hat der Betreiber `plugin-reload-registry-policy=reconfigure` gesetzt, kannst du beim [Neuladen im laufenden Betrieb](reloading.md) bestimmte Einträge hinzufügen oder aktualisieren, wie unten beschrieben.

## Beispiel {#example}

Das Beispiel registriert einen Block, der sich wie eine Redstone-Lampe verhält und die Eigenschaft `lit` besitzt, sowie den Gegenstand zum Platzieren des Blocks.

```calx
import calcite.attrs.{block, item, plugin}

@plugin(id: "lamps", name: "Lamps", version: "0.1.0")
pub struct Lamps {
    lamp: Lamp
    lamp_item: LampItem
}

@block("lamps:lamp", template: "minecraft:redstone_lamp")
pub struct Lamp {
    pub lit: bool = false
}

@item("lamps:lamp", base: "minecraft:redstone_lamp")
pub struct LampItem {
    pub block: String = "lamps:lamp"
}
```

| Attribut | Registrierter Eintrag |
| --- | --- |
| `@block(id, template:)` | Ein Block mit dem Verhalten von `template` (Standardwert `minecraft:stone`). Jedes Feld definiert eine Eigenschaft. Für `bool` sind `false` und `true` zulässig. Ganzzahlige Felder verwenden die Werte aus `@range(min, max)`. Diese müssen zum Feldtyp passen und dürfen bei einem Startwert im Bereich von `i32` nicht über 2.147.483.647 hinausgehen. Ein `String` verwendet die Werte aus `@values("a", "b")`. Erlaubt sind Kleinbuchstaben, Ziffern und `_`. Gib den Standardwert jedes Felds als Literal an. Zusammen bilden diese Werte den Standardzustand. Ein Block darf höchstens 65.536 Zustände haben. |
| `@item(id, base:)` | Ein Gegenstand, dessen Definition sich aus den Feldern und ihren Standardwerten ergibt. Zulässig sind `max_stack` (`i32`), `components` (ein `String` mit einem SNBT-Compound, etwa `#"{'minecraft:rarity': 'rare'}"#`), `block`, `base` und `crafting_remainder` (`String`), `can_fit_inside_container` (`bool`), `creative`, `swings` und `breaks_blocks` (`bool`), `use_duration` (`i32`), `callbacks` (eine `List<String>` aus Literalen) sowie `storage`, `reloadable` und `retired` (`bool`). `base` kannst du auch als Argument angeben. Unbekannte Feldnamen, falsche Typen oder vom Server abgelehnte Werte verhindern den Build. Das gilt etwa bei `max_stack` außerhalb von 1 bis 99 oder einer ungültigen ID für `block` oder `base`. |
| `@entity(id)` | Ein Entitätstyp nach demselben Prinzip. Die Felder sind `template` und `display` (`String`), `width`, `height` und `eye_height` (`f32`), `category` (`String`), `tracking_range` und `update_interval` (`i32`), `fire_immune`, `summonable`, `sync_velocity`, `no_gravity`, `no_physics`, `saved`, `solo_rider`, `attached`, `pickable` und `ignore_rider_moves` (`bool`), `pick_item` (`String`), `held` (ein `String` mit einer SNBT-Liste aus drei Zahlen), `mob` (ein `String` mit einem SNBT-Compound), `data` (ein `String` mit einer SNBT-Liste aus Slot-Compounds) und `callbacks` (`List<String>`). Beim Laden des Plugins prüft der Server für jeden Slot in `data` den `codec` und kontrolliert, ob `default` dazu passt. |
| `@fluid(id)` | Eine Flüssigkeit, deren Definition sich aus ihren Feldern und deren Standardwerten ergibt: `block` und `bucket` (`String`), `tick_rate`, `spread` und `slope_distance` (`i32`), `source_conversion` (`bool`), `turns_lava` (`List<String>`), `physics` (`String`: `none`, `water` oder `lava`), `fall_distance` (`f32`) und `translation_key` (`String`, der Schlüssel, den der Client für den Namen übersetzt, standardmäßig der des Blocks). `REGISTRY_FLUID`-Definitionen nehmen dieselben Schlüssel. |

Schlüssel, die sich nicht als Feld angeben lassen, etwa `resistance` oder zustandsabhängige Redstone-Signale, setzt du in einem eigenen Plugin-Baustein über `registry_register` und `block_states_register`. Im folgenden Beispiel hat dieselbe Lampe den Explosionswiderstand von Stein und gibt im eingeschalteten Zustand ein Redstone-Signal der Stärke 15 aus.

```calx
import calcite.{AbiError, GlobalCtx, REGISTRY_BLOCK, REGISTRY_ITEM, STATUS_BAD_ARGUMENT}
import calcite.attrs.{plugin}
import calcite.kit.{Part, to_bytes}
import std.nbt.{parse_snbt}

@plugin(id: "lamps", name: "Lamps", version: "0.1.0")
pub struct Lamps {
    content: Content
}

pub struct Content {}

impl Part for Content {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        let lamp = try ctx.registry_register(REGISTRY_BLOCK, String("lamp"), try nbt(#"{template: "minecraft:redstone_lamp", resistance: 6.0f, item: "lamps:lamp"}"#))
        _ = try ctx.block_states_register(lamp, try nbt(#"{properties: {lit: ["false", "true"]}, states: [{when: {lit: "true"}, weak: 15}]}"#))
        _ = try ctx.registry_register(REGISTRY_ITEM, String("lamp"), try nbt(#"{block: "lamps:lamp", base: "minecraft:redstone_lamp"}"#))
    }
}

fn nbt(snbt: str) -> List<u8> ! AbiError {
    let ok(tag) = parse_snbt(String(snbt)) else fail AbiError { code: STATUS_BAD_ARGUMENT }
    return to_bytes(tag)
}
```

Zum Registrieren brauchst du die Berechtigung `registries`. Fordert das Plugin sie in `plugin.toml` an, gewährt der Server sie, sofern der Betreiber sie nicht verweigert. Bei `require-trusted-plugins=true` muss der Betreiber das Plugin in `trusted-plugins` aufnehmen oder die [Berechtigung](capabilities-and-budgets.md#capabilities) ausdrücklich erteilen.

```toml
# plugins/capabilities.toml
[plugins.lamps]
grant = ["registries"]
```

## Aufrufe {#calls}

Diese Aufrufe sind nur in der globalen Instanz während des Ladens verfügbar. Für `recipe_register` und `loot_table_add` gibt es eigene Abschnitte: [Rezepte](#recipes) und [Beutetabellen](#loot-tables).

| Aufruf | Wirkung | Mögliche Fehler |
| --- | --- | --- |
| `registry_register(registry, name, definition)` | Fügt einer `REGISTRY_*`-Registry einen Eintrag hinzu und liefert dessen Handle. Für `name` dient die Plugin-ID als Namensraum. Im Plugin mit der ID lamps bezeichnen `lamp` und `lamps:lamp` denselben Eintrag. `definition` ist ein NBT-Compound mit den unten beschriebenen Schlüsseln. | `missing_capability` ohne `registries`. `wrong_phase` nach dem Laden. `bad_argument` bei unbekannter Registry, ungültiger ID, fremdem Namensraum oder reserviertem Namen (in `minecraft` oder `calcite` oder bereits in Vanilla vorhanden). Dasselbe gilt bei einer unlesbaren Definition, einem anderen Typ als NBT-Compound oder einem Wert für `shown`, der kein Vanilla-Blockzustand ist. Ein Gegenstand ohne `base` erfordert `modded_clients`. Ohne `modded_clients` sind außerdem Blöcke unzulässig, deren Verhalten ein Vanilla-Client anders vorhersagt als der Server. `last_error` sagt, was an einer Definition falsch ist. `conflict` bei vergebenem Namen. `budget_exceeded` bei einer für den Aufruf zu großen Definition. |
| `block_states_register(block, properties)` | Definiert die Zustände eines eigenen Blocks und liefert die ID des ersten Zustands. Die weiteren IDs folgen einem gemischten Stellenwertsystem. Die Eigenschaften sind nach Namen sortiert, die letzte wechselt am schnellsten. | `missing_capability` bei fehlender Berechtigung. `wrong_phase` nach dem Laden, wenn die Zustände bereits festgelegt sind oder der nächste Block registriert wurde. `bad_handle` bei einem Handle, das keinen eigenen Block bezeichnet. `denied` bei einem Block eines anderen Plugins. `bad_argument` bei unlesbaren Eigenschaften, einem ungültigen Vanilla-Blockzustand für `shown` oder ohne `modded_clients` bei einem Zustand, den Vanilla-Client und Server unterschiedlich vorhersagen. Auch `budget_exceeded` ist möglich. |

Das Compound `properties` enthält unter `properties` die Wertelisten aller Eigenschaften, unter `default` die Werte des Standardzustands und unter `states` eine Liste von Compounds. Jedes enthält unter `when` die passenden Eigenschaftswerte sowie die für diese Zustände abweichenden Blockschlüssel für Licht, Form und Signale. Namen und Werte dürfen ASCII-Buchstaben, Ziffern, `_`, `-`, `.` und `+` enthalten. Befehle können sie ohne Anführungszeichen lesen. Pro Block sind bis zu 65.536 Zustände möglich. Werte, die ab einem `i32` in Einerschritten aufsteigen, etwa `0`, `1` und `2`, bilden eine ganzzahlige Eigenschaft vom Typ `i32`. Beginnt die Folge bei höchstens 2.147.483.647 und überschreitet diese Grenze, folgt `bad_argument`. Du kannst die Zustände unter denselben Schlüsseln direkt in der Blockdefinition angeben. Lege sie fest, bevor du den nächsten Block registrierst. Ohne Angaben hat der Block genau einen Zustand.

`id_resolve` findet eigene Einträge wie Vanilla-Einträge anhand ihres Namens.

Ein `calcite.registry_sets.RegistrySet` enthält Einträge einer Registry in der Reihenfolge, in der du sie hinzugefügt hast. `add` und `add_entry` geben bei Duplikaten false zurück. `names` gibt eine Momentaufnahme, `entries` löst die Namen für den aktuellen Aufruf auf.

Verwende `from_nbt` und `to_nbt` für Prädikate, die einen Namen, eine Namensliste oder ein Tag wie `#minecraft:logs` erwarten. Ein Tag bleibt ein Tag. `contains` prüft mit `id_in_tag` die aktuellen Pakete. Beim Laden oder bei einem unbekannten Tag kann die Prüfung fehlschlagen. Bei Tags liefert `names` den Wert `none` und `entries` den Fehler `unsupported`. `entries` ergibt `not_found`, wenn ein Neuladen einen der Namen entfernt hat. `contains` funktioniert für die übrigen weiterhin. In einer [Live-Instanz](live-instance.md) listet `live_tag` den Inhalt eines Tags auf. In einem `"feature"`-Callback lassen sich nur Block-Tags prüfen, und ein nicht vorhandenes Tag enthält nichts.

```calx
import calcite.{AbiError, REGISTRY_BLOCK, RegionCtx, RegistryEntry}
import calcite.registry_sets.{RegistrySet}

fn accepts(ctx: RegionCtx, block: RegistryEntry) -> bool ! AbiError {
    let logs = try RegistrySet.tag(REGISTRY_BLOCK, "minecraft:logs")
    return try logs.contains(ctx, block)
}
```

In einer nativen Live-Instanz löst `set.snapshot(ctx)` ein Tag in Packreihenfolge auf oder prüft eine explizite Liste in Einfügereihenfolge. Der `RegistrySnapshot` enthält jeden Namen genau einmal. Ein leeres Tag ist gültig. Ein fehlendes Tag liefert `not_found`, Beutetabellen und Dimensionen liefern `unsupported`. Ein Tag-Snapshot überspringt stillgelegte Gegenstände und behält die Reihenfolge der übrigen Einträge bei. Für explizite Listen funktioniert `set.explicit_snapshot(ctx)` in jedem Geltungsbereich, auch in WebAssembly.

Lies die Anzahl mit `len()`, durchlaufe `names()` oder prüfe einen gespeicherten Namen mit `contains_name`. Mit `contains(ctx, entry)` prüfst du ein aktuelles Handle. `entries(ctx)` löst alle Namen erneut auf. Schlägt eine Suche fehl, bekommst du keine Teilliste. Ein in der Live-Instanz gespeicherter Snapshot behält seine Namen auch nach `/reload`. Erstelle einen neuen Snapshot der ursprünglichen Menge, um Änderungen zu sehen. `/plugin reload` ersetzt die Live-Instanz und verwirft ihre Snapshots.

`intersection` und `difference` behalten die Reihenfolge der linken Seite bei. `union` hängt neue Namen in der Reihenfolge der rechten Seite an. Verschiedene Registrys zu kombinieren führt auch bei leeren Snapshots zu `bad_argument`.

```calx
import calcite.{AbiError, LiveCtx, REGISTRY_BLOCK}
import calcite.registry_sets.{RegistrySet}

fn available_logs(ctx: LiveCtx, excluded: RegistrySet) -> List<String> ! AbiError {
    let logs = try RegistrySet.tag(REGISTRY_BLOCK, "logs")
    let all = try logs.snapshot(ctx)
    let skip = try excluded.snapshot(ctx)
    return (try all.difference(skip)).names()
}
```

## Tiervarianten auswählen {#choosing-animal-variants}

Nach dem Laden des Plugins liefert `ctx.synced_entry_name("cat_variant", "black")` für einen aktiven Eintrag `minecraft:black`. Die Abfrage nutzt die an den Aufruf gebundene synchronisierte Registry. Eine Datei auf der Festplatte allein aktiviert keinen Eintrag. Bei einem fehlenden Namen oder einer Registry außerhalb dieser Gruppe erhältst du `not_found`.

Mit `calcite.variants` wählst du in einer Region oder mit `whole_world` [registrierte Varianten](live-instance.md#animal-variants) für eine vorhandene Katze, ein Huhn, eine Kuh, einen Frosch, ein Schwein, einen Wolf oder einen Zombie-Nautilus. `AnimalVariants.read` liest das gesamte NBT der Entität. `VariantEdit` prüft die angegebenen Werte für `skin` und `sound` anhand der Tierart und reiht dann eine einzelne Änderung mit `world_write` ein. Frösche und Zombie-Nautilus nehmen nur eine Textur an.

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.variants.{Animal, AnimalVariants, VariantEdit}

pub fn black_cat(ctx: RegionCtx, cat: Entity) ! AbiError {
    let current = try AnimalVariants.read(ctx, cat)
    if current.animal != Animal.Cat or current.skin == "minecraft:black" { return }
    try (VariantEdit { skin: some(String("black")) }).apply(ctx, cat)
}
```

Ausgelassene Felder behalten ihren Wert. Ein erfolgreicher Aufruf stellt die Änderung in die Warteschlange. Lies das Tier in einem späteren Callback erneut, um das Ergebnis zu prüfen. Ein Tier, das du im selben Aufruf gespawnt hast, lässt sich noch nicht lesen oder ändern und führt zu `stale_handle`. Gib die `variant` dann im NBT von `entity_spawn` an.

## Spielereignisse {#game-events}

In jedem Gültigkeitsbereich erhältst du mit `ctx.id_resolve(REGISTRY_GAME_EVENT, "minecraft:step")` das Handle eines Schritts. Übergebe es an `ctx.game_event_info`, um die Reichweite (`range`) von 16 Blöcken und die Frequenz (`frequency`) von 1 zu lesen. Dafür brauchst du keine zusätzliche Berechtigung. Ein Live-Plugin kann das Ereignis mit `live_game_event` senden.

Die Reichweite bestimmt, welche Chunk-Abschnitte der Server durchsucht. Jeder Empfänger prüft auch seinen eigenen Abstand. Mit `id_in_tag` kannst du die aktuellen Tags der Datenpakete abfragen. Bei einer Frequenz von 0 hat das Ereignis keine Schwingungsfrequenz.

Ab API 1.122 kann ein Plugin für eigene Ereignisse Reichweite und Frequenz festlegen. Übergib beim Laden die Registry `REGISTRY_GAME_EVENT`, den Namen `bell` und dieses NBT-Compound an `registry_register`.

```snbt
{notification:{radius:8,frequency:4}}
```

Im Namensraum `camp` lautet die ID `camp:bell`. Damit Sensoren die Glocke hören, trage die ID in `data/minecraft/tags/game_event/vibrations.json` in einem Datenpaket ein. Ein Live-Plugin kann dann `live_game_event` mit dieser ID aufrufen. Nach dem Neuladen gelten die Tags der neuen Pakete.

Ein `radius` von 16 reicht für jeden Empfänger im Spiel. Ein Sculk-Sensor hört bis zu 8 Blöcke weit, ein kalibrierter Sensor, ein Wärter oder ein Hilfsgeist bis zu 16. Ein größerer Wert gibt dem Server nur mehr Chunk-Abschnitte zu durchsuchen. Bei einem Plugin für eine ältere API bleibt ein solches `notification` reine Daten und der Server schreibt eine Warnung ins Log.

Ältere API-Versionen und Definitionen ohne `notification` reservieren nur den Namen. Das Lesen der Einstellungen liefert `unsupported`, das Senden des Ereignisses `not_found`.

## Effekte und Tränke {#effects-and-potions}

`calcite.status_effects` ist in jedem Kontext verfügbar. `EffectType.read(ctx, speed, 1)` (`effect_info`) liefert die Farbe und die Kategorie von Schnelligkeit II. Die Liste `modifiers` zeigt, um wie viel sich die Bewegungsgeschwindigkeit ändert. `potion_effects(ctx, potion, 0.5f32)` liefert eine `List<ItemEffect>` mit halbierter Dauer, abgerundet auf ganze Ticks, mindestens einen. Mit `effect(ctx, dose)` erhältst du die Definition des Effekts in der Stärke dieser Dosis. Die Aufrufe verwenden Registry-Handles. Sie wenden keine Effekte an und lassen eigene Effekte der Flasche aus.

## Tag-Dateien {#tag-files}

Mit `calcite.tag_files` schreibst du ein Tag in ein Datenpaket. Speichere die JSON-Daten aus `tools_file` unter dem zurückgegebenen Pfad `data/garden/tags/item/tools.json`. Gib `TagEntry.id` ohne vorangestelltes `#` an. Mit `tag: true` bindest du ein anderes Tag derselben Registry ein. Mit `required: false` werden fehlende Verweise übersprungen.

```calx
import calcite.{AbiError}
import calcite.pack_entries.{pack_path}
import calcite.tag_files.{TagEntry, TagFile}
import std.json.{Json}

pub fn tools_file() -> (String, Json) ! AbiError {
    let tools = TagFile {
        values: [
            TagEntry { id: "minecraft:shears" },
            TagEntry { id: "minecraft:hoes", tag: true },
            TagEntry { id: "orchard:pruner", required: false },
        ],
    }
    return (try pack_path("tags/item", "garden:tools"), try tools.json())
}
```

`TagFile.read` und `TagFile.json` behalten die Reihenfolge und mehrfache Verweise innerhalb einer Datei bei. Ohne Namespace gilt `minecraft`. Der Server führt die Pakete der Reihe nach zusammen, löst verschachtelte Tags auf und behält jeden Eintrag beim ersten Auftreten. Mit `replace: true` verwirfst du die Beiträge früherer Pakete. Mit `live_tag` liest du die aktuellen Mitglieder.

## Dialoglisten {#dialog-lists}

Erstelle mit `calcite.dialog_lists` ein Menü für ein Datenpaket. Speichere das zurückgegebene JSON unter `data/garden/dialog/guide.json` und definiere das Tag unter `data/garden/tags/dialog/trails.json`. Soll dein Plugin die Antwort erhalten, lies den Abschnitt zu [virtuellen Dialogen](virtual-objects.md#dialogs).

```calx
import calcite.{AbiError}
import calcite.dialog_lists.{DialogList, DialogRef, Dialogs}
import calcite.pack_entries.{pack_path}
import std.json.{Json}

pub fn guide_file() -> (String, Json) ! AbiError {
    let trails = DialogList { title: Json.Str("Trails"), dialogs: Dialogs.Tag("garden:trails") }
    let guide = DialogList {
        title: Json.Str("Guide"),
        dialogs: Dialogs.Entries([
            DialogRef.Named("minecraft:server_links"),
            DialogRef.Inline(try trails.json()),
        ]),
        columns: 1,
    }
    return (try pack_path("dialog", "garden:guide"), try guide.json())
}
```

`Dialogs.Tag` nimmt die Tag-ID für die gesamte Liste ohne `#` entgegen. `Dialogs.Entries` behält die Reihenfolge und Wiederholungen von benannten und direkt eingebetteten Dialogen bei. `DialogList.read` akzeptiert auch eine leere Liste oder ein einzelnes Ziel. `json` schreibt ein einzelnes Ziel ohne umgebende Liste. Namen und Tags ohne Namensraum erhalten `minecraft`.

`columns` hat den Standardwert 2 und muss positiv sein. `button_width` hat den Standardwert 150 und reicht von 1 bis 1024. Für `after_action` mit dem Wert `none` musst du `pause` auf false setzen. `DialogList.live` liest die ausgewählte Paketdatei anhand ihrer ID. Beim Laden der Pakete löst der Server IDs und Tags auf und prüft formatierten Text, Aktionen, Inhaltselemente und Eingabefelder.

`/reload` liest die Tags erneut ein und behält die beim Start geladenen Dialogdefinitionen bei. Nach einer Änderung an einer Dialogdatei kann `DialogList.live` die neue Fassung lesen. Die Spieler erhalten bis zum nächsten Serverstart noch die alte Fassung.

Um eine Liste mit [`dialog_show`](virtual-objects.md#pause-screen-dialogs) anzuzeigen oder über den Esc-Bildschirm zu öffnen, wandle ihr JSON mit `to_bytes(parse_snbt("{json}")!)` in NBT um. `to_bytes` liegt in `calcite.kit` und `parse_snbt` in `std.nbt`. Beide Aufrufe nehmen höchstens 64 Verschachtelungsebenen an. Eine Datei in einem Datenpaket kann mehr haben.

## Registrierbare Einträge {#what-can-be-registered}

| Registry | Schlüssel der Definition |
| --- | --- |
| `REGISTRY_BLOCK` | `template` bestimmt den als Vorlage verwendeten Vanilla-Block (Standardwert `minecraft:stone`). `shown` gibt den für Vanilla-Clients sichtbaren Ersatz an, etwa `minecraft:oak_slab[type=top]`. Weitere Schlüssel sind `hardness`, `resistance`, `sound` sowie `light` und `opacity` mit Werten von 0 bis 15. `collision` und `outline` enthalten Listen von Quadern `[x0, y0, z0, x1, y1, z1]` in Sechzehntelblöcken. `support` definiert ebenfalls mit Quadern, wo andere Blöcke darauf stehen oder daran hängen können (standardmäßig die Kollisionsform). `ignite` und `burn` bestimmen von 0 bis 255, wie leicht benachbartes Feuer den Block entzündet und verbrennt (wie die Vorlage). `weak`, `strong` und `conductor` regeln das Redstone-Signal. `analog` bestimmt, ob ein Komparator den Block ausliest (wie die Vorlage). `loot_table` legt die Beute fest. Standardmäßig gilt die Tabelle der eigenen ID `<namespace>:blocks/<path>` aus einem Datenpaket des Plugins oder der Welt, andernfalls die der Vorlage. `minecraft:empty` liefert keine Beute. `tool` legt fest, ob das passende Werkzeug nötig ist. `push` steuert das Verhalten bei Kolben über `push_pull`, `push`, `popped`, `immoveable` oder `ignore_entity`. `bounce` gibt zwischen 0 und 1 an, welcher Anteil der Fallbewegung zurückgegeben wird. Hinzu kommen `replaceable` und `random_ticks`. `solid` bestimmt, ob der Block Bewegung und Regen aufhält und für Mobs als oberster Block der Säule zählt (standardmäßig bei vorhandener `collision`). `suffocates` steuert das Ersticken bei eingeschlossenem Kopf, `burns` die Entzündung durch Lava und `map_color` die Farbnummer auf Karten (jeweils wie die Vorlage). `skylight` bestimmt, ob Himmelslicht ungehindert hindurchfällt. `occludes`, `shape_occludes` und `occlusion` steuern die Verdeckung von Licht und Nachbarblöcken. Die verdeckten Seiten sind als Bits in Richtungsreihenfolge angegeben (wie die Vorlage). `fluid` benennt die Flüssigkeit. Für `fluid_level` steht 0 für eine Quelle, 1 bis 7 für abnehmende Füllstände und 8 für fallende Flüssigkeit. Weitere Schlüssel sind `air`, `fall_damage` für den verbleibenden Anteil des Fallschadens von 0 bis 1, `landing_particles` für Staub beim Landen (standardmäßig aktiv) und `friction` für die Rutschigkeit. `passes_power` legt fest, ob der Block als `conductor` die umgebende Redstone-Leistung weiterleitet (standardmäßig aktiv). `wire` legt die Anschlussseiten fest. Verschiebe dafür 1 um die Richtung vom Redstone-Staub zum Block (0 unten, 1 oben, 2 Norden, 3 Süden, 4 Westen, 5 Osten). 64 steht für Staub einen Block höher oder tiefer. `pathfindable` regelt die Wegfindung von Mobs durch den Block. `picked` bestimmt den beim Auswählen erhaltenen Gegenstand. `absorbs` benennt geworfene Gegenstände wie `minecraft:egg`, die beim Auftreffen ohne weitere Wirkung verschwinden. `no_flow` sperrt den Fluss über dem Block entlang der Achse `x` oder `z` oder verweist mit drei Versätzen von -1 bis 1 auf den Block, dessen `no_flow` gelten soll. `plain_rail` beschränkt eine Schiene auf das Grundverhalten aller Schienen. `door` kennzeichnet für Mobs, Windladungen und Leitern eine Holztür (`wooden`), Eisentür (`iron`) oder Falltür (`trapdoor`). Dabei werden `open`, `half`, `facing` und `powered` ausgewertet. Das Plugin öffnet die Tür über den Callback `open`. `collision_for` enthält abweichende Kollisionsformen für `player`, `item` und `minecart`. Mit `scaffold` greift die Kollision wie bei einem Gerüst nur von oben und ohne Abwärtsbewegung. Schleichen erlaubt den Abstieg. `counts_as` nennt den Schlüssel in den gespeicherten Blockentitätsdaten, unter dem ein stellvertretender Blockzustand (`{id, properties}`) liegt. Dieser bestimmt Rutschigkeit, Härte, Lautstärke, Explosionswiderstand, Abbauwerkzeug, Falldämpfung, Zerstörbarkeit durch Bosse und die Wirkung auf Zaubertische. `turned`, `left_right` und `front_back` bestimmen die [Zielzustände](#blocks-that-turn) beim Drehen und Spiegeln von Strukturen. `own_shape` erlaubt dem Plugin, einzelnen Blöcken per `live_block_boxes` eigene Quader zuzuweisen (standardmäßig aus). Ist `collision` leer, bestimmen diese nur den Umriss. `weathers` nennt den Block, in den sich dieser wie Kupfer zufällig verwandelt, `age` die Verwitterungsstufe von 0 bis 3 und `waxed` das Ergebnis der Behandlung mit einer Honigwabe. Für Zustände ohne `block_entity` ist `has_block_entity` falsch. `container` bestimmt, ob Trichter, Spender und Werker gemäß der Antwort der Live-Instanz auf `container_read` Stapel hineinlegen und entnehmen können. `item` bestimmt den beim Auswählen erhaltenen Gegenstand, mit dem sich auch eine Stufe verdoppeln lässt. Standardmäßig ist es der erste eigene Gegenstand, dessen `block` dieser Block ist. Ohne passenden Gegenstand gibt es keinen. Hinzu kommen die Blockzustände. |
| `REGISTRY_ITEM` | `max_stack` ist auf 1 bis 99 begrenzt (Standardwert 64). `components` enthält die Standardkomponenten jedes Stapels. `block` bestimmt den Block, der platziert wird, wenn das Plugin die Aktion nicht selbst verarbeitet. Es gelten die Regeln seines `template`. Stufen verdoppeln sich, Treppen drehen sich, Mauern verbinden sich und Türen erhalten ihre obere Hälfte. `base` ist der für Vanilla-Clients sichtbare Gegenstand. `creative` erlaubt die Erzeugung im Kreativmodus (standardmäßig aktiv). `use_duration` legt die Nutzungsdauer in Ticks fest, mindestens 1, standardmäßig nach den Komponenten. `crafting_remainder` bestimmt den Gegenstand, der beim Herstellen, Brauen oder Verbrennen als Brennstoff übrig bleibt. `can_fit_inside_container` legt fest, ob hineinlegen in einen Behältergegenstand wie eine Shulker-Kiste erlaubt ist; standardmäßig false, wenn sein Block eine Shulker-Kiste ist, sonst true. Bei deaktiviertem `swings` bleibt der Arm ruhig. Bei deaktiviertem `breaks_blocks` kann der Spieler mit diesem Gegenstand in der Haupthand keine Blöcke abbauen. `callbacks` ist eine Liste aus `use_tick`, `finish`, `release`, `stacked_on`, `stacked_on_me` und `dispense`. |
| `REGISTRY_DATA_COMPONENT_TYPE` | Neben `codec`, `persistent` und `synced` kann `predicate` ein Gegenstandsprädikat für Befehle und Datenpakete festlegen. `id` ist sein Name in `minecraft:data_component_predicate_type`. `field` bestimmt das Feld im Datensatz des Codecs, das mit dem übergebenen Wert verglichen wird. `default` liefert den Ersatzwert für Stapel ohne diese Komponente. |
| `REGISTRY_BLOCK_ENTITY_TYPE` | `blocks` nennt die möglichen Blöcke. Hinzu kommen `ticks` und `sync`. Letzteres bestimmt, ob Änderungen an die Spieler im Chunk gesendet werden. |
| `REGISTRY_ENTITY_TYPE` | `mob` [macht ihn zu einem Mob](entities.md#mobs). `template` ist der Vanilla-Typ für Clients ohne den eigenen Typ. `width` und `height` müssen endlich und nicht negativ sein. Wie beim Vanilla-Typ `marker` ist 0 mal 0 zulässig. Hinzu kommen `eye_height`, `category`, `tracking_range` in Chunks, `update_interval` in Ticks, `fire_immune` und `summonable`. `sync_velocity` sendet Geschwindigkeitsänderungen (standardmäßig aktiv). Neben `no_gravity` gibt es `no_physics` für Bewegungen durch Blöcke unter Plugin-Steuerung. `held` gibt mit `[x, y, z]` den Haltepunkt beim Reiten relativ zu den Füßen an. `saved` speichert die Entität samt Passagieren im Chunk (standardmäßig aktiv). `solo_rider` lässt einen allein reitenden Spieler beim Verlassen des Servers sein Reittier wie ein Pferd mitnehmen, statt es im Chunk zu belassen (standardmäßig aktiv). `attached` befestigt die Entität wie ein Gemälde an einem Block. Versucht etwa ein Kolben oder Shulker, sie zu verschieben, wird stattdessen `hurt` mit `minecraft:generic_kill` aufgerufen. Explosionen ohne Blockschaden oder von einer Quelle im Wasser erreichen sie nicht (standardmäßig aus). `pickable` ermöglicht Treffer durch Pfeile, andere Geschosse, Angelhaken und Speere anhand der Trefferbox. Bei Schaden folgt `hurt` (standardmäßig aus). `ignore_rider_moves` ignoriert Positionsmeldungen des Reiters für Fahrzeuge, die jeder Client selbst bewegt, deren Position aber das Plugin bestimmt. Normalerweise protokolliert der Server Abweichungen von mehr als einem Block und korrigiert die Position. Bei aktiver Option zählt eine abweichende Position nur als Aktivität für das Inaktivitätslimit (standardmäßig aus). `pick_item` nennt den mit der mittleren Maustaste ausgewählten Gegenstand. `data` enthält eigene synchronisierte Datenfelder. |
| `REGISTRY_FLUID` | `block` ist der Flüssigkeitsblock. Seine Eigenschaft `level` steht mit 0 für eine Quelle, 1 bis 7 für abnehmende Füllstände und 8 für fallende Flüssigkeit. Ohne Block fließt die Flüssigkeit nicht. `bucket` ist der Eimer, den Spieler und Werfer füllen und leeren können. `tick_rate` bestimmt den Abstand zwischen Schritten in Ticks (Standardwert 5). `spread` gibt die Reichweite auf ebenem Boden von 1 bis 8 an (Standardwert 4). Da die Vanilla-Regeln keine Distanzen von 4 bis 6 vorsehen, ergeben diese 3. Wasser hat eine Reichweite von 7. `slope_distance` bestimmt den Suchradius für einen Weg nach unten von 1 bis 8 (Standardwert 4). `source_conversion` lässt zwei Quellen eine dritte bilden (standardmäßig aktiv). `turns_lava` enthält zwei Blockzustände, etwa `minecraft:oak_log[axis=x]`, für die Umwandlung benachbarter Lavaquellen und fließender Lava. `physics` regelt die Bewegung. `none` entspricht Luft (Standardwert), `water` erlaubt Schwimmen, Treiben und Ertrinken wie in Wasser, `lava` bremst wie flache Lava, verursacht aber keinen Brandschaden und lässt Gegenstände sinken. `translation_key` ist der Schlüssel, den der Client für den Namen übersetzt (standardmäßig der des Blocks, `block.<namespace>.<path>`). `fall_distance` bestimmt den verbleibenden Anteil der Fallstrecke nach jeder Bewegung zwischen 0 und 1 (Standardwerte 0 für `water`, 0,5 für `lava` und 1 für `none`). Andere Flüssigkeiten verdrängen diese Flüssigkeit nur, wenn das Datenpaket des Plugins ihren Block wie Wasser und Lava dem Block-Tag `minecraft:washed_away_by_fluids` zuordnet. Alle Plugins zusammen können 29 Flüssigkeiten registrieren. |
| `REGISTRY_MENU` | `slots`, `screen`. |
| `REGISTRY_PARTICLE_TYPE` | `always_show`, `codec`. |
| `REGISTRY_GAME_EVENT` | Optionales `notification` mit genau zwei Ganzzahlen, `radius` von 0 bis 128 und `frequency` von 0 bis 15. Mit diesen Einstellungen darf die vollständige ID bis zu 256 Byte lang sein. |
| `REGISTRY_SOUND_EVENT` | `range` ist die feste Hörweite. |
| `REGISTRY_RECIPE_SERIALIZER` | `codec`. |
| `REGISTRY_COMMAND_ARGUMENT_TYPE` | `codec` sowie `fallback` als Vanilla-Argumenttyp (Standardwert `brigadier:string`). |
| `REGISTRY_MOB_EFFECT` | `category` ist `beneficial`, `harmful` oder `neutral`. `color` verwendet das Format `0xRRGGBB`. Hinzu kommt `instant`. `modifiers` listet auf, was er ändert, solange er anhält, jeweils mit `attribute`, einem Vanilla-Attribut, das nur einmal vorkommen darf, `amount` als Wert je Stufe und `operation`: `add_value` (Standard), `add_multiplied_base` oder `add_multiplied_total`. Alles andere, was er bewirkt, übernimmt das Plugin. Spieler und Mobs behalten ihn beim Speichern, und `/effect` vergibt ihn über seine ID. Ein Client erfährt nur davon, wenn eine Neuzuordnung ihn enthält. |
| `REGISTRY_MAP_DECORATION_TYPE` | `asset_id` benennt die Grafik im Atlas `map_decorations` des Clients (standardmäßig die eigene ID). `show_on_item_frame` bestimmt die Sichtbarkeit auf Karten in Rahmen (standardmäßig aus). `track_count` bestimmt, ob die Markierung zum Limit von 256 Dekorationen zählt, ab dem die Karte keine weiteren Banner annimmt (standardmäßig aus). Mit [`live_map_mark`](live-instance.md#marks-on-maps) setzt du solche Markierungen auf Karten. Clients, die den Typ nicht kennen, erhalten sie nicht. |

Für fehlende Schlüssel gelten die Standardwerte. Unbekannte Schlüssel bleiben erhalten. Blöcke und Entitätstypen unterstützen außerdem `callbacks` für die vom Plugin implementierten Methoden (siehe unten). Biome, Dimensionstypen und Schadensarten behalten die übergebene Definition bei, also den Inhalt des Eintrags im Datenpaket. Gib alle Schlüssel der Vanilla-Datei an, die Clients lesen, sonst kann ein Client nicht beitreten. Der Host prüft [Verzauberungen](#enchantments) mit demselben Codec wie ein Datenpaket.

Die Schadenstypen der Plugins folgen auf die der ausgewählten Pakete. Ein Paket kann `frost:chill` in `data/minecraft/tags/damage_type/is_freezing.json` aufnehmen. Ab dem ersten Treffer gelten das Tag und die registrierte Definition. Ein Paket und ein Plugin können nicht denselben Typ definieren.

Beim Stapeln von Gegenständen und bei der Prüfung auf exakte Übereinstimmung vergleicht der Server die Datenkomponenten eines Plugins anhand ihrer gespeicherten NBT-Werte. So kann ein Plugin in einem Feld namens `color` zwischen `"red"` und `"#FF5555"` unterscheiden. In `minecraft:custom_name` gelten beide weiterhin als dieselbe Textfarbe.

Ein Block, dessen Definition `container` hat, ist für die Live-Instanz eines anderen Plugins nur erreichbar, wenn die Definition auch `container_shared: 1b` hat; ohne diesen Schlüssel ergeben jene Aufrufe `not_found` und die Instanz des Blocks wird nicht gefragt, während Trichter, Spender und Werker ihn weiterhin erreichen.

Ein Block, dessen Definition `storage: 1b` hat, lässt die Instanzen anderer Plugins über `live_storage_read` und `live_storage_move` auf seinen Ressourcenspeicher zugreifen, mit einem `StorageKind`: Gegenstand, Flüssigkeit oder Energie. Seine Instanz beantwortet `storage_read` und `storage_move`. Bei Arten, die sie nicht unterstützt, antwortet sie nichts. Ohne `storage` ergeben solche Aufrufe `not_found` und die Instanz des Blocks wird nicht gefragt. Die slotbasierte Schnittstelle `container` bleibt davon getrennt, für Trichter und Inventare. Ein Plugin auf der aufrufenden Seite kann die typisierten Speicher in [`calcite.transfer`](live-instance.md#containers-and-stacks) verwenden.

Auch die Definition eines Gegenstands kann `storage: 1b` haben. Dann können die Instanzen anderer Plugins über `live_item_storage_read` und `live_item_storage_move` lesen und ändern, was er enthält. Siehe [Live-Instanzen](live-instance.md#containers-and-stacks).

### Biome und Dimensionstypen {#biomes-and-dimension-types}

Die Welten kennen die Einträge eines Plugins in `REGISTRY_BIOME` und `REGISTRY_DIMENSION_TYPE` wie die von Vanilla. [`world_create`](worlds-and-blocks.md) nimmt einen Dimensionstyp des Plugins an. Abschnitte, Bearbeitungen, Provider für die Weltgenerierung, `/fillbiome` und `/locate biome` nehmen seine Biome an, und sie werden mit den Chunks unter ihrem Namen gespeichert.

```calx
_ = try ctx.registry_register(REGISTRY_BIOME, String("maze"), try nbt(#"{temperature: 0.8f, downfall: 0.4f, has_precipitation: 0b, effects: {water_color: 4159204}, attributes: {"minecraft:visual/fog_color": "#c8b45a"}}"#))
_ = try ctx.registry_register(REGISTRY_DIMENSION_TYPE, String("level"), try nbt(#"{min_y: 0, height: 128, logical_height: 128, has_skylight: 0b, has_ceiling: 1b, has_fixed_time: 1b, has_ender_dragon_fight: 0b, ambient_light: 0.5f, coordinate_scale: 1.0d, infiniburn: "#minecraft:infiniburn_overworld", monster_spawn_light_level: 0, monster_spawn_block_light_limit: 0, attributes: {}}"#))
```

- `min_y` und `height` müssen Vielfache von 16 sein, und die Welt muss zwischen -2032 und 2032 liegen. Sonst öffnet sich die Welt nicht.
- Die Generatoren von Vanilla setzen das Biom eines Plugins nicht ein. Das muss das Plugin selbst tun.
- Ohne das Plugin hat ein mit seinem Biom gespeicherter Chunk dort `minecraft:plains`.
- Nenne keinen davon im Tag eines Datenpakets. Die Tags werden vor diesen Einträgen geladen, der Server startet dann also nicht.

### Blöcke drehen und spiegeln {#blocks-that-turn}

Beim gedrehten oder gespiegelten Platzieren einer Struktur über `/place`, einen Konstruktionsblock, einen Verbundblock oder die Weltgenerierung passen sich die Zustände der Vanilla-Blöcke an. Das gilt auch für `blocks_transform`. Eigene Blöcke bleiben unverändert, solange du in ihrer Definition keine Zielzustände festlegst.

| Schlüssel | Transformation |
| --- | --- |
| `turned` | Eine Vierteldrehung im Uhrzeigersinn. Zwei Schritte ergeben eine halbe Drehung, drei eine Vierteldrehung gegen den Uhrzeigersinn. |
| `left_right` | Spiegelung von links nach rechts. Norden und Süden tauschen die Plätze. |
| `front_back` | Spiegelung von vorn nach hinten. Osten und Westen tauschen die Plätze. |

Jeder Schlüssel enthält ein Ganzzahl-Array mit einer Nummer pro Blockzustand in der Reihenfolge von `block_states_register`. Der erste Zustand hat die Nummer 0. Das folgende Beispiel verwendet die Blickrichtungen `north`, `east`, `south` und `west` in dieser Reihenfolge.

```
{properties: {facing: ["north", "east", "south", "west"]}, turned: [I; 1, 2, 3, 0], left_right: [I; 2, 1, 0, 3], front_back: [I; 0, 3, 2, 1]}
```

Eine falsche Listenlänge oder ungültige Zustandsnummer führt zu `bad_argument`. Enthält die Definition bereits `properties`, meldet `registry_register` den Fehler, andernfalls `block_states_register`. Ein Block ohne definierte Zustände dreht sich nicht.

## Verzauberungen {#enchantments}

Mit `registries` registrierst du beim Laden ein `Enchantment` oder übergibst die Felder des Datenpakets als NBT an `registry_register(REGISTRY_ENCHANTMENT, ...)`. Aus `effects` übernimmt der Server die Vanilla-Effekte, die er unterstützt. Wende eigene Statuseffekte in einem Plugin-Handler an. Hier vergibt das Plugin mit `events` und `world_write` außerdem bei jedem Angriffsversuch einen Erfahrungspunkt je Stufe, auch wenn das Ziel keinen Schaden nimmt.

```calx
import calcite.{AbiError, GlobalCtx, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.enchantments.{Enchantment, level_on}
import calcite.kit.{Event, Part}

@plugin(id: "runes", api: "1.42")
pub struct Runes {
    start: Start
    study: Study
}

pub struct Start {}

impl Part for Start {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        let edge = Enchantment {
            id: "runes:edge",
            title: "Edge",
            supported: ["#minecraft:swords"],
            slots: ["mainhand"],
            max_level: 3,
            exclusive: ["minecraft:sharpness"],
        }
        _ = try edge.register(ctx)
    }
}

@on("player_attack_entity")
pub fn study(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let slot = try ctx.player_selected_slot(player)
    let held = try ctx.inventory_get(try ctx.player_inventory(player), slot)
    let level = try level_on(ctx, held, "runes:edge")
    if level > 0 { try ctx.player_give_experience(player, level) }
}
```

Probiere mit einem Schwert in der Hand `/enchant @s runes:edge 2` aus. `level_on` liest aktive Stufen, `stored_in` gespeicherte Stufen und `book` erstellt ein verzaubertes Buch. `Levels.of` wählt die Komponente für ein `ItemEdit`. Bei `Levels.set` entfernt 0 die Verzauberung. Werte von 1 bis 255 setzen die Stufe ohne Prüfung der üblichen Grenzen und Konflikte. Rufe vor dem Erstellen des Stapels `Levels.put` auf.

Prüfe nach dem Laden den Gegenstandstyp mit `supports(ctx, id, edit.item_id())` ([`enchantment_supports`](api/inventory.md#enchantment_supports)) aus `calcite.enchantments`. Mit `primary: true` prüfst du, ob der Gegenstand zu den primären Gegenständen zählt. Bei einem normalen Buch (`minecraft:book`) entfällt diese Prüfung bei der Auswahl nach Stufen. `conflicts(ctx, a, b)` ([`enchantment_conflicts`](api/inventory.md#enchantment_conflicts)) prüft Ausschlüsse in beide Richtungen und erkennt auch zweimal dieselbe Verzauberung als Konflikt. Nutze `levels.conflicts(ctx, id)` für aktive oder gespeicherte Stufen. Ein unbekannter Name führt auch dann zu einem Fehler, wenn bereits ein Konflikt vorliegt.

`preview(ctx, edit, 20, 42)` ([`item_enchantment_preview`](api/inventory.md#item_enchantment_preview)) liefert für Kosten von 20 Stufen und den Startwert 42 eine unabhängige `List` von Paaren (vollständige Verzauberungs-ID, Stufe) in der Reihenfolge der Auswahl. Die Auswahl verwendet den Wert von `enchantable` auf dem Stapel und `minecraft:in_enchanting_table`. Mit `tag: ""` stehen alle Verzauberungen zur Wahl. Ein fehlendes Tag führt zu einem Fehler. Kommt nichts infrage, bleibt die Liste leer. Bei einem normalen Buch zeigt die Vorschau, welche Stufen gespeichert werden können. Prüfe vorhandene Stufen vor dem Kombinieren separat. Gegenstand, Inventar, Erfahrung und Startwert des Spielers bleiben unverändert. Die Vorschau endet vor den letzten Schritten am Verzauberungstisch. Hat der Tisch für ein normales Buch mehrere Verzauberungen ausgewählt, entfernt er eine davon nach dem Zufallsprinzip. Bleibt mindestens eine übrig, wählt er einen Hinweis aus.

Vanilla-Clients erhalten den Eintrag bei der Konfiguration. Ergänze die ID in einem Datenpaket im Tag `#minecraft:in_enchanting_table`, damit die Verzauberung am Zaubertisch angeboten wird. Verwende nach einem Neustart dieselbe ID. Eine doppelte ID in einem Paket verhindert das Laden. Beim Neuladen darf keine Verzauberung entfallen.

Eine Verzauberung kann Gegenstände, Blöcke, Entitätstypen, Geräusche und Statuseffekte von Plugins benennen, die erst später registriert werden. In der Kopie für Vanilla-Clients lässt der Server Effekte weg, die der Client nicht lesen kann. Fehlt ein Verweisziel nach dem Laden der Pakete weiterhin, warnt Calcite und überspringt den betroffenen Teil. Prüfe ab API 1.56 bei einer ungültigen Definition nach `bad_argument` den Text von `last_error`. Ältere Plugins bis zurück zu 1.0 dürfen weiter null Bytes oder ein beliebiges Compound übergeben. Calcite übernimmt die lesbaren Felder, setzt für den Rest Standardwerte ein und warnt einmal pro betroffener Definition.

Fehlt beim Start das Plugin oder Paket, behält ein bekannter Gegenstand gültige eigene Stufen im Feld `calcite:inactive_enchantments` an der Wurzel des Stapels, getrennt von `custom_data`. Sobald die Definition wieder vorliegt, stellt der normale Codec diese Stufen beim Lesen des gespeicherten Gegenstands oder bei der Rückgabe aus einem Plugin-Speicher wieder her. Das ausdrückliche Entfernen der Komponente hat Vorrang. Sonst gilt bei derselben ID die aktuelle Stufe vor der gespeicherten.

Ab API 1.56 können `ItemEdit` und `inventory_set` das Feld beim Kopieren des Stapels übernehmen. Ein neuer Stapel enthält es nicht. Bei älteren API-Versionen verbirgt Calcite das Feld beim Lesen des Inventars und in Gegenstandsfeldern von Ereignissen. Liest das Plugin einen Stapel und schreibt im selben Aufruf eine passende Änderung in denselben Platz zurück, kann Calcite die Stufen erhalten. Beim Kopieren in einen anderen Platz können sie verloren gehen. Erstelle vor dem Entfernen von Gegenstandstypen oder dem Wechsel auf einen älteren Server eine Sicherung.

## Callbacks {#callbacks}

Für jeden in `callbacks` angegebenen Callback ruft der Host das Plugin auf, das den Block oder Entitätstyp registriert hat. Der Aufruftyp lautet `callback`. Ziel ist das Handle des Registry-Eintrags dieses Typs. Die Eingabe beginnt mit dem Bit des Callbacks als `u32` im Little-Endian-Format. Darauf folgen die Daten gemäß seinem Layout.

| Callback | Zeitpunkt | Antwort |
| --- | --- | --- |
| Block `neighbor` | Nach dem Callback der Vorlage, wenn sich ein Nachbarblock ändert. | Eine Verzögerung oder keine Antwort. |
| Block `tick` | Nach dem Callback der Vorlage, wenn ein geplanter Tick für den Block ansteht. | Eine Verzögerung oder keine Antwort. |
| Block `random_tick` | Nach dem Callback der Vorlage bei einem zufälligen Tick. Standardmäßig erhalten alle Zustände zufällige Ticks, sofern der jeweilige Zustand nichts anderes vorgibt. | Eine Verzögerung oder keine Antwort. |
| Block `place` | Nach dem Callback der Vorlage beim Platzieren. | Eine Verzögerung oder keine Antwort. |
| Block `use` | Vor dem Callback der Vorlage, wenn ein Spieler den Block benutzt. | 1, wenn das Plugin die Aktion übernimmt und die Vorlage übersprungen werden soll, andernfalls keine Antwort. Hat der Aufruf den Gegenstand in der Hand verändert, endet der Klick auch ohne Antwort. |
| Block `break` | Nach dem Callback der Vorlage, wenn ein Spieler außerhalb des Kreativmodus den Block mit einem geeigneten Werkzeug abbaut und Vanilla `playerDestroy` ausführen würde. | Keine. |
| Block `remove` | Wenn ein anderer Block diesen ersetzt. | Keine. |
| Block `shape` | Nach dem Callback der Vorlage, wenn sich die Form eines benachbarten Blocks ändert. | Keine. |
| Block `inside` | Einmal pro Tick, solange die Trefferbox einer Entität in den Block hineinragt. | Keine. |
| Block `land` | Bei jeder Bewegung einer Entität, die auf dem Block steht. | Keine. |
| Block `step_on` | In jedem Tick, in dem eine Entität auf dem Block Bodenkontakt hat. | Keine. |
| Block `fall_on` | Wenn eine Entität nach einem Sturz auf dem Block landet, bevor sie oder bei einer Lore ihre Passagiere Fallschaden erleiden. | 1 verhindert den Schaden. Ohne Antwort gelten `fall_damage` bzw. die Regeln des mit `counts_as` festgelegten Blocks. Bei fallenden Blöcken und explodierenden TNT-Loren bleibt die Antwort wirkungslos. |
| Block `projectile` | Wenn ein Geschoss den Block trifft. | Keine. |
| Block `minecart` | Wenn eine Lore über den als Schiene verwendeten Block fährt. | Keine. |
| Block `neighbor_changed_entity` | Wenn sich der von einem Komparator ausgelesene Wert des Nachbarblocks ändert, etwa durch andere Stapel in einem Container. | Keine. |
| Block `before_break` | Bevor ein Spieler den Block abbaut, auch im Kreativmodus. Block und Blockentität sind noch vorhanden. | 1, damit der Block bestehen bleibt, andernfalls keine Antwort. |
| Block `pick` | Beim Auswählen des Blocks durch einen Spieler anstelle des mit `picked` festgelegten Gegenstands. | Der ausgewählte Stapel, dessen Länge als `u32` im Little-Endian-Format vorangestellt ist. Keine Antwort bedeutet kein Gegenstand. |
| Block `drops` | Anstelle der Beutetabelle vor dem Fallenlassen der Gegenstände. Beim Abbau durch einen Spieler sind Block und Blockentität noch vorhanden. | Die Stapel der Beute, jeweils mit vorangestellter Länge als `u32` im Little-Endian-Format. |
| Gegenstand `use_tick` | In jedem Tick, in dem der Spieler den Gegenstand weiter benutzt. | Keine. |
| Gegenstand `finish` | Nach Ablauf der gesamten Nutzungsdauer. | 1, wenn das Plugin die Aktion übernommen hat. Ohne Antwort wird der nach dem Aufruf noch gehaltene Gegenstand gemäß `minecraft:consumable` verbraucht, sofern es noch derselbe ist. |
| Gegenstand `release` | Wenn der Spieler die Benutzung vorzeitig beendet. | 1 bei einer ausgelösten Aktion, andernfalls keine Antwort. |
| Gegenstand `stacked_on` | Wenn ein Spieler mit diesem Gegenstand am Mauszeiger auf einen Slot klickt. Im Kreativmodus verarbeitet der Client Klicks im eigenen Inventar. | Neuer Inhalt des Slots und danach des Mauszeigers, jeweils als Stapel mit vorangestellter Länge als `u32` im Little-Endian-Format. Ohne Antwort gilt die normale Klickaktion. |
| Gegenstand `stacked_on_me` | Wenn ein Spieler auf einen Slot mit diesem Gegenstand klickt und der Stapel am Mauszeiger den Klick nicht übernommen hat. | Wie bei `stacked_on`. |
| Entität `tick` | Nach dem eigenen Tick der Entität, am Ende ihrer Verarbeitung. | Keine. |
| Entität `physics` | Nach `tick` mit Position und Bewegung der Entität. | Ein `Vec3` für die Bewegung. Jede Komponente muss endlich sein und darf höchstens 10 Blöcke betragen. Blöcke stoppen die Bewegung. Ohne Antwort bleibt die Entität stehen. |
| Entität `interact` | Vor der Standardaktion, wenn ein Spieler mit der Entität interagiert. | 1, wenn das Plugin die Aktion übernimmt und die Standardaktion entfällt, andernfalls keine Antwort. |
| Entität `collide` | Wenn sich die Entität mit einer anderen überschneidet. Keine der beiden wird weggeschoben. | Keine. |
| Entität `hurt` | Bei einem Treffer nach einem etwaigen Kampf-Provider mit Schadensart, Angreifer und Schadenshöhe. | 1 nimmt den Treffer an. 0 oder keine Antwort ignoriert ihn. Ohne diesen Callback ist der Typ daher unverwundbar. |

Eine Verzögerung ist ein `u32` im Little-Endian-Format von 1 bis 72.000 Ticks. Danach erhält der Block einen weiteren Tick, sofern sein Zustand unverändert ist. Jede andere Antwort lässt den Aufruf fehlschlagen. Ein fehlgeschlagener Aufruf bewirkt keine Änderungen.

Die Aufrufe laufen auf dem Tick-Thread in der Region des Blocks oder der Entität und belasten das Tick-Budget. Mit `block_get`, `blocks_read` und `world_top_y` kannst du Blöcke der Region lesen, mit `block_set` und `blocks_write` ändern und über [Entitätsaufrufe](entities.md#calls) auf die dortigen Entitäten zugreifen. Änderungen reihen sich hinter bereits wartenden Aufrufen ein. `use`, `before_break`, `break` und `interact` laufen während der Spieleraktion, ebenso `fall_on` beim Sturz und `drops` beim Abbau durch einen Spieler. Löst eine Entität in ihrem Tick `inside`, `land`, `step_on`, `fall_on` oder `minecart` aus, erfolgen diese Aufrufe nach den Ticks aller Entitäten ihrer Welt in deren Tick-Reihenfolge. Andere Block-Callbacks werden in der jeweiligen Welt eingereiht und am Ende des auslösenden Schritts, etwa eines geplanten Ticks oder der Verarbeitung eines Spielerpakets, in Eingangsreihenfolge ausgeführt. Daraus entstehende Aufrufe landen am Ende der Warteschlange. Nach 512 Aufrufen bricht die Kette ab. Der Server protokolliert die übersprungenen Aufrufe.

Bei einem Plugin mit der Berechtigung `live` gehen diese Aufrufe an seine [Live-Instanz](live-instance.md#what-a-change-sets-off). Sie dürfen dann `live_*`-Funktionen nutzen und belasten das Tick-Budget nicht.

Im SDK akzeptieren `@block` und `@entity` für jeden Callback ein Argument mit dem Präfix `on_`. Es benennt die aufzurufende Funktion. Das SDK ergänzt den Callback in `callbacks`.

```calx
import calcite.{BlockPlaceCall, BlockTickCall, BlockUseCall, LOG_LEVEL_INFO, RegionCtx}
import calcite.attrs.{block}

@block("lamps:lamp", template: "minecraft:redstone_lamp", on_use: "lamp_use", on_place: "lamp_place", on_tick: "lamp_tick")
pub struct Lamp {
    pub lit: bool = false
}

// A use on the lamp's top face is the plugin's; any other is the redstone lamp's.
fn lamp_use(ctx: RegionCtx, call: BlockUseCall) -> bool ! AbiError {
    if call.face != 1 {
        return false
    }
    try ctx.log(LOG_LEVEL_INFO, "lamp used at {call.x} {call.y} {call.z}")
    return true
}

// A placed lamp ticks a second later, and each tick schedules the next.
fn lamp_place(_ctx: RegionCtx, _call: BlockPlaceCall) -> u32 ! AbiError {
    return 20
}

fn lamp_tick(ctx: RegionCtx, call: BlockTickCall) -> u32 ! AbiError {
    try ctx.log(LOG_LEVEL_INFO, "lamp ticked at {call.x} {call.y} {call.z}")
    return 20
}
```

Bei Blöcken liefern `on_neighbor`, `on_tick`, `on_random_tick` und `on_place` eine Verzögerung oder 0 für keine Verzögerung. `on_use` und bei Entitäten `on_interact` geben an, ob sie die Aktion übernommen haben. `on_break` sowie bei Entitäten `on_tick` und `on_collide` liefern keinen Wert. Bei Entitäten gibt `on_physics` einen `Vec3?` zurück und `on_hurt` entscheidet, ob der Treffer zählt.

Dieses Irrlicht steigt pro Tick 0,02 Blöcke auf und ist nur durch Magie verwundbar.

```calx
import calcite.{EntityHurtCall, EntityPhysicsCall, RegionCtx, RegistryEntry, Vec3}
import calcite.attrs.{entity, plugin}

@plugin(id: "wisps", name: "Wisps", version: "0.1.0")
pub struct Wisps {
    wisp: Wisp
}

@entity("wisps:wisp", on_physics: "wisp_move", on_hurt: "wisp_hurt")
pub struct Wisp {
    pub template: String = "minecraft:interaction"
    pub width: f32 = 0.0f32
    pub height: f32 = 0.0f32
    pub eye_height: f32 = 0.0f32
    pub summonable: bool = true
    pub data: String = #"[{name: 'width', index: 8, serializer: 3, codec: 'float', default: 1.0f}, {name: 'height', index: 9, serializer: 3, codec: 'float', default: 1.0f}]"#
}

fn wisp_move(_ctx: RegionCtx, call: EntityPhysicsCall) -> Vec3? ! AbiError {
    return some(Vec3 { x: call.vx, y: 0.02, z: call.vz })
}

fn wisp_hurt(ctx: RegionCtx, call: EntityHurtCall) -> bool ! AbiError {
    return (try ctx.id_name(RegistryEntry { raw: call.damage_type })) == "minecraft:magic"
}
```

Ein eigener Block benennt seinen Blockentitätstyp in `block_entity`. Mit `ticks: 1b` für diesen Typ erhält das registrierende Plugin in jedem Tick, in dem die Blockentität verarbeitet werden darf, einen Callback in der Reihenfolge der Blockentitäten. Ziel ist das Handle des Typeintrags. Die Eingabe besteht aus `BLOCK_CALLBACK_TICK` gefolgt von `BlockTickCall`. Die Antwort muss leer sein. Verwende für die gespeicherten Daten `block_entity_nbt_read` und `block_entity_nbt_merge`. Mit `sync: 1b` (Standardwert) erhalten Clients mit passender ID-Zuordnung oder Vanilla-Darstellung des Typs sowohl die anfänglichen Chunk-Daten als auch spätere Änderungen.

## Archetypen des Schwefelwürfels {#sulfur-cube-archetypes}

Mit `calcite.sulfur` beschreibst du, wie ein Block wirkt, wenn ein Schwefelwürfel ihn verschluckt. Schreibe das JSON von `cube_file` an den zurückgegebenen Pfad im Datenpaket. `Archetype.read` nimmt JSON direkt entgegen. `Archetype.live` liest mit `live` die Datei aus dem ausgewählten Paket mit der höchsten Priorität. Fehlt sie, gibt der Aufruf `not_found` zurück.

```calx
import calcite.{AbiError, LiveCtx}
import calcite.pack_entries.{pack_path}
import calcite.sulfur.{Archetype, Items, KnockbackModifiers, SoundSettings}
import std.json.{Json}

pub fn cube_file() -> (String, Json) ! AbiError {
    let cube = Archetype {
        items: Items.Entries(["minecraft:blue_wool"]),
        buoyant: true,
        knockback_modifiers: KnockbackModifiers { horizontal_power: 0.4f32, vertical_power: 0.2f32 },
        sound_settings: SoundSettings { push_sound_impulse_threshold: 0.1f32, push_sound_cooldown: 0.5f32 },
    }
    return (try pack_path("sulfur_cube_archetype", "cubes:blue"), try cube.json())
}

pub fn floats(ctx: LiveCtx) -> bool ! AbiError {
    let cube = try Archetype.live(ctx, "cubes:blue")
    return cube.buoyant
}
```

`Items.Tag` erwartet den Namen eines Tags ohne das führende `#`. Das separate Gegenstands-Tag `#minecraft:sulfur_cube_swallowable` bestimmt, welche Gegenstände ein Würfel verschlucken kann. Auf denselben Gegenstand können mehrere Archetypen zutreffen.

`ExplosionSettings.fuse` ist eine positive Anzahl von Ticks. `SoundSettings.push_sound_cooldown` wird in Sekunden angegeben. Mit `DamageAmount` wählst du für Berührungsschaden einen festen Wert, eine Gleichverteilung, eine begrenzte Normalverteilung oder eine Trapezverteilung. `location_based_effects` bewahrt das JSON jedes Effekts und seiner optionalen Bedingung. Beim Laden des Pakets prüft der Server den Inhalt und die Registrierungsverweise.

## Schadensarten {#damage-types}

Mit `calcite.damage_types` bereitest du ein Datenpaket vor. Speichere die JSON-Daten aus `frost_file` unter dem zurückgegebenen Pfad `data/bells/damage_type/frost.json`. Sobald der Server das Paket geladen hat, kannst du `bells:frost` an `live_entity_hurt` übergeben. `message_id` ist das Suffix des Übersetzungsschlüssels für die Todesmeldung.

```calx
import calcite.{AbiError, LiveCtx}
import calcite.damage_types.{DamageEffect, DamageScaling, DamageType}
import calcite.pack_entries.{pack_path}
import std.json.{Json}

pub fn frost_file() -> (String, Json) ! AbiError {
    let frost = DamageType {
        message_id: "bells.frost",
        scaling: DamageScaling.Never,
        exhaustion: 0.25f32,
        effects: DamageEffect.Freezing,
    }
    return (try pack_path("damage_type", "bells:frost"), try frost.json())
}

pub fn frost_cost(ctx: LiveCtx) -> f32 ! AbiError {
    let frost = try DamageType.live(ctx, "bells:frost")
    return frost.exhaustion
}
```

`DamageType.read` liest JSON und `DamageType.live` die ausgewählte Datei des Datenpakets. Beide lassen die Registry unverändert. `exhaustion` muss als endlicher `f32` darstellbar sein. `DamageType.json` lässt `effects` und `death_message_type` bei ihren Standardwerten `hurt` und `default` weg. Tags für Schadensarten gehören in eigene Dateien.

## Clients {#clients}

Biome, Dimensionstypen, Verzauberungen und Schadensarten gehören zu den synchronisierten Registries. Der Server sendet sie bei der Konfiguration an jeden Client und ergänzt dabei die eigenen Einträge.

Die übrigen Registries überträgt der Server während der Konfiguration nicht. Blöcke, Gegenstände mit `base` und Entitäten mit `template` haben eine Vanilla-Darstellung. Im Befehlsbaum steht statt eines eigenen Argumenttyps dessen `fallback`. Modifizierte Clients können über die [ID-Zuordnung](raw-packets.md#registry-remapping) ihrer Verbindung eigene IDs verwenden.

### Blöcke auf Vanilla-Clients {#blocks-on-vanilla-clients}

Für jeden eigenen Blockzustand sendet der Server einen Vanilla-Zustand. Maßgeblich ist `shown` oder standardmäßig der Zustand der Vorlage mit denselben Werten für gemeinsame Eigenschaften. Lässt `shown` eine Eigenschaft aus, die der angezeigte Block besitzt, übernimmt er den Wert des eigenen Zustands. Eine eigene Blockentität wird nur dann übertragen, wenn alle zugehörigen Blöcke mit demselben Vanilla-Blockentitätstyp dargestellt werden. Der Server sendet sie dann als diesen Typ.

Haben Eigenschaften denselben Namen wie bei der Vorlage, verhält sich jeder Zustand wie der entsprechende Zustand der Vorlage. Ein Block mit der Vorlage `minecraft:redstone_lamp` und der Eigenschaft `lit` leuchtet eingeschaltet mit Stärke 15. Bei `minecraft:oak_door` und den Eigenschaften der Tür übernimmt er in jedem Zustand die passende Türform. Kennt die Vorlage einen Wert nicht, gilt ihr Standardwert. Schlüssel aus der eigenen Definition haben Vorrang.

Ein Vanilla-Client berechnet manche Eigenschaften und Aktionen im Voraus. Dazu gehören Kollisionsform, Umriss, Licht, Lichtundurchlässigkeit, Flüssigkeit, Ersetzbarkeit, Härte und das Verhalten bei Benutzung. Weicht ein Blockzustand in einem dieser Punkte von seiner Darstellung ab, lehnt der Server ihn ohne `modded_clients` ab. Sonst würden Client und Server Kollisionen, Beleuchtung, Abbau oder Benutzung unterschiedlich behandeln. Ein Block mit `use`-Callback darf nicht als Block erscheinen, dessen Benutzung der Client vorhersagt, etwa als Truhe oder Tür. Übernimmt der Block das Benutzungsverhalten der Vorlage, benötigt er alle ihre Eigenschaften mit denselben Werten in derselben Reihenfolge. Unzulässig sind auch Darstellungen, deren Form der Client je nach Standort oder Belastung verschiebt, etwa Blumen, Bambus, Gerüste oder Pulverschnee. Der Server verschiebt die Form eigener Blöcke nicht. Sounds, Redstone-Signale, Explosionswiderstand und zufällige Ticks berechnet der Client nicht voraus. Sie dürfen abweichen. Ein ungültiger Vanilla-Blockzustand in `shown` wird auch mit `modded_clients` abgelehnt.

Block-Tags und Statistiken für Vanilla-Clients enthalten keine eigenen Blöcke. Bei einer eigenen Blockzuordnung erhält die Verbindung stattdessen die zugeordneten IDs. Ordnet ein Plugin Blöcke serverweit neu zu, gilt das für alle Verbindungen. Die Welt speichert eigene Blöcke anhand ihrer ID. Ohne das Plugin liest der Server sie als Luft.

Setze `display` in der Block- oder Entitätsdefinition auf die ID eines Gegenstandsmodells, etwa `lamps:lamp`. Verwende bei `@block` das Argument `display: "lamps:lamp"` und bei `@entity` ein Feld `display` sowie ein `template`. Nimm `assets/lamps/items/lamp.json` in das Ressourcenpaket des Plugins auf. Nur Vanilla-Clients, die das angebotene Paket erfolgreich geladen haben, sehen die zusätzliche Gegenstandsanzeige. Sie erscheint mittig auf dem Block oder folgt der Entität. Für Kollisionen und Trefferboxen bleibt die Vorlage maßgeblich. Die Anzeige wird nicht gespeichert und erlaubt keine Interaktion.

### Gegenstände auf Vanilla-Clients {#items-on-vanilla-clients}

Als `base` dient ein beliebiger Vanilla-Gegenstand außer Luft. Jeder Client erhält einen Stapel des Basisgegenstands. Dabei überschreiben die Komponenten des eigenen Gegenstands die entsprechenden Komponenten der Basis. In `custom_data` steht unter `"calcite:item"` die ID des eigenen Gegenstands. So behält der Stapel Namen, Stapelgröße und weitere Komponenten des eigenen Gegenstands, sieht aber wie die Basis aus. Ohne eigenes `item_name` erhält der Gegenstand seinen Namen über den Übersetzungsschlüssel `item.<namespace>.<path>` aus einem Ressourcenpaket. Fehlt die Übersetzung, wird der Pfad mit großem Anfangsbuchstaben verwendet. Aus `lamps:lamp` wird `Lamp`. Rezepte, das Rezeptbuch und Komponenten mit Gegenstandslisten wie `repairable` nennen stattdessen den Basisgegenstand. In Gegenstands-Tags fehlt der eigene Gegenstand. Seine Statistiken werden nicht übertragen.

**Kompatible Änderungen.** Mit `reconfigure` kann dasselbe Plugin den Gegenstand in `on_load` erneut deklarieren und dabei `swings` und `breaks_blocks` ändern. Es kann auch die folgenden Standardkomponenten aus `minecraft` hinzufügen, ändern oder entfernen (`custom_name`, `item_name`, `lore`, `rarity`, `item_model`, `custom_model_data`, `dyed_color`, `enchantment_glint_override`, `tooltip_display`, `tooltip_style`, `tool`, `weapon`) und die Dauer von `use_cooldown` ändern. Die Abklingzeitgruppe bleibt gleich. Alle anderen Felder müssen übereinstimmen, einschließlich Basis, Stapelgrenze, Callbacks und Plugin-Daten.

Bestehende Stapel verwenden die neuen Standardwerte, außer wenn der Stapel selbst eine Komponente überschreibt oder entfernt. Eine Änderung an `item_model` aktualisiert beispielsweise den Zauberstab in der Hand eines Spielers. Ein Stab mit eigenem Modell bleibt unverändert. Bei ungültigen Standardwerten oder einem fehlgeschlagenen Wechsel der Arbeitsthreads bleibt die alte Definition erhalten.

**Einen Gegenstand ersetzen.** Setze bei `reconfigure` in der neuen Definition `ItemType.reloadable` auf `true` oder gib `reloadable:1b` an. Verwende dasselbe Plugin und denselben Namen. Beide Definitionen müssen auf einem Vanilla-Gegenstand basieren. Du kannst die Basis, Stapelgröße, Komponenten und Callbacks ändern, ohne dass sich die numerische ID ändert. Setze `max_stack` bei Gegenständen mit Haltbarkeit auf 1. Senkst du die Grenze, bleiben größere Stapel bis zum Aufteilen erhalten. Deklariere Gegenstände vor ihren Rezepten.

**Einen Gegenstand stilllegen.** Lass den neu ladbaren Gegenstand beim Neuladen weg oder gib nur `{retired:1b}` an. Name und ID bleiben reserviert. Alte Stapel werden als Barrieren angezeigt. Der Gegenstand hat keine Callbacks mehr und wird bei Abfragen der Registry nicht mehr gefunden. Rufe bei jedem Serverstart `calcite.item_types.retire_item(ctx, name)` auf, solange der Gegenstand noch in Spielständen vorkommt. Um die Stapel wiederherzustellen, deklariere den ursprünglichen Namen erneut mit `reloadable:1b`.

Ohne `base` lehnt der Server den Gegenstand ab, sofern das Plugin nicht die Berechtigung `modded_clients` besitzt. Nur ein Client mit einer Mod, die den Gegenstand hinzufügt, kann ihn darstellen.

Ist der Gegenstand durch seine `components` als `enchantable` gekennzeichnet, akzeptiert er die Verzauberungen seiner `base`. Das gilt am Zaubertisch und Amboss, bei `/enchant` und als Beute. Mit `base: "minecraft:mace"` und `enchantable: {value: 15}` ist etwa `minecraft:density` möglich, `minecraft:sharpness` dagegen nicht. Ändert ein Datenpaket die zulässigen Verzauberungen der Basis, gilt das auch für den eigenen Gegenstand. Ohne `enchantable` übernimmt er keine Verzauberungen von der Basis, etwa bei einem Menüknopf in Schwertform. Nennt `supported_items` einer Verzauberung den Gegenstand direkt oder über einen Tag, ist sie unabhängig von seiner Basis zulässig. Nur ein echter `minecraft:mace` kann jedoch einen Schmetterangriff ausführen. Dichte verstärkt diesen Angriff und bleibt bei einem bloß als Streitkolben dargestellten Gegenstand wirkungslos. Schwungkraft wirkt nur bei Gegenständen mit dem Tag `minecraft:swords`, da nur diese einen Rundumschlag ausführen.

Ein Gegenstand mit `max_damage` und dem Wert 1 für `max_stack` beginnt wie in Vanilla mit `damage` 0, sofern `components` keinen anderen Wert festlegt. Er kann sich abnutzen und zerbrechen. Zwei Exemplare lassen sich am Amboss, am Schleifstein oder im Handwerksfeld kombinieren. Haltbarkeit und Reparatur funktionieren ebenfalls. Die eigenen `components` bestimmen den Verschleiß unabhängig von der Basis. Mit `weapon` nutzt sich der Gegenstand bei jedem Treffer ab. Setze `unbreakable: {}`, um Verschleiß zu verhindern.

Ein Werfer wirft den eigenen Gegenstand als solchen aus, unabhängig vom Verhalten seiner `base`. Das lässt sich mit `dispense_behavior` in den `components` ändern.

Fehlt der unter `bucket` angegebene Gegenstand oder wurde er stillgelegt, lassen Spieler und Werfer die Flüssigkeitsquelle unangetastet. Sobald der Gegenstand wieder verfügbar ist, können Spieler bereits gefüllte Eimer wieder ausleeren.

Im Kreativmodus darf der Client wie in Vanilla `custom_data` schreiben. Spieler können deshalb einen Stapel eines eigenen Gegenstands erzeugen, indem sie den Basisstapel mit der entsprechenden Markierung versehen. Der Server wandelt ihn in den eigenen Gegenstand um. Die eigenen Komponenten des Plugins fehlen dabei, denn der Client erhält sie nie. Setze `creative` auf false (Standardwert true), um diese Art der Erzeugung zu verhindern. Der Server ignoriert dann den Versuch, einen Kreativslot damit zu füllen. Im Kreativmodus lassen sich weder solche Stapel noch Stapel, die sie enthalten, verschieben oder entfernen. Der Server sendet dem Client den Slot erneut.

Der Schlüssel `"calcite:item"` in `custom_data` ist dem Server vorbehalten. `registry_register` lehnt Gegenstandsdefinitionen ab, deren Komponenten ihn setzen. Auch `item_make` weist solche Komponenten zurück.

## Muster und Gemälde {#patterns-and-paintings}

Mit `calcite.artwork` bereitest du Einträge für ein Datenpaket vor. Schreibe das JSON aus `gallery_file` vor dem Packen nach `data/gallery/painting_variant/dawn.json`. Liefere die Textur in einem Ressourcenpaket mit. Gemälde sind 1 bis 16 Blöcke breit und hoch. Titel und Urheber sind optional.

```calx
import calcite.{AbiError, LiveCtx}
import calcite.artwork.{PaintingVariant}
import calcite.pack_entries.{pack_path}
import std.json.{Json}

pub fn gallery_file() -> (String, Json) ! AbiError {
    let picture = PaintingVariant {
        asset_id: "gallery:dawn",
        width: 3,
        height: 2,
        title: some(Json.Str("Dawn")),
    }
    return (try pack_path("painting_variant", "gallery:dawn"), try picture.json())
}

pub fn gallery_title(ctx: LiveCtx) -> Json? ! AbiError {
    let picture = try PaintingVariant.live(ctx, "gallery:dawn")
    return picture.title
}
```

| Ordner im Datenpaket | JSON erstellen | JSON lesen | Mit `live` lesen |
| --- | --- | --- | --- |
| `trim_pattern` | `TrimPattern.json` | `TrimPattern.read` | `TrimPattern.live` |
| `trim_material` | `TrimMaterial.json` | `TrimMaterial.read` | `TrimMaterial.live` |
| `banner_pattern` | `BannerPattern.json` | `BannerPattern.read` | `BannerPattern.live` |
| `decorated_pot_pattern` | `DecoratedPotPattern.json` | `DecoratedPotPattern.read` | `DecoratedPotPattern.live` |
| `painting_variant` | `PaintingVariant.json` | `PaintingVariant.read` | `PaintingVariant.live` |

Die Live-Aufrufe lesen die Datei aus dem ausgewählten Paket mit der höchsten Priorität. Fehlt sie, geben sie `not_found` zurück. Beschreibungen von Rüstungsbesätzen, Bildtitel und Urheber behalten ihre Textformatierung. Fehlt `decal`, gilt der Wert false.

Für ein `ItemEdit` unterstützen `ArmorTrim.set` und `ArmorTrim.read` sowohl benannte als auch direkt eingebettete Einträge. Dasselbe gilt für `set_banner_layers` und `banner_layers`. Eingebettete Beschreibungen von Rüstungsbesätzen verwenden `Tag`. Verwende `TrimMaterialRef.set` für eine Schmiedezutat. `set_painting` und `set_pottery_pattern` erwarten Registrierungsschlüssel. Mit `build` prüfst du die Verweise.

### Platzierte Banner und verzierte Krüge {#placed-banners-and-decorated-pots}

Lies geladene Blöcke in deiner Region oder verwende `whole_world` im Serverkontext. Lies den Block, bevor du Änderungen daran einreihst. `PlacedBanner.read` ermittelt die Grundfarbe aus dem Blockzustand und erhält die Formatierung des Namens und die Reihenfolge der Muster. `DecoratedPot.read` erfasst den Inhalt, ohne den Krug zu öffnen. Beide lesen gespeicherte Daten mit `decode(ctx, state, bytes)`.

Die Seiten `back`, `left`, `right` und `front` richten sich nach der Blickrichtung des Krugs. Jede Seite kann eine `ItemEdit`-Vorlage enthalten. Eine fehlende Angabe bleibt von einem ausdrücklich gesetzten Ziegel unterscheidbar. Mit `pot_decorations(ctx, item)` liest du dieselben Seiten eines Gegenstands. Die Verzierungen behalten inaktive Verzauberungen. Sowohl die Vorlagen der Seiten als auch der Stapel im Krug behalten gespeicherte Stückzahlen von 1 bis 99 bei, selbst wenn die aktuelle Stapelgrenze niedriger ist. Prüfe jeden Stapel vor dem Schreiben mit `build(ctx)`.

`PotContents.Empty` steht für einen leeren Krug, `PotContents.Item` für einen gespeicherten Stapel und `PotContents.Loot` für eine noch nicht ausgewertete Beutetabelle mit ihrem Startwert. Ein numerischer Wert für `LootTableSeed` wird abgerundet. Fehlt er, gilt 0. Ohne `LootTable` wird der Startwert ignoriert.

```calx
import calcite.{AbiError, BlockPos, RegionCtx, World}
import calcite.artwork.{DecoratedPot, PlacedBanner}

pub fn describe_pair(ctx: RegionCtx, world: World, flag: BlockPos, vase: BlockPos) -> String ! AbiError {
    let banner = try PlacedBanner.read(ctx, world, flag)
    let pot = try DecoratedPot.read(ctx, world, vase)
    let front = if let side = pot.decorations.front { side.item_id() } else { "-" }
    return "{banner.base_color} {banner.layers.len()} {front}"
}
```

## Rezepte {#recipes}

Mit `recipe_register(name, definition)` fügst du beim Laden des Plugins ein Rezept hinzu. `definition` enthält JSON-Text im Format eines Datenpaketrezepts mit vollständigem `type`. Dafür brauchst du `registries`.

Ab API 1.107 kann ein Feld in geformten und ungeformten Rezepten ein Tag wie `"#minecraft:planks"` enthalten. Verwende es allein. Listen und Komponentenprüfungen erwarten weiterhin Gegenstands-IDs. Beim Aufbau der Rezepttabelle löst der Server Tags anhand der ausgewählten Pakete auf. Fehlt ein Tag oder ist es leer, überspringt der Server das ganze Rezept und vermerkt das im Protokoll. Ein Tag kann auch Gegenstände von Plugins enthalten. Nach erneutem Laden der Pakete kann sich die Auswahl ändern oder das Rezept wieder verfügbar sein.

Ein Plugin, das Rezepte mit Clients mit Mods abgleicht, kann `recipe_stream` aufrufen, sobald die Rezepttabelle bereit ist. Übergib die IDs der Serializer, die der Client gemeldet hat. Die Funktion kodiert die aktiven Rezepte samt passender Plugin-Deklarationen mit den Netzwerk-Codecs von Vanilla. Wann und auf welchem Kanal die Bytes gesendet werden, entscheidet das Plugin. Verwende `recipe_holders_stream` für Nutzdaten mit den Rezepteinträgen von Vanilla.

Registriere das eigene Rezept mit seinem Beispiel `calcite:example` über `recipe_register`, nachdem du den Crafting-Serializer registriert hast. Von Rezepten mit eigenem Serializer aus Datenpaketen bleibt nur der Typ erhalten. Gib ihre Beispiele deshalb über diese API an.

Rezepte mit eigenem Crafting-Serializer können im JSON ein festes Beispiel enthalten: `"calcite:example": {"type":"minecraft:crafting_shapeless","ingredients":["minecraft:feather"],"result":{"id":"minecraft:diamond"}}`. Das äußere `type` nennt weiterhin den Serializer des Plugins, der mit `crafting: 1b` registriert ist. Der Server verwendet weiter dessen Live-Matcher. Beim Abgleich prüft er das Beispiel und sendet es unter der ursprünglichen Rezept-ID mit dem normalen geformten oder formlosen Serializer. Du musst selbst dafür sorgen, dass das Beispiel zu dem passt, was der Provider herstellt. Fehlende oder ungültige Beispiele werden ausgelassen, ebenso Zutaten mit Komponentenbedingungen, da der normale Client-Codec sie nicht abbilden kann. Rezepte mit `player_only` sind enthalten, denn Spieler können sie herstellen.

```calx
import calcite.{AbiError, GlobalCtx}
import calcite.attrs.{plugin}
import calcite.kit.{Part}

@plugin(id: "forge", name: "Forge", version: "0.1.0")
pub struct Forge {
    recipes: Recipes
}

pub struct Recipes {}

impl Part for Recipes {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        // Eight sticks around a coal block make 16 torches. Only players can craft it.
        try ctx.recipe_register(String("torches"), String(#"
            {
              "type": "minecraft:crafting_shaped",
              "pattern": ["///", "/C/", "///"],
              "key": { "/": "minecraft:stick", "C": "minecraft:coal_block" },
              "result": { "id": "minecraft:torch", "count": 16 },
              "player_only": true
            }
        "#))
        try ctx.recipe_register(String("glass_pane"), String(#"
            {
              "type": "minecraft:stonecutting",
              "ingredient": "minecraft:glass",
              "result": { "id": "minecraft:glass_pane", "count": 2 }
            }
        "#))
    }
}
```

| Typ | Hinweise |
| --- | --- |
| `crafting_shaped`, `crafting_shapeless` | Eine Zutat kann die Form `{"item": ..., "components": {...}}` haben. Alle aufgeführten Komponenten müssen vollständig übereinstimmen. Solche Rezepte erscheinen nicht im Rezeptbuch. |
| `crafting_transmute` | Kopiert die Komponenten des Gegenstands `input` auf ein einzelnes `result`. Für `material_count` sind Werte von 1 bis 8 zulässig. |
| `smelting`, `blasting`, `smoking`, `campfire_cooking` | Eine Zutat (`ingredient`) und eine Garzeit (`cookingtime`) von 1 bis 32.767 Ticks. |
| `brewing` | `input`, `reagent` und ein `output` pro Flasche. Ein Beispiel findest du unter [`"brew"`](events.md#world). |
| `stonecutting` | Eine einzelne Zutat (`ingredient`). |
| `smithing_transform` | `base` sowie optional `template` und `addition`. |
| `smithing_trim` | Verwendet `pattern` anstelle von `result`. Fehlt dem Server das Muster, überspringt er das Rezept. |

Jeder Typ beginnt mit `minecraft:`. Bei Handwerksrezepten beschränkt `"player_only": true` die Herstellung auf Spieler. Werker überspringen diese Rezepte. Soll das Ergebnis vom jeweiligen Spieler abhängen, prüfe dies in [`"craft_item"`](events.md#blocks-items-and-inventories). Außerhalb des Handwerksfelds sind nur Vanilla-Gegenstände als Zutaten zulässig. Ein eigener Gegenstand kann das Ergebnis sein, wenn er bereits registriert ist und eine `base` besitzt.

Verwende `GridIngredient` und `IngredientPart` aus `calcite.ingredients` für einen Wert in `key` bei geformten Rezepten oder einen Eintrag in `ingredients`. Rufe `.json()` auf `GridIngredient.Item("flint")` oder `GridIngredient.Choices(set)` auf. Als Menge dient ein nicht leeres `RegistrySet` mit Gegenständen oder ein Gegenstands-Tag aus `RegistrySet.tag`. Luft führt zu `bad_argument`. Auf einem Server vor API 1.107 gilt das auch für ein Tag.

Mit `Json` aus `std.json` verlangt `try GridIngredient.Matching("book", [IngredientPart.CustomName(Json.Str("Notes"))]).json()` ein Buch mit dem Namen Notes. Weitere Prüfungen sind `ItemName`, `Lore`, `ItemModel`, `CustomModelData`, `PotionContents` und `PotionDurationScale`. Gib jede höchstens einmal an. Der wirksame Wert jeder genannten Komponente muss übereinstimmen, einschließlich der Standardwerte. Zusätzliche Komponenten sind erlaubt. `recipe_register` prüft das vollständige Rezept.

`calcite.recipes` bietet vier optionale Hilfstypen. Bei jedem liefert `.json()` einen `Json`-Wert. Rufe `.register(ctx)` beim Laden auf, um das Rezept über `recipe_register` zu registrieren.

```calx
import calcite.{AbiError, GlobalCtx}
import calcite.recipes.{Cooker, CookingCategory, CookingRecipe, RecipeResult}

pub fn register_kiln(ctx: GlobalCtx) ! AbiError {
    let kiln = CookingRecipe {
        name: "blue_glass",
        cooker: Cooker.Furnace,
        input: ["lapis_lazuli"],
        result: RecipeResult { item: "blue_stained_glass", count: 2 },
        ticks: 100,
        experience: 0.25f32,
        category: CookingCategory.Blocks,
        group: "colored_glass",
    }
    try kiln.register(ctx)
}
```

`CookingRecipe` verwendet einen `Cooker` (`Furnace`, `BlastFurnace`, `Smoker` oder `Campfire`). Setze `ticks` auf 1 bis 32.767 und `experience` auf 0 bis 32.767. Beim Lagerfeuer muss der Erfahrungswert null sein.

Verwende `CraftingRecipe` mit `CraftingGrid.Shaped(rows, keys)`, `Shapeless(ingredients)` oder `Transmute(input, material, count)`. Bei geformten und ungeformten Rezepten kann `GridIngredient` ein Gegenstands-Tag oder Komponenten prüfen.

Verwende `StonecuttingRecipe` für die Steinsäge. `SmithingRecipe` nimmt `SmithingResult.Transform(RecipeResult)` oder `SmithingResult.Trim(pattern)` an. Für Rüstungsbesätze brauchst du alle drei Zutatengruppen, `template`, `base` und `addition`. Beim Garen, Steinsägen, Schmieden und Umwandeln muss jede Zutatenliste mindestens einen normalen Gegenstandsnamen aus Minecraft enthalten. Tags sind hier unzulässig.

`RecipeResult` enthält `item`, `count` und optional `components` mit Werten vom Typ `IngredientPart`. Der Server prüft weiterhin Registereinträge, Eigentümerschaft, Stapelgrenzen, Muster und Größe des Rezepts. Bei `Transmute` ist `count` die Anzahl der Materialfelder, 1 bis 8. Das Ergebnis braucht die Anzahl 1 und keine Komponenten, und Eingabe, Material und Ergebnis dürfen keinen Gegenstand gemeinsam haben. Auch `SmithingResult.Transform` braucht die Anzahl 1. Eine Liste darf denselben Gegenstand nicht zweimal nennen.

Ein gleichnamiges Datenpaketrezept hat Vorrang. Standardmäßig muss das Plugin beim Neuladen dieselben Rezepte anmelden.

Mit `plugin-reload-registry-policy=reconfigure` gibst du in `on_load` die vollständige Liste an. Behalte den Namen bei, um ein Rezept zu ändern, wähle für ein neues Rezept einen neuen Namen oder lass ein Rezept weg, um es zu entfernen. Bei erfolgreichem Neuladen bleibt die Reihenfolge der Plugins erhalten. Der Server aktualisiert die Rezeptbücher und die Vorschau in geöffneten Herstellungsfenstern. Lehnt er das Neuladen ab, gelten die bisherigen Rezepte weiter.

Der Aufruf liefert `bad_argument` bei einer unlesbaren oder über 8.192 Byte großen Definition sowie bei einem Namen mit mehr als 256 Byte oder einem fremden Namensraum. Ein bereits vergebener Name führt zu `conflict`. Bei mehr als 256 Rezepten für ein Plugin oder insgesamt mehr als 1.024 Rezepten folgt `budget_exceeded`. Nach dem Laden erhältst du `wrong_phase`.

## Vanilla-Rezepte ändern {#changing-vanilla-recipes}

Das [Datenpaket](#in-a-data-pack) eines Plugins kann Vanilla-Rezepte ganz ohne Code ändern oder entfernen. Um eines zu ändern, liefere eine Datei unter demselben Pfad mit. So ersetzt `data/minecraft/recipe/torch.json` das Rezept der Fackel, und Spieler schalten es weiterhin wie gewohnt frei.

Um eines zu entfernen, ergänze die `pack.mcmeta` neben `data/` um einen `filter`. Blende auch den Fortschritt aus, der das Rezept freischaltet. Er nennt das Rezept, und der Server startet nicht, wenn ein Fortschritt ein fehlendes Rezept nennt.

```json
{
  "pack": {"description": "No torches", "min_format": 129, "max_format": 129},
  "calcite": {"below_world": true},
  "filter": {
    "block": [
      {"namespace": "^minecraft$", "path": "^recipe/torch\\.json$"},
      {"namespace": "^minecraft$", "path": "^advancement/recipes/decorations/torch\\.json$"}
    ]
  }
}
```

`namespace` und `path` sind reguläre Ausdrücke, die auf jeden Teil des Textes passen können. `^` und `$` verhindern daher, dass sie andere Dateien ausblenden. Der Filter blendet passende Dateien in allen Paketen aus, die vor dem des Plugins laden. Mit `below_world` laden die Pakete der Welt danach, sodass ein Serverbetreiber das Rezept mit einem Datenpaket zurückholen kann. Der Server liest `pack.mcmeta` nur, wenn das Plugin einen Ordner `data/` hat.

## Beutetabellen {#loot-tables}

`loot_table_add(table, definition, flags)` fügt einer Beutetabelle beim Laden des Plugins Pools hinzu. Die Tabelle kann aus Vanilla, einem Datenpaket oder dem Plugin selbst stammen. Der Aufruf benötigt `registries` und API 1.157.

`definition` ist JSON-Text, der nur `pools` enthält, geschrieben wie in der Tabelle eines Datenpakets. Die Pools werden nach denen der Tabelle ausgewertet, in der Ladereihenfolge der Plugins. Der Server fügt sie beim Laden der Datenpakete ein, also beim Start und bei jedem `/reload`. Beim Auswerten der Tabelle läuft daher kein Plugin-Code.

```calx
import calcite.{AbiError, GlobalCtx}
import calcite.attrs.{plugin}
import calcite.kit.{Part}

@plugin(id: "tags", name: "Tags", version: "0.1.0")
pub struct Tags {
    loot: Loot
}

pub struct Loot {}

impl Part for Loot {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        // One dungeon chest in ten gets an extra name tag.
        try ctx.loot_table_add(String("minecraft:chests/simple_dungeon"), String(#"
            {
              "pools": [{
                "rolls": 1,
                "condition": { "type": "minecraft:random_chance", "chance": 0.1 },
                "entries": [{ "type": "minecraft:item", "name": "minecraft:name_tag" }]
              }]
            }
        "#), 0)
    }
}
```

Mit `flags` 0 bleibt eine Tabelle aus einem Datenpaket der Welt so, wie das Paket sie vorgibt. Übergib `LOOT_ADD_DATA_PACKS`, um die Pools auch dort hinzuzufügen.

Kann der Server eine Ergänzung nicht verwenden, lässt er sie weg und protokolliert den Grund mit dem Namen des Plugins: Die Tabelle fehlt, die Pools sind nicht lesbar oder sie verweisen auf etwas, das es nicht gibt. Würden die Pools eines Plugins das Laden der Datenpakete verhindern, etwa durch eine Tabelle, die sich selbst enthält, entfallen alle Ergänzungen dieses Plugins.

Standardmäßig muss das Plugin beim Neuladen dieselben Ergänzungen in derselben Reihenfolge anmelden. Mit `plugin-reload-registry-policy=reconfigure` ersetzt die neue Liste die alte, und die Tabellen ändern sich beim nächsten `/reload`.

Ein Server mit Ergänzungen nutzt den Startcache nicht und startet deshalb langsamer. Eine lange Kette von Tabellen, die jeweils die nächste mehrfach nennen, kann das Laden stark verlangsamen. Pools, mit denen die Tabelle über 512 Ebenen tief würde, werden ausgelassen. Nach dem nächsten `/reload` sind die Pools eines deaktivierten Plugins weg.

Der Aufruf liefert `bad_argument`, wenn die Tabelle keine ID oder über 256 Byte lang ist, wenn die Definition über 8192 Byte groß ist oder etwas anderes als eine nicht leere Liste `pools` enthält, und bei anderen Flags. Bei mehr als 256 Ergänzungen für ein Plugin oder insgesamt mehr als 1024 folgt `budget_exceeded`. Nach dem Laden erhältst du `wrong_phase`.

## Instrumente und Jukebox-Titel {#instruments-and-jukebox-songs}

Mit `calcite.sounds` erstellst du JSON für ein Datenpaket. Speichere das Ergebnis von `song_file()` vor dem Packen als `data/bells/jukebox_song/chime.json`. Für ein Instrument übergibst du ein `Instrument<Json>` an `Instrument.json` und verwendest `data/bells/instrument/chime.json`. Zeiten sind in Sekunden angegeben. Mit `registries` registriert `register_sound` beim Laden ein Klangereignis.

```calx
import calcite.{AbiError, LiveCtx}
import calcite.sounds.{JukeboxSong, SoundEvent}
import std.json.{Json}

pub fn song_file() -> Json ! AbiError {
    let song = JukeboxSong {
        sound_event: SoundEvent.Named("minecraft:block.note_block.pling"),
        description: Json.Str("Bell"),
        length_in_seconds: 1.5f32,
        comparator_output: 3,
    }
    return try song.json()
}

pub fn signal(ctx: LiveCtx) -> i32 ! AbiError {
    let song = try JukeboxSong.live(ctx, "bells:chime")
    return song.comparator_output
}
```

Mit `live` lesen `JukeboxSong.live` und `Instrument.live` die Datei aus dem ausgewählten Paket mit der höchsten Priorität, das sie enthält. Fehlt sie, erhältst du `not_found`. Vorhandenes JSON liest du mit `JukeboxSong.read` oder `Instrument.read`. Bei einem `ItemEdit` setzt `set_song` den Schlüssel des Titels und `song_of` liest den wirksamen Schlüssel. `InstrumentRef.set` und `InstrumentRef.read` unterstützen auch ein direkt im Gegenstand definiertes `Instrument<Tag>`. Beim Erstellen des Gegenstands werden die Verweise geprüft.

## Geräuschgruppen für Blöcke {#block-sound-sets}

Ein `BlockSoundSet` kann eigene Geräusche für das Abbauen, Betreten, Platzieren und Anschlagen eines Blocks sowie für die Landung darauf festlegen. Jedes Geräusch ist optional und kann als benanntes oder direkt definiertes `SoundEvent` angegeben werden. `volume` (0,00001 bis 10) und `pitch` (0,00001 bis 2) haben beide den Standardwert 1.

```calx
import calcite.{AbiError, LiveCtx}
import calcite.sounds.{BlockSoundSet, SoundEvent}
import std.json.{Json}

pub fn softer_amethyst(ctx: LiveCtx) -> Json ! AbiError {
    var sounds = try BlockSoundSet.live(ctx, "minecraft:amethyst_block")
    sounds.volume = 0.75f32
    sounds.step_sound = some(SoundEvent.Named("minecraft:block.note_block.pling"))
    sounds.place_sound = some(SoundEvent.Inline("minecraft:block.glass.place", some(12.0f32)))
    return try sounds.json()
}
```

Mit `live` liest `BlockSoundSet.live` die Datei mit der höchsten Priorität für einen Schlüssel. Fehlt sie, lautet der Fehler `not_found`. Bereits vorliegendes JSON liest `BlockSoundSet.read`. Speichere die Ausgabe dieses Beispiels als `data/minecraft/block_sound_set/amethyst_block.json` in einem Datenpaket. Das Bearbeiten der Definition verändert die laufende Welt nicht. Aus dem Dateischlüssel geht nicht hervor, welche Geräuschgruppe ein Blockzustand verwendet.

## In einem Datenpaket {#in-a-data-pack}

Dateien im Ordner `data/` eines Plugins und in anderen Datenpaketen können dessen Blöcke, Gegenstände, Komponenten, Flüssigkeiten und Entitätstypen anhand ihrer IDs verwenden. Dies gilt für Rezepte, Tags, Beutetabellen, Fortschritte, Verzauberungen und Blocktransformationen.

Das Datenpaket eines Plugins lädt nach den Paketen der Welt und hat damit Vorrang. Sollen die Pakete der Welt die mitgelieferten Inhalte wie bei einer Fabric-Mod ändern oder entfernen können, lege eine `pack.mcmeta` neben `data/` ab, entweder in `plugins/<id>/` oder auf der obersten Ebene des `.calcite`-Pakets. Ergänze neben `pack` den Eintrag `"calcite": {"below_world": true}`. Das Paket lädt dann direkt nach dem Vanilla-Paket.

Eine Datei, die von der Konfiguration des Plugins abhängt, kann beim Laden des Plugins entstehen: `data_pack_file(path, contents)` fügt sie für diesen Start dem Datenpaket des Plugins hinzu, vor einer mitgelieferten Datei unter demselben Pfad. Baue Dateien, die die Weltgenerierung ändern, aus der Rückgabe von `worldgen_config_offer`. Das ist die Konfiguration, die die Welt behält. So passen ihre neuen Chunks auch dann zu den alten, wenn jemand die Einstellungen ändert.

Die Welt behält eine Konfiguration, die für eine Dimension mit ihrem Namen angeboten wurde, etwa `minecraft:overworld`, aber keine für `*`. Das Plugin zählt dann als eines, das diese Dimension generiert: Der Server startet nicht mit der Welt, wenn das Plugin fehlt oder ein Update die ältere Version nicht in [`continues`](worldgen.md) nennt. Nur nativ laufende Plugins können auf diese Weise Dateien hinzufügen. Enthält das eigene Paket des Plugins einen Link oder einen Ordner, wo es eine Datei hinzufügt, steht das im Log und das ganze Paket wird ausgelassen. Eine Welt, die eine solche Konfiguration behält, startet dann auch nicht.

Der `type` eines Rezepts kann ein vom Plugin registrierter `recipe_serializer` sein. Der Server prüft lediglich, ob die Datei ein Objekt mit bekanntem Typ enthält. Das Rezept erscheint in keinem Rezeptbuch, kann aber in Fortschritten und Rezept-Tags verwendet werden. Die [Live-Instanz](live-instance.md#data-packs) des Plugins liest die Datei selbst mit `live_resource`.

Solche Rezepte verwendet der Server nie in Öfen oder Steinsägen. In Werkbänken, im Handwerksfeld des Spielers und in Werkern funktionieren sie, wenn die Serializer-Definition wie bei Javas `CustomRecipe` den Eintrag `crafting: 1b` enthält. Die Live-Instanz des Plugins bestimmt dann über den Live-Aufruf `craft`, was das Handwerksfeld ergibt.

- Die Eingabe beginnt mit Breite und Höhe des Handwerksfelds nach Entfernen der leeren Randzeilen und -spalten, jeweils als `u32` im Little-Endian-Format. Darauf folgen die Rezept-ID und zeilenweise der Stapel jedes Slots, jeweils mit Anzahl 1. Der ID und jedem Stapel geht die jeweilige Länge als `u32` im Little-Endian-Format voraus.
- Antworte mit dem Ergebnisstapel oder lasse die Antwort bei fehlender Übereinstimmung leer. Dann prüft der Server die nachfolgenden Rezepte.
- In jedem Slot bleibt der Wert von `crafting_remainder` des jeweiligen Gegenstands zurück.

Der Server speichert jede Antwort und fragt nur bei einem anderen Handwerksfeld, nach `/reload` oder nach einem Neustart der Live-Instanz erneut nach. Die Antwort darf daher ausschließlich von der Eingabe abhängen. Die Aufrufe enthalten keinen Spieler. Schlägt das Plugin fehl, entsteht kein Gegenstand. `live_craft` überspringt diese Rezepte für Handwerksfelder, die der Server noch nicht abgefragt hat.

Wie Blöcke und Entitäten ihren Zustand im Arbeitsspeicher halten und jeden Tick Aktionen ausführen, erfährst du unter [Live-Instanzen](live-instance.md).

## Ein eigenes Datenpaket {#a-data-pack-of-its-own}

Ein Plugin kann beim Laden auch ein Datenpaket erstellen, mit allem, was ein Datenpaket enthalten kann: Verzauberungen, Schadensarten, Tags, Rezepten, Beutetabellen und so weiter, in jedem Namensraum. Es ist ein zweites Paket neben dem mitgelieferten, und `data_pack_put` legt Dateien hinein. Native Plugins und WASM-Plugins können es verwenden. `data_pack_file` ergänzt dagegen das mitgelieferte Paket und funktioniert nur in nativen Plugins. Das zweite Paket wird nach den Paketen der Welt und dem `data`-Ordner des Plugins gelesen. `/datapack list` zeigt es als `plugin/<id>/made`. Es entsteht bei jedem Laden des Plugins neu und kann sich also nach dessen Einstellungen richten.

```calx
import calcite.{AbiError, GlobalCtx}
import calcite.attrs.{plugin}
import calcite.kit.{Part}

@plugin(id: "lamps", name: "Lamps", version: "0.1.0")
pub struct Lamps {
    glow: Glow
}

pub struct Glow {}

impl Part for Glow {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        try ctx.data_pack_put(String("data/lamps/enchantment/glow.json"), #"{"description": "Glow", "supported_items": "minecraft:redstone_lamp", "weight": 5, "max_level": 1, "min_cost": {"base": 10, "per_level_above_first": 0}, "max_cost": {"base": 40, "per_level_above_first": 0}, "anvil_cost": 2, "slots": ["hand"]}"#.to_bytes())
        try ctx.data_pack_put(String("data/minecraft/tags/enchantment/in_enchanting_table.json"), #"{"values": ["lamps:glow"]}"#.to_bytes())
    }
}
```

In einem Tag bleibt, was andere Pakete haben, außer die Datei enthält `"replace": true`.

| Aufruf | Funktion | Fehler |
| --- | --- | --- |
| `data_pack_put(path, contents)` | Legt eine Datei in das Paket oder ersetzt die für diesen Pfad angegebene. JSON muss gültiges JSON sein. Der Inhalt wird geprüft, wenn der Server seine Pakete liest. | `missing_capability` ohne `registries`. `denied` ohne `console` für Funktionen, Bauwerke, Weltgenerierung, Prüfungs-Spawner und die Tags von Funktionen, die Befehle ausführen können. `wrong_phase` nach dem Laden. `bad_argument` für einen in einem Paket unmöglichen Pfad, Text, der kein JSON ist, oder ein zu großes Paket, mit dem Grund in `last_error`. |
| `data_pack_read(folder)` | Liefert die JSON-Dateien in einem Ordner wie `tags/item`, einschließlich der Ordner darin: ein NBT-Compound mit einer Liste für die ID jeder Datei, die sie so enthält, wie jedes Paket sie hat, das unterste zuerst. Dazu gehören die Pakete von Minecraft, die der Welt und die der vor diesem geladenen Plugins. | `missing_capability` ohne `registries`. `wrong_phase` nach dem Laden. `bad_argument` für einen in einem Paket unmöglichen Ordner. |

Lässt sich das Paket beim Serverstart nicht lesen, protokolliert der Server den Grund, deaktiviert das Plugin und startet ohne es. Im laufenden Betrieb lässt sich das Plugin nur neu laden, wenn es dieselben Dateien liefert. Sonst ist ein Neustart nötig.

Die vollständige Referenz findest du unter [Registries](api/registry.md).
