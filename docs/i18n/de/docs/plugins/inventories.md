---
title: Inventare
description: Spielerinventare auslesen und ändern, eigene Gegenstände erstellen und Behälter ohne zugehörigen Block öffnen.
---

# Inventare

Mit `player_inventory` erhältst du das Inventar eines Spielers. Du liest und änderst jeden Slot einzeln. Die ABI überträgt Gegenstandsstapel in dem NBT-Format, das auch Vanilla beim Speichern verwendet. Jeder Stapel ist ein Compound mit `id`, `count` und optional `components`. Eine leere Bytefolge steht für einen leeren Slot. Eine [Live-Instanz](live-instance.md#menus) kann Menüs öffnen, deren Slots sie selbst verwaltet, auch für Clients mit Mod.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event}

@plugin(id: "handsfree", name: "Hands free", version: "0.1.0")
pub struct HandsFree {
    join: Join
}

const OFF_HAND: u32 = 40

// Players join with an empty off hand. What was there moves to the first
// free hotbar slot, if there is one.
@on("player_join")
pub fn join(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let bag = try ctx.player_inventory(player)
    let held = try ctx.inventory_get(bag, OFF_HAND)
    if held.is_empty() { return }
    for slot in 0u32..9 {
        if (try ctx.inventory_get(bag, slot)).is_empty() {
            try ctx.inventory_set(bag, slot, held)
            try ctx.inventory_set(bag, OFF_HAND, [])
            return
        }
    }
}
```

Das Plugin fordert die Berechtigungen `events` und `world_write` in `plugin.toml` an. Beide werden auf Anfrage gewährt.

Ein Handler für eigene Nutzdaten im Spiel kann mit `crafting_transfer` vollständige Sätze in die offene Vanilla-Werkbank des Spielers legen. Der Server verwendet die vorhandenen Stapel des Spielers, ändert Inventar und Handwerksfeld gemeinsam und kann melden, ob er die Verschiebung ausgeführt hat.

## Spielerinventare {#player-inventories}

Das Spielerinventar hat 41 Slots. Die Schnellzugriffsleiste belegt die Slots 0 bis 8, das übrige Hauptinventar die Slots 9 bis 35. Die Slots 36 bis 39 sind der Reihe nach für Füße, Beine, Brust und Kopf vorgesehen, Slot 40 für die Nebenhand. Das Handle von `player_inventory` gilt bis zum Ende des Aufrufs. Sobald der Handler zurückkehrt, übernimmt der Server die vorgemerkten Änderungen der Reihe nach. Liest du im selben Aufruf erneut aus dem Inventar, siehst du die Änderungen schon.

| Aufruf | Rückgabewert | Fehler |
| --- | --- | --- |
| `player_inventory(player)` | Das Inventar des Spielers. | `out_of_region`, `stale_handle`. |
| `inventory_size(inventory)` | Die Anzahl der Slots (41). | `stale_handle` bei einem Handle aus einem anderen Aufruf oder wenn der Spieler den Server verlassen hat. `out_of_region`. `conflict` bei einer [verworfenen Menübearbeitung](#virtual-containers). |
| `inventory_get(inventory, slot)` | Der Stapel im Slot als NBT oder eine leere Bytefolge bei einem leeren Slot. | `bad_argument` bei einer Slotnummer über 40. `stale_handle`, `out_of_region`. `conflict` wie bei `inventory_size`. |
| `inventory_set(inventory, slot, item)` | Legt einen Stapel in den Slot oder leert ihn bei einer leeren Bytefolge. Benötigt `world_write`. | `bad_argument` bei einer Slotnummer über 40, wenn dem Stapel eine Zeichenkette als `id` fehlt oder Komponenten nicht zu ihren Codecs passen. `bad_layout`, wenn `item` keine gültigen NBT-Daten enthält. `conflict` nach `player_drop_slot`, `player_drop_stack`, `player_grant_items` oder `player_item_transaction` im selben Aufruf. `stale_handle`, `out_of_region`. |

Diese Aufrufe funktionieren auch mit anderen Inventaren. Das Inventar aus einem `"container_open"`-Handler kannst du ändern. Die Inventare aus `"inventory_click"`, `"virtual_menu"` und `"container_close"` kannst du nur lesen (Fehler `denied` bei `inventory_set`). Auf einen [virtuellen Behälter](#virtual-containers) kannst du während des Aufrufs zugreifen, der ihn geöffnet hat. Frag die jeweilige Größe mit `inventory_size` ab. Die Momentaufnahmen für `reserved_loot` sind schreibgeschützt.

## Inventar wiederherstellen {#inventory-recovery}

Ab API 1.192 erfordert jeder dieser Aufrufe eine [ausdrückliche Freigabe](capabilities-and-budgets.md#capabilities) für `recovery_read`. Prüfe `available(ctx)` in `calcite.recovery`. Frage mit `Recovery.capabilities()` die Grenzen und Berechtigungen ab. Ein Ticket von `recovery_query` oder `recovery_apply` gehört diesem Plugin. Frage `recovery_result` in einem späteren Tick ab. Das SDK liest die unveränderliche Antwort in Seiten von höchstens 1 MiB. Bei `none` steht sie noch aus.

```calx
import calcite.{AbiError, GlobalCtx, Uuid}
import calcite.recovery.{Recovery, Reply, poll}

pub fn inspect(ctx: GlobalCtx, uuid: Uuid) -> i64 ! AbiError {
    let query = try Recovery.inventory(uuid)
    return try query.submit(ctx)
}

pub fn result(ctx: GlobalCtx, ticket: i64) -> Reply? ! AbiError {
    return try poll(ctx, ticket)
}

pub fn select_slot(ctx: GlobalCtx, reply: Reply, operation: i64, slot: i32) -> i64 ! AbiError {
    let before = try reply.inventory()
    var after = try before.contents()
    after.selected = slot
    let change = try Recovery.replace(before, operation, after)
    return try change.submit(ctx)
}
```

Rufe `inspect` mit der UUID des Spielers auf. Rufe `select_slot` erst nach Freigabe durch die Administration und einer Antwort mit `ok` auf. Bewahre die ursprüngliche Momentaufnahme zum Vergleich auf. Sie enthält 41 Plätze, 27 Plätze der Endertruhe, die Auswahl und die genauen Erfahrungswerte. Leere Plätze sind leere Verbund-Tags. Schließe vorher das Menü und leere Cursor und Handwerksfeld. Erstelle nach einem Konflikt, erneutem Verbinden, Wiedereinstieg oder Weltwechsel eine neue Aufnahme. Sie darf bis zu 4 MiB groß sein, die Spielertransaktion höchstens 256 KiB.

Schreibzugriffe erfordern außerdem `recovery_write`, `world_write` und `action_audit`. Entschädigungen erfordern sowohl `compensation` als auch `recovery_compensate`. Speichere die genaue Anfrage mit einer neuen, fortlaufenden Vorgangsnummer. Das Ticket bestätigt nur die Einreihung. Geht die Antwort verloren, frage vor einem weiteren Versuch `Recovery.receipt(Target.Player(uuid), operation)` ab. Ein unbekanntes Ergebnis bleibt ungeklärt. Verwende für `Recovery.undo` eine neue Nummer und das genaue bestätigte Ergebnis. Eine Antwort `unavailable` mit `busy`, `prior_save` oder `backpressure` hat nichts geändert. Reiche dieselbe Anfrage etwas später noch einmal ein. Der Server behält jede Nummer dauerhaft, gibt aber die Einzelheiten alter Ergebnisse frei, wenn er den Platz braucht. `expired` bedeutet, dass die Anfrage abgeschlossen ist und nie wieder ausgeführt wird. Speichere also die Ergebnisse, die du brauchst.

Speichere Anfragen für eine Offline-Entschädigung dauerhaft im Plugin. `Recovery.grant_on_join` benötigt den letzten bestätigten Online-Stand ohne offene Änderungen und eine lückenlose Aufzeichnung. Die Warteschlange liegt im Arbeitsspeicher. Prüfe bei `queued` oder `pending` den Beleg nach der nächsten Anmeldung des Spielers. Speichert der Server gerade, wenn der Spieler beitritt, wartet die Gutschrift auf den nächsten Beitritt.

Für jeden der letzten 2048 überprüften Spieler kann ein Plugin den jeweils neuesten geeigneten Stand verwenden. Nach einer Lücke oder Verdrängung bedeutet `unavailable` mit `checkpoint`, dass du für diesen Spieler einen neuen Stand erfassen musst, während er online ist.

### Inventarverlauf lesen {#reading-inventory-history}

Rufe `begin_history` einmal auf. Sowohl `recovery_watch` als auch `Recovery.history()` erfordern `recovery_read`, `recovery_history` und `action_audit`.

```calx
import calcite.{AbiError, GlobalCtx}
import calcite.recovery.{Recovery, watch}

pub fn begin_history(ctx: GlobalCtx) ! AbiError {
    try watch(ctx, true)
}

pub fn read_history(ctx: GlobalCtx, saved_through: i64?) -> i64 ! AbiError {
    let query = try Recovery.history(0, 64, saved_through)
    return try query.submit(ctx)
}
```

Speichere in einem späteren Tick für jeden beobachteten, authentifizierten Spieler einen Stand ohne ausstehende Änderungen und den zugehörigen `cursor`. Rufe `read_history(ctx, none)` auf und frage das Ticket ab, bis die Antwort vorliegt. Lies Antworten mit `ok` oder `gap` über `reply.history()`.

Spiele für jeden Spieler die Einträge nach seinem Cursor ab. In `inventory_change` enthält `changes` die Werte `before` und `after` für bestätigte Änderungen einschließlich der Erfahrungspunkte. Halte mehrere Schreibvorgänge auf denselben Platz im selben Tick getrennt. Ordne bekannte Übertragungen über `transaction` einander zu.

`counterparts` enthält die übrigen Plätze einer Übertragung. Wenn sich nur der Behälter ändert, bleibt die Revision des Spielers in `inventory_peer` gleich und `changes` ist leer. Suche den Eintrag `inventory_drop` mit derselben `transaction`, um die `item_uuid` des fallengelassenen Gegenstands zu erhalten. In `editors` gibt `editor` das Plugin an, das eine akzeptierte Aktion geändert hat. `actor` bezeichnet weiterhin den Spieler.

- Pausiere bei `inventory_gap` oder gesetztem `row.needs_baseline` die Wiedergabe für diese UUID, bis dein Plugin einen neuen Stand gespeichert hat. Prüfe, ob `history_epoch` und `gap_id` der folgenden Einträge mit diesem Stand übereinstimmen.
- Ist `page.missed` ungleich null oder ändert sich `page.epoch`, erfasse für alle beobachteten Spieler einen neuen Stand, auch bei einer leeren Seite. Fehlende Einträge lassen sich daraus nicht rekonstruieren.

Mit null als Startwert liest du ab der letzten Bestätigung deines Plugins weiter. Erkenne doppelte Einträge anhand von `row.id`. Speichere die ganze Seite und alle erforderlichen Spielstände, bevor du beim nächsten Aufruf `some(page.through)` übergibst.

Ein Todeseintrag allein belegt nicht, was noch fehlt. Nur `committed` bestätigt eine Änderung der Spielerdaten. Prüfe bei `uncertain` den ursprünglichen Beleg und warte mit einer erneuten Vergabe.

Lies alle Seiten von `Recovery.lineage` für diese Welt und diesen Tod. Nach dem Respawn lässt sich der Verlust eines zerstörten Gegenstands erst nach erfolgreichem Speichern mit `save-all flush` bestätigen. Automatisches Speichern und `save-all` allein reichen dafür nicht aus. Verwende bei lückenloser Aufzeichnung `Recovery.claim` einmal pro ursprünglichem Platz mit denselben Komponenten und der genauen positiven Menge aus `eligible`. Brich bei einer Lücke oder einem Epochenwechsel ab. Plugin-Gegenstände, Behälter und Stapel, die weitere Gegenstände enthalten können, bleiben im Verlauf. Ihr Verschwinden allein berechtigt nicht zur Wiederherstellung. Der Server merkt sich pro Welt nur eine begrenzte Zahl von Toden, fordere also bald an. Ein älterer Tod meldet `gap`, und eine Zeile `forgotten` bedeutet, dass davon nichts mehr gutgeschrieben werden kann.

Ordne bei sofortigen Belohnungen für den Tod eines Wesens `entity_death.event_id` und `entity_death_result.death_event` in derselben Epoche einander zu. Nur `recorded` bestätigt die gemeldeten Einfügungen, Ablehnungen und Zusammenführungen von Erfahrungskugeln. Bei fehlenden Ergebnissen oder `unknown` ist nichts bestätigt. Gib anhand dieser Zeilen niemals Gegenstände aus.

## Eigene Gegenstände {#custom-items}

Registriere den Typ beim Laden mit der Berechtigung `registries`. Native Plugins und Wasm-Plugins können dasselbe SDK verwenden. Der Server speichert `smith:charm`. Ein Vanilla-Client zeigt einen Smaragd an, sofern kein Ressourcenpaket das eigene Modell bereitstellt. Sollen Spieler den Gegenstand nur vom Server erhalten können, setze `creative: false`.

```calx
import calcite.{AbiError, GlobalCtx, RegionCtx}
import calcite.attrs.{plugin}
import calcite.combat_items.{AttackRange, BlocksAttacks, DamageReduction}
import calcite.item_types.{ItemType, register_private_component}
import calcite.items.{edit_item, new_item}
import calcite.kit.{Part}
import std.nbt.{Tag}

@plugin(id: "smith", name: "Smith", version: "0.1.0")
pub struct Smith {
    content: Content
}

pub struct Content {}

impl Part for Content {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        _ = try register_private_component(ctx, "charges", Tag.String("int"))
        var charm = ItemType { base: "minecraft:emerald", max_stack: 1, creative: false }
        charm.components.insert("smith:charges", Tag.Int(7))
        _ = try charm.register(ctx, "charm")
    }
}

