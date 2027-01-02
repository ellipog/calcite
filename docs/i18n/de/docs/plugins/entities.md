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

## Aufrufe {#calls}

Jeder Aufruf, dem du eine Entität übergibst, kann auch mit `stale_handle` fehlschlagen, wenn sie nicht mehr existiert, oder mit `bad_handle`, wenn das Handle zu etwas anderem gehört. Für Änderungen brauchst du `world_write`. Eine neu gespawnte Entität kannst du noch im selben Aufruf ändern.

| Aufruf | Wirkung | Fehler |
| --- | --- | --- |
| `entity_snapshot(entity)` | Liest den Zustand der Entität wie oben beschrieben. | `stale_handle`, `out_of_region`. |
| `entity_weapon(entity)` | Liest die aktuelle Quelle und den optionalen Stapel. | `out_of_region`, `bad_argument` bei anderen Typen, `unsupported` oder `wrong_phase` bei fehlendem Zugriff auf die Ansicht, `budget_exceeded` über 1 MiB. Ist die Entität einem anderen Thread zugewiesen, liefert der Aufruf `conflict`. |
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

## Für den ganzen Server {#for-the-whole-server}

Ein Plugin mit [`whole_world`](calling-the-host.md#the-whole-world) kann in seinen Serveraufrufen mehr abfragen und tun: mehr darüber, was eine Entität ist, und das meiste, was das Spiel mit einer tut. Diese Aufrufe nehmen eine Entität in einer beliebigen Welt an, auch einen Spieler, und lesen den Server in seinem jetzigen Stand. Überall sonst liefern sie `wrong_phase`.

| Aufruf | Funktion | Fehler |
| --- | --- | --- |
| `entity_body(entity)` | Was die Entität ist, soweit es nicht in ihren gespeicherten Daten steht, als NBT-Compound, siehe unten. | `stale_handle`. |
| `entity_attribute(entity, attribute)` | Ein Attribut als NBT-Compound: `base`, `value` mit allen Modifikatoren und `modifiers`, jeweils mit `id`, `amount` und `operation`. | `not_found` für eines, das sie nicht hat. |
| `world_entities(world)` | Ein `EntitySnapshot` von jeder geladenen Entität der Welt: zuerst die Spieler in der Reihenfolge ihres Beitritts, dann die übrigen nach Entitäts-ID. | `stale_handle` für eine nicht geladene Welt. |
| `entity_act(entity, act, with)` | Führt an der Entität eine der [Aktionen](#acts) unten aus. | `bad_argument` für eine unbekannte Aktion. `denied` für eine durch `set_guards` geschützte Entität. |
| `world_act(world, act, with)` | Führt eine aus, die eine Welt betrifft. | `bad_argument`. |

`entity_act` und `world_act` erfordern `world_write`. Dieser Befehl nimmt einem Spieler zwei Herzen, egal was er trägt, und wer ihn ausführt, ist der Angreifer:

```calx
import calcite.{Player, ServerCtx}
import calcite.attrs.{command, plugin}
import calcite.kit.{Source, Text, from_bytes, to_bytes}
import std.nbt.{Tag}

@plugin(id: "strike", name: "Strike", version: "0.1.0", api: "1.193")
pub struct StrikePlugin {
    strike: Strike
}

@command("strike")
pub fn strike(ctx: ServerCtx, src: Source, target: Player) -> Text ! Text {
    let me = src.player() else fail Text.plain("Only players can strike.")
    var with = LinkedMap<String, Tag>()
    with.insert(String("type"), Tag.String(String("minecraft:player_attack")))
    with.insert(String("amount"), Tag.Float(4.0f32))
    with.insert(String("final"), Tag.Float(4.0f32))
    with.insert(String("by"), Tag.Long(i64.wrap((try ctx.player_entity(me)).raw)))
    let answer = try ctx.entity_act(try ctx.player_entity(target), String("hurt"), to_bytes(Tag.Compound(with)))
    let name = try ctx.player_name(target)
    if let Tag.Compound(said) = try from_bytes(answer) {
        if let Tag.Byte(1) = said["dead"] { return Text.plain("{name} is dead.") }
    }
    return Text.plain("{name} was struck.")
}
```

### Was eine Entität ist {#what-an-entity-is}

`entity_body` hat diese Schlüssel und lässt die weg, die auf die Entität nicht zutreffen:

| Schlüssel | Inhalt |
| --- | --- |
| `number` | Die ID, die sie in Paketen hat. |
| `box` | Ihr Kollisionsquader: `x`, `y` und `z` der niedrigsten Ecke, dann die der höchsten. |
| `eyes` | Wie hoch ihre Augen über den Füßen sind. |
| `pose` | Ihre Pose, etwa `standing`. |
| `ticks` | Wie lange sie schon lebt, in Ticks. |
| `vehicle`, `passengers` | Worauf sie reitet und was auf ihr reitet, als UUID. |
| `target` | Wen ein Mob verfolgt, als UUID. |
| `killer` | Der Spieler, der sie zuletzt verletzt hat und dem ihr Tod angerechnet würde, als UUID. |
| `camera` | Woraus ein Zuschauer sieht, als UUID. |
| `item`, `hand`, `using`, `used` | Der benutzte Gegenstand, die Hand, 0 Haupthand und 1 Nebenhand, und die verbleibenden und, bei einem Spieler, vergangenen Ticks. |
| `last_damage`, `no_damage_ticks` | Wie stark sie zuletzt verletzt wurde und wie viele Ticks lang ein nicht stärkerer Schlag nichts bewirkt. |
| `attack_ticks` | Die Ticks seit dem letzten Schlag eines Spielers. Sind es wenige, ist sein nächster Schlag schwächer. |
| `arrows`, `stingers` | Wie viele in ihr stecken. |
| `flags` | Eine Liste dessen, was davon zutrifft: `water`, `lava`, `rain`, `snow`, `bubbles`, `climbing`, `gliding`, `swimming`, `sneaking`, `sprinting`, `jumping`, `blocking`, `glowing` und `invisible`. |

### Aktionen {#acts}

Eine Aktion besteht aus einem Wort und einem NBT-Compound mit dem, was sie braucht. Schlüssel darin sind optional, wenn nichts anderes angegeben ist. Eine Entität darin ist ihr Handle als Long, `at` und `to` sind Listen aus drei Doubles, `pos` ist ein Int-Array aus drei Werten und ein Text das NBT einer Komponente.

Eine Aktion geschieht sofort. Was der Aufruf als Nächstes liest, enthält sie also, und zuvor geschieht, was der Aufruf für Entitäten vorgemerkt hat. Sie bleibt bestehen, wenn der Aufruf später fehlschlägt, und Plugins erhalten keine Ereignisse davon. Nur für das, was sie gespawnt hat, wird nach dem Aufruf `"entity_coming"` ausgelöst. Behandelt ein anderes Plugin `"entity_damage"`, wartet auch `hurt` darauf, damit es den Schaden verhindern kann. Ebenso wartet `break_block`, wenn ein anderes Plugin `"block_break"` behandelt. Mit `after` im Compound geschieht die Aktion nach dem Aufruf, und Plugins erhalten die Ereignisse.

Im Handler eines Ereignisses ist der Server mitten in einem Schritt. Dort geschieht eine Aktion am Ende des Schritts, und die Antwort ist `{later:1b}`. Anders ist es bei `"server_started"`, `"server_stopping"`, `"restart_handoff"` und `"player_join"`: Dort geschehen Aktionen sofort. Das gilt auch für `break_block` in einem `"block_break"`, das noch abgebrochen werden kann, wenn kein anderes Plugin auf Abbauen hört: Dieser Block geht zuerst. Die Aktionen eines nativen Plugins warten immer auf das Ende seines Aufrufs.

Diese gelten für jede Entität:

| Aktion | Funktion | Angaben |
| --- | --- | --- |
| `set` | Ändert ihre gespeicherten Daten. | `patch`, ein Compound, das eingefügt wird, und `remove`, eine Liste von Schlüsseln, die zuerst entfernt werden. Ein Schlüssel in beiden wird also ersetzt. Bei einem Spieler nur, was das Spiel getrennt von Gegenständen, Orten und Fähigkeiten speichert, etwa `Health`, `Fire`, `Air`, `Tags` und `data`. Mit `lasts` 1 bleibt nach dem Respawn, was `set` an einem Spieler geändert hat, ebenso sein Geh- und Flugtempo und seine Portal-Abklingzeit. |
| `attribute` | Ändert ein Attribut. | `attribute` und eines von `base`, ein Double, `reset`, `add`, die ID eines Modifikators mit `amount` und `operation`, oder `remove`, die ID eines Modifikators. Ein mit `keep` 0 hinzugefügter Modifikator wird nicht gespeichert. `register` gibt der Entität eines, das ihr Typ nicht hat, mit dem Standardwert des Attributs. Hat sie es schon, beginnt es neu. Mit `resend_health` 1 bekommt der Client eines Spielers in diesem Tick noch einmal dessen Gesundheit, Hunger und Erfahrung, auch wenn sich nichts geändert hat. |
| `hurt` | Fügt Schaden zu. Antwortet mit `hurt` und `dead`. | `amount`, `type`, eine Schadensart, `by`, der Angreifer, `direct`, was sie getroffen hat, etwa ein Pfeil, und `at`, woher es kam. `final` ist, was am Ende abgezogen wird, egal was sie schützt. Mit `told` laufen die eigenen `"entity_damage"`-Handler des Plugins dafür nicht. |
| `kill` | Tötet sie. Mit `quiet` wird sie vorher nicht verletzt, sodass Plugins von ihrem Tod erfahren, aber von keinem Schaden. | `type` und `quiet`, 0 oder 1. |
| `heal` | Gibt ihr Gesundheit zurück. Zuerst werden die anderen Plugins mit `"entity_heal"` gefragt und können es ändern oder verhindern. | `amount`, die höchste mögliche Gesundheit `most`, die jetzige Gesundheit `health`, wenn sie weder Mob noch Spieler ist, und ein `reason`, ohne Angabe `plugin`. |
| `teleport` | Versetzt etwas, das kein Spieler ist. Zuerst werden die anderen Plugins mit `"entity_moved"` gefragt und können ein anderes Ziel setzen oder es verhindern. `entity_teleport` versetzt, ohne zu fragen. | `to` als drei Zahlen, `world`, `yaw` und `pitch`. |
| `effect`, `remove_effect` | Gibt einen Statuseffekt oder nimmt ihn. Antwortet mit `changed`. | `id`, `duration` in Ticks, `amplifier` und `flags`, wie bei `entity_add_effect`. `remove_effect` ohne `id` nimmt alle. Mit `told` werden zuerst die anderen Plugins gefragt und können es verhindern: bei Spielern mit `"player_effect_give"`, bei Mobs mit `"effect_apply"`. |
| `air` | Setzt, wie viel Atemluft sie hat. Zuerst werden die anderen Plugins mit `"entity_air"` gefragt und können es ändern oder verhindern. | `air`, in Ticks. |
| `ride` | Lässt sie auf etwas aufsteigen oder absteigen. Liefert `conflict`, wenn das nicht geht. | `on` oder nichts zum Absteigen. Mit `told` werden zuerst die anderen Plugins mit `"entity_mount"` gefragt, auch nach dem, worauf sie gleich danach aufsteigt, `next`. `leaves` gehört dazu, wenn ein Spieler absteigt. Ist `leaves` das Handle dessen, worauf er sitzt, und entfernt derselbe Aufruf es, verschwindet es erst, wenn die anderen davon gehört haben. Mit `quiet` erfährt kein Plugin davon. Mit `free` steigt nur auf, wer auf nichts reitet. `goes` ist für einen Spieler, der gleich nach dem Absteigen teleportiert wird. |
| `state` | Ändert, was sie gerade tut. | `sneaking`, `sprinting`, `gliding`, `swimming`, `jumping`, `glowing`, `invisible` und `visual_only` eines Blitzes, 0 oder 1, `no_physics`, um durch Blöcke zu gehen, bei einem Spieler bis zu seinem nächsten Tick, `no_damage_ticks`, `last_damage`, `attack_ticks`, `arrows` und `stingers`, `velocity`, ihre Bewegung als Liste aus drei Zahlen, zu der ein Treffer seinen Stoß addiert, wenn sie im Ereignis des Treffers gesetzt wird, und die Wörter unter [Zustände](#states). |
| `swing` | Schwingt eine Hand. | `hand`, dazu `kind` und `duration` wie bei `entity_swing`. |
| `raid` | Merkt einen Angreifer für einen Überfall vor oder für keinen. Er tritt keiner Welle bei, also bleiben die Leiste des Überfalls und seine Liste der Angreifer, wie sie sind. Ein Angreifer in einer Welle verlässt sie zuerst. Gibt `conflict` zurück, wenn er sie gerade nicht verlassen kann. | `raid`, die Nummer des Überfalls. Ohne sie ist der Angreifer für keinen vorgemerkt. |
| `sight_range` | Macht sie aus dieser Entfernung sichtbar, höchstens so weit, wie die Sicht eines Spielers reicht, bis ihr Chunk entladen wird. Ohne `blocks` gilt wieder die Entfernung ihres Typs. | `blocks`. |
| `event`, `animate`, `hurt_look` | Zeigt denen, die sie sehen, ein Entitätsereignis, eine Animation oder die rote Neigung bei Verletzung. | `event`, `action` oder `yaw`. |
| `by_default` | Ob Spieler sie sehen, denen kein Plugin sie gezeigt oder verborgen hat. Das wird mit ihr gespeichert. Liefert `changed`, die UUIDs der Spieler, deren Sicht auf sie sich dadurch geändert hat, in der Reihenfolge ihres Beitritts. | `on`, 0 oder 1. |
| `target`, `attack` | Lässt einen Mob etwas verfolgen oder einmal schlagen. Mit `attack` schlägt auch ein Spieler zu, nach den Regeln eines eigenen Klicks, aber aus jeder Entfernung. | `to`. Ohne das lässt der Mob bei `target` davon ab. |
| `shoot` | Lässt einen Mob, der schießt oder wirft, das in seinem nächsten Zug auf jemanden tun. | `entity` und `power`, wie weit ein Bogen gespannt ist, ohne Angabe 1. |
| `blink` | Lässt einen Enderman teleportieren. Antwortet mit `moved`. | `entity`, um in jemandes Nähe zu kommen, oder nichts für irgendwohin innerhalb von 32 Blöcken. |
| `burst` | Lässt einen geworfenen Trank zerplatzen oder eine Windkugel bersten, wo sie ist. Danach ist sie weg. | |
| `arrows` | Legt fest, wie viele Pfeile in einem Mob oder Spieler stecken. Mit `told` werden die anderen Plugins vorher mit `"entity_act"` gefragt. Ohne erfährt kein Plugin davon. | `count` und `told`, 0 oder 1. |
| `hit` | Lässt einen Pfeil, etwas Geworfenes, einen Feuerball oder einen Angelhaken eine Entity treffen, als wäre er in sie hineingeflogen. | `entity` und `at`, wo sie getroffen wird, drei Zahlen, ohne Angabe dort, wo das Geschoss ist. |
| `pull` | Zieht, was ein Angelhaken gefangen hat, zu dem hin, der ihn ausgeworfen hat. Wird abgelehnt, wenn er nichts gefangen hat. | |
| `retrieve` | Lässt den, der einen Angelhaken ausgeworfen hat, ihn einholen. Antwortet mit `wear`, wie sehr das die Angel abnutzen würde, die davon nicht abgenutzt wird. | `hand`, die Hand mit der Angel, 0 Haupthand und 1 Zweithand, ohne Angabe 0. |
| `explode` | Lässt eine TNT-Lore sofort explodieren. | `power`, wie stark die Explosion ist, ohne Angabe 4. Oder `speed` in Blöcken pro Tick für die Explosion, die die Lore selbst macht, wenn sie so schnell auf etwas prallt. |
| `sleep`, `wake` | Lässt einen Dorfbewohner sich in ein Bett legen oder aufstehen. Antwortet mit `slept` oder `woken`. | `pos`, der Block des Betts. |
| `drink` | Lässt eine Hexe einen Trank trinken. | `item`. |
| `swallow`, `ignite_cube` | Lässt einen Schwefelwürfel einen Gegenstand verschlucken oder zündet den Block an, den er hält. Antwortet mit `did`. | `item` oder `soon`, 1 für eine kurze Zündschnur. |
| `disturb` | Lässt einen Wärter, der auf niemanden wütend ist, nach einem Block sehen. | `pos`. |
| `rouse` | Erweckt einen Knarz gegen einen Spieler oder lässt ihn wieder stillstehen. | `entity` oder nichts. |
| `school` | Lässt einen Kabeljau, Lachs oder Tropenfisch einem anderen nachschwimmen oder nicht mehr. | `entity` oder nichts. |
| `walk` | Lässt einen Mob irgendwohin gehen. | `to` und `speed`. Ohne `to` hält er an. Antwortet mit `goes`, ob es einen Weg gibt. |
| `look` | Lässt einen Mob irgendwohin schauen. | `at` sowie `turn` und `tilt`, um wie viele Grad je Tick er sich dreht und wie weit er den Kopf höchstens neigt. |
| `use` | Lässt sie benutzen, was sie hält. | `do`, also `start`, `stop` oder `finish`, `hand` und `ticks`, wie viel noch übrig ist. |
| `wear` | Nutzt ab, was sie hält oder trägt, wie beim Benutzen. | `amount` und `slot`: 0 Haupthand, 1 Nebenhand, 2 bis 5 Füße bis Kopf, 6 Körper, 7 Sattel. |
| `pickup` | Zeigt, wie sie einen Gegenstand aufhebt, der bleibt, wo er ist. | `entity`, der Gegenstand, und `amount`. |
| `shear` | Schert einen Mob, der fallen lässt, was er sonst auch fallen ließe. | |
| `zombify` | Verwandelt einen Dorfbewohner in einen Zombiedorfbewohner. Antwortet mit dessen `uuid`. | |
| `trades` | Ändert, was ein Dorfbewohner verkauft. Antwortet mit `added`, wie viele Angebote dazukamen. | `do`, also `restock`, `demand`, um nur seine Preise neu zu berechnen, `add` oder `levels`, und `amount`, wie viele Angebote seiner Stufe oder wie viele Stufen höher. Bei `make` erstellt ein Dorfbewohner oder fahrender Händler, den noch niemand gefragt hat, jetzt seine Angebote, und `added` ist deren Anzahl. |
| `memory` | Lässt das Gehirn eines Mobs, der eines hat, sich etwas merken oder es vergessen. | `name`, etwa `minecraft:home`, `value`, wie Speicherstände es haben, oder nichts zum Vergessen, und `ticks`, wie lange er es sich merkt, ohne Angabe für immer. |
| `combat` | Ändert die Verletzungen, die ein Spieler oder Mob vom laufenden Kampf behält und aus denen seine Todesmeldung entsteht. | `reset`, 1, um alle zu vergessen, `entries`, die stattdessen zu behaltenden, und `add`, eine weitere, jeweils wie bei `get_combat`. |
| `goals_out` | Nimmt einem Mob Ziele weg, solange er geladen ist: die mit einem `name`, die, die eine der `controls` belegen, oder alle. | `name`, wie bei `get_goals`, und `controls`: 1 Bewegen, 2 Schauen, 4 Springen und 8 sein Angriffsziel, zusammengezählt. Mit `priority` nur die dieser Priorität. |
| `goal` | Hält unter den Zielen eines Mobs einen Platz für eines frei, das das Plugin selbst ausführt. Solange es laufen will (`wants`) und seine Steuerungen hat, bekommt kein Ziel mit einer höheren `priority`-Zahl sie. | `id`, eine vom Plugin gewählte Zahl, `priority`, `controls` und `wants`. `gone` gibt den Platz auf. `firm` verhindert, dass andere ihm die Steuerungen nehmen, solange es läuft. Mit einem `name` ist es eines von Minecraft selbst, etwa `PanicGoal`, das der Server ausführt, gebildet aus `speed`, `interval`, `chance`, `distance`, `up`, `within`, `start`, `stop`, `area`, `radius`, `of` und ja oder nein in `level`, `checks_idle`, `follows_unseen`, `alerts` und `must_see`. `of` nennt die Arten, nach denen es sucht, `mobs` für jede. |
| `move` | Bewegt einen Mob sofort, so weit die Blöcke im Weg es zulassen. | `by`, drei Doubles. |
| `travel` | Bewegt einen Mob so, wie er sich in seinem Tick bewegt, durch Wasser und Luft und auf Stufen, mit seiner `speed`. | `by`, drei Doubles: seitwärts, nach oben und vorwärts. |
| `jump` | Lässt einen Mob nach seiner Art vom Boden abspringen, egal wo er ist. | |
| `run` | Führt jetzt einen Teil vom Zug eines Mobs aus, für ein Plugin, das seine KI mit `NoAI` ausgeschaltet hält und ihn selbst bewegt, mit `travel` danach. | `part`: `navigation`, `moves`, `look`, `jump` oder `body`. Mit `as` läuft `moves` als `walking`, `flying` (`tilt` und `hovers`) oder `swimming` (`tilt`, `turn`, `in_water`, `out_of_water` und `held_up`) und `look` als `walking` oder `swimming` (`turn`), anstelle der Weise seiner Art. |
| `gets_about` | Lässt einen Mob seinen Weg auf andere Weise finden als seine Art, bis er wieder geladen wird. Den aktuellen Weg gibt er auf. | `way`: `ground`, `flying`, `swimming`, `amphibious` oder `climbing`. `costs`, was Wegtypen kosten, während er einen Weg sucht, etwa `{walkable: 0.0f}`. `way` kann auch `own` sein, wieder die seiner Art. |
| `path_costs` | Ändert, was Wegtypen einen Mob kosten, bis er wieder geladen wird. | `costs`, ein Compound aus Wegtypen, etwa `water_border`, und Floats. Unter 0 meidet er sie ganz. |

Diese gelten für Spieler:

| Aktion | Funktion | Angaben |
| --- | --- | --- |
| `kick` | Trennt seine Verbindung. | `reason`. |
| `say` | Sagt etwas im Chat in seinem Namen, sodass Plugins davon erfahren, mit `by_plugin`. Clients bekommen es als Nachricht ohne Absender, und als Spam zählt es nie. Mit `told` werden die eigenen Handler des Plugins für `"player_chat"` nicht gefragt, und wenn kein anderes Plugin zuhört, wird es gesagt, bevor der Aufruf weitergeht. | `text`, bis zu 16.384 Zeichen, `told`, 0 oder 1, und dazu `shown` und `excluded_recipients` wie im Ereignis. |
| `unknown_command` | Sagt ihm, dass es den Befehl, den er eingeben sollte, nicht gibt oder dass er unvollständig ist. Mit `told` werden die eigenen Handler des Plugins für `"unknown_command"` nicht gefragt und die der anderen vorher. | `line` ohne `/`, `told`, 0 oder 1, und `message`, eine Textkomponente, wie `command_check` sie in `unknown` angibt. Ohne sie wird nichts gesagt. |
| `respawn` | Lässt ihn nach dem Aufruf respawnen, falls er tot ist. Soll es während des Aufrufs geschehen, verwende zuerst `ask`: Das ermittelt den Ort und antwortet mit `world`, `at`, `yaw`, `pitch`, `kind` und `missing` wie `player_respawn` oder mit `later`, wenn es bis nach dem Aufruf warten muss. Dann bringt `go` ihn dorthin. Dein eigener `player_respawn`-Handler wird so nicht gefragt, nur die anderer Plugins. | `ask` oder `go`. Mit `go` auch `world`, `at`, `yaw` und `pitch`, um ihn woandershin zu bringen. |
| `respawn_point` | Legt fest, wo er respawnt, oder vergisst es. Mit `told` werden die anderen Plugins vorher mit `"player_spawn_set"` gefragt. | `pos`, `dimension`, `yaw`, `pitch`, `forced` und `told`. |
| `sleep`, `wake` | Legt ihn schlafen oder lässt ihn aufstehen. `sleep` antwortet mit `slept`. | `pos` und `forced`, um unabhängig von der Uhrzeit zu schlafen. |
| `sleep_ignored` | Lässt die Nacht auch ohne ihn vergehen. | `on`. |
| `open_sign` | Öffnet nach dem Aufruf den Editor eines Schilds in seiner Welt. | `pos` und `front`, 0 für die Rückseite. |
| `camera` | Lässt einen Zuschauer aus etwas heraussehen. | `to` oder nichts für seine eigenen Augen. |
| `stat` | Setzt eine Statistik. | `kind`, `value` und `count`. |
| `cooldown` | Legt fest, wie lange ein Gegenstand nicht benutzbar ist. | `group` und `ticks`. |
| `mend` | Repariert mit Erfahrung, was er trägt. Antwortet mit `left`, dem Rest. | `amount`. |
| `active` | Zählt für `player-idle-timeout` als etwas, was er getan hat. | |
| `break_block` | Baut einen Block mit dem ab, was er hält, als hätte er es selbst getan. Antwortet mit `broke`. Mit `told` werden die eigenen Handler des Plugins für `"block_break"` nicht gefragt, und wenn andere Plugins zuhören, bricht der Block am Ende des Aufrufs, ohne Antwort. Mit `holds` wird im Aufruf zurückgehalten, was fällt: Die Antwort nennt die Nummer `held` und die Gegenstände `drops`, bis `drop_held` oder das Ende des Aufrufs kommt. Bricht der Block erst nach dem Aufruf, werden die Handler des Plugins dann nach dem Fallenden gefragt, mit `told` im Ereignis. Mit `wears`, 0 oder 1, wird auch die Abnutzung des Werkzeugs zurückgehalten: Die Antwort nennt sie als `wear`, vor Verzauberungen, bis `wear_held` kommt. | `pos`, `told`, 0 oder 1, `holds`, 0 oder 1, und `freed`, 1, um ihn abzubauen, was auch immer der Spieler hält, wenn `get_break` `refused` dazu sagt. `drops` und `xp` sind das, was die eigenen Handler des Plugins aus dem Abbau gemacht haben, und kommen anstelle dessen, was der Block gibt. |
| `drop_held` | Lässt fallen, was `break_block` zurückgehalten hat. Was am Ende des Aufrufs noch zurückgehalten ist, fällt, wie es war, auch die Erfahrung. | `held`, die Nummer, und wenn es andere sein sollen, `drops` und `drop_data` wie in `"block_break"`. |
| `wear_held` | Nutzt das Werkzeug für einen Block ab, den `break_block` mit `wears` abgebaut hat, sobald die eigenen Handler des Plugins gefragt sind. Andere Plugins, die auf Abnutzung hören, werden am Ende des Aufrufs gefragt, und dann nutzt es sich ab. Was am Ende noch zurückgehalten ist, kommt danach. | `held`, die Nummer, und `amount`, was von der Abnutzung bleibt, 0 für keine. |
| `view_distance` | Legt fest, wie viele Chunks weit ihm gesendet werden, höchstens so viele, wie der Server sendet. | `chunks` oder 0 für den Wert des Servers. |
| `simulation_distance` | Legt fest, wie viele Chunks weit um ihn herum die Welt tickt, unabhängig von der eigenen Distanz des Servers. | `chunks`, von 2 bis 32, oder 0 für den Wert des Servers. |
| `save` | Speichert ihn jetzt. | |
| `commands` | Sendet ihm seine Befehle erneut. | |
| `show_slots` | Sagt dem Client des Spielers sofort, was in Slots seines Inventars ist, wie Paper es tut, wenn ein Plugin sie setzt. Was sich wirklich geändert hat, wird nach dem Aufruf noch einmal gesendet. Bei einem Plugin, das Paper nicht folgt, geschieht nichts. | `slots`, ein Int-Array: 0 bis 40, 41 für den Körper, 42 für den Sattel und -1 für den Mauszeiger. Mit `open` sagt es das offene Menü, und nichts wird noch einmal gesendet. |
| `hide` | Verbirgt einen Spieler oder eine Entität vor ihm oder zeigt sie. Das gilt, bis das Plugin endet oder der oder die Verborgene geht oder entladen wird. Mit einem Namen unter `by` zählt es für ein Plugin dieses Namens und bleibt, wenn dein Plugin endet. Liefert `changed`, ob sich dadurch etwas an seiner Sicht geändert hat. | `uuid`, `on` und eventuell `by`. |
| `list` | Hält einen Spieler aus seiner Tab-Liste heraus oder nimmt ihn auf. | `uuid` und `on`. |
| `tab_name`, `tab_order` | Setzt seinen Namen in der Tab-Liste oder seinen Platz. | `name` oder `order`. |
| `display_name` | Setzt den Namen, unter dem der Chat und andere Plugins ihn zeigen, bis er den Server verlässt. Ohne `name` ist es wieder sein eigener. | `name` und `end`, die `§`-Codes, mit denen ein Text endet. |
| `tab_text` | Setzt den Text über und unter seiner Tab-Liste, bis er geht, einen für alle Plugins. Fehlt einer der beiden, verschwindet er, oder er bleibt mit `keep` 1. Ein leeres Compound nimmt ihn weg. Mit `again` wird er nur noch einmal gesendet, falls er genau so oft gesetzt wurde. Liefert `count`, wie oft er gesetzt wurde. | `header` und `footer`, `keep` und `again`. |
| `transfer` | Schickt ihn auf einen anderen Server. | `host` und `port`. |
| `store_cookie` | Hinterlegt Bytes bei seinem Client. | `key` und `value`, bis zu 5120 Bytes. |
| `completions` | Ändert, was der Chat für ihn vervollständigt. | `action`, 0 hinzufügen, 1 entfernen und 2 setzen, und `words`. |
| `add_pack`, `remove_pack` | Bietet ein Ressourcenpaket an oder nimmt eines weg. | `id`, `url`, `hash`, `required` und `prompt`. Ohne `id` verschwinden alle. |

Diese gelten für die Spieler, die ein Plugin mit `player_add` erstellt hat und die [keinen Client](players.md#players-without-a-client) haben. Bei jedem anderen Spieler liefern sie `bad_argument`. Alle außer `leave` geschehen nach dem Ende des Aufrufs, in der Reihenfolge mit dem, was er sonst von ihnen verlangt. Plugins erhalten also die Ereignisse, die daraus folgen.

| Aktion | Funktion | Angaben |
| --- | --- | --- |
| `tick` | Ein Tick des Spielers, wie ihn die anderen durch die Verbindung ihres Clients erhalten: Er bewegt sich, atmet, isst und wird verletzt. Solange sein Chunk nicht geladen ist, wartet er. | Die Tasten, die er dabei hält: `forward` und `sideways`, Floats von -1 bis 1, links über 0, und `jump`, 0 oder 1. |
| `place` | Er ist woanders in seiner Welt oder anders gedreht und bewegt sich weiter wie zuvor. Kein Ereignis. | `at`, drei Doubles, `yaw` und `pitch`. Was fehlt, bleibt. |
| `options` | Was ein Client über sich sagen würde. Welche Chunks der Spieler geladen hält, richtet sich nach `view_distance`, 2, bis du es setzt, und nach der Sichtweite des Servers. Eine Änderung löst `"client_options"` aus. | `locale`, `view_distance`, `chat_visibility`: `full`, `system` oder `hidden`, `chat_colors`, `skin_parts`, ein Bit für jeden Teil, `main_hand`: `left` oder `right`, `text_filtering`, `server_listing` und `particles`: `all`, `decreased` oder `minimal`. Was fehlt, bleibt. |
| `click` | Ein Klick oder Tastendruck, als käme er vom Client des Spielers, mit denselben Regeln und denselben Ereignissen. Ein Client versucht es mit beiden Händen an dem, worauf er zeigt, und dann ohne, bis eine etwas bewirkt. Verlange alle in dieser Reihenfolge. Die nach der ersten, die etwas bewirkt, entfallen. | `do`: `use_block`, `use_item`, `use_entity`, `attack`, `punch` für den zugehörigen Armschwung, `dig`, um einen Block anzufangen, `stop_digging`, `dug`, wenn er durch ist, `release`, um den benutzten Gegenstand loszulassen, etwa einen Bogen, `stop_using`, `swap_hands`, `drop`, `drop_all`, `stab` oder `loaded`, denn ohne das zählt in den ersten drei Sekunden des Spielers nichts anderes. `pos` und `face` für einen Block, `cursor`, die angeklickte Stelle, von der Ecke des Blocks oder den Füßen der Entität aus, `entity` und `hand`, 1 für die andere. |
| `leave` | Der Spieler geht und wird gespeichert. Im Chat erfährt es niemand, `"player_quit"` hat die Meldung aber. Der Aufruf findet ihn nicht mehr, und das Ereignis kommt im nächsten Tick. | |

Und diese ändern nur, was der Client eines Spielers zeigt, bis der Server das nächste Mal das Echte sendet:

| Aktion | Zeigt | Angaben |
| --- | --- | --- |
| `show_block`, `show_blocks` | Andere Blöcke. | `pos` und `state` oder `blocks`, ein Int-Array aus `x`, `y`, `z` und Zustand für jeden. |
| `show_tile` | Andere Daten in einer Blockentität. | `pos`, `type` und `data`. |
| `show_sign` | Den Editor eines Schilds, das es nicht geben muss. Was der Spieler schreibt, kommt als `"sign_written"` zurück. | `pos` und `front`, 0 für die Rückseite. |
| `show_crack` | Einen Block beim Abbauen. | `pos`, `id`, eine Zahl für jeden gezeigten Block, und `stage`, 0 bis 9. |
| `show_level_event` | Ein Level-Ereignis. | `pos`, `event` und `data` oder `record`, der Gegenstand der Schallplatte, deren Musikstück ein Ereignis nimmt. |
| `show_map` | Was auf einer Karte ist. | `map`, `scale`, `locked`, `icons`, jeweils mit `type`, `x`, `y`, `rotation` und eventuell `name`, sowie `x`, `y`, `width`, `height` und `colors`, der Teil des Bilds, der sich ändert. |
| `show_experience` | Eine andere Erfahrungsleiste. | `progress`, `level` und `total`. |
| `show_health` | Andere Herzen und anderen Hunger oder wieder die eigenen. | `health`, `food` und `saturation`. |
| `health_scale` | Volle Gesundheit als so viele Punkte, zwei je Herz, bis er geht. | `scale` und `on`. |
| `compass` | Einen anderen Ort, auf den Kompasse zeigen. | `pos`, `dimension` und `yaw`. |
| `show_effect` | Einen Effekt oder mit `gone` keinen. | `entity`, `id`, `amplifier`, `duration` und `flags`. |
| `show_event`, `show_hurt` | Ein Entitätsereignis oder die Neigung bei Verletzung. | `entity` und `event` oder `yaw`. |
| `show_sound` | Ein Geräusch, das einer Entität folgt. | `entity`, `sound` mit der ID und wahlweise `category`, nummeriert wie bei `player_sound`, `volume`, `pitch` und `seed`. Mit `at`, drei Zahlen, bleibt es stattdessen an diesem Ort. |
| `show_equipment` | Was eine Entität hält und trägt. | `entity` und `slots`, ein Compound aus Gegenständen. |
| `stop_sound` | Stoppt Geräusche. | `sound` und `category`. |
| `game_event` | Ein Spielereignis, etwa Regen. | `event` und `param`. |

`world_act` hat zwei, die etwas tun. `explode` nimmt `at`, `power`, bis 128, `fire`, `breaks`, 0, um Blöcke in Ruhe zu lassen, und `source`. Ohne `source` lässt jeder zerstörte Block seine Drops fallen. Mit einer entscheiden die Spielregeln für TNT oder für Mobs, und die Explosion verletzt sie nur, wenn `hurts_source` 1 ist. Die andere, `save`, speichert jede Welt wie `save-all flush`, und bei der Rückkehr des Aufrufs sind die Dateien vollständig. `forget_uuid`, mit dem `name` einer Welt, die nicht offen ist, entfernt die UUID, die Paper in ihrem Ordner gespeichert hat. Dafür ist auch `whole_world` nötig. `put_player`, mit `player`, einer UUID, und `data`, allem, was `get_saved` liefert, speichert das für einen Spieler, der nicht online ist. Es kommt nach allem, was beim Verlassen noch gespeichert wird. Was der Server in dieser Datei für sich selbst führt, etwa Gegenstände, die er noch zurückgeben muss, bleibt so, wie es in der Datei steht. Es schlägt mit `conflict` fehl, wenn der Spieler online ist oder gerade beitritt, mit `not_found`, wenn er noch nie hier war, und mit `bad_argument`, wenn die Daten einem anderen Spieler gehören oder ein Login sie nicht lesen könnte. Dafür ist auch `player_admin` nötig.

### Abfragen {#looks}

Eine Aktion, deren Name mit `get_` beginnt, sieht nur nach und antwortet mit dem Gefundenen, auch im Handler eines Ereignisses. Einem nativen Plugin liefern sie `wrong_phase`.

| Abfrage | Antwort | Angaben |
| --- | --- | --- |
| `get_data` | Die gespeicherten Daten der Entität. | `keys`, eine Liste, um nur diese zu erhalten. |
| `get_state` | Diejenigen der Wörter unter [Zustände](#states), die sie hat. | `of`, eine Liste von Wörtern. |
| `get_synced` | `values`, ein Byte-Array für jeden Wert, den Clients von ihr haben: seine ID, 1, wenn er nicht der Standard ist, sonst 0, dann die ID seines Serialisierers und der Wert, wie `set_entity_data` sie hat. | |
| `get_sight_range` | Wie weit sie zu sehen ist, in Blöcken: `blocks` für sie allein und `reach` mit dem, was auf ihr reitet. Leer, solange sie noch nicht verfolgt wird. | |
| `get_path` | Der Weg, auf dem ein Mob ist, oder der, den er fände: `nodes`, ein Int-Array aus `x`, `y` und `z` für jeden Knoten, `next`, zu welchem er geht, und `reached`, ob er dort endet. Leer für keinen. | `to` und `reach`, wie viele Blöcke entfernt nah genug ist. |
| `get_goals` | `goals`, ein Compound für jedes Ziel eines Mobs: `name` oder `id` bei einem des Plugins, `priority`, `controls` und `running`. `targets` sagt, ob es bestimmt, wen der Mob verfolgt. Daneben `chooses`, ob Ziele in seinem nächsten Tick beginnen und enden, was sie in jedem zweiten tun. | |
| `get_dig` | Bei einem Schnüffler: `can`, ob er dort graben darf, wo er ist, oder `at`, ein Block, an dem er graben könnte, jedes Mal ein anderer und weggelassen, wenn er keinen findet. | `finds`, 1 für `at`. |
| `get_memory` | `value`, was sich das Gehirn eines Mobs unter einem Namen merkt, weggelassen, wenn das nichts ist. | `name`. |
| `get_combat` | Der Kampf, in dem ein Spieler oder Mob ist. `entries` sind seine Verletzungen, die älteste zuerst: `type`, eine Schadensart, `cause` und `direct`, die UUIDs des Verursachers und dessen, was ihn getroffen hat, `amount`, `distance`, wie tief er gefallen war, und `fall`, wovon er fiel: `generic`, `ladder`, `vines`, `weeping_vines`, `twisting_vines`, `scaffolding`, `other_climbable` oder `water`. `significant` ist die Stelle des schlimmsten Sturzes darunter, `hurting` und `fighting`, ob der Kampf noch andauert und ob gegen jemanden, `duration`, wie viele Ticks er gedauert hat, `last`, wie alt er bei der letzten Verletzung war, und `falling`, wovon er jetzt fallen würde. | `message`, um auch die `message` zu erhalten, die sein Tod jetzt hätte. |
| `get_reward` | `experience`, was ein Mob jetzt fallen ließe. Ein Teil wird jedes Mal ausgelost. | |
| `get_hangs` | 1 oder 0, wenn ein Gemälde oder ein Rahmen mit dieser Änderung herunterfiele. | `Facing` für einen Rahmen, `facing` oder `variant` für ein Gemälde, wie sie jeweils gespeichert werden. |
| `get_viewers` | `viewers`, die UUIDs der Spieler, deren Clients sie haben, und `by_default`. | |
| `get_guards` | `guards`, was jede Art von Schutz von einem Schaden abzöge. | `type` und `amount`. |
| `get_sees` | 1 oder 0, wenn ein Plugin etwas vor dem Spieler verbirgt. | `uuid`. |
| `get_client` | Was der Server über den Client des Spielers weiß, etwa `brand`, `address`, `input` und `idle_ms`. `loaded` ist 1, sobald er die Welt um sich hat. `made` ist mit dem Wert 1 da, wenn ein Plugin den Spieler erstellt hat, der dann keinen hat. `display_name` und `display_end` sind da, solange ein Plugin ihn anders nennt. Mit `display_name` in `only` antwortet es nur mit diesen beiden. `header` und `footer` sind die Texte seiner Tab-Liste und `tab_count`, wie oft sie gesetzt wurden. Mit `tab_text` in `only` antwortet es nur mit diesen. | `only`. |
| `get_respawn` | Wo der Spieler durch sein Bett oder seinen Anker respawnen würde: `dimension`, `at`, `yaw` und `pitch`. | |
| `get_break` | Was den Spieler davon abhielte, einen Block abzubauen, jeweils mit 1 und nur, wenn es zutrifft: `refused`, dass das, was er hält, es im Kreativmodus nicht kann, etwa ein Schwert, `stays`, dass es nur Spielleiter dürfen, und `barred`, sein Spielmodus. Mit `xp` auch, wie viel Erfahrung der Block gibt, `xp`, durch einen Probelauf ermittelt, wenn den Spieler nichts davon abhält, der Block welche geben kann und kein Schritt des Servers halb fertig ist. Mit `drops` in einem `"block_break"` auch, was der Block des Ereignisses jetzt gibt, `drops`, wenn der Spieler inzwischen etwas anderes hält, etwa weil sein Werkzeug beim Abbauen anderer Blöcke in diesem Ereignis verbraucht wurde. | `pos` sowie `xp` und `drops`, 0 oder 1. |
| `get_stat`, `get_cooldown` | `count` oder `ticks`. | `kind` und `value` oder `group`. |

Und von einer Welt, mit `world_act`:

| Abfrage | Antwort | Angaben |
| --- | --- | --- |
| `get_ray` | Der Block, auf den eine Linie zuerst trifft: `at`, `block` und `face`. | `from`, `to`, `solid`, 1 nur für das, was beim Gehen im Weg ist, und `fluids`, 1 für Quellen und 2 für alle. |
| `get_near` | `entities`, die Handles dessen, was in einem Quader ist, und `boxes`, sechs Doubles für jedes. | `box`, sechs Doubles. |
| `get_structure` | Die ID des nächsten Bauwerks, `found`, und wo es ist, `at`, oder nichts. | `pos`, `of`, eine Liste von Bauwerks-IDs, `radius`, wie viele der Quadrate, in denen es platziert wird, weit gesucht wird, ohne Angabe 100, und `unexplored`, 1 für eines, zu dem noch keine Entdeckerkarte geführt hat. |
| `get_biome` | Die ID des nächsten Bioms, `found`, und wo es ist, `at`, oder nichts. | `pos`, `of`, eine Liste von Biom-IDs, `radius` in Blöcken und die Schrittweiten der Suche, `across` und `up`, ohne Angabe 32 und 64. |
| `get_biome` mit `natural` | Was der Generator der Welt selbst sagt, egal was ihre Chunks haben: `found`, bei `biome` die ID des Bioms an einer Stelle oder bei `all` eine Liste aller, die er erzeugen kann, oder `climate`, Temperatur, Feuchtigkeit, Kontinentalität, Erosion, Tiefe und Seltsamkeit an einer Stelle in Zehntausendsteln. Bei `block` ist es, wie ein Block ist, ohne dass sein Chunk geladen wird: sein Biom als `found`, wo die Zelle aus vier Blöcken beginnt, die dieses Biom hat, als `at`, `temperature` und `downfall` und das `light` des Himmels. | `natural`, eines von `biome`, `all`, `climate` und `block`, `pos` für eine Stelle und bei `block` auch `of`, eine Liste mit einer Biom-ID, um das Klima in diesem Biom zu bekommen. |
| `get_poi` | Die Typen der Points of Interest in der Umgebung, `found`, und wo jeder ist, `at`. | `pos`, `of`, eine Liste von Typ-IDs, `radius` in Blöcken, höchstens 4096, und `taken`, 0 für die mit freiem Platz und 1 für die, die jemand belegt. |
| `get_attributes` | `attributes`, die Attribute, mit denen Entitäten eines Typs beginnen, jeweils mit ihrem Basiswert. | `of`, die ID des Typs. |
| `get_burn` | Wie viele `ticks` ein Gegenstand als Brennstoff brennt, 0 für einen, der nicht brennt. Ein Schmelzofen oder Räucherofen verbraucht ihn schneller. | `item`, der Gegenstandsstapel. |
| `get_left` | Was eine Entität war, als sie die Welt verließ: was sie gespeichert hat als `data`, ihr Quader `box`, wie hoch ihre Augen sind, `eyes`, und wie viele `ticks` sie da war. Nichts für eine, die nicht aufbewahrt wird: Der Server behält die letzten paar tausend, nach denen ein Plugin gefragt hat, und nur, solange ein Plugin läuft, das sich nach Paper richtet. | `entity`, das Handle, das sie hatte. |
| `get_synced_type` | `values`, was Clients von einem frisch erzeugten Mob eines Typs haben, wie bei `get_synced`. | `of`, die ID des Typs. |
| `get_path_type` | Was eine Stelle für einen gehenden Mob ist, `type`: der Name von Minecraft dafür in Kleinbuchstaben, etwa `walkable`. | `pos`. |
| `get_saved` | Die gespeicherten `data` eines Spielers, `count` einer Statistik oder wann er zum ersten Mal kam, das vorletzte Mal ging, sich zuletzt anmeldete und zuletzt gesehen wurde. Er muss nicht online sein. Mit `stored` 1 ist `data` auch bei einem Spieler, der online ist, das, was in seiner Datei steht, samt Speicherungen, die noch unterwegs sind, und nicht sein jetziger Stand. | `uuid` und `kind` und `value` oder `times`. |
| `get_player_entity` | Die `entity` eines Spielers. Anders als `player_entity` antwortet es auch für einen, der gestorben und noch nicht respawnt ist. Seine Attribute und Daten lassen sich weiterhin lesen. | `player`. |

### Zustände {#states}

Die Aktion `state` ändert diese Wörter, und die Abfrage `get_state` liest sie. Gespeichert werden sie nicht, außer `aware`, `burns_in_day`, `goes_in_peaceful`, `most_air`, `freeze_locked`, `friction`, `ticks_itself` und `stays_invisible`: Wurde eines davon einmal geändert, wird es mit der Entität gespeichert, unter dem Namen, den Paper dafür hat, etwa `Bukkit.Aware`. Ein Wort, das die Entität nicht hat, wird ignoriert, und die Abfrage lässt es weg. Ein Spieler, der respawnt, behält `most_air`, `freeze_locked`, `collides`, `most_no_damage_ticks`, `affects_spawning`, `flying_fall_damage` und `stays_invisible`.

Ja oder nein ist 1 oder 0. Eine andere Entität ist in der Aktion ihr Handle oder 0 für keine und in der Abfrage ihre UUID. Gibt es keine, lässt die Abfrage das Wort weg.

| Für | Wörter |
| --- | --- |
| Spieler | `ticks`, wie lange er schon da ist. `exp_ticks`, wie lange es dauert, bis er wieder Erfahrung aufheben kann. `affects_spawning`, 0, damit seinetwegen nichts spawnt. `flying_fall_damage`, 1, damit Stürze ihn verletzen, auch wenn er fliegen darf, -1, bis ein Plugin es setzt. `floating_ticks`, wie lange er schon in der Luft hängt, wofür seine Verbindung getrennt wird. `full_regen_every`, wie viele Ticks zwischen den Heilungen eines ganz satten Spielers liegen, normalerweise 10, `regen_every`, dasselbe für einen nicht ganz satten, normalerweise 80, und `starve_every`, wie viele es sind, bis der Hunger ihn wieder verletzt, normalerweise 80. `hurt_yaw`, aus welcher Richtung sein letzter Treffer kam, in Grad gegenüber seiner Blickrichtung. Nur zum Lesen: `view_chunks`, was `view_distance` gesetzt hat, und `simulation_chunks`, was `simulation_distance` gesetzt hat. `sent_chunks`, ebenfalls nur zum Lesen, sind die Chunks, die sein Client hat, jeder als `z << 32 \| (x & 0xffffffff)`. |
| Spieler, Mobs, Rüstungsständer | `most_air`, wie viele Ticks lang sie den Atem anhalten kann. `collides`, 0, damit andere sie nicht schieben und Projektile durch sie hindurchfliegen. `most_no_damage_ticks`, womit `no_damage_ticks` nach einem Schlag beginnt, normalerweise 20. `pose_locked` und `freeze_locked`, 1, damit ihre Pose oder ihre Unterkühlung bleibt, wie sie ist. `stays_invisible`, 1, damit sie unsichtbar bleibt, egal was ihre Effekte und ihr Spielmodus sagen, sobald `invisible` sie unsichtbar gemacht hat. Nur zum Ändern: `stance`, die Nummer ihrer Pose. `exempt`, eine Liste von UUIDs, für die `collides` umgekehrt gilt. Nur zum Lesen: `slots`, welche Ausrüstungsplätze sie gerade benutzen kann, zusammengezählt: Haupthand 1, Nebenhand 2, Füße 4, Beine 8, Brust 16, Kopf 32, Körper 64, Sattel 128. |
| Alle außer Spielern | `ticks`, wie lange sie schon lebt. `saved`, 0, um sie nicht mit der Welt zu speichern. `no_physics`, 1, um sie durch Blöcke zu lassen. `incendiary`, ob ihre Explosion Feuer hinterlässt, weggelassen, bis ein Plugin es setzt. `blast_power`, wie stark die Explosion eines Feuerballs oder Witherschädels ist, weggelassen, bis ein Plugin es setzt. `shot_from`, der Werfer, aus dem sie kam, ein Int-Array aus drei Werten. `size`, wie breit und wie hoch sie ist, zwei Floats. Das gilt, bis sich etwas an ihr ändert, das ihre Größe bestimmt. Eine leere Liste stellt die übliche Größe wieder her. Nur zum Lesen: `controller`, wer sie steuert, `can_be_shot`, ob ein Projektil sie treffen kann, und `lets_through`, ob ein Feuerball trotzdem durch sie hindurchfliegt. `ticks_itself`, 0, damit der Server sie nicht tickt: Sie bleibt, wie sie ist, bis ein Plugin sie ändert. `step_height`, welche Höhe sie im Gehen überwindet. Lebende Entitäten haben das stattdessen aus ihrem Attribut. `friction`, 0, damit weder Luft noch Boden sie bremst, 1, damit beide es immer tun, -1 wie bei ihrer Art. Ein Gegenstand behält dabei nur sein waagerechtes Tempo, und eine Lore richtet sich nicht danach. `needs_sync`, 1, damit Clients in diesem Tick erfahren, wie sie sich bewegt. Nur zum Lesen: `was_at`, wo sie zu Beginn ihres letzten Ticks war, drei Doubles, und `collided`, wogegen sie dabei gestoßen ist, zusammengezählt: 1 für eine Wand, 2 für etwas über oder unter ihr, 4 für den Boden. Ebenfalls nur zum Lesen: `depths`, wie tief sie in Wasser und in Lava steht, zwei Doubles, und `was_in_snow`, ob sie im Tick davor in Pulverschnee war. |
| Mobs | Nur zum Lesen: `seats`, wo seine Reiter sitzen, bevor er sich dreht, eine Liste aus drei Doubles für jeden. `moves_to`, wohin er geradeaus geht und wie schnell, vier Doubles, oder eine leere Liste zum Anhalten. `operation`, 0, während er wartet, 1 auf dem Weg dorthin, 2 beim Seitwärtsgehen und 3 beim Sprung auf einen Block. `behaviors`, ob sein Gehirn etwas zu tun hat, 0, um alles daraus zu entfernen. Nur zum Ändern: `behaving`, 0, um zu beenden, was sein Gehirn gerade tut, sodass es beim nächsten Denken neu beginnt, `path_next`, zu welchem Knoten seines Wegs er als Nächstes geht, `strafes`, wie weit er vorwärts und seitwärts tritt, zwei Floats, und `jumps`, 1, um ihn springen zu lassen. Nur zum Lesen: `moves` und `looks`, ob er geradeaus unterwegs ist und ob er irgendwohin schaut, und `looks_to`, wohin. |
| Mobs, Rüstungsständer | `arrow_ticks` und `stinger_ticks`, wie lange es dauert, bis der nächste herausfällt. `body_yaw` und `head_yaw`, wohin Körper und Kopf zeigen. `uses_portals`, 0, um sie von Portalen fernzuhalten. `riptiding`, ob sie sich dreht wie jemand mit Sog, auch bei einem Spieler. `forwards`, `sideways` und `upwards`, wie sie steuert, und `speed`, wie schnell sie sich dorthin bewegt. `travels`, 0, damit sie steuert, sich aber nicht selbst bewegt, für ein Plugin, das sie mit `travel` bewegt. `hurt_ticks`, wie lange sie noch verletzt aussieht. `steps_heard`, 0 für lautlose Schritte. Nur zum Ändern: `step_sound`, ein Geräusch für ihre Schritte. Nur zum Lesen: `steps`, wie viele lautlose sie gemacht hat. `fire_immune` und `fall_immune`, ob Feuer und Stürze ihr nichts anhaben. `jumps_itself`, 0, damit sie nicht vom Boden abhebt, wenn sie springen würde, für ein Plugin, das sie mit `jump` springen lässt, und dazu nur zum Lesen `jumps_tried`, wie oft sie es getan hätte. `eyes_in_water` und `dismounts_underwater`, ob ihre Augen als unter Wasser gelten und ob ihre Reiter dort absteigen müssen: 1, 0 oder -1 für das Übliche. Nur zum Ändern: `shown_as`, der Typ, für den Spieler sie halten, die sie von da an zu sehen bekommen, oder leerer Text für ihren eigenen. Eine, die mit `CalciteShownAs` in ihren Daten gespawnt wird, hat ihn von Anfang an. Nur zum Lesen: `swims_from`, wie tief eine Flüssigkeit sein muss, damit sie schwimmt, statt zu gehen, ein Double, und bei Mobs `head_turn`, wie weit sich der Kopf vom Körper wegdreht, in Grad. |
| Mobs | `aware`, 0, damit er von selbst nichts tut, wobei er weiterhin fällt und geschoben wird. `turns_body`, `moves_itself` und `looks_itself`, 0, um dem Plugin zu überlassen, wie sich sein Körper dreht, wie er sich bewegt und wohin er schaut, was es dann mit `run` ausführt. `aggressive`, ob er angriffsbereit aussieht. `idle_ticks`, wie lange schon kein Spieler in seiner Nähe war, wonach er verschwinden kann. `burns_in_day`, ob ihn Tageslicht verbrennt. `raid_ticks_outside`, wie lange er schon von seinem Überfall weg ist. Nur zum Lesen: `stays_in_peaceful` und `sunlight`, wie wahrscheinlich ihn die Sonne in einem Tick anzündet, wenn er zu denen gehörte, die brennen. `eye_light`, auch nur zum Lesen, wie hell es an seinen Augen ist, von 0 bis 1, und bei wenigen Arten immer 1. `floats`, `opens_doors` und `passes_doors`, ob seine Wege durch Wasser, geschlossene Türen und offene führen. `path_reach`, wie weit mindestens nach Wegen für ihn gesucht wird, in Blöcken, wenn das mehr als seine Folgereichweite ist. `goes_in_peaceful`, ob er im friedlichen Modus die Welt verlässt, -1 wie bei seinem Typ. Nur zum Ändern: `ambient_sound`, `hurt_sound` und `death_sound`, die IDs von Geräuschen anstelle seiner eigenen oder leerer Text für keines. `synced`, eine Liste von Werten in der Form von `get_synced`, und zwar die seiner Art eigenen ab 8 außer seiner Gesundheit, aber keinen, der etwas anderes benennt, etwa eine Variante oder einen Gegenstand. |
| Pferde und Verwandte | `rearing`. `most_temper`, wie hoch sein Temperament steigt, 100 oder 30 bei einem Lama. |
| Lamas | `caravan_head` und `caravan_tail`, wem es folgt und wer ihm folgt. |
| Schweine, Schreiter | `boost_ticks`, wie lange sein Spurt dauert, und `boosted_ticks`, wie viel davon vorbei ist. Ein Schreiter hat auch `shivering`. |
| Wölfe | `interested`, ob er den Kopf schief legt. Nur zum Lesen: `wet`. |
| Füchse | `interested`, `pouncing`, `faceplanted` und `defending`. |
| Katzen | `lying` und `head_up`. |
| Kamele, Wüstenzombie-Kamele | `sitting`, 1 zum Hinsetzen und 0 zum Aufstehen, sofort. |
| Wölfe, Katzen, Papageien, Nautilusse | `tame`, egal wem es gehört. Ohne Besitzer wird es nicht gespeichert. |
| Pandas | `sitting`, `on_back`, `rolling` und `sneezing`. `unhappy`, `sneeze` und `eating` in Ticks. Nur zum Lesen: `thunder`, ob er Angst vor einem Gewitter hat. |
| Dorfbewohner, fahrende Händler | `unhappy`, wie viele Ticks lang er den Kopf schüttelt. |
| Hilfsgeister | `dancing` und `can_duplicate`. `keeps_dancing`, 1, um ohne Plattenspieler weiterzutanzen. `jukebox`, wo der steht, zu dem er tanzt, ein Int-Array aus drei Werten. |
| Mobs, die sich scheren lassen | Nur zum Lesen: `shearable`, ob es gerade etwas abzuscheren gibt. |
| Schleime, Magmawürfel, Schwefelwürfel | `wanders`, 0, damit er bleibt, wo er ist, solange er niemanden verfolgt. |
| Fahrende Händler | `drinks_potions` und `drinks_milk`, 0, damit er sie nicht trinkt. |
| Gürteltiere | `pose`: 0 ruhig, 1 rollt sich ein, 2 verängstigt, 3 rollt sich aus. |
| Schnüffler | `pose`: 0 ruhig, 1 glücklich, 2 wittert, 3 schnüffelt, 4 sucht, 5 gräbt, 6 steht auf. |
| Kupfergolems | `pose`: 0 ruhig, 1 nimmt einen Gegenstand, 2 findet keinen, 3 legt einen ab, 4 legt keinen ab. |
| Axolotl | `playing_dead`. |
| Fledermäuse | `flies_to`, ein Int-Array aus drei Werten. |
| Bienen | `rolling` und `sting_ticks`, wie lange ihr Stich her ist. `keeps_rolling`, 1 oder 0, damit sie sich dreht oder nicht, -1, um es der Biene zu überlassen. |
| Schwefelwürfel | Nur zum Lesen: `can_explode`, ob er etwas hält, das explodiert und noch nicht gezündet ist. |
| Phantome | Nur zum Lesen: `came_for`, die UUID des Spielers, dessentwegen es von selbst kam. |
| Kabeljau, Lachs, Tropenfisch | Nur zum Lesen: `school_size` und `school_most`, wie viele in seinem Schwarm sind und sein können, und `school_leader`, wem er nachschwimmt. |
| Kamele | `dashing`. |
| Delfine | `treasure`, ein Int-Array aus drei Werten. |
| Frösche | `tongue_target`, wen seine Zunge fangen will. |
| Papageien | Nur zum Lesen: `ride_ticks`, wie lange er schon auf keiner Schulter mehr sitzt. |
| Eisbären | `standing`. |
| Schildkröten | `laying`. Nur zum Lesen: `going_home`. |
| Knarze | `active`. |
| Creeper | `swell`, wie nah er am Explodieren ist: 0 gar nicht, 30 so weit. `igniter`, die UUID dessen, der ihn gezündet hat, wie sie gespeichert wird. |
| Endermen | `screaming` und `stared_at`. |
| Ghasts, Plagegeister | `charging`. |
| Wächter | `moving` und `beam_target`, auf wen sein Strahl gerichtet ist. `beam_ticks`, wie nah der Strahl daran ist zu verletzen, von -10 bis 80 oder 60 bei einem Großen Wächter. |
| Piglins | `charging_crossbow` und `dancing`. `barter_items` und `loved_items`, Listen von Gegenstands-IDs, gegen die er außer denen des Spiels tauscht und auf die er aus ist. Sie werden mit ihm gespeichert. Nur zum Ändern: `dance_ticks`, wie lange er von jetzt an tanzt. |
| Zombies | `drowning`, ob er zittert, während er zum Ertrunkenen wird. |
| Räuber eines Überfalls | `celebrating`. |
| Magier, Illusionisten | `spell`: 0 keiner, 1 Plagegeister, 2 Fangzähne, 3 Wololo, 4 Verschwinden, 5 Blindheit. Ein Magier hat auch `wololo`, das Schaf, das er rot färben will. |
| Hexen | `drinking` und `using_ticks`, wie lange es dauert, bis ihr Trank leer ist. |
| Wither | `head_0`, `head_1` und `head_2`, auf wen jeder Kopf aus ist, der mittlere zuerst. `boss_bar`, ein Compound mit seiner Bossleiste, wie sie die `raids` einer Welt haben, auch mit `add` und `remove`. Nur zum Lesen: `head_turns`, wohin die beiden seitlichen Köpfe zeigen und dann wie weit nach unten, vier Floats. |
| Enderdrachen | `podium`, der Block, den er umkreist und auf dem er landet, ein Int-Array aus drei Werten, 0, 0, 0, solange kein Plugin ihn geändert hat. Nur zum Lesen: `parts`, eine Liste mit `id`, `uuid`, `pos`, `width` und `height` jedes Teils seines Körpers, und `gone`. |
| Rüstungsständer | `moves`, 0, damit er bleibt, wo er ist. `ticks_itself`, 0, damit nichts mit ihm geschieht. |
| Gegenstände | `mob_pickup`, 0, damit Mobs ihn nicht aufheben. |
| Fallende Blöcke | `expires`, 0, um ihn so lange fallen zu lassen, wie es dauert. |
| Block-, Gegenstands- und Textanzeigen | `start_interpolation`, die Ticks, bis sie sich zu bewegen beginnt, die nie gespeichert werden. Nur zum Lesen: Ändere sie über `start_interpolation` in ihren Daten. |
| Loren | `damage`, wie nah sie am Zerbrechen ist. `max_speed` in Blöcken je Tick. `slows_empty`, ob sie leer langsamer wird. `in_air` und `derailed`, drei Doubles, mit denen ihr Tempo in jedem Tick in der Luft und abseits der Schienen multipliziert wird. |
| Boote | Nur zum Lesen: `status`: 0 auf dem Wasser, 1 darunter, 2 unter fließendem Wasser, 3 an Land, 4 in der Luft. |
| Angelhaken | `hooked`, wen er gefangen hat. `wait_ticks`, wie lange es dauert, bis ein Fisch kommt, und `bite_ticks`, bis er anbeißt. `least_wait`, `most_wait`, `least_bite` und `most_bite`, woraus diese ausgelost werden. `least_angle` und `most_angle`, woher der Fisch kommt. `lures`, `sky` und `rain`, 0, um wegzulassen, was Köder, ein verdeckter Himmel und Regen an der Wartezeit ändern. Nur zum Lesen: `hook_state`, 0 fliegt, 1 eingehakt, 2 treibt, dazu `bites` und `open_water` sowie `angler`, die UUID dessen, der ihn ausgeworfen hat. `most_distance`, wie viele Blöcke er von dem entfernt sein darf, der ihn ausgeworfen hat, normalerweise 32. |
| Feuerwerksraketen | `attached`, wen sie mitzieht. |
| Blitze | `visual_only`, `flashes`, wie viele noch folgen, `bolt_ticks`, wie lange dieser dauert, und `cause`, der Spieler, der ihn herbeigerufen hat. |
| Enderaugen | `eye_ticks`, wie lange es schon fliegt. `drops_item`, ob es als Gegenstand herunterfällt. `target_at`, drei Doubles, wohin es fliegt. |
| Dreizacke | `loyalty` und `glint`. |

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
