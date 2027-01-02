---
title: Ereignisse
description: Serverereignisse mit @on behandeln, ändern oder abbrechen und eigene Ereignisse definieren.
---

# Ereignisse

Mit `@on` und dem Ereignisnamen kennzeichnest du eine Funktion als Handler. Sie läuft dort, wo das Ereignis auftritt, also in der jeweiligen Region, in der globalen Instanz oder bei Verbindungsereignissen im Netzwerkthread. Der Handler erhält das Ereignis als `Event`. Mit `e.get` und `e.player` liest du Felder aus, mit `ctx.event_set_field` änderst du ein beschreibbares Feld und mit `Event.cancel` brichst du das Ereignis ab, sofern es das zulässt. Der Host leitet ein Ereignis nur weiter, wenn mindestens ein aktives Plugin darauf reagiert. Andernfalls prüft er nur ein einziges Bit.

Als ersten Parameter gibst du den Kontext des Ausführungsbereichs an (`RegionCtx`, `GlobalCtx` oder `NetCtx`) oder mit `u64` das Kontext-Token selbst. Passt der Kontext zu keinem Ausführungsbereich des Ereignisses, lässt sich das Plugin nicht kompilieren. Drei Ereignisse treten in jeweils zwei Bereichen auf. Bei `"tick_end"` und `"resource_pack_status"` erhält ein Handler mit typisiertem Kontext nur die Aufrufe seines Bereichs, mit `u64` dagegen alle. Für `"command_preprocess"` ist `u64` vorgeschrieben, damit einem Plugin, das Befehle sperrt, kein Befehl entgeht. Das SDK prüft diese Regeln beim Kompilieren. Hast du dein Plugin mit einem älteren SDK erstellt, erhält jeder Handler unabhängig vom Kontext alle Aufrufe. Ein Handler für `"tick_end"` mit `GlobalCtx` läuft dann zusätzlich einmal pro aktiver Region. Sobald du das Plugin mit dem neuen SDK kompilierst, läuft er einmal pro Tick.

## Beispiel {#example}

Beginnt der Name eines Spielers mit `A`, erscheint beim Betreten und Verlassen des Servers keine Nachricht. Für alle anderen zeigt das Plugin eine eigene Nachricht an.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event, Text}

@plugin(id: "greeter", name: "Greeter", version: "0.1.0")
pub struct Greeter {
    join: Join
    quit: Quit
}

@on("player_join")
pub fn join(ctx: RegionCtx, e: Event) ! AbiError {
    try announce(ctx, e, "arrived")
}

@on("player_quit")
pub fn quit(ctx: RegionCtx, e: Event) ! AbiError {
    try announce(ctx, e, "left")
}

fn announce(ctx: RegionCtx, e: Event, what: str) ! AbiError {
    let player = e.player("player") else return
    let name = try ctx.player_name(player)
    if name.starts_with("A") {
        try ctx.event_set_field(String("message"), [])
    } else {
        let message = try Text.plain("{name} {what}").component(ctx)
        try ctx.event_set_field(String("message"), message)
    }
}
```

Das Plugin fordert die Berechtigung `events` in `plugin.toml` an und erhält sie auf Anfrage.

## Reihenfolge und Abbruch {#order-and-cancelling}

Für `@on` kannst du eine Priorität angeben. Die Handler laufen in der Reihenfolge `Priority.Early`, `Priority.Normal` (Standard), `Priority.Late` und `Priority.Observe`. Bei gleicher Priorität entscheiden zuerst die Abhängigkeiten der Plugins, dann ihre IDs. Auch nach einem Abbruch erhalten nachfolgende Handler das Ereignis und können den Abbruch rückgängig machen. Handler mit `Observe` sehen das Ergebnis und können es nicht mehr ändern. Ein Veto bei `player_break_check` oder `block_break_check` ist endgültig.

Sobald ein Handler zurückkehrt, werden seine Aktionen wirksam, etwa eine Teleportation oder eine Inventaränderung. Das gilt auch dann, wenn ein späterer Handler das Ereignis abbricht. Soll dein Plugin nur auf das tatsächliche Ergebnis reagieren, verwende einen Handler mit `Observe`.

Mit `ctx.event_flags()` kannst du vorab prüfen, welche Aktionen möglich sind. `EVENT_FLAG_CANCELLABLE` erlaubt den Abbruch, `EVENT_FLAG_WRITABLE` das Ändern eines Feldes. `EVENT_FLAG_CANCELLED` zeigt an, dass das Ereignis derzeit abgebrochen ist. Prüfe die Flags vor jeder Aktion, die einen Abbruch voraussetzt. Manche Ereignisse wie `"block_break"` lassen sich nur unter bestimmten Bedingungen abbrechen.

```calx
import calcite.{AbiError, BlockPos, RegionCtx}
import calcite.attrs.{Priority, on, plugin}
import calcite.kit.{Event}

@plugin(id: "floor", name: "Floor", version: "0.1.0")
pub struct Floor {
    guard: Guard
}

// Nobody walks down below y 0.
@on("player_move_block", priority: Priority.Early)
pub fn guard(ctx: RegionCtx, e: Event) ! AbiError {
    let to = e.get<BlockPos>("to") else return
    if to.y < 0 {
        try Event.cancel(ctx, true)
    }
}
```

Brichst du `"player_move"` oder `"player_move_block"` ab, weist der Server die Bewegung wie bei einer eigenen Prüfung zurück. Er setzt den Spieler an die vorige Position zurück und seine Geschwindigkeit auf null. Bei `"player_move"` stellt er auch die ursprüngliche Blickrichtung wieder her. Beide Ereignisse treten nur auf, wenn sich der Spieler selbst bewegt. Deshalb hat `cause` bei `"player_move_block"` derzeit immer den Wert `MOVE_CAUSE_WALK`. Bereits eingetretene Folgen wie Schrittgeräusche oder das Zurücksetzen der Fallhöhe bleiben bestehen.

## Viele Anfragen in kurzer Zeit {#floods}

Ein Client kann bestimmte Ereignisse beliebig oft auslösen. Beim Verbindungsaufbau sind das `"status_ping"`, `"pre_auth"`, `"player_login"`, `"configuration_start"`, `"code_of_conduct"` und `"connection_configured"`, im Spiel `"player_move"`, `"player_move_block"`, `"player_client_tick_end"`, `"tab_complete"` und `"block_break"`. Für die zugehörigen Handler, Plugin-Befehle von Spielern samt Vorschlägen und die direkten Netzwerk-Hooks für Clientpakete hat jedes Plugin ein eigenes Clientbudget, getrennt vom Tickbudget. So kann selbst ein Client, der so schnell wie möglich sendet, kein Plugin mit schnellen Handlern deaktivieren. Auch `"configuration_click"`, `"cookie_answer"` und `"query"` nutzen dieses Budget, das letzte für die Adresse, von der die Anfrage kam.

- Jedem einzelnen Aufruf steht das volle Tickbudget zur Verfügung. Nur wenn er allein dieses Budget überschreitet, zählt das als Fehler. Ein Handler, der bei jedem Aufruf zu lange braucht, wird weiterhin nach `plugin-fault-limit` Fehlern deaktiviert.
- Pro Tick teilen sich alle Aufrufe außer den direkten Netzwerk-Hooks ein weiteres Tickbudget. Auf einen Client entfällt höchstens ein Viertel davon. Ab der Konfigurationsphase zählt der Spieler als Client. Davor zählt wie bei wartenden Anmeldungen die Quelladresse der Verbindungen.
- Ist zu Beginn eines Handler-Aufrufs der Anteil des Clients oder das gemeinsame Budget bereits erschöpft, entfällt der Aufruf. Das zählt nicht als Fehler. Bei einem Ping antwortet der Server mit seinem eigenen Status, eine Anmeldung wartet auf einen späteren Tick, Vorschläge bleiben unverändert und Befehle schlagen fehl. Fällt ein Handler aus, der eine Bewegung oder einen Blockabbau abbrechen könnte, weist der Server die Aktion wie bei einem Abbruch zurück. So lassen sich Prüfungen auch mit einer Flut von Anfragen nicht umgehen. Bei einer abgelehnten Bewegung setzt der Server den Spieler zurück.
- Überschreitet ein Client sein Viertel, zieht der Server die zusätzlich verbrauchte Zeit in den nächsten Ticks von dessen Anteil ab. Verbraucht schon ein Aufruf fast das gesamte Budget, muss der Client mehrere Ticks warten. Der erste Aufruf eines Spielers pro Tick läuft auch bei erschöpftem Gesamtbudget, sofern der Spieler keine Zeit aus früheren Ticks ausgleichen muss. So können andere Clients das erste Ereignis eines Spielers nicht verdrängen. Für Adressen gilt diese Ausnahme nicht.
- Direkte Netzwerk-Hooks für eingehende Pakete, Konfigurationsaufgaben, benutzerdefinierte Nutzdaten oder Anmeldeantworten laufen immer. Sonst könnte der Server den Client abweisen, ihn warten lassen oder Daten ungeprüft durchlassen. Die Laufzeit zählt nur zum Viertel des Clients. Überlastet er einen Hook, entfallen daher nur seine eigenen Ereignisaufrufe. Sobald die Hooks seinen Anteil überschreiten, verarbeitet der Server bis zum nächsten Tick keine weiteren Pakete dieses Clients. Dann setzt er an derselben Stelle fort. So erreichen alle Pakete die Hooks in der richtigen Reihenfolge, bei hoher Last einige Ticks später. Die Verarbeitungszeit pro Tick bleibt begrenzt. Inzwischen eintreffende Daten bleiben im Arbeitsspeicher des Servers. Können nicht vertrauenswürdige Clients auf einen Plugin-Kanal zugreifen, setze deshalb zusätzlich `rate-limit` in `server.properties`.

Muss dein Handler jedes Ereignis eines Clients prüfen, etwa Bewegungen für ein Anti-Cheat-Plugin, sollte er für alle Ereignisse dieses Clients zusammen deutlich weniger als ein Viertel des Tickbudgets brauchen. Sonst weist der Server weitere Bewegungen bis zu einem späteren Tick zurück. Wie Vanilla beantwortet der Server pro Spieler und Tick eine Anfrage nach Befehlsvorschlägen.

## Eigene Plugin-Ereignisse {#a-plugins-own-events}

Mit `@event` und einem Namen definierst du eine Struktur, die das Plugin beim Laden als Ereignis registriert. Abonnenten erhalten alle Felder. Nur Felder mit `@mutable` dürfen sie ändern. Optionale Felder sind ausgeschlossen. `fire` ruft vor der Rückkehr alle Abonnenten nach den oben beschriebenen Regeln für Reihenfolge und Abbruch auf. Als Ergebnis erhältst du den endgültigen Abbruchstatus und die Feldwerte nach der Verarbeitung.

```calx
import calcite.{AbiError, GlobalCtx}
import calcite.attrs.{event, plugin}

@plugin(id: "homes", name: "Homes", version: "1.0.0")
pub struct Homes {
    teleport: Teleport
}

@event("teleport")
pub struct Teleport {
    pub player: u64 = 0
    pub home: String = ""
    @mutable
    pub delay: i32 = 0
}

// The ticks to wait before the teleport, or none where a subscriber cancelled it.
pub fn delay(ctx: GlobalCtx, player: u64, home: own String) -> i32? ! AbiError {
    let sent = Teleport { player: player, home: home, delay: 60 }
    let fired = try sent.fire(ctx)
    if fired.cancelled {
        return none
    }
    return some(fired.event.delay)
}
```

In einem anderen Plugin abonnierst du das Ereignis mit `@on` und den Namen des Plugins und des Ereignisses. Gib das bereitstellende Plugin als Abhängigkeit an, damit es zuerst lädt. Fehlt das Ereignis, schlägt das Laden fehl. Mit `optional: true` entfällt in diesem Fall nur der Handler. Das gilt auch für ein integriertes Ereignis, das ein älterer Server nicht hat.

```calx
import calcite.{AbiError, GlobalCtx}
import calcite.attrs.{Priority, on, plugin}
import calcite.kit.{Event, to_bytes}
import std.nbt.{Tag}

@plugin(id: "quick", name: "Quick", version: "1.0.0")
pub struct Quick {
    faster: Faster
}

// Nobody waits more than a second.
@on("homes:teleport", priority: Priority.Early, optional: true)
pub fn faster(ctx: GlobalCtx, e: Event) ! AbiError {
    let delay: i32? = e.get("delay")
    if (delay ?? 0) > 20 {
        try ctx.event_set_field(String("delay"), to_bytes(Tag.Int(20)))
    }
}
```

Die Handler laufen im Bereich des Auslösers, sofern ihr Kontext dazu passt. In einer Region passt `RegionCtx`, in der globalen Phase `GlobalCtx` und in beiden Fällen `u64`. Wie bei einem Dienstaufruf steht den Handlern das Restbudget des auslösenden Aufrufs zur Verfügung. Zusammen mit den aufgerufenen Diensten dürfen sie höchstens vier Aufrufebenen tief verschachtelt sein. Schlägt ein Handler fehl, verfallen seine Änderungen und der nächste Handler läuft. Auch bei einer Zeitüberschreitung verfallen die Änderungen. Wie bei einem Dienstaufruf, der das Budget für weitergeleitete Aufrufe ausschöpft, entfallen dann alle weiteren Handler für diese Auslösung. Beim nächsten Mal läuft der Handler wieder wie gewohnt. Ein Plugin empfängt seine eigenen Ereignisse nicht. Auch ohne Abonnenten prüft der Host beim Auslösen die Feldnamen und bekannten NBT-Typen. Bei Feldänderungen prüft er die bekannten Typen erneut. Typfehler führen auch bei Listenelementen zu `bad_argument`. Aus benutzerdefinierten Typnamen geht die NBT-Struktur nicht hervor. Setzt kein Handler ein Feld neu, erhält der Auslöser dessen ursprüngliche Bytes zurück.

Beim Neuladen im laufenden Betrieb bleiben ID und Abonnenten eines Ereignisses erhalten. Die neue Version darf Felder hinzufügen. Entfernt sie ein Feld oder ändert dessen Typ oder Schreibschutz, lehnt der Server das Neuladen ab.

## Entitätsfilter {#entity-filters}

Manche Ereignisse betreffen Entitäten, und oft interessieren ein Plugin nur wenige Typen. Mit `@entity_filter` an einer leeren Struktur gibst du an, welche das sind. `@on` nimmt den Namen der Struktur als `filter` entgegen. Der Handler läuft dann nur für passende Entitäten. Alle anderen verursachen für das Plugin keinen Aufwand.

```calx
import calcite.{AbiError, LOG_LEVEL_INFO, RegionCtx}
import calcite.attrs.{entity_filter, on, plugin}
import calcite.kit.{Event}

@plugin(id: "ledger", name: "Ledger", version: "0.1.0", api: "1.43")
pub struct Ledger {
    livestock: Livestock
    lost: Lost
}

@entity_filter(types: "cow, sheep, pig")
pub struct Livestock {}

@on("entity_death", filter: "Livestock")
pub fn lost(ctx: RegionCtx, e: Event) ! AbiError {
    let animal = e.entity("entity") else return
    let at = try ctx.entity_snapshot(animal)
    try ctx.log(LOG_LEVEL_INFO, "livestock died at {at.x} {at.y} {at.z}")
}
```

Eine Entität muss alle angegebenen Argumente erfüllen. `types` enthält eine oder mehrere Entitätstyp-IDs, von denen eine zutreffen muss. `type_tag` ist ein Entitätstyp-Tag ohne `#`. `category` ist eine Mob-Kategorie wie `monster` oder `creature`. `misc` umfasst alles, was nicht von selbst spawnt, etwa Gegenstände, Boote, Dorfbewohner und Spieler. IDs ohne Namensraum gehören zu Vanilla. Eigene Entitätstypen eines Plugins funktionieren ebenfalls. Ein Typ oder Tag, den der Server nicht kennt, trifft auf nichts zu und wird protokolliert. Nach `/reload` liest der Server die Tags neu ein. Mit `Livestock.has(ctx, entity)` prüfst du in jedem Regionsaufruf eine einzelne Entität.

`filter` funktioniert bei `"entity_death"`, `"entity_land"`, `"mob_block_contact"`, `"player_attack_entity"`, `"player_spin_contact"`, `"player_interact_entity"`, `"effect_apply"`, `"entity_effect_tick"`, `"sulfur_launch"`, `"projectile_enter_liquid"`, `"projectile_hit"`, `"portal_use"` und `"portal_exit"`. Bei `"projectile_hit"` und `"projectile_enter_liquid"` prüft er das Projektil, nicht das getroffene Ziel. Innerhalb eines Plugins belegt ein Handler mit Filter sein Ereignis und seine Priorität allein. Gib einem zweiten Handler daher eine andere Priorität. Ein Plugin kann bis zu 64 Filter erstellen.

## API-Aufrufe {#calls}

Die Attribute lösen die folgenden Aufrufe aus. Ohne SDK musst du sie selbst ausführen.