pub fn make_charm(ctx: RegionCtx) -> List<u8> ! AbiError {
    var item = try new_item("smith:charm")
    try item.named("Aurora")
    try item.model("smith:aurora")
    try item.glint(true)
    return try item.build(ctx)
}

pub fn spend(ctx: RegionCtx, stack: List<u8>) -> List<u8>? ! AbiError {
    if stack.is_empty() { return none }
    var item = try edit_item(ctx, stack)
    if item.item_id() != "smith:charm" { return none }
    let Tag.Int(n) = try item.component(ctx, "smith:charges") else return none
    if n < 1 { return none }
    try item.set("smith:charges", Tag.Int(n - 1))
    return some(try item.build(ctx))
}

pub fn parry(ctx: RegionCtx, stack: List<u8>) -> List<u8> ! AbiError {
    var item = try edit_item(ctx, stack)
    var reach = (try AttackRange.read(ctx, item)) ?? AttackRange()
    var guard = (try BlocksAttacks.read(ctx, item)) ?? BlocksAttacks()
    reach.max_reach = 4.0f32
    guard.damage_reductions = [DamageReduction { factor: 0.5f32 }]
    try reach.set(mut item)
    try guard.set(mut item)
    return try item.build(ctx)
}
```

Übergib innerhalb desselben Regions-Callbacks den aktuellen Slotinhalt aus `inventory_get` an `spend`. Rufe `inventory_set` nur auf, wenn das Ergebnis `some` ist. Mit `build` prüfst du den gesamten Stapel, ohne das Inventar zu ändern. Schreibe nie eine Momentaufnahme aus einem früheren Callback zurück.

Mit `change` prüfst du die Änderungen am Stapel. `component` liest den tatsächlich geltenden Wert aus. `unset` blendet einen Standardwert aus, `reset` stellt ihn wieder her und `copy_component` überträgt einen einzelnen aufgelösten Wert. Mit `set` kannst du jede speicherbare Komponente auf einen Wert setzen, den ihr Codec akzeptiert. Die Regeln von `Tool` bestimmen Abbaugeschwindigkeit und Beute getrennt voneinander in der angegebenen Reihenfolge. `modifier` ersetzt den Eintrag für eine Kombination aus Attribut und ID. `on_consume` hängt einen Effekt an.

Ab API 1.142 liefert `components(ctx)` ([`item_defaults`](api/inventory.md#item_defaults)) alle wirksamen Werte einschließlich der geerbten. `item_defaults` liefert `wrong_phase` in `on_load`, sowohl beim ersten Laden als auch beim erneuten Laden des Plugins. `changed_keys()` listet nur Änderungen auf, auch entfernte Komponenten. `overridden` prüft, ob der Wert vom Standard abweicht.

`with_changes` kopiert die gewählten Änderungen in einen neuen Stapel und prüft das gesamte Ergebnis. Der Filter erhält vollständige IDs. Wählst du `minecraft:enchantments` oder `minecraft:stored_enchantments` aus, werden auch die inaktiven Verzauberungen der jeweiligen Komponente kopiert. `matches_without` ignoriert die aufgeführten Komponenten und bei `true` als letztem Argument auch die Anzahl. Enthält die Liste eine unbekannte Komponente, gibt `matches_without` den Fehler `not_found` zurück. Gegenstandstyp und inaktive Verzauberungen zählen immer.

`parry` setzt die normale maximale Reichweite auf vier Blöcke und halbiert beim Blocken den Schaden von Treffern, die die Bedingungen erfüllen. Ein Gegenstand ohne `attack_range` nutzt die `entity_interaction_range` des Spielers. Nach `parry` gelten die Werte der Komponente, mit einem Rand von 0.3 um die Entität und einer Reichweite von 5 im Kreativmodus. `read` berücksichtigt geerbte Werte und gibt bei einer fehlenden Komponente `none` zurück. `set` ersetzt nur diese Komponente. Alle passenden Regeln in `damage_reductions` gelten der Reihe nach. Eine leere Liste blockt keinen Schaden. Verwende für `types` oder `bypassed_by` ein `RegistrySet` mit `REGISTRY_DAMAGE_TYPE`, für die Abnutzung des Gegenstands `BlockingWear` und für Geräusche `SoundEvent`.

`put_data` und `put_tag` speichern für den Client sichtbare `custom_data` in einem Namensraum. Verlass dich bei Ladungen oder Eigentumsfragen nie auf diese Daten. Private Komponenten bleiben auf dem Server, können aber von anderen Server-Plugins gelesen werden.

Binde einen einzelnen Stapel mit `edit.bind_to(ctx, owner)` an die UUID des Spielers. Lies die Bindung mit `edit.bound_to(ctx)` oder entferne sie mit `edit.unbind(ctx)`. Speichere den geänderten Stapel. Die UUID ist in `minecraft:custom_data` unter `calcite:soulbound` sichtbar. Ältere Server ohne diese Funktion behandeln sie als gewöhnliche Daten.

Der Besitzer kann den Gegenstand verschieben und anlegen, aber weder wegwerfen noch in eine Truhe legen. Ein gebundener Block lässt sich nicht platzieren. Ein gebundenes Boot, eine Lore, ein Rüstungsständer oder ein Gemälde schon, und beim Abbauen wird daraus ein gewöhnlicher Gegenstand. Er bleibt beim Tod erhalten, auch mit dem Fluch des Verschwindens. Die Einschränkung gilt auch für Bündel und Kisten, die ihn enthalten. Trichter können ihn nicht bewegen. Verbrauch und Verschleiß bleiben möglich. Operatoren und Plugins mit Schreibzugriff können ihn weiterhin ersetzen oder entfernen.

### Tooltips und Modelldaten {#tooltips-and-model-data}

Dieses Beispiel blendet die Verzauberungen im Tooltip aus und ersetzt `strings` durch eine Liste, die nur `reward` enthält. Damit sich das Aussehen des Gegenstands ändert, muss das Ressourcenpaket diesen Wert verwenden. `mark_reward` gibt einen separaten Stapel zurück und lässt das Inventar unverändert.

```calx
import calcite.{RegionCtx, AbiError}
import calcite.items.{edit_item, TooltipEdit, ModelDataEdit}

pub fn mark_reward(ctx: RegionCtx, stack: List<u8>) -> List<u8> ! AbiError {
    var item = try edit_item(ctx, stack)
    _ = try item.edit_tooltip(ctx, TooltipEdit { hide: [String("enchantments")] })
    _ = try item.edit_model_data(ctx, ModelDataEdit { strings: some([String("reward")]) })
    return try item.build(ctx)
}
```

Rufe `item.current_tooltip(ctx)` auf und prüfe mit `.hides(name)` am Ergebnis, ob eine Komponente in der Liste der ausgeblendeten Komponenten steht. Die Einstellung `hide_tooltip` spielt dabei keine Rolle. Dieselbe Komponente darf nicht zugleich in `hide` und `show` stehen, auch nicht unter verschiedenen Namen wie `enchantments` und `minecraft:enchantments`.

`hide_groups` und `show_groups` nehmen Werte von `TooltipGroup` an, auch zusammen mit Namen in derselben Änderung. `TooltipGroup.Details` steht für den Inhalt des Gegenstands: 17 Komponenten, darunter `potion_contents`, `banner_patterns`, `map_id` und `written_book_content`. Nicht enthalten sind `jukebox_playable`, `ominous_bottle_amplifier` und `suspicious_stew_effects`, die du über ihren Namen ausblenden kannst. Jede andere Gruppe besteht aus einer Komponente. `components()` listet die IDs auf. Um eine Zeile einer ausgeblendeten Gruppe wieder anzuzeigen, gibst du ihren Namen in einer späteren Änderung bei `show` an. `hides_group(group)` und `hidden_groups()` berücksichtigen eine Gruppe nur, wenn sie vollständig ausgeblendet ist.

Nennt eine Änderung eine unbekannte Komponente oder soll sie dieselbe zugleich aus- und einblenden, bleibt der Gegenstand unverändert. Zeigst du etwas an, das der Gegenstand standardmäßig ausblendet, wird die Änderung am Stapel gespeichert. `item.reset("tooltip_display")` stellt den Standard wieder her. Eine ausgeblendete Zeile fehlt nur im Tooltip. Clients erhalten die Komponente trotzdem. Geheime Daten gehören deshalb in eine private Komponente.

`item.current_model_data(ctx)` liest die wirksamen Modelldaten. Nur die angegebenen Listen werden ersetzt. Mit `[]` leerst du einen Kanal. In allen anderen Kanälen bleiben Werte und Reihenfolge erhalten. Gib neue Farben als 24-Bit-RGB-Werte an. Ändert sich kein Wert, bleiben fehlende, entfernte oder geerbte Komponenten in ihrem bisherigen Zustand.

### Namen, Seltenheit und Beschreibung {#names-rarity-and-lore}

`calcite.item_names` liefert den Namen, den Spieler sehen. Dieses Beispiel sendet den Namen eines Stapels in eckigen Klammern. Beim Darüberfahren erscheint der Tooltip.

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.item_names.{ItemName}
import calcite.items.{edit_item}
import calcite.kit.{to_bytes}

pub fn show_name(ctx: RegionCtx, player: Player, stack: List<u8>) ! AbiError {
    let item = try edit_item(ctx, stack)
    let name = try ItemName.read(ctx, item)
    try ctx.player_send(player, to_bytes(name.label()), false)
}
```

