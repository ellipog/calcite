---
title: Entitäten
description: Position, Bewegung und Zustand von Entitäten abfragen, Entitäten spawnen, bewegen, verändern und ihnen Schaden zufügen.
---

# Entitäten

Mit einem `Entity`-Handle verweist dein Plugin auf eine Entität. Ihren Zustand liest du als `EntitySnapshot` aus. Entitätsaufrufe laufen in einer Region und gelten für die dortigen Entitäten. Eine [Live-Instanz](live-instance.md#entities) bietet eigene Aufrufe für alle Entitäten auf dem Server.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event}

@plugin(id: "nosprint", name: "No sprinting", version: "0.1.0")
pub struct NoSprint {
    walk: Walk
}

// Players can't sprint into a new block: the move is rejected.
@on("player_move_block")
pub fn walk(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let me = try ctx.entity_snapshot(try ctx.player_entity(player))
    if me.flags & 4 != 0 {
        try Event.cancel(ctx, true)
    }
}
```

In normalen Regionsereignissen, Aufgaben, die einem Spieler folgen, und Regionsbefehlen kannst du lokale Entitäten abfragen und mit `world_write` Änderungen vormerken. Beim Lesen siehst du die Momentaufnahme des aktuellen Callbacks ohne die vorgemerkten Änderungen. Am Ende des Schritts führt der Server erfolgreiche Änderungen der Reihe nach aus. Bei einem Fehler verwirft er alle Änderungen des betroffenen Aufrufs. Für [Mob-KI](providers.md#mob-ai) und [Kampf](providers.md#combat) gelten weiterhin die Regeln des jeweiligen Providers.

## Momentaufnahmen {#snapshots}

`entity_snapshot(entity)` gibt ein `EntitySnapshot` zurück:

| Feld | Inhalt |
| --- | --- |
| `entity` | Das Handle der Entität. |
| `kind` | Der Registereintrag des Entitätstyps für `id_name`. |
| `uuid_most`, `uuid_least` | Die UUID. |
| `x`, `y`, `z` | Die Position. |
| `vx`, `vy`, `vz` | Die Geschwindigkeit in Blöcken pro Tick. |
| `yaw`, `pitch` | Die Blickrichtung. |
| `health` | Die Gesundheit, bei unbelebten Entitäten 0. |
| `flags` | 1 am Boden, 2 schleicht, 4 sprintet, 8 brennt, 16 unsichtbar, 32 leuchtet, 64 Lebewesen, 128 Spieler. |

Findet der Server die Entität nicht, erhältst du `stale_handle`. Liegt sie in einer anderen Region, erhältst du `out_of_region`.

## Chunk-Zugriff und Entitätsabfragen {#chunk-access-and-entity-queries}

Ab API 1.154 prüft `ctx.region_owns_chunks(world, min_x, min_z, max_x, max_z)` alle Chunks zwischen den beiden Ecken einschließlich der Grenzen. Bei vertauschten Grenzen, mehr als 1024 Chunks oder einem Chunk außerhalb des `i32`-Bereichs für Blockkoordinaten erhältst du `bad_argument`. Ein veraltetes Welt-Handle ergibt `stale_handle`.

Eine Region liefert nur dann wahr, wenn sie alle Chunks besitzt. Vorübergehend an diesen Aufruf verliehene Chunks zählen mit. Für einen gültigen Bereich ergibt sie im Serverkontext mit `whole_world` wahr, im globalen und im Live-Kontext falsch. Sie nennt keinen Besitzer und garantiert weder geladene Chunks noch Schreibrechte oder späteren Zugriff.

In `calcite.regions` prüfen `owns_chunk`, `owns_block` und `owns_location` ein Quadrat mit einem Radius von 0 bis 15 Chunks. Der Standardwert ist 0. `owns_entity` gibt bei `out_of_region` falsch zurück und reicht andere Fehler weiter.

`ctx.entities_in_box_filtered(world, box, filter)` verwendet eine `BlockBox` und einen `Filter`, den dieses Plugin beim letzten Laden registriert hat. Positionsprüfung, Momentaufnahme und Reihenfolge entsprechen `entities_in_box`. Der Filter erweitert den Zugriff nicht.

Die SDK-Funktionen `entities` und `nearest` akzeptieren einen optionalen Filter. Sie prüfen die genaue Position in einer `Aabb` einschließlich der unteren und ausschließlich der oberen Grenzen. `nearest` nimmt einen `Vec3`-Punkt und behält bei gleichem Abstand den ersten Treffer. Jede Achse braucht eine positive Länge und der Punkt endliche Koordinaten.

`count_in_block` liefert außerhalb der Region `none` und für einen zugänglichen Block ohne Treffer `some(0)`.

```calx
import calcite.{AbiError, BlockPos, Filter, RegionCtx, World}
import calcite.geometry.{block_bounds}
import calcite.regions.{entities, owns_block}

pub fn count_in_block(ctx: RegionCtx, world: World, at: BlockPos, wanted: Filter) -> usize? ! AbiError {
    if not (try owns_block(ctx, world, at)) { return none }
    let matches = try entities(ctx, world, block_bounds(at), filter: some(wanted))
    return some(matches.len())
}
```

## Angriffswaffen {#attack-weapons}

Verwende `AttackWeapon.read(ctx, entity)` in einer Region oder mit `whole_world`. Für einen Spieler übergib das Ergebnis von `ctx.player_entity(player)`. In einer Live-Instanz verwendest du `AttackWeapon.live(ctx, entity)` (`live_entity_weapon`). Der Aufruf liest den aktuellen Stapel. Vorgemerkte Änderungen werden erst mit ihrer Übernahme wirksam.

Das Feld `source` hat den Typ `WeaponSource`. Bei Spielern hat die Hand, die gerade zusticht, Vorrang. Danach folgen der laufende Wirbelangriff und schließlich die Haupthand. Auch mit einem Gegenstand in der Hand kann ein Spieler einen unbewaffneten Wirbelangriff ausführen. Kreaturen und Rüstungsständer verwenden die Haupthand. Das optionale Feld `item` ist eine unabhängige Kopie vom Typ `ItemEdit`. Änderungen daran lassen die Entität unberührt.

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.items.{ItemEdit}
import calcite.weapons.{AttackWeapon, SavedLauncher}

pub fn saved_crossbow(ctx: RegionCtx, arrow: Entity) -> ItemEdit? ! AbiError {
    let hit = try AttackWeapon.read(ctx, arrow)
    if let SavedLauncher.Crossbow = hit.saved_launcher() { return hit.item.copy() }
    return none
}
```

Pfeile und Spektralpfeile speichern die Waffe getrennt vom aufhebbaren Gegenstand. `saved_launcher()` erkennt Bogen und Armbrust an der gespeicherten ID und behält andere IDs als `SavedLauncher.Other(id)` bei. Ein Befehl kann den Stapel setzen und Treffer können die Waffe verschleißen, bis sie zerbricht. Die ID allein verrät nicht, wie der Pfeil abgeschossen wurde. Dreizack, Schneeball und Eiskugel verwenden jeweils ihren eigenen Stapel. Das SDK behält unbekannte Quellen als `WeaponSource.Other(name)` bei. Feuerwerksraketen haben keinen Waffenplatz.

## Gegenstand in Benutzung {#active-item-use}

`ActiveUse.read(ctx, entity)` liest den Gegenstand, den ein Spieler, ein lebender Mob oder ein Rüstungsständer bei der letzten Aktualisierung benutzt hat. `ActiveUse.player(ctx, player)` ermittelt die Entität über `player_entity`. Beide rufen `entity_active_item` in einem `RegionCtx` oder `ServerCtx` auf. Der Callback braucht Zugriff auf die lokale Entität. Eine weitere Berechtigung ist nicht nötig. In einem `LiveCtx` nutzt `ActiveUse.live(ctx, entity)` den Aufruf `live_entity_active_item` mit der Berechtigung `live`.

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.active_items.{ActiveUse}

pub fn using_player_item(ctx: RegionCtx, player: Player) -> String? ! AbiError {
    let active = try ActiveUse.player(ctx, player) else return none
    return some("{active.item.item_id()} {active.elapsed()}/{active.duration}")
}
```

Die Abfrage ändert nichts und lässt ausstehende Änderungen an Slots außer Acht. Ist kein Gegenstand in Benutzung oder kein nutzbarer Stapel vorhanden, ist das unbenannte NBT-Compound leer und das Ergebnis lautet `none`. Sonst ist `hand` ein Int (`HAND_MAIN` = 0 oder `HAND_OFF` = 1) und `item` ein Compound, das als eigene `ItemEdit`-Kopie gelesen wird. Am Stapel kannst du `item_id()` und `amount()` abfragen.

`duration`, `remaining` und das optionale Feld `block_delay` geben die Zeit in Ticks als Int mit Vorzeichen an. Nur `remaining` darf negativ sein. `elapsed()` berechnet die Differenz von `duration` und `remaining` in `i64`. Nur Spieler können eine Verzögerung vor dem Blocken haben. Die Berechnung berücksichtigt Standardwerte, Überschreibungen und entfernte Komponenten. `blocking()` liefert true, wenn die Verzögerung vorliegt und abgelaufen ist. Treffer oder Schaden lassen sich daraus nicht vorhersagen. Bei Spielern ist `duration` die Dauer vom Beginn der Benutzung. Bei Mobs wird sie aus dem Stapel berechnet, den sie gerade benutzen.

Die Abfrage schlägt fehl, wenn das Handle veraltet ist, die Entität nicht zu den Lebewesen gehört, die Bindung fehlt, die Region falsch ist oder die Antwort 1 MiB überschreitet. In `entity_land` und `mob_item_damage` lässt sich der Mob des Ereignisses selbst nicht abfragen, das ergibt `wrong_phase`.

## Steuerung von Entitäten {#actor-controls}

In einem `LiveCtx` ruft `ActorControls.read(ctx, entity)` aus `calcite.actor_controls` mit der Berechtigung `live` die Funktion `live_actor_controls` auf. Das Ergebnis enthält immer `horizontal_collision` und `vertical_collision`. Fehlen Gelände- oder Blockdaten, ist `climbing` gleich `none`. Die Abfrage fordert keine Chunks an.

Bei Spielern enthält `source` die Variante `ControlSource.Player` mit den zuletzt gemeldeten Tasten in `PlayerKeys`. Die Bits in `input_flags` entsprechen `forward()` (1), `backward()` (2), `left()` (4), `right()` (8), `jump()` (16), `sneak()` (32) und `sprint()` (64). Links zählt bei `sideways_axis()` positiv, vorwärts bei `forward_axis()`. Gegenrichtungen heben sich auf. Die Abfrage leitet für Spieler weder den Drehwinkel noch eine Eingabe nach oben ab.

Bei Mobs und Rüstungsständern liefert `ControlSource.Mob` ein `MobControls` mit `body_yaw`, `sideways`, `upward`, `forward` und `jumping`. Die Abfrage misst keine Wegstrecke und sagt keine Bewegung voraus. Sie schlägt fehl, wenn das Handle veraltet ist, die Entität nicht lokal verfügbar ist oder kein Lebewesen ist oder die Antwort 1024 Byte überschreitet.

## Fallengelassene Gegenstände {#dropped-items}

Verwende `calcite.dropped_items` für ein `minecraft:item` in einer Region oder mit `whole_world`. Die beiden optionalen UUIDs haben unterschiedliche Aufgaben. `owner` beschränkt das Aufheben auf einen Spieler. `thrower` hält fest, wer den Gegenstand geworfen hat. `ready_for` prüft nur Besitzer und Wartezeit. Auch die Bindung des Stapels, Schutzregeln, Ereignisse und Platz im Inventar spielen eine Rolle. Trichter ignorieren Besitzer und Wartezeit, Mobs ignorieren den Besitzer.

```calx
import calcite.{AbiError, Entity, RegionCtx, Uuid}
import calcite.dropped_items.{DropEdit, DropState}

pub fn reserve(ctx: RegionCtx, item: Entity, player: Uuid) ! AbiError {
    let state = try DropState.read(ctx, item)
    if state.owner != none or state.pickup_delay != 0 { return }
    let edit = DropEdit { owner: some(player), pickup_delay: some(20) }
    try edit.apply(ctx, item)
}
```

`DropEdit.apply` reiht eine Änderung mit `world_write` ein. Ausgelassene Felder bleiben unverändert. `clear_owner` und `clear_thrower` entfernen eine UUID. Ein im selben Aufruf erzeugter Gegenstand lässt sich noch nicht bearbeiten. Gib seine Felder im NBT beim Erzeugen an. Beim Lesen wird das gesamte NBT der Entität abgerufen, bei Änderungen wird der Stapel neu geladen. Vermeide beides in jedem Tick.

`health` legt die verbleibende Gesundheit des fallengelassenen Gegenstands auf 1 bis 32767 fest. Die Haltbarkeit des Stapels bleibt gleich.

`age` erlaubt Werte von -32768 bis 32767. Nach 6000 Ticks verschwindet der Gegenstand. `FROZEN_AGE` hält die Alterung an. `pickup_delay` erlaubt 0 bis 32767 Ticks. Auch einige Mobs beachten diese Wartezeit. Mit `NEVER_PICKUP` läuft die Wartezeit nie ab. Beide Sonderwerte verhindern das Zusammenführen. Setze das jeweilige Feld auf 0, um die Lebensdauer neu zu starten oder die Wartezeit zu beenden. Eine Live-Instanz ändert die Zeiten mit `live_set_age` und `live_set_pickup_delay` sofort.

Mit `DropEdit.spawn` gibst du die genaue Position als `Vec3` an. `DropEdit.scatter` wählt einen zufälligen Punkt in dem durch `BlockPos` angegebenen Block. Dazu zieht es mit `random_float` drei Werte aus dem Zufallsstrom des Plugins, wählt auf jeder Achse eine Koordinate in der mittleren Hälfte und senkt Y um 0.125 Blöcke ab, die halbe Höhe des Gegenstands.

```calx
import calcite.{AbiError, BlockPos, Entity, RegionCtx, Uuid, World}
import calcite.dropped_items.{DropEdit}
import calcite.items.{new_item}

pub fn drop_reward(ctx: RegionCtx, world: World, pos: BlockPos, player: Uuid) -> Entity ! AbiError {
    let item = try new_item("minecraft:emerald")
    let edit = DropEdit { owner: some(player) }
    return try edit.scatter(ctx, world, pos, item)
}
```

Gib `owner` und `thrower` nach Bedarf an. `clear_owner` und `clear_thrower` sind beim Erzeugen ungültig. Die Wartezeit vor dem Aufheben beträgt standardmäßig 10 Ticks.

Beide Aufrufe erfordern `world_write`. Vor der Reservierung einer ID prüft `world_drop_item`, ob sich der übergebene Stapel speichern lässt und ob weder er noch sein Inhalt gebunden sind. Die Schutz- und Abbruchregeln von `entity_spawn` gelten weiterhin. Das zurückgegebene Handle ist daher vorläufig. Kein Spieler verliert Gegenstände und es wird kein Beleg ausgestellt. Die Aufrufe lösen weder `item_drop` noch `player_drop_result` aus.

## Flächenwirkungswolken {#area-effect-clouds}

Mit `CloudState.read` liest du eine vorhandene `minecraft:area_effect_cloud` in einer Region oder mit `whole_world`. Der Aufruf liest die vollständigen NBT-Daten der Entität. Die UUID des Besitzers ist hier schreibgeschützt. Die gespeicherten Effekte enthalten die Dauer vor der Skalierung. `custom_color` gibt nur eine ausdrücklich gesetzte Farbe an.

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.items.{ItemEffect}
import calcite.potions.{CloudEdit, CloudState}

pub fn slow_cloud(ctx: RegionCtx, cloud: Entity) ! AbiError {
    let state = try CloudState.read(ctx, cloud)
    var mix = state.contents.copy()
    let dose = ItemEffect { id: "slowness", ticks: 80 }
    if not (try mix.put_custom(dose)) { return }
    let edit = CloudEdit { radius: some(2.0f32), custom_effects: some(mix.custom_effects.copy()) }
    try edit.apply(ctx, cloud)
}
```

`duration` zählt die Ticks nach der Wartezeit. `-1` hebt die zeitliche Begrenzung auf. Eine Änderung setzt das Alter nicht zurück. Der Radius muss endlich sein und zwischen 0 und 32 liegen. Wartezeit und Zeit bis zur erneuten Anwendung dürfen nicht negativ sein. Verwende nur integrierte Tränke und Effekte. Eine schrumpfende Wolke mit einem Radius unter `0.5` verschwindet beim nächsten aktiven Tick.

`put_custom` überspringt vorhandene Typen. `replace: true` ersetzt den ersten Treffer. `remove_custom` entfernt alle Treffer. `CloudEdit.apply` stellt eine einzige Zusammenführung mit `world_write` in die Warteschlange. Ausgelassene Felder bleiben unverändert. `custom_effects` ersetzt die ganze Liste. Fasse Änderungen vor dem Anwenden zusammen. Eine leere Liste löscht alle eigenen Effekte. Prüfe das Ergebnis in einem späteren Rückruf.

Bei `CloudEdit` behält `none` den bisherigen Wert von `base` oder `custom_color` bei. Beide lassen sich so nicht entfernen. Bearbeiten zwei Plugins dieselbe Ausgangsliste der Effekte, können beide Aufrufe erfolgreich sein. Die zweite Liste ersetzt die erste.

## Dorfklatsch {#villager-gossip}

Lies die Daten eines Dorfbewohners oder Zombiedorfbewohners in einer Region oder mit `whole_world`. Eine Live-Instanz kann `VillagerGossip.live(ctx, entity)` nutzen. Beide Aufrufe lesen das vollständige NBT-Compound der Entität einmal. Behalte das Ergebnis, um mehrere UUIDs nachzuschlagen.

```calx
import calcite.{AbiError, Entity, RegionCtx, Uuid}
import calcite.gossip.{VillagerGossip}

pub fn reputation(ctx: RegionCtx, villager: Entity, subject: Uuid) -> i64 ! AbiError {
    let saved = (try VillagerGossip.read(ctx, villager)) else return 0
    let points = saved.by_target.get(subject) else return 0
    return points.weighted()
}
```

`VillagerGossip.from_nbt(tag)` verarbeitet ein bereits gelesenes Compound. Fehlt das Feld `Gossips`, ergibt das `none`. Eine leere Liste ergibt eine leere Zuordnung `by_target`. Fehlerhafte Einträge ergeben `bad_layout`. Einträge mit einer Art von Klatsch, die dein SDK nicht kennt, werden übersprungen. Bei mehr als 1 MiB liefern die Leseaufrufe `budget_exceeded`.

Eine `Reputation` enthält die ursprünglichen Punktzahlen. `weighted()` gewichtet `major_negative` mit −5, `minor_negative` mit −1, `minor_positive` mit 1, `major_positive` mit 5 und `trading` mit 1. Das Ergebnis ist eine Punktzahl vom Typ `i64`. Handelspreise hängen auch vom Angebot und von weiteren Effekten ab.

## Umwandlung von Kreaturen {#mob-conversions}

Verwende `calcite.conversions` in einem nativen Plugin mit `live`. Das Ziel muss eine lebende, lokale Vanilla-Kreatur in einem vollständig geladenen Chunk sein. `live_conversion_state` liest einen Vorgang aus, ohne den Zähler zu verändern oder eine Zufallszahl zu ziehen. `live_conversion_edit` wendet die Änderung sofort an und gibt nur dann `true` zurück, wenn sich etwas geändert hat. Schutzregeln können die Änderung verhindern. Ist das Ziel gerade belegt, erhältst du `conflict`. Verarbeitet der Server Entitäten auf mehreren Threads, ist während `LIVE_CALL_ENTITY_TICK` jedes Ziel belegt. Verwende dort `LIVE_CALL_TICK_END`.

Das Beispiel begrenzt die Restzeit einer laufenden Heilung auf 100 Ticks und behält die UUID des Spielers bei.

```calx
import calcite.{AbiError, Entity, LiveCtx}
import calcite.conversions.{Conversion, ConversionTrack}

pub fn adjust_conversion(ctx: LiveCtx, entity: Entity) -> bool ! AbiError {
    let cure = try Conversion.read(ctx, entity, ConversionTrack.Cure)
    let left = cure.remaining else return false
    if left <= 100 { return false }
    return try Conversion.retime_cure(ctx, entity, 100)
}
```

Bei inaktivem Countdown und bei der Zombifizierung ist `remaining` gleich `none`. Das SDK akzeptiert nur nichtnegative Tickzahlen. Steht ein Countdown auf null, versucht das Spiel die Umwandlung im nächsten Tick, der die Bedingungen erfüllt. Die normalen Spawnregeln gelten weiterhin.

`water` prüft bei `zombie`, `husk` und `frostbite`, ob die Augen unter Wasser sind. `powder_snow` prüft bei `skeleton`, `zombie`, `husk` und `drowned`, ob die Kreatur ohne Kälteschutz in Pulverschnee steckt. Mit `none` stoppst du den Countdown und setzt die Einwirkzeit zurück. Bei abgeschalteter KI pausieren beide Vorgänge. Endet die Einwirkung, setzt der nächste KI-Tick den jeweiligen Fortschritt zurück. Das gilt auch, wenn du einen Vorgang bei einem Mob startest, der ihr nicht ausgesetzt ist.

`cure` beginnt die Heilung eines `zombie_villager` oder ändert die Restzeit. Die Heilung läuft auch bei abgeschalteter KI weiter. Nur der Start entfernt Schwäche und verleiht Stärke. Mit `quiet` unterdrückst du den Startton. Stärke hat eine eigene Wirkungsdauer. Wird die Kreatur während der Heilung neu geladen, erhält sie erneut die Effekte vom Beginn der Heilung. Dadurch kann Stärke länger wirken.

`credit` ändert bei laufender Heilung den eingetragenen Spieler. Bei `cure` und `credit` löscht `none` den Eintrag. Auch eine UUID aus lauter Nullen zählt als Angabe. `retime_cure` behält den Spieler bei oder startet die Heilung ohne Spieler. `stop_cure` beendet die Heilung und löscht den Eintrag.

Für `piglin`, `piglin_brute` und `hoglin` setzt `zombification` die verstrichenen Ticks (0 bis 300), die Immunität oder beides. `running` hängt vom Biom an den Füßen der Kreatur, ihrer KI und ihrer Immunität ab. Bei 300 löst der nächste passende Tick die Umwandlung aus. In einem sicheren Biom oder bei Immunität setzt der nächste KI-Tick den Zähler zurück.

## Timer für Kreaturen {#mob-timers}

Für `calcite.mob_timers` gelten dieselben Regeln für `live`-Zugriff und Schutz wie bei Umwandlungen. Alle ausgewählten Felder werden sofort zusammen aktualisiert. Der Aufruf gibt nur bei einer Änderung `true` zurück. Dieses Beispiel löscht eine von Hand gezündete Lunte und setzt die verstrichene Zeit zurück.

```calx
import calcite.{AbiError, Entity, LiveCtx}
import calcite.mob_timers.{CreeperFuse, FuseEdit}

pub fn adjust_fuse(ctx: LiveCtx, entity: Entity) -> bool ! AbiError {
    let fuse = try CreeperFuse.read(ctx, entity)
    if not fuse.ignited { return false }
    let edit = FuseEdit { elapsed: some(0), ignited: some(false) }
    return try edit.apply(ctx, entity)
}
```

Schaltest du nur `ignited` aus, beginnt der Creeper abzuschwellen. Die KI kann ihn erneut zünden. Die Lunte brennt auch bei abgeschalteter KI. Über die Explosion entscheidet der normale Tick. `elapsed` darf die neue `duration` (1 bis 32767 Ticks) nicht überschreiten. Fortschritt und Richtung werden nicht gespeichert. Clients erfahren weder Fortschritt noch Dauer, daher kann das Anschwellen dort von einer geänderten Lunte abweichen. Eine Aufladung verdoppelt den Grundradius (0 bis 64).

Mit `none` in `MobTimer.limit_vex` hebst du das Zeitlimit auf. `age_endermite` setzt die bisherige Lebenszeit einer Endermite in Ticks. Nur Persistenz hält den Zähler an. Bei 2400 entfernt der nächste Tick die Endermite auch dann, wenn sie persistent oder ihre KI abgeschaltet ist. Bei `cooldown_allay` sperrt -1 die Verdopplung und 0 erlaubt sie. `reset_allay` setzt die Wartezeit auf 6000 Ticks.

Für Bienen gibt es `BeeTimers.read` und `BeeEdit`. Setzt du `nectar` auf `true`, wird `without_nectar` auf null gesetzt. Mit Nektar ist ein positiver Wert unzulässig. Setzt du `anger_ticks` auf null, endet die Wut, und eine Biene mit KI gibt ihr Ziel im nächsten Tick auf. Die KI kann die Biene wieder wütend machen. `since_sting` wird nicht gespeichert. Bei abgeschalteter KI pausieren die Zähler für die Zeit seit dem Stich und die Zeit ohne Nektar. Die Wartezeit am Stock läuft weiter. Bei positiver Wutdauer muss auch der Endzeitpunkt in der Spielzeit positiv sein und in einen `i64` passen.

| SDK-Typ | Lesen | Ändern |
| --- | --- | --- |
| `CreeperFuse` | `live_creeper_fuse` | `live_creeper_fuse_edit` |
| `MobTimer` | `live_mob_timer` | `live_mob_timer_set` |
| `BeeTimers` | `live_bee_timers` | `live_bee_timers_edit` |

## Mob-Zustände {#mob-states}

Seit API 1.175 liest und ändert `calcite.mob_states`, was Mobs gerade tun. Zugriff und Schutz funktionieren wie bei den [Timern für Kreaturen](#mob-timers). Eine Änderung wirkt sofort, als käme sie von der KI des Mobs selbst. Bei eingeschalteter KI kann der nächste Tick sie wieder ändern. Ein Mob mit `NoAI` behält seine Haltung, seine Zähler laufen aber weiter. In diesem Beispiel setzt sich ein Panda hin und niest etwa eine halbe Sekunde später.

```calx
import calcite.{AbiError, Entity, LiveCtx}
import calcite.mob_states.{PandaEdit, PandaState}

pub fn sneeze_soon(ctx: LiveCtx, panda: Entity) ! AbiError {
    let now = try PandaState.read(ctx, panda)
    if now.rolling or now.sneezing { return }
    let edit = PandaEdit { sitting: some(true), sneezing: some(true), sneeze_ticks: some(10) }
    try edit.apply(ctx, panda)
}
```

`PandaEdit` und `FoxEdit` ändern nur die Felder, die du angibst. Ein `LIVE_FIELD_*` aus der Tabelle übergibst du an `MobState`. Mit `MobState.turn(ctx, cat, LIVE_FIELD_LYING, true)` legt sich zum Beispiel eine Katze hin. `is_on` liest, ob etwas eingeschaltet ist, und `count` liest eine Zahl.

| Mob | Lesen und ändern | Nur lesen |
| --- | --- | --- |
| Panda | `PandaState`, `PandaEdit` | |
| Fuchs | `FoxState`, `FoxEdit` | |
| Schnüffler | `SnifferState` | |
| Kupfergolem | `GolemState` | `LIVE_FIELD_SHEARABLE` |
| Lama | `Caravan` | `LIVE_FIELD_MAX_TEMPER` |
| Hilfsgeist | `AllayDance` | |
| Fledermaus | `bat_flight`, `fly_bat`, `LIVE_FIELD_RESTING` | |
| Delfin | `dolphin_treasure`, `lead_dolphin` | |
| Frosch | `frog_tongue`, `aim_frog_tongue` | |
| Katze | `LIVE_FIELD_LYING`, `LIVE_FIELD_HEAD_UP` | |
| Wolf | `LIVE_FIELD_INTERESTED` | `LIVE_FIELD_WET` |
| Pferd, Esel, Maultier, untotes Pferd | `LIVE_FIELD_REARING` | `LIVE_FIELD_MAX_TEMPER` |
| Eisbär | `LIVE_FIELD_REARING` | |
| Kamel | `LIVE_FIELD_DASHING` | `LIVE_FIELD_MAX_TEMPER` |
| Nautilus | `LIVE_FIELD_DASHING` | |
| Axolotl | `LIVE_FIELD_PLAYING_DEAD` | |
| Schreiter | `LIVE_FIELD_SHIVERING` | |
| Schildkröte | | `LIVE_FIELD_GOING_HOME`, `LIVE_FIELD_LAYING_EGG` |
| Kabeljau, Lachs, Tropenfisch | | `School` |
| Schaf, Mooshroom, Sumpfskelett, Schneegolem | | `LIVE_FIELD_SHEARABLE` |
| Schwefelwürfel | | `LIVE_FIELD_SHEARABLE`, `LIVE_FIELD_CAN_EXPLODE` |
| Jeder Mob | `LIVE_FIELD_AGGRESSIVE` | `mob_target`, `LIVE_FIELD_GONE_IN_PEACEFUL` |
| Enderman | `LIVE_FIELD_SCREAMING`, `LIVE_FIELD_STARED_AT` | |
| Wächter | `Laser` | `LIVE_FIELD_MOVING` |
| Magier | `Spell`, `wololo_target`, `set_wololo_target` | |
| Illusionist | `Spell` | |
| Hexe | `LIVE_FIELD_DRINKING_TICKS` | `LIVE_FIELD_DRINKING` |
| Hexe, Illager, Verwüster | `LIVE_FIELD_CELEBRATING`, `LIVE_FIELD_TICKS_OUTSIDE_RAID` | |
| Piglin | `dance_piglin`, `stop_piglin`, `LIVE_FIELD_DANCE_TICKS`, `LIVE_FIELD_CHARGING` | |
| Plünderer, Plagegeist, Ghast | `LIVE_FIELD_CHARGING` | |
| Wither | `WitherHead`, `LIVE_FIELD_PORTALS` | |
| Knarz | | `LIVE_FIELD_ACTIVE` |

Ein Panda hört nach 32 Ticks auf zu rollen und frisst nur, solange er sitzt und etwas hält. Ein Fuchs mit KI und ohne lebendes Ziel hört im nächsten Tick auf, sich zu ducken und den Kopf schief zu legen. Ein Axolotl mit KI stellt sich 200 Ticks lang tot. Ein Pferd bleibt auf den Hinterbeinen, bis du `LIVE_FIELD_REARING` ausschaltest, jemand aufsteigt oder es sich von selbst aufbäumt. Schaltest du `LIVE_FIELD_DASHING` ein, beginnt die Abklingzeit, aber es gibt keinen Schub. Den gibst du mit `live_entity_motion`. Bei `SnifferState.Digging` fällt nach 120 Ticks ein Samen heraus. `GolemState` bewegt nur die Arme eines Kupfergolems, keine Gegenstände.

Zum Tanzen braucht ein Hilfsgeist seine KI und einen Plattenspieler, der weniger als 10 Blöcke entfernt ist. Der Plattenspieler muss dafür nicht spielen. `AllayDance.start` ergibt bei jedem anderen Block `bad_argument` und bei einem Hilfsgeist ohne KI oder in Panik `conflict`. Er hört von selbst auf, wenn der Plattenspieler verstummt, zerstört wird oder zu weit weg ist.

`Caravan.join` nimmt ein Lama aus seiner Karawane und stellt es direkt hinter ein anderes. Steht dort schon eines, kommt `conflict` zurück, und `bad_argument`, wenn die Karawane dadurch zum Ring würde. Ist eines der betroffenen Lamas geschützt, ändert sich nichts. Vom Anschließen allein läuft ein Lama nicht los. Eines, das schon einer Karawane folgt, läuft hinter dem neuen Vorgänger weiter, solange das vorderste Lama an der Leine ist.

Eine Fledermaus sucht sich oft von selbst einen anderen Block. Rufe `fly_bat` daher in jedem Tick auf, wenn du sie lenken willst. `aim_frog_tongue` richtet nur die Zunge aus und frisst nichts. Ein gefütterter Delfin sucht beim Aufbruch einen neuen Schatz.

Der Angriff eines Wächters zählt ab -10. Sein Laser geht bei 0 an und trifft bei 80, bei einem Großwächter bei 60. `Laser.set_ticks` rückt den Angriff vor oder zurück, `Laser.turn` zeigt oder verbirgt nur den Laser. Ohne Ziel ergibt es `conflict`, die Ticks zu setzen oder den Laser einzuschalten. `LIVE_FIELD_DRINKING_TICKS` einer Hexe lässt sich nur ändern, während sie trinkt.

`Spell.show` hebt die Arme eines Illagers in der Farbe des Zaubers und zaubert nichts. `set_wololo_target` nimmt ein lebendes Schaf und zählt nur, während der Magier diesen Zauber wirkt. Ein Piglin hört früher auf zu tanzen, wenn er etwas zum Kämpfen findet. Die seitlichen Köpfe eines Withers schießen auf das Ziel, auf das du sie richtest, solange es in Sicht und höchstens 30 Blöcke entfernt ist. Der mittlere Kopf kehrt im nächsten Tick zum eigenen Ziel des Withers zurück.

`mob_target` ergibt none bei einem Ziel, das der Mob nicht mehr angreifen kann, etwa einem Spieler, der in den Kreativmodus gewechselt ist. Ein Wither geht erst durch Portale, wenn du `LIVE_FIELD_PORTALS` einschaltest. Das wird nicht gespeichert und ist daher wieder aus, wenn der Wither auf der anderen Seite herauskommt.

## Würfe mit der Angel {#fishing-casts}

`Cast` in `calcite.fishing` ist eine Momentaufnahme eines Wurfs mit der Angel. Sie enthält die UUID des Anglers, was der Haken gerade tut, die Entität daran, die Ticks, bis ein Fisch kommt, anbeißt oder entkommt, ob das Wasser als offen gilt, welches Glück und welchen Wert der Verzauberung Köder die Angel beim Auswerfen hatte und woraus spätere Wartezeiten gezogen werden. Das Lesen prüft kein Wasser, zieht keine Zufallszahl und lädt keinen Chunk.

`Cast.read(ctx, hook)` funktioniert in einer Region oder mit `whole_world`. Verwende es für den `hook` aus [`"fishing_hook_state"` und `"fishing_hook_progress"`](events.md#entities). Beim ersten hat der Haken noch den Zustand, den er gerade verlässt, trägt aber schon, was er dabei gefangen hat. Eine Live-Instanz verwendet `Cast.live(ctx, hook)` oder für den eigenen Wurf des Spielers `Cast.of(ctx, player)`. `of` ergibt `none`, wenn der Spieler in seiner Welt keine Leine ausgeworfen hat.

Für einen schwimmenden Haken läuft immer nur ein Countdown. `timer` ist `Wait`, bis sich ein Fisch zu nähern beginnt, `Approach`, bis er anbeißt, und dann `Bite`, bis er entkommt, jeweils mit den verbleibenden Ticks. Bei `none` zieht das Spiel die nächste Wartezeit im nächsten Tick, in dem der Haken im Wasser ist. Außerhalb des Wassers steht der Countdown still. Regen kann Warten und Annäherung beschleunigen, eine Überdachung kann beides verlangsamen. Richte dich daher nach den Meldungen und nicht nach der Uhr.

Nur eine Live-Instanz kann einen Wurf ändern. Dieses Beispiel verkürzt eine längere Wartezeit auf 100 Ticks.

```calx
import calcite.{AbiError, LiveCtx, Player}
import calcite.fishing.{Cast, CastTimer}

pub fn hurry(ctx: LiveCtx, player: Player) -> bool ! AbiError {
    let cast = try Cast.of(ctx, player) else return false
    let CastTimer.Wait(left) = cast.timer else return false
    if left <= 100 { return false }
    return try cast.retime(ctx, 100)
}
```

`retime` setzt den Countdown auf so viele Ticks und gibt nur dann `true` zurück, wenn ihn das geändert hat. Eine Wartezeit darf jeden Wert ab 1 annehmen, eine Annäherung 1 bis 80 und ein Biss höchstens so viele Ticks, wie er noch hat. `restart` beendet eine Annäherung oder einen Biss und zieht eine neue Wartezeit. Beides wirkt sofort. Den Rest erledigen die nächsten Ticks des Hakens, mit den üblichen Geräuschen, Partikeln und Meldungen. `restart` meldet keinen verpassten Biss. Mit Köder kann dabei null oder weniger herauskommen. Dann bleibt `timer` auf `none`, bis der Haken in einem Tick wieder im Wasser ist.

Beide vergleichen zuerst die Momentaufnahme mit dem Haken. Läuft inzwischen ein anderer Countdown oder hat er eine andere Zahl von Ticks übrig, ändern sie nichts und ergeben `conflict`. Lies den Wurf in jedem Tick und nach jeder Änderung neu. Der Angler muss mit diesem Wurf angeln können: Er muss leben, darf kein Zuschauer sein, braucht eine Angel in einer der beiden Hände und darf nicht weiter entfernt sein, als die Leine reicht. Ein Wurf, den es nicht mehr gibt, der ersetzt wurde oder in einer anderen Welt zurückblieb, ergibt `stale_handle`, ein nicht vollständig geladener Chunk `not_found` und ein Schutz am Haken oder beim Angler `conflict`. Auch ein belegter Haken ergibt `conflict`. Verarbeitet der Server Entitäten auf mehreren Threads, ist während `LIVE_CALL_ENTITY_TICK` jeder Haken belegt. Verwende dort `LIVE_CALL_TICK_END`.

`CastEdit` legt fest, woraus ein Wurf seine späteren Wartezeiten und Annäherungen zieht. Wende es noch im Tick des Auswerfens an, dann gilt es schon für die erste Wartezeit. In diesem Beispiel beginnt sich jeder Fisch eines Wurfs nach 40 bis 80 Ticks im Wasser zu nähern, egal mit welcher Angel und bei welchem Wetter.

```calx
import calcite.{AbiError, LiveCtx, Player}
import calcite.fishing.{Cast, CastEdit}

pub fn steady(ctx: LiveCtx, player: Player) -> bool ! AbiError {
    let cast = try Cast.of(ctx, player) else return false
    let edit = CastEdit { wait: some((40, 80)), lure: some(false), rain: some(false), sky: some(false) }
    return try edit.apply(ctx, cast.hook)
}
```

| `CastEdit` | In `Cast` | Wert des Spiels | Was es festlegt |
| --- | --- | --- | --- |
| `wait` | `wait_range` | 100 bis 600 | Die Ticks, bis sich ein Fisch zu nähern beginnt, vor dem Abzug durch Köder. Mindestens 1. |
| `approach` | `approach_range` | 20 bis 80 | Die Ticks, bis er anbeißt, von 1 bis 80. |
| `angle` | `angle_range` | 0 bis 360 | Wo er startet, in Grad von -360 bis 360. 0 liegt südlich vom Haken und 90 östlich. Von dort weicht er nach und nach ab. |
| `lure` | `lure_counts` | `true` | Ob Köder auf der Angel die Wartezeiten verkürzt. |
| `rain` | `rain_counts` | `true` | Ob Regen einen Fisch beschleunigt. |
| `sky` | `sky_counts` | `true` | Ob eine Überdachung ihn verlangsamt. |

Was du weglässt, bleibt, wie es ist. `apply` prüft zuerst die ganze Änderung und gibt nur dann `true` zurück, wenn sich etwas geändert hat. Der Angler muss wie oben mit dem Wurf angeln können, doch was der Haken gerade tut, spielt keine Rolle. Der laufende Countdown läuft weiter. Rufe also `restart` auf, um sofort aus dem neuen Bereich zu ziehen. Zählt Köder, muss die längste Wartezeit größer als `cast.lure` sein. Sonst käme nie ein Fisch, und `apply` ergibt `bad_argument`.

Diese Einstellungen gelten für jeden Fisch dieses Wurfs und gehen mit, wenn der Haken in eine andere Welt gelangt. Der nächste Wurf beginnt mit den Werten des Spiels. Ein Wurf, den niemand ändert, zieht dieselben Zufallszahlen wie ohne Plugin. Kein Plugin kann eine Annäherung oder einen Biss auslösen, die Dauer eines neuen Bisses wählen oder eine Entität an den Haken hängen, und `"projectile_launch"` kann diese Einstellungen nicht festlegen.

Nach `open_water` richtet sich die Beutetabelle. Das Spiel prüft das Wasser nur, während sich ein Fisch nähert oder anbeißt, und eine fehlgeschlagene Prüfung gilt, bis dieser Fisch weg ist. Sonst ist der Wert `true`, egal wie das Wasser beschaffen ist. `attached` ohne `caught` bedeutet, dass die Entität in einer anderen Region oder verschwunden ist, was der Haken in seinem nächsten Tick bemerkt. Weder die Countdowns noch die Einstellungen werden gespeichert.

| SDK | Funktion |
| --- | --- |
| `Cast.read` | `entity_fishing_hook` |
| `Cast.live` | `live_hook_state` |
| `retime` | `live_hook_timer_set` |
| `restart` | `live_hook_restart` |
| `CastEdit.apply` | `live_hook_edit` |

Eine Live-Instanz kann auch [an der Leine ziehen oder sie einholen](live-instance.md#entities).

## Aufrufe {#calls}

Jeder Aufruf, dem du eine Entität übergibst, kann auch mit `stale_handle` fehlschlagen, wenn sie nicht mehr existiert, oder mit `bad_handle`, wenn das Handle zu etwas anderem gehört. Für Änderungen brauchst du `world_write`. Eine neu gespawnte Entität kannst du noch im selben Aufruf ändern.

| Aufruf | Wirkung | Fehler |
| --- | --- | --- |
| `entity_snapshot(entity)` | Liest den Zustand der Entität wie oben beschrieben. | `stale_handle`, `out_of_region`. |
| `entity_weapon(entity)` | Liest die aktuelle Quelle und den optionalen Stapel. | `out_of_region`, `bad_argument` bei anderen Typen, `unsupported` oder `wrong_phase` bei fehlendem Zugriff auf die Ansicht, `budget_exceeded` über 1 MiB. Ist die Entität einem anderen Thread zugewiesen, liefert der Aufruf `conflict`. |
| `entity_fishing_hook(hook)` | Liest einen Angelhaken wie [`Cast.read`](#fishing-casts). | `bad_argument` bei einer anderen Entität. `out_of_region`. |
| `entities_in_box(world, box)` | Liefert zuerst die Spieler in der Reihenfolge ihres Beitritts, dann alle übrigen Entitäten nach Entitäts-ID sortiert. | `out_of_region`, wenn mindestens ein Chunk des Bereichs außerhalb der Region liegt. `bad_argument` bei vertauschten Grenzen oder mehr als 1024 Chunks. `stale_handle`, wenn die Welt nicht geladen ist. |
| `entity_filter(spec)` | Liefert den Filter für die Angaben in `spec`, einem NBT-Compound mit den optionalen Schlüsseln `types`, `type_tag` und `category`. Dasselbe `spec` ergibt immer denselben Filter. [`@entity_filter`](events.md#entity-filters) ruft die Funktion auf. | `bad_argument` bei einem unbekannten Schlüssel, einer unbekannten Kategorie oder einem Wert vom falschen Typ. `bad_layout`, wenn die Bytes kein NBT-Compound ergeben. `budget_exceeded` bei mehr als 64 Filtern in einem Plugin. `not_found` nach dem Laden für einen Filter, den das Plugin nie erstellt hat. |
| `entity_matches(entity, filter)` | Gibt an, ob eine Entität, auch ein Spieler, einem Filter entspricht. | `bad_handle` oder `stale_handle` bei einem Filter, der nicht dem Plugin gehört. `out_of_region`. |
| `entity_spawn(world, kind, at, nbt)` | Merkt wie `/summon` das Erzeugen einer Entität in dieser Region vor und gibt ihr Handle zurück. Für `nbt` übergibst du einen NBT-Compound mit Zusatzdaten oder lässt das Feld leer. | `denied`, wenn sich der Typ nicht beschwören lässt oder im Schwierigkeitsgrad „Friedlich“ unzulässig ist. `bad_argument` bei einer Position außerhalb der Welt, `nbt` mit `Passengers` oder bei einem Tag, das kein Compound ist. `bad_layout`, wenn die Bytes kein einzelnes NBT-Tag ergeben. `bad_handle` für ein `kind`, das kein Entitätstyp ist. `stale_handle`, wenn die Welt nicht geladen ist. `out_of_region`. `wrong_phase` bei einem `mob_ai`-Aufruf sowie in einem `"player_death"`-Handler, wenn der Spieler während des Entitäts-Ticks stirbt. |
| `entity_remove(entity)` | Entfernt eine Entität, ohne sie zu töten oder Gegenstände fallen zu lassen. | `denied` bei Spielern. `out_of_region`. |
| `entity_teleport(entity, to)` | Teleportiert eine lokale Entität. Verlässt ein Spieler dabei die Region, erfolgt die Übergabe an der Synchronisationsbarriere. | `bad_argument` bei einer Position außerhalb der Welt oder einem nicht endlichen Winkel. `bad_handle` oder `stale_handle` für die Welt. `denied` in einem `"player_teleport"`-Handler. `out_of_region`. |
| `entity_set_velocity(entity, velocity)` | Legt die Geschwindigkeit in Blöcken pro Tick fest. | `bad_argument`, wenn eine Komponente nicht endlich ist oder außerhalb von −10 bis 10 liegt. `out_of_region`. |
| `entity_swing(entity, hand, kind, duration, to_self)` | Merkt einen Schwung vor, ohne die Angriffsstärke zurückzusetzen. Haupthand 0, Nebenhand 1. Art 0 ohne Animation, 1 für einen Schlag, 2 für einen Stich. Dauer in Ticks. Mit `to_self` sieht auch der Spieler die Bewegung. In der ersten Hälfte eines früheren Schwungs, oder wenn sich der Gegenstand in der Hand des Spielers nicht schwingen lässt, gelingt der Aufruf ohne Schwung. Ein Schwung lässt sich nicht vorzeitig beenden. Ein langer verdeckt daher die Hälfte seiner Dauer alle anderen Schwünge des Wesens. | `bad_argument`, wenn das Wesen nicht lebt, Hand oder Art unbekannt sind oder die Dauer negativ ist. `out_of_region`. |
| `projectile_hit_entity(projectile, target, use_point, at)` | Fordert einen Treffer auf eine andere Entität an. Vor `projectile_hit` prüft der Server erneut beide Entitäten, ihre Chunks, die Region und den Schutz. Bei Abbruch fliegt das Projektil am Ziel vorbei. Nichts passiert, wenn das Projektil das Ziel im Flug nicht treffen könnte: ein Gegenstand oder eine Markierung, ein Spieler, den der Besitzer nicht verletzen darf, ein Pfeil, der in einem Block steckt, oder ein Dreizack, der seinen Schaden schon verursacht hat. Der Punkt legt den Ort des Spielereignisses beim Aufprall fest, ohne das Projektil zu versetzen oder den Flug fortzusetzen. | `bad_argument` bei einem ungültigen Punkt oder wenn die Quelle kein Projektil oder selbst das Ziel ist. `out_of_region` bei verschiedenen Welten oder einem Punkt außerhalb der Region. |
| `entity_damage(entity, amount, source, attacker)` | Fügt wie `/damage` nach den Schadensregeln des Servers Schaden zu. `source` gibt die Schadensart an, `attacker` einen Mob aus dieser Region oder das Null-Handle, falls es keinen Angreifer gibt. Der Schaden wird keinem Spieler zugerechnet. Hat ein Spieler den Mob in den letzten 100 Ticks verletzt, zählt die Tötung trotzdem für ihn. | `bad_argument` bei negativem oder nicht endlichem Schaden, wenn `source` keine Schadensart ist oder wenn ein Spieler oder ein gezähmtes Tier mit Besitzer angreift. `out_of_region`. |
| `entity_damage_with(entity, amount, source, context)` | Reiht einen Treffer mit `DamageSource` ein. `damage_type` ist das Handle der Schadensart. `direct` gibt die direkte Entität an, `attacker` den Angreifer und Flag 512 eine Position. Weitere Flags und `reserved` müssen null sein. Übergib ein Netzwerk-NBT-Compound von bis zu 4096 Byte. Der Treffer zählt auch, wenn `direct` oder `attacker` bis dahin verschwunden ist, etwa ein Schneeball nach seinem eigenen Treffer. API 1.128. | `bad_argument` bei ungültiger Quelle, Menge oder Länge. `bad_layout` bei ungültigem NBT. `out_of_region`. Im eigenen Zug eines Mobs nicht verfügbar. |
| `entity_hurt_animation(entity, yaw, viewer, to_self)` | Merkt einen sichtbaren Treffer ohne Schaden oder Rückstoß vor. Pro Aufruf lässt sich ein Empfänger wählen, `none` steht für alle Spieler, die die Entität verfolgen. Spieler verfolgen sich nicht selbst, daher zeigt erst `to_self` den Treffer auch dem betroffenen Spieler. `yaw` gibt an, woher der Treffer kommt, in Grad von vorn im Uhrzeigersinn. Der Wert neigt die Kamera des betroffenen Spielers, alle anderen sehen bei jedem Winkel dieselbe Animation. | `bad_argument` bei einer nicht lebenden Entität oder einem nicht endlichen Winkel. `stale_handle` für einen Empfänger, der gegangen oder tot ist. `out_of_region`, wenn Entität oder Empfänger außerhalb der Region ist. |
| `entity_heal(entity, amount)` | Heilt die Entität höchstens bis zu ihrer maximalen Gesundheit. | `bad_argument` bei einem negativen oder nicht endlichen Wert. `out_of_region`. |
| `entity_add_effect(entity, effect, duration, amplifier, flags)` | Fügt einen Statuseffekt hinzu. `duration` gibt die Dauer in Ticks an, −1 steht für unbegrenzte Dauer. Für `flags` gilt 1 für Umgebungseffekte, 2 für sichtbare Partikel und 4 für ein sichtbares Symbol. | `bad_argument` bei einer Dauer von 0 oder unter −1, einer Verstärkerstufe außerhalb von 0 bis 255 oder einem unbekannten Flag. `out_of_region`. |
| `entity_remove_effect(entity, effect)` | Entfernt einen Statuseffekt. | `bad_argument`, wenn der angegebene Wert kein Statuseffekt ist. `out_of_region`. |
| `entity_nbt_read(entity)` | Liefert die NBT-Daten der Entität wie bei `/data get entity`. | `out_of_region`. `budget_exceeded` bei mehr als 1 MiB. |
| `entity_nbt_merge(entity, nbt)` | Führt die übergebenen NBT-Daten wie bei `/data merge entity` mit denen der Entität zusammen. | `denied` bei Spielern. `bad_layout`, wenn die Bytes kein einzelnes NBT-Tag ergeben, `bad_argument`, wenn das Tag kein Compound ist. `out_of_region`. `budget_exceeded` bei mehr als 1 MiB. |
| `entity_nbt_remove(entity, name)` | Entfernt beim Ausführen ein Feld. `CustomName` entfernt zum Beispiel den Namen. Punkte gehören zum Namen. Fehlt das Feld, passiert nichts. Beim nächsten Speichern kann die Entität einen Standardwert schreiben. Ohne `Item` verschwindet ein fallengelassener Gegenstand. | `denied` bei einem Spieler sowie für `id`, `UUID` oder `Pos`. `bad_argument` bei einem leeren Namen oder mehr als 65535 Byte. `out_of_region`. |

Darf ein Aufruf keine Entitäten ändern, etwa bei einer Berechtigungsprüfung, geben Änderungsversuche `wrong_phase` zurück. In einem `"mob_ai"`-Aufruf kannst du von den bereits vorhandenen Entitäten nur den gerade handelnden Mob ändern ([Mob-KI](providers.md#mob-ai)).

Beim Lesen erhältst du auch die NBT-Daten von Spielern und die gespeicherten Schlüssel eigener Entitäten. Beim Zusammenführen bleibt die UUID der Entität erhalten. Wie beim entsprechenden Befehl kannst du damit keine Spieler ändern. Selektoren akzeptieren registrierte Typen, etwa `@e[type=my_plugin:wisp]`. Hat ein gespeicherter Schlüssel denselben Namen wie ein eigener Datenslot, übernimmt der Slot den Wert, sofern er zu seinem Codec passt.

Klickt ein Spieler auf eine Glocke, lässt dieses Plugin alle Mobs im Umkreis von 8 Blöcken um die Glocke leuchten:

```calx
import calcite.{AbiError, BlockBox, BlockPos, Entity, REGISTRY_MOB_EFFECT, RegionCtx, World}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event}

@plugin(id: "bellglow", name: "Bell glow", version: "0.1.0")
pub struct BellGlow {
    ring: Ring
}

const LIVING: u32 = 64
const PLAYER: u32 = 128

@on("player_interact_block")
pub fn ring(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let at = e.get<BlockPos>("pos") else return
    let here = try ctx.player_location(player)
    let world = World { raw: here.world }
    let clicked = try ctx.block_state_name(try ctx.block_get(world, at))
    if not clicked.starts_with("minecraft:bell") { return }
    let glowing = try ctx.id_resolve(REGISTRY_MOB_EFFECT, String("minecraft:glowing"))
    let box = BlockBox { min_x: at.x - 8, min_y: at.y - 8, min_z: at.z - 8, max_x: at.x + 8, max_y: at.y + 8, max_z: at.z + 8 }
    for near in try ctx.entities_in_box(world, box) {
        if near.flags & LIVING == 0 or near.flags & PLAYER != 0 { continue }
        try ctx.entity_add_effect(Entity { raw: near.entity }, glowing, 200, 0, 0)
    }
}
```

Das Plugin benötigt `events` und `world_write`. Am Rand einer Region kann der Suchbereich über die Regionsgrenze hinausragen. Dann schlägt `entities_in_box` mit `out_of_region` fehl.

## Schaden und Erholung {#damage-and-recovery}

Rufe `explain_hit` in einem Handler für `entity_damage` auf, um einen einzelnen Treffer zu untersuchen. Das Ereignisfeld `amount` gibt den Schaden vor der Wirkung von Schild und Rüstung an. Während der Abklingzeit kann es nur den Anteil enthalten, der die Schwelle des vorherigen Treffers übersteigt.

```calx
import calcite.{AbiError, LOG_LEVEL_DEBUG, RegionCtx}
import calcite.hits.{HitDetails}
import calcite.kit.{Event}

pub fn explain_hit(ctx: RegionCtx, e: Event) ! AbiError {
    let amount = e.get<f32>("amount") else return
    let hit = try HitDetails.read(ctx)
    try ctx.log(LOG_LEVEL_DEBUG, "amount={amount} projectile={hit.projectile()} bypasses_armor={hit.bypasses_armor()}")
}
```

`HitDetails.read(ctx)` funktioniert auch in `entity_death` und `player_death`. Die sichtbare Position in `origin` kann von der direkt treffenden Entität stammen. `explicit_origin()` liefert nur einen beim Treffer ausdrücklich angegebenen Punkt. Beide lassen Positionen außerhalb deiner Region aus.

Mit `world_write` kannst du über `HitRequest.queue(ctx, target, amount)` einen Treffer mit einem registrierten `damage_type` einreihen. Wenn du `attacker` angibst, musst du auch eine Entität in `direct` angeben. Beide dürfen weder Spieler noch Tiere mit Besitzer sein. Der Server wendet die Schadensregeln an und der Treffer kann noch abgebrochen werden.

Verwende `Recovery.read(ctx, entity)` in einem Regions- oder Serveraufruf und `Recovery.live(ctx, entity)` in einem Live-Aufruf. Bei Spielern, Mobs und Rüstungsständern ist `last_hurt` die Schwelle für einen erneuten Treffer. Sie kann vom tatsächlichen Verlust an Gesundheit abweichen.

Änderst du nur die Anzahl, bleibt der Timer erhalten. Setze beides in einem Live-Aufruf auf null, um steckende Pfeile und Stacheln sofort zu entfernen. Dabei bleiben `damage_cooldown` und `last_hurt` unverändert. Die Funktion gibt nur dann true zurück, wenn sich etwas geändert hat.

```calx
import calcite.{AbiError, Entity, LiveCtx}
import calcite.hits.{RecoveryEdit}

pub fn clear_marks(ctx: LiveCtx, entity: Entity) -> bool ! AbiError {
    let edit = RecoveryEdit {
        arrows: some(0), arrow_ticks: some(0),
        stingers: some(0), stinger_ticks: some(0),
    }
    return try edit.apply(ctx, entity)
}
```

| SDK | ABI |
|---|---|
| `HitDetails.read` | `event_damage_details` |
| `Recovery.read` | `entity_recovery` |
| `Recovery.live` | `live_entity_recovery` |
| `RecoveryEdit.apply` | `live_entity_recovery_edit` |

## Entitätsvorlagen {#entity-templates}

`EntityTemplate.parse(ctx, text)` liest bis zu 64 KiB SNBT mit höchstens 64 Verschachtelungsebenen. Wenn du bereits einen Verbund hast, verwende `EntityTemplate.from_nbt(ctx, tag)`. Beide lösen die Zeichenkette `id` als Entitätstyp auf. `id()` liefert den vollständigen Namen und `nbt()` eine neue Kopie. Du kannst die Vorlage zwischen Aufrufen aufbewahren.

```calx
import calcite.{AbiError, Entity, RegionCtx, Vec3, World}
import calcite.entity_templates.{EntityTemplate}

pub fn pig(ctx: RegionCtx, world: World, at: Vec3) -> Entity ! AbiError {
    let pet = try EntityTemplate.parse(ctx, #"{id:pig,Tags:['pet']}"#)
    return try pet.spawn(ctx, world, at)
}
```

Gib die Position beim Erzeugen an. Vorlagen erlauben kein `Pos`, `leash` oder `RaidId` auf der obersten Ebene. `UUID`, `UUIDMost`, `UUIDLeast`, `Passengers`, `Riding` und `RootVehicle` sind auf jeder Ebene reserviert, auch in eigenen Daten. Andere Verweise, etwa ein Besitzer, ein Team oder die Erinnerungen des Gehirns, werden unverändert kopiert.

`spawn` löst den Namen erneut auf und ruft `entity_spawn` in einer Region oder auf dem Server mit `whole_world` auf. Es braucht `world_write`. Bei einer ID ohne weitere Daten gelten die üblichen Standardwerte. Beim Einlesen wird nicht geprüft, ob sich der Typ beschwören lässt. Jede angenommene Anfrage reserviert ein neues Handle. Die Welt kann die Erzeugung nach dem Aufruf noch ablehnen.

## Anzeige- und Interaktionsentitäten {#displays-and-interactions}

`calcite.displays` bearbeitet gespeicherte Entitäten für alle, die sie sehen. Verwende `RegionCtx` oder `ServerCtx` mit `whole_world`. Erstellen und Bearbeiten erfordern `world_write` und wirken am Ende des Schritts. Für eine Anzeige, die nur ein Spieler sieht, eignet sich ein virtuelles Objekt.

`DisplayState.read` liefert Transformation, Beleuchtung und Inhalt. Breite und Höhe einer Anzeige bestimmen, wann der Client sie ausblendet. Bei einer Interaktion ändern sie die Trefferbox. `Interaction.read` liefert auch den letzten Angriff und die letzte Benutzung, sofern vorhanden jeweils mit Spieler-UUID und Spieltick.

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.displays.{DisplayContent, DisplayEdit, DisplayState, InteractionEdit}
import calcite.kit.{Text}

pub fn label(ctx: RegionCtx, panel: Entity, button: Entity, name: String) ! AbiError {
    let current = try DisplayState.read(ctx, panel)
    let DisplayContent.Text(_, previous) = current.content else return
    var style = previous.copy()
    style.shadow = true
    try DisplayEdit { text: some(Text.plain(name)), style: some(style) }.apply(ctx, panel, 0)
    try InteractionEdit { response: some(true) }.apply(ctx, button)
}
```

Das letzte Argument von `DisplayEdit.apply` legt die Startverzögerung der Interpolation in Ticks neu fest. Der Server sendet sie an die Betrachter und speichert sie nicht. `teleport_duration` nimmt 0 bis 59 Ticks an. `Brightness` setzt Blocklicht und Himmelslicht auf jeweils 0 bis 15. `clear_brightness` entfernt die Vorgabe, dann gilt wieder das Licht der Welt. Der Editor lehnt negative Maße und Dauern, nicht endliche Transformationen und Drehquaternionen der Länge null ab.

`DisplayEdit.update` stellt die Einstellungen für eine vorhandene Anzeigeentität über `entity_display_update` in die Warteschlange, ohne den Inhalt neu zu laden. Dafür brauchst du `world_write`. Das Beispiel gibt die bisherige Startverzögerung zurück und ersetzt die Transformation durch eine gleichmäßige Skalierung um den Faktor 2.

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.displays.{DisplayEdit, interpolation_delay}

pub fn resize_display(ctx: RegionCtx, panel: Entity) -> i32 ! AbiError {
    let previous = try interpolation_delay(ctx, panel)
    let matrix: [f32; 16] = [
        2.0, 0.0, 0.0, 0.0,
        0.0, 2.0, 0.0, 0.0,
        0.0, 0.0, 2.0, 0.0,
        0.0, 0.0, 0.0, 1.0,
    ]
    let edit = DisplayEdit { interpolation_duration: some(10) }
    try edit.update(ctx, panel, some(0), some(matrix))
    return previous
}
```

Gib mindestens eine Einstellung an. Lass `text`, `block`, `style` und `item_display` weg. Für `matrix` übergibst du 16 `f32`-Werte zeilenweise und lässt `transformation` weg. Mit `clear_brightness` gilt wieder das Licht der Welt. Setze `glow_color_override` auf `some(-1)`, um die vorgegebene Leuchtfarbe zu entfernen.

`interpolation_delay` liest über `entity_display_delay` die aktuelle Startverzögerung auf dem Server in Ticks mit Vorzeichen. Wie viel Zeit auf dem Client verbleibt, lässt sich daraus nicht ablesen. Ohne `start_interpolation` behält der Client den Startzeitpunkt. Änderungen an `width`, `height`, `view_range`, `glow_color_override` und `teleport_duration` stören eine laufende Animation dann nicht. Änderungen an der Transformation, an `billboard`, `brightness`, den Schatteneinstellungen oder `interpolation_duration` lassen sie springen. Um diese Werte mittendrin zu ändern, übergib `some(0)` als Verzögerung und setze `interpolation_duration` auf die verbleibenden Ticks. `DisplayEdit.update` funktioniert auch mit einer Anzeigeentität, die derselbe Aufruf erzeugt hat oder die ein Handler für `entity_spawn` erhält. Jede ausdrücklich gesetzte Verzögerung startet sie neu, selbst bei einer erneuten Null. Warte nach dem Setzen von `teleport_duration` eine Aktualisierung der Entitätsverfolgung ab, bevor du die Anzeigeentität bewegst.

`entity_display_update` erwartet ein namenloses NBT-Compound mit höchstens 4096 Bytes. Verwende die Feldnamen der gespeicherten Daten und bei Bedarf das zusätzliche Int-Feld `start_interpolation`. `interpolation_duration`, `teleport_duration` und `glow_color_override` sind Int-Werte. `billboard` ist ein String. `view_range`, `shadow_radius`, `shadow_strength`, `width` und `height` sind endliche, nicht negative Float-Werte. Übergib für `brightness` ein Compound mit den Int-Feldern `block` und `sky` oder zum Zurücksetzen den Byte-Wert `0b`. `transformation` nimmt eine Liste mit 16 zeilenweise angeordneten Float-Werten oder ein Compound mit vier Float-Listen an. `translation` und `scale` haben je 3 Einträge, `left_rotation` und `right_rotation` je 4.

Verwende `DisplayEdit.spawn` mit `DisplayKind.Item(some(stack))` für ein `ItemEdit`. Später lässt sich `item_display` ändern, während der Stapel erhalten bleibt. Das Zusammenführen von Gegenstandskomponenten kann einen Stapel nicht zuverlässig ersetzen. Für eine Blockanzeige gib ein aufgelöstes `BlockData` an.

## Anweisungen an Mobs {#mob-orders}

Ein Plugin kann einem Mob sagen, was er tun soll, ohne seine KI zu ersetzen. `mob_navigate`, `mob_stop`, `mob_look_at`, `mob_set_target` und `mob_attack` funktionieren in Ereignissen, Aufgaben und Befehlen für jeden Mob der Region. Nötig sind die Berechtigung `providers` und ein Host ab 1.45. Dieses Plugin schickt Eisengolems einem Spieler hinterher, der einen anderen angreift:

```calx
import calcite.{AbiError, BlockBox, Entity, RegionCtx, RegistryEntry, World}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event}

@plugin(id: "golemguard", name: "Golem guard", version: "0.1.0", api: "1.45")
pub struct GolemGuard {
    attacked: Attacked
}

const PLAYER: u32 = 128

// Iron golems within 16 blocks go after a player who hits another player. Ones a player built don't.
@on("player_attack_entity")
pub fn attacked(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let hit = e.get<i64>("entity") else return
    let victim = try ctx.entity_snapshot(Entity { raw: u64.wrap(hit) })
    if victim.flags & PLAYER == 0 { return }
    let world = World { raw: (try ctx.player_location(player)).world }
    let (x, y, z) = (i32.saturate(victim.x), i32.saturate(victim.y), i32.saturate(victim.z))
    let box = BlockBox { min_x: x - 16, min_y: y - 16, min_z: z - 16, max_x: x + 16, max_y: y + 16, max_z: z + 16 }
    for near in try ctx.entities_in_box(world, box) {
        if near.flags & PLAYER != 0 or try ctx.id_name(RegistryEntry { raw: near.kind }) != "minecraft:iron_golem" { continue }
        try ctx.mob_set_target(Entity { raw: near.entity }, some(try ctx.player_entity(player)))
    }
}
```

Der Mob befolgt eine Anweisung einmal, bei seinem nächsten KI-Schritt. Seine eigenen KI-Ziele oder sein Brain laufen weiter und können Weg oder Angriffsziel danach ändern. Soll er dabei bleiben, gib die Anweisung erneut. Pro Art zählt die letzte Anweisung. Ersetzt oder umhüllt ein [`"mob_ai"`-Provider](providers.md#mob-ai) den Typ, haben Anweisungen aus seinem `act` Vorrang vor gleichartigen Anweisungen von hier.

Eine Anweisung verfällt, wenn der Mob in seinem nächsten Zug keinen KI-Schritt ausführt, etwa mit `NoAI`, oder wenn sein Chunk keine Entitäten tickt. Solange `/tick freeze` aktiv ist, wartet sie. Was kein Mob ist, ergibt `unsupported`, ebenso ein Enderdrache und ein Mannequin. Ein Mob in einer anderen Region ergibt `out_of_region`. Welche Ziele ein Mob annimmt und was `mob_attack` treffen kann, ist wie bei der [Mob-KI](providers.md#mob-ai).

### Routen von Mobs {#mob-routes}

`Route.find` liefert die Route, die ein Mob mit seiner Größe, seinen Wegkosten und seinen Grenzen zu einem Block nehmen würde. Dabei bewegt sich nichts. `Route.current` liefert die Route, auf der der Mob gerade ist, und `follow` schickt ihn auf eine Route. Diese Funktion schickt einen Mob nur dann zu einem Tor, wenn er über höchstens 24 Blöcke bis auf 2 Blöcke herankommt:

```calx
import calcite.{AbiError, BlockPos, Entity, RegionCtx}
import calcite.routes.{Route}

pub fn send_to_gate(ctx: RegionCtx, mob: Entity, gate: BlockPos) -> bool ! AbiError {
    let route = try Route.find(ctx, mob, gate, reach: 2) else return false
    if not route.arrives or route.nodes.len() > 24 { return false }
    try route.follow(ctx, mob, speed: 1.25)
    return true
}
```

Eine Suche beginnt dort, wo der Mob ist. Läuft er, muss er dafür am Boden oder in einer Flüssigkeit sein oder auf etwas reiten. Die Suche liest nur geladene Chunks und besucht wie die eigenen Suchen des Mobs höchstens `most_nodes` Blöcke. Ist das Ziel unerreichbar, ist `arrives` false und die Route endet so nah, wie die Suche kam. Du bekommst `none`, wenn es keine Route gibt, der Mob gerade keine suchen kann oder das Ziel außerhalb der Weltgrenze oder in einem nicht geladenen Chunk liegt. Für eine Route zu einer Entität übergibst du den Block, in dem sie steht. Jede Suche kostet so viel wie eine des Mobs selbst. Starte also nicht in jedem Tick eine für jeden Mob.

Eine Route ist eine Momentaufnahme. Blöcke ändern sich und der Mob bewegt sich. Deshalb sucht er die Route beim Losgehen erneut und geht nur, wenn sie noch am selben Block endet. Sonst macht er weiter wie bisher. Eine Anweisung liefert kein Ergebnis. Lies `Route.current` in einem späteren Tick, um zu sehen, ob der Mob losgegangen ist. `follow` ist eine Anweisung derselben Art wie `mob_navigate` und `mob_stop`.

`Route.start` sucht und schickt den Mob in einem Aufruf los und gibt zurück, ob er geht. Der Mob nimmt die Route bei der Rückkehr aus dem Aufruf. Die Antwort stimmt also, solange derselbe Aufruf nicht auch die Welt auf seinem Weg ändert. Sie ist false, wenn es keine Route gibt, das Ziel außerhalb der Weltgrenze oder in einem nicht geladenen Chunk liegt oder der Mob jetzt nicht losgehen kann, etwa mit `NoAI`. Danach können seine eigenen Ziele den Weg wieder ändern, wie nach jeder Anweisung.

`RouteRules.read` liefert, wie sich der Mob fortbewegt, welche Grenzen er hat und was seine Routen dürfen. `RouteEdit` ändert, was sie dürfen. Mit `floats` führen Routen an der Wasseroberfläche entlang statt am Grund. Mit `opens_doors` führen sie durch geschlossene Holztüren und mit `passes_doors` durch offene Türen. So meiden die Routen eines Mobs jede Tür:

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.routes.{RouteEdit, RouteRules}

pub fn avoid_doors(ctx: RegionCtx, mob: Entity) -> bool ! AbiError {
    let rules = try RouteRules.read(ctx, mob)
    if not rules.passes_doors { return false }
    try RouteEdit { passes_doors: some(false) }.apply(ctx, mob)
    return true
}
```

Eine Änderung gilt bei der Rückkehr aus dem Aufruf, und zwar für die nächste Route, die der Mob sucht. Eine Route durch eine geschlossene Tür öffnet sie nicht. Dafür braucht der Mob eine KI, die das tut, wie sie ein Dorfbewohner hat. Eine Kuh bleibt davor stehen. Die Einstellungen gelten, solange der Mob geladen bleibt, und werden nicht gespeichert. Manche setzt das Spiel selbst, etwa die Türen eines Dieners bei einem Überfall, und ersetzt damit deine.

| Funktion | SDK | Funktioniert in |
| --- | --- | --- |
| `mob_route` | `Route.current` | Aufrufen in `region` und `server` |
| `mob_find_route` | `Route.find` | Aufrufen in `region` und `server` |
| `mob_navigation` | `RouteRules.read` | Aufrufen in `region` und `server` |
| `mob_start_route` | `Route.start` | Aufrufen in `region`, mit `providers` |
| `mob_follow_route` | `Route.follow` | Aufrufen in `region`, mit `providers` |
| `mob_set_navigation` | `RouteEdit.apply` | Aufrufen in `region`, mit `providers` |

Diese Funktionen gibt es seit API 1.177. Was `mob_navigate` nicht befolgen kann, ergibt `unsupported`. Das gilt auch für `mob_find_route`, wenn ein Plugin für den Mob-Typ [die Wege sucht](providers.md#pathfinding). Ein solcher Mob folgt auch keiner Route. In den Aufrufen eines Providers, etwa `mob_ai`, ergeben die Abfragen und `mob_start_route` `wrong_phase`. Bei einem Ereignis mitten im Zug eines Mobs, etwa Schaden, den er verursacht, können sie `conflict` ergeben. Frag dann aus einer Aufgabe im nächsten Tick.

### Verhalten von Mobs {#mob-behavior}

`Behavior.read` sagt dir, ob ein Mob von sich aus handelt, ob er auf Friedlich verschwindet, ob er im Tageslicht steht und wie er den Kopf dreht. `BehaviorEdit` ändert die ersten beiden. So stellst du einen Mob ab und behältst ihn auch auf Friedlich:

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.mob_behavior.{Behavior, BehaviorEdit, Peaceful}

pub fn park(ctx: RegionCtx, mob: Entity) -> bool ! AbiError {
    if not (try Behavior.read(ctx, mob)).acts { return false }
    try BehaviorEdit { acts: some(false), peaceful: some(Peaceful.Stays) }.apply(ctx, mob)
    return true
}
```

Ein Mob, der nicht handelt, verfolgt keine KI-Ziele, befolgt keine Anweisungen und sucht keine Wege. Er bewegt sich weiterhin, wenn er geschoben oder getroffen wird oder fällt, anders als ein Mob mit `NoAI`, und schwimmt oben, wenn seine KI-Ziele das täten. Beides wird mit dem Mob gespeichert und gilt, bis ein Plugin es zurücknimmt. `Peaceful.ByType` stellt das Verhalten seines Typs wieder her.

`in_daylight` ist die Prüfung, mit der das Spiel Untote in Brand setzt: hell an den Augen des Mobs, unter freiem Himmel, trocken und nicht in Pulverschnee. Sie lässt den Zufall jedes Ticks weg und gilt für jeden Mob an so einer Stelle, auch für einen, der nie brennt.

`mob_look` ist `mob_look_at` mit deiner eigenen Geschwindigkeit. `turn` gibt an, um wie viele Grad sich der Kopf pro Tick dreht, und `tilt`, um wie viele er höchstens nach oben oder unten geht, beide von 0 bis 180. `head_turn` und `head_tilt` sind die Werte, die der Mob von sich aus nutzt.

| Funktion | SDK | Funktioniert in |
| --- | --- | --- |
| `mob_behavior` | `Behavior.read` | Aufrufen in `region` und `server` |
| `mob_set_behavior` | `BehaviorEdit.apply` | Aufrufen in `region`, mit `providers` |
| `mob_look` | `ctx.mob_look` | Aufrufen in `region`, mit `providers` |

Auch diese Funktionen gibt es seit API 1.177. Was kein Mob ist, ergibt `unsupported`, ebenso ein Enderdrache und ein Mannequin. In den Aufrufen eines Providers ergibt `mob_behavior` `wrong_phase`.

## Ausrüstung von Kreaturen {#mob-equipment}

`WornEquipment.read` liest die Ausrüstung eines Lebewesens außer Spielern, auch von Rüstungsständern und Schaufensterpuppen. Verwende bei einer Live-Instanz `live`. Die Gegenstände sind Kopien. `ItemEquipment.read` berücksichtigt Änderungen am Stapel. `ItemEquipment.defaults(ctx, id)` liefert die Vorgaben eines neuen Gegenstands. Ohne Vorgabe wählt `preferred_slot()` die Haupthand. Das Beispiel zählt passende Modifikatoren, auch ausgeblendete. Die Anzahl gibt keinen Rüstungswert an. Die Liste zeigt auch Modifikatoren, die nicht wirken: Ein späterer mit demselben Attribut und derselben ID ersetzt einen früheren, und ein zerbrochener Gegenstand wendet keinen an.

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.equipment.{ItemEquipment, Slot, WornEquipment}

pub fn boot_modifiers(ctx: RegionCtx, entity: Entity) -> usize ! AbiError {
    let gear = try WornEquipment.read(ctx, entity)
    let boots = try gear.item(ctx, Slot.Feet) else return 0
    let stats = try ItemEquipment.read(ctx, boots)
    return stats.for_attribute("minecraft:armor", some(Slot.Feet)).len()
}
```

Mit `ModifierEdits` änderst du mehrere Modifikatoren an einer unabhängigen Kopie vom Typ `ItemEdit`. Das Beispiel entfernt einen früheren Rüstungsbonus, falls vorhanden, und fügt auf dem Platz für die Füße einen Rüstungspunkt hinzu. Ist `trail:boots` für `armor` schon vorhanden, schlägt die Änderung fehl. Um das Inventar zu ändern, schreibst du den Gegenstand separat zurück.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.equipment.{EquipmentModifier, ModifierDisplay, ModifierEdits}
import calcite.items.{ItemEdit, Modifier}

pub fn upgrade_boot_bonus(ctx: RegionCtx, item: mut ItemEdit) -> bool ! AbiError {
    let bonus = Modifier { attribute: "armor", id: "trail:boots", amount: 1.0, slot: "feet" }
    let edits = ModifierEdits {
        remove: [(String("armor"), String("trail:old_boots"))],
        insert: [EquipmentModifier { modifier: bonus, display: ModifierDisplay.Default }],
    }
    return try edits.apply(ctx, mut item)
}
```

Das Paar aus Attribut und Modifikator-ID kennzeichnet einen Eintrag. Namen ohne Namensraum und Namen mit führendem `:` verwenden `minecraft`. Verschiedene Attribute können dieselbe ID verwenden. `insert` hängt neue Einträge in der angegebenen Reihenfolge an. `update` erfordert ein vorhandenes Paar und ändert Betrag, Operation und Ausrüstungsplatz. Darstellung und Listenposition bleiben erhalten. `ItemEdit.modifier` fügt weiterhin einen einzelnen Eintrag hinzu oder aktualisiert ihn.

`remove` nimmt Paare entgegen. `remove_slots` entfernt jeden Eintrag vollständig, der für einen der gewählten Plätze gilt. `any` umfasst alle Plätze, `hand` beide Hände und `armor` auch den Körper, ausgenommen den Sattel. Andere Einträge behalten ihre Reihenfolge. Einzelne Änderungen scheitern bei doppelten Paaren, beim Aktualisieren eines gleichzeitig über den Platz entfernten Eintrags oder bei unbekannten Feldern in einem ausstehenden Eintrag oder seiner Darstellung. Verwende `replace` allein, um eine geordnete Liste festzulegen, Duplikate zu bereinigen oder mit `some([])` alle Modifikatoren zu entfernen. Für die Darstellung stehen `Default`, `Hidden` und `Override(Tag)` mit eigenem, auf Wunsch formatiertem Text zur Wahl.

`apply` prüft zuerst den gesamten bearbeiteten Gegenstand. Bei einem Fehler bleiben die bisherigen Änderungen erhalten. Nur wenn sich die wirksame Liste ändert, erhältst du true. Eine leere Änderung, eine Entfernung ohne Treffer oder eine gleichwertige Liste ergibt false und lässt geerbte Werte und ausstehende Änderungen unangetastet.

`MobEquipment.read(ctx, mob)` erfasst die gespeicherte Ausrüstung einer Kreatur und die Grundchancen, mit denen sie diese fallen lässt. Verwende `RegionCtx` oder `ServerCtx` mit `whole_world`. Die Entitätsdaten dürfen höchstens 1 MiB groß sein. Für Spieler, Rüstungsständer und Schaufensterpuppen gibt es diese Würfe nicht. `occupied()` listet die belegten Plätze in Spielreihenfolge auf, zuerst die Hände, dann die Rüstung von den Füßen bis zum Kopf, Körperpanzer und Sattel. `item(ctx, slot)` liefert eine unabhängige Kopie des Gegenstands oder `none`.

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.equipment.{MobEquipment, Slot}

pub fn keep_sword(ctx: RegionCtx, mob: Entity) ! AbiError {
    var gear = try MobEquipment.read(ctx, mob)
    let hand = try gear.item(ctx, Slot.MainHand) else return
    if hand.item_id() != "minecraft:iron_sword" { return }
    try gear.set_drop_chance(Slot.MainHand, 2.0f32)
    try gear.apply(ctx)
}
```

Bei einer Grundchance von `0` entfällt der normale Ausrüstungswurf. Bis einschließlich `1` muss die Tötung einem Spieler zugerechnet werden und der Gegenstand kann Schaden nehmen. Über `1` entfällt diese Bedingung und der vorhandene Schaden bleibt erhalten. Verzauberungen, der Fluch des Verschwindens und die Beuteregeln der Kreatur können das Ergebnis weiterhin beeinflussen. Die Chance entscheidet auch, ob eine Kreatur ihren bisherigen Gegenstand fallen lässt, wenn sie einen besseren aufhebt. Bei `0` wird der alte Gegenstand zerstört.

Verwende endliche, nicht negative Werte. `set_drop_chance(slot)` stellt den Standardwert `0.085` wieder her. Pro Platz gilt die letzte Änderung. `apply(ctx)` reiht mit `world_write` eine einzige Zusammenführung ein, die ausschließlich die geänderten Chancen enthält. Lies das Ergebnis in einem späteren Rückruf aus. Eine Live-Instanz verwendet `MobEquipment.live(ctx, mob)` und `apply_live(ctx)` für eine sofortige Änderung.

Beide Aufrufe lesen die Kreatur erneut aus. Haben sich Gegenstand, Anzahl oder Komponenten in einem bearbeiteten Platz geändert, schlägt die gesamte Änderung mit `STATUS_CONFLICT` fehl. In einer Region kann sich die Ausrüstung zwischen dieser Prüfung und der eingereihten Zusammenführung noch ändern.

`EquipmentEdit.live(ctx, entity)` erfasst Welt, UUID, Typ und gespeicherte Ausrüstung eines Lebewesens außer Spielern. Hier erhält eine Wache in einem Schritt einen Helm und ein Schwert.

```calx
import calcite.{AbiError, Entity, LiveCtx}
import calcite.equipment.{EquipmentEdit, Slot}
import calcite.items.{new_item}

pub fn equip_guard(ctx: LiveCtx, guard: Entity) -> bool ! AbiError {
    var gear = try EquipmentEdit.live(ctx, guard)
    gear.set(Slot.Head, some(try new_item("minecraft:iron_helmet")))
    gear.set(Slot.MainHand, some(try new_item("minecraft:iron_sword")))
    return try gear.apply(ctx, true)
}
```

Mit `set` bearbeitest du einen beliebigen der acht Plätze. Übergib `none`, um ihn zu leeren. `replace_armor` übernimmt ein `ArmorContents` und ersetzt den Inhalt der vier Plätze von den Füßen bis zum Kopf. `clear_armor()` leert diese vier, `clear()` alle acht.

`apply` (`live_equipment_apply`) prüft, ob Welt, UUID und Typ noch übereinstimmen. Es vergleicht die gespeicherten Gegenstände nur auf den bearbeiteten Plätzen. Ein Konflikt oder ein nicht unterstützter Stapel führt zu einem Fehler. Entweder werden alle Änderungen sofort übernommen oder die gesamte Ausrüstung bleibt unverändert. Du erhältst `true`, wenn sich etwas geändert hat, und `false`, wenn schon alles übereinstimmte.

`quiet` ist standardmäßig `false`. Mit `true` unterdrückst du nur die Geräusche, die beim Anlegen durch diese Änderung entstehen würden. Welche Gegenstände auf die einzelnen Plätze passen, bestimmen die üblichen Befehlsregeln. Die Kreatur benutzt den Gegenstand möglicherweise nicht. Die Chance, dass sie ihn fallen lässt, bleibt gleich.

## Rüstungsständer {#armor-stands}

`ArmorStand.read(ctx, stand)` liefert die sechs Drehungen einschließlich der von null abweichenden Standardwerte für Arme und Beine sowie die Merkmale `small`, `arms`, `base_plate`, `visible` und `marker`. Verwende einen `RegionCtx` oder einen `ServerCtx` mit `whole_world`. Änderungen erfordern `world_write`.

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.armor_stands.{StandEdit, StandLock, StandRotation}
import calcite.equipment.{Slot}

pub fn raise_arm(ctx: RegionCtx, stand: Entity) ! AbiError {
    var edit = StandEdit { arms: some(true), right_arm: some(StandRotation { x: -75.0 }) }
    try edit.set_lock(Slot.MainHand, StandLock.RemoveOrReplace, true)
    try edit.apply(ctx, stand)
}
```

Gib endliche Winkel in Grad an. Für jedes angegebene Körperteil werden alle drei Winkel gesetzt. Ausgelassene Achsen erhalten den Wert null. Andere Körperteile und die Ausrüstung bleiben unverändert. Mit `edit.spawn(ctx, world, at)` erzeugst du einen neuen Ständer. Lies oder bearbeite ihn in einem späteren Aufruf. Volle Umdrehungen entfallen, 405 wird also als 45 gelesen.

`state.locked(slot, lock)` prüft eine ausdrückliche Sperre für einen Hand- oder Rüstungsplatz. Bei `Disabled` wird der Platz bei der Auswahl übersprungen. `Add` verhindert das Belegen eines leeren Platzes und `RemoveOrReplace` schützt einen belegten Platz. Verborgene Arme und Markierungen beeinflussen ebenfalls die Interaktion. Befehle können die Ausrüstung weiterhin ändern. Werfer beachten nur `Disabled`. Das hält einen Gegenstand in der Haupthand nicht fest, verwende dafür `RemoveOrReplace`. Mit `false` bei `set_lock` hebst du eine Sperre auf. Fasse alle Änderungen an Sperren in einer Bearbeitung zusammen, da sie in derselben Zahl gespeichert werden. Eine zweite Bearbeitung im selben Aufruf geht von den alten Sperren aus und macht die Änderungen der ersten daran rückgängig.

## Eigene Entitätstypen {#custom-entity-types}

Entitäten eines Typs, den dein Plugin [registriert](registries.md), kannst du mit `entity_spawn` erzeugen. Mit `/summon` geht das ebenfalls, wenn für den Typ `summonable` gesetzt ist. Die Entität hat wie jede andere eine Position, eine Ausrichtung, Tags und weitere Eigenschaften. Ihre Größe legt der Typ fest, auch 0 × 0 ist möglich. Sie bleibt an Ort und Stelle, sofern der Typ keinen [`physics`-Callback](registries.md#callbacks) hat, der sie in jedem Tick bewegt. Beim Speichern bleiben alle Schlüssel erhalten, die der Server selbst nicht ausliest, etwa die deines Plugins.

Kennt ein Client den eigenen Typ über seine [Registerzuordnung](raw-packets.md#registry-remapping), erhält er diesen Typ. Andere Clients sehen die Vanilla-Vorlage `template` in `add_entity` oder gar keine Entität, wenn die Vorlage fehlt. Ohne `modded_clients` müssen `width`, `height` und `eye_height` mit der Vorlage übereinstimmen, sonst gibt die Registrierung `bad_argument` zurück. Für einen eigenen `data`-Slot innerhalb der Vorlage musst du denselben Serializer verwenden wie die Vorlage an diesem Index. Zusätzliche Slots außerhalb der Vorlage erhalten Vanilla-Clients nicht. Beim Speichern bleibt die ID des eigenen Typs erhalten.

### Mobs {#mobs}

Ein Typ, dessen Definition den Schlüssel `mob` hat, ist ein Mob: einer von Vanilla, aber mit eigenem Typ, eigenen Werten und eigener Beute. Er läuft, kämpft, vermehrt sich, erhält Effekte, trägt Rüstung und wird gespeichert wie der Mob, auf dem er aufbaut.

```calx
import calcite.attrs.{entity, plugin}

@plugin(id: "brutes", name: "Brutes", version: "0.1.0")
pub struct Brutes {
    brute: Brute
}

@entity("brutes:brute")
pub struct Brute {
    pub mob: String = #"{base:'minecraft:zombie',attributes:{'minecraft:max_health':100.0d,'minecraft:scale':1.5d},experience:40,name:'Brute'}"#
}
```

`/summon brutes:brute` erzeugt einen, `entity_spawn` ebenso. `mob` ist ab API 1.48 verfügbar. Ältere Server laden das Plugin weiterhin, ignorieren aber `mob` und erzeugen eine gewöhnliche Entität. Wenn dein Plugin damit nicht auskommt, prüfe beim Laden, ob `ctx.abi_version()` mindestens `0x10030` ist, also 1.48.

| Schlüssel in `mob` | Bedeutung |
| --- | --- |
| `base` | Der Mob, auf dem er aufbaut: `minecraft:zombie`, `minecraft:skeleton`, `minecraft:spider`, `minecraft:cow`, `minecraft:pig` oder ab API 1.51 `minecraft:sheep`, `minecraft:chicken`, `minecraft:wolf`, `minecraft:creeper`, `minecraft:enderman` oder `minecraft:iron_golem`. Ab API 1.55 auch `minecraft:blaze`, `minecraft:phantom`, `minecraft:ghast`, `minecraft:vex`, `minecraft:squid`, `minecraft:glow_squid`, `minecraft:dolphin` und `minecraft:guardian`. |
| `attributes` | Grundwerte je Attribut (Standard sind die der Basis). Ein Mob beginnt mit voller Gesundheit. `minecraft:scale` gibt ihm eine andere Größe, die auch Vanilla-Clients anzeigen. Ein Attribut, das weder die Basis noch ein Ziel aus `goals` mitbringt, oder ein Wert außerhalb seines Bereichs wird abgelehnt. |
| `experience` | Die Erfahrung, wenn ein Spieler ihn tötet, höchstens 1.000.000 (Standard ist die der Basis). |
| `name` | Sein Name, wenn ein Client keine Übersetzung für den Typ hat. |
| `goals` | Was er tut: `'base'` (Standard), `'none'` oder eine [Liste von KI-Zielen](#goals-of-its-own). |
| `sounds` | Wie er klingt: `ambient`, `hurt`, `death` und `step`, jeweils die ID eines Geräuschs oder `'none'` (Standard sind die der Basis), und `ambient_interval`, wie viele Ticks er nach einem Umgebungsgeräusch mindestens still ist. Eine ID ohne `minecraft:` hören Spieler, deren Ressourcenpaket sie enthält. Ab API 1.51. |
| `spawns` | Wo er [von selbst spawnt](#spawning-by-itself) (Standard: nirgends). Ab API 1.53. |

Neben `mob` sind für einen solchen Typ `callbacks` (nur `interact`), `category`, `summonable`, dieselben Werte wie bei der Basis für `width`, `height` und `eye_height` sowie [`template` und `data`](#what-its-shown-as) zulässig. Mit einem anderen Schlüssel, auch innerhalb von `mob`, gibt die Registrierung `bad_argument` zurück.

- **Wofür er gehalten wird:** für seine Basis. Ein Eisengolem greift einen an, der auf einem Zombie aufbaut, und ein Dorfbewohner, den dieser tötet, kann zum Zombiedorfbewohner werden. Er gehört zu jedem Entitätstyp-Tag, zu dem seine Basis gehört, und ein Datenpaket kann ihn weiteren hinzufügen.
- **Selektoren und Prädikate** richten sich nach seinem eigenen Typ: `@e[type=zombie]` findet keinen, der auf einem Zombie aufbaut.
- **KI-Ziele, Wege und KI:** [`goal_add`, `goal_remove`, `goal_move`](providers.md#mob-goals), [`path_malus_set`](providers.md#path-costs) und Registrierungen für `"mob_ai"`, `"pathfinding"` und `"combat"` nehmen seine ID an, Registrierungen für `"physics"` nicht. Der Typ muss vorher registriert sein, sein Teil steht im Plugin also vor diesen. Was für die Basis geändert wird, ändert ihn nicht.
- **Benutzt ihn ein Spieler,** tut er, was seine Basis tut, sofern sein [`interact`-Callback](registries.md#callbacks) das nicht selbst übernimmt. Ein Klick kann ihn für die Haupthand und danach für die Zweithand auslösen, prüfe also `hand`.
- **Beute** kommt aus der Beutetabelle `<namespace>:entities/<path>`, wenn das Datenpaket des Plugins oder der Welt sie enthält, sonst aus der seiner Basis.
- **Er bleibt, was er ist.** Wasser, Pulverschnee und Blitze machen keinen anderen Mob aus ihm, er ruft keine Verstärkung und erscheint nicht auf einem anderen Mob reitend. Er vermehrt sich nur mit seinem eigenen Typ.
- **Mob-Obergrenzen** zählen ihn in seiner `category` (Standard ist die der Basis). Von selbst spawnt er nur dort, wo [`spawns`](#spawning-by-itself) es angibt.
- **Clients** sehen sein [`template`](#what-its-shown-as) (Standard ist die Basis), sofern sie den Typ nicht über ihre Registerzuordnung kennen.

Aufrufe und Registrierungen mit seiner ID sowie sein `interact`-Callback sind ab API 1.49 verfügbar.

Attribute werden mit jedem Mob gespeichert, eine geänderte Definition gilt also nur für später erzeugte.

### Eigene KI-Ziele {#goals-of-its-own}

`goals` kann KI-Ziele aus Vanilla auflisten. Der Mob hat dann diese und keines seiner Basis:

```calx
@entity("brutes:bull")
pub struct Bull {
    pub mob: String = #"{base:'minecraft:cow',goals:[
        {goal:'FloatGoal',priority:0},
        {goal:'MeleeAttackGoal',priority:1,speed:1.5d},
        {goal:'WaterAvoidingRandomStrollGoal',priority:5},
        {goal:'HurtByTargetGoal',priority:1},
        {goal:'NearestAttackableTargetGoal',priority:2}
    ]}"#
}
```

Jedes hat eine `priority` von 0 bis 1.000, wobei die niedrigste zuerst kommt, und diese Schlüssel:

| KI-Ziel | Schlüssel und Standardwerte |
| --- | --- |
| `FloatGoal`, `RandomLookAroundGoal` | Keine. Ohne `FloatGoal` sinkt der Mob. |
| `WaterAvoidingRandomStrollGoal` | `speed` 1; `chance` 0.001, wie oft er zu einem beliebigen Ort statt zu einem an Land geht |
| `LookAtPlayerGoal` | `distance` 8; `chance` 0.02 |
| `PanicGoal` | `speed` 1.25 |
| `MeleeAttackGoal` | `speed` 1; `follow_unseen` false. Es gibt dem Mob `minecraft:attack_damage`, 2, wenn die Basis keins hat. Nicht auf einem Creeper, dessen Schläge nichts bewirken. |
| `AvoidEntityGoal` | `target` `minecraft:player`; `distance` 6; `speed` 1; `near_speed` 1.2, das Tempo innerhalb von 7 Blöcken |
| `TemptGoal` | `items`, ein Tag mit dem, was Vanilla-Mobs verfolgen oder fressen, etwa `#minecraft:wolf_food` (Standard ist das Futter der Basis, wenn sie ein Tier ist); `speed` 1.2. Es gibt dem Mob `minecraft:tempt_range`, 10, wenn die Basis keins hat. |
| `BreedGoal` | `speed` 1. Nur auf Kuh, Schwein, Schaf, Huhn oder Wolf. |
| `FollowParentGoal` | `speed` 1.1. Nur auf Kuh, Schwein, Schaf, Huhn oder Wolf. |
| `HurtByTargetGoal` | `alert` false, ob andere seiner Art mitmachen |
| `NearestAttackableTargetGoal` | `target` `minecraft:player`; `interval` 10; `must_see` true |

`target` ist `minecraft:player` oder einer der Vanilla-Mobs und schließt nie den eigenen Typ ein. Die Tempowerte werden mit seinem Bewegungstempo multipliziert und betragen höchstens 3. Die KI-Ziele laufen ohne Aufruf deines Plugins, und `goal_add`, `goal_remove` und `goal_move` wirken zusätzlich, mit den Namen von hier. `goals` ist ab API 1.50 verfügbar.

Die Grenzen: `distance` liegt bei 1 bis 64, `interval` bei 0 bis 1.200 Ticks und `chance` bei 0 bis 1, und ein Typ führt höchstens 32 KI-Ziele auf. Überschreitet ein Typ eine davon, wird er nicht registriert: `bad_argument`.

Ein Mob auf Basis eines Plagegeists, Phantoms, Ghasts, Tintenfischs oder Leuchttintenfischs bewegt sich nur durch die KI-Ziele seiner Basis, deshalb ist `goals` bei ihm `'base'` oder `'none'`. Auf Basis eines Delfins oder Wächters sind `FloatGoal`, `WaterAvoidingRandomStrollGoal` und `PanicGoal` nicht möglich, weil sie für Mobs gedacht sind, die laufen.

### Wie Clients ihn sehen {#what-its-shown-as}

Ein Client, der den Typ nicht kennt, sieht sein `template`: die Basis oder einen anderen Vanilla-Mob, den du angibst.

```calx
@entity("brutes:lurker")
pub struct Lurker {
    pub mob: String = #"{base:'minecraft:guardian'}"#
    pub template: String = "minecraft:zombie"
}
```

Für den Server bleibt er seine Basis und hat deren Größe, wähle also einen etwa gleich großen Mob. Der Client sieht Name, Gesundheit, Effekte, Feuer, Ausrüstung und Tod und auch, dass er ein Jungtier ist, wenn beide eins sein können. Was nur die Basis hat, etwa das Halsband eines Wolfs oder den Strahl eines Wächters, sieht er nicht. Ein Enderdrache kann nicht `template` sein, und auch nichts, was kein Mob ist.

`data` gibt ihm eigene Werte, die nur Clients erhalten, die den Typ kennen. Du schreibst sie wie im [Beispiel für einen einfachen Typ](registries.md#callbacks), aber ihr `index` zählt nach dem letzten der Basis weiter:

| Basis | Erster `index` |
| --- | --- |
| `minecraft:skeleton`, `minecraft:spider`, `minecraft:iron_golem`, `minecraft:blaze`, `minecraft:phantom`, `minecraft:ghast`, `minecraft:vex` | 17 |
| `minecraft:squid`, `minecraft:guardian` | 18 |
| `minecraft:sheep`, `minecraft:creeper`, `minecraft:enderman`, `minecraft:glow_squid` | 19 |
| `minecraft:zombie`, `minecraft:cow`, `minecraft:chicken`, `minecraft:dolphin` | 20 |
| `minecraft:pig` | 21 |
| `minecraft:wolf` | 25 |

Der Mob speichert sie nach Namen unter `calcite:data` in seinen NBT-Daten. `entity_nbt_merge` mit `{"calcite:data":{"brutes:mood":2}}` ändert einen. Fehlt ein Wert oder passt er nicht zu seinem Codec, gilt der Standardwert. Codecs, die die Register des Servers brauchen, etwa `item` und `text`, werden abgelehnt.

`data` und ein anderes `template` als die Basis sind ab API 1.55 verfügbar.

### Von selbst spawnen {#spawning-by-itself}

`spawns` listet die Biome auf, in denen der Mob wie die Mobs aus Vanilla von selbst erscheint:

```calx
@entity("brutes:boar")
pub struct Boar {
    pub mob: String = #"{base:'minecraft:pig',spawns:[
        {biomes:'#minecraft:is_forest',weight:10,min:2,max:4},
        {biomes:['minecraft:plains','minecraft:meadow'],weight:3}
    ]}"#
}
```

| Schlüssel | Bedeutung |
| --- | --- |
| `biomes` | Ein Biom, ein Biom-Tag mit `#` davor oder eine Liste davon. Was es in der Welt nicht gibt, wird übergangen. |
| `weight` | Wie oft er dort unter den Mobs seiner `category` ausgewählt wird, von 1 bis 10.000. Das Schwein aus Vanilla hat in der Ebene 10. |
| `min`, `max` | Wie viele in einer Gruppe kommen, von 1 bis 64 (Standard ist 1, für `max` derselbe Wert wie `min`). Außerhalb neuer Chunks endet eine Gruppe bei der Höchstzahl der Basis, meist 4. |

- **Licht, Boden und Platz** richten sich nach der Basis: Einer auf Basis eines Zombies braucht Dunkelheit, einer auf Basis einer Kuh Gras und Licht. Seine Skalierung (`scale`) zählt dabei nicht.
- **Seine `category`** bestimmt, wie oft es versucht wird. Ein `monster` kann in jedem Tick erscheinen, ein `creature` in neuen Chunks und danach alle 400 Ticks. Aus `misc`, der Kategorie des Eisengolems, spawnt nichts von selbst, daher braucht ein Typ auf dessen Basis eine andere `category`. Weicht sie von der der Basis ab, bestimmt sie auch, wer bleibt: Ein `creature` bleibt erhalten, jeder andere verschwindet, wenn kein Spieler in der Nähe ist.
- **Bauwerke** mit eigenen Mobs, etwa eine Netherfestung, erhalten nur diese.

Ein Typ hat höchstens 32 Einträge. Ist ein Wert außerhalb seines Bereichs oder `summonable` nicht gesetzt, wird der Typ nicht registriert: `bad_argument`. `spawns` ist ab API 1.53 verfügbar.

### Spawn-Eier und Spawner {#spawn-eggs-and-spawners}

Spawn-Eier, Spawner und Prüfungsspawner nehmen ab Calcite 1.2 die ID eines Typs deines Plugins wie die eines Vanilla-Typs an, wenn für ihn `summonable` gesetzt ist. Andere Typen erscheinen nicht.

```
/give @s pig_spawn_egg[entity_data={id:"brutes:brute"}]
/setblock ~ ~ ~ spawner{SpawnData:{entity:{id:"brutes:brute"}}}
```

- **Ein Mob** erscheint dort, wo seine Basis es könnte: Einer auf Basis eines Zombies braucht bei einem Spawner Dunkelheit, und auf „Friedlich“ bewirkt sein Ei nichts. Jeder andere Typ braucht nur Platz für seine Größe.
- **`MaxNearbyEntities`** zählt Entitäten seines eigenen Typs, nicht die der Basis.
- **Die mittlere Maustaste** gibt im Kreativmodus das Ei der Basis mit der ID des Mobs.
- **Vanilla-Clients** erhalten die Basis oder das `template`, ohne beides `minecraft:marker`. Ein Ei enthält dann in `custom_data` unter `"calcite:entity"` die ID des Typs. Der Schlüssel ist dem Server vorbehalten, setze ihn also nicht selbst.
- **Ohne dein Plugin** behält ein Spawner den Typ und wartet. Ein Ei verliert ihn und bleibt danach ein gewöhnliches.

### Wenn das Plugin nicht geladen ist {#while-the-plugin-isnt-loaded}

Ist dein Plugin aus irgendeinem Grund nicht geladen, bleiben die gespeicherten Entitäten seiner Typen im Speicherstand der Welt. In der Welt selbst sind sie nicht: Spieler sehen sie nicht, Selektoren finden sie nicht und Mob-Obergrenzen zählen sie nicht mit. Sobald das Plugin wieder da ist, kommen sie mit allem zurück, was sie hatten.

- **Reiter:** Was auf einer solchen Entität reitet, kommt auf ihr zurück. Ist die Entität selbst auf etwas anderem geritten, kommt sie daneben zurück.
- **Geänderte Typen:** Jede Entität wird zu dem, was dein Plugin dann unter ihrer ID registriert. Ein Mob behält seine gespeicherte Gesundheit und seine Attribute, eine einfache Entität alle ihre Schlüssel. Entitäten einer ID, die du nicht mehr registrierst, bleiben im Speicherstand.

Referenz: [entity](api/entity.md).