| Aufruf | Wirkung oder Rückgabewert | Fehler |
| --- | --- | --- |
| `event_subscribe` | Abonniert beim Laden ein Ereignis mit der angegebenen Priorität. Wird von `@on` aufgerufen. | `missing_capability` bei fehlender [zusätzlicher Berechtigung](#events-that-need-another-capability), `conflict` bei erneutem Abonnement mit gleicher Priorität, `denied` bei eigenen Ereignissen, `not_found` bei undefinierten Plugin-Ereignissen, `bad_argument` bei integrierten Ereignissen, die der Server nicht unterstützt, oder einer Priorität nach `Observe`, `wrong_phase` nach Abschluss des Ladevorgangs. |
| `event_subscribe_filtered` | Abonniert beim Laden ein Ereignis für die Entitäten, die ein [Filter](#entity-filters) zulässt. Wird von `@on` bei Angabe von `filter` aufgerufen. | Wie bei `event_subscribe`, außerdem `bad_argument` bei einem Ereignis, das keinen Filter unterstützt, und `bad_handle` oder `stale_handle` bei einem Filter, der nicht dem Plugin gehört. |
| `event_cancel` | Bricht das aktuelle Ereignis ab oder hebt den Abbruch auf. | `denied` in einem Handler mit `Observe`, bei nicht abbrechbaren Ereignissen oder beim Versuch, ein Veto bei `"player_break_check"` oder `"block_break_check"` aufzuheben. `wrong_phase` außerhalb eines Ereignishandlers. |
| `event_levels` | Legt jederzeit fest, auf welcher von sechs Stufen das Plugin ein abonniertes eingebautes Ereignis hört. | `bad_argument` für eine Stufe, die es nicht gibt, oder ein eigenes Ereignis eines Plugins. `not_found` für ein Ereignis, das das Plugin nicht abonniert hat. |
| `event_cancelled` | Gibt an, ob das aktuelle Ereignis bisher abgebrochen wurde. | `wrong_phase` außerhalb eines Ereignishandlers. |
| `event_flags` | Die `EVENT_FLAG_`-Bits zeigen an, ob der Handler das Ereignis abbrechen oder ein Feld ändern darf und ob das Ereignis derzeit abgebrochen ist. | `wrong_phase` außerhalb eines Ereignishandlers. |
| `event_set_field` | Ändert ein beschreibbares Feld des aktuellen Ereignisses im NBT-Format. Eine leere Bytefolge entfernt ein optionales Feld. | `not_found` bei unbekanntem Feld, `denied` bei schreibgeschützten oder nicht mehr änderbaren Feldern sowie in einem Handler mit `Observe`, `bad_argument` bei falschem Typ, Werten außerhalb des zulässigen Bereichs oder ungültigen bzw. nicht speicherbaren Gegenständen, etwa unbekannten Gegenständen. `missing_capability` beim Ändern eines Konsolenbefehls in `"command_preprocess"` oder des Befehls in `"player_sign_command"` ohne `console`. Wer `velocity` in `portal_exit` ohne `world_write` setzt oder entfernt, erhält `missing_capability`. |
| `event_define` | Definiert beim Laden anhand einer Struktur mit `@event` ein eigenes Ereignis und gibt dessen ID zurück. | `bad_argument` bei ungültigem Namen oder Schema, `conflict` bei doppelter Namensvergabe im selben Ladevorgang, `budget_exceeded` bei mehr als 256 Ereignissen. |
| `event_lookup` | Sucht beim Laden anhand von Plugin-ID und Ereignisname nach dem Ereignis eines anderen Plugins. Wird von `@on` aufgerufen. | `not_found` wenn das Plugin nicht geladen ist oder kein solches Ereignis definiert hat. |
| `event_fire` | Löst ein eigenes Ereignis aus, ruft die Abonnenten im aktuellen Bereich auf und gibt den endgültigen Abbruchstatus und die Felder zurück. | `denied` bei fremden Ereignissen sowie in `on_unload`, in einem Aufruf des Berechtigungsanbieters oder in einem `mob_ai`-Aufruf. `not_found` bei unbekanntem Ereignis. `bad_argument` bei fehlenden oder zusätzlichen Feldern, falschen Werttypen, doppelten oder unnötig lang kodierten Feldnamen, unkodierten Nullbytes in Zeichenketten oder mehr als 1 MiB Nutzdaten, auch ohne Abonnenten. `wrong_phase` während des Ladens. |

## Ereignisse mit zusätzlichen Berechtigungen {#events-that-need-another-capability}

Jeder Handler braucht `events`. Für die folgenden Ereignisse ist jeweils eine weitere Berechtigung erforderlich. Fehlt sie, gibt der Aufruf zum Abonnieren `missing_capability` zurück.

| Ereignis | Zusätzliche Berechtigung |
| --- | --- |
| `"block_break_check"`, `"block_break_committed"`, `"item_pickup_committed"`, `"world_restore_result"` | `action_audit`, auch zum Beobachten |
| `"player_break_check"`, außer bei `Observe` | `protect_mining` |
| `"player_mined"`, `"player_break_result"` | `mine_as_player` |
| `"service_change"` | `messaging` |
| `"virtual_menu"` | `virtual` |
| `"player_teleport_result"` | `world_write` |
| `"terrain_result"` | `world_write` |
| `"plugin_broadcast"` | `broadcast_filter` |
| `"player_profile_result"` | `net_http` |

Standardmäßig gewährt der Server die für diese Ereignisse angeforderten Berechtigungen, sofern der Betreiber sie nicht verweigert. Bei `require-trusted-plugins=true` brauchen `action_audit`, `protect_mining`, `mining_observer`, `visibility_control`, `reserved_loot`, `broadcast_filter`, `mine_as_player` und `mine_from_origin` jeweils einen ausdrücklichen `grant`-Eintrag in `plugins/capabilities.toml`. Das gilt auch für Plugins in `trusted-plugins`. Siehe [Berechtigungen](capabilities-and-budgets.md#capabilities).

Importiere `calcite.broadcasts.{Broadcast}` und verwende `var notice = try Broadcast.read(event)` in einem globalen Handler für `plugin_broadcast`. Der Server prüft zuerst die Berechtigung. Nur Spieler in `notice.players` können die Nachricht erhalten. Das schreibgeschützte Feld `notice.plugin` enthält die ID des Absenders. Ein Plugin erhält auch seine eigenen Ankündigungen.

`Broadcast.replace` ändert den Text und `Broadcast.to_console` steuert die Kopie an die Konsole. Mit `try notice.exclude(ctx, players)` schließt du weitere Spieler aus. Die Ausnahmen früherer Filter bleiben erhalten. Wer `excluded_recipients` direkt mit `event_set_field` setzt, ersetzt die Liste. Ein späterer Filter kann einen Abbruch rückgängig machen. Der Server protokolliert, welches Plugin was geändert hat. Der Eintrag enthält weder den Text noch die Empfängerliste.

Schlägt ein Filter fehl oder überschreitet er sein Zeitlimit, läuft die Zustellung ohne seine Änderungen weiter. Sind Nachricht und Empfängerliste zusammen zu groß für das Ereignis, warnt der Server und sendet das Original an die Konsole und die berechtigten Spieler. Während des Ereignisses liefert `server_broadcast` auch über einen Dienst `denied`. Eine geplante Aufgabe oder ein eingereihter Konsolenbefehl kann später wieder senden. Signierter Chat, Direktnachrichten, `/say`, `/tellraw` und Meldungen über Beitritte, Abmeldungen, Todesfälle und Fortschritte lösen dieses Ereignis nicht aus.

## Ereignisse {#events}

Jedes Feld ist ein NBT-Tag. Ein Handle wie `player` ist ein Long, eine Position ein Array aus drei Int-Werten. Felder mit `*` kannst du ändern. Felder mit `?` können fehlen. Gib beim Auslesen einen Ersatzwert an. Die [Ereignisreferenz](api/events.md) beschreibt alle Felder.

### Verbindungen {#connections}

Diese Ereignisse laufen im Netzwerkbereich mit `NetCtx`. Eine Ausnahme ist `"resource_pack_status"` während des Spiels.

| Ereignis | Abbrechbar | Felder |
| --- | --- | --- |
| `"status_ping"` | Ja | `connection`, `protocol`*, `motd`*, `online`*, `max_players`*, `version_name`*, `sample`*, `hide_players`*, `icon`*?, `contact`* |
| `"pre_auth"` | Ja | `connection`, `name`, `address`, `reason`* |
| `"configuration_start"` | Nein | `connection`, `player` |
| `"login_profile"` | Ja | `connection`, `player`, `address`, `transferred`, `name`*, `uuid`*, `properties`*, `reason`*, `hold`*, `left` |
| `"player_login"` | Ja | `connection`, `player`, `address`, `transferred`, `reason`* |
| `"player_entering"` | Ja | `connection`, `player`, `address`, `transferred`, `reason`*, `waived`? |
| `"resource_pack_status"` | Nein | `connection`?, `player`?, `pack`, `action` |
| `"code_of_conduct"` | Nein | `connection`, `player`, `text`*? |
| `"connection_configured"` | Nein | `connection`, `player`, `hold`* |
| `"configuration_click"` | Nein | `connection`, `player`, `id`, `payload`? |
| `"cookie_answer"` | Nein | `connection`, `player`, `key`, `value`? |

Bei `"status_ping"` enthält `protocol` anfangs die vom Client angegebene Protokollversion. Änderst du den Wert, ändert sich die Versionsnummer in der Antwort. Anhand dieser Nummer zeigt der Client an, ob der Server kompatibel ist. Abbrechen kann das Ereignis nur ein Plugin mit `api_version` 1.193 oder neuer oder eines, das aus einem Java-Plugin entstanden ist. Andere erhalten `denied`.

`"resource_pack_status"` meldet, wie der Client nach eigenen Angaben mit einem Ressourcenpaket umgegangen ist. `pack` enthält die UUID des Pakets und `action` den Status. Während der Konfiguration enthält das Ereignis `connection` und läuft im Netzwerkbereich. Im Spiel enthält es `player` und läuft in der Region des Spielers. Ein Handler mit `NetCtx` erhält nur die erste Variante, einer mit `RegionCtx` nur die zweite. Mit `u64` erhältst du beide und prüfst, welches Feld vorhanden ist. Wie der Server mit einem Pflichtpaket umgeht, bleibt unverändert.

`"connection_configured"` tritt auf, wenn der Server einen Client in der Konfiguration nichts mehr zu fragen hat und nur noch der Platz des Spielers in der Welt vorzubereiten ist. Setzt ein Handler `hold`, bleibt der Client dort, bis das Plugin `connection_go_on` aufruft. So kann es ihm zum Beispiel mit `connection_act` einen Dialog zeigen und auf dessen `"configuration_click"` warten. Ein Plugin kann nur freigeben, was es selbst aufhält, und der Client kommt weiter, sobald ihn kein Plugin mehr aufhält. Ein deaktiviertes oder neu geladenes Plugin gibt alles frei, was es aufgehalten hat. Ein aufgehaltener Client muss weiterhin Keep-Alive-Pakete beantworten, ist nicht online und zählt nicht für `max-players`. Das wird bei der Anmeldung geprüft und noch einmal, wenn der Spieler beitritt. Nach 5 Minuten steht einmal im Log, wer aufgehalten wird und von welchen Plugins. Ein Hot Restart fordert einen aufgehaltenen Client auf, sich neu zu verbinden, wie jeden Client in der Konfiguration. Ein Neuladen, das synchronisierte Registries ändert, wird abgelehnt, solange es einen gibt. Lief ein Handler nicht, weil das Clientbudget verbraucht war, werden einen Tick später alle erneut gefragt.

`"player_login"` tritt auf, sobald der Server Sperren, die Whitelist und freie Plätze geprüft hat. Lehnt der Server die Anmeldung ab, ist das Ereignis anfangs mit der Begründung des Servers abgebrochen. Hebst du den Abbruch auf, übergeht der Spieler diese eine Prüfung. Alle anderen Prüfungen gelten weiterhin. Brichst du eine zugelassene Anmeldung ab, erhält der Spieler die Ablehnung mit der Begründung aus `reason`. Der Spieler ist noch nicht online, aber ein Handler kann `player_op_level` und `permission_check_default` zu ihm abfragen. Der Server steht bei diesem Ereignis still. Ein Plugin, das ihn aufhalten darf, kann hier also eine Datenbank oder das Web fragen und mit [`async_wait`](async-io.md#the-calls) auf die Antwort warten.

`"player_entering"` ist die letzte Gelegenheit, einen Spieler abzuweisen. Es tritt auf, wenn seine Konfiguration fertig ist, unmittelbar bevor er beitritt, und funktioniert wie `"player_login"`: Es beginnt abgebrochen, wenn der Server ihn jetzt ablehnt, weil er seit der Anmeldung gesperrt wurde oder der Platz vergeben ist. Hat ein Plugin ihn bei `"player_login"` an einer Prüfung des Servers vorbeigelassen, lehnt diese Prüfung ihn nicht noch einmal ab, und `waived` enthält den Grund, den sie genannt hätte. Das Ereignis kommt nach den Ressourcenpaketen und den übrigen Konfigurationsaufgaben. Ein Plugin, das auf eine davon wartet, kann also hier entscheiden.

`"login_profile"` kommt davor, sobald feststeht, wer ein Client ist, und sonst noch nichts geprüft wurde. Ein Handler kann `name`, `uuid` und `properties` ändern, und alles Weitere richtet sich nach dem, was der letzte hinterlassen hat: `"player_login"`, die Sperren, die Whitelist, die Operatorliste, wer schon online ist und die Datei des Spielers. `properties`, worin der Skin steht, kann jedes Plugin ändern. Für `name` und `uuid` ist `auth` nötig, und im Log steht, welches Plugin wen als wen hereingelassen hat. Ein Client wird abgewiesen, wenn er am Ende einen Namen oder eine UUID hat, die kein Spieler haben kann, oder wenn ein Handler fehlschlägt. Hat der Server einen Authentifizierungsprovider, antwortet dieser zuerst. Ein Client, für den ein lokaler Identitätsanbieter gebürgt hat, behält seinen Namen und seine UUID. Ein Spieler mit einer anderen UUID als der seines Clients hat keinen signierten Chat, da der Schlüssel des Clients für dessen eigene gilt. Ein Handler, der auf etwas warten muss, etwa eine Datenbank, setzt `hold`. Dann wartet nur diese Anmeldung, bis das Plugin `connection_go_on` aufruft, und derselbe Handler erhält das Ereignis erneut, mit dem, was er hinterlassen hat. Danach folgen die übrigen Handler. Eine Anmeldung dauert höchstens 30 Sekunden. Danach wird der Client abgewiesen, ebenso wenn das aufhaltende Plugin deaktiviert oder neu geladen wird. Geht der Client, während seine Anmeldung aufgehalten wird, erhalten die Handler das Ereignis trotzdem bis zum Ende, mit gesetztem `left`, und was sie hinterlassen, hat keine Wirkung. Das endet spätestens eine Minute nach Beginn der Anmeldung.

Pro Tick löst der Server höchstens 16 Ereignisse vom Typ `"player_login"` aus. Weitere Anmeldungen und solche, bei denen ein Handler nicht lief, warten wie bei `"pre_auth"` auf einen späteren Tick. Pro Adresse darf jeweils eine Anmeldung warten.

Pro Tick löst der Server höchstens 16 Mal `"status_ping"` und 16 Mal `"pre_auth"` aus. Wer ständig neue Verbindungen öffnet, kann so nicht für jede Verbindung die Handler aufrufen lassen. Bei vorgezogenen Ticks, etwa wenn der Server einen Rückstand aufholt, beginnt die Zählung frühestens nach einer halben Tickdauer von vorn. Innerhalb einer Tickdauer sind also höchstens doppelt so viele Ereignisse möglich. Weitere Pings beantwortet der Server wie ohne Plugin mit seinem eigenen Status. Weitere Anmeldungen prüft er in der Reihenfolge des Verbindungseingangs in späteren Ticks. Auch wenn ein Handler ausfällt, etwa weil das Clientbudget des Plugins oder der Anteil der Adresse erschöpft ist, wartet die Anmeldung. Dann laufen alle Prüfungen erneut. Ein Handler für `"pre_auth"` kann dieselbe Anmeldung daher mehrmals erhalten. Pro Adresse darf nur eine Anmeldung warten. Maßgeblich sind die IPv4-Adresse bzw. die ersten 48 Bit der IPv6-Adresse, hinter Velocity die vom Proxy weitergeleitete Adresse. Weitere Versuche von derselben Adresse weist der Server in dieser Zeit ohne Handler-Aufruf als verfrüht ab. Mit vielen Adressen lassen sich Anmeldungen weiterhin verzögern. Je 16 Anmeldungen vor ihr wartet eine Anmeldung einen Tick. Nach 30 Sekunden läuft sie ab. Erst wenn die Handler aller aktiven Plugins gelaufen sind, geht die Anmeldung weiter. Deaktiviert der Server ein Plugin wegen Fehlern, etwa weil dessen Handler für `"status_ping"` jedes Mal zu lange läuft, prüft auch sein Handler für `"pre_auth"` keine Anmeldungen mehr. Bei schnellen Handlern können beliebig viele Pings allein kein Plugin deaktivieren. Siehe [Viele Anfragen in kurzer Zeit](#floods).

### Spieler {#players}

| Ereignis | Abbrechbar | Felder |
| --- | --- | --- |
| `"player_join_place"` | Nein | `connection`, `player`, `world`*, `at`*, `yaw`*, `pitch`*, `first` |
| `"player_arriving"` | Nein | `player` |
| `"player_join"` | Nein | `player`, `message`*?, `to_player`*? |
| `"hot_restart_adopt"` | Nein | `player`, `how`, `connection`, `address`, `transferred` |
| `"player_quit"` | Nein | `player`, `message`*?, `cause`, `kicked`? |
| `"player_kick"` | Ja | `player`, `reason`*, `by_plugin`, `leave_message`*?, `cause`? |
| `"player_transfer"` | Ja | `player`, `host`*, `port`* |
| `"player_change_server"` | Ja | `player`, `server`* |
| `"player_move"` | Ja | `player`, `from`, `to`, `from_yaw`, `from_pitch`, `to_yaw`, `to_pitch` |
| `"player_move_block"` | Ja | `player`, `from`, `to`, `cause` |
| `"tab_complete"` | Nein | `player`, `command`, `suggestions`*, `from`*, `length`*, `tooltips`* |
| `"player_teleport"` | Ja | `player`, `from`, `to`*, `to_world`*, `cause`, `relatives`, `gateway`?, `yaw`*?, `pitch`*? |
| `"player_change_world"` | Nein | `player`, `from`, `to` |
| `"player_respawn"` | Nein | `player`, `world`*, `at`*, `reason`, `yaw`*, `pitch`*, `kind`, `missing`, `ends`, `asked` |
| `"player_death"` | Ja | `player`, `pos`, `drops`*, `xp`*, `source`?, `attacker`?, `direct`?, `killer`?, `weapon`?, `message`*?, `screen_message`*?, `show_messages`*?, `keep_inventory`*?, `keep_level`*?, `keep_items`*?, `respawn_xp`*?, `respawn_level`*?, `respawn_total_xp`*?, `revive`*?, `sound`*?, `sound_category`*?, `sound_volume`*?, `sound_pitch`*?, `by`?, `dealt_by`?, `gone`? |
| `"player_chat"` | Ja | `player`, `message`, `filter_mask`*?, `excluded_recipients`*?, `shown`*?, `by_plugin`? |
| `"command_preprocess"` | Ja | `player`?, `command`*, `rcon`? |
| `"block_command"` | Ja | `world`, `pos`?, `minecart`?, `name`, `command`* |
| `"unknown_command"` | Nein | `player`?, `command`, `message`*?, `rcon`?, `world`?, `pos`?, `minecart`?, `name`? |
| `"commands_sent"` | Nein | `player`, `commands`*, `trees`* |
| `"player_interact_block"` | Ja | `player`, `pos`, `face`, `hand`, `at`, `item`?, `use_block`*, `use_item`* |
| `"player_interact_entity"` | Ja | `player`, `entity`, `hand`, `drop_leads`*, `at` |
| `"player_sign_command"` | Ja | `player`, `world`, `pos`, `front`, `command`* |
| `"player_sign_change"` | Ja | `player`, `world`, `pos`, `front`, `lines`* |
| `"player_book_edit"` | Ja | `player`, `slot`, `pages`*, `title`*? |
| `"player_custom_click"` | Nein | `player`, `action`, `payload`? |
| `"player_game_mode_change"` | Ja | `player`, `old`, `new`, `cause` |
| `"player_bed_enter"` | Ja | `player`, `world`, `pos` |
| `"player_bed_leave"` | Nein | `player`, `world`, `pos` |
| `"player_attack_block"` | Ja | `player`, `world`, `pos`, `face`, `state`, `item`? |
| `"player_attack_entity"` | Ja | `player`, `entity`, `aimed`? |
| `"player_block_contact"` | Ja | `player`, `world`, `pos`, `state` |
| `"player_spin_contact"` | Ja | `player`, `entity` |
| `"player_boxes_changed"` | Nein | `player`, `world`, `change` |
| `"player_advancement_criterion"` | Ja | `player`, `advancement`, `criterion` |
| `"player_advancement_awarded"` | Nein | `player`, `advancement`, `criterion` |
| `"player_experience_gain"` | Ja | `player`, `amount`*, `reason`, `entity`? |
| `"player_level_change"` | Nein | `player`, `old_level`, `new_level` |
| `"player_use_item"` | Ja | `player`, `hand`, `item`, `sneaking`, `handled`*, `cooldown_ticks`*, `after_use`*?, `block`?, `face`?, `at`? |
| `"bucket_use"` | Ja | `player`, `world`, `pos`, `clicked`, `face`, `hand`, `fills`, `item`, `result`*, `entity`? |
| `"player_swing"` | Ja | `player`, `hand`, `item`?, `sneaking`, `block`?, `face`?, `entity`? |
| `"player_hit_block"` | Ja | `player`, `pos`, `face`, `item`?, `instant`*, `stays`? |
| `"player_dig_abort"` | Nein | `player`, `pos`, `item`? |
| `"player_release_item"` | Nein | `player`, `hand`, `item`, `ticks` |
| `"item_cooldown"` | Ja | `player`, `group`, `item`?, `ticks`* |
| `"map_fill"` | Nein | `player`, `item`, `map`* |
| `"item_pick"` | Ja | `player`, `pos`?, `entity`?, `item`, `data`, `to`*, `from`* |
| `"equipment_swap"` | Ja | `player`, `item`, `slot`, `worn`? |
| `"player_step"` | Ja | `player`, `pos` |
| `"lectern_take"` | Ja | `player`, `pos`, `item` |
| `"lectern_page"` | Ja | `player`, `pos`, `item`, `from`, `to`*, `jump` |
| `"lectern_insert"` | Ja | `player`, `pos`, `item`* |
| `"book_edit"` | Ja | `player`, `slot`, `before`, `after`*, `signing` |
| `"player_game_mode"` | Ja | `player`, `from`, `to`, `cause`, `message`*? |
| `"player_jump"` | Ja | `player`, `from`, `to`, `from_yaw`, `from_pitch`, `to_yaw`, `to_pitch` |
| `"elytra_boost"` | Ja | `player`, `item`, `hand`, `uuid`, `entity_id`, `nbt`, `spends`* |
| `"egg_throw"` | Nein | `player`, `uuid`, `entity_id`, `nbt`, `hatches`*, `count`* |
| `"sign_open"` | Ja | `player`, `pos`, `front`, `cause` |
| `"sign_written"` | Ja | `player`, `world`, `pos`, `front`, `lines` |
| `"deep_sleep"` | Ja | `player` |
| `"flower_pot"` | Ja | `player`, `pos`, `item`, `places` |
| `"move_failed"` | Nein | `player`, `from`, `to`, `from_yaw`, `from_pitch`, `to_yaw`, `to_pitch`, `reason`, `allowed`*, `logged`* |
| `"player_velocity"` | Ja | `player`, `velocity`*, `before`? |
| `"player_riptide"` | Ja | `player`, `item`, `velocity` |
| `"advancement_criterion"` | Ja | `player`, `advancement`, `criterion`, `granted` |
| `"advancement_done"` | Nein | `player`, `advancement`, `message`*? |
| `"block_harvest"` | Ja | `player`, `pos`, `hand`, `items`* |
| `"bucket_entity"` | Ja | `player`, `entity`, `item`, `result`, `hand` |
| `"recipe_discover"` | Ja | `player`, `recipe`, `notify`* |
| `"inventory_slot_change"` | Nein | `player`, `slot`, `raw_slot`, `old`?, `item`?, `triggers`* |
| `"player_hide"` | Nein | `player`, `uuid`, `hidden` |
| `"player_bed"` | Ja | `player`, `world`, `pos`, `what`, `result`, `allows`*, `explodes`*?, `message`*?, `may_sleep`?, `sets_spawn`? |
| `"player_fish"` | Ja | `player`, `hook`, `state`, `caught`?, `xp`*, `hand` |
| `"player_food"` | Ja | `player`, `food`*, `item`?, `why`, `whole` |
| `"player_exhaustion"` | Ja | `player`, `why`, `amount`* |
| `"player_lunge"` | Ja | `player`, `power`* |
| `"player_statistic"` | Ja | `player`, `kind`, `value`, `was`, `now` |
| `"merchant_trade"` | Ja | `player`, `merchant`?, `offer`*, `gives_xp`*, `counts`* |
| `"player_spawn_set"` | Ja | `player`, `why`, `world`*, `to`*, `yaw`*, `pitch`*, `forced`*, `tells`*, `message`* |
| `"player_input"` | Nein | `player`, `input` |
| `"player_use_unknown"` | Nein | `player`, `entity_id`, `attack`, `hand`?, `at`? |
| `"player_toggle"` | Ja | `player`, `what`, `on` |
| `"client_payload"` | Nein | `player`, `channel`, `payload` |
| `"client_channels"` | Nein | `player`, `channels`, `added` |
| `"client_options"` | Nein | `player`, `options`, `before` |
| `"player_op_change"` | Nein | `player`, `old_level`, `new_level` |
| `"player_loaded"` | Nein | `player`, `timeout` |
| `"custom_click"` | Nein | `player`, `id`, `payload`? |
| `"player_client_tick_end"` | Nein | `player` |
| `"player_slot_change"` | Ja | `player`, `old_slot`, `new_slot` |
| `"virtual_interact"` | Nein | `player`, `object`, `action`, `hand`?, `hit`?, `secondary`? |
| `"player_respawned"` | Nein | `player` |

Übernimmt der Server einen Spieler bei einem Hot-Restart, erhält das Plugin `"hot_restart_adopt"` anstelle von `"player_join"`, nie beides. `how` gibt an, ob der Spieler im Spiel blieb, die Konfiguration erneut durchlief oder nach einem Transfer zurückkehrte. Da der Server keinen Beitritt ankündigt, gibt es keine Nachricht.

Jeder Handler für `"player_join"`, `"player_kick"`, `"player_quit"`, `"player_transfer"`, `"player_change_server"` und `"hot_restart_adopt"` erhält ein volles Tickbudget. Die Laufzeit zählt nur für den jeweiligen Spieler. Auch bei erschöpftem Spieleranteil läuft der Handler. Überschreitet er sein eigenes Limit, kann das weiterhin als Plugin-Fehler zählen.

In `"player_quit"` kannst du den Spieler, der geht, noch mit `entity_act` und über sein Inventar ändern, und die Änderungen werden mit ihm gespeichert. Wer dort getötet wird, ist bei seiner Rückkehr tot, und was er bei sich hatte, fällt zu Boden. Teleports, `entity_damage`, `entity_add_effect` und die übrigen Funktionen mit `entity_`, die auf das Ende des Callbacks warten, erreichen ihn nicht mehr.

Im Bereich `net` merkt `player_kick` die Trennung vor. Der Server löst das Ereignis aus, sobald der Callback zurückgekehrt ist und die Verbindung wieder an ihrem Platz ist. Ein Handler für `"player_kick"` kann den Rauswurf abbrechen und den Spieler mit `player_transfer` auf einen anderen Server schicken. In den Handlern für `"player_kick"` und `"player_transfer"` liefert `player_kick` den Fehler `denied`. `player_transfer` liefert ihn nur im Handler für `"player_transfer"`.

`"player_kick"` tritt für jeden mit `/kick` angesprochenen Spieler, der online ist, einmal vor dem Verbindungsabbruch auf. Beim `player_kick` eines Plugins kommt es, wenn dessen Aufruf vorbei ist, mit gesetztem `by_plugin`. Brichst du das Ereignis ab, bleibt der Spieler online und zählt beim Befehlsergebnis nicht mit. Änderungen an `reason` erscheinen sowohl auf dem Trennbildschirm als auch in der Befehlsrückmeldung. Sperren, Protokollfehler, über die Verwaltung getrennte Verbindungen und Verbindungsverluste lösen das Ereignis nicht aus.

Seit 1.99 enthält das schreibgeschützte Feld `cause` einen `QuitCause`. Lies ihn mit `let cause: u32? = e.get("cause")`. Schließt die Gegenseite die Verbindung oder ist der Grund unbekannt, lautet der Wert `disconnected`. Ein Rauswurf oder eine Sperre ergibt `kicked`, eine Fristüberschreitung `timed_out`, ein Paketfehler `fault` und eine andere Entscheidung des Servers `server`. Nur die Freigabe durch das Gateway ergibt `transferred`. Eine Wechselanfrage, ein abgebrochener Rauswurf und der Beginn einer Neukonfiguration lösen für sich allein keinen Abschied aus. `cause` bleibt erhalten, auch wenn du `message` änderst oder entfernst.

Ein zu lange inaktiver Spieler ergibt `idle`, und einer, dessen Konto sich erneut angemeldet hat, `replaced`. Das `connection_disconnect` eines Plugins zählt als Rauswurf. Nach `/transfer` oder `player_transfer` schließt der Client die Verbindung selbst, das ergibt `disconnected`. Auf einem älteren Server liefert `e.get` `none`. Spätere Versionen können weitere Gründe hinzufügen. Behandle einen unbekannten wie `server`.

`"player_transfer"` tritt auf, bevor `/transfer` oder der Plugin-Aufruf `player_transfer` einen Spieler auf einen anderen Server schickt. Bei einem Abbruch bleibt der Spieler hier und `/transfer` zählt ihn nicht mit. Ein Handler kann `host` und `port` ändern. Bei leerem Hostnamen oder einem Port außerhalb von 1 bis 65535 bleibt der jeweilige alte Wert erhalten. Transfers im Rahmen eines Hot-Restarts lösen das Ereignis nicht aus.

`"player_change_server"` tritt auf, bevor der Plugin-Aufruf `player_change_server` einen Spieler auf einen anderen Server des [Netzwerks](../guide/network.md) schickt. Bei einem Abbruch bleibt der Spieler hier. Ein Handler kann `server` ändern. Ist die ID kein anderer Server des Netzwerks, bleibt der alte Wert erhalten. Schickt das Netzwerk einen Spieler auf den Einstiegsserver zurück, etwa nach einem Kick, tritt das Ereignis nicht auf. Seine Handler können `player_change_server`, `player_transfer` und `player_kick` nicht aufrufen.

`"player_move"` tritt für jedes Bewegungspaket auf, das Position oder Blickrichtung ändert. Der Server hat die Bewegung dann bereits angenommen. Erst danach folgt `"player_move_block"`, sofern du das erste Ereignis nicht abbrichst. `to_yaw` und `to_pitch` entsprechen den gespeicherten Winkeln des Servers, horizontal von −180 bis 180 und vertikal von −90 bis 90. Beim Reiten, im Schlaf und solange der Server auf die Bestätigung einer Teleportation wartet, lösen Bewegungen das Ereignis nicht aus.

Seit API 1.96 liefert `"player_teleport"` die ursprünglichen `TeleportRelative`-Flags in `e.get<u32>("relatives")`. Bei `TELEPORT_RELATIVE_X` addiert der Client zum Beispiel einen Versatz zu seiner aktuellen X-Koordinate. `player_move_by` setzt alle neun Flags. Eine Enderperle setzt `yaw` und `pitch`. Netherportale, Endtransitportale und Chorusfrüchte setzen zusätzlich die vier Geschwindigkeitsflags. Beim Betreten des Endes sind es dieselben Flags ohne `yaw`. Beim Verlassen des Endes, bei `/tp` zu einer Entität und bei den anderen Teleportationen durch Plugins ist kein Flag gesetzt. Ein `/tp` in eine andere Welt setzt nie die Positionsflags, und eines mit `facing` dreht den Spieler erst nach der Bewegung. Lies und schreibe `to` immer in absoluten Koordinaten. Weicht `to_world` nach dem letzten Handler von der angeforderten Welt ab, löscht der Server die drei Positionsflags im ausgehenden Paket. Alle Handler sehen weiterhin die ursprünglichen Flags.

`"tab_complete"` tritt auf, wenn ein Spieler Vorschläge für einen Befehl anfordert. In `suggestions` kannst du Vorschläge hinzufügen, entfernen oder umsortieren. Bestehende Vorschläge behalten ihren Tooltip, neue haben keinen. Der Server sendet die ersten 1000 Vorschläge. Sie ersetzen alle denselben Teil des Befehls. Setzt ein Handler `tooltips`, bestimmt er damit alle Tooltips. Mit `from` und `length` änderst du, welchen Teil des Befehls die Vorschläge ersetzen.

`"player_chat"` läuft nach dem Textfilter des Servers und vor dem Versand gewöhnlicher Chatnachrichten auf Kosten des Clientbudgets. Ein Abbruch unterdrückt die Nachricht für alle. Eine Plugin-Maske gilt unabhängig von den Textfiltereinstellungen für alle Empfänger außer dem Absender. Fehlt eine gültige Plugin-Maske, greift die Vanilla-Maske wie gewohnt nur bei aktiviertem Filter. Der signierte Text bleibt immer unverändert. `shown` stellt ihm andere Worte zur Seite, auf Wunsch für jeden Spieler eigene, die der Client an seiner Stelle anzeigt (D3009).

Das optionale Feld `filter_mask` ist ein Compound. Für `type` sind `pass_through`, `fully_filtered` und `partially_filtered` zulässig. Bei einer Teilmaske enthält `mask` ein Long-Array, dessen Bits UTF-16-Codeeinheiten markieren, beginnend mit dem niederwertigsten Bit. Ungültige Masken ignoriert der Server.

Um eine Nachricht vor bestimmten Spielern zu verbergen, setze `excluded_recipients` auf eine Liste ihrer Spieler-Handles. Das können etwa alle sein, die den Absender ignorieren. Auch der Absender selbst darf auf der Liste stehen. Jeder Schreibzugriff ersetzt die bisherige Liste. Lies sie deshalb zuerst aus und ergänze sie. Veraltete und doppelte Handles sowie Handles anderer Entitäten haben keine Wirkung.

`"command_preprocess"` läuft vor einem Spielerbefehl in der Region des Spielers. Bei Konsolenbefehlen läuft es in der globalen Instanz, dann fehlt `player`. Der Handler erhält `u64` und verarbeitet beide Fälle. Erzeuge aus dem Token den Kontext für deine Aufrufe. Verwende `RegionCtx { token: token }`, wenn `player` vorhanden ist, sonst `GlobalCtx { token: token }`. Bei einem Abbruch entfällt der Befehl. Um `command` für die Konsole zu ändern, brauchst du die Berechtigung `console`. Lass das führende `/` weg, das Spieler eingeben. Beginnt der geänderte Wert von `command` mit einem `/`, führt der Server ihn nur aus, wenn ein Plugin einen entsprechend benannten Befehl wie `//set` anbietet. Andernfalls überspringt er ihn.

`"player_sign_command"` läuft in der Region des Spielers vor jeder Aktion `run_command` auf der angeklickten Schildseite. `front` ist bei der Vorderseite wahr. Das Schild muss Operatorfunktionen erlauben. Der Befehl wird von der Mitte des Schilds aus mit der Berechtigungsstufe eines Spielleiters ausgeführt. Nur ein Plugin mit `console` darf `command` ändern. Für den Schrägstrich gelten dieselben Regeln wie bei `"command_preprocess"`. Ein Abbruch stoppt diese Zeile und die weiteren Aktionen des Klicks. Dasselbe geschieht, wenn ein Handler fehlschlägt, sein Budget aufbraucht oder einen Befehl hinterlässt, den der Server ablehnt. Ein späterer Handler kann einen Abbruch nicht aufheben. Der Versuch liefert `denied`. Die Wirkung früherer Zeilen und bereits aufgetragene Farbe oder Wachsschichten bleiben erhalten. Schreibzugriffe auf das Inventar des Spielers liefern während des Aufrufs `conflict`.

`"block_command"` läuft in der globalen Instanz, bevor ein Befehlsblock oder eine Lore mit einem seinen Befehl ausführt. `pos` oder `minecart` sagt, welcher es ist. Es kommt einmal für die ganze Zeile, nicht noch einmal für das, was `execute` ausführt. Bei einem Abbruch wird der Befehl nicht ausgeführt, und der Block hat dann 0 Erfolge. Um `command` zu ändern, ist `console` nötig, wie bei den Befehlen der Konsole. Das Ereignis kommt bei jeder Ausführung eines Blocks, womöglich in jedem Tick. Halte den Handler also kurz.

`"player_bed_enter"` wird ausgelöst, sobald den Spieler sonst nichts mehr am Schlafen hindert. Brich das Ereignis ab, damit er wach bleibt. Das Spiel nennt ihm keinen Grund, schick ihm also eine Nachricht. `"player_game_mode_change"` wird vor einem Wechsel des Spielmodus ausgelöst, und `cause` nennt den Auslöser. Ein Handler, der einen anderen Modus will, bricht das Ereignis ab und setzt diesen. Zu einem Modus, den ein Handler dieses Ereignisses mit `player_set_game_mode` setzt, wird niemand gefragt.

`"player_sign_change"` und `"player_book_edit"` werden ausgelöst, bevor der Text eines Spielers gespeichert wird. Ändere `lines`, `pages` oder `title`, um etwas anderes zu speichern. Der von dir gesetzte Text geht nicht durch den Textfilter des Servers. Diese beiden und `"player_bed_enter"` laufen über das Budget des Clients. Wird dein Handler deshalb übersprungen, geschieht nichts. Das gilt auch für `"player_game_mode_change"`, wenn `cause` `client` ist.

Mit `"player_custom_click"` kann ein Text oder eine Dialogschaltfläche dein Plugin aufrufen. Gib ihm ein `custom`-Klickereignis mit einer ID im Namensraum deines Plugins. Ein Client kann jederzeit jede ID und jeden Inhalt senden. Prüfe daher, was der Spieler darf, bevor du darauf reagierst.

Interaktionen mit Blöcken, Gegenständen und Entitäten zählen zum Clientbudget. Brichst du eine Block- oder Entitätsinteraktion ab, entfällt die übliche Aktion. Im Handler für `"player_interact_entity"` liest du mit `entity_snapshot` die angeklickte Entität aus.

Ab API 1.110 beginnt `drop_leads` bei jedem `"player_interact_entity"` mit `true`. Mit `try ctx.event_set_field("drop_leads", to_bytes(Tag.Byte(0)))` löst du die Verbindungen, ohne dass Leinen herunterfallen. Schneidest du mehrere Leinen an einem Zaunknoten durch, nutzt sich die Schere weiterhin nur einmal ab. Mit `true` gelten die üblichen Regeln. Löst du im Kreativmodus deine eigene Leine, fällt also weiterhin nichts herunter. Werfer und Leinen, die wegen zu großer Entfernung reißen, bleiben davon unberührt. Ein Schlag auf den Knoten ist ein Angriff und nicht dieses Ereignis, seine Leinen fallen also herunter. Das gilt auch für einen Spieler, der im Gleitflug eine Rakete zündet.

`"player_attack_block"` meldet einen Linksklick auf einen Block, bevor mit ihm etwas geschieht. Noch hat also kein Notenblock gespielt, kein Redstone-Erz geleuchtet und kein Riss ist zu sehen. Das Ereignis tritt jedes Mal einmal auf, wenn ein Spieler mit einem Block beginnt, nicht in jedem Tick des Abbaus. Im Kreativmodus tritt es für jeden abgebauten Block auf. Verwende es für ein Werkzeug, das Blöcke markiert oder untersucht, oder um einen Notenblock stumm zu halten. Um den Abbau eines Blocks zu verhindern, brich `"player_break_check"` ab oder verwende einen [Schutzbereich](worlds-and-blocks.md#protect-log-and-edit-a-world), denn ein veränderter Client kann einen Abbau abschließen, den er nie begonnen hat. Im Kreativmodus tritt das Ereignis auch mit einem Schwert in der Hand auf, das dort nichts abbaut. Ein Abbruch beendet den Abbau. Der Spieler erhält den Block samt Inhalt zurück und niemand sonst sieht einen Riss. Sein eigener Client zeichnet Risse, solange er die Taste gedrückt hält. Das kann ein Server nicht verhindern. Hält der Client den Block für abgebaut, beginnt er von vorn und das Ereignis tritt erneut auf. Zuschauer und Spieler im Abenteuermodus, deren Werkzeug den Block nicht abbauen kann, lösen nur `"player_swing"` aus.

Bewegst du den Spieler innerhalb derselben Welt aus der Reichweite, unterbleibt der Schlag. Ein Wechsel in eine andere Welt wird erst nach dem Klick wirksam. Brich das Ereignis zusätzlich ab, wenn du den Schlag verhindern willst.

```calx
import calcite.{AbiError, BlockPos, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event, Text, str_field}
import std.nbt.{Tag}

@plugin(id: "wand", name: "Wand", version: "0.1.0", api: "1.41")
pub struct Wand {
    corner: Corner
}

// A golden axe marks blocks and breaks none.
@on("player_attack_block")
pub fn corner(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let at = e.get<BlockPos>("pos") else return
    let Tag.Compound(item) = e.fields.find("item") else return
    let ok(id) = str_field(item, ["id"]) else return
    if id != some(String("minecraft:golden_axe")) { return }
    try Event.cancel(ctx, true)
    try ctx.player_send(player, try Text.plain("Corner at {at.x} {at.y} {at.z}").component(ctx), true)
}
```

Ein Client kann `"player_use_item"` für jede Hand senden, auch wenn eine vorangegangene Block- oder Entitätsinteraktion die Aktion durchgereicht hat. Der Spieler muss also nicht ins Leere gezielt haben. Prüfe `hand`, `item` und `sneaking`. Setze für eine eigene Aktion `handled` auf true. Mit `cooldown_ticks` (0 bis 72000) startest du unabhängig von `handled` eine Abklingzeit für die übliche Gruppe des Stapels. Sie beginnt bei der Benutzung und ersetzt die eigene Abklingzeit des Gegenstands. Ein Abbruch hat Vorrang und startet keine Abklingzeit. Bei leerer Hand, im Zuschauermodus oder während einer laufenden Abklingzeit des Stapels bleibt das Ereignis aus. Die [Gegenstandsfähigkeiten](inventories.md#item-abilities) des SDK übernehmen diese Prüfungen.

Seit 1.57 kann ein Handler mit `world_write` über `after_use` eine Ladung verbrauchen, wenn er die Verwendung übernimmt. Behalte Gegenstands-ID und `use_cooldown` bei und erhöhe die Anzahl nicht. Ein leeres Compound leert die Hand. Eine leere Bytefolge zieht den Vorschlag zurück. Bei der Rückkehr dieses Handlers muss `handled` true sein. `Observe` sieht den Vorschlag, bevor der Server die Hand prüft. Bei Abbruch oder Wechsel des Stapels in der Hand entfallen Änderung und Abklingzeit. Auch wenn der Handler den Spieler teleportiert, wird die Ladung verbraucht.
Mit `handled` allein bleibt der Gegenstand in der Hand des Spielers. Wie du ihn verbrauchst und gleichzeitig eine Belohnung vergibst, steht unter [Gegenstandstransaktionen](inventories.md#spending-items-and-giving-rewards).

`"player_client_tick_end"` wird in der Region des Spielers ausgelöst, wenn der Server ein `client_tick_end`-Paket verarbeitet, bevor er die Bewegungsflags des Spielers zurücksetzt. Der Client kann in einem Server-Tick mehrere solcher Pakete senden oder auch keines. Ist das Budget des Clients aufgebraucht, kann dem Handler eine Benachrichtigung entgehen. Verwende `"tick_end"` für das Ende der Weltphase des Servers.

`"player_swing"` meldet die vom Client angeforderte Schlagbewegung vor der Verarbeitung durch den Server. Es enthält die Haupthand, gegebenenfalls den gehaltenen Gegenstand und den serverseitigen Schleichstatus. Seit API 1.113 kannst du es abbrechen, dann sehen andere Spieler den Schwung nicht. Die Angriffsstärke wird trotzdem zurückgesetzt. Überspringt ein Budget deinen Handler, ist der Schwung zu sehen. Der Stoß eines Speers und der Schwung beim Benutzen eines Gegenstands oder Blocks lösen das Ereignis nicht aus. Mit `"player_slot_change"` kannst du den Wechsel zu einem anderen Platz in der Schnellzugriffsleiste verhindern. Der Server sendet dann den bisherigen Slot erneut und unterbricht die Benutzung des Gegenstands nicht. Die Slots sind von 0 bis 8 nummeriert.

`"virtual_interact"` meldet dem Plugin, das eine [nur per Paket dargestellte Entität](virtual-objects.md) erzeugt hat, wenn ein Spieler sie angreift oder benutzt. `object` ist das Handle des virtuellen Objekts. Bei Angriffen fehlen `hand`, `hit` (relativ zur Entität) und `secondary` (Schleichen). Alle drei Angaben stammen vom Client. Prüfe daher alle Werte, auf die es ankommt.

`"player_respawn"` tritt auf, bevor der Server das Respawn-Paket sendet, auch nach dem Abspann im Ende. Mit `world` und `at` änderst du den Ort für diesen Respawn, ohne den gespeicherten Spawnpunkt zu ändern. `"player_change_world"` folgt, sobald der Spieler eine andere Welt betreten hat, auch beim Respawn.

`"player_bed"` tritt auf, wenn ein Spieler aus einem Bett aufsteht und bevor er sich in eines legt, auch in eines, das nicht geht. `result` sagt dann, warum. Setze `allows` auf true, um ihn trotzdem hineinzulassen, oder auf false, um ihn wach zu halten. Im Nether explodiert ein Bett, wenn kein Handler `explodes` auf false setzt. `message` ist die Meldung an ihn. Ein Abbruch hält ihn ohne Meldung und ohne Explosion wach.

`"player_death"` tritt auf, während ein Spieler stirbt, bevor es jemand erfährt und bevor etwas zu Boden fällt, und zwar in der Region, in der er ist. `source` bezeichnet die Schadensart. `attacker` ist der verbundene Spieler, der den tödlichen Schaden verursacht hat. `killer` ist der Spieler, dem der Server den Tod zuschreibt. Das kann jemand anderes sein. Wer in Lava gestoßen wird, hat beispielsweise einen Bezwinger, aber keinen direkten Angreifer. `weapon` ist eine Momentaufnahme der Waffe des Bezwingers zum Todeszeitpunkt. `direct` gibt an, ob der Verursacher den Schaden selbst zugefügt hat. Bei einem Pfeil ist der Wert also false. Alle fünf Felder können fehlen.

Bei einem Abbruch bleibt der Spieler mit `revive` Lebenspunkten am Leben oder mit allen, wenn das Feld fehlt, und nichts sonst von seinem Tod geschieht. Andernfalls ist `message` das, was alle erfahren und was der Todesbildschirm zeigt, sofern `screen_message` nicht gesetzt ist. `keep_inventory` und `keep_level` beginnen so, wie die Spielregel `keepInventory` sie vorgibt, und ändern `drops` und `xp` nicht. Damit ein Spieler alles behält, setze also beide, leere `drops` und setze `xp` auf 0. Damit er einzelne Gegenstände behält, verschiebe sie von `drops` nach `keep_items`. Andere hören `sound`, und zwar nichts, wenn du das Ereignis abbrichst oder das Feld weglässt. Was er am Mauszeiger oder im Handwerksfeld hatte, steht nicht in `drops`: Es fällt, wenn er respawnt oder geht, und `"item_spill"` fragt zu jedem Stapel, wie auch zu einem Stapel, den du zu `drops` hinzugefügt hast. Während ein Handler läuft, ist das Inventar des Spielers schon ohne das, was fällt, und was du hineinlegst, ist beim Respawn weg. Ein Plugin, das aus einem Java-Plugin entstanden ist, findet dort noch alles. Abbrechen kann das Ereignis nur ein Plugin mit `api_version` 1.193 oder neuer oder eines, das aus einem Java-Plugin entstanden ist. Andere erhalten `denied`.

Zu diesem Zeitpunkt sind Gegenstände mit dem Fluch des Verschwindens bereits verschwunden, aber noch nichts ist zu Boden gefallen. `drops` enthält die zum Fallenlassen vorgesehenen Inventar- und Ausrüstungsstapel in Slotreihenfolge, `xp` die entsprechende Erfahrung. Bei aktiviertem `keepInventory` und bei Zuschauern ist `drops` leer und `xp` gleich 0. Ersetzt du `drops`, bestimmst du, was auf dem Boden landet. Bei einer leeren Liste fällt nichts zu Boden. Ein Grabstein-Plugin kann so die Gegenstände vorher sichern. Gegenstände aus separaten Beutetabellen fehlen in `drops`. Der Tod lässt sich nicht abbrechen. Die Todesnachricht des Servers kann vor oder nach dem Ereignis erscheinen. Verlass dich auf keine feste Reihenfolge.

### Blöcke, Gegenstände und Inventare {#blocks-items-and-inventories}

| Ereignis | Abbrechbar | Felder |
| --- | --- | --- |
| `"player_break_check"` | Ja | `player`, `world`, `pos`, `state`, `op`, `origin`, `secondary`, `input_flags`? |
| `"block_break"` | Ja | `player`, `pos`, `state`, `drops`*, `xp`*, `input_flags`?, `drop_data`*?, `stays`?, `told`?, `drops_later`*?, `data`? |
| `"player_mined"` | Nein | `player`, `world`, `pos`, `state`, `op`, `origin`, `secondary`, `xp`, `instant_xp`*, `input_flags`? |
| `"block_place"` | Ja | `player`, `pos`, `state`*, `against`, `hand`, `data`*? |
| `"item_drop"` | Ja | `player`, `item`*, `uuid`?, `entity_id`?, `nbt`*?, `spawns`*? |
| `"player_drop_result"` | Nein | `player`, `request`, `slot`, `removed`, `emitted`, `entity`?, `reason` |
| `"item_pickup"` | Ja | `player`, `entity`, `item`*, `remaining`, `show_pickup`* |
| `"arrow_pickup"` | Ja | `player`, `entity`, `item`* |
| `"orb_pickup"` | Ja | `player`, `entity` |
| `"block_break_check"` | Ja | `player`, `record` |
| `"block_break_committed"` | Nein | `player`, `record` |
| `"item_pickup_committed"` | Nein | `player`, `record` |
| `"world_restore_result"` | Nein | `request`, `world`, `record` |
| `"item_consumed"` | Ja | `player`, `item`*, `hand`?, `replacement`*? |
| `"inventory_click"` | Ja | `player`, `inventory`, `slot`, `button`, `action`, `carried`?, `reserved_view`?, `reserved_by`?, `loot_prepare`?, `loot_approve`*?, `menu`?, `accepts`?, `gives`?, `most`?, `clicked`?, `info`? |
| `"player_teleport_result"` | Nein | `request`, `reason`, `world`?, `position`?, `yaw`?, `pitch`? |
| `"player_profile_result"` | Nein | `request`, `cached`, `status`, `profile`? |
| `"recipe_book_place"` | Ja | `player`, `inventory`, `recipe`, `all` |
| `"virtual_menu"` | Nein | `uuid`, `view`, `key`, `phase`, `size`, `player`?, `slot`?, `button`?, `action`?, `carried`?, `inventory`? |
| `"container_open"` | Ja | `player`, `pos`?, `inventory`, `reserved_by`?, `loot_action`*?, `loot_result`?, `info`?, `title`*? |
| `"container_closing"` | Nein | `player`, `info`, `reason` |
| `"container_close"` | Nein | `player`, `inventory`, `info`?, `reason`? |
| `"craft_item"` | Ja | `player`, `recipe`, `result`*, `grid`, `width`, `batch`, `action`, `button` |
| `"player_crafted"` | Nein | `player`, `recipe`, `result`, `grid`, `width`, `batch`, `batches`, `action`, `button` |
| `"player_trade"` | Ja | `player`, `entity`, `offer`, `cost`, `second_cost`?, `result`, `batch`, `action`, `button` |
| `"player_station_take"` | Ja | `player`, `pos`?, `station`, `recipe`?, `inputs`, `result`, `batch`, `action`, `button` |
| `"item_damage"` | Ja | `player`, `item`, `slot`, `amount`*, `asked`, `entity`, `world`, `equipment`, `left`, `max`, `can_break` |
| `"mob_item_damage"` | Ja | `entity`, `world`, `equipment`, `item`, `amount`*, `asked`, `left`, `max` |
| `"item_mend"` | Ja | `player`, `item`, `slot`, `orb`?, `points`, `amount`*, `world`, `equipment`, `target`*, `worth`, `left`*? |
| `"anvil_prepare"` | Ja | `player`, `pos`?, `first`, `second`?, `name`, `result`*?, `cost`*, `materials`*, `limit`*, `uncapped`?, `uncapped_cost`? |
| `"grindstone_prepare"` | Ja | `player`, `pos`?, `first`?, `second`?, `result`*?, `xp_min`*, `xp_max`* |
| `"smithing_prepare"` | Ja | `player`, `pos`?, `recipe`?, `template`?, `base`, `addition`?, `result`*?, `template_cost`*, `addition_cost`* |
| `"jukebox_playlist_advance"` | Ja | `world`, `pos`, `playlist`, `inventory`, `slot`, `next_disc`, `current_disc`? |
| `"sulfur_cube_swallow"` | Ja | `player`, `entity`, `hand`, `old`?, `item`* |
| `"sulfur_launch"` | Nein | `entity`, `world`, `pos`, `source`, `velocity`, `motion` |
| `"enchanting_prepare"` | Ja | `player`, `pos`?, `item`, `enchantable`, `shelves`, `lapis`, `seed`, `offers`* |
| `"enchanting_apply"` | Ja | `player`, `pos`?, `button`, `item`*, `enchantments`*, `clue`?, `clue_level`?, `required_level`, `levels`*, `lapis`* |
| `"player_item_wear"` | Nein | `player`, `changes` |
| `"menu_drag"` | Ja | `player`, `menu`, `kind`, `slots`, `carried`?, `left`*? |
| `"creative_slot"` | Ja | `player`, `slot`, `item`*? |
| `"inventory_close"` | Nein | `player` |
| `"swap_hands"` | Ja | `player`, `main`*?, `off`*? |
| `"item_break"` | Nein | `player`, `item`, `slot` |
| `"menu_result"` | Nein | `player`, `info`, `slot`, `result`*?, `recipe`? |
| `"enchant_offers"` | Ja | `player`, `info`, `item`, `offers`*, `shelves`, `allowed`*? |
| `"enchant_item"` | Ja | `player`, `info`, `item`, `cost`*, `button`, `enchantments`*, `hint`?, `hint_level`? |
| `"trade_select"` | Ja | `player`, `info`, `index` |
| `"trade_result"` | Nein | `player`, `info`, `index`, `result`? |
| `"bundle_select"` | Nein | `player`, `info`, `slot`, `item`, `from`, `to` |
| `"loom_select"` | Ja | `player`, `info`, `pattern`* |
| `"stonecutter_select"` | Ja | `player`, `info`, `recipe`* |
| `"recipe_place"` | Ja | `player`, `info`, `recipe`*, `all`* |
| `"recipe_book_settings"` | Nein | `player`, `book`, `open`, `filtering` |
| `"item_spill"` | Ja | `player`, `item`*, `uuid`?, `entity_id`?, `nbt`*?, `spawns`*? |

`"sulfur_cube_swallow"` (1.133) Ein Schwefelwürfel hat einen Block aus der Hand eines Spielers angenommen. Bei Abbruch bleiben beide Stapel an ihrem Platz. Eine Änderung des vorgeschlagenen Gegenstands erfordert `world_write` und lässt den Stapel des Spielers unverändert. Bei einem leeren Würfel fehlt `old`. `item` ist ein Block. Bleibt er unverändert, wird wie üblich ein Block verbraucht, außer im Kreativmodus. Ein Ersatz muss ungebunden sein, in den Ausrüstungsplatz passen, zu `#minecraft:sulfur_cube_swallowable` gehören und einen anderen Typ als `old` haben. Scheitert die Prüfung oder ein Handler mit Abbruchrecht, bleiben beide Stapel liegen. Während des Aufrufs ist das Inventar des Spielers reserviert. Das Aufheben vom Boden und Werfer laufen getrennt.

`"sulfur_launch"` (1.133) Ein Geysir aus potentem Schwefel hat einer Entität Auftrieb gegeben. Jeder angewandte Impuls wird gemeldet, auch bei Spielern. Ein Filter wählt die hochgeschleuderte Entität aus. `pos` ist der Block und `source` der Austritt über dem Wasser. `velocity` ist die hinzugefügte Geschwindigkeit und `motion` die resultierende, jeweils in Blöcken pro Tick. Eine Änderung der Fallhöhe allein löst keine Meldung aus. Der Aufruf entfällt, wenn Plugins in diesem Tick keine Zeit mehr haben.

`"jukebox_playlist_advance"` (1.73) Eine Jukebox tauscht gleich eine Platte mit dem Behälter darüber. Ein Abbruch lässt beide Stapel an ihrem Platz. Der Zeiger bleibt im gewählten Fach. Eine vorgesehene Wiederholung der alten Platte findet statt. Eine leere Jukebox kann es im nächsten Tick erneut versuchen. Das Inventar ist ein schreibgeschütztes Abbild für diesen Handler. Auch ein Fehler in einem Handler, der abbrechen darf, verhindert den Tausch. Beobachter können ihn nicht abbrechen. Was ein Handler am Behälter oder an der Jukebox ändert, geschieht erst nach dem Tausch. Willst du die Platten selbst bewegen, brich also zuerst ab und gib `Edit.set_slot` ein `expect` mit. Kannst du nicht entscheiden, brich ab, statt einen Fehler zu melden: Ein Plugin, das immer wieder fehlschlägt, wird deaktiviert, und die Platten werden ohne es getauscht. Eine leere Jukebox fragt bis zu 20-mal pro Sekunde. Bei einer Doppeltruhe umfassen `inventory` und `slot` nur die Hälfte über der Jukebox. Platten mit zu vielen Daten für ein Ereignis (über 1 MiB) bleiben an ihrem Platz, solange ein Handler zuhört, der abbrechen darf, und er wird nicht aufgerufen.

`"player_break_check"`, `"block_break"` und `"player_mined"` enthalten `input_flags`, sobald der Client seine Bewegungseingaben gemeldet hat. Es gelten die zuletzt gemeldeten Eingaben im Tick des Abbaus, auch bei Folgeblöcken. Die Bitwerte sind 1 für vorwärts, 2 für rückwärts, 4 für links, 8 für rechts, 16 für Springen, 32 für Schleichen und 64 für Sprinten. Undefinierte höhere Bits setzt der Server auf null.

`"item_damage"` wird unmittelbar vor dem Verlust von Haltbarkeit an einem Gegenstand eines Spielers ausgelöst, `"mob_item_damage"` bei einem Wesen. `asked` gibt die ursprünglichen Kosten an, `amount` den Verlust nach Verzauberungen. Im Kreativmodus, bei einem unzerstörbaren Gegenstand oder bei Kosten von null entfällt das Ereignis. Ein Abbruch oder `amount` gleich null schont den Gegenstand. Die Aktion findet trotzdem statt. Bei Mehrfachschuss kostet jedes Geschoss einzeln Haltbarkeit. Ein geworfener Dreizack behält selbst bei höheren Kosten durch ein Plugin mindestens einen Punkt.

Werfer und die Waffenkopie eines Geschosses lösen diese Ereignisse nicht aus. Während eines Live-Aufrufs eines Plugins treten weder die beiden Verschleißereignisse noch `item_mend` auf. Auch mit `whole_world` kann ein Handler bei diesen drei Ereignissen keinen fehlenden Chunk laden.

`slot` folgt der Nummerierung von `inventory_get` (0–40) und ist für den Gegenstand am Mauszeiger und alles außerhalb des Inventars -1. `equipment` nennt den Ausrüstungsplatz. Bei `item_damage` und `item_mend` liefert `inventory_set` für das Inventar des Spielers derzeit `STATUS_CONFLICT`. Nutze die Ereignisfelder. Nur solange ein Plugin mit `follows = "paper"` läuft, geht der Aufruf durch. Dann liegt der Stapel dort, bevor der Gegenstand abgenutzt oder repariert wird, und einer im Slot dieses Gegenstands bleibt so, wie du ihn hineingelegt hast. Während der Spieler etwas zu Ende isst oder trinkt, liefert der Aufruf auch dann `STATUS_CONFLICT`. Dieses Beispiel schützt den letzten Punkt eines Stapels, wenn `heirloom:keep` in `minecraft:custom_data` den ganzzahligen Wert 1 hat.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.durability.{ItemWear}
import calcite.kit.{Event}
import std.nbt.{Tag}

@plugin(id: "heirloom", api: "1.60")
pub struct Heirloom {
    spare: Spare
}

@on("item_damage")
pub fn spare(ctx: RegionCtx, e: Event) ! AbiError {
    var wear = try ItemWear.read(e)
    if not wear.breaks() { return }
    let item = try wear.item(ctx)
    if let Tag.Int(1) = (try item.data_tag(ctx, "keep")) ?? Tag.End {
        let last = wear.left - 1
        try wear.set_amount(ctx, last)
    }
}
```

`"item_mend"` wird bei jeder mit Erfahrung bezahlten Reparatur ausgelöst. Bei Erfahrung aus dem Blockabbau fehlt `orb`. Ein Abbruch gibt dem Spieler die übrigen `points`. Setze `target` auf einen anderen Inventarplatz, um dort einen beschädigten Gegenstand zu reparieren. Ist der Platz leer oder der Gegenstand unbeschädigt, erhält der Spieler alle Punkte. Der Server begrenzt `amount` auf den Schaden am Ziel. Mit `left` von null bis `points` änderst du die üblichen Kosten. Übrige Erfahrung kann weitere Gegenstände reparieren. Eine kostenlose Änderung oder das 64. Ereignis beendet die Folge.

`send_to` ändert das Ziel. Bis du einen Betrag angibst, zeigt `Mend.amount()` weiter die Reparatur des ursprünglichen Gegenstands an. Der Server verwendet für das neue Ziel normalerweise den gesamten `worth`, höchstens aber dessen Schaden. Ein festgelegter Wert für `amount` kann mehr reparieren, als die Erfahrung bezahlt. Die Kosten werden abgerundet. Unter einem Punkt ist die Reparatur kostenlos.

Während `item_mend` ruft `Mend.proposal(ctx)` die Funktion `event_mend_plan` auf und liest nach allen bisherigen Änderungen das Ziel `target`, die auf den Schaden begrenzte Menge `amount`, den Verbrauch `spent`, den Rest `left` und den Abbruchstatus `cancelled`. Bei 7 `points` und einem `worth` von 21 kostet eine Reparatur um 11 Punkte 3 und lässt 4 übrig. Bei einem gültigen Ziel hat ein ausdrücklich gesetzter Rest Vorrang. Bei einem Abbruch oder einem ungeeigneten Ziel bleiben alle Punkte übrig. Spätere Handler können den Vorschlag ändern.

Bei einer abgeschlossenen Aktion `mending` liest `MendSettlement.read(e)` die Felder `mend_slot`, `xp_spent`, `xp_left` und `xp_source` aus `player_action`. Der Slot ist der Inventarindex zum Zeitpunkt der Reparatur oder -1 außerhalb des Inventars. Die Quelle ist `orb` oder `mining`. Der Rest wird vor der nächsten Reparatur oder vor `player_experience_gain` erfasst. Nur eine tatsächliche Erhöhung der Haltbarkeit löst eine Meldung aus. Bei älteren Hosts und anderen Aktionen ist das Ergebnis `none`.

Dieses Plugin erstattet die Hälfte der Kosten, abgerundet, wenn `tinker:discount` im Stapel den ganzzahligen Wert 1 hat.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.durability.{Mend}
import calcite.kit.{Event}
import std.nbt.{Tag}

@plugin(id: "tinker", api: "1.137")
pub struct Tinker {
    save: Save
}

@on("item_mend")
pub fn save(ctx: RegionCtx, e: Event) ! AbiError {
    var mend = try Mend.read(e)
    let item = try mend.item(ctx)
    if let Tag.Int(1) = (try item.data_tag(ctx, "discount")) ?? Tag.End {
        let plan = try Mend.proposal(ctx)
        if plan.spent > 1 { try mend.set_left(ctx, plan.left + plan.spent / 2) }
    }
}
```

Gibt es einen Handler für eines dieser drei Ereignisse, darf das gesamte Ereignis einschließlich Stapel und aller übrigen Felder höchstens 1 MiB (1.048.576 Byte) groß sein. Beim Einlesen des NBT gelten 2 MiB als Speichergrenze. Kann der Server das Ereignis nicht schreiben oder wieder einlesen, erhält der Handler nichts und die Änderung gilt als abgebrochen. Die Aktion findet trotzdem statt, der Gegenstand bleibt unverändert und der Spieler erhält die übrige Erfahrung. Ohne Handler für das Ereignis gelten die üblichen Kosten.

`"player_item_wear"` meldet, welche Gegenstände eines Spielers in einem Tick Haltbarkeit verloren haben. Das Ereignis folgt im nächsten Spieltick des Spielers und berücksichtigt Verzauberungen und Reparaturen im selben Tick, etwa durch die Verzauberung „Reparatur“. Slots ohne Nettoverlust fehlen. `changes` enthält pro Slot ein Compound mit `slot` (0 bis 45 im Spielermenü, 46 für den Mauszeiger), `item` (Stapel vor der ersten Änderung im Tick), `max` (maximale Haltbarkeit) und `left` (verbleibende Haltbarkeit, bei Bruch 0). Dieses Plugin warnt kurz bevor ein Werkzeug zerbricht.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event, Text, compound, field, tell}
import std.nbt.{Tag}

@plugin(id: "lastuses", name: "Last uses", version: "0.1.0")
pub struct LastUses {
    warn: Warn
}

@on("player_item_wear")
pub fn warn(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let Tag.List(changes) = e.fields.find("changes") else return
    for change in changes {
        let ok(row) = compound(change) else continue
        let ok(left) = field<i32>(row, ["left"]) else continue
        let uses = left ?? 0
        if uses > 0 and uses <= 10 {
            try tell(ctx, player, Text.plain("{uses} uses left"))
        }
    }
}
```

`"craft_item"` läuft nach `"inventory_click"`, wenn ein Spieler ein Ergebnis aus dem Handwerksfeld im Inventar oder einer Werkbank nehmen kann. Eine Vorschau oder ein Klick ohne Entnahme löst kein Ereignis aus. Bei Umschalt-Klick oder Strg+Q wird jeder Herstellungsvorgang einzeln der Reihe nach geprüft. `recipe` enthält die Rezept-ID. Mit `result` änderst du die Ausgabe, ohne Zutaten oder deren Reste zu verändern. Beim gezielten Wegwerfen folgt `"item_drop"`. Brichst du einen einzelnen Vorgang oder Abwurf ab, ersetzt du das Menü oder schreibst du ins Spielerinventar, verwirft der Server den gesamten vorbereiteten Klick. Eigene Schreibzugriffe des Handlers bleiben bestehen. Passt bei einem Umschalt-Klick der angezeigte Stapel nicht mehr ins Inventar, prüft der Server, ob die zuletzt genehmigte Ausgabe noch Platz hätte. Jeder Vorgang erfordert weiterhin eine eigene Entscheidung.

Zähle erfolgreiche Herstellungsvorgänge mit `"player_crafted"`. Erst wenn der gesamte Klick einschließlich aller Abwurfprüfungen abgeschlossen ist, meldet das Ereignis die einzelnen Vorgänge in ihrer Reihenfolge. Scheitert der zweite an einem Veto, wird auch der erste nicht gemeldet. Alle Felder sind schreibgeschützt. `batch` beginnt bei 1, `batches` ist die Gesamtzahl für diesen Klick. `result` enthält Änderungen aus `"craft_item"` und zeigt den Stand vor der Kartenverarbeitung und Änderungen beim Abwurf. Daraus folgt nicht, dass der Stapel im Inventar angekommen ist.

`"player_trade"` und `"player_station_take"` laufen nach `"inventory_click"`, bevor ein Spieler einen Handel mit einem Dorfbewohner oder fahrenden Händler abschließt oder das Ergebnis einer Steinsäge, eines Webstuhls oder eines Kartentischs entnimmt. Sie werden einmal pro Entnahme ausgelöst, bevor diese etwas verbraucht. Führt ein Umschalt-Klick, Strg+Q oder Doppelklick zu mehreren, zählt `batch` sie ab 1. Bei einem vollen Inventar, einem Mauszeiger, der das Ergebnis nicht aufnehmen kann, oder einem ausverkauften Angebot wird nichts ausgelöst. Kein Feld lässt sich ändern. Ein Abbruch beendet den Klick an dieser Stelle: Was er vorher entnommen hat, bleibt, und der Spieler bekommt das Menü erneut gesendet. Dasselbe geschieht, wenn ein Handler die Angebote des Händlers, die Auswahl im Menü des Blocks oder Inventar, Mauszeiger, gewählten Schnellzugriffsslot, Menü, Welt, Spielmodus oder Position des Spielers ändert. Was der Handler getan hat, bleibt bestehen. Tötet ein Handler den Spieler oder entfernt er den Händler oder den Block, geschieht das erst nach dem ganzen Klick. Er sollte dann auch das Ereignis abbrechen. Ein abgeworfenes Ergebnis durchläuft danach `"item_drop"`. Beide laufen über das Budget des Clients. Wird dein Handler deshalb übersprungen, wird die Entnahme abgelehnt. Menüs aus `inventory_open_virtual` lösen keines von beiden aus.

`"item_pickup"` läuft, wenn ein Spieler mindestens einen Gegenstand aufnehmen kann. `item` enthält den gesamten angebotenen Stapel. Seit 1.193 kann ein Handler dort einen anderen Stapel eintragen, der an seiner Stelle aufgenommen wird. Bei einem Abbruch bleibt er für einen weiteren Versuch liegen. Inventaränderungen greifen vor der Übertragung. Daher kann der Spieler trotz Freigabe weniger oder gar nichts aufnehmen. Plant ein Handler die Entfernung der Entität ein, sollte er auch die Aufnahme abbrechen.

Ab API 1.108 gibt `remaining` an, wie viele Gegenstände vor dem ersten Handler voraussichtlich am Boden bleiben würden. Änderungen am Inventar können das Ergebnis beeinflussen. Was tatsächlich ins Inventar gelangt, meldet `"item_pickup_committed"`. Setze `show_pickup` auf `false`, um die Animation für alle auszublenden, die den Gegenstand sehen, auch für den Spieler, der ihn aufsammelt. Bei jedem Angebot steht der Wert zunächst auf `true`. Die Animation erscheint normalerweise nur beim Aufsammeln des ganzen Stapels. Auch ohne Animation wird die aufgesammelte Entität entfernt. Dann fehlt auch das Geräusch beim Aufsammeln, denn Clients spielen es mit der Animation ab.

Seit API 1.4 können Plugins Aktionen mit drei Ereignissen protokollieren. `"block_break_check"`, `"block_break_committed"` und `"item_pickup_committed"` erfordern `events` und `action_audit`. Die Datensätze können Behälterinhalte und private Inventardaten offenlegen. Vertraust du als Betreiber einem Plugin solche Daten nicht an, verweigere ihm `action_audit`.

`"block_break_check"` folgt vor der Simulation auf ein erfolgreiches `"player_break_check"`. Die Prüfung gilt für direkten und von Plugins angeforderten Abbau. Ein Veto oder eine fehlgeschlagene Prüfung verhindert den Abbau. Ein Veto ist endgültig. Eine deaktivierte Schutzfunktion blockiert den Abbau weiter, bis du sie reparierst oder entfernst und den Server neu startest. Prüfe anhand der Startmeldungen, ob die Schutzfunktion geladen wurde. Ohne registrierten Listener gibt es keinen Schutz.

Alle drei Ereignisse enthalten `player` und das unveränderliche NBT-Compound `record`. Handler können Aufrufmetadaten, `event_flags`, `event_cancelled`, Namen und UUID des Spielers, die Konfiguration und eigene Daten lesen sowie Meldungen protokollieren. Während der Prüfung ist ein Abbruch möglich. Nach Abschluss der Aktion gibt `event_cancel` den Fehler `denied` zurück. Nur bei Ereignissen zu abgeschlossenen Aktionen lassen sich mit `persistence` Plugin-Daten schreiben. Andere Aufrufe liefern `STATUS_WRONG_PHASE`.

- Jeder Datensatz enthält `schema` (Int mit Wert 1), `op` (sitzungslokaler Long), `actor` (UUID als Zeichenkette), `name`, `world` (Dimensions-ID), `tick` und `time` (Unix-Zeit in Millisekunden). Nur abgeschlossene Aktionen haben eine `sequence`. Diesen Zähler teilen sich Blockabbau und Gegenstandsaufnahme innerhalb einer Sitzung. Übersprungene oder zu große Benachrichtigungen können Lücken hinterlassen. Die Nummer allein belegt keinen vollständigen Verlauf.
- Beim Abbau stimmen `op`, `origin` und `secondary` mit der gewöhnlichen Abbauprüfung überein. Hinzu kommen `pos` (drei Ganzzahlen), `before` (Blockzustand) und gegebenenfalls `before_entity`. Die Prüfung sieht den Block vor der Beutegenerierung. `"block_break_committed"` beschreibt das Entfernen einschließlich `after` und gegebenenfalls `after_entity`. Die Liste `spills` ordnet jedem Behälterplatz `slot` die Werte `uuid` und `stack` des erzeugten Gegenstands zu. `complete` bezieht sich nur auf die beim Erzeugen erfassten Behälterinhalte. Die Beute des Blocks selbst, Nachbarblöcke und spätere Zusammenführungen zählen nicht dazu.
- `"item_pickup_committed"` tritt nur auf, wenn Gegenstände ins Inventar gelangen. Es enthält die `uuid` der am Boden liegenden Entität, den angebotenen `stack`, die tatsächlich aufgenommene Menge `gained`, die am Boden verbleibende Menge `remaining` und die geänderten `slots`. Jeder Eintrag enthält den `slot` im Spielermenü und die optionalen Felder `before` und `after`. Im Kreativmodus kann ein Gegenstand bei vollem Inventar verschwinden, ohne dass der Spieler etwas erhält.

Seit API 1.5 meldet `"world_restore_result"` das Ergebnis eines Aufrufs von `world_restore`. Nur die globale Instanz des aufrufenden Plugins erhält das Ereignis mit der Anfragenummer `request`, dem Handle `world` und dem NBT-Compound `record`. Das Abonnement erfordert `action_audit`. Unter [Änderungen rückgängig machen](worlds-and-blocks.md#restoring-changes) findest du den Ablaufplan und das Datenformat.

Mit `player_teleport_request` erfährt das Plugin, wie die Reise ausging. Die Nummer steht in `request` von `"player_teleport_result"`. Bei einem Fehler oder fehlgeschlagenen Befehl entfällt die Reise. Nach den gewöhnlichen Übergaben bearbeitet der Server bis zu 16 Anfragen pro Tick. Fehlende Chunks fordert er über die Geländewarteschlange an und versucht es bis zu 100-mal erneut. Bei einer Umleitung müssen die Chunks sofort bereit sein. Das Ergebnis folgt in einem späteren globalen Aufruf. Neuladen oder Deaktivieren beendet die Zustellung an die alte Instanz. `moved` bestätigt, dass der Server die Position gesetzt hat, auch am selben Ort. Er wartet nicht auf den Client. Warten mehr als 16 Anfragen, ist jede seltener als einmal pro Tick an der Reihe. Ein Versuch bei voller Geländewarteschlange zählt nicht, bis zu 1200-mal. Eine Anfrage kann mehrere Sekunden warten und den Spieler daher von dem Ort wegholen, an den ihn eine neuere Teleportation gebracht hat. Pro Spieler können 8 Anfragen warten, auf dem ganzen Server 256, alle Plugins zusammen. `unavailable` gilt auch für einen Spieler, der tot ist oder noch nicht wieder eingestiegen ist. Beim Stoppen des Servers enden die wartenden Anfragen ohne Ergebnis. Spätere Versionen können Gründe hinzufügen, behandle einen unbekannten daher als nicht teleportiert.

Der Server sendet `"player_profile_result"` bei einem späteren globalen Aufruf nur an die Plugin-Instanz, die die [Profilabfrage](players.md#account-profiles) gestellt hat. Das gilt auch bei einem Cachetreffer. Ordne `request` dem positiven `i64`-Wert zu, den der Aufruf zurückgegeben hat. Wenn du das Plugin deaktivierst oder neu lädst, endet die Zustellung an diese Instanz.

Schütze einen Block vor dem Abbau mit `"player_break_check"`. Das gilt auch für Anfragen von Plugins. Der erste Schlag kann bereits einen Blockeffekt ausgelöst haben. Ein Handler darf Daten abfragen, protokollieren oder den Abbau abbrechen. Kein späterer Handler kann ein Veto aufheben.

Zum Beobachten genügt `events`. Für ein Veto braucht der Handler zusätzlich `protect_mining`. Schlägt er fehl, verweigert der Server den Abbau. Wird das Plugin nach wiederholten Fehlern deaktiviert, bleibt der Abbau gesperrt, bis du das Plugin reparierst oder entfernst und den Server neu startest.

Seit API 1.47 kann ein Plugin, das nichts schützt, den Abbau auch ohne seinen Handler zulassen, wenn es deaktiviert ist. Dafür gibt es `required: false`:

```calx
@on("player_break_check", required: false)
```

Solange das Plugin läuft, verweigert ein fehlgeschlagener Aufruf weiterhin den betreffenden Abbau. Der Standardwert ist `true`, und ein Plugin, das Blöcke schützt, sollte ihn beibehalten. Hat ein Plugin zwei Handler mit derselben Priorität, brauchen beide `required: false`. Auf einem Server vor API 1.47 bleibt der Abbau ohne den Handler gesperrt. Ohne die Attribute des SDK rufst du beim Laden `event_set_required` auf.

Verwende für die Prüfung die UUID des Spielers und eine lokale Regel. Du kannst Plugin-Daten und die Konfiguration lesen. Aufrufe von `permission_check`, Inventarfunktionen und anderen Diensten sind hier ausgeschlossen.

Um den Abbau eines weiteren Blocks anzufordern, deklariere `events` und `mine_as_player` im Manifest für API 1.2. Abonniere `"player_mined"` in der Region und `"player_break_result"` global.

Seit API 1.4 kannst du mit `instant_xp` bei jedem Aufruf von `player_mined` die vorgemerkte Erfahrung `xp` direkt vergeben. Jeder ursprüngliche Kugelwert fließt zuerst in die Verzauberung Reparatur. Andere Erfahrungskugeln bleiben in der Welt. Fehlt eine Entscheidung, hat der Spieler das Werkzeug gewechselt oder ist die Warteschlange nicht verfügbar, fallen die Kugeln wie gewohnt zu Boden. Eine normale Reparatur desselben gehaltenen Werkzeugs verändert das ursprüngliche Zeitfenster für Anfragen nicht.

Warte auf einen erfolgreichen Abbau mit Beute im Überlebensmodus und `secondary = false`. Rufe in der Region `try_break_as_player(player, world, pos, expected, origin)` mit dem exakten Blockzustand des Ziels und der ursprünglichen Vorgangsnummer auf. Nur der letzte direkte Abbau mit Beute berechtigt zu Anfragen, und zwar höchstens 200 Ticks lang. Ziele und Tempo legt dein Plugin fest. Der Server prüft Spieler, Welt, Region, Reichweite, Block und Werkzeug in einem späteren Tick erneut.

Auch wenn sich der Spieler bewegt, gilt die normale Reichweite. Um eine Gruppe außerhalb dieser Reichweite fertig abzubauen, fordere in einem Manifest für API 1.6 `mine_as_player` und `mine_from_origin` zusammen mit `events` an. Dann akzeptiert der Server auch Ziele im Umkreis von 16 Blöcken um den Ausgangsblock. Er misst den räumlichen Abstand zwischen den Blockmittelpunkten. Als Betreiber kannst du mit `mining-origin-radius` (1 bis 64) unter `[plugins.<id>]` in `plugins/capabilities.toml` den Abstand pro Plugin ändern, etwa mit `mining-origin-radius = 32`. Das erteilt keine Berechtigungen. Ungültige Werte werden protokolliert und durch 16 ersetzt. Weitere Abbauvorgänge verschieben weder den Mittelpunkt noch verlängern sie die 200 Ticks. Eine Teleportation unterbricht die Serie. Die Prüfungen auf geladene Chunks, Region, Werkzeug und Schutz gelten weiterhin.

In API 1.6 bedeutet ein `player_break_result` mit `reason = "denied"` und `check_failed = true`, dass ein erforderlicher Handler für `player_break_check` oder `block_break_check` fehlgeschlagen ist oder nicht laufen konnte. Bei einem gewöhnlichen Veto fehlt das Feld. Ein übersprungener Beobachter kann es nicht setzen. Es gibt keinen Aufschluss darüber, welches Budget betroffen war.

Sende die Anfrage aus dem direkten Ereignis, einem Regionsbefehl oder einer geplanten Aufgabe für diesen Spieler. Bei einem zerbrochenen Werkzeug, einem abgelaufenen Ausgangsvorgang oder einem veränderten Ziel kann sofort `STATUS_CONFLICT` zurückkommen. Ändert sich das Ziel erst nach dem Einreihen, lautet das Ergebnis `stale`. Der Server nimmt bis zu 256 Anfragen in die Warteschlange auf und verarbeitet höchstens 16 pro Tick.

Bewahre die zurückgegebene Anfragenummer auf. Nur das anfragende Plugin erhält das Ergebnis. Zähle den Abbau nur dann als erfolgreich, wenn `reason` den Wert `mined` hat. Ein angeforderter Abbau erhält eine eigene `op` und dieselbe `origin`. Ignoriere beim Start einer Serie Ereignisse mit `secondary = true`. Verwirf beim Neuladen oder Deaktivieren ausstehende IDs. Bei erschöpftem Callback-Budget kann dir ein Ergebnis entgehen. Schließe daraus nie, dass der Block noch da ist.

**Blockabbau beobachten (API 1.9).** Fordere `mining_observer` im Manifest an. Bei `require-trusted-plugins=true` muss der Betreiber die Berechtigung selbst vertrauenswürdigen Plugins ausdrücklich erteilen. Sonst gilt sie, sofern sie nicht unter `deny` steht. Sie erlaubt nur Lesezugriffe. Der Server speichert den Verlauf nur, solange mindestens ein laufendes Plugin diese Berechtigung hat. Danach löscht er ihn. Rufe in einem Callback der Spielerregion `player_mining_views(player, after)` zunächst mit null als zweitem Argument auf. Verwende danach für dieselbe Sitzung und Welt `next`. Jede NBT-Seite enthält bis zu 32 der letzten 128 Einträge. Beende die Abfrage bei einer leeren Seite. Verwirf bisherige Schlussfolgerungen nach Lücken, Ungültigerklärungen, Sitzungs- oder Weltwechseln.

Ein Eintrag erfasst einen Abbauvorgang oder eine zur Übertragung vorgemerkte Darstellung in der Nähe. Diese darf auf jeder Achse höchstens 6 Blöcke vom letzten Abbauversuch des Spielers entfernt und höchstens 3 Ticks später eingereiht worden sein. Hat ein Plugin ein Paket übersetzt, abgefangen oder mit vorgetäuschten Blöcken überlagert, wertet der Server es nicht aus und erzeugt einen Eintrag vom Typ `invalidated`. Ein Paket belegt weder die Zustellung noch das, was der Spieler gesehen oder beabsichtigt hat. Behandle unbekannte Daten als unbekannt. Ein vorgetäuschter Block kann echtes Erz verdecken. Nur vereinzelt platzierte Attrappen haben eine lokale Gruppen-ID. Ignoriere den Vollmodus, mehrdeutige Gruppen und Korrekturen ohne bekannte Ursache. Du kannst `mining_visibility_settings()` und `mining_visibility_stats()` global oder in einer Region abfragen. Die Messwerte werden alle 20 Ticks aktualisiert. Während Aufnahme und Wiedergabe sind keine Statistiken verfügbar. Bei aktivem Anti-Xray liefern dort auch `player_mining_views` und beide Profilaufrufe `not_found`. Was der Spieler zu sehen bekam, hängt von Zeitabläufen ab, die die Aufnahme nicht festhält. Änderungen an den Einstellungen erfordern einen Neustart.

Ein Eintrag enthält, soweit bekannt, `tick`, `type`, `pos`, `actor`, `op`, `prior`, `current`, `cause` und `cause_pos`. Die Felder `prior` und `current` beschreiben die Darstellung als `real`, `concealed`, `fake` oder `unknown`. Mögliche Werte für `cause` sind `direct`, `other_player`, `secondary`, `explosion`, `piston`, `ray`, `proximity`, `refresh` und `unknown`. Nach dem Entfernen einer Attrappe enthält `prior` ihren Blockzustand `state`, die `group` ihrer Erzader, `underlay = "ground_only"` bei wertlosem Untergrund und den `tick`, in dem ihr Chunk eingereiht wurde. Mit `kit.read_mining_views` dekodierst du eine Seite. Für `type` sind `start`, `stop`, `abort`, `mined`, `update` und `invalidated` möglich. Weitere Felder sind `seq`, `gamemode`, `secondary`, `origin` und `restored`. Letzteres ist 1, wenn ein verborgener Block wieder unverändert angezeigt wird. Zur Darstellung gehören außerdem `packet`, `tick` und `source` mit den möglichen Werten `single`, `section`, `chunk` und `chunk_repair` sowie `chunk_packet`, falls das Chunk-Paket erfasst wurde. Bei Attrappen gibt `mode` den Modus `veins` oder `full` an. Für `underlay` gilt `mixed_or_unknown`, sofern der Wert nicht `ground_only` ist. Nach einer Ungültigerklärung haben sowohl die Darstellungsart als auch `cause` des Eintrags den Wert `invalidated`.

**Strenge Sichtstrahlprüfung (API 1.9).** Die separate Berechtigung `visibility_control` wird nach denselben Regeln erteilt. Sie erlaubt `player_visibility_profile(player)` und `player_set_visibility_profile(player, revision, profile, ticks)` in der Spielerregion. Verwende die gerade gelesene Revision. Ist `strict_supported` gesetzt, schaltet `strict_rays` die vorausschauende Berechnung für 1 bis 1200 Ticks aus. Lies das Profil nach dem nächsten Überwachungsschritt erneut aus. Das zuständige Plugin kann es mit `ordinary` und null Ticks zurücksetzen. Das Profil endet auch beim Weltwechsel, beim Wechsel in den Zuschauermodus, beim Deaktivieren des Plugins, beim Entzug der Berechtigung und beim Neuladen der Plugins. Die gemeinsame Kodierung der Attrappen bleibt unverändert. Überlagern sich Änderungen oder fehlen Belege, bleibt `cause` einer Korrektur unbekannt. Schließe nie allein vom Zeitpunkt auf den Verursacher.

**Abbau in vorgegebener Reihenfolge (API 1.6).** Deklariere `events` und `mine_as_player`. Abonniere `player_mined` in der Region. Sammelanfragen lösen kein `player_break_result` aus. Nutze nach einem direkten Abbau mit Beute `queue_breaks(ctx, player, world, origin, targets, reserve)` aus `calcite.kit` oder den direkten Aufruf `break_blocks_as_player`. Speichere das zurückgegebene Ticket.

Übermittle 1 bis 1024 unterschiedliche Einträge vom Typ `BreakTarget` mit Position `pos` und exaktem Laufzeitzustand `expected`. Setze `parent` bei unabhängigen Zielen auf null. Andernfalls gib den ab 1 gezählten Index eines früheren Nachbarblocks an, der das Ziel an einer Fläche, Kante oder Ecke berührt. Scheitert dessen Abbau, erhält das abhängige Ziel `blocked`. Mit `reserve` legst du fest, wie viel Haltbarkeit dem Werkzeug mindestens bleiben muss. Null erlaubt normalen Verschleiß. Verhindert die Mindestreserve den Abbau, lautet das Ergebnis `tool_reserve`.

Der Server kann insgesamt 4096 Ziele für Sammelanfragen vormerken. Bei einer ungültigen Liste übernimmt er kein Ziel. Die Verarbeitung einer gültigen Liste kann mehrere Ticks dauern und nur teilweise gelingen. Für jedes Ziel gelten das ursprüngliche Zeitfenster von 200 Ticks und alle Prüfungen auf geladene Chunks, Region, Reichweite, Werkzeug und Schutz.

Alle Plugins teilen sich die Warteschlange. Pro Spieler können gleichzeitig bis zu 2048 Ziele warten. Der Server wechselt nach jedem Block zum nächsten Spieler und hält pro Spieler die Ticketreihenfolge ein. Mehrere Tickets verschaffen keine zusätzlichen Züge. Ist die Warteschlange voll, warte etwas und reiche dann eine kürzere Liste ein. Bei Ablehnung erhältst du `budget_exceeded` und kein Ticket. Die ursprüngliche Frist verlängert sich durch das Warten nicht. Die Tickets eines Spielers warten auch, während er einen anderen Block abbaut, und enden, wenn er selbst einen Block zerstört. Einzelne Anfragen warten nicht.

Über alle Spieler hinweg verarbeitet der Server pro Tick bis zu 32 angeforderte Abbauvorgänge, davon höchstens 16 Einzelanfragen. Verteile größere Aufgaben auf mehrere Tickets. Die Indizes für übergeordnete Ziele gelten nur innerhalb eines Tickets. Warte daher auf die Bestätigung `mined`, bevor du einen Zweig in einem anderen Ticket fortsetzt. Weitere Aufträge starten das Zeitfenster von 200 Ticks nicht neu. Dein Plugin bestimmt, welche Nachbarn dazugehören.

Rufe ab dem nächsten Tick regional oder global `poll_breaks(ctx, ticket, offset)` auf oder lies `break_batch_result` direkt aus. Beginne bei `offset` mit null. Jede Seite enthält unter `results` bis zu 64 endgültige Ergebnisse in der Reihenfolge der Anfrage. Zähle nur `mined` als Erfolg, erhöhe den Offset aber um `results.len()` einschließlich der Fehlschläge. Warte bei einer leeren Seite mit demselben Offset auf den nächsten Tick. Höre auf, sobald `complete()` true liefert. Dann endet die Seite bei `count`, der Gesamtzahl der eingereichten Ziele. Tickets gehören zur Plugin-Instanz und verfallen 200 Ticks nach Abschluss. Nach dem Neuladen oder dem Ablauf eines Tickets kannst du `not_found` erhalten. Wiederhole einen Abbau nie allein wegen eines fehlenden Ergebnisses.

`"inventory_click"` zählt zum Clientbudget. Bei einem Abbruch bleibt alles, wo es war. Der Client hat die Gegenstände schon bewegt, deshalb sendet der Server jeden Slot zurück, den der Client als geändert meldet, dazu den Mauszeigerinhalt oder das ganze Menü, wenn die Zustands-ID des Klicks veraltet ist. Das Inventar ist eine schreibgeschützte Momentaufnahme in der Slotreihenfolge des Menüs und nur im Handler gültig. Bei einem Klick außerhalb des Fensters ist `slot` gleich −999. `carried` enthält den Stapel am Mauszeiger und fehlt bei leerem Mauszeiger.

`"recipe_book_place"` tritt auf, bevor das Rezeptbuch Gegenstände eines Spielers in das offene Handwerksfeld oder den offenen Ofen verschiebt. `"inventory_click"` erfährt davon nichts. Brichst du das Ereignis ab, wird nichts verschoben. Es tritt auch auf, wenn der Spieler zu wenige Gegenstände hat, denn dann zeigt das Buch nur an, was fehlt. `all` ist bei einem Umschalt-Klick `true`, der so viele anfordert, wie hineinpassen. `inventory` enthält wie bei `"inventory_click"` die Slots des offenen Menüs. Ein Plugin, das Gegenstände eines Spielers an ihrem Platz halten soll, braucht beide Ereignisse. Es tritt auch auf, bevor `crafting_transfer` eines Plugins etwas verschiebt, und nennt dann das Rezept, das die Gegenstände ergeben würden.

`"player_attack_entity"` tritt vor einem direkten Schlag des Spielers gegen eine erreichbare Entität auf. Dazu zählen auch Spieler, Rahmen, Rüstungsständer und Fahrzeuge. Projektile lösen es nicht aus.

`"player_block_contact"` Ein Spieler berührt einen der eingebauten Blöcke, die im Ereignisleitfaden aufgeführt sind, etwa Feuer oder Spinnweben. Spätere Versionen können weitere ergänzen. Ein Abbruch unterdrückt nur die Reaktion dieses Blocks bei dieser Berührung. Im nächsten Tick kann derselbe Block das Ereignis erneut auslösen. Gilt für Feuer, brennende Lagerfeuer, Kakteen, gefüllte Kessel, Spinnweben, Pulverschnee, Honigblöcke, Blasensäulen, Süßbeerensträucher und Witherrosen. Die Liste umfasst nur eingebaute Blöcke, nicht die von Plugins, und spätere Versionen können sie ergänzen. Überspringt ein Budget deinen Handler, wirkt der Block trotzdem. Was ein Handler mit dem Spieler macht, etwa ein Teleport, geschieht erst, nachdem alle Blöcke des Schritts gewirkt haben. Der Server fragt in Bewegungsreihenfolge, bevor er die Wirkungen zusammenführt. Flüssigkeitskontakt, Fallregeln aus Tags und das Betreten des Blocks für Fortschritte zählen weiterhin. Der Client kann Bewegungen lokal vorhersagen.
`"player_spin_contact"` Bevor ein Spieler beim Drehen einen Spieler, eine Kreatur oder einen Rüstungsständer trifft. Abbrechen überspringt dieses Ziel. Die Drehung kann im selben Tick das nächste Ziel erreichen. Ein zugelassener Treffer beendet die Drehung und kehrt die Bewegung wie gewohnt um. Der Client kann trotzdem einen Rückstoß vorhersagen. Solange ein übersprungenes Ziel in Reichweite bleibt, wird das Ereignis in jedem Tick erneut dafür ausgelöst. Überspringt ein Budget deinen Handler, wird das Ziel übersprungen. Auch mit `player_spin_attack` gestartete Drehungen lösen es aus. Der Treffer der Drehung selbst löst `"player_attack_entity"` nicht aus, daher braucht ein Plugin, das Entitäten schützt, beide Ereignisse.

`"player_boxes_changed"` tritt nach der Bewegung höchstens einmal pro Tick auf, wenn ein Spieler einen von diesem Plugin in `set_guards` markierten Bereich betritt oder verlässt. Die Art der Bewegung spielt keine Rolle. Mit `BoxesChanged.of(e)` aus `calcite.world_tools` liest du die Markierungen aus. Bereiche mit derselben Markierung gelten als ein Ort. Das Ereignis lässt sich nicht abbrechen. Um das Betreten oder Verlassen zu verhindern, verweigere im Bereich `ACT_ENTER` bzw. `ACT_LEAVE`.

`"player_experience_gain"` tritt auf, wenn ein Spieler eine Erfahrungskugel aufnimmt (`reason` ist `orb`) oder durch `instant_xp` Erfahrung beim Abbau erhält (`mining`). Der Anteil für Reparatur ist bereits abgezogen. Setze `amount` auf eine ganze Zahl ab 0. Für einen Erfahrungsbonus kannst du den Wert etwa verdoppeln. Bei einem Abbruch erhält der Spieler nichts, die Kugel ist dennoch verbraucht. Änderungen des Handlers greifen nach dem aktuellen Schritt. Erfahrung aus Befehlen, Fortschritten und Plugins löst das Ereignis nicht aus. Ein Handler kann daher Erfahrung vergeben, ohne sich erneut aufzurufen.

`"player_level_change"` meldet an der nächsten Plugin-Barriere jede Änderung der Erfahrungsstufe unabhängig von der Ursache. Mehrere Änderungen fasst der Server zu einem Übergang von `old_level` nach `new_level` zusammen. Dabei können Stufen übersprungen werden. Verliert ein Spieler beim Tod Stufen, folgt das Ereignis beim Respawn. Beim Beitritt bleibt es aus.

`"anvil_prepare"` wird ausgelöst, wenn sich eine Eingabe am Amboss ändert und das erste Feld einen Gegenstand enthält. Der Client sendet den Namen bei jedem Tastendruck. Ein Handler kann `result` ändern oder auch für sonst ungültige Eingaben setzen. Er kann den Preis in Stufen (`cost`), die verbrauchte Menge des zweiten Stapels (`materials`) und die Kostengrenze (`limit`) ändern. Der erste Stapel wird vollständig verbraucht. Ohne normales Ergebnis umfasst `materials` zunächst den ganzen zweiten Stapel. Bei `cost` 0 ist die Arbeit kostenlos. Ein Abbruch lässt das Ergebnisfeld leer.

Begrenzt das Spiel eine Verzauberung, enthalten `uncapped` und `uncapped_cost` den alternativen Gegenstand und seinen Preis. `uncapped_cost` kann über 32767 liegen. Die Methode `lift_caps` von `AnvilWork` in `calcite.enchanting` übernimmt den Gegenstand und begrenzt `cost` auf 32767. Dieses Beispiel verdoppelt den Preis und lässt höchstens 60 Stufen zu.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.enchanting.{AnvilWork}
import calcite.kit.{Event}

@plugin(id: "forge", name: "Forge", version: "0.1.0", api: "1.61")
pub struct Forge {
    anvil: Anvil
}

@on("anvil_prepare")
pub fn anvil(ctx: RegionCtx, e: Event) ! AbiError {
    var work = try AnvilWork.read(e)
    try work.set_limit(ctx, 61)
    if try work.lift_caps(ctx) {
        let cost = (work.cost() * 2).min(32767)
        try work.set_cost(ctx, cost)
    }
}
```

Außer im Kreativmodus zeigt der Client ab 40 Stufen „Zu teuer!“ an. Er erlaubt die Entnahme dennoch, wenn der Server sie zulässt. Der Preis steht dann in einer grauen Zeile im Hinweistext der Vorschau. Beim Entnehmen verschwindet die Zeile.

`"grindstone_prepare"` wird ausgelöst, wenn sich eine Eingabe am Schleifstein ändert und mindestens ein Feld belegt ist. Mit `GrindstoneWork` aus `calcite.enchanting` kann ein Handler das Ergebnis und den Erfahrungsbereich festlegen. Bei der Entnahme wählt der Server einen Betrag zwischen `xp_min` und `xp_max` und verbraucht beide Stapel. Gleiche Werte geben einen festen Betrag, zweimal 0 gibt keine Erfahrung. Beide Eingabefelder nehmen wie im Grundspiel nur Gegenstände an, die sich abnutzen können oder verzaubert sind.

Der Client berechnet zunächst das normale Ergebnis. Ein Klick vor Erhalt eines geänderten Ergebnisses entnimmt nichts. Passt bei einem Umschaltklick nur ein Teil des Stapels ins Inventar, lässt der Spieler den Rest nur dann fallen, wenn ein Plugin den Gegenstand oder seine Anzahl geändert hat. Eine reine Preisänderung behält das Verhalten des Grundspiels bei. Fehlgeschlagene Handler verlieren ihre Änderungen. Fehlt die Zeit für einen Handler, bietet das Menü erst in einem späteren Tick ein Ergebnis an. Neu geladene oder deaktivierte Plugins aktualisieren offene Menüs. Virtuelle Menüs lösen diese Ereignisse nicht aus.

`"smithing_prepare"` wird derzeit nur ausgelöst, wenn ein passendes Schmiederezept einen Gegenstand ergibt. `recipe` und `result` sind optional. Mit `SmithingWork` aus `calcite.enchanting` kann ein Handler das Ergebnis ersetzen oder mit `clear_result(ctx)` entfernen. `template_cost` und `addition_cost` können zwischen null und der jeweiligen Stapelgröße liegen. Jede Entnahme verbraucht einen Basisgegenstand und die vereinbarten Mengen. Mit einem Listener entnimmt ein Umschaltklick ein Ergebnis. Das nächste erfordert eine neue Entscheidung. Der Client zeigt abweichende Materialkosten nicht gesondert an.

Bei Amboss, Schleifstein und Schmiedetisch kann derselbe große Stapel im Ereignis zur Vorbereitung mehrfach vorkommen. Für diese Kopien haben die drei Ereignisse mehr Platz. Ist das Ereignis trotzdem zu groß, überspringt der Server die Handler, protokolliert eine Warnung und verwendet Ergebnis und Kosten des Grundspiels. Der Server protokolliert die Warnung einmal je Ereignistyp.

`"enchanting_prepare"` wird ausgelöst, wenn sich der Gegenstand oder der Lapislazuli am Zaubertisch ändert und das Gegenstandsfeld belegt ist. Die drei Einträge in `offers` enthalten die erforderliche Stufe (`required_level`), alle gewährten Verzauberungen (`enchantments`) und den sichtbaren Hinweis (`clue` und `clue_level`). Die Angebote des letzten Handlers bestimmen Anzeige und Wirkung der Schaltflächen. Handler können auch für Gegenstände mit `enchantable` gleich false Angebote erstellen. Ein Abbruch löscht alle Angebote. Der Client sendet die Nummer der Schaltfläche. Ändern sich die Angebote, während der Tastendruck unterwegs ist, verwendet der Server das neue Angebot an dieser Stelle.

Ändert ein Handler nur die Verzauberungen, wählt der Server einen Hinweis aus dem neuen Angebot. Ein Handler kann auch einen anderen Hinweis setzen oder mit einem leeren `clue` den Hinweistext ausblenden. Der Client verlangt je nach Schaltfläche 1, 2 oder 3 Stufen und ebenso viel Lapislazuli.

`"enchanting_apply"` wird ausgelöst, wenn der Spieler ein bezahlbares Angebot auswählt. `required_level` gibt die nötige Stufe an, `clue` und `clue_level` die angezeigte Verzauberung, falls vorhanden. Ein Handler kann den Gegenstand, `enchantments`, die tatsächlich abgezogenen Stufen `levels` und den verbrauchten Lapislazuli `lapis` ändern. Der Server prüft Spieler, offenes Menü und Kosten vor dem Abbuchen erneut. Bei Abbruch oder fehlgeschlagener Prüfung entfällt die Verzauberung. `TableOffers` und `TableEnchant` aus `calcite.enchanting` lesen diese Ereignisse. Dieses Plugin ergänzt das letzte Angebot bei mindestens 30 wirksamen Bücherregalen um Reparatur und berechnet 5 Stufen.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.enchanting.{TableEnchant, TableOffers}
import calcite.kit.{Event}

@plugin(id: "arcane", name: "Arcane", version: "0.1.0", api: "1.61")
pub struct Arcane {
    offers: Offers
    enchant: Enchant
}

@on("enchanting_prepare")
pub fn offers(ctx: RegionCtx, e: Event) ! AbiError {
    var table = try TableOffers.read(e)
    if not table.enchantable or table.shelves < 30 { return }
    var best = try table.offer(2)
    best.enchant("minecraft:mending", 1)
    try table.set_offer(ctx, 2, best)
}

@on("enchanting_apply")
pub fn enchant(ctx: RegionCtx, e: Event) ! AbiError {
    var work = try TableEnchant.read(e)
    if work.button != 2 { return }
    for (id, _) in work.enchantments() {
        if id == "minecraft:mending" { try work.set_levels(ctx, 5) }
    }
}
```

Der Startwert des Spielers ändert sich nach jeder Verzauberung. `player_enchantment_seed` liest ihn und `player_set_enchantment_seed` setzt ihn. Ein geöffneter Tisch aktualisiert die Angebote im nächsten Tick. Ein in `"enchanting_apply"` gesetzter Wert bleibt erhalten. Fehlgeschlagene Handler verlieren ihre Änderungen. Muss ein Handler warten, bleiben die Angebote leer oder ein Tastendruck bleibt ohne Wirkung. Neu geladene oder deaktivierte Plugins aktualisieren offene Tische.

`"player_advancement_criterion"` wird ausgelöst, bevor der Server ein neues Kriterium einträgt, außer während eines Live-Plugin-Aufrufs. Ein Abbruch überspringt nur dieses Kriterium. Bisherige Fortschritte bleiben erhalten und der Spieler kann das Kriterium später erfüllen. Beim Vergeben eines ganzen Fortschritts versucht `/advancement`, alle fehlenden Kriterien zu vergeben. Sobald mindestens eines davon vergeben wurde, zählt der Fortschritt einmal.

`"player_advancement_awarded"` tritt auf, wenn ein Kriterium einen Fortschritt abschließt, und zwar vor Belohnungen und Bekanntgaben, die sich verzögern können. `advancement` ist die Register-ID, `criterion` nennt das letzte Kriterium. Wird der Fortschritt entzogen und erneut abgeschlossen, tritt das Ereignis wieder auf. Doppelte Vergaben und Abschlüsse während Live-Aufrufen eines Plugins, auch durch `live_player_grant`, lösen es nicht aus.

Es gelten die üblichen Client-Budgets. Ist ein Budget aufgebraucht, kann einem Handler die Meldung entgehen. Während dieses Ereignisses liefert `inventory_set` für das Inventar des betroffenen Spielers `STATUS_CONFLICT`. Plane Änderungen am Inventar für die Zeit nach der Aktion ein.

Seit API 1.4 kannst du Schaltflächen aktualisieren, ohne das Fenster neu zu öffnen. Abonniere `"virtual_menu"` mit `events` und `virtual`. Rufe in demselben Callback wie `inventory_open_virtual` einmal `inventory_track_virtual(inventory, key)` auf. Speichere die zurückgegebene `view` zusammen mit der UUID des Spielers. Verschiedene Spieler dürfen denselben `key` verwenden.

Warte auf `opened`. Bei `click` bleibt die Momentaufnahme schreibgeschützt. Nutze in einem Regions-Callback für denselben Spieler `inventory_edit_virtual(player, view)` und `inventory_set` mit der Berechtigung `world_write`. Ändern kannst du nur die oberen `size` Slots. Der Server übernimmt alle Änderungen gemeinsam. Fenster und Stapel am Mauszeiger bleiben erhalten. Scheitert ein Schreibzugriff oder der Callback, verwirft der Server die Änderungen. Bei einem abgebrochenen `inventory_click` erhält das zuständige Plugin keine Klickmeldung. Erlaubt `inventory_set_virtual_interactive` das Verschieben von Gegenständen, folgt `click` nach dem Verschieben. Dann enthält auch `closed` ein `inventory` mit dem letzten Inhalt der Menüslots. Pro Ansicht kann immer nur eine Änderung oder Schließung ausstehen. Bis zur Ausführung erhalten spätere Handler `STATUS_CONFLICT`. Scheitert der Handler oder verfällt seine Änderung, kann der nächste Handler es erneut versuchen.

Schließe das Menü mit `inventory_close_virtual(player, view)`. Verwirf die Ansicht bei `closed`, `rejected` oder beim Neuladen. Nach einem Verbindungsabbruch ist möglicherweise nur noch die `uuid` des Spielers vorhanden. Bewahre Inventar-Handles nie über einen Callback hinaus auf. Lösche gespeicherte Ansichts-IDs bei einem Verbindungsabbruch oder beim Empfang von `"hot_restart_adopt"`. Sie gelten nur bis zum nächsten Serverstart.

`"block_break"` lässt sich nicht mehr abbrechen, sobald eine dadurch ausgelöste Fortschrittsbelohnung etwas Unumkehrbares bewirkt, etwa einen Plugin-Befehl oder eine Änderung an einem anderen Spieler. Dann ist der Block bereits weg und die Belohnung ausgeführt. `Event.cancel` gibt daher `denied` zurück. Auch wenn der Abbau einen Block aktualisiert, für den ein Plugin über `"block_rules"` zuständig ist, ist kein Abbruch möglich. Der Server kann das Plugin vor dem Abbau nicht befragen. `drops` und `xp` lassen sich weiterhin ändern, sofern von der jeweiligen Art noch nichts erschienen ist, etwa der Inhalt einer Truhe oder die Erfahrung eines Ofens. Mit `ctx.event_flags()` prüfst du das vorab. Für Paper gemachte Plugins erfahren auch von einem Block, der nicht abgebaut wird: von Anfang an abgebrochen, wenn ihn das, was ein Kreativspieler hält, nicht abbauen kann, etwa ein Schwert, und mit `stays`, wenn das nur Spielleiter dürfen. Nimmt eines von ihnen den Abbruch zurück, wird der erste doch abgebaut, und dann erfahren alle anderen Plugins davon wie von jedem Abbau. Von einem, der stehen bleibt, erfährt kein anderes Plugin.

`"block_place"` tritt nach der Interaktions- und Platzierungsprüfung auf, bevor der Server den Block setzt oder den Gegenstand verbraucht. `pos` bezeichnet das Ziel und `against` den angeklickten oder auf dem Wasser anvisierten Block. Bei einem Abbruch verändert die Platzierung weder die Welt noch den gehaltenen Stapel. Ein gültiger Ersatzwert für `state` überschreibt den vom Gegenstand vorgegebenen Zustand. Bei ungültigen Werten und Platzierungen aus mehreren Blöcken wie Betten und Türen bleibt der ursprüngliche Zustand erhalten. Bei einem Block mit Blockentität enthält `data`, was diese haben wird, wie der Gegenstand es mitbringt. Ein Handler kann es ändern, und der Block erhält es, sobald er gesetzt ist.

`"item_drop"` läuft, bevor ein Spieler einen Stapel aus der Hand, einem Bündel, vom Mauszeiger oder aus einem Menüslot wegwirft, auch im Kreativmodus. Bei Klicks muss zuvor `"inventory_click"` den Klick zulassen. Bei einem Abbruch bleibt die Quelle unverändert und der Server sendet das Menü erneut. Im Kreativmodus entsteht der Gegenstand erst beim Abwurf. Ein Abbruch fügt also nichts zum Inventar hinzu. Mit `item` änderst du, was auf dem Boden landet. Die Quelle verliert weiterhin die ursprüngliche Menge. Beute beim Tod und beim Schließen eines Menüs zurückgegebene Gegenstände werden separat verarbeitet. Überschreibt ein Handler den Quellslot auch nur mit einem identischen Gegenstand, verwirft der Server den veralteten Abwurf. Bei einem Menüklick gilt das für alle Spielerslots, in die der Klick schreiben würde.

Bei gewöhnlichen Behältern tritt `"container_open"` nach der Auswertung einer etwaigen Beutetabelle und vor dem Öffnen des Menüs auf. Bei Behältern ohne Block, etwa einer Güterlore, fehlt `pos`. Das Handle `inventory` gilt nur während des Handlers. Lies das Inventar mit `inventory_size` und `inventory_get` aus. Bei Blockbehältern, Endertruhen und Fahrzeugen mit Inventar dürfen Handler außerhalb der Beobachterphase auch `inventory_set` verwenden, sofern der Spieler kein Zuschauer ist. Spätere Handler sehen die vorgemerkten Änderungen. Wirksam werden sie erst beim erfolgreichen Öffnen. Ein Abbruch verhindert das Öffnen und synchronisiert das Spielerinventar erneut. Bereits erzeugte Beute bleibt erhalten.

**Beute reservieren (API 1.62).** Fordere auf der obersten Ebene der `plugin.toml` die Berechtigung `reserved_loot` an und gib 1 bis 32 Regeln an. Jede Regel ordnet einer Blockentitäts-ID ein Beutetabellenverzeichnis mit abschließendem `/` zu.

```toml
api_version = "1.62"
capabilities = ["events", "virtual", "world_write", "persistence", "reserved_loot"]
reserved_loot = ["minecraft:chest=minecraft:chests/", "minecraft:barrel=minecraft:chests/"]
```

Die Reservierung gilt für passende Truhen und Fässer, in denen noch keine Gegenstände liegen. Trichter und Trichterloren können dort weder Gegenstände einlagern noch entnehmen. Sind beide Hälften einer Doppeltruhe geladen und passt nur eine davon, bleibt die Truhe gemeinsam nutzbar. Calcite warnt beim Laden, wenn sich die reservierten Beutetabellenverzeichnisse zweier Plugins für denselben Blocktyp überschneiden oder das zuständige Plugin keinen Handler für `"container_open"` hat, der das Öffnen genehmigen kann. Ein Handler mit der Priorität `Observe` kann nur zusehen. In beiden Fällen bleiben die betroffenen Behälter geschlossen.

**Schütze den Block.** Wird eine reservierte Truhe oder ein reserviertes Fass abgebaut oder gesprengt, fällt keine Beute heraus und die Beutetabelle des Blocks geht für alle verloren. Brich `"block_break"` ab, wenn es möglich ist. Mit `"player_break_check"` und `protect_mining` kannst du den Abbau vorab verhindern. Entferne bei `"explosion"` den Block aus `blocks`, ohne `power` zu ändern.

Seit API 1.62 enthält `"container_open"` bei einem reservierten Block die Position `pos` und in `reserved_by` die ID des zuständigen Plugins. Alle Handler sehen ein leeres, schreibgeschütztes Inventar. Nur das zuständige Plugin darf `loot_action` setzen. Wähle `LOOT_ACTION_RESUME` (1), um eine gespeicherte Ansicht wiederzuverwenden, oder `LOOT_ACTION_ROLL` (2), um die Beute für diesen Spieler auszuwürfeln. Mit `LOOT_ACTION_NONE` (0) ziehst du die Anfrage zurück.

Nur das zuständige Plugin erhält einen zweiten Aufruf. Für `loot_action` und `loot_result` gilt dieselbe Aufzählung `LootAction`. Beim zweiten Aufruf steht die genehmigte Aktion in `loot_result`. Das schreibgeschützte Inventar ist bei einer gespeicherten Ansicht leer, andernfalls enthält es die neue Beute. Der Block behält seine Tabelle. Öffne ein verfolgtes virtuelles Menü in einer Aufgabe für den Spieler. Das zuständige Plugin erhält für sein eigenes reserviertes Menü nie ein `"container_open"`. Warte auf `"virtual_menu"` mit dem Wert `opened` im Feld `phase`, um sicherzugehen, dass sich das Menü geöffnet hat. Andere Plugins können das Öffnen über `"container_open"` weiterhin verhindern. Bei diesem Aufruf fehlt `pos` und es ist kein `loot_action` nötig.

Standardmäßig gilt die Prüfung für alle verfolgten virtuellen Menüs des zuständigen Plugins, die nur Entnahmen zulassen (`take` ungleich null, `put` gleich null). Um sie auf bestimmte Schlüssel zu beschränken, die du an `inventory_track_virtual` übergibst, setze auf der obersten Ebene der `plugin.toml` etwa `reserved_loot_view = 7` oder `reserved_loot_view = [7, 9]`. Zulässig sind 1 bis 32 ganzzahlige Schlüssel ab null.

Für Menüs, in denen Spieler Gegenstände ablegen und entnehmen können, setze `reserved_loot_deposits = true` auf der obersten Ebene der `plugin.toml` und gib die Schlüssel in `reserved_loot_view` an. Dieselben Prüfungen gelten dann auch für verfolgte Menüs mit einem der angegebenen Schlüssel, wenn die Masken `put` und `take` beide ungleich null sind. Der Standardwert ist `false`. Der Schlüssel erfordert `api_version = "1.70"`. Ein älterer Server lädt das Plugin trotzdem, ignoriert aber den Schlüssel und lässt Einlagerungen ohne Rückfrage zu. Um das zu verhindern, lass das Plugin beim Laden fehlschlagen, wenn `ctx.abi_version()` kleiner als `0x10046` ist, also 1.70.

Beim privaten Aufruf mit `loot_prepare` für ein Menü mit Ein- und Auslagerung zeigt `inventory` schreibgeschützt, wie die oberen Slots nach dem Klick aussehen würden. Lehne den Klick ab, wenn du diese Slots nicht speichern kannst. Die Vorschau bestätigt die Übertragung nicht.

Prüfe für diese Menüs bei `"inventory_click"` die Felder `reserved_by` und `reserved_view` (ab API 1.62). Nur das zuständige Plugin darf `loot_approve = true` setzen und muss dies bei beiden Aufrufen tun. Sobald die anderen Prüfungen bestanden sind, erhält nur dieses Plugin einen zweiten Aufruf mit `loot_prepare = true`. Vermerke die ausstehende Übertragung vor der Bestätigung. In beiden Aufrufen kannst du die Zustimmung vor der Rückkehr mit `loot_approve = false` zurückziehen. Speichere den tatsächlichen Inhalt der Slots aus der zugehörigen `"virtual_menu"`-Benachrichtigung, bevor du eine weitere Übertragung zulässt. Bleibt diese Benachrichtigung aus, etwa weil der Spieler teleportiert wurde, enthält `inventory` beim ersten `"inventory_click"`-Aufruf des nächsten Klicks die aktuellen Slots. Die Phase `closed` liefert den endgültigen Stand.

Sowohl beim Öffnen eines reservierten Behälters als auch beim Klick verhindern ein Veto, eine fehlende Zustimmung oder ein Fehler in einem Handler mit Vetorecht die Aktion.

Bei hoher Last kann Calcite das Öffnen reservierter Behälter, Klicks in den zugehörigen Menüs und einmalige Spieleraufgaben des zuständigen Plugins verschieben. Die Reihenfolge der wartenden Aktionen bleibt pro Verbindung erhalten. Calcite weist veraltete Umschaltklicks zurück, die Gegenstände aus dem Spielerinventar ins Menü legen oder aus einem inzwischen geänderten Menüslot entnehmen würden.

Setze `inventory_events_actor_only = true` in der `plugin.toml` nur, wenn `container_open`, `inventory_click` und `virtual_menu` mit dem handelnden Spieler allein in der Spielerliste auskommen. Bei einer Übertragung an mehrere Plugins müssen nur die aktivierten Plugins zustimmen, die das jeweilige Ereignis abonniert haben.

`"container_close"` tritt einmal auf, wenn ein geöffnetes Menü geschlossen oder ersetzt wird, auch bei virtuellen Menüs. Bei einem Verbindungsabbruch läuft es vor `"player_quit"`. Die schreibgeschützte Momentaufnahme `inventory` enthält nur die Behälterslots zum Zeitpunkt des Schließens. Sie verfällt bei der Rückkehr des Handlers. In diesem Handler kannst du weder das Schließen verhindern noch ein virtuelles Menü öffnen. Ein abgelehnter Öffnungsversuch und das Schließen des eigenen Spielerinventars lösen das Ereignis nicht aus.

`"container_closing"` kommt davor, solange das Menü noch offen ist und alles in seinen Slots und am Mauszeiger liegt. `menu_info` und `inventory_find` zeigen es, wie es ist, und `inventory_set` ändert es. Was ein Handler herausnimmt, erhält der Spieler nicht zurück, auch nicht, wenn er den Server verlässt. Das Schließen lässt sich nicht abbrechen, und ein Menü, das der Handler öffnet, kommt danach.

### Entitäten {#entities}

| Ereignis | Abbrechbar | Felder |
| --- | --- | --- |
| `"player_natural_spawning"` | Ja | `player`, `world`, `radius`* |
| `"entity_construct"` | Ja | `entity`, `world`, `blocks`, `states` |
| `"entity_spawn"` | Ja | `entity`, `reason`, `parent`?, `orb_source`? |
| `"entity_coming"` | Ja | `entity`, `reason`, `why`?, `kind`?, `world`?, `at`?, `placer`?, `on`?, `face`?, `hand`?, `stack`?, `made_of`?, `old_goes`*?, `dropper`?, `bolt`?, `spawner`?, `thrower`?, `spends`*?, `gone`? |
| `"entity_add"` | Nein | `entity`, `world` |
| `"player_shear"` | Ja | `player`, `entity`, `item`, `hand`, `items`* |
| `"entity_shoot"` | Ja | `entity`, `projectile`, `world`, `weapon`, `ammo`, `hand`, `force` |
| `"entity_change_block"` | Ja | `entity`, `world`, `pos`, `from`, `state`, `gone`? |
| `"phantom_spawn"` | Ja | `player`, `world`, `pos`, `index`, `count`, `abort_group`* |
| `"entity_tame"` | Ja | `entity`, `player` |
| `"entity_breed"` | Ja | `entity`, `partner`, `player`?, `kind`, `egg` |
| `"entity_shear"` | Ja | `entity`, `player`?, `pos`?, `tool`, `equipment`? |
| `"entity_convert"` | Ja | `entity`, `kind`, `cause`, `player`? |
| `"entity_remove"` | Nein | `entity`, `reason` |
| `"entity_left"` | Nein | `entity`, `reason`, `why`?, `body`?, `world`?, `at`? |
| `"entity_damage"` | Ja | `entity`, `source`, `attacker`?, `direct`?, `amount`*, `knockback`*, `gone`?, `guards`?, `final`*?, `critical`?, `sweep`?, `context_owner`?, `context`? |
| `"entity_death"` | Ja | `entity`, `killer`?, `weapon`?, `drops`*, `xp`*, `source`?, `attacker`?, `direct`?, `revive`*?, `sound`*?, `sound_category`*?, `sound_volume`*?, `sound_pitch`*?, `by`?, `dealt_by`?, `gone`? |
| `"entity_heal"` | Ja | `entity`, `amount`*, `reason`, `source`? |
| `"entity_land"` | Ja | `entity`, `world`, `pos`, `state`, `distance`* |
| `"mob_block_contact"` | Ja | `entity`, `world`, `pos`, `state` |
| `"entity_effect_tick"` | Ja | `entity`, `effect`, `duration`, `amplifier`, `flags`, `player`? |
| `"effect_apply"` | Ja | `entity`, `effect`, `duration`*, `amplifier`*, `cause`, `instant`, `player`?, `potion`?, `source_uuid`?, `flags`*, `current_duration`?, `current_amplifier`?, `current_flags`?, `cloud_uuid`? |
| `"player_effect_removed"` | Nein | `player`, `effect`, `active_again` |
| `"player_action"` | Nein | `player`, `world`, `tick`, `x`, `y`, `z`, `action`, `target`?, `item`?, `weapon`?, `slot`?, `amount`?, `block`?, `mend_slot`?, `xp_spent`?, `xp_left`?, `xp_source`? |
| `"block_placed"` | Nein | `player`, `world`, `tick`, `pos`, `against`, `state`, `hand`, `item` |
| `"piston_committed"` | Nein | `world`, `pos`, `extending`, `blocks`, `destinations`, `states`, `destroyed` |
| `"player_equipment_changed"` | Nein | `player`, `revision`, `initial`, `before`, `after`, `unavailable`? |
| `"falling_block_land"` | Nein | `entity`, `world`, `pos`, `state`, `dropped` |
| `"projectile_fired"` | Nein | `player`, `hand`, `item`, `ammo`?, `projectile`, `shot`, `index` |
| `"projectile_hit"` | Ja | `projectile`, `entity`?, `pos`?, `face`? |
| `"projectile_launch"` | Ja | `player`, `projectile`, `shooter`, `item`?, `pos`, `velocity`*, `fishing_max_distance`*? |
| `"projectile_enter_liquid"` | Nein | `projectile`, `world`, `pos`, `fluid`, `shooter`? |
| `"fishing_hook_state"` | Nein | `hook`, `world`, `before`, `after`, `player`? |
| `"fishing_hook_progress"` | Nein | `hook`, `world`, `phase`, `ticks`, `player`? |
| `"thrown_egg_hatch"` | Ja | `projectile`, `world`, `item`, `shooter`?, `rolled`, `count`*, `kind`* |
| `"dragon_cloud"` | Ja | `world`, `entity`, `source`, `cause`, `radius`, `wait_ticks`, `duration`, `targets`?, `more`? |
| `"projectile_prepare"` | Ja | `player`, `hand`, `item`, `ammo`?, `phase`, `power`? |
| `"explosion"` | Ja | `world`, `center`, `power`*, `blocks`*, `entities`, `cause`?, `source`?, `actor`?, `entity`?, `uuid`?, `fire`*?, `gone`? |
| `"explosion_blocks"` | Ja | `world`, `center`, `power`, `blocks`*, `effect`, `yield`*, `source`, `entity`?, `uuid`?, `actor`?, `gone`? |
| `"entity_target"` | Ja | `entity`, `target`*? |
| `"entity_combust"` | Ja | `entity`, `seconds`*, `by`?, `why`, `gone`? |
| `"entity_interact"` | Ja | `entity`, `world`, `pos`, `how` |
| `"entity_mount"` | Ja | `entity`, `vehicle`, `on`, `asked`, `gone`? |
| `"vehicle_damage"` | Ja | `entity`, `source`, `attacker`?, `direct`?, `amount`*, `breaks`, `gone`? |
| `"vehicle_move"` | Nein | `entity`, `world`, `from`, `to`, `from_yaw`, `from_pitch`, `yaw`, `pitch` |
| `"hanging_break"` | Ja | `entity`, `cause`, `by`?, `direct`?, `source`?, `item`, `gone`? |
| `"entity_leash"` | Ja | `entity`, `holder`?, `player`?, `hand`?, `why` |
| `"entity_tamed"` | Ja | `entity`, `owner` |
| `"creeper_charge"` | Ja | `entity`, `bolt`? |
| `"entity_knockback"` | Ja | `entity`, `by`?, `direct`?, `source`?, `why`, `strength`, `push`*, `gone`? |
| `"item_despawn"` | Ja | `entity`, `at` |
| `"item_merge"` | Ja | `entity`, `target` |
| `"potion_splash"` | Ja | `entity`, `world`, `at`, `hit`?, `pos`?, `face`?, `lingering`, `targets`*, `strengths`*, `hurt`*?, `put_out`*?, `refreshed`*?, `cloud`?, `gone`? |
| `"entity_birth"` | Ja | `entity`, `mother`, `father`, `breeder`?, `xp`* |
| `"player_totem"` | Nein | `player`, `hand`?, `saves`* |
| `"slime_split"` | Ja | `body`, `world`, `count`* |
| `"stand_swap"` | Ja | `player`, `entity`, `hand`, `slot`, `held`?, `has`? |
| `"entity_air"` | Ja | `entity`, `had`, `air`* |
| `"merchant_offer"` | Ja | `entity`, `offer`* |
| `"xp_bottle"` | Nein | `entity`, `hit`?, `pos`?, `face`?, `xp`*, `shows`*, `gone`? |
| `"cloud_apply"` | Ja | `entity`, `targets`* |
| `"entity_moved"` | Ja | `entity`, `world`, `from`, `to_world`*, `to`* |
| `"portal_touch"` | Ja | `entity`, `world`, `pos`, `kind` |
| `"mob_totem"` | Nein | `entity`, `hand`?, `saves`* |
| `"object_damage"` | Ja | `entity`, `source`, `attacker`?, `direct`?, `amount`*, `gone`? |
| `"slime_pieces"` | Ja | `body`, `world`, `pieces` |
| `"armor_stand_death"` | Ja | `entity`, `source`, `attacker`?, `direct`?, `drops`*, `xp`*, `gone`? |
| `"block_fall"` | Ja | `world`, `pos`, `state`, `left` |
| `"player_effect_end"` | Nein | `player`, `effect`, `duration`, `amplifier`, `flags`, `cause`, `all` |
| `"player_effect_give"` | Ja | `player`, `effect`, `duration`, `amplifier`, `flags`, `cause`, `replaces`, `source`?, `current_duration`?, `current_amplifier`?, `current_flags`? |
| `"player_effect_expire"` | Ja | `player`, `effect`, `duration`, `amplifier`, `flags` |
| `"portal_use"` | Ja | `entity`, `from`, `to`*, `entry`, `kind`?, `at`*?, `search_radius`*?, `creates`*?, `creation_radius`*?, `gateway_exact`?, `gateway_link`?, `gateway_destination`*? |
| `"portal_exit"` | Nein | `entity`, `from`, `to`, `portal`, `destination`, `before`, `proposed`, `velocity`*? |
| `"entity_act"` | Ja | `entity`, `world`, `act`, `other`?, `at`?, `word`*, `amount`*, `was`?, `data`*? |
| `"entity_go"` | Ja | `entity`, `world`, `act`, `other`?, `at`?, `amount`* |
| `"piglin_barter"` | Ja | `entity`, `world`, `item`, `items`* |
| `"vehicle_meet"` | Ja | `entity`, `world`, `other`?, `pos`?, `motion`?, `boards` |
| `"mob_move"` | Ja | `entity`, `world`, `from`, `to`*, `from_yaw`, `from_pitch`, `yaw`*, `pitch`* |
| `"mob_pickup"` | Ja | `mob`, `entity`, `item`, `remaining`, `takes`* |
| `"mob_effect_end"` | Ja | `entity`, `effect`, `duration`, `amplifier`, `flags`, `cause`, `all`, `gone`? |
| `"mob_effect_give"` | Ja | `entity`, `effect`, `duration`, `amplifier`, `flags`, `cause`, `replaces`, `current_duration`?, `current_amplifier`?, `current_flags`? |
| `"mob_target"` | Ja | `entity`, `target`*?, `was`?, `why`? |
| `"vehicle_tick"` | Nein | `entity`, `world` |
| `"entity_track"` | Ja | `player`, `entity`, `on`, `gone`? |
| `"equipment_change"` | Nein | `entity`, `world`, `changes` |

`"entity_add"`, `"entity_left"`, `"vehicle_move"` und `"portal_touch"` kommen am Ende des Ticks für das, was darin geschehen ist. Die Entität von `"entity_left"` ist dann schon weg, lies also `body`. Anders als `"entity_coming"` tritt `"entity_add"` auch für das auf, was mit seinem Chunk geladen wird oder aus einer anderen Dimension kommt.

An der nächsten Plugin-Barriere vergleicht `"entity_target"` das Ziel vor der ersten Änderung im Zug des Mobs mit seinem aktuellen Ziel. Sind beide gleich, wird kein Ereignis ausgelöst. Ein Abbruch stellt das alte Ziel wieder her, falls es noch verfügbar ist, und entfernt das Ziel andernfalls. Einen bereits ausgeführten Angriff macht er nicht rückgängig.

Was den Schaden verursacht hat, kann schon weg sein, wenn ein Ereignis es nennt: ein Schneeball, der getroffen hat, ein zerbrochener Trank, explodiertes TNT. Aufrufe finden zu dessen Handle dann nichts mehr. Lies in `gone`, was es war.

`"player_lunge"` tritt auf, wenn der Speer eines Spielers ihn gleich vorwärts stößt, nachdem der Stich selbst gewirkt hat und bevor der Speer sich abnutzt, der Spieler ermüdet und etwas zu hören ist. Ein Stich, der niemanden stößt, etwa bei zu wenig Nahrung, löst es nicht aus, der eines Mobs ebenso wenig.

`"entity_air"`, `"vehicle_move"`, `"portal_touch"` und `"player_exhaustion"` können in jedem Tick für jede betroffene Entität auftreten. Halte diese Handler schnell.

`"entity_go"`, `"mob_move"`, `"vehicle_meet"` und `"vehicle_tick"` können in jedem Tick für jeden vorhandenen Mob und jedes Fahrzeug auftreten. Abonniere sie also nur dort, wo du sie brauchst. Alle außer dem ersten kommen am Ende des Ticks, ebenso `"entity_track"`, `"equipment_change"` und `"player_statistic"`. Ein Abbruch macht bei ihnen rückgängig, was geschehen ist, oder gilt ab dem nächsten Tick.

`"entity_act"` umfasst, was Mobs, Spieler und andere Entitäten tun und was kein eigenes Ereignis hat. `act` sagt, was sie tun, und danach richten sich die übrigen Felder. Die in dieser Tabelle mit `*` markierten Felder lassen sich ändern.

| `act` | Was geschieht | Felder |
| --- | --- | --- |
| `fall_in_love` | Ein Spieler füttert ein Tier, und es ist bereit zur Paarung. | `other`: der Spieler. `amount`*: für wie viele Ticks. |
| `fertilize_egg` | Eine Schildkröte, ein Frosch oder ein Schnüffler paart sich und wird Eier legen. | `other`: der Partner. `amount`*: die Erfahrung, die es gibt. `data`: `breeder`, die UUID des Spielers, der gefüttert hat. |
| `go_home` | Eine Schildkröte bricht zu dem Strand auf, an dem sie ihre Eier legt. | |
| `dig` | Eine Schildkröte beginnt, ein Nest zu graben. | `at`: wo. |
| `lay_eggs` | Eine Schildkröte legt ihre Eier. | `at`: wo. `amount`*: wie viele. |
| `regrow_wool` | Ein Schaf, das Gras gefressen hat, bekommt seine Wolle zurück. | |
| `dye` | Ein Spieler färbt ein Schaf oder das Halsband eines Haustiers. | `other`: der Spieler. `word`*: die Farbe. |
| `sit_down`, `stand_up` | Ein Haustier, ein Fuchs oder ein Panda setzt sich oder steht auf. | |
| `tell_death` | Ein Haustier ist gestorben, und sein Besitzer erfährt es gleich. | `other`: der Besitzer. `data`*: `message`, was er erfährt. |
| `enter_block` | Eine Biene fliegt in ihren Stock. | `at`: der Stock. |
| `change_career` | Ein Dorfbewohner ergreift einen Beruf oder verliert ihn. | `word`*: der Beruf, `minecraft:none`, wenn er ihn verliert. |
| `restock_trade` | Ein Dorfbewohner füllt ein Handelsangebot wieder auf. | `data`: das Angebot. |
| `get_angry` | Ein zombifizierter Piglin wird wütend. | `other`: auf wen. `amount`*: für wie viele Ticks. |
| `fall_asleep`, `wake_up` | Eine Fledermaus schläft ein oder wacht auf. | |
| `shiver`, `warm_up` | Einem Schreiter wird kalt oder warm. | |
| `ready_potion`, `drink_potion` | Eine Hexe holt einen Trank hervor oder hat ihn getrunken. | `data`*: der Trank. |
| `throw_potion` | Eine Hexe wirft einen Trank. | `other`: auf wen. `data`*: der Trank. |
| `notice_stare` | Ein Enderman prüft, ob ein Spieler ihn anstarrt. | `other`: der Spieler. `amount`*: 1, wenn es ihn stört, sonst 0. |
| `escape` | Ein Enderman hat sich von selbst teleportiert. | `at`: wo er war. `word`: warum, eines von `runaway`, `stare`, `indirect` und `critical_hit`. |
| `cast_spell` | Ein Magier oder Illusionist wirkt einen Zauber. | `word`: der Zauber. |
| `ignite` | Ein Spieler zündet einen Creeper an. | `other`: der Spieler. `amount`*: wie viele Ticks bis zur Explosion. |
| `puff` | Ein Kugelfisch bläht sich auf oder schrumpft. | `amount`: wie weit, von 0 bis 2. `was`: wie weit vorher. |
| `choose_container` | Ein Kupfergolem sucht sich einen Behälter aus, zu dem er geht. | `at`: der Behälter. |
| `judge_item` | Ein Kupfergolem prüft, ob sein Gegenstand in einen Behälter gehört. | `at`: der Behälter. `data`: der Gegenstand. `word`*: `yes` oder `no`. |
| `suspect` | Die Wut eines Wärters auf jemanden ändert sich. | `other`: auf wen. `amount`*: wie wütend er ist. `was`: wie wütend er war. |
| `appear` | Ein Großer Wächter erscheint auf dem Bildschirm eines Spielers. | `other`: der Spieler. |
| `spring_trap` | Die Falle eines Skelettpferds löst aus. | |
| `phase` | Der Enderdrache wechselt in eine andere Phase. | `amount`*: die Nummer der Phase. `was`: die vorige. |
| `load_crossbow` | Ein Mob oder Spieler hat eine Armbrust geladen. | `word`: `mainhand` oder `offhand`. `amount`*: Mit 0 behält er die Munition. `data`: die Armbrust. |
| `pose` | Ein Mob oder Spieler hat seine Pose geändert, was sich nicht abbrechen lässt. | `word`: die Pose. `amount`: ihre Nummer. `was`: die vorige. |
| `stick_arrows` | Die Zahl der Pfeile, die in einem Mob oder Spieler stecken, ändert sich. | `amount`*: wie viele. `was`: wie viele vorher. |
| `damage_item` | Etwas, das ein Mob trägt, nimmt Schaden. | `word`: der Platz. `amount`*: wie viel. `data`: der Gegenstand. |
| `ride_jump` | Ein Pferd oder Kamel springt mit seinem Reiter. | `other`: der Reiter. `amount`: wie stark. |
| `merge_orb` | Eine Erfahrungskugel nimmt eine andere in sich auf. | `other`: die andere Kugel. |
| `explode` | Eine Feuerwerksrakete explodiert. | `at`: wo. |
| `name` | Ein Spieler benennt eine Entität mit einem Namensschild. | `other`: die Entität. `data`*: `name`. `amount`*: Mit 0 kann sie trotzdem despawnen. |
| `lock_age` | Ein Spieler hält ein Jungtier vom Wachsen ab oder lässt es wieder wachsen. | `other`: das Tier. `amount`: 1 oder 0. `word`: die Hand. `data`: der Gegenstand. |
| `change_frame` | Ein Spieler legt etwas in einen Rahmen, dreht es oder nimmt es heraus. | `other`: der Rahmen. `word`: `place`, `rotate` oder `remove`. `data`*: der Gegenstand. |
| `smash` | Ein Spieler trifft eine Entität nach einem Fall mit einem Streitkolben. | `other`: die Entität. `amount`*: 1, wenn es ein Schmetterangriff ist, sonst 0. `data`: der Streitkolben. |
| `lower_shield` | Ein Treffer setzt den Schild eines Spielers außer Kraft. | `other`: wer getroffen hat. `amount`*: für wie viele Ticks. |
| `ready_arrow` | Ein Bogen oder eine Armbrust wählt einen Pfeil, den ein Spieler bei sich hat. | `data`: der Pfeil. Bei einem Abbruch ist der nächste an der Reihe. |
| `reset_cooldown` | Der Angriff eines Spielers lädt nach einem Treffer wieder von vorn auf. | `other`: wen er getroffen hat. `amount`: wie weit er geladen war, von 0 bis 1. |
| `wait_for_xp` | Ein Spieler wartet, bevor er die nächste Kugel aufhebt. | `amount`*: wie viele Ticks. |
| `spectate`, `stop_spectating` | Ein Zuschauer beginnt oder hört auf, durch die Augen einer Entität zu sehen. | `other`: die Entität. |

`"entity_go"` ist dasselbe für die Fortbewegung von Mobs. `act` ist `find_path` (`at` ist, wohin der Weg führt, `other`, auf wen der Mob aus ist), `jump` oder was ein Schleim tut: `wander`, `swim`, `chase` (`other` ist, wen) und `turn` (`amount`* ist die Richtung in Grad).

Manches davon fragen Mobs immer wieder, etwa einen starrenden Blick, einen Zauber oder den Weg eines Schleims. Die Antwort gilt dann ab ihrem nächsten Tick.

`"entity_coming"` tritt auf, wenn eine Entität in eine Welt kommt, bevor ein Spieler sie sieht und rechtzeitig, um sie über ihr Handle zu ändern. Ein Abbruch hält sie draußen. Ein Mob, der sich in einen anderen verwandeln sollte, bleibt dann, wie er ist, und ein Gegenstand, mit dem die Entität platziert oder geworfen wurde, wird nicht verbraucht. Setze `spends` auf false, damit der Spieler behält, was er wirft. Was mit seinem Chunk gespeichert oder generiert wurde oder aus einer anderen Dimension kommt, löst es nicht aus. Was der Aufruf eines Plugins sofort spawnt, löst es aus, wenn der Aufruf vorbei ist. Dann ist es schon in der Welt, und ein Abbruch nimmt es wieder heraus.

`"mob_target"`, `"mob_pickup"`, `"entity_combust"`, `"entity_interact"`, `"creeper_charge"`, `"vehicle_damage"` und `"hanging_break"` kommen, bevor es geschieht. Ein Abbruch lässt also alles, wie es ist. Dasselbe kann gleich noch einmal kommen: Ein Mob, der im Feuer steht, brennt mit jedem Tick länger, und einer, der ein Ziel nicht haben darf, sucht wieder eines. Ein Spieler steht eine Sekunde im Feuer, bevor er brennt, und `"entity_combust"` kommt erst ab dann. Halte diese Handler schnell.

`"entity_mount"` und `"entity_leash"` kommen sowohl am Anfang als auch am Ende. Hinderst du einen Reiter am Absteigen, wird er auch nicht teleportiert. Ein Spieler, der stirbt, steigt ab, wenn er zurückkommt. Ein Mob, der stirbt, ein Reiter, dessen Gefährt weg ist, und eine zu weit gespannte Leine lösen sich, was auch immer ein Handler sagt.

`"entity_knockback"` tritt auf, bevor ein Treffer oder eine Explosion einen Mob oder Spieler wegstößt. Ein Treffer kann zweimal stoßen, einmal selbst und einmal durch einen Sprint oder eine Verzauberung, und löst es jedes Mal aus. Setze `push`, um zu ändern, was zur Bewegung hinzukommt.

`"entity_damage"` tritt auf, unmittelbar bevor ein Spieler oder Mob Schaden nimmt. Das Ziel ist gegen den Treffer nicht immun. Schild, Rüstung und Schadensabklingzeit haben noch nicht eingegriffen. Ein Abbruch verhindert Schaden, Rückstoß, Geräusch und Abklingzeit. `amount` ist der Schaden vor Berücksichtigung von Schild und Rüstung. `knockback` ist der normale Rückstoß von 0,4 oder 0 ohne zusätzlichen Schub durch Sprinten, Verzauberungen oder Explosionen. Beide Werte darfst du auf endliche Zahlen ab 0 setzen. `guards` ist, was Schild, Rüstung, Effekte und Verzauberungen des Ziels von `amount` abziehen werden. Setze `final`, damit stattdessen genau so viel abgezogen wird. Treffer, die wegen der Abklingzeit wirkungslos bleiben, lösen das Ereignis nicht aus. Deshalb tritt es beim Stehen in Lava nicht in jedem Tick auf. Bei einem stärkeren Treffer während der Abklingzeit enthält `amount` nur die Differenz zum letzten Treffer. Für spätere Vergleiche zählt die ursprüngliche Stärke vor Änderungen durch Handler. Auch Schaden durch den Plugin-Aufruf `entity_damage` und durch eine [Live-Instanz](live-instance.md) löst das Ereignis aus. Im zweiten Fall erhält das Plugin der Live-Instanz selbst keine Meldung. Auch `/kill` und die Leere lösen das Ereignis aus. Wer jeden Treffer abbricht, verhindert also auch diesen Schaden. `attacker` bezeichnet die verursachende Entität, etwa den Schützen eines Pfeils. Handler können sie auslesen. Ein Pfeil ohne Schützen ist sein eigener `attacker`. Fehlt der Verursacher oder existiert er nicht mehr, entfällt das Feld. Übernimmt ein Plugin `invulnerability`, lösen Treffer gegen Spieler das Ereignis auch während der Abklingzeit aus, da das Plugin erst später entscheidet. Rüstungsständer, Boote, Loren, hängende Entitäten, Enderkristalle, Gegenstände und benutzerdefinierte Entitäten lösen es nicht aus. Benutzerdefinierte Entitäten haben einen eigenen [`hurt`-Callback](registries.md). Für Änderungen an Rüstung, Schilden oder Abklingzeit übernimm den [Provider `"combat"`](providers.md#combat).

Ein Treffer durch `entity_damage_with` hat außerdem `context_owner`, die vom Server gesetzte Plugin-ID, und `context`, das NBT-Compound des Plugins. Alle Listener können beides lesen. Die Werte lassen sich nicht ändern und gelten nur für diesen Treffer.

`"entity_death"` tritt auf, während ein Mob stirbt. `killer` bezeichnet den Spieler, der ihm in den letzten 100 Ticks Schaden zugefügt hat, `weapon` den Gegenstand in dessen Hand zum Todeszeitpunkt. `source`, `attacker` und `direct` haben dieselbe Bedeutung wie bei `"player_death"`. Mit `drops` und `xp` änderst du, was zu Boden fällt. Die Todesnachricht des Servers, etwa an den Besitzer eines Haustiers, kann vor oder nach dem Ereignis erscheinen. Verlass dich auf keine feste Reihenfolge. Beim Tod eines Spielers tritt stattdessen `"player_death"` auf. Bei einem Abbruch bleibt der Mob mit `revive` Lebenspunkten am Leben, und nichts fällt zu Boden. Der Tod ist seinem Bezwinger aber schon angerechnet, und ein Räuber hat seinen Überfall verlassen. `sound` ist, was vom Tod zu hören ist, bei einem Abbruch nichts. Vor einem Tod fragt `"player_totem"` oder `"mob_totem"`, ob ein Totem der Unsterblichkeit rettet. Setze `saves` auf true, um auch ohne eines zu retten. Abbrechen kann das Ereignis nur ein Plugin mit `api_version` 1.193 oder neuer oder eines, das aus einem Java-Plugin entstanden ist. Andere erhalten `denied`.

Zwei Ereignispaare melden, was kommt und geht:

- `"entity_spawn"`: Etwas Neues kommt gleich und ist noch nicht da. Damit hältst du Dinge draußen.
- `"entity_coming"`: derselbe Moment, aber du kannst die Entität wie jede andere verwenden und erfährst, wer sie platziert, geworfen oder fallen gelassen hat. Nimm es, wenn du das brauchst.
- `"entity_remove"`: Etwas ist endgültig weg. Damit räumst du nach einer Entität auf.
- `"entity_left"`: Etwas hat seine Welt auf irgendeine Weise verlassen, auch durch Entladen oder den Wechsel in eine andere Welt, mit seinen gespeicherten Daten. Nimm es, wenn du für jede geladene Entität etwas vorhältst.

`"explosion"` tritt auf, bevor eine Explosion Blöcke zerstört und Entitäten verletzt. Entferne Blöcke aus `blocks`, um sie zu verschonen. Hinzugefügte Blöcke ignoriert der Server. Änderst du `power`, berechnet er die betroffenen Blöcke neu und ignoriert `blocks`. Ein Abbruch verhindert die gesamte Explosion samt Geräusch. Zerstört eine Explosion so viele Blöcke, dass das Ereignis nicht in 1 MiB oder in das Limit des NBT-Decoders von 2 MiB passt, findet sie nicht statt, solange ein Plugin zuhört. `cause` verwendet dieselbe Nummerierung wie [`world_guards_set`](api/world.md#world_guards_set). Damit kannst du einen Bereich ohne zusätzlichen Aufruf vor Explosionen schützen.

`"falling_block_land"` tritt auf, wenn ein fallender Block landet oder sich bei gesetztem `dropped` in einen Gegenstand verwandelt. `state` bezeichnet den gefallenen Block. Im Handler kannst du die fallende Entität noch auslesen. Wird die Landung auf einen späteren Tick verschoben oder fällt der Block zu lange, bleibt das Ereignis aus.

An der nächsten Spielerbarriere meldet `player_action` pro Spieler bis zu 64 abgeschlossene Aktionen in ihrer ursprünglichen Reihenfolge. Zwischen Spielern ist die Reihenfolge offen. Um eine Aktion zu verhindern, brich die ursprüngliche Interaktion ab. Ziel-IDs gelten nur vorübergehend und innerhalb der jeweiligen Welt. Beim Neuladen, bei Tod, Reisen, Verbindungsabbrüchen und erschöpftem Budget können Meldungen verloren gehen. Sorge dafür, dass wiederholte Aufrufe keine doppelten Belohnungen vergeben. Gleiche Aktionsschlüssel mit `item_triggers.Filter.Action` ab. Jedes Projektil und jeder Stapel aus einem Angelfang zählt einzeln.

- `sprint_start`, `sprint_stop`, `sneak_start`, `sneak_stop`, `swim_start`, `swim_stop`, `glide_start`, `glide_stop`, `jump`, `mount`, `dismount`
- `projectile_release`, `riptide`, `shield_block`, `shield_push`, `shield_break`, `shield_disable`
- `fishing_cast`, `fishing_empty`, `fishing_ground`, `fishing_hook_item`, `fishing_hook_entity`, `fishing_loot`, `fishing_no_loot`
- `bucket_fill`, `bucket_empty`, `bucket_capture`, `bucket_milk`, `bucket_evaporate`, `plate_press`, `fertilize`, `brush_complete`, `mending`

Mit `block_placed` bestimmst du nach erfolgreicher Platzierung den Hauptblock. Sein Zustand kann vom Gegenstand abweichen. `piston_committed` meldet zu Bewegungsbeginn parallele Arrays mit Ausgangspositionen, Zielen und Zustands-IDs. Verschiebe die Tickets gemeinsam mit `block_instances.Blocks` und schließe sie nach Prüfung des Ziels ab. Erkläre sie bei Entfernung, Entladen, Übergabe oder Lücken für ungültig. Nach einem Austausch durch einen Block mit demselben Zustand kann der Cache die Zugehörigkeit nicht mehr belegen.

Mit `BlockIdentity` speicherst du eine Seriennummer in deiner eigenen Blockentität. Verwende möglichst einen Typ ohne Synchronisierung. Prüfe nach `initialize` in einem späteren Callback das Ergebnis von `read`. Bei einem gewöhnlichen Austausch hat die neue Blockentität zunächst keine Seriennummer. Backups oder Befehle können die ursprünglichen Daten wiederherstellen. Prüfe die Zugehörigkeit daher separat.

Für dauerhaft gespeicherten Spielerfortschritt gibst du `progression.Track` einen stabilen Schlüssel und aufsteigende kumulative Schwellenwerte. Rufe `read` auf und übergib die gelesene Revision an `change`. Dieselbe Revision kannst du nur einmal verwenden. Das Guthaben lässt sich nicht überziehen. `unlocked` meldet nur erstmalige Freischaltungen. Vergib externe Belohnungen separat und verhindere Doppelvergaben bei Wiederholungen.

`"player_natural_spawning"` läuft in `RegionCtx` höchstens einmal pro Tick für jeden Spieler außerhalb des Zuschauermodus, vor der natürlichen Mob-Erzeugung und nur, wenn eine Mob-Art unter ihrer Obergrenze liegt. Setze `radius` auf eine ganze Zahl von 0 bis 8 (Standard 8). Eine Gruppe kann in einem zulässigen Chunk starten, wenn dessen Mitte horizontal weniger als `16 * radius` Blöcke von mindestens einem Teilnehmer entfernt ist. Abbruch oder null nimmt nur den Beitrag dieses Spielers für diesen Tick zurück. Gruppen können die Grenze überschreiten. Mob-Obergrenzen, Mindestabstände zu Spielern, bewohnte Zeit, besondere Spawner und Spawner-Blöcke bleiben unverändert. Lies `radius`, statt von 8 auszugehen, denn eine spätere Version kann mit einem anderen Wert beginnen. Ein Handler, der fehlschlägt oder den der Server auslässt, weil das Plugin seine Zeit verbraucht hat, lässt den Radius so, wie ihn die Handler davor gesetzt haben. Ein Spieler, dessen Verbindung gerade endet, wird nicht abgefragt und zählt mit dem Standardradius.

`"entity_construct"` wird für Schnee-, Eisen- und Kupfergolems sowie Wither ausgelöst, sobald die Schutzregeln die Änderung des Musters erlauben. Lies `entity` mit `entity_snapshot`. Zu jeder Position in `blocks` steht die Laufzeit-ID des Blockzustands am selben Index in `states`. Die Liste verläuft in jeder Spalte des Musters von oben nach unten und enthält auch die Stellen, an denen Luft sein muss. Positionen in einer anderen Region gewähren keinen zusätzlichen Zugriff. Bei Abbruch bleiben die Blöcke stehen und `"entity_spawn"` entfällt. Andernfalls kann dieses Ereignis dieselbe Entität noch ablehnen, bevor ein Block entfernt wird. Während des Ereignisses lässt sich die neue Entität nur mit `entity_snapshot` lesen. Aufrufe, die sie ändern, ihre NBT-Daten lesen oder sie in einem Quader suchen, geben `unsupported` zurück. Vervollständigt ein Aufruf einer Live-Instanz das Muster, wird das Ereignis nicht ausgelöst.

`"entity_spawn"` tritt auf, bevor eine Entität in eine Welt kommt, unabhängig vom Auslöser: ein Mob, ein fallen gelassener Gegenstand, ein Pfeil, ein Boot, ein fallender Block oder ein Blitz. `reason` ist ein [`SpawnReason`](api/types.md#spawnreason). Die Entität ist noch nicht da. Nur die Handler des Ereignisses können sie mit `entity_snapshot` lesen, `entities_in_box` findet sie nicht. Du kannst sie wie jede andere ändern. Das geschieht, sobald sie da ist. Bei einem fallenden Block, TNT, einem Golem oder einem Wither liefert `entities_in_box` `unsupported`. Reittier und Reiter lösen je ein eigenes Ereignis aus. Es tritt nicht für Spieler auf, nicht für das, was mit einem gespeicherten Chunk oder einem Spieler zurückkehrt, und nicht für das, was durch ein Portal kommt. Auch während eines Aufrufs einer [Live-Instanz](live-instance.md) und für einen Chunk, den der Aufruf eines Plugins lädt, bleibt es aus.

Seit 1.114 kannst du das optionale Feld `orb_source` mit `let source: u32? = e.get("orb_source")` lesen. Der schreibgeschützte Wert [`OrbSource`](api/types.md#orbsource) gibt an, ob eine neue Erfahrungskugel von einem Fläschchen (`bottle`), einem Handel (`trade`), der Tierzucht (`breeding`) oder einem Fang beim Angeln (`fishing`) stammt. `reason` bleibt unverändert. Bei anderen Spawns, auch bei beschworenen Kugeln und Belohnungen unbekannter Herkunft, fehlt das Feld. Ein Abbruch verhindert nur diese Kugel. Geht die Belohnung direkt in einer vorhandenen Kugel auf, löst sie kein Spawn-Ereignis aus. Spätere Versionen können weitere Quellen ergänzen und das Feld für mehr Kugeln setzen, etwa bei Toden und abgebauten Blöcken. Behandle ein fehlendes Feld oder einen unbekannten Wert als unbekannte Herkunft.

Brichst du es ab, kommt die Entität nicht. Was sie hervorgebracht hat, wird nicht erstattet. Ein Ei, ein Boot oder ein Pfeil ist verbraucht, die Eltern haben sich gepaart, ein Spawner wartet seine übliche Zeit, und ein Drop oder dessen Erfahrung geht verloren. Um Drops zu ändern, verwende `"item_drop"` sowie `drops` in `"block_break"` und `"entity_death"`. Woraus die Entität entstanden wäre, bleibt erhalten. Ein Mob, der sich gerade verwandeln wollte, bleibt, wie er ist, und beginnt von vorn zu warten. Die Blöcke eines fallenden Blocks, von TNT, eines Golems oder eines Withers bleiben stehen. `/summon` schlägt fehl. TNT mit `unstable`, das ein Spieler abbaut, ist in jedem Fall weg, ein Piglin lässt trotzdem fallen, was er trägt, und ein abgelehnter Räuber zählt als besiegt.

Seit 1.91 enthält `"entity_spawn"` bei der Verdopplung eines Shulkers das Feld `parent`. Spätere Versionen können es auch bei anderen Entitäten setzen, prüfe daher den Typ der Entität. Der neue Shulker behält den Grund `breeding`. Bei einem Abbruch bleibt der ursprüngliche Shulker am Teleportziel. Zum Lesen seiner Daten ist weiterhin Zugriff auf seine Region nötig.

`"entity_tame"`, `"entity_breed"`, `"entity_shear"` und `"entity_convert"` (1.184) fragen, bevor eine Kreatur einen Besitzer bekommt, Nachwuchs hat, durch eine Schere etwas verliert oder sich in eine andere Art verwandelt. Vanilla hat dann schon entschieden, aber noch ist nichts davon geschehen. Kein Feld lässt sich ändern. Ein Abbruch hat folgende Wirkung:

- `"entity_tame"`: ein misslungener Versuch. Das Futter ist verbraucht, und ein gerittenes Pferd wirft den Spieler ab.
- `"entity_breed"`: kein Junges, kein Ei, keine Erfahrung, kein Fortschritt. Tiere sind nicht mehr paarungsbereit und können sofort wieder gefüttert werden. Dorfbewohner verhalten sich, als wäre kein Bett frei.
- `"entity_shear"`: Kreatur und Schere bleiben, wie sie waren. Ein Werfer klickt wie bei einem Fehlschlag.
- `"entity_convert"`: Die Kreatur bleibt, wie sie ist. Eine abgelaufene Wartezeit, etwa die eines Zombies unter Wasser, beginnt wieder ganz von vorn. Ein von einem Zombie getöteter Dorfbewohner stirbt, und ein Blitz verletzt ein Schwein oder einen Dorfbewohner.

Der Vorgang entfällt auch, wenn ein Handler die Kreatur oder den anderen Elternteil entfernt oder versetzt oder die Ausrüstung ändert. Füttert oder schert ein Spieler, gilt das auch für den gehaltenen Gegenstand, den gewählten Platz der Schnellzugriffsleiste, das Menü, die Welt, den Spielmodus und die Position, und das Futter bleibt dann erhalten. Diese beiden laufen auf das Budget des Clients und gelten als abgebrochen, wenn dein Handler deshalb übersprungen wird. Das Junge oder die neue Kreatur durchläuft danach `"entity_spawn"`. Wird nur das abgebrochen, sind die Eltern so, als hätten sie das Junge bekommen. Eine Mooshroom löst `"entity_shear"` und dann `"entity_convert"` aus, bevor etwas fällt. Was Plugins selbst tun, löst keines dieser Ereignisse aus.

`"phantom_spawn"` (1.91) fragt für jedes Mitglied einer durch Schlafmangel ausgelösten Gruppe nach, bevor das erste entsteht. `player` nennt den betroffenen Spieler. Alle Mitglieder teilen sich `pos`. `index` beginnt bei null und `count` bleibt bei der ursprünglichen Gruppengröße. Ein Abbruch überspringt ein Mitglied. Steht dabei `abort_group` auf `true`, entfällt auch der Rest dieser Gruppe. Andere Spieler kommen weiter an die Reihe. Für jedes erzeugte Phantom folgt `"entity_spawn"` mit dem Grund `natural`. Antwortet ein `spawning`-Provider für `minecraft:phantom`, erzeugt er seine eigene Gruppe und `"phantom_spawn"` läuft nicht.

Auch eine Entität, die ein Handler erzeugt, löst das Ereignis aus. Was Handler beliebiger Ereignisse deswegen anfordern, wartet auf den nächsten Tick. Dieser führt höchstens 256 solcher Vorgänge pro Welt aus. Handler, die bei jedem Spawnen etwas erzeugen, halten so keinen Tick auf. Nach 16 in Folge oder bei 4.096 wartenden wird der Rest übersprungen und im Log vermerkt. Was in einem späteren Tick von selbst geschieht, zählt neu, etwa fallender Sand. Das gilt auch für das, was ein Handler von `"entity_remove"` erzeugt. Begrenze das daher selbst.

`"entity_remove"` tritt auf, sobald eine Entität endgültig verschwunden ist. `reason` ist `killed`, wenn sie getötet wurde, auch mit `/kill`, und in allen anderen Fällen `discarded`, etwa bei einem despawnten Mob, einem aufgehobenen Gegenstand oder einem Mob, der sich verwandelt hat. Das Ereignis tritt nach den Zügen der Mobs in diesem Tick auf. Nur seine Handler können die Entität noch lesen, und zwar in dem Zustand, in dem sie verschwand. Es tritt nicht für Spieler auf, nicht für das, was mit seinem Chunk oder Spieler entladen wird, und nicht für das, was durch ein Portal geht.

`"entity_heal"` läuft, bevor ein verletzter Spieler oder Mob geheilt wird. `reason` hat den Wert `eating` bei Nahrung, Sättigung und Gegenständen, die Spieler einem Mob geben, etwa einem Eisengolem einen Eisenbarren. `peaceful` steht für den Schwierigkeitsgrad Friedlich, `regen` für Regeneration und die Selbstheilung von Mobs wie Withern, Hilfsgeistern, Pferden oder glücklichen Ghasts. `magic` steht für Sofortheilung, `wither` für die Heilung durch einen tödlichen Treffer mit einem selbst abgefeuerten Witherschädel. Setze `amount` auf eine endliche Zahl von Lebenspunkten ab 0. Die maximale Gesundheit bleibt die Obergrenze. Ein Abbruch verhindert nur die Heilung. Nahrung und Getränke werden trotzdem verbraucht, natürliche Heilung kostet weiterhin Sättigung oder Nahrung. Änderungen des Handlers greifen nach dem aktuellen Schritt. Der eigene Aufruf von `entity_heal` durch ein Plugin, Spieler und Mobs mit voller Gesundheit, Rüstungsständer und die Heilung des Enderdrachen durch seine Kristalle lösen das Ereignis nicht aus. Die Aktion `heal` löst es für die anderen Plugins aus, mit `plugin` als `reason`, wenn das Plugin keinen angibt.

Seit 1.111 liest du mit `e.get<u32>("source")` den Wert von `HealSource` aus. Du kannst ihn nicht ändern. Bei `reason` gleich `regen` unterscheidet er zwischen dem Effekt Regeneration (`regeneration`), der Selbstheilung eines Mobs (`passive`) und dem Erscheinen eines Withers (`wither_spawn`). Bei `eating` bedeutet `food`, dass der Spieler selbst Lebenspunkte erhält, und `interaction`, dass er einen Mob füttert oder repariert. Auf älteren Hosts fehlt `source`. Spätere Versionen können weitere ergänzen. Richte dich bei unbekannten Werten nach `reason`.

`"entity_land"` läuft bei positiver Fallstrecke einmal vor der Reaktion des Blocks, auch bei eigenen Blöcken. `distance` ändert die Fallstrecke für den Schaden und die Reaktion des Blocks. Bei null darf der Block weiterhin reagieren. Abbrechen verhindert Reaktion und Schaden. Landung, Bewegung, Staub und Bodenvibration bleiben erhalten. Ein Reiter, der nur den Schaden teilt, löst kein weiteres Ereignis aus. Andere Änderungen, die der Handler anfordert, gelten erst nach der Landung. Brich das Ereignis ab, um die Reaktion zu verhindern. Der Handler kann das NBT eines Mobs nicht lesen: `entity_nbt_read` gibt `unsupported` zurück. Ohne Entitätsfilter erhält er alle lebenden Typen. Jeder Mob-Typ, den er erhält, hält Mobs auf dem Hauptthread des Servers. Gib daher nur die Typen an, die du brauchst. Ein Filter nur mit Spielern kostet die Mobs nichts.

`"mob_block_contact"` wird ausgelöst, bevor ein Vanilla-Block auf einen Mob wirkt, auch wenn der Mob immun ist. Das gilt für Feuer, brennende Lagerfeuer, Kakteen, Kessel mit Inhalt, Spinnennetze, Pulverschnee, Honigblöcke, Blasensäulen, Süßbeerensträucher, Witherrosen und Augenblüten. In späteren Versionen können weitere Blöcke hinzukommen.

Der Server löst das Ereignis für jeden Block einzeln aus. Tötet der erste Kaktus den Mob, wird für den nächsten Kaktus kein Ereignis mehr ausgelöst. Brich das Ereignis ab, um die Wirkung dieses Blocks für diesen Durchgang zu überspringen. Berührt ein Schwein zwei Feuer und du verhinderst die Wirkung des einen, kann das andere es noch verbrennen. Ein Kolben kann es im selben Tick erneut durch denselben Block schieben.

Überspringt der Server einen Handler, weil das Plugin sein Budget aufgebraucht hat, wirkt der Block weiterhin, sofern kein anderer Handler das Ereignis abbricht. Flüssigkeiten, das Zurücksetzen der Fallstrecke, Landungen, Signale und Portale folgen ihren eigenen Regeln.

`filter` wählt den Mob aus. Nur passende Mob-Typen brauchen für dieses Ereignis den Hauptthread des Servers. Schon ein einziges Abonnement ohne Filter hält alle Mobs auf dem Hauptthread des Servers. Lies die Momentaufnahme mit `entity_snapshot`. Während des Zugs gibt `entity_nbt_read` den Wert `unsupported` zurück. Andere Änderungen warten bis zum Ende des Zugs.

`"projectile_hit"` tritt vor der Trefferwirkung auf, wenn ein Pfeil, Dreizack, geworfener Gegenstand, Feuerball, eine Windkugel, ein Shulker-Geschoss, Lamaspucke, ein Angelhaken oder eine Feuerwerksrakete eine Entität oder einen Block trifft. `entity` bezeichnet die getroffene Entität, auch einen Spieler. Beim Enderdrachen ist es unabhängig vom getroffenen Körperteil der Drache selbst. Bei Blocktreffern steht die Position in `pos`. Brichst du einen Entitätstreffer ab, fliegt das Projektil weiter und kann diese Entität nicht mehr treffen. Bei einem abgebrochenen Blocktreffer bleibt der Block unberührt. Geworfene Gegenstände, Feuerbälle, Shulker-Geschosse und Spucke verschwinden wirkungslos. Pfeile, Dreizacke und Haken bleiben dort stehen, Raketen fliegen weiter. Bricht ein für Paper gemachtes Plugin ab, etwa ein konvertiertes, bleibt nur der Block unberührt, und das Projektil wirkt wie immer. Trifft ein Pfeil mehrere Entitäten, tritt das Ereignis für jede einzeln auf. Bei einem aufliegenden Haken oder einer gegen einen Block gedrückten Rakete tritt es jeden Tick auf. Die Weltgrenze löst es nicht aus. Weltänderungen des Handlers greifen nach dem Treffer. Was ein für Paper gemachtes Plugin dort mit Entitäten und Spielern macht, geschieht vor dem Treffer. Eine Entität, die es entfernt, nimmt also keinen Schaden. Was es mit dem Projektil macht, greift erst danach.

`"dragon_cloud"` (1.133) Der Atem eines Drachen oder ein Drachenfeuerball erzeugt gleich eine Wolke. Abbrechen verhindert die Wolke und bei einem Feuerball auch den Partikeleffekt beim Aufprall. Das nachfolgende `entity_spawn` kann die Wolke noch ablehnen. Lies den Mittelpunkt von `entity` mit `entity_snapshot` in der Region der Wolke aus. Ist `cause` gleich `breath`, bezeichnet `source` den sitzenden Drachen. Bei `fireball` kannst du `source` mit `projectile` aus `"projectile_hit"` abgleichen. Der Treffer ist bereits erfolgt und der Feuerball kann schon verschwunden sein. Ein Abbruch lässt den Treffer und das Entfernen des Feuerballs unverändert.

Nur ein Feuerball meldet `targets`. Die Liste enthält bis zu 1024 Kandidaten für den Mittelpunkt in Suchreihenfolge und kann leer sein. Der erste Kandidat in weniger als vier Blöcken Entfernung bestimmt den Mittelpunkt, auch wenn `more` eine gekürzte Liste anzeigt. Die Handles gewähren keinen Zugriff auf andere Regionen. Die Wolke wendet ihre Effekte erst später an.

`"projectile_enter_liquid"` meldet, dass eines der Projektile von `"projectile_hit"` in Wasser oder Lava eingetreten ist. Gleiche `projectile` mit `"projectile_fired"` ab, um den verwendeten Gegenstand zu finden. Es kommt vor einem Treffer am Ende derselben Bewegung. Nur Angelhaken und Lamaspucke treffen zuerst. Ein schwimmender Haken löst es nicht erneut aus, ebenso wenig ein Projektil, das nur dem folgt, woran es hängt. Für ein Projektil, das schon weg ist, wird nichts gemeldet, etwa für eine Rakete, die im selben Tick explodiert ist. Weltänderungen des Handlers greifen nach dem Treffer. Haben Plugins in diesem Tick keine Zeit mehr, entfällt der Aufruf.

`"fishing_hook_state"` läuft in der Region des Hakens unmittelbar vor dem Zustandswechsel. Ordne `hook` dem Feld `projectile` von `"projectile_fired"` zu. Lies `before` und `after` als `FishingHookState`. Ein fliegender Haken (`flying`) wechselt zu `hooked`, wenn er an einer Entität hängen bleibt, oder zu `bobbing`, wenn er das Wasser erreicht. Löst er sich von der Entität, fliegt er wieder. `player` ist nur vorhanden, solange der Spieler mit der Angel in dieser Welt ist. Auswerfen, Einholen und weiteres Schwimmen lösen keine Meldung aus. Alle Felder sind schreibgeschützt. Der Wechsel lässt sich nicht abbrechen. Haben Plugins in diesem Tick keine Zeit mehr, entfällt der Aufruf, und der Wechsel wird nicht noch einmal gemeldet.

`"fishing_hook_progress"` meldet eine Änderung, solange `hook` im Wasser schwimmt. Lies `phase` als `FishingHookProgress`. Bei `lured` nähert sich ein Fisch, bei `bite` kann der Angler ihn einholen und bei `missed` ist er entkommen. `ticks` ist der neue Zähler, 20 bis 80 bei `lured`, 20 bis 40 bei `bite` und null bei `missed`. Regen und Überdachung können die Annäherung beschleunigen oder verlangsamen. Außerhalb des Wassers halten die Zähler an. Die Region des Hakens erhält pro Änderung eine schreibgeschützte Meldung. `player` ist nur enthalten, wenn der Angler noch in dieser Welt ist. Beim Einholen oder Entfernen des Hakens wird kein `missed` gemeldet. Spätere Versionen können Phasen ergänzen. Ignoriere daher Werte, die du nicht kennst.

`"thrown_egg_hatch"` (API 1.127) wird einmal ausgelöst, nachdem ein geworfenes Ei aufgetroffen ist, auch bei einem Ei aus einem Werfer oder wenn null ausgelost wurde. Bei einem abgebrochenen Treffer, oder wenn ein Block das Ei aufnimmt, entfällt es. Eier, die als Block schlüpfen, etwa von Schildkröten und Schnüfflern, gehören nicht dazu. `entity_snapshot` für `projectile` liefert das Ei beim Aufprall. `shooter` kann fehlen. `rolled` ist die ausgeloste Anzahl Hühner von 0 bis 4. Mit `world_write` kannst du `count` auf 0 bis 4 setzen, auch wenn null ausgelost wurde, und `kind` auf einen dort beschwörbaren Mob-Typ. Die Mobs sind Babys, wenn ihr Typ ein Alter hat. Ein Abbruch verhindert das gesamte Schlüpfen. Jeder Mob braucht weiterhin Platz und durchläuft `"entity_spawn"` mit `SPAWN_REASON_OTHER` als `reason`.

Brich `"projectile_prepare"` ab, um die gesamte Salve zu stoppen, bevor der Spieler Munition oder Haltbarkeit verbraucht. Überspringt der Server eine abonnierte Prüfung, verweigert er die Benutzung ebenfalls. Bei einer Armbrust ist `phase` vor der Munitionsentnahme `load` und vor dem Schuss `launch`. Alle anderen Geschosse verwenden `launch`. Brichst du `launch` ab, bleibt die Armbrust geladen. Nur Bögen melden mit `power` die Schussstärke von 0,1 bis 1. Ein Enderauge fragt vor der Suche nach einer Festung, auch wenn die Suche erfolglos bleibt. Beim Einholen der Angel und bei Sog entfällt das Ereignis.

`"projectile_fired"` meldet jedes von der Welt angenommene Geschoss vor den Verzauberungen beim Spawn. Vergleiche `projectile` in `"projectile_hit"`. Beide Ereignisse gelten nur für Spieleraktionen, auch für geworfene Dreizacke, von Hand gestartete Raketen und Enderaugen.

Alle Geschosse einer Salve tragen dieselbe positive Nummer `shot` für die aktuelle Verbindung des Spielers. `index` beginnt bei 0, auch bei einem Einzelschuss. Abgebrochene oder abgelehnte Geschosse hinterlassen Lücken. Ist das Budget des Spielers erschöpft oder das Ereignis zu groß, kann die Meldung ausbleiben. Zähle damit keine Munition.

Beide Ereignisse liefern die verwendete `hand` und den vollständigen Stapel `item` vor der Benutzung, einschließlich eigener Daten und der gesamten Armbrustladung. Bei einem Wurf ist das der Gegenstand in der Hand. Falls vorhanden, ist `ammo` der ausgewählte Stapel vor der Entnahme, das erste geladene Geschoss vor dem Abfeuern einer Armbrust oder der tatsächlich abgefeuerte Pfeil bzw. die Rakete. Verwende `Filter.Weapon` für den gehaltenen Gegenstand und `Filter.Stack` für die separate Munition. In beiden Rückrufen liefert `inventory_set` für den Spieler `STATUS_CONFLICT`. Das gilt auch für Dienste und eigene Ereignisse, die einer der beiden Handler aufruft.

`"projectile_launch"` tritt auf, bevor ein Spieler einen Pfeil, eine Armbrustrakete, einen Wurftrank, eine Enderperle, einen Schneeball, eine Eiskugel, ein Ei, ein Erfahrungsfläschchen, eine Windkugel oder einen Angelhaken abschießt oder wirft. Du kannst jeden Schuss einzeln abbrechen. Dann spawnt das Projektil nicht, und Verzauberungen, die beim Spawnen wirken, entfallen. Der Gegenstand gilt trotzdem als benutzt, samt Verbrauch und Abnutzung der Waffe. Bei Bogen und Armbrust kommt `"entity_shoot"` zuerst. Brichst du dieses Ereignis ab, fliegt das Projektil nicht und die Waffe nutzt sich nicht ab. Danach folgen weder `"projectile_launch"` noch `"projectile_fired"`.

Beim Auswerfen einer Angel gibt `fishing_max_distance` an, wie weit sich der Haken höchstens vom Angler entfernen darf, in Blöcken. Der Anfangswert ist 32. Ein Handler kann ihn nur beim Auswerfen ändern, auf einen Wert über 0 und bis 512, und ihn nicht löschen. An der Grenze bleibt der Haken an der Leine. Der nächste Tick oder das Einholen prüft den Abstand erneut. Clients zeigen einen Haken nur bis etwa 64 Blöcke vom Spieler entfernt, und die Leine endet, wenn der Chunk des Hakens entladen wird. Für eine längere Leine muss dieser Chunk geladen bleiben.

`shooter` ist das Entitäts-Handle des Spielers. Für das Handle `projectile` gibt es keine Momentaufnahme, bis die Entität in die Welt kommt. Bei einem Angelhaken fehlt `item`. Ändern lässt sich `velocity`, in Blöcken pro Tick und mit Komponenten von -10 bis 10, und seit API 1.78 auch `fishing_max_distance`. Geworfene Dreizacke, Enderaugen, Schüsse von Mobs, Werfer, von Hand gezündete Raketen, Beschwörungen, Übertragungen und das Laden lösen das Ereignis nicht aus.

Es gelten die üblichen Client-Budgets. Ist ein Budget aufgebraucht und wird ein Handler übersprungen, der den Schuss abbrechen könnte, kann der Server den Abschuss verhindern. Der Gegenstand gilt trotzdem als benutzt. Während dieses Ereignisses liefert `inventory_set` für das Inventar des betroffenen Spielers `STATUS_CONFLICT`. Plane Änderungen am Inventar für die Zeit nach der Aktion ein.

`"portal_use"` läuft einmal, bevor ein Spieler oder eine andere Entität ein Netherportal, Endportal oder Endtransitportal durchquert oder ein Zuschauer darauf klickt. Der Ausgang ist dann noch nicht gebaut. Bei einem Abbruch entstehen weder ein neues Portal noch eine Endplattform oder ein Ausgang für das Endtransitportal. Ein Spieler, der hineingelaufen ist, muss nach einem Abbruch das Portal verlassen und vor dem nächsten Versuch 10 Ticks warten. Andere Entitäten müssen 300 Ticks außerhalb bleiben. Für Boote, Loren und von Spielern gerittene Mobs gelten 10 Ticks, für Projektile 2. Passagiere reisen ohne eigenes Ereignis mit, auch Spieler. Um einen Spieler umzuleiten, brich das Ereignis ab und rufe `player_teleport` auf. Damit endet die Portalreise. Bei anderen Entitäten brichst du ab und rufst `entity_teleport` auf. Brauchst du den genauen Ausgang, verwende `"player_teleport"` mit der Ursache `portal`. Der Abspann und Reisen, die die Spielregel `allow_entering_nether_using_portals` verhindert, lösen das Ereignis nicht aus.

Ein Handler kann auch `to` und `at` ändern, wenn ein Spieler oder eine andere Entität durch ein Netherportal geht oder ein Spieler durch ein Endportal. Ein Netherportal sucht dann dort nach einem Ausgang, und ein Endportal bringt den Spieler an genau diese Stelle. Überall sonst liefert die Änderung `denied`. Eine Entität, die kein Spieler ist, lässt sich nicht innerhalb der Welt führen, in der sie ist, und bleibt dann, wo sie ist.

Seit API 1.115 ist `entry` (eine `BlockPos`) der Portalblock in `from`, der die Reise ausgelöst hat. Bei Zuschauern ist es der angeklickte Block.

Seit API 1.125 hat eine Reise durch ein Endtransitportal drei weitere Felder. `gateway_exact` sagt, ob das Portal direkt zum gespeicherten Zielblock führt, und `gateway_link` ist dieser Block, falls es einen gibt. Ohne `gateway_exact` kann der Reisende auch in dessen Nähe landen. Mit `world_write` kannst du `gateway_destination` auf die genauen Koordinaten in derselben Welt setzen, an denen diese Reise enden soll. Der Server sucht oder baut dann keinen Ausgang und lässt die Verknüpfung unverändert. Der Ort muss in derselben Region wie die Reise liegen, sonst gibt der Aufruf `out_of_region` zurück, und in einem mit seinen Entitäten geladenen Chunk, sonst `not_found`. Für einen weiter entfernten Ort brich ab und rufe `player_teleport` oder `entity_teleport` auf. Lösche das Feld für den üblichen Landeplatz. Ein Abbruch hat weiterhin Vorrang, und für Spieler folgt wie gewohnt `player_teleport`.

Seit API 1.164 wird `"portal_exit"` einmal für die Entität ausgelöst, die ein Netherportal, Endportal oder Endtransitportal durchquert. Das geschieht nach `"portal_use"` und etwaigen Änderungen in `"player_teleport"`, sobald der Server Landepunkt und Geschwindigkeit berechnet hat und bevor er sie anwendet. Die Reise kann noch scheitern. Mitfahrer, folgende Entitäten und zuschauende Spieler lösen kein eigenes Ereignis aus. Auch bei Befehlen und der späteren Teleportation des Besitzers einer Enderperle bleibt es aus.

`entity` ist die reisende Entität in `from`. Der Filter wählt diese Entität aus. Alles außer Spielern liest du mit `entity_snapshot`. Die NBT-Daten sind hier nicht lesbar, und auf dem Weg in eine andere Welt liefern die übrigen Aufrufe `stale_handle`. Um die Entität selbst zu lesen oder zu ändern, nimm `portal_use`. Ihre Mitfahrer sind noch in `from`. `portal` behält den ursprünglichen Weg bei (`nether`, `end` oder `gateway`). `to` und `destination` geben die endgültige Zielwelt und die Koordinaten an. `before` ist die Bewegung, die in die Berechnung eingeht. Bei Spielern nimmt der Server die letzte ihm bekannte Bewegung, bei Fahrzeugen mitunter die des Fahrers. Sie kann von der gespeicherten Geschwindigkeit abweichen. `proposed` ist die übliche absolute Geschwindigkeit nach einer Drehung oder einem Zurücksetzen. Sie kann außerhalb dessen liegen, was `velocity` annimmt.

Mit `world_write` kannst du `velocity` für diese Reise in Blöcken pro Tick setzen. Jede Komponente muss endlich sein und zwischen -10 und 10 liegen, beide Grenzen eingeschlossen. Das Feld fehlt anfangs. Auch wenn du den Wert von `proposed` einträgst, gilt die Geschwindigkeit als absolut. Entfernst du das Feld, behalten Server und Client die übliche Bewegung samt relativen Flags bei. Das Ereignis lässt sich nicht abbrechen. Brich `portal_use` ab, um die Reise vor dem Bau des Ausgangs zu stoppen. Die Geschwindigkeit gilt nur beim Übergang. Entitäten, die stillstehen müssen, bleiben daran gebunden. Danach kann die Physik die Geschwindigkeit ändern.

Treffer, Schaden, Heilung und Reisen von Entitäten verarbeitet der Serverthread nacheinander. Innerhalb einer Region gilt die Tickreihenfolge der Entitäten. Verlass dich zwischen Regionen auf keine feste Reihenfolge.

Handler für `"entity_damage"` und `"entity_heal"` laufen mitten im Tick und können ihn verlängern. Während der Verarbeitung eines Mobs sehen sie die Spieler im Zustand zu Tickbeginn. Spielerinventare, Spieler-NBT und andere Entitäten derselben Welt sehen sie im aktuellen Zustand. Im Spieler-NBT fehlen Reittiere, Fahrzeuge und Enderperlen. Von den Mobs können sie nur das NBT des gerade verarbeiteten Mobs lesen. Änderungen greifen nach dessen Verarbeitung. Bis dahin sehen andere Handler Änderungen am Spielerinventar bereits, im NBT aber noch nicht. Was ein Handler dem getroffenen Spieler gibt, steht ihm für den restlichen Treffer zur Verfügung. Ein Totem, das du ihm in die Hand legst, rettet ihn also.

`"entity_effect_tick"` wird ausgelöst, kurz bevor ein aktiver Effekt auf einen Spieler, einen Mob oder einen Rüstungsständer wirkt, auch wenn die Wirkung nichts ändert, etwa eine Heilung bei voller Gesundheit. `regeneration`, `poison` und `wither` wirken in ihren Abständen. `hunger`, `absorption`, `bad_omen` und `freezing` wirken jeden Tick, `raid_omen` einmal, wenn noch ein Tick übrig ist. `instant_health`, `instant_damage` und `saturation` wirken jeden Tick, solange sie aktiv sind. Andere Effekte lösen das Ereignis nie aus, ebenso wenig die sofortige Dosis eines Tranks. Brich das Ereignis ab, um die Wirkung zu verhindern. Die Zeit läuft weiter, sodass der Effekt enden oder ein schwächerer wieder zum Vorschein kommen kann. Ohne die Wirkung bleibt `absorption` bestehen, auch wenn die Herzen aufgebraucht sind, `bad_omen` wird nicht zu `raid_omen`, und `raid_omen` endet ohne Überfall. `duration` gibt die verbleibenden Ticks vor der Wirkung an, bei unbegrenzter Dauer -1. `player` ist nur bei Spielern vorhanden. Andere Änderungen, die der Handler anfordert, gelten erst nach der Wirkung. Im Zug eines Mobs lesen Handler die Spieler so, wie sie zu Beginn des Ticks waren. Der Handler kann das NBT eines Rüstungsständers nicht lesen: `entity_nbt_read` gibt `unsupported` zurück. Halte die Handler kurz. Ohne Entitätsfilter erhält er alle lebenden Typen. Jeder Mob-Typ, den er erhält, hält Mobs auf dem Hauptthread des Servers. Gib daher nur die Typen an, die du brauchst. Ein Filter nur mit Spielern kostet die Mobs nichts.

`"effect_apply"` läuft einmal pro Effekt und Ziel bei verbrauchten Gegenständen, Wurftränken, Effektwolken einschließlich Verweiltränken und bei Treffern von Effektpfeilen auf Spieler oder Mobs. `cause` hat den Wert `drink`, `consume`, `splash`, `cloud` oder `arrow`. An `potion` unterscheidest du `minecraft:swiftness`, `minecraft:long_swiftness` und `minecraft:strong_swiftness`, obwohl alle Schnelligkeit verleihen. Eigene Mischungen können ohne Basistrank auskommen. Bei `cloud` bezeichnet `cloud_uuid` die Wolke und `source_uuid` ihren Besitzer, sofern bekannt. Soll ein Bonus nur einmal pro Wolke gelten, erfasse Wolke, Ziel und Effekt gemeinsam. Zwei Wolken können denselben Besitzer haben.

`"player_effect_removed"` tritt auf, wenn die letzte Stufe eines Spielereffekts abläuft, ein Befehl ihn löscht oder ein Gegenstand ihn entfernt. Das Ereignis folgt an der nächsten Plugin-Barriere in Paketreihenfolge und ist nicht abbrechbar. Rückt eine verborgene Stufe nach, bleibt der Effekt aktiv. Stilles Zurücksetzen beim Tod und Verbindungsabbrüche lösen keine Entfernungsmeldung aus. Könnte derselbe Effekttyp inzwischen erneut aktiv sein, prüfe `active_again`, bevor du einen Timer stoppst.

`"player_effect_end"` meldet dasselbe mit dem, was vom Effekt übrig war, und dem Grund seines Verschwindens, dazu Effekte, die mit dem Tod eines Spielers enden.

Mit `"player_effect_give"` schützt du Spieler vor den Effekten eines Leuchtfeuers, eines Befehls oder eines Mobs. Ein Leuchtfeuer und ein Aquisator geben ihre immer wieder allen in Reichweite und ein Schildkrötenpanzer als Helm in jedem Tick. Halte den Handler also kurz. Mit `"player_effect_expire"` behältst du einen abgelaufenen Effekt bei. Bei Mobs und Rüstungsständern kommt `"mob_effect_give"`, bevor ein Befehl ihnen einen Effekt gibt, und `"mob_effect_end"`, bevor einer abläuft oder ein Befehl ihn nimmt, und wenn sie mit ihm sterben.

Berechne bei `"player_equipment_changed"` die Boni aus `after` neu, auch bei Momentaufnahmen mit `initial`. Fehlende Slots sind leer. Ist `unavailable` wahr, verwirf die zwischengespeicherten Boni und warte auf eine neue Momentaufnahme. Mit `world_write` rufst du im selben Callback `ctx.player_equipment_effects(player, revision, rows)` auf. Für einen passenden Helm in `head` kodierst du `{"minecraft:night_vision":0}` als NBT-Compound. Sende alle gewünschten Effekte zusammen, höchstens acht unterstützte Effekte, oder zum Löschen ein leeres Compound. Gewöhnliche Effekte desselben Typs haben Vorrang.

Mit `calcite.item_stats` addierst du pro Wert Beiträge aus bis zu 64 Quellen. Gib jedem Slot und jedem Setbonus einen eigenen Schlüssel. Das zugehörige Verhalten implementierst du im Plugin. Die Werte erzeugen keine Vanilla-Attribute. Für einzelne Aktionen liefert `calcite.item_triggers.first_trigger` den Index der ersten passenden Regel eines Ereignisses. Die Funktion führt keine Aktion aus und fasst keine Ereignisse zusammen.

Für die Bonusstufen eines Rüstungssets verwendest du `calcite.equipment.set_count` mit unterschiedlichen Slots. Kombiniere Boni mit `Bonuses.offer` und übermittle sie einmal mit `apply`. Nach einem übersprungenen Callback kann erneut eine erste Momentaufnahme eintreffen. Stelle daraus den Zustand wieder her, ohne Belohnungen zu vergeben. Die Spieler- und Slotdaten dieses Callbacks dienen nur Entscheidungen zur Ausrüstung. Plane unabhängige Mob-Abfragen separat ein. Für gemeinsame Ladungen verwaltest du pro Spieler in dessen Region eine Instanz von `calcite.item_cooldowns.Cooldowns`. Jede Tabelle fasst 64 Gruppen mit laufender Abklingzeit. Verwirf sie beim Abmelden oder beim Zurücksetzen der Uhr.

`drink` kennzeichnet Effekte aus `minecraft:potion_contents`. `consume` kennzeichnet Einträge vom Typ `minecraft:apply_effects` in `minecraft:consumable.on_consume_effects`, nachdem die Wahrscheinlichkeitsprüfung der Gruppe erfolgreich war. Ein Gegenstand kann beides auslösen. Brichst du einen Effekt ab, bleiben die übrigen Effekte der Gruppe unverändert. Totemeffekte werden separat behandelt. `consume` gilt auch für seltsame Suppen und ominöse Flaschen. Der Gegenstand wird auch bei einem Abbruch verbraucht.

`flags` verwendet dieselben Bits wie `entity_add_effect`. 1 steht für einen Umgebungseffekt, 2 für Partikel und 4 für das Symbol. Bei Soforteffekten ist das Feld schreibgeschützt.

Bevor du die Wirkungsdauer verlängerst, lies `current_duration`, `current_amplifier` und `current_flags` aus. Die drei schreibgeschützten Felder beschreiben den aktiven Effekt desselben Typs ohne verborgene Stufen. Hat das Ziel keinen solchen Effekt, fehlen alle drei. Eine Dauer von −1 bedeutet unbegrenzte Wirkung. Alle Effekte desselben Effektpfeils sehen denselben Ausgangszustand.

Setze `duration` nach der Skalierung durch Vanilla auf eine positive Tickzahl oder auf `-1` für unbegrenzte Dauer. Bei Effekten mit `instant` kannst du nur `amplifier` ändern. Ein Veto verhindert nur diese einzelne Anwendung. Flasche, Wolke und andere Ziele behandelt Vanilla wie gewohnt. Um das Trinken ganz zu verhindern, brich zuerst `"item_consumed"` ab. Die üblichen Regeln für das Zusammenführen von Effekten und für Immunität gelten weiterhin. Bei Pfeilen bleiben Trefferschaden und Rückstoß erhalten. Befehle und Spektralpfeile lösen das Ereignis nicht aus.

### Welt {#world}

| Ereignis | Abbrechbar | Felder |
| --- | --- | --- |
| `"chunk_load"` | Nein | `world`, `chunk`, `generated`, `x`?, `z`? |
| `"chunk_unload"` | Nein | `world`, `chunk`, `x`?, `z`? |
| `"terrain_result"` | Nein | `request`, `world`, `chunks` |
| `"structure_placed"` | Nein | `world`, `structure`, `pos`, `min`, `max`, `piece_count` |
| `"brew_start"` | Nein | `world`, `pos`, `ingredient`, `bottles`, `recipes`, `ticks`* |
| `"brew"` | Ja | `world`, `pos`, `ingredient`, `bottles`, `recipes`, `results`*, `ticks`, `fuel` |
| `"item_move"` | Ja | `world`, `from`, `to`, `item`*, `pushes` |
| `"hopper_transfer"` | Nein | `world`, `pos`, `from`, `to`, `pushes`, `blocked`* |
| `"hopper_search"` | Nein | `world`, `pos`, `pushes`, `search`, `found`* |
| `"hopper_pickup"` | Ja | `world`, `pos`, `minecart`?, `entity`, `item` |
| `"furnace_burn"` | Ja | `world`, `pos`, `item`, `burn_time`*, `consume`* |
| `"furnace_start"` | Nein | `world`, `pos`, `item`, `recipe`, `ticks`* |
| `"furnace_smelt"` | Ja | `world`, `pos`, `item`, `result`*, `recipe` |
| `"furnace_extract"` | Nein | `player`, `world`, `pos`, `recipe`, `item`, `amount`, `xp`* |
| `"brew_fuel"` | Ja | `world`, `pos`, `item`, `power`*, `consume`* |
| `"brew_mix"` | Nein | `world`, `pos`, `mix`, `ingredient`, `item`?, `takes`* |
| `"compost"` | Ja | `world`, `pos`, `item`, `player`?, `levels`* |
| `"block_form"` | Ja | `world`, `pos`, `state`, `result`* |
| `"block_physics"` | Ja | `world`, `pos`, `state`, `source` |
| `"block_ignite"` | Ja | `world`, `pos`, `state`*, `was`, `cause`, `source`, `actor`?, `from`?, `item`? |
| `"block_burn"` | Ja | `world`, `pos`, `was`, `cause`, `source`, `actor`?, `from`? |
| `"block_spread"` | Ja | `world`, `pos`, `state`*, `was`, `cause`, `source`, `actor`?, `from`? |
| `"block_formed"` | Ja | `world`, `pos`, `state`*, `was`, `cause`, `source`, `actor`?, `from`? |
| `"block_fade"` | Ja | `world`, `pos`, `state`*, `was`, `cause`, `source`, `actor`?, `from`? |
| `"block_grow"` | Ja | `world`, `pos`, `state`*, `was`, `cause`, `source`, `actor`?, `from`? |
| `"fluid_flow"` | Ja | `world`, `pos`, `was`, `cause`, `source`, `actor`?, `from`? |
| `"structure_grow"` | Ja | `world`, `pos`, `feature`, `meal`, `states`*, `source`, `actor`? |
| `"block_dispense"` | Ja | `world`, `pos`, `item`*, `slot`, `count`, `behavior`, `to`, `dropper`, `velocity`*?, `wearer`? |
| `"sign_change"` | Ja | `player`, `world`, `pos`, `front`, `lines`* |
| `"portal_create"` | Ja | `world`, `pos`, `reason`, `states`*, `source`, `actor`? |
| `"sponge_absorb"` | Ja | `world`, `pos`, `states`*, `source`, `actor`? |
| `"cauldron_change"` | Ja | `world`, `pos`, `was`, `state`*, `reason`, `source`, `actor`? |
| `"tnt_prime"` | Ja | `world`, `pos`, `reason`, `source`, `actor`?, `from`?, `direct`?, `gone`? |
| `"redstone_change"` | Nein | `world`, `pos`, `old_power`, `new_power`* |
| `"redstone_switch"` | Nein | `world`, `pos`, `old_power`, `new_power`* |
| `"piston_move"` | Ja | `world`, `pos`, `extending`, `blocks`, `destroyed`, `affected` |
| `"weather_change"` | Ja | `world`, `raining`*, `thundering`*, `was_raining`?, `was_thundering`?, `cause`? |
| `"chunk_view"` | Nein | `player`, `world`, `sent`, `chunks` |
| `"game_event"` | Ja | `world`, `pos`, `at`, `event`, `radius`*, `actor`? |
| `"rule_change"` | Ja | `world`, `rule`, `was`, `value`*, `reason`, `actor`? |
| `"time_skip"` | Ja | `world`, `clock`, `reason`, `time`, `amount`* |
| `"raid_change"` | Ja | `world`, `what`, `raid`, `reason`, `actor`?, `raiders`?, `leader`?, `winners`? |
| `"border_change"` | Ja | `world`, `what`, `was`, `size`*, `ticks`*, `from`, `to`* |
| `"structure_locate"` | Ja | `world`, `from`, `structures`*, `radius`*, `found`*? |
| `"difficulty_change"` | Nein | `world`, `difficulty`, `reason`, `actor`? |
| `"world_load"` | Nein | `world`, `name`, `plugin` |
| `"world_unload"` | Nein | `world`, `name`, `plugin` |
| `"terrain_wanted"` | Nein | `plugin` |
| `"chunk_entities"` | Nein | `world`, `x`, `z`, `loaded`, `entities` |
| `"fluid_change"` | Ja | `world`, `pos`, `was`, `state`*, `cause`, `source`, `actor`? |
| `"map_ready"` | Nein | `map` |
| `"map_wanted"` | Nein | `player`, `map`, `whole`, `due` |
| `"loot_generate"` | Ja | `world`, `pos`, `at`, `table`, `items`*, `luck`, `entity`?, `source`, `actor`? |
| `"crafter_craft"` | Ja | `world`, `pos`, `recipe`, `result`* |
| `"block_cook"` | Ja | `world`, `pos`, `what`, `item`, `result`*?, `recipe`, `slot`, `ticks`*, `total`*, `source`, `actor`? |
| `"block_destroy"` | Ja | `world`, `pos`, `was`, `state`, `effect`*, `drops`*, `source`, `actor`? |
| `"block_ring"` | Ja | `world`, `pos`, `what`, `instrument`*?, `note`*?, `side`?, `entities`*?, `source`, `actor`? |
| `"beacon_effect"` | Ja | `world`, `pos`, `player`, `effect`*, `primary` |
| `"anvil_damage"` | Ja | `world`, `pos`, `player`, `was`, `state`* |
| `"target_hit"` | Ja | `world`, `pos`, `entity`, `side`, `signal`* |
| `"vault_change"` | Ja | `world`, `pos`, `what`, `was`, `state`, `item`*?, `actor`? |
| `"block_loot"` | Ja | `world`, `pos`, `table`, `items`*, `actor`? |
| `"block_hears"` | Nein | `world`, `pos`, `event`, `hears`*, `actor`? |
| `"lock_check"` | Nein | `world`, `pos`, `player`, `item`*?, `result`*, `message`*?, `sound`* |
| `"egg_form"` | Ja | `world`, `pos`, `was`, `state`* |
| `"block_break_block"` | Nein | `world`, `pos`, `state`, `from`, `items`* |
| `"block_act"` | Ja | `world`, `pos`, `what`, `effect`*?, `from`?, `charge`*? |
| `"block_can_build"` | Nein | `player`, `pos`, `state`, `hand`, `allowed`* |
| `"block_crack"` | Nein | `world`, `pos`, `stage`, `player`?, `entity`? |
| `"spawn_change"` | Nein | `world`, `was_world`, `was`, `was_yaw`, `was_pitch` |
| `"block_shear"` | Ja | `player`, `pos`, `item`, `hand`, `items`* |
| `"dispenser_shear"` | Ja | `entity`, `world`, `pos`, `item`, `items`* |
| `"block_uncover"` | Ja | `player`, `pos`, `state`, `item`*, `item_data`*? |
| `"beacon_change"` | Ja | `player`, `pos`, `primary`*, `secondary`*, `consume`* |
| `"world_state_change"` | Nein | `world`, `what`, `cause`, `before`, `after` |
| `"game_rule_change"` | Nein | `rule`, `cause`, `before`, `after`, `world`? |

Nur die Plugininstanz, die [`terrain_request_batch`](worlds-and-blocks.md#looking-at-a-place-before-a-teleport) aufgerufen hat, erhält `"terrain_result"` in einem späteren globalen Aufruf. Verwende `TerrainResult.read(e)` aus `calcite.terrain`. Vergleiche `request` mit der gespeicherten Nummer. Das Handle `world` kann bereits ungültig sein. Jeder `TerrainReport` in `chunks` enthält `x`, `z`, den Server-Tick `tick` der Prüfung und den `status`. Die Reihenfolge der Anfrage und doppelte Einträge bleiben erhalten. `tick` ist dieselbe Zeit wie `ctx.server_tick()`.

Bei `ready` (`TerrainStatus.Ready`) war das Gelände in diesem Tick verfügbar. Bei `expired` (`TerrainStatus.Expired`) ist die Wartezeit abgelaufen. Bei `closed` (`TerrainStatus.Closed`) wurde die Welt geschlossen. Auch wenn alle Zeilen `ready` melden, können die Chunks zu unterschiedlichen Zeiten bereit gewesen sein. Prüfe das vor dem Zugriff erneut. Die Meldung hält keinen Chunk geladen und garantiert weder die Zuständigkeit deiner Region noch die Verfügbarkeit der Entitäten. Spätere Versionen können weitere Status ergänzen. Sie kommen als `TerrainStatus.Other` an.

`"structure_placed"` tritt einmal in der Region von `pos` auf, nachdem `/place structure` alle Chunks bearbeitet hat. Lies `calcite.structure_starts.StructurePlacement` mit `StructurePlacement.read(e)`. Der Bereich von `min` bis `max` schließt die fertigen Teile samt Grenzen ein. Er kann Lücken enthalten und Änderungen außerhalb der Teile auslassen. Bei Fehlern, unvollständiger Platzierung, anderen Befehlen und natürlicher Generierung bleibt das Ereignis aus. Der Befehl speichert keinen Strukturstart.

`"brew_start"` tritt einmal auf, wenn ein Braustand für einen neuen Brauvorgang eine Brennstoffladung verbraucht. Der Anfangswert von `ticks` berücksichtigt die Braugeschwindigkeit des Brennstoffs. Setze ihn auf eine ganze Zahl von 1 bis 32767, um Braudauer und Fortschrittsbalken gemeinsam anzupassen. Ein gespeicherter Brauvorgang läuft ohne erneutes Startereignis weiter. Vor `"brew"` prüft der Braustand die tatsächlichen Rezepte erneut.

`"brew"` läuft einmal in der Region des Braustands, sobald der Brauvorgang abgeschlossen ist. Lies in `bottles`, `recipes` und `results` jeweils denselben Slot aus. Setze das gesamte Compound `results` mit einem einzigen Aufruf. Leeren Slots und Flaschen ohne Ergebnis kannst du keine Ausgabe zuweisen. Bei einer abgelehnten Änderung bleiben die letzten gültigen Ergebnisse erhalten.

Bei einem Abbruch bleiben alle Flaschen und die Zutat erhalten. Es entstehen keine Restgegenstände. Der Brennstoff ist bereits verbraucht. Erst wenn sich eine Flasche oder die Zutat ändert, die Rezepte oder der Braustand neu geladen werden oder der letzte Listener wegfällt, kann der Braustand wieder nachfüllen und einen neuen Vorgang starten. Ein Brennstoffwechsel allein genügt nicht.

Für ein aktives natives Plugin oder Wasm-Plugin namens `kettle` legst du vor dem Serverstart die folgende Datei unter `plugins/kettle/data/kettle/recipe/infusion.json` ab. Das Rezept akzeptiert einen beliebigen Trank vom Typ `minecraft:potion` und eine Amethystscherbe. Bei einer passenden Flasche in Slot 0 enthält `recipes["0"]` die ID `kettle:infusion`.

```json
{
  "type": "minecraft:brewing",
  "input": { "item": "minecraft:potion" },
  "reagent": { "item": "minecraft:amethyst_shard" },
  "output": {
    "id": "minecraft:potion",
    "components": { "minecraft:potion_contents": { "potion": "minecraft:healing" } }
  }
}
```

Führe nach Änderungen an der Datei `/reload` aus. Bei erfolgreichem Neuladen läuft die Zeit eines begonnenen Brauvorgangs weiter. Beim Abschluss prüft der Braustand das aktuelle Rezept. Ein pausierter Braustand kann neu starten, wenn die Zutaten weiterhin passen und Brennstoff vorhanden ist. Fertige Flaschen bleiben beim Neuladen unverändert.

`"block_form"` läuft in der Region des Blocks und zählt zum Tickbudget. Es tritt auf, wenn ein Block gleich von selbst entsteht: Bruchstein, Obsidian, Basalt und Stein aus Lava, brüchiges Eis, Eis und Schneeschichten durch Kälte sowie Beton aus Trockenbeton. Setze `result` auf die ID eines anderen Blockzustands, um zu ändern, was entsteht, etwa ein Erz in einem Bruchsteingenerator. Erlaubt ist jeder Zustand außer dem einer Flüssigkeit und, wenn Trockenbeton aushärtet, dem eines Trockenbetons. Diese scheitern mit `bad_argument`. Ein Abbruch lässt den Block ohne Zischen, wie er ist, und der Server kann bei der nächsten Aktualisierung des Blocks erneut fragen. Verweigert ein geschützter Bereich die Änderung, tritt das Ereignis nicht auf. Blöcke, die ein Spieler, ein Mob, ein Befehl oder ein Plugin platziert, lösen es nicht aus, also auch nicht Eisläufer, Schneegolems oder direkt ins Wasser gesetzter Trockenbeton. Dasselbe gilt für Blöcke, die der Server beim Laden eines Chunks fertigstellt. Bei Trockenbeton, den ein Kolben verschoben hat, fragt der Server, bevor er ihn absetzt. `block_get` findet dort also noch den beweglichen Kolben.

`"block_physics"` läuft in der Region des reagierenden Blocks und zählt zum Tickbudget. Es tritt vor dem Handler für Änderungen an Nachbarblöcken auf. `source` bezeichnet auch bei weitergeleiteten Meldungen die ursprüngliche Position, die die Meldung ausgelöst hat. Ein Abbruch verhindert nur diese Reaktion. Die ursprüngliche Änderung und separate Aktualisierungen der Blockform bleiben bestehen.

`"block_ignite"`, `"block_burn"`, `"block_spread"`, `"block_formed"`, `"block_fade"`, `"block_grow"` und `"fluid_flow"` laufen auf dem Tickbudget in der Region des Blocks, bevor er sich von selbst ändert. Bei einem Abbruch bleibt der Block, wie er ist, und lässt nichts fallen. Ein geänderter `state` ist, wozu er wird. `cause` ist nummeriert wie in [`world_guards_set`](api/world.md#world_guards_set). Feuer, das sich ausbreitet, löst `"block_ignite"` und danach `"block_spread"` aus. Eine Änderung durch ein Plugin oder einen Befehl löst keines davon aus, und was aus einer Änderung daneben folgt, ebenso wenig. Solange ein Plugin eines davon abonniert hat, laufen zufällige Ticks in einem einzigen Thread.

`"structure_grow"`, `"portal_create"` und `"sponge_absorb"` laufen auf dem Tickbudget in der Region des Blocks, bevor sich ein Block in `states` ändert. Ein Handler kann Blöcke herausnehmen, ihre Zustände ändern oder weitere hinzufügen, und was übrig bleibt, ändert sich. `"block_dispense"`, `"cauldron_change"`, `"tnt_prime"` und `"sign_change"` laufen ebenfalls dort, bevor sich der Block oder der Gegenstand ändert. Solange ein Plugin eines der ersten drei abonniert hat, laufen zufällige Ticks in einem einzigen Thread.

Wird `"tnt_prime"` abgebrochen, bleibt der Block, sodass TNT in einem geschützten Gebiet ein Feuer oder eine Explosion daneben übersteht. Das Feuer versucht es erneut, und das Ereignis wird jedes Mal wieder ausgelöst. TNT, das ein Spieler abbaut, ist trotzdem weg. Dort verhindert der Abbruch nur, dass es gezündet wird.

`"redstone_change"` läuft in der Region des Redstone-Staubs und zählt zum Tickbudget. Es tritt auf, bevor eines der beiden Verfahren zur Leitungsberechnung eine neue Signalstärke schreibt. Änderungen an `new_power` werden auf 0 bis 15 begrenzt und wirken sich auf nachgelagerten Redstone-Staub aus. Alles andere, was Redstone schaltet, löst in der Region des Blocks `"redstone_switch"` aus, bevor es sich ändert. Ein Block, der nur an oder aus ist, bleibt, wie er ist, wenn `new_power` nicht mehr der vorgesehene Wert ist. Druckplatten, Zielblöcke, Tageslichtsensoren und Sculk-Sensoren übernehmen, was gesetzt wird. Eine Redstone-Truhe gibt trotzdem an, wie viele sie geöffnet haben. Für Werfer, Spender, Trichter, Kolben, Crafter und Plattenspieler kommt das Ereignis nicht.

Mit `whole_world` kann ein Plugin in beiden Ereignissen auf Blöcke und Entitäten aller Welten sowie auf Spieler-NBT und Inventare zugreifen. Löst eine Entität eines der Ereignisse auf anderem Weg als über eine Druckplatte oder einen Stolperdraht aus, sind unter Umständen nur Spieler lesbar. Beispiele sind ein Pfeil in einem Holzknopf und ein grasendes Schaf. Dann liefert `entities_in_box` den Fehler `wrong_phase` und der Zugriff auf eine andere Entität über ihr Handle den Fehler `stale_handle`. Im Spieler-NBT fehlen Reittiere, Fahrzeuge und Enderperlen.

`"weather_change"` läuft in der globalen Instanz auf Kosten des Tickbudgets des Servers, bevor sich Regen oder Gewitter ändern. Auslöser können der Wetterzyklus, ein Befehl, die Welteinstellungen eines Plugins oder Schlafen sein. Bei einem Abbruch bleiben die bisherigen Flags erhalten. Der natürliche Zyklus führt seine Timer weiter und zieht dieselben Zufallszahlen. Mit `raining` und `thundering` bestimmst du, welche Flags der Server übernimmt. Reine Timeränderungen lösen das Ereignis nicht aus.

`"rule_change"` und `"time_skip"` laufen in der globalen Instanz auf dem Tickbudget des Servers, bevor sich die Regel oder die Uhr ändert. Was ein Plugin selbst ändert, löst sie aus, sobald der Tick vorbei ist. `"game_event"` und `"fluid_change"` laufen auf dem Tickbudget in der Region des Blocks. `"game_event"` kommt für fast jeden Schritt und jeden geänderten Block. Sieh also zuerst auf `event`. `"chunk_view"` kommt am Ende eines Ticks für jeden Spieler, dessen Chunks sich darin geändert haben. `"chunk_entities"` kommt, wenn die gespeicherten Entitäten eines Chunks in der Welt sind, und noch einmal, bevor sie gespeichert werden und sie verlassen.

`"raid_change"`, `"border_change"`, `"structure_locate"` und `"difficulty_change"` laufen in der globalen Instanz auf dem Tickbudget des Servers. Ein Überfall lässt sich nur bei `trigger` verhindern und eine Weltgrenze nur bei `size` und `center`. Was ein Plugin selbst an einer Grenze oder am Schwierigkeitsgrad ändert, löst das Ereignis aus, wenn sein Aufruf vorbei ist. Fragt es die Grenze gleich danach ab, ist sie also noch so, wie es sie gesetzt hat. `"structure_locate"` ist für Befehle, Delfine und Enderaugen, nicht für das, was ein Plugin selbst sucht. Die Suche hält den Server auf, und `found` beantwortet sie ohne eine.

`"loot_generate"`, `"crafter_craft"`, `"block_cook"`, `"block_destroy"` und `"block_ring"` laufen auf dem Tickbudget in der Region des Blocks, bevor etwas davon geschieht. `"block_destroy"` ist für Blöcke, die von selbst oder durch einen Befehl zerbrechen. Ein Spieler, der einen abbaut, löst `"block_break"` aus. `"map_ready"` und `"map_wanted"` laufen in der globalen Instanz am Ende eines Ticks. `"map_wanted"` kommt nur für Karten, von denen ein Plugin mit `map_change` gesagt hat, dass es sie zeichnet.

`"beacon_effect"`, `"beacon_change"`, `"anvil_damage"`, `"target_hit"`, `"vault_change"`, `"block_loot"`, `"block_hears"`, `"lock_check"`, `"egg_form"`, `"block_break_block"`, `"dispenser_shear"`, `"block_uncover"` und `"block_shear"` laufen auf dem Tickbudget in der Region des Blocks, bevor etwas davon geschieht. `"block_hears"` kann in der Nähe eines Sensors viele Male je Tick kommen. Tu darin also nur wenig. Es beginnt damit, ob der Block das Ereignis hören würde, und `hears` ändert das in beide Richtungen, aber eine Wand aus Wolle hält es trotzdem ab. `"beacon_effect"` kommt für jeden Spieler in Reichweite und jeden Effekt. `"lock_check"` kommt nicht für das, was ein Plugin öffnet.

`"block_act"` und `"block_crack"` laufen auf dem Tickbudget in der Region des Blocks. `"block_can_build"` kommt jedes Mal, wenn jemand einen Block zu setzen versucht, vor `"block_place"`. Mit `allowed` kann ein Handler ihn dort zulassen, wo er laut Server nicht passt, oder umgekehrt. `"block_crack"` kommt mehrmals, während ein Block abgebaut wird. Tu darin also nur wenig. `"spawn_change"` läuft in der globalen Instanz, sobald der Punkt versetzt ist.

`"world_load"` und `"world_unload"` laufen in der globalen Instanz auf dem Tickbudget des Servers, sobald der Aufruf vorbei ist, der die Welt geöffnet oder geschlossen hat, auch für das Plugin, das es getan hat. Sie kommen für Welten, die Plugins bei laufendem Server öffnen und schließen, nicht für die eigenen des Servers beim Starten und Stoppen. Für eine Welt, die wieder geschlossen wird, bevor `"world_load"` kommen konnte, kommt keines von beiden. In `"world_unload"` ist die Welt weg, richte dich also nach `name`: `world_name` antwortet noch für `world`, sonst nichts.

`/weather` ändert das gemeinsame Wetter und meldet den Zustand der Oberwelt. Bei einem Abbruch schlägt der Befehl ohne Erfolgsmeldung fehl und `execute store success` speichert `0`. Wandelt ein Handler zeitlich begrenztes klares Wetter in Regen oder Gewitter um, gilt dafür die angeforderte Dauer.

Seit API 1.23 melden `"world_state_change"` und `"game_rule_change"` bereits erfolgte Änderungen. `"world_state_change"` tritt auf, wenn sich die Zeit einer Welt verschiebt, ihre Uhr startet oder anhält oder sich Wetter, Schwierigkeit, PvP oder das Spawnen von Mobs ändern. Die Ursache spielt keine Rolle. `what` ist eine Konstante mit dem Präfix `WORLD_STATE_FIELD_` und legt fest, wie du `before` und `after` ausliest. `cause` ist eine Konstante mit dem Präfix `STATE_CAUSE_`. Sie kennzeichnet einen Befehl, Schlaf, den Wetterzyklus, ein Plugin, ein Betreibermenü, den Verwaltungsserver oder einen Spieltest als Ursache. Betrifft ein Befehl mehrere Welten, erhältst du pro Welt ein Ereignis.

Beide Ereignisse laufen an der nächsten Plugin-Barriere in der globalen Instanz in der Reihenfolge der Änderungen. Hat ein Plugin sein Tickbudget verbraucht, erhält es die Meldung in einem späteren Tick. Mehrere Änderungen desselben Werts fasst der Server zu einem Ereignis zusammen. Gilt am Ende wieder der ursprüngliche Wert, entfällt die Meldung. Normaler Zeitablauf, das Setzen einer Regel auf ihren bisherigen Wert sowie das Laden und Entladen einer Welt lösen keine Ereignisse aus. `/gamerule pvp false` löst `"game_rule_change"` für die Regel und `"world_state_change"` für jede Welt ohne eigene PvP-Einstellung aus. Setzt ein Handler einen Wert zurück, folgt einen Tick später ein weiteres Ereignis. Eine von einem Plugin erstellte Welt hat eigene Werte für `pvp` und `spawn_mobs`, die dort mit `/gamerule` gesetzt werden. Ab API 1.193 enthält das Ereignis dann diese Welt als `world`. Das Feld fehlt, wenn die Regel die des Servers ist. Ein Plugin, das `world` nicht liest, hält eine solche Änderung für eine des Servers, obwohl die übrigen Welten ihren Wert behalten: `world_game_rule` sagt, was jede Welt hat.

`"piston_move"` läuft in der Region des Kolbens, bevor er aus- oder einfährt. `blocks` enthält die Ausgangspositionen aller Blöcke, die der Kolben schieben oder ziehen würde. Blöcke, die dabei zerbrechen würden, stehen seit API 1.5 separat in `destroyed`. Ebenfalls seit API 1.5 enthält `affected` jede betroffene Position genau einmal. Dazu gehören Kolben und Kolbenkopf, Start und Ziel jedes bewegten Blocks sowie jeder zerstörte Block. Fährt ein klebriger Kolben ein, während er selbst oder ein anderer Kolben den Block zwei Positionen vor ihm noch in derselben Richtung hinausschiebt, enthält `affected` auch diese Position, an der der Block stehen bleibt. Ändert sich zwischen Ereignis und Bewegung, was der Kolben ziehen würde, und wäre dadurch eine in `affected` fehlende Position betroffen, fährt nur der Kopf ein. Spätere Änderungen durch Blockaktualisierungen fehlen in der Liste, etwa wenn eine Fackel ihren Halt verliert. Prüfe in einem Schutz-Plugin `affected`, damit ein Kolben außerhalb eines geschützten Gebiets keinen Block hineinschieben kann. Ein Abbruch verhindert die Bewegung.

### Server {#server}

| Ereignis | Abbrechbar | Felder |
| --- | --- | --- |
| `"player_initial_spawn"` | Ja | `player`, `uuid`, `name`, `first_join`, `world`*, `at`*, `reason`* |
| `"player_admission"` | Ja | `player`, `uuid`, `name`, `first_join`, `world`, `at`, `reason`* |
| `"tick_start"` | Nein | `tick` |
| `"tick_end"` | Nein | `tick`, `took`, `left` |
| `"experience_orb_rules"` | Nein | `merge_distance`*, `combine_values`*, `pickup_limit`*, `pickup_delay`* |
| `"player_break_result"` | Nein | `request`, `origin`, `op`, `pos`, `reason`, `check_failed`? |
| `"datapack_reload"` | Nein | |
| `"server_started"` | Nein | `game_port`? |
| `"server_stopping"` | Nein | |
| `"restart_handoff"` | Nein | |
| `"autosave"` | Nein | `world`? |
| `"whitelist_toggled"` | Nein | `on` |
| `"whitelist_change"` | Ja | `name`, `uuid`, `add` |
| `"query"` | Nein | `address`, `full`, `motd`*, `game_version`*, `map`*, `online`*, `max_players`*, `port`*, `host`*, `server_version`*, `players`*, `plugins`* |
| `"log_lines"` | Nein | `lines` |
| `"plugin_enabled"` | Nein | `plugin` |
| `"plugin_broadcast"` | Ja | `plugin`, `message`*, `permission`, `players`, `excluded_recipients`*?, `console`* |
| `"plugin_disabled"` | Nein | `plugin`, `reason` |
| `"service_change"` | Nein | `plugin`, `name`, `version`, `reason` |

Beide Ereignisse laufen vor dem Beitritt in der globalen Instanz. Verwende `player` nur für Berechtigungsprüfungen. Wähle in `"player_initial_spawn"` mit `world` und `at` einen sicheren Ort, bevor der Server die Chunks lädt. Er prüft für neue Ziele den Gebietsschutz, aber nicht den Boden. Bei `"player_admission"` steht das Ziel fest. Prüfe mit `server_players`, ob noch Platz ist. Brich eines der Ereignisse ab, um die Verbindung mit `reason` zu trennen.

Diese Ereignisse laufen in der globalen Instanz. `"tick_end"` läuft zusätzlich in jeder Region. Ein Handler mit `GlobalCtx` erhält einen Aufruf pro Tick, mit `RegionCtx` einen pro aktiver Region und mit `u64` alle Aufrufe.

Nach der Weltphase und vor der Barriere läuft `"tick_end"` einmal pro aktiver Region, sortiert zuerst nach Dimension und dann nach Regions-ID. Danach folgt ein globaler Aufruf. Tick-Tickets können eine Region auch ohne Spieler aktiv halten. Ohne aktive Regionen läuft nur der globale Aufruf. Bei eingefrorener Simulation kann dieselbe Spielzeit mehrfach auftreten. Während der Weltvorbereitung und bei einer Pause wegen eines leeren Servers entfällt das Ereignis am Tickende. Alle Aufrufe teilen sich das Restbudget des Ticks. Ein Handler kann weder `tick` ändern noch das Ereignis abbrechen oder rekursiv auslösen. `took` und `left` werden einmal gelesen, vor dem ersten Aufruf eines Ticks.

Seit API 1.121 liefert `ctx.server_ticking_worlds()` `true`, während der Server mitten im Tick einer Welt ist, auch in Diensten, die er dabei aufruft. Das kann eine andere Welt sein als die, um die es im Aufruf geht. Auch eingefrorene Ticks und Welten ohne Spieler zählen. Bei `tick_start` und `tick_end` ist das Ergebnis `false`, ebenso immer, während ein leerer Server pausiert. Selbst beim gleichen Ereignis kann die Antwort unterschiedlich ausfallen, also frag in jedem Aufruf neu. Bei einem Mob läuft `entity_effect_tick` während des Weltticks, bei einem Spieler erst später, wenn der Server die Verbindungen verarbeitet. Was eine andere Region betrifft, läuft ebenfalls später und sieht `false`. Die Abfrage braucht keine Freigabe und ändert den Zugriff auf Regionen nicht.

`"experience_orb_rules"` wird einmal pro Tick in der globalen Instanz ausgelöst, vor `"tick_start"`, und gilt für alle Welten. Die vier änderbaren Felder beginnen jeden Tick mit den Vanilla-Werten. Ein Wert außerhalb des Bereichs ergibt `bad_argument` und ändert nichts. `merge_distance` gibt an, wie viele Blöcke weit eine Kugel über jede Seite ihres Begrenzungsrahmens hinaus nach anderen Kugeln zum Verschmelzen sucht (0 bis 8, Standard 0,5). Sie sucht alle 20 Ticks, auch durch Wände. Mit `combine_values` verschmelzen Kugeln mit beliebigen Werten zu einer Kugel mit der Summe, bis zu 32.767 EP. Reparatur und `"player_experience_gain"` sehen diese Summe dann als eine Kugel. Ist die Summe höher, gelten weiterhin die Vanilla-Regeln. `pickup_limit` gibt an, wie viele der berührten Kugeln ein Spieler auf einmal einsammelt (1 bis 1.024, Standard 1). Jede Kugel eines Stapels zählt einzeln und durchläuft Reparatur für sich. `pickup_delay` ist die Wartezeit in Ticks bis zur nächsten Aufnahme (0 bis 20, Standard 2). Bei 0 kann ein Spieler bis zum Limit aus mehreren Stapeln sammeln. Bei einer längeren Wartezeit sammelt er nur aus dem ersten Stapel.

`"server_started"` tritt einmal nach Abschluss des Serverstarts auf. `"server_stopping"` läuft beim Herunterfahren mit oder ohne Transfer vor dem Entladen der Plugins und dem letzten Speichern. Ein Hot Restart löst stattdessen `"restart_handoff"` aus, sobald der Server nicht mehr tickt und bevor er speichert. Was ein Handler in Welten und Inventaren ändert, wird also gespeichert und übernommen. Schlägt der Neustart dann fehl, läuft der Server weiter, und bei einem Plugin mit `whole_world` wird dessen `@on_reload`-Funktion mit seiner eigenen Version aufgerufen. Die Handler dieser beiden laufen vom zuletzt geladenen Plugin zum ersten. Für Spieler, die beim Herunterfahren online sind, entfällt `"player_quit"` auch dann, wenn ein Transfer stattfindet. Speichere ihre Daten deshalb auch in `"server_stopping"` oder `on_unload`. In `"server_stopping"` kann ein Plugin Blöcke, die letzten Zeilen seiner Bearbeitungen und die letzten beobachteten Änderungen lesen. Eine dort eingereihte Bearbeitung beginnt aber nie. Alle drei Serverereignisse laufen in der globalen Instanz. Jeder Handler hat wie `on_load` fünf Sekunden Zeit. `game_port` ist der Port für Java-Clients. Das Feld ist nur vorhanden, wenn der Server seinen lokalen Identitätsanbieter verwendet und den Port kennt.

`"chunk_load"` tritt auf, sobald ein Chunk mit Regionszuordnung erstmals vollständig geladen ist. `generated` ist bei neu erzeugtem Gelände true und bei einem vom Datenträger gelesenen Chunk false. `"chunk_unload"` tritt auf, bevor der Server im laufenden Spiel einen zuvor vollständig geladenen Chunk entfernt. Der bloße Verlust dieses Status und das Herunterfahren lösen es nicht aus. Beide Handler erhalten `world` und `chunk`, können den Chunk während des Callbacks untersuchen und nutzen das Tickbudget seiner Region. Nicht zugeordnete Chunks (`GLOBAL`) lösen keines der beiden Ereignisse aus. Ohne Listener bleibt die Chunk-Verarbeitung unverändert. Bei der Wiedergabe von Aufzeichnungen laufen die Callbacks in der aufgezeichneten Reihenfolge. Spieler nachschlagen kannst du in beiden. Die meisten anderen Aufrufe für einen Spieler schlagen jedoch mit `out_of_region` fehl, auch wenn er in der Region des Chunks steht.

Chunks, die vor der ersten Zuordnung zu Regionen geladen wurden, lösen kein `chunk_load` aus. Dazu gehören auch gespeicherte, dauerhaft geladene Chunks. Das Handle `chunk` des Ereignisses gilt nur während des Callbacks. Von `chunk_at` zurückgegebene Handles bleiben über Aufrufe hinweg gültig. Während `chunk_unload` kannst du den Chunk noch untersuchen. Schreibzugriffe liefern `not_found`.

`"autosave"` tritt vor einem planmäßigen Speichervorgang auf und wenn der Server pausiert, weil niemand mehr online ist. Manuelles Speichern und Herunterfahren lösen es nicht aus. Ein Plugin mit `follows = "paper"` erhält es auch bei `/save-all` und mit `world` für eine einzelne Welt, die ein anderes solches Plugin speichert. Datensätze, die du mit der Berechtigung `persistence` schreibst, werden dabei mitgespeichert. `"datapack_reload"` folgt auf ein erfolgreiches `/reload` oder eine erfolgreiche Änderung der Paketauswahl. Beide Ereignisse sind globale Benachrichtigungen. Ihre Handler können Welten und Spieler abfragen und teilen sich das aktuelle Tickbudget. Beide Ereignisse sind nicht abbrechbar.

`"whitelist_toggled"` und `"whitelist_change"` kommen nur, wenn sich etwas ändert: nicht für einen Spieler, der schon auf der Whitelist steht, und nicht, wenn sie zweimal eingeschaltet wird.

`"log_lines"` sagt einem Plugin mit der Berechtigung `server_log`, was im Log des Servers steht. Das braucht zum Beispiel ein Plugin, das die Konsole in einem Chat außerhalb des Spiels zeigt. `lines` enthält alles, was ein Durchlauf der Serverschleife geschrieben hat, und kommt deshalb etwas später als das, wovon es handelt. `plugin` sagt, von wem eine Zeile ist, und ein Plugin bekommt auch seine eigenen Zeilen. Zeilen, die durch dieses Ereignis entstehen, werden nicht wieder gemeldet, weder dem Plugin, das sie geschrieben hat, noch einem anderen. Das Log kann Privates enthalten, etwa die Adressen von Spielern und Passwörter in Befehlen. Verlange die Berechtigung also nur, wenn du sie brauchst.

Ein Plugin erhält `"plugin_enabled"` für andere Plugins, die nach ihm fertig geladen werden. Der globale Handler erhält die Plugin-ID in `plugin`. Frühere Meldungen werden nicht nachgereicht. Deklariere erforderliche Abhängigkeiten im Manifest. Stellt eine Abhängigkeit einen Dienst bereit, prüfe beim Laden mit [`service_lookup`](services.md) und der Berechtigung `messaging`, ob die benötigte Version verfügbar ist.

Nach erfolgreichem Neuladen folgt auf `"plugin_disabled"` mit `reason` gleich `reload` ein `"plugin_enabled"`. Lehnt der Server das Laden oder Ersetzen ab, gibt es keine Aktivierungs- oder Neulademeldung. Deaktiviert er ein Plugin wegen eines Fehlers, erhalten Beobachter bei einem Zeit- oder Fuel-Limit `budget` und bei einer Panic oder einem Fehlerstatus `faults`. Der Host stellt diese Meldungen außerhalb des fehlgeschlagenen Aufrufs im nächsten Tick oder vor dem Neuladen oder Herunterfahren zu. Fehler eines Listeners meldet er erst nach Abschluss der laufenden Benachrichtigung. Beim endgültigen Herunterfahren entlädt der Server die Plugins in umgekehrter Reihenfolge und meldet `unload` nur noch laufenden Listenern. Während einer umkehrbaren Übergabe verschickt er keine Entlademeldungen.

Mit `events` und `messaging` erhält das Plugin nach der zugehörigen Plugin-Meldung einmal pro Dienst `"service_change"` in der Reihenfolge der Exporte. Es erfährt nur von Änderungen anderer Plugins nach Beginn des Abonnements. `export` meldet einen Dienst an. Alle anderen Gründe melden ihn ab. Nach erfolgreichem Neuladen kommen zuerst die alten Exporte mit `reload`, dann die neuen mit `export`, auch wenn ein Handle erhalten bleibt. Ein fehlgeschlagener Austausch löst keine Meldung aus. Reicht die Zeit eines Listeners nicht aus, holt der Server im nächsten Tick nur die verpassten Prioritäten nach, noch vor neueren Änderungen. Beim Herunterfahren ist der Dienst bereits nicht mehr verfügbar, wenn `unload` eintrifft.

Derzeit ausgelöst: `"advancement_criterion"`, `"advancement_done"`, `"anvil_damage"`, `"anvil_prepare"`, `"armor_stand_death"`, `"arrow_pickup"`, `"autosave"`, `"beacon_change"`, `"beacon_effect"`, `"block_act"`, `"block_break"`, `"block_break_block"`, `"block_break_check"`, `"block_break_committed"`, `"block_burn"`, `"block_can_build"`, `"block_command"`, `"block_cook"`, `"block_crack"`, `"block_destroy"`, `"block_dispense"`, `"block_fade"`, `"block_fall"`, `"block_form"`, `"block_formed"`, `"block_grow"`, `"block_harvest"`, `"block_hears"`, `"block_ignite"`, `"block_loot"`, `"block_physics"`, `"block_place"`, `"block_placed"`, `"block_ring"`, `"block_shear"`, `"block_spread"`, `"block_uncover"`, `"book_edit"`, `"border_change"`, `"brew"`, `"brew_fuel"`, `"brew_mix"`, `"brew_start"`, `"bucket_entity"`, `"bucket_use"`, `"bundle_select"`, `"cauldron_change"`, `"chunk_entities"`, `"chunk_load"`, `"chunk_unload"`, `"chunk_view"`, `"client_channels"`, `"client_options"`, `"client_payload"`, `"cloud_apply"`, `"code_of_conduct"`, `"command_preprocess"`, `"commands_sent"`, `"compost"`, `"configuration_click"`, `"configuration_start"`, `"connection_configured"`, `"container_close"`, `"container_closing"`, `"container_open"`, `"cookie_answer"`, `"craft_item"`, `"crafter_craft"`, `"creative_slot"`, `"creeper_charge"`, `"custom_click"`, `"datapack_reload"`, `"deep_sleep"`, `"difficulty_change"`, `"dispenser_shear"`, `"dragon_cloud"`, `"effect_apply"`, `"egg_form"`, `"egg_throw"`, `"elytra_boost"`, `"enchant_item"`, `"enchant_offers"`, `"enchanting_apply"`, `"enchanting_prepare"`, `"entity_act"`, `"entity_add"`, `"entity_air"`, `"entity_birth"`, `"entity_breed"`, `"entity_change_block"`, `"entity_combust"`, `"entity_coming"`, `"entity_construct"`, `"entity_convert"`, `"entity_damage"`, `"entity_death"`, `"entity_effect_tick"`, `"entity_go"`, `"entity_heal"`, `"entity_interact"`, `"entity_knockback"`, `"entity_land"`, `"entity_leash"`, `"entity_left"`, `"entity_mount"`, `"entity_moved"`, `"entity_remove"`, `"entity_shear"`, `"entity_shoot"`, `"entity_spawn"`, `"entity_tame"`, `"entity_tamed"`, `"entity_target"`, `"entity_track"`, `"equipment_change"`, `"equipment_swap"`, `"experience_orb_rules"`, `"explosion"`, `"explosion_blocks"`, `"falling_block_land"`, `"fishing_hook_progress"`, `"fishing_hook_state"`, `"flower_pot"`, `"fluid_change"`, `"fluid_flow"`, `"furnace_burn"`, `"furnace_extract"`, `"furnace_smelt"`, `"furnace_start"`, `"game_event"`, `"game_rule_change"`, `"grindstone_prepare"`, `"hanging_break"`, `"hopper_pickup"`, `"hopper_search"`, `"hopper_transfer"`, `"hot_restart_adopt"`, `"inventory_click"`, `"inventory_close"`, `"inventory_slot_change"`, `"item_break"`, `"item_consumed"`, `"item_cooldown"`, `"item_damage"`, `"item_despawn"`, `"item_drop"`, `"item_mend"`, `"item_merge"`, `"item_move"`, `"item_pick"`, `"item_pickup"`, `"item_pickup_committed"`, `"item_spill"`, `"jukebox_playlist_advance"`, `"lectern_insert"`, `"lectern_page"`, `"lectern_take"`, `"lock_check"`, `"log_lines"`, `"login_profile"`, `"loom_select"`, `"loot_generate"`, `"map_fill"`, `"map_ready"`, `"map_wanted"`, `"menu_drag"`, `"menu_result"`, `"merchant_offer"`, `"merchant_trade"`, `"mob_block_contact"`, `"mob_effect_end"`, `"mob_effect_give"`, `"mob_item_damage"`, `"mob_move"`, `"mob_pickup"`, `"mob_target"`, `"mob_totem"`, `"move_failed"`, `"object_damage"`, `"orb_pickup"`, `"phantom_spawn"`, `"piglin_barter"`, `"piston_committed"`, `"piston_move"`, `"player_action"`, `"player_admission"`, `"player_advancement_awarded"`, `"player_advancement_criterion"`, `"player_arriving"`, `"player_attack_block"`, `"player_attack_entity"`, `"player_bed"`, `"player_bed_enter"`, `"player_bed_leave"`, `"player_block_contact"`, `"player_book_edit"`, `"player_boxes_changed"`, `"player_break_check"`, `"player_break_result"`, `"player_change_server"`, `"player_change_world"`, `"player_chat"`, `"player_client_tick_end"`, `"player_crafted"`, `"player_custom_click"`, `"player_death"`, `"player_dig_abort"`, `"player_drop_result"`, `"player_effect_end"`, `"player_effect_expire"`, `"player_effect_give"`, `"player_effect_removed"`, `"player_entering"`, `"player_equipment_changed"`, `"player_exhaustion"`, `"player_experience_gain"`, `"player_fish"`, `"player_food"`, `"player_game_mode"`, `"player_game_mode_change"`, `"player_hide"`, `"player_hit_block"`, `"player_input"`, `"player_interact_block"`, `"player_interact_entity"`, `"player_item_wear"`, `"player_initial_spawn"`, `"player_join"`, `"player_join_place"`, `"player_jump"`, `"player_kick"`, `"player_level_change"`, `"player_loaded"`, `"player_login"`, `"player_lunge"`, `"player_mined"`, `"player_move"`, `"player_move_block"`, `"player_natural_spawning"`, `"player_op_change"`, `"player_profile_result"`, `"player_quit"`, `"player_release_item"`, `"player_respawn"`, `"player_respawned"`, `"player_riptide"`, `"player_shear"`, `"player_sign_change"`, `"player_sign_command"`, `"player_slot_change"`, `"player_spawn_set"`, `"player_spin_contact"`, `"player_station_take"`, `"player_statistic"`, `"player_step"`, `"player_swing"`, `"player_teleport"`, `"player_teleport_result"`, `"player_toggle"`, `"player_totem"`, `"player_trade"`, `"player_transfer"`, `"player_use_item"`, `"player_use_unknown"`, `"player_velocity"`, `"plugin_broadcast"`, `"plugin_disabled"`, `"plugin_enabled"`, `"portal_create"`, `"portal_exit"`, `"portal_touch"`, `"portal_use"`, `"potion_splash"`, `"pre_auth"`, `"projectile_enter_liquid"`, `"projectile_fired"`, `"projectile_hit"`, `"projectile_launch"`, `"projectile_prepare"`, `"query"`, `"raid_change"`, `"recipe_book_place"`, `"recipe_book_settings"`, `"recipe_discover"`, `"recipe_place"`, `"redstone_change"`, `"redstone_switch"`, `"resource_pack_status"`, `"restart_handoff"`, `"rule_change"`, `"server_started"`, `"server_stopping"`, `"service_change"`, `"sign_change"`, `"sign_open"`, `"sign_written"`, `"slime_pieces"`, `"slime_split"`, `"smithing_prepare"`, `"spawn_change"`, `"sponge_absorb"`, `"stand_swap"`, `"status_ping"`, `"stonecutter_select"`, `"structure_grow"`, `"structure_locate"`, `"structure_placed"`, `"sulfur_cube_swallow"`, `"sulfur_launch"`, `"swap_hands"`, `"tab_complete"`, `"target_hit"`, `"terrain_result"`, `"terrain_wanted"`, `"thrown_egg_hatch"`, `"tick_end"`, `"tick_start"`, `"time_skip"`, `"tnt_prime"`, `"trade_result"`, `"trade_select"`, `"unknown_command"`, `"vault_change"`, `"vehicle_damage"`, `"vehicle_meet"`, `"vehicle_move"`, `"vehicle_tick"`, `"virtual_interact"`, `"virtual_menu"`, `"weather_change"`, `"whitelist_change"`, `"whitelist_toggled"`, `"world_load"`, `"world_restore_result"`, `"world_state_change"`, `"world_unload"`, `"xp_bottle"`. Weitere Ereignisse löst der Server noch nicht aus.