`text()` ist der benutzerdefinierte Name, sonst der Titel eines signierten Buchs, sonst der Name des Gegenstands selbst. Bei Tränken, getränkten Pfeilen, Spielerköpfen, Kompassen mit `lodestone_tracker` und gefärbten Schilden hängt er davon ab, was am Stapel gespeichert ist. Ein Gegenstand eines Plugins heißt nach seinem `item_name` und ohne diesen nach seiner ID. Ist seine `base` einer dieser Gegenstände, können Clients einen anderen Namen anzeigen, weil sie sich nach den Daten am Stapel richten.

`styled()` ergänzt die Farbe der Seltenheit und bei einem benutzerdefinierten Namen Kursivschrift. `hover` ist nur der Tooltip, für eigene Texte. Komponenten von Plugins und inaktive Verzauberungen fehlen darin, auch die von Stapeln im Gegenstand. `custom_data` bleibt erhalten, denn Clients bekommen es ohnehin mit dem Gegenstand.

Jeder Client zeigt übersetzte Namen in seiner eigenen Sprache an. `translation_key()` liefert den Schlüssel für den Namen des Gegenstands selbst. Für englischen Text, etwa in einem Log, rufst du `ctx.text_plain(to_bytes(name.text()))` auf. Wie `components` benötigt `ItemName.read` API 1.142 und gibt in `on_load` den Fehler `wrong_phase` zurück.

`Rarity.read(ctx, item)` liefert die gespeicherte Seltenheit, `Rarity.Epic.set(mut item)` ändert sie. `name.rarity` berücksichtigt wie die Farbe des Namens auch Verzauberungen, aber keine inaktiven.

Benutzerdefinierte Namen und Beschreibungen sind kursiv, sofern ihr Text nichts anderes festlegt. `upright(ctx, text)` macht aus einem `Text` ein Tag ohne Kursivschrift, für `item.set("custom_name", tag)` oder `item.lore_line`. `shown_lore(ctx, item)` liefert die Beschreibung so gefärbt und kursiv, wie der Tooltip sie zeigt.

### Kompostieren, Spawn-Eier und Leder {#composting-spawn-eggs-and-leather}

`calcite.item_info` sagt dir, was das Spiel über einen Gegenstand weiß. Dieses Beispiel zeigt, wie gut sich ein Stapel kompostieren lässt.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.item_info.{compost_chance}
import calcite.items.{edit_item}

pub fn compost_note(ctx: RegionCtx, stack: List<u8>) -> String ! AbiError {
    let chance = try compost_chance(ctx, try edit_item(ctx, stack)) else return String("Doesn't compost")
    return "Adds a layer {i32.saturate(chance * 100.0 + 0.5)}% of the time"
}
```

`compost_chance(ctx, item, level)` ist die Wahrscheinlichkeit von 0 bis 1, dass ein einzelner Gegenstand einem Komposter mit `level` Schichten eine Schicht hinzufügt. `none` bedeutet, dass Komposter den Gegenstand nicht annehmen, und 0, dass sie ihn annehmen, ohne je eine Schicht zu gewinnen. Lass `level` weg, um nach einem Komposter mit einer Schicht zu fragen: In Vanilla gewinnt ein leerer immer die erste. Ab 7 Schichten ist die Wahrscheinlichkeit 0.

Die Wahrscheinlichkeit richtet sich nach der Komponente `compostable` des Stapels und den geladenen Datenpaketen, auch nach `/reload`. Der Aufruf schlägt mit `unsupported` fehl, wenn ein Datenpaket sie von mehr als dem Komposter abhängig macht, etwa von einem Punktestand. Er braucht API 1.176. Um einen eigenen Blockzustand zu übergeben, rufst du [`item_compost_chance`](api/inventory.md#item_compost_chance) auf.

`spawn_egg(ctx, "minecraft:pig")` liefert die ID des Spawn-Eis eines Mobs oder `none`, wenn er keines hat. Das Ei eines Plugins wird über seine ID gefunden, `brutes:brute_spawn_egg` für `brutes:brute`, und muss standardmäßig diesen Mob erscheinen lassen. `spawned_type(ctx, item)` liest, was ein Stapel erscheinen lässt.

`shown_color(ctx, item)` liefert die Farbe eines gefärbten Gegenstands als RGB. Für Lederrüstung aus Vanilla ohne Färbung ist das `LEATHER_COLOR`, für jeden anderen ungefärbten Gegenstand `none`.

### Individuelle Gegenstandsbeschreibungen {#lore-per-viewer}

Mit `player_item_lore(player, rows)` zeigst du einem Spieler andere Beschreibungen an, ohne die Gegenstände selbst zu ändern. Fülle im SDK ein `ViewerLore` mit `put(ctx, key, lines)` und sende es mit `send` aus der Region des Spielers. Jede Übertragung ersetzt alle Beschreibungen, die dein Plugin diesem Spieler bisher angezeigt hat. Eine leere Übertragung entfernt sie alle. Die Anzeige gilt, bis der Spieler die Verbindung trennt oder das Plugin neu geladen wird.

`key` ist der Pfad eines eigenen Gegenstands deines Plugins, etwa `charm`. Für andere Stapel kannst du mit `viewer_key` einen Schlüssel setzen. Andere Clients können ihn sehen, verwende ihn daher nur zur Anzeige. Ein Schlüssel ohne Zeilen blendet die Beschreibung aus. Spieler im Kreativmodus sehen die gespeicherte Beschreibung.

Bei einem Schlüssel aus einem anderen Namensraum erhältst du `denied`. Der Aufruf schlägt mit `bad_argument` fehl, wenn du eine der Grenzen überschreitest: 32 Schlüssel, 16 Zeilen pro Schlüssel, 256 Byte pro Zeile oder 8192 Byte insgesamt.

### Gegenstände als Text {#items-as-text}

`calcite.item_text` schreibt einen Gegenstand so auf, wie Befehle es tun. So kannst du ihn in einer Konfigurationsdatei ablegen oder einem Admin zeigen, was daran gespeichert ist.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.item_text.{format_item, parse_item}
import calcite.items.{edit_item}

// Such as minecraft:iron_sword[minecraft:damage=5,!minecraft:tool].
pub fn describe(ctx: RegionCtx, stack: List<u8>) -> String ! AbiError {
    let item = try edit_item(ctx, stack)
    return try format_item(ctx, item)
}

pub fn three_of(ctx: RegionCtx, text: String) -> List<u8> ! AbiError {
    let item = try parse_item(ctx, text, 3)
    return try item.build(ctx)
}
```

Der Text enthält die vollständige ID und die Änderungen am Stapel, aber weder die Anzahl noch die Standardwerte des Gegenstands. Anders als `hover` enthält er die Komponenten von Plugins, auch private. Zeige ihn also keinen Spielern, die sie nicht sehen sollen.

`parse_item` liest dieselbe Schreibweise wie `/give`, etwa `iron_sword[damage=5,!tool]`, und prüft den fertigen Stapel. Bei einem unbekannten Gegenstand gibt die Funktion `not_found` zurück, bei allem anderen, was sie nicht lesen kann, `bad_argument`. `format_item` gibt `unsupported` zurück, wenn der Text nicht wieder denselben Stapel ergeben würde. Das ist bei inaktiven Verzauberungen, bei NaN in den Daten oder bei mehr als 64 KiB an Änderungen der Fall.

### Essen, Getränke und Ausrüstung {#food-drinks-and-equipment}

`calcite.consumables` legt fest, was beim Verbrauchen eines Gegenstands passiert. `tonic` erstellt ein Getränk, das man in einer halben Sekunde austrinkt. Es heilt Vergiftung, macht danach in der Hälfte der Fälle schneller und startet eine Abklingzeit von zehn Sekunden.

```calx
import calcite.{AbiError, REGISTRY_MOB_EFFECT, RegionCtx}
import calcite.consumables.{Consumable, ConsumeEffect, Food, UseAnimation, UseCooldown}
import calcite.items.{ItemEffect, new_item}
import calcite.registry_sets.{RegistrySet}
import calcite.sounds.{SoundEvent}

pub fn tonic(ctx: RegionCtx) -> List<u8> ! AbiError {
    var poison = RegistrySet.empty(REGISTRY_MOB_EFFECT)
    _ = try poison.add(ctx, "poison")
    let drink = Consumable {
        seconds: 0.5f32, animation: UseAnimation.Drink, particles: false,
        sound: some(SoundEvent.Named("item.honey_bottle.drink")),
        effects: [
            ConsumeEffect.Remove(poison),
            ConsumeEffect.Apply([ItemEffect { id: "speed", ticks: 200 }], 0.5f32),
        ],
    }
    let gain = Food { nutrition: 2, saturation: 0.4f32, can_always_eat: true }
    let wait = UseCooldown { seconds: 10.0f32 }
    var item = try new_item("honey_bottle")
    try drink.set(mut item)
    try gain.set(mut item)
    try wait.set(mut item)
    return try item.build(ctx)
}
```

Ein Gegenstand ohne `Consumable` lässt sich weder essen noch trinken. `Food` bestimmt, wie stark er sättigt. Ohne `can_always_eat` können Spieler, die keinen Hunger haben, ihn nur im Kreativmodus zu sich nehmen. Die `effects` treten am Ende der Reihe nach ein. `Apply` entscheidet mit einem einzigen Wurf, ob es alle Dosen oder keine gibt. Die übrigen sind `Remove`, `ClearAll`, `Teleport` und `PlaySound`. Ohne `sound` ist beim Benutzen nichts zu hören.

`Equippable` aus `calcite.equipment` ist die gesamte Komponente `equippable`: der Slot, die Geräusche, die `asset_id`, wer den Gegenstand tragen kann und ob Werfer und Scheren mit ihm funktionieren.

`read` und `set` funktionieren wie bei `AttackRange`. Mit `item.food`, `item.cooldown` und `item.equip` setzt du die üblichen Felder kürzer. Für die Standardwerte eines eigenen Gegenstands fügst du `as_tag()` in `components` ein. Bei einem Effekt mit `hidden_effect` gibt `Consumable.read` den Fehler `unsupported` zurück, weil dieser Teil sonst verloren ginge. Lies einen solchen Stapel mit `item.component`.

### Fähigkeiten von Gegenständen {#item-abilities}

Mit `calcite.item_abilities` löst ein Klick mit einem Gegenstand genau eine Aktion aus. Abonniere mit `@on` die Ereignisse, die die Fähigkeit auslösen sollen: `"player_use_item"` (Rechtsklick), `"player_interact_block"`, `"player_interact_entity"` oder `"player_swing"`. `ability_input(ctx, e)` liest das Ereignis aus und liefert `none`, wenn die Hand leer ist oder ein anderer Handler den Klick bereits verarbeitet hat. `claim(ctx, rule)` prüft Gegenstand, Hand und Schleichstatus, kontrolliert den Slot erneut und markiert den Klick als verarbeitet. Rufe die Funktion daher vor jeder weiteren Aktion auf.

Lies bei `player_interact_block` den Klick mit `BlockClick.read(e)` aus `calcite.item_abilities`. Mit `set_block(ctx, false)` überspringst du die Blockaktion und lässt den Gegenstand zum Zug kommen, etwa um einen Block an einem Fass zu platzieren. Mit `set_item(ctx, false)` bleibt die normale Aktion der Haupthand möglich, etwa das Öffnen des Fasses. Der Block nimmt dabei keinen Gegenstand an und der Gegenstand wird nicht platziert.

Bei deaktiviertem Gegenstand führt der Block die Standardaktion der Haupthand nur aus, wenn der ursprüngliche Stapel normalerweise zu `TRY_WITH_EMPTY_HAND` führt. Eine zweite Blume lässt einen bepflanzten Topf unverändert. Ein Stock löst keinen geladenen Seelenanker aus, wenn die Zweithand Glowstone hält. Könnte man eine Kerze auf eine Torte stellen, passiert weder das noch wird von der Torte gegessen.

Auch bei deaktiviertem Block erhält die Live-Instanz den Klick und kann ihr eigenes Menü öffnen. Auf älteren Servern nimmt `BlockClick.read` für jede fehlende Option `true` an.

Beide Optionen beginnen für jede Hand mit `true`. Spätere Handler können sie ändern. Die üblichen Prüfungen für Schleichen, Berechtigungen und Abklingzeit bleiben bestehen. Ein Abbruch stoppt beide Aktionen. Über eine eigene Anfrage `player_use_item` wird gesondert entschieden.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.item_abilities.{Ability, ability_input}
import calcite.kit.{Event}

@plugin(id: "mender", name: "Mender", version: "0.1.0")
pub struct Mender {
    mend: Mend
}

// Sneak and right-click with an amethyst shard to heal two hearts, every five seconds.
@on("player_use_item")
pub fn mend(ctx: RegionCtx, e: Event) ! AbiError {
    let rule = Ability { item: "minecraft:amethyst_shard", sneaking: some(true), cooldown_ticks: 100 }
    var click = (try ability_input(ctx, e)) else return
    if try click.claim(ctx, rule) {
        try ctx.player_heal(click.player, 4.0f32)
    }
}
```

- `cooldown_ticks` (0 bis 72000) zeigt die Vanilla-Abklingzeit am Gegenstand an und funktioniert nur mit `"player_use_item"`. Beim Beanspruchen eines Schwungs bleibt die Animation erhalten. Mit `Event.cancel` blendest du sie für andere Spieler aus. Der Angriff ist davon unabhängig.
- Um mit Beginn der Abklingzeit eine Ladung zu verbrauchen, setze bei `player_use_item` in der `Ability`-Regel für `claim` das Feld `after_use: some(try item.build(ctx))`. Damit schlägst du eine Änderung vor. Lass den Platz bis zum Ende des Ereignisses unverändert. Mit `after_use: some([])` leerst du die Hand. Lass das Argument weg, um den Gegenstand zu behalten.
- Ein Klick auf einen Block kann zusätzlich ein Ereignis für die Benutzung des Gegenstands auslösen. Mit einem eigenen `AbilityGate` pro Spieler lässt du dieselbe Fähigkeit höchstens einmal pro Tick auslösen.
- Prüfe die ID des Gegenstands oder eine private Komponente. Name und Beschreibung lassen sich kopieren und eignen sich daher nicht zur Prüfung.

Für weitere Aufgaben stehen dir diese Module zur Verfügung:

| Modul | Zweck |
| --- | --- |
| `calcite.item_cooldowns` | Verwaltet Abklingzeiten und Ladungen im Plugin. Über `group` können mehrere Gegenstände oder Auslöser sie gemeinsam nutzen. `Cooldowns.claim(tick, rule)` verbraucht eine Ladung und meldet, ob eine verfügbar war. `read` liefert die verbleibende Anzahl. Pro Spieler gibt es eine Tabelle mit 64 Gruppen. Sie wird weder gespeichert noch im Client angezeigt. |
| `calcite.item_triggers` | `first_trigger(ctx, e, rules)` liefert den Index der ersten Regel, die zu einem Ereignis passt. Kriterien sind etwa Gegenstand, Hand, Block, Welt und Berechtigung. Die Funktion führt selbst keine Aktion aus. |
| `calcite.item_instances` | Verwaltet Einzelstücke. Jedes erhält eine Seriennummer und eine Revisionsnummer in privaten Komponenten sowie einen gespeicherten Datensatz. Kopien älterer Revisionen werden abgewiesen. Verwende das Modul nur in der globalen Instanz. Der Kommentar am Anfang des Moduls erklärt, wie du einen Gegenstand sicher übergibst. |
| `calcite.item_models` | Erzeugt beim Build die Gegenstandsdefinitionen, Modelle, Texturen und Ausrüstungsdateien eines Ressourcenpakets (`ModelPack`). Lege die Dateien vor dem Packen im Plugin-Ordner ab. |

### Bilddateien vor dem Packen prüfen {#check-image-files-before-packing}

`TextureAsset.new` verknüpft eine ID mit ihrer PNG-Datei. `identifier()` liefert die ID, `texture_path()` den Ressourcenschlüssel und `file()` den Pfad ab dem Plugin-Verzeichnis. `TextureAsset.from_file` leitet die übliche ID ab. Ein zweiter Schlüssel beschreibt, wo der Client das Bild bereits sucht. Er ändert den Suchpfad des Clients nicht.

Ein expliziter Pfad muss eine PNG-Datei unter `textures/` angeben, etwa `smith:textures/entity/ash.png`. Verwende für die Animation von Tiertexturen und getragener Ausrüstung `none`. Die Animationsdaten gelten für Sprites in einem Atlas, etwa für Block- und Gegenstandstexturen.

```calx
import calcite.{AbiError}
import calcite.item_models.{ModelPack, TextureAsset}
import calcite.variants.{SkinVariant}

pub fn check_skin(pack: mut ModelPack, skin: SkinVariant, png: List<u8>) -> List<String> ! AbiError {
    let ash = try TextureAsset.new("smith:entity/wolf/ash")
    try pack.add_texture(ash, png, none)
    return try pack.missing_textures(try skin.textures())
}
```

`SkinVariant.textures()` listet jedes Bild einmal auf, die der erwachsenen Tiere zuerst. `EquipmentLayers.textures()` behält die Zeichenreihenfolge bei. Zwei Körperteile können dieselbe ID für verschiedene Dateien verwenden. `missing_textures` listet jede fehlende Datei aus diesem Namensraum einmal auf. Mit `include_external` auf `true` zählen auch andere Namensräume. Die Prüfung sieht nur die Dateien, die diesem Build hinzugefügt wurden.

### Ausrüstungssets und Werte {#equipment-sets-and-stats}

Mit `calcite.equipment` liest du in einem `"player_equipment_changed"`-Handler aus, was ein Spieler trägt. `set_count(e, pieces)` zählt die angelegten Teile eines Sets. `Bonuses` sammelt bis zu acht Effekte und übermittelt sie mit [`player_equipment_effects`](players.md#gear-bonuses). `calcite.item_stats` summiert einen von deinem Plugin definierten Wert über alle angelegten Ausrüstungsteile, etwa die Chance auf einen kritischen Treffer. Welche Wirkung der Wert hat, bestimmt dein Plugin.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.equipment.{Bonuses, Piece, Slot, set_count}
import calcite.kit.{Event}

@plugin(id: "goldset", name: "Gold set", version: "0.1.0")
pub struct GoldSet {
    dress: Dress
}

// Two pieces of gold armor give Haste I, all four give Haste II.
@on("player_equipment_changed")
pub fn dress(ctx: RegionCtx, e: Event) ! AbiError {
    if e.get<bool>("unavailable") ?? false { return }
    let worn = try set_count(e, [
        Piece { slot: Slot.Head, item: "minecraft:golden_helmet" },
        Piece { slot: Slot.Chest, item: "minecraft:golden_chestplate" },
        Piece { slot: Slot.Legs, item: "minecraft:golden_leggings" },
        Piece { slot: Slot.Feet, item: "minecraft:golden_boots" },
    ])
    var gains = Bonuses {}
    if worn >= 2 { try gains.offer("minecraft:haste", if worn == 4 { 1 } else { 0 }) }
    try gains.apply(ctx, e)
}
```

### Feuerwerkssterne und Raketen {#firework-stars-and-rockets}

`copy_star` hängt den Effekt eines Sterns an die Effekte einer Rakete an. Beide Slots bleiben unverändert. Fehlt eine der Komponenten oder ist sie ausgeblendet, gibt die Funktion `none` zurück.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.fireworks.{FireworkExplosion, Fireworks}
import calcite.items.{edit_item}

pub fn copy_star(ctx: RegionCtx, star: List<u8>, rocket: List<u8>) -> List<u8>? ! AbiError {
    if star.is_empty() or rocket.is_empty() { return none }
    let source = try edit_item(ctx, star)
    var target = try edit_item(ctx, rocket)
    let effect = try FireworkExplosion.read(ctx, source) else return none
    var show = try Fireworks.read(ctx, target) else return none
    show.explosions.push(effect)
    try show.set(mut target)
    return some(try target.build(ctx))
}
```

Erstelle einen Stern mit `FireworkExplosion` und einer `FireworkShape`. `colors` und `fade_colors` bewahren vorzeichenbehaftete Ganzzahlen, Wiederholungen und Reihenfolge. Lege `has_trail` und `has_twinkle` unabhängig voneinander fest. Eine Rakete kann bis zu 256 Effekte haben. Der Wert `flight_duration` liegt zwischen 0 und 255. Eine normale Rakete erbt 1. Eine leere `Fireworks`-Komponente verwendet 0.

## Plätze eines Behälters speichern {#saving-container-slots}

Übergib die `Items`-Liste einer einzelnen Blockentität an `ItemSlots.read_items`. Der Codec wandelt numerische Platzangaben in ganze Zahlen um. Fehlt `Slot`, gilt 0. Nur die unteren 8 Bit zählen, daher steht `-1b` für Platz 255. Für `minecraft:container` benötigt `ItemSlots.read_container` ein numerisches Feld `slot` und ein eingebettetes Feld `item`. Gib jedes Mal die Kapazität (0–256) an, damit leere Plätze am Ende erhalten bleiben. Beide Leser lehnen fehlerhafte Einträge, doppelte Plätze und Indizes außerhalb des Bereichs ab. Die gesamte Liste muss die Grenzen von 2 MiB für Gegenstands-NBT einhalten.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.item_slots.{ItemSlots}
import calcite.items.{new_item}
import std.nbt.{Tag}

pub fn packed(ctx: RegionCtx, items: Tag) -> List<u8> ! AbiError {
    let slots = try ItemSlots.read_items(ctx, 27, items)
    var box = try new_item("shulker_box")
    try box.set("container", try slots.container(ctx))
    return try box.build(ctx)
}
```

Beginne mit `ItemSlots.empty(size)` oder einer gespeicherten Liste. `get(slot)` liefert eine Kopie oder `none`. Beide Leser behalten gespeicherte Stückzahlen von 1 bis 99 bei, auch wenn die aktuelle Stapelgrenze des Gegenstandstyps niedriger ist. Prüfe einen Stapel vor dem Schreiben mit `build(ctx)`. `set(ctx, slot, stack)` prüft den neuen Stapel vor dem Ersetzen. Mit `none` leerst du den Platz. `items(ctx)` und `container(ctx)` prüfen jeden Stapel und geben nur belegte Plätze in aufsteigender Reihenfolge aus, ohne ins Inventar zu schreiben.

`edit.with_type(ctx, "iron_pickaxe")` erstellt eine geprüfte Kopie mit gleicher Anzahl, explizit gesetzten Werten und zur Entfernung markierten Komponenten. Alle anderen Komponenten erben die Standardwerte des neuen Typs. Das Original bleibt selbst dann unverändert, wenn die Anzahl das neue Limit überschreitet.

### Gegenstände in deinen eigenen Daten {#items-in-your-own-data}

`calcite.item_records` wandelt Stapel in Bytes für einen gespeicherten Datensatz oder eine Datei um und wieder zurück. `save_items(ctx, items)` nimmt bis zu 256 Plätze an, leere stehen als `none` darin. `load_items(ctx, bytes)` liefert dieselbe Liste mit ihrer Reihenfolge, Länge und den leeren Plätzen. Für einen einzelnen Stapel gibt es `save_item` und `load_item`. Erhalten bleiben alle Komponenten, auch private, der Inhalt von Behältern und Stückzahlen von 1 bis 99. Das gilt auch für eine Stückzahl über der Grenze des Gegenstands. `build(ctx)` lehnt sie ab, teile den Stapel also auf, bevor du ihn auf einen Platz legst.

```calx
import calcite.{AbiError, DATA_OWNER_PLAYER, LIFETIME_SAVED, Player, RegionCtx}
import calcite.item_records.{load_items, save_items}
import calcite.items.{ItemEdit}

pub fn store_backpack(ctx: RegionCtx, player: Player, items: List<ItemEdit?>) ! AbiError {
    try ctx.data_write(DATA_OWNER_PLAYER, player.raw, LIFETIME_SAVED, "backpack", try save_items(ctx, items))
}

pub fn backpack(ctx: RegionCtx, player: Player) -> List<ItemEdit?> ! AbiError {
    let record = try ctx.data_read(DATA_OWNER_PLAYER, player.raw, LIFETIME_SAVED, "backpack")
    if record.is_empty() { return [] }
    return try load_items(ctx, record)
}
```

Jeder Aufruf gelingt für alle Stapel oder schlägt fehl, du bekommst also nie nur einen Teil einer Liste. Das Speichern scheitert mit `bad_argument`, wenn ein Stapel ungültig ist oder der Datensatz 2 MiB oder 64 verschachtelte Container überschreiten würde. `data_write` nimmt Datensätze bis 1 MiB an. Das Laden scheitert mit `bad_layout`, wenn die Bytes kein einzelnes NBT-Tag sind, mit `not_found` bei einem nicht registrierten Gegenstand, etwa aus einem fehlenden Plugin, und mit `bad_argument` bei allen anderen Fehlern im Datensatz. Behalte ihn, wenn das Laden scheitert. Beides scheitert mit `wrong_phase`, solange die Register der Welt fehlen, etwa in `on_load`.

Ein Datensatz nennt die Spielversion, die ihn gespeichert hat. In einer anderen scheitert das Laden mit `unsupported`. Nach einem Update kannst du es mit `any_version: true` trotzdem versuchen. Dabei wird nichts umgewandelt, ein Stapel mit geändertem Format kann also scheitern oder anders aussehen. Ein Datensatz mit Feldern, die eine spätere Version des SDK hinzugefügt hat, scheitert immer mit `unsupported`. Prüfe das Ergebnis, bevor du den Datensatz ersetzt.

## Stapel ohne SDK erstellen {#building-stacks-without-the-sdk}

| Aufruf | Wirkung | Fehler |
| --- | --- | --- |
| `item_make(item, count, components)` | Erstellt einen Stapel mit der Anzahl `count` und dem Registereintrag `item` des Gegenstands. Für `components` übergibst du einen Compound mit Änderungen an Datenkomponenten wie im Feld `components` eines Stapels. Ein `!` vor der ID entfernt die Komponente. Eine leere Bytefolge bedeutet, dass es keine Änderungen gibt. Das Ergebnis ist ein NBT-Stapel für `inventory_set`. Wie bei einem Gegenstand aus einem Vanilla-Befehl prüft der Server jede Komponente anhand ihres Codecs und die Anzahl auf den Bereich von 1 bis zur maximalen Stapelgröße. | `bad_handle`, wenn der Eintrag kein Gegenstand ist. `bad_argument` bei Luft, einer unzulässigen Anzahl, einem unbekannten Komponententyp, einem vom Codec abgelehnten Wert, einer nur übertragenen und nie gespeicherten Plugin-Komponente, wenn `custom_data` den Schlüssel `"calcite:item"` setzt, bei mehr als 2 MiB NBT-Daten pro Stapel oder wenn `components` kein Compound ist. `bad_layout`, wenn `components` keine gültigen NBT-Daten enthält. `wrong_phase`, solange die Register der Welt fehlen, etwa in `on_load`. |
| `item_component(stack, component)` | Liefert zum Registereintrag eines Komponententyps die Datenkomponente als NBT. Vorrang hat der Wert des Stapels, danach gilt der Standardwert des Gegenstands. Fehlen beide oder ist der Stapel leer, erhältst du eine leere Bytefolge. | `bad_handle`, wenn der Eintrag kein Komponententyp ist. `bad_argument`, wenn sich die Daten nicht als Stapel lesen lassen. `bad_layout`, wenn `stack` keine gültigen NBT-Daten enthält. `wrong_phase`, solange die Register der Welt fehlen. |
| `item_potion(stack)` | Liest den Trankinhalt eines Stapels, die Grundeffekte vor der Anwendung und die angezeigte Farbe. Dabei wird kein Effekt angewendet. Ein NBT-Verbund mit den gespeicherten `contents`, der Liste `base_effects` und der 32-Bit-Ganzzahl `color`. Leere Bytefolge bei fehlender Komponente oder leerem Stapel. | `bad_argument`, `bad_layout`, `wrong_phase` |
| `item_crafting_remainder(item)` | Gibt den Gegenstand zurück, der für eine verbrauchte Einheit der Zutat normalerweise im Handwerksfeld zurückbleibt. Es bleibt einer zurück, mit seinen Standardkomponenten. | `not_found`, wenn nichts zurückbleibt oder der verbleibende Gegenstand nicht verfügbar ist. `bad_handle` bei einem ungültigen Eintrag, einem stillgelegten Gegenstand oder einem anderen Register. `wrong_phase` beim Laden oder solange die Gegenstandsregister noch nicht bereit sind. |

Ein Wassereimer hinterlässt einen leeren Eimer. Setze bei eigenen Gegenständen `ItemType.crafting_remainder` vor der Registrierung zum Beispiel auf `some(String("minecraft:bowl"))`. Ein Rezept kann selbst bestimmen, was zurückbleibt, etwa beim Kopieren eines Buches. Die Komponente `minecraft:use_remainder` gilt beim Benutzen eines Gegenstands.
| `item_parse(text)` | Ein Gegenstand in der Schreibweise von Befehlen, etwa `minecraft:stick[max_stack_size=5]`, als NBT-Compound: `item`, ein Stapel mit einem Stück, und `read`, wie viele UTF-16-Einheiten des Texts er belegt. Was nach dem Gegenstand kommt, wird nicht gelesen. Für einen Text, der kein Gegenstand ist, nur `error`, der Fehler auf Englisch. | `bad_argument` für einen zu langen Text. `wrong_phase`, bevor die Welt ihre Registries hat. |

```calx
let sword = try ctx.id_resolve(REGISTRY_ITEM, "minecraft:diamond_sword")
let damage = try ctx.id_resolve(REGISTRY_DATA_COMPONENT_TYPE, "minecraft:damage")
var patch = List<u8>()
encode_any(parse_snbt("\{'minecraft:damage': 5, 'minecraft:custom_name': 'Edge'\}")!, mut patch)
let edge = try ctx.item_make(sword, 1, patch)
let worn = try ctx.item_component(edge, damage)    // 5, as NBT
```

Beim Bearbeiten eines Tranks oder eines getränkten Pfeils bleiben die Grundeffekte getrennt. In der Liste eigener Effekte würden sie die Dosis verdoppeln. `effects()` führt beide Gruppen in Reihenfolge auf, bevor die Dauer skaliert wird.

```calx
import calcite.potions.{potion_of}

if let info = try potion_of(ctx, stack) {
    var contents = info.contents.copy()
    contents.custom_color = some(0x3366cc)
    try contents.apply(mut edit)
}
```

## Das aktuelle Menü {#the-current-menu}

Bei einem Regions- oder Serveraufruf mit Inventarzugriff liest `current_menu` die übernommenen oberen Plätze in `slots` und den Stapel am Mauszeiger in `carried`. Leere Plätze behalten ihre Position. Ist kein Behälter geöffnet, enthält `inventory` das Herstellungsergebnis auf Platz 0 und die Zutaten auf den Plätzen 1 bis 4. Mit `item` bearbeitest du eine unabhängige Kopie. Ausstehende Änderungen erscheinen nach der Übernahme. Das SDK ruft `player_menu_view` pro Momentaufnahme einmal auf.

`menu` enthält die Menü-ID. Beim Inventar eines Reittiers ist es `mount`, beim eigenen Handwerksfeld des Spielers `inventory`. Beim Werker enthält `slots` nur die neun Eingabefelder. Das Ergebnis fehlt.

```calx
import calcite.menu_view.{MenuDetails, current_menu}

let screen = try current_menu(ctx, player)
if let MenuDetails.Choices(rows) = screen.details {
    if let id = rows.choice() { try ctx.log(LOG_LEVEL_INFO, id) }
}
```

`Choices` listet die Rezepte der Steinsäge oder die Muster des Webstuhls in der Reihenfolge der Schaltflächen auf. Ohne passenden Eintrag liefert `choice` den Wert `none`. Beim Handel ist `hint` die angeforderte Zeile und `active` das zur Zahlung passende Angebot oder -1. `Furnace` gibt die verbleibende Brenndauer und die verstrichene Garzeit an. `Brewing` liefert Restzeit und Brennstoff. Prüfe vor dem Teilen den jeweiligen Gesamtwert.

`MenuDetails.Plain` liefert keine zusätzlichen Daten. Das betrifft die Kosten am Zaubertisch und am Amboss, die Seite am Lesepult, die Einstellungen des Leuchtfeuers und die gesperrten Plätze im Werker. Spätere Versionen können weitere Fälle hinzufügen. `Brewing` liefert `ticks_left`, `total_ticks`, `fuel` und `total_fuel`. Ein Händler kann bis zu 4.096 Angebote haben, sofern die Antwort in 1 MiB passt. Die engeren Grenzen des Handelsanbieters für Kosten, Nutzungen und Erfahrung gelten hier nicht.

Der Client kann `window` wiederverwenden und `state` kann überlaufen. Verwende `same_opening` innerhalb eines Serverlaufs. Wurde das Menü ersetzt, schlägt `refresh` mit `conflict` fehl. Nur die zuständige Plugin-Instanz erhält über `Tracked` die Ansichts-ID und die Bearbeitungsrevision. Nicht verfolgte Ansichten und Bildschirme aus Live-Instanzen sind nicht verfügbar.

Versuche es bei `wrong_phase` in einem späteren Regionsaufruf erneut. Das kann während des Zugs einer Kreatur passieren, während der Server einen Klick oder ein Rezept verarbeitet oder solange die Entitäten des Menüs nicht verfügbar sind. Dienste, Anbieter und `mob_ai` können auch eigene verfolgte Ansichten nicht auslesen. Erhält ein geöffneter Behälter eine `LootTable`, liefert der Aufruf `conflict`.

## Virtuelle Behälter {#virtual-containers}

Dein Plugin kann ein Behältermenü ohne zugehörigen Block öffnen und die Gegenstände darin als Schaltflächen verwenden. Standardmäßig dienen sie nur zur Anzeige. Ein Klick verschiebt weder im Menü noch im Spielerinventar Gegenstände. Beim Schließen wird der ursprüngliche Cursorzustand wiederhergestellt. Dein Plugin kann das Verschieben von Gegenständen ausdrücklich erlauben. Für diese Aufrufe brauchst du `virtual` und der Spieler muss sich in der aufrufenden Region befinden.

| Aufruf | Wirkung | Fehler |
| --- | --- | --- |
| `inventory_open_virtual(player, menu, title)` | Öffnet das Menü nach erfolgreichem Abschluss des Aufrufs und gibt sein Inventar zurück. Fülle es noch im selben Aufruf mit `inventory_set`. Zulässige Werte für `menu` sind `minecraft:generic_9x1` bis `minecraft:generic_9x6` (9 bis 54 Slots), `minecraft:anvil` (3) und `minecraft:hopper` (5). `title` ist eine Textkomponente. | `unsupported` bei einem anderen Menütyp. `bad_handle`, wenn das Handle kein Menü bezeichnet. `denied` in einem `"container_open"`-, `"container_closing"`- oder `"container_close"`-Handler. `bad_layout` oder `bad_argument` bei einem ungültigen Titel. |
| `inventory_track_virtual(inventory, key)` | Fordert im selben Aufruf `"virtual_menu"`-Ereignisse für dieses Menü an und gibt die Nummer der Ansicht zurück. Mit der frei gewählten Zahl `key` unterscheidet dein Plugin seine Menüs. | `bad_argument` bei einem negativen Schlüssel. `conflict`, wenn die Ereignisse bereits angefordert wurden. `denied` bei einem Menü eines anderen Plugins. |
| `inventory_set_virtual_interactive(inventory, put, take)` | Legt nach der Ereignisanmeldung im selben Aufruf fest, in welche Slots Spieler Gegenstände legen und aus welchen sie etwas nehmen dürfen. `put` und `take` enthalten je ein Bit pro Slot. Das niedrigste Bit steht für Slot 0. | `conflict` ohne Ereignisanmeldung. `unsupported` bei einem Amboss. `bad_argument` bei einem gesetzten Bit hinter dem letzten Slot. `denied` bei einem fremden oder bereits geöffneten Menü. |
| `inventory_edit_virtual(player, view)` | Liefert eine Kopie der Slots des geöffneten Menüs zur Bearbeitung mit `inventory_set`. Nach erfolgreichem Abschluss des Aufrufs werden alle Änderungen zusammen übernommen. | `stale_handle`, wenn diese Ansicht nicht mehr geöffnet ist. `denied` bei einem Menü eines anderen Plugins. `conflict`, wenn bereits eine Änderung oder das Schließen vorgemerkt ist. |
| `inventory_set_virtual_title(inventory, title)` | Ändert bei einer solchen Bearbeitung den Titel, ohne das Menü zu schließen. | `unsupported` bei einem Amboss oder Trichter. `denied`, wenn das Inventar keine Bearbeitungskopie ist. |
| `inventory_close_virtual(player, view)` | Schließt das Menü, sofern noch dieselbe Ansicht geöffnet ist. | Wie bei `inventory_edit_virtual`. |

Schlägt ein einzelner Schreibvorgang fehl, verwirft der Server die gesamte Bearbeitung. Gibt das Plugin API 1.174 oder neuer an, liefern `inventory_size` und `inventory_get` dafür danach `conflict`. Ändere bei einem mehrseitigen Menü die Slots und den Titel in derselben Bearbeitungskopie.

`"virtual_menu"` meldet das Öffnen und Schließen des Menüs sowie die Klicks des Spielers. `/menu` öffnet eine Reihe mit einem Smaragd in der Mitte. Ein Klick darauf schließt das Menü:

```calx
import calcite.{AbiError, REGISTRY_MENU, RegionCtx, VIRTUAL_MENU_PHASE_CLICK}
import calcite.attrs.{Owner, command, on, permission, plugin, session}
import calcite.items.{new_item}
import calcite.kit.{Event, Source, Text, tell}

@plugin(id: "menus", name: "Menus", version: "0.1.0")
pub struct Menus {
    use_menu: UseMenu
    open_menu: OpenMenu
    menu: Menu
    clicked: Clicked
}

const MAIN: i64 = 1

@permission("menus.use")
pub struct UseMenu {}

// The menu the player has open, for the clicks in it.
@session(per: Owner.Player)
pub struct OpenMenu {
    pub number: i64 = 0
}

@command("menu", requires: "menus.use")
pub fn menu(ctx: RegionCtx, src: Source) ! Text {
    let player = src.player() else fail Text.plain("Only players can use this.")
    let row = try ctx.id_resolve(REGISTRY_MENU, String("minecraft:generic_9x1"))
    let screen = try ctx.inventory_open_virtual(player, row, try Text.plain("Menu").component(ctx))
    var button = try new_item("minecraft:emerald")
    try button.named("Say hello")
    try ctx.inventory_set(screen, 4, try button.build(ctx))
    try (OpenMenu { number: try ctx.inventory_track_virtual(screen, MAIN) }).put(ctx, player)
}

@on("virtual_menu")
pub fn clicked(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    if e.get<i64>("key") != some(MAIN) or e.get<u32>("phase") != some(VIRTUAL_MENU_PHASE_CLICK) { return }
    if e.get<i32>("slot") == some(4) {
        try tell(ctx, player, Text.plain("Hello!"))
        try ctx.inventory_close_virtual(player, (try OpenMenu.of(ctx, player)).number)
    }
}
```

Das Plugin fordert `commands`, `events`, `persistence`, `virtual` und `world_write` an. Unter [Ereignisse](events.md#blocks-items-and-inventories) erfährst du mehr über die Phasen und darüber, wie `"inventory_click"` einen Klick vorab abfangen kann. Sendet der Client einen zweiten Klick, bevor er das Ergebnis des ersten gesehen hat, leitet der Server diesen Klick nicht weiter und sendet die Menüansicht erneut. In reservierten Menüs, die nur Entnahmen zulassen, können mehrere Umschaltklicks aus demselben Tick verschiedene noch unveränderte Slots erreichen. Diese Ausnahme gilt mit `reserved_loot_deposits = true` auch für Entnahmen aus reservierten Menüs, in denen Spieler Gegenstände ablegen können. Für das Ablegen selbst gilt sie nie. Jeder Klick muss einzeln bestätigt werden.

Damit Spieler Gegenstände im Menü aufbewahren können, rufst du `inventory_set_virtual_interactive` nach `inventory_track_virtual` auf. Für die ersten beiden Reihen einer Truhe setzt du `put` und `take` jeweils auf `(1u64 << 18) - 1`. Alle übrigen Slots bleiben Schaltflächen. In den beiden Reihen lassen sich Gegenstände wie in einer Truhe verschieben. Nach jedem Klick liefert `"virtual_menu"` den neuen Inhalt der Slots. Dein Plugin verwaltet diese Gegenstände selbst. Speichere sie daher nach jedem Klick. Beim Schließen erhalten Spieler nur den Stapel am Cursor zurück. Mit `closed` erhältst du noch einmal den Inhalt der Slots.

## Gegenstände verbrauchen und Belohnungen vergeben {#spending-items-and-giving-rewards}

Mit `world_write` kann der Regionsbefehl des Absenders in einem Schritt Inventarplätze ändern und Belohnungen vergeben. Für eine reine Belohnung genügt `reward` ohne `replace`. Bei `player_use_item` darf nur der erste Handler, der `handled` auf true setzt, eine Transaktion vorbereiten. Sie muss den benutzten Slot ändern. Mit `handled` allein behält der Spieler den Gegenstand.

Dieses Beispiel braucht `events` und `world_write`. Benutze beim Schleichen eine Amethystscherbe, um sie gegen einen Apfel einzutauschen. Ein volles Inventar ist ein normaler Ablehnungsgrund. Gibt der Handler `denied` zurück, zählt das als Pluginfehler. Brich deshalb die Verwendung ab und informiere den Spieler. Dann beginnt auch keine Abklingzeit.

```calx
import calcite.{AbiError, RegionCtx, STATUS_DENIED}
import calcite.attrs.{on, plugin}
import calcite.item_abilities.{Ability, ability_input}
import calcite.item_transactions.{ItemTransaction}
import calcite.items.{edit_item, new_item}
import calcite.kit.{Event, Text, tell}

@plugin(id: "barter", api: "1.58")
pub struct Barter {
    trade: Trade
}

@on("player_use_item")
pub fn trade(ctx: RegionCtx, e: Event) ! AbiError {
    let rule = Ability { item: "minecraft:amethyst_shard", sneaking: some(true), cooldown_ticks: 20 }
    var click = (try ability_input(ctx, e)) else return
    if not click.matches(rule) { return }
    var stack = try edit_item(ctx, click.stack.copy())
    let left = stack.amount() - 1
    var after = List<u8>()
    if left > 0 {
        stack.set_amount(left)
        after = try stack.build(ctx)
    }
    let apple = try new_item("minecraft:apple")
    var plan = ItemTransaction.new()
    try plan.replace(click.slot, click.stack.copy(), after)
    try plan.reward(try apple.build(ctx))
    let ok(request) = plan.build() else {
        try tell(ctx, click.player, Text.plain("This stack is too large to trade."))
        return
    }
    let ok(last) = ctx.player_item_sequence(click.player) else {
        try tell(ctx, click.player, Text.plain("Your trade record is unavailable."))
        return
    }
    if last == 0x7fffffffffffffff { return }
    if not (try click.claim(ctx, rule)) { return }
    if let err(problem) = ctx.player_item_transaction(click.player, last + 1, request) {
        try Event.cancel(ctx, true)
        if problem.code == STATUS_DENIED {
            try tell(ctx, click.player, Text.plain("Make room in your inventory for an apple."))
        } else {
            try tell(ctx, click.player, Text.plain("Trade unavailable."))
        }
    }
}
```

`replace` vergleicht den ganzen Stapel samt Anzahl und privaten Komponenten. Leere Bytes stehen für einen leeren Slot. Verwende jeden Slot nur einmal. Sowohl `before` als auch `after` zählen zum Limit von 262144 Bytes pro Anfrage. Schon ein einzelner großer Stapel kann es überschreiten. Die Belohnungen kommen nach dem Ersetzen in die Slots 0 bis 35, auch im Kreativmodus.

Eine erfolgreiche Anfrage bereitet den Plan nur vor. Ein fehlgeschlagener Befehl, ein Abbruch oder jeder andere Schreibzugriff auf das Inventar dieses Spielers kann ihn noch ohne Meldung verwerfen. Eine Teleportation allein tut das nicht. Bei erfolgreicher Verwendung gilt die Abklingzeit für den ursprünglichen Gegenstand.

Beginne mit `player_item_sequence(player)` plus eins. Halte pro Plugin und Spieler nur eine Anfrage offen. Prüfe die Nummer in einem späteren Aufruf und verwende bei einer Wiederholung derselben Anfrage dieselbe Nummer. Der Server speichert den Beleg zusammen mit dem Inventar. Ein Absturz vor dem Speichern oder das Einspielen einer Sicherung kann beides zurücksetzen. Vanilla verwirft die Belege beim Speichern. Plugindaten, Befehle und externe Zahlungen sind davon unabhängig.

### Spielerausrüstung {#player-equipment}

`PlayerEquipment.read` erfasst den gewählten Platz der Schnellleiste, die Nebenhand und vier Rüstungsplätze. Ändere einen Platz oder rufe `replace_armor` mit `ArmorContents` auf. Fehlende Teile werden entfernt. `clear_armor` lässt beide Hände unverändert. `clear_hands_and_armor` verwirft alle sechs Stapel. Das übrige Inventar bleibt erhalten. Prüfe vor dem Ersetzen, was auf den Platz passt.

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.equipment.{PlayerEquipment, Slot}
import calcite.items.{new_item}

pub fn fit_armor(ctx: RegionCtx, player: Player, sequence: i64) -> bool ! AbiError {
    var gear = try PlayerEquipment.read(ctx, player)
    let armor = try gear.armor(ctx)
    if armor.feet != none or armor.head != none { return false }
    try gear.set(Slot.Feet, some(try new_item("minecraft:iron_boots")))
    try gear.set(Slot.Head, some(try new_item("minecraft:iron_helmet")))
    return try gear.stage(ctx, sequence)
}
```

Rufe `stage` im selben Callback mit `world_write` und einer positiven Sequenznummer auf. Verwende das Beispiel im eigenen Befehl des Spielers. Übernimmt das Plugin die Benutzung eines Gegenstands, setze `handled` auf true und ändere vor dem Aufruf von `stage` auch den Inhalt der benutzten Hand in derselben Transaktion. Das Beispiel füllt zwei leere Plätze zusammen. Ohne Änderung erhältst du `false`. Prüfe nach der Annahme in einem späteren Aufruf mit `player_item_sequence`, ob die Transaktion ausgeführt wurde.

### Eine Teilmenge übertragen {#planning-a-partial-transfer}

Übergib `StoragePlan.of` die unveränderten Ergebnisse von `inventory_get` für einen einzigen Spieler. Wähle aus den Plätzen 0 bis 35 jeden höchstens einmal und in der gewünschten Reihenfolge. Lass reservierte Plätze aus. Dieses Beispiel versucht, 80 Äpfel auf nur drei Plätzen unterzubringen.

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.item_transactions.{ItemTransaction}
import calcite.items.{new_item}
import calcite.storage_plan.{StoragePlan}

pub fn pack_apples(ctx: RegionCtx, player: Player) -> (u32, ItemTransaction?) ! AbiError {
    let bag = try ctx.player_inventory(player)
    var slots = List<(u32, List<u8>)>()
    for slot in [9u32, 10, 11] {
        slots.push((slot, try ctx.inventory_get(bag, slot)))
    }
    var plan = try StoragePlan.of(slots)
    let packed = try plan.insert(ctx, try new_item("apple"), 80)
    return (packed, try plan.transaction())
}
```

`insert` füllt zuerst passende Stapel auf und belegt dann leere Plätze. Es gilt der kleinere Wert aus `max_stack_size` des Gegenstands und dem optionalen Limit je Platz (1 bis 99, Vorgabe 99). `remove` entnimmt passende Gegenstände in der angegebenen Reihenfolge. Beide verwenden die angeforderte Menge, ignorieren die Anzahl im Muster und geben die übertragene Menge zurück. Private Daten, Mengen enthaltener Gegenstände und inaktive Verzauberungen müssen übereinstimmen. `stack(slot)` liest den geplanten Stapel.

Der Plan ändert kein Inventar. Ohne Änderungen gibt `transaction()` den Wert `none` zurück. Erstelle andernfalls die Anfrage und übergib sie für denselben Spieler an `player_item_transaction`. Nur geänderte Plätze werden mit der Momentaufnahme verglichen. Jede Momentaufnahme darf höchstens 262144 Byte umfassen. Für die gesamte Anfrage gilt weiterhin das obige Limit.

### Einen Tausch prüfen {#checking-a-trade}

Mit `stock` fragst du den aktuellen Plan ab. Bei passenden Stapeln mit 5, 2 und 5 Smaragden führt `slots` die Platznummern und Mengen in der gewählten Reihenfolge auf. Bei einem Muster mit fünf Smaragden enthält `exact` die Nummern des ersten und dritten Platzes. `units` ergibt 12.

Der Tausch kostet sieben Smaragde und einen Apfel. `quote` prüft zuerst bis zu 36 Kostenpositionen der Reihe nach und versucht dann, bis zu 36 Belohnungen unterzubringen. Jedes Paar gibt die Menge an. Bei null entfällt die Position.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.items.{ItemEdit, new_item}
import calcite.storage_plan.{Stock, StoragePlan, StorageQuote}

pub fn lunch(ctx: RegionCtx, plan: StoragePlan) -> (Stock, StorageQuote) ! AbiError {
    let gems = try new_item("emerald", 5)
    let stock = try plan.stock(ctx, gems)
    let costs: List<(ItemEdit, u32)> = [(gems, 7u32), (try new_item("apple"), 1u32)]
    let rewards: List<(ItemEdit, u32)> = [(try new_item("bread"), 4u32), (try new_item("carrot"), 2u32)]
    return (stock, try plan.quote(ctx, costs, rewards))
}
```

`StorageQuote.Missing` nennt die Fehlmengen in der Reihenfolge der Kosten und überspringt die Belohnungen. `StorageQuote.Overflow` nennt die Restmengen in der Reihenfolge der Belohnungen. Beide behalten Nullen bei. `StorageQuote.Fits` umfasst frühere Änderungen und enthält `none`, wenn sich insgesamt nichts ändert.

Die Prüfung lässt den Plan unverändert und reserviert nichts. Prüfe die Größe der Anfrage mit `build`. Sende sie für denselben Spieler und kontrolliere später `player_item_sequence`. Der Tausch kann noch scheitern, wenn sich ein Platz geändert hat oder eine Belohnung an jemand anderen gebunden ist.

### Ein ganzes Inventar bearbeiten {#editing-a-whole-inventory}

`InventoryEdit` in `calcite.storage_plan` plant Änderungen an allen Plätzen eines Inventars, und `apply` schreibt sie im selben Aufruf. Verwende `of_player` für die 41 Plätze eines Spielers und `read` für jedes andere Handle, in das der Aufruf schreiben darf, etwa das aus `"container_open"` oder das eines virtuellen Behälters. Dafür brauchst du `world_write`, aber weder einen Befehl noch eine Gegenstandsnutzung. Gib API 1.56 oder neuer an. Eine ältere Version verbirgt inaktive Verzauberungen vor dem Plugin, sodass sie bei einer Bearbeitung verloren gehen können. Um ein verfolgtes Menü zu bearbeiten, gib API 1.174 oder neuer an.

```calx
import calcite.{AbiError, Inventory, Player, RegionCtx}
import calcite.items.{new_item}
import calcite.storage_plan.{InventoryEdit}

/// Takes the whole price or nothing.
pub fn charge(ctx: RegionCtx, player: Player, price: u32) -> bool ! AbiError {
    var bag = try InventoryEdit.of_player(ctx, player)
    if (try bag.take(ctx, try new_item("emerald"), price)) != price { return false }
    _ = try bag.apply(ctx)
    return true
}

/// Puts bread in a container. Returns how much went in.
pub fn restock(ctx: RegionCtx, chest: Inventory) -> u32 ! AbiError {
    var edit = try InventoryEdit.read(ctx, chest)
    let put = try edit.add(ctx, try new_item("bread"), 200)
    _ = try edit.apply(ctx)
    return put
}
```

| Methode | Wirkung |
| --- | --- |
| `add(ctx, item, n)` | Legt Gegenstände zuerst auf passende Stapel und dann auf leere Plätze. Gibt zurück, wie viele hineingelegt wurden. |
| `take(ctx, item, n)`, `take_anywhere(ctx, item, n)` | Entnimmt passende Gegenstände in der Reihenfolge der Plätze. Gibt zurück, wie viele entnommen wurden. Nur `take_anywhere` berücksichtigt auch Rüstung und Nebenhand. |
| `clear_type(id)`, `clear_exact(ctx, item)` | Leert die Plätze mit diesem Gegenstand, egal mit welchen Daten, oder nur die, deren ganzer Stapel samt Anzahl gleich ist. |
| `clear()`, `clear_storage()` | Leert alle Plätze oder alle Lagerplätze. |
| `set(slot, stack)`, `set_contents(stacks)`, `set_storage_contents(stacks)` | Ersetzt einen Platz, alle oder nur die Lagerplätze. Eine kürzere Liste leert den Rest. Eine längere schlägt mit `bad_argument` fehl. |
| `stack(slot)`, `contents()`, `storage_contents()`, `stock(ctx, item)` | Liest das Inventar mit den geplanten Änderungen. |

Lagerplätze sind die Plätze 0 bis 35 eines Spielers und alle Plätze jedes anderen Inventars. `add`, `take`, `clear_type`, `clear_exact` und `stock` beschränken sich darauf. Gegenstände werden wie in `StoragePlan` verglichen und gestapelt. Ein Stapel, der größer ist, als der Gegenstand erlaubt, bleibt unverändert, bis etwas davon entnommen wird. `of_player` reserviert die letzten fünf Plätze für Ausrüstung. Nur ein Plan aus `of_player` lässt sich mit `transaction()` verwenden. Bei `read` gelten standardmäßig alle Plätze als Lagerplätze, auch bei einem offenen Trichter mit 41 Plätzen. Gib mit `storage` an, wie viele der ersten Plätze Lagerplätze sind, und begrenze mit `maximum` die Stapel, die `add` bildet.

`apply` schreibt alle geänderten Plätze oder keinen. Es schlägt mit `conflict` fehl, wenn dieser Aufruf einen davon seit dem Lesen geändert hat, mit `denied` bei einem schreibgeschützten Inventar und mit `bad_argument` bei einem gebundenen Gegenstand, der dort nicht liegen darf. Eine Bearbeitung aus einem früheren Aufruf schlägt mit `stale_handle` fehl. Lehnt der Server einen Schreibvorgang im Inventar eines Spielers ab, nachdem er einen früheren angenommen hat, löst `apply` stattdessen eine Panic aus. Das stoppt den Handler, verwirft alle seine Änderungen und zählt als [Fehler](capabilities-and-budgets.md#faults) des Plugins. Plane einen gebundenen Gegenstand deshalb nur für seinen Besitzer ein. Für einen Beleg übergib stattdessen `transaction()` an `player_item_transaction`.

Wenn ein Schreibvorgang in einem verfolgten Menü fehlschlägt, verwirft der Server die Bearbeitung. `inventory_size` und `inventory_get` geben dann für dieses Handle `conflict` zurück, wenn das Plugin API 1.174 oder neuer angibt. Ein älteres Plugin liest weiterhin die verworfenen Stapel. Beginne die nächste Bearbeitung in einem späteren Aufruf.

Verschiebe in `"container_open"` keine Gegenstände zwischen einem Spieler und einem Behälter. Öffnet sich der Behälter nicht, werden seine Änderungen verworfen, die des Spielers aber nicht. Dasselbe gilt für einen virtuellen Behälter, dessen Ansicht vorher geschlossen wird. Für einen Behälter, den gerade niemand öffnet, verwende [`Edit.set_slot`](worlds-and-blocks.md#put-items-back-into-a-container). Es prüft und setzt jeden Platz einzeln, daher kommt eine Änderung vielleicht nur zum Teil an.

## Gegenstände per Befehl werfen {#dropping-items-from-a-command}

Mit `world_write` kann ein gewöhnlicher Spielerbefehl einen einzelnen Wurf für den Spieler vormerken, der ihn ausführt. `drop_selected` verwendet `player_drop_slot` für den ausgewählten Slot der Schnellzugriffsleiste (0 bis 8).

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.player_drops.{WHOLE_STACK, drop_selected}

pub fn drop_hand(ctx: RegionCtx, player: Player, request: i64) ! AbiError {
    try drop_selected(ctx, player, request, WHOLE_STACK)
}
```

Für andere Slots gibt es `drop_slot` und `drop_equipment`. Die Slots 9 bis 35 bilden das übrige Inventar, 36 bis 39 stehen für Füße, Beine, Brust und Kopf und 40 für die Nebenhand. `drop_stack` wirft über `player_drop_stack` einen vom Plugin bereitgestellten Stapel, ohne etwas aus dem Inventar zu entnehmen. Gebundene Gegenstände und Kisten, die solche Gegenstände enthalten, lassen sich nicht werfen.

Ein erfolgreicher Aufruf merkt den Wurf nur vor. Schlägt der Befehl fehl, antwortet er mit einer Fehlermeldung oder ist er unbekannt, verfällt die Anfrage. Sowohl `item_drop` als auch `entity_spawn` müssen den Wurf zulassen. Bei einer Ablehnung oder einer Änderung am Quellslot wird für den Wurf nichts entnommen. Das gilt auch, wenn sich seit dem Aufruf Position, Welt, Spielmodus oder ausgewählter Slot des Spielers geändert haben oder ein Menü geöffnet oder geschlossen wurde, selbst durch denselben Befehl. Wird der Wurf abgelehnt, sieht der Spieler, dass der Befehl fehlgeschlagen ist, und keine seiner Antworten. Die übrigen Änderungen des Befehls bleiben bestehen. Eine Änderung der vorgesehenen Anzahl wirkt sich nur darauf aus, wie viele Gegenstände in der Welt erscheinen.

Abonniere `player_drop_result` in der Region mit `events` und `world_write`. Mit `DropResult.read(e)` liest du `.reason`, `.slot`, `.removed`, `.emitted` und `.entity`. Der Grund ist `Dropped`, `Denied`, `Changed` oder `Other("vanished")`, wenn ein Handler von `item_drop` `spawns` auf false gesetzt hat: Der Stapel ist aus dem Inventar verschwunden, und kein Gegenstand ist erschienen. Wähle für `request` eine positive Zahl, um das Ergebnis zuzuordnen. Wird das Plugin neu geladen oder endet die Sitzung des Spielers, kann das Ergebnis ausbleiben. Auch bei erschöpftem Ereignisbudget kann der Server die Meldung auslassen. Ein erneuter Versuch mit derselben Zahl kann einen zweiten Wurf auslösen.

## Menüs über alles Mögliche {#menus-over-anything}

Ein Aufruf im [Server-Scope](calling-the-host.md) kann ein Menü über alles öffnen, was Slots hat: das Inventar oder die Endertruhe eines Spielers, eine Truhe in der Welt oder Slots, die sich das Plugin ausdenkt. Es ist ein gewöhnliches Menü. Klicks bewegen also Gegenstände, Spieler, die dasselbe öffnen, teilen es sich, und ein `"container_open"`-Handler kann es verhindern. `/bin` öffnet eine Truhe, in die alle etwas legen:

```calx
import calcite.{ServerCtx}
import calcite.attrs.{command, permission, plugin}
import calcite.kit.{Source, Text, to_bytes}
import std.nbt.{Tag}

@plugin(id: "bin", name: "Bin", version: "0.1.0")
pub struct Bin {
    use_bin: UseBin
    bin: OpenBin
}

@permission("bin.use")
pub struct UseBin {}

// A number of the plugin's own choice. Whoever opens the same one sees the same items.
const SHARED: i64 = 1

@command("bin", requires: "bin.use")
pub fn open_bin(ctx: ServerCtx, src: Source) ! Text {
    let player = src.player() else fail Text.plain("Only players can use this.")
    var over: LinkedMap<String, Tag> = LinkedMap()
    over.insert("container", Tag.Long(SHARED))
    _ = try ctx.menu_open(player, "minecraft:generic_9x3", try Text.plain("Bin").component(ctx), to_bytes(Tag.Compound(over)), [])
}
```

Es fordert `commands`, `world_write` und `whole_world` an. Der Inhalt ist weg, sobald der letzte Spieler es schließt. `"container_close"` enthält die Slots, für ein Plugin, das sie behält.

| Aufruf | Funktion |
| --- | --- |
| `menu_open`, `menu_close` | Öffnet bei der Rückkehr des Aufrufs ein Menü und schließt das eines Spielers. Ein Amboss, eine Werkbank und andere Menüs, die für sich funktionieren, brauchen nichts darunter, und das eines Händlers nimmt `offers` an. |
| `menu_leave` | Schließt ein Menü, ohne es dem Client mitzuteilen. Er zeigt es, bis das nächste geöffnet wird. Der Mauszeiger bleibt, wo er ist. |
| `menu_info` | Das geöffnete Menü eines Spielers. |
| `menu_set_title`, `menu_refresh` | Ändert den Titel und sendet dem Spieler den ganzen Inhalt erneut. |
| `menu_property`, `menu_set_property` | Eine Zahl, die es zeigt, etwa die Kosten eines Ambosses. |
| `menu_set_offers` | Was ein vom Plugin geöffnetes Händlermenü verkauft. |
| `inventory_find`, `inventory_read` | Das Inventar von allem, was eines hat, und alle seine Slots in einem Aufruf. Ein im selben Aufruf platzierter Container lässt sich füllen. |
| `container_revision` | Ob sich ein Container des Plugins geändert hat, seit es zuletzt nachgesehen hat. |
| `player_select_slot` | Lässt einen Spieler einen anderen Slot der Schnellzugriffsleiste halten. |
| `player_cooldown`, `player_set_cooldown` | Wie lange ein Spieler einen Gegenstand nicht wieder benutzen kann. |
| `item_upgrade` | Ein von einer älteren Spielversion gespeicherter Gegenstand, wie diese ihn speichert. |
| `item_to_packet`, `item_from_packet` | Ein Gegenstand in der Form eines Pakets an einen Client, für Plugins, die Pakete selbst schreiben oder lesen. |
| `tag_entries` | Was in einem Tag ist, etwa alle Stämme. |

Diese Ereignisse kommen, bevor in einem Menü oder mit einem Gegenstand etwas geschieht. Ein Handler kann es verhindern oder ändern:

| Ereignis | Zeitpunkt |
| --- | --- |
| `"menu_drag"`, `"creative_slot"`, `"trade_select"` | Ein Spieler zieht über Slots, legt im Kreativmodus einen Gegenstand in einen Slot oder wählt das Angebot eines Händlers. |
| `"menu_result"` | Ein Raster, ein Amboss, ein Schleifstein oder ein Schmiedetisch hat etwas ergeben. |
| `"container_closing"` | Ein Menü wird gleich geschlossen, mit dem ganzen Inhalt noch darin. Nimmt ein Handler etwas heraus, behält er es. |
| `"inventory_close"`, `"swap_hands"` | Ein Spieler schließt sein eigenes Inventar oder tauscht, was er in den Händen hält. |
| `"item_damage"`, `"item_break"`, `"item_mend"` | Ein Gegenstand nutzt sich ab, zerbricht oder wird durch Erfahrung repariert. |
| `"item_move"`, `"hopper_pickup"` | Ein Trichter, ein Spender oder ein Crafter bewegt einen Gegenstand, oder ein Trichter nimmt einen vom Boden auf. |
| `"furnace_burn"`, `"furnace_start"`, `"furnace_smelt"`, `"furnace_extract"` | Ein Ofen entzündet seinen Brennstoff, beginnt mit einem Gegenstand oder ist damit fertig, oder ein Spieler nimmt das Ergebnis. |
| `"brew_fuel"` | Ein Braustand nimmt Lohenstaub auf. |
| `"enchant_offers"`, `"enchant_item"` | Ein Zaubertisch zeigt seine Angebote, oder ein Spieler nimmt eines an. |

## Rezepte im laufenden Betrieb {#recipes-while-the-server-runs}

[Registries](registries.md) fügen Rezepte beim Laden eines Plugins hinzu. Ein Aufruf im Server-Scope kann sie auch später ändern, und das Rezeptbuch jedes Spielers folgt. Die Änderungen bleiben, bis der Server stoppt oder seine Datenpakete neu lädt.

| Aufruf | Funktion |
| --- | --- |
| `recipe_add`, `recipe_remove` | Fügt ein Rezept in der Schreibweise eines Datenpakets hinzu oder nimmt ein beliebiges weg. |
| `recipe_reset` | Zurück zu denen der Datenpakete. |
| `brew_mix_add`, `brew_mix_remove`, `brew_mix_reset` | Fügt eine Mischung für Braustände hinzu, nimmt eine weg oder nimmt alle weg. Eine Mischung kann das Plugin über das Ereignis `brew_mix` zu jedem Stapel fragen. |
| `recipe_names`, `recipe_read` | Die IDs aller Rezepte und eines davon. |
| `recipe_match` | Was ein Raster von Gegenständen ergibt. |
| `recipe_book_read`, `recipe_book_change` | Die Rezepte, die ein Spieler kennt. |

## Ein komplettes Kit vergeben {#giving-a-whole-kit}

`player_grant_items(player, sequence, items)` gibt einem Spieler mehrere Stapel auf einmal. Passen sie nicht alle ins Inventar, erhält er keinen davon. Der Aufruf funktioniert nur in einem Befehl, den der Spieler in seiner eigenen Region ausführt (sonst `denied`), und benötigt `world_write`.

- `items` ist eine NBT-Liste mit 1 bis 36 Stapeln und höchstens 262.144 Byte. Die Stapel kommen in die Schnellzugriffsleiste und die 27 Slots darüber. Nichts fällt zu Boden. Reicht der Platz nicht, schlägt der Aufruf auch im Kreativmodus mit `denied` fehl.
- Für `sequence` nimmst du den Rückgabewert von `player_grant_sequence(player)` plus eins. Der Zähler beginnt bei 0. Bei jeder anderen Zahl erhältst du `conflict`. So kann ein wiederholter Befehl dasselbe Kit nicht zweimal vergeben. Derselbe Fehler tritt auf, wenn du im aktuellen Aufruf bereits das Inventar geändert hast.
- Der Spieler erhält die Gegenstände erst nach erfolgreichem Abschluss des Befehls und nur, wenn Inventar, Position und ausgewählter Slot unverändert sind. Prüfe deshalb in einem späteren Befehl, ob der Zähler gestiegen ist, bevor du das Kit als abgeholt vermerkst.
- Jedes Plugin hat für jeden Spieler einen eigenen Zähler. Er beginnt von vorn, wenn sich der Spieler erneut verbindet oder der Server neu startet.

Referenz: [inventory](api/inventory.md).
