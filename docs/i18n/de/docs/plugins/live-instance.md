---
title: Live-Instanzen
description: Den Speicher eines nativen Plugins bis zum Entladen behalten und Welten, Entitäten und Spieler direkt im Serverthread ändern.
---

# Live-Instanzen

Ein Plugin mit der Berechtigung `live` hat genau eine Live-Instanz. Das ist ein eigener Wert des Plugins, der zwischen Aufrufen im Speicher bleibt. Der Server ruft die Instanz im Serverthread auf. Änderungen über `live_*` werden sofort wirksam. Schon in der nächsten Zeile kannst du den neuen Block, die geänderte Entität oder den neuen Stapel auslesen. Das ist vor allem für Mods mit eigenen Maschinen, Netzwerken oder Fahrzeugen gedacht, bei denen eine Änderung noch im selben Tick die nächste auslöst.

Nur native Plugins, die mit dem SDK ab Version 1.22 erstellt wurden, können eine Live-Instanz haben. `abi.live_call` benötigt den nativen Teil des SDK. Erhält ein anderes Plugin die Berechtigung `live`, lädt der Server es nicht.

## Wann lohnt sich eine Live-Instanz? {#when-to-use-one}

| Eine Live-Instanz eignet sich für … | Die reguläre API eignet sich für … |
| --- | --- |
| Blöcke und Entitäten, deren Zustand du in Structs hältst und in jedem Tick neu berechnest. | Befehle, Chat, Berechtigungen, Wirtschaft, Schutzfunktionen und andere Plugins, die nur auf ein Ereignis reagieren müssen. |
| Änderungen, die aufeinander aufbauen, etwa wenn du einen Stapel in einem Tick durch fünf Behälter bewegst. | Änderungen mit `block_set` oder `blocks_write`, die bis zum Ende des Aufrufs warten können. |
| Eingriffe, für die es kein Ereignis gibt, etwa vor jeder Benutzung eines beliebigen Blocks, bevor der Block reagiert. | Das Abbrechen oder Ändern von Spieleraktionen über [Ereignisse](events.md) und deren Prioritäten. |
| Menüs mit eigenen Slots und Clients mit deiner Mod. | Truhenmenüs und Dialoge auf Vanilla-Clients über [Inventare](inventories.md). |

Die reguläre API hat weitere Vorteile.

- Schlägt ein Handler fehl, verwirft der Server alle Änderungen. Bei einem fehlgeschlagenen Live-Aufruf bleiben bereits ausgeführte Änderungen bestehen.
- Handler haben ein Zeitbudget pro Tick. Ist ein Plugin zu langsam, wird es gestoppt. Ein Live-Aufruf kann den Server 5 Sekunden lang aufhalten.
- Datensätze mit [`@save`](data-and-config.md) werden automatisch gespeichert. Was eine Live-Instanz nur im Arbeitsspeicher hält, geht verloren, wenn sie es nicht selbst speichert.
- Während ein Handler läuft, setzt der Server die übrige Arbeit des Ticks nach Möglichkeit fort. Bei einem Live-Aufruf muss sie warten.
- Du kannst das Plugin auch als [WebAssembly](wasm.md) kompilieren.

Auch mit einer Live-Instanz kannst du den Großteil der [regulären API](#the-ordinary-api) nutzen.

## Beispiel {#example}

Wenn du einen Kristall benutzt, wächst darauf in einem einzigen Aufruf eine bis zu 8 Blöcke hohe Glassäule. Die Instanz merkt sich, wie viele Blöcke sie seit ihrem Start erzeugt hat.

```calx
import calcite.{AbiError, BLOCK_UPDATE_CLIENTS, BLOCK_UPDATE_NEIGHBORS, BlockUseCall, CALL_KIND_CALLBACK, CALL_KIND_LIVE, GlobalCtx, LIVE_CALL_START, LOG_LEVEL_ERROR, LOG_LEVEL_INFO, LiveCtx, REGISTRY_BLOCK, REGISTRY_ITEM, STATUS_BAD_ARGUMENT, World}
import calcite.abi
import calcite.attrs.{plugin}
import calcite.kit.{Part, to_bytes}
import std.nbt.{parse_snbt}

@plugin(id: "crystals", name: "Crystals", version: "0.1.0", api: "1.22")
pub struct Crystals {
    crystal: Crystal
}

pub struct Crystal {}

impl Part for Crystal {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        _ = try ctx.registry_register(REGISTRY_BLOCK, String("crystal"), try nbt(#"{shown: "minecraft:amethyst_block", hardness: 1.5f, item: "crystals:crystal", callbacks: ["use"]}"#))
        _ = try ctx.registry_register(REGISTRY_ITEM, String("crystal"), try nbt(#"{block: "crystals:crystal", base: "minecraft:amethyst_block"}"#))
    }

    fn part_call(token: u64, kind: u32, target: u64, data: List<u8>) -> i32? {
        if kind != CALL_KIND_LIVE and kind != CALL_KIND_CALLBACK { return none }
        return some(abi.live_call(token, kind, target, u32.wrap(data.len()), create))
    }
}

fn create() -> dyn abi.LiveInstance { return Grower {} }

/// Stays in memory between calls.
struct Grower {
    air: u32 = 0
    glass: u32 = 0
    grown: i32 = 0
}

impl abi.LiveInstance for Grower {
    fn call(mut self, ctx: u64, kind: u32, target: u64, input_len: u32) -> i32 {
        let c = LiveCtx { token: ctx }
        var input = List<u8>()
        if input_len > 0 {
            let n = abi.invocation_input(ctx, mut input)
            if n < 0 { return n }
        }
        match self.run(c, kind, target, input) {
            ok(handled) => if handled { return abi.invocation_output(ctx, [1]) },
            // A negative status is a fault, so a failed call is only logged.
            err(e) => if let err(_) = c.log(LOG_LEVEL_ERROR, "call {kind} {target}: {e.name()}") {},
        }
        return 0
    }
}

impl Grower {
    fn run(mut self, c: LiveCtx, kind: u32, target: u64, input: List<u8>) -> bool ! AbiError {
        if kind == CALL_KIND_LIVE {
            if u32.wrap(target) == LIVE_CALL_START {
                self.air = try c.block_state_resolve("minecraft:air")
                self.glass = try c.block_state_resolve("minecraft:glass")
            }
            return false
        }
        // The crystal lists one callback, `use`. The input starts with the callback's bit.
        let u = BlockUseCall.read(input, 4)
        let world = World { raw: u.world }
        for y in u.y + 1..u.y + 9 {
            if (try c.live_block_get(world, u.x, y, u.z)) != self.air { break }
            if try c.live_block_set(world, u.x, y, u.z, self.glass, BLOCK_UPDATE_NEIGHBORS | BLOCK_UPDATE_CLIENTS) { self.grown += 1 }
        }
        try c.log(LOG_LEVEL_INFO, "{self.grown} blocks grown")
        return true
    }
}

fn nbt(snbt: str) -> List<u8> ! AbiError {
    let ok(tag) = parse_snbt(String(snbt)) else fail AbiError { code: STATUS_BAD_ARGUMENT }
    return to_bytes(tag)
}
```

Das [Beispiel für Live-Instanzen](../../../../../plugins/samples/live_showcase/live_showcase.calx) geht weiter. Es zeigt einen Block, dessen Blockentität bei jedem Tick aktiv wird, ihren Zahlenwert speichert, an Nachbarblöcke weitergibt und für Komparatoren bereitstellt.

## Berechtigung und Manifest {#capability-and-manifest}

In `plugins/<id>.toml` oder bei einem Bundle in `plugin.toml` forderst du `live` an.

```toml
id = "crystals"
version = "0.1.0"
api_version = "1.22"
capabilities = ["live", "registries"]
```

`live` gilt für alle `live_*`-Funktionen. Für andere Funktionen brauchst du wie gewohnt eigene Berechtigungen. Mit `registries` registrierst du Blöcke und Gegenstände. Für Blöcke und Menüs, die nur Clients mit deiner Mod kennen, sowie für Nutzdaten an diese Clients brauchst du `modded_clients`. Die Berechtigung `files` brauchst du für `async_file`.

Bei `require-trusted-plugins=true` muss der Betreiber das Plugin in `trusted-plugins` aufnehmen oder `live` gewähren (siehe [Berechtigungen](capabilities-and-budgets.md#capabilities)). Ohne die Berechtigung lädt der Server das Plugin trotzdem, ruft aber nie eine Live-Instanz auf. Prüfe mit `has_capability(CAP_LIVE)` in `part_load`, ob die Berechtigung vorliegt, damit du den Betreiber darauf hinweisen kannst. Mit `has_feature(FEATURE_LIVE)` prüfst du, ob der Server überhaupt Live-Instanzen unterstützt. Sie sind seit ABI 1.22 verfügbar.

Über `calx.toml` gibst du dem Paket Zugriff auf das Modul `calcite.abi` mit `LiveInstance` und `live_call`.

```toml
[package]
name = "crystals"
version = "0.1.0"
allow_unsafe_modules = ["calcite.abi"]
```

## Welche Aufrufe die Instanz erhält {#the-calls-it-gets}

`abi.live_call` leitet einen Aufruf an die Instanz weiter und erzeugt sie beim ersten Mal mit `create`. Für Live-Aufrufe gibt es keine Attribute. Deshalb entscheidet `part_call` jedes Plugin-Teils, welche Aufrufarten es weiterleitet. Für alle übrigen gibt es `none` zurück, damit sie die anderen Teile des Plugins erreichen.

| Art | Anlass | `live_*`-Funktionen verfügbar? |
| --- | --- | --- |
| `CALL_KIND_LIVE` | Mitteilungen des Servers an alle Live-Instanzen. Ziel ist eine `LIVE_CALL_*`-Nummer. | Ja |
| `CALL_KIND_CALLBACK` | [Callbacks](registries.md#callbacks) für Blöcke, Gegenstände und Entitätstypen des Plugins. Ziel ist der Registrierungseintrag des Typs. Die Eingabe beginnt mit dem Callback-Bit als `u32` in Little-Endian-Reihenfolge, gefolgt von den Daten im jeweiligen Layout. | Ja |
| `CALL_KIND_COMMAND` | Ein Befehl mit dem Gültigkeitsbereich `live`. | Ja |
| `CALL_KIND_EVENT`, `CALL_KIND_TASK`, `CALL_KIND_MESSAGE`, `CALL_KIND_ASYNC` und weitere | Wie bei jedem Plugin. Der Speicher der Instanz ist verfügbar, der Aufruf läuft aber im regionalen oder globalen Gültigkeitsbereich. | Nein, `wrong_scope` |

Aufrufe zur Weltgenerierung und rohe Paketframes (`CALL_KIND_FRAME`) laufen an anderer Stelle und haben keinen Zugriff auf die Instanz. Leite sie nicht weiter.

Ein Befehl erreicht die Live-Instanz, wenn du den Gültigkeitsbereich `"live"` in der [`command_spec`](commands-and-permissions.md) angibst, etwa mit `command_spec([String("crystals")], [], -1, "", "live")`. Sowohl die Konsole als auch Spieler können ihn ausführen. Mit `@command` geht das nicht.

### Live-Aufrufe {#live-calls}

| Aufruf | Zeitpunkt | Antwort |
| --- | --- | --- |
| `LIVE_CALL_START` | Die Welten sind geöffnet oder die Instanz startet erneut. Dies ist immer der erste Aufruf. | |
| `LIVE_CALL_RELOAD` | Die Datenpakete wurden neu eingelesen. Lies Tags und Rezepte erneut ein. | |
| `LIVE_CALL_LEVEL_TICK` | Die Blockentitäten einer Welt haben ihren Tick abgeschlossen. | |
| `LIVE_CALL_TICK_END` | Alle Welten haben ihren Tick abgeschlossen. | |
| `LIVE_CALL_CHUNK_LOAD`, `LIVE_CALL_CHUNK_UNLOAD` | Ein Chunk mit Blockentitäten des Plugins ist jetzt vollständig geladen oder nicht mehr vollständig geladen. | |
| `LIVE_CALL_CHUNK_WATCH` | Der Client eines Spielers erhält gleich einen solchen Chunk. | |
| `LIVE_CALL_SAVE`, `LIVE_CALL_STOP` | Der Server steht vor einer vollständigen Speicherung. Beim Herunterfahren des Servers oder Neuladen des Plugins folgt danach `stop`. | |
| `LIVE_CALL_BLOCK_ENTITY_DATA` | Der Server hat NBT-Daten in eine Blockentität des Plugins geschrieben. | |
| `LIVE_CALL_BLOCK_ENTITY_READ` | Der Server liest gleich eine solche Blockentität aus. | |
| `LIVE_CALL_BLOCK_FIT` | `/setblock`, `/fill` oder eine Struktur platziert einen Block mit dem Callback `shape`. | Der Blockzustand an dieser Position. |
| `LIVE_CALL_USE_BLOCK`, `LIVE_CALL_ITEM_USE_ON`, `LIVE_CALL_ITEM_USE`, `LIVE_CALL_USE_ENTITY`, `LIVE_CALL_ATTACK_BLOCK`, `LIVE_CALL_ATTACK_ENTITY` | Ein Spieler klickt. Der Server hat den Klick noch nicht verarbeitet. `use_block`, `item_use`, `use_entity` und die Angriffsaufrufe gelten für alle Blöcke, Gegenstände und Entitäten. `item_use_on` gilt für die eigenen Gegenstände des Plugins. Übernimmt das Plugin den Klick nicht, arbeitet der Server mit dem weiter, was nach dem Aufruf in der Hand liegt, sofern es noch derselbe Gegenstand ist. Andernfalls endet die Verarbeitung. | Das Byte 1, wenn das Plugin den Klick verarbeitet hat. `use_block` akzeptiert auch 2, siehe Referenz. |
| `LIVE_CALL_BLOCK_MINED`, `LIVE_CALL_ENTITY_HIT` | Ein Spieler hat einen Block abgebaut oder eine lebende Entität getroffen. | |
| `LIVE_CALL_PROJECTILE_HIT` | Ein Projektil hat einen Block getroffen. Nur bei Blöcken des Plugins mit dem Callback `projectile`. | |
| `LIVE_CALL_MENU_CLICK`, `LIVE_CALL_MENU_BUTTON`, `LIVE_CALL_MENU_CLOSE` | Ein Spieler hat ein Menü des Plugins benutzt. | |
| `LIVE_CALL_PLAYER_JOIN`, `LIVE_CALL_PLAYER_LEAVE` | Ein Spieler ist in der Welt oder verlässt sie gleich. | |
| `LIVE_CALL_PAYLOAD` | Ein Client hat Nutzdaten über einen Kanal im Namensraum des Plugins gesendet. | |
| `LIVE_CALL_ENTITY_LOAD`, `LIVE_CALL_ENTITY_UNLOAD`, `LIVE_CALL_ENTITY_SAVE`, `LIVE_CALL_ENTITY_SEEN`, `LIVE_CALL_ENTITY_DISMOUNT` | Eine Entität eines Plugin-Typs wurde geladen oder entladen, wird gleich gespeichert, ist für einen Spieler sichtbar geworden oder hat einen Reiter verloren. | Zu den letzten drei Aufrufen siehe [Entitäten](#entities). |
| `LIVE_CALL_ENTITY_TICK`, `LIVE_CALL_ITEM_COME` | Die mit `live_entity_watch` angeforderten Benachrichtigungen. | |
| `LIVE_CALL_LIVING_DROPS` | Ein Mob ist gestorben. | Das Byte 1, gefolgt von den Stapeln, die er anstelle seiner üblichen Beute fallen lässt. |
| `LIVE_CALL_CONTAINER_READ`, `LIVE_CALL_CONTAINER_MAY`, `LIVE_CALL_CONTAINER_FITS`, `LIVE_CALL_CONTAINER_SET` | Ein Trichter, Spender oder Werker greift auf einen Block des Plugins zu. | Siehe [Behälter](#containers-and-stacks). |
| `LIVE_CALL_MAP_MARK_CHECK` | Eine Karte wurde an einer Markierung des Plugins neu gezeichnet. | Siehe [Markierungen auf Karten](#marks-on-maps). |
| `LIVE_CALL_CRAFT` | Der Server prüft den Inhalt eines Handwerksfelds gegen einen Rezepttyp des Plugins. | Siehe [Datenpakete](registries.md#in-a-data-pack). |

Die Eingabedaten jedes Aufrufs findest du in der [Referenz](api/types.md#livecall). Gibt es im SDK einen passenden Datensatz wie `BlockUseCall` oder `LiveMenuCall`, lies die Eingabe mit dessen Methode `read(input, at)`. Für die übrigen Eingaben verwendest du `u32_le` und `u64_le` aus `std.bytes`. Ohne Antwort fährt der Server fort, als wäre das Plugin nicht vorhanden. Rufe `invocation_output` daher nur auf, wenn du eine Antwort hast. Beginnt die Antwort mit der Angabe, ob das Plugin den Aufruf verarbeitet hat, belegt diese Angabe ein Byte.

Die Eingabe für einen Chunk enthält zunächst 16 Byte für Welt und Chunk und danach 16 Byte pro Blockentität.

```calx
fn places(input: List<u8>) -> List<(i32, i32, i32)> {
    var all = List<(i32, i32, i32)>()
    var at = 16usize
    while at + 16 <= input.len() {
        all.push((i32.wrap(u32_le(input, at)), i32.wrap(u32_le(input, at + 4)), i32.wrap(u32_le(input, at + 8))))
        at += 16
    }
    return all
}
```

## Lebenszyklus einer Instanz {#the-life-of-an-instance}

1. **Laden.** `part_load` läuft im regulären Heap, bevor eine Welt geöffnet ist. Registriere hier Blöcke, Gegenstände, Befehle und Kanäle. Die Instanz hat keinen Zugriff auf die dort im Speicher abgelegten Daten.
2. **Start.** Sobald die Welten geöffnet sind, wird die Instanz erzeugt und erhält `start`. Danach folgen `chunk_load` für jeden geladenen Chunk mit Blockentitäten des Plugins, `entity_load` für jede Entität eines Plugin-Typs und `player_join` für jeden Spieler.
3. **Betrieb.** Die Instanz verarbeitet Ticks, Callbacks und weitere Aufrufe.
4. **Beenden.** Der Server schließt die offenen Menüs des Plugins und sendet für jedes Menü `menu_close`. So können Spieler den Stapel am Mauszeiger zurückerhalten. Vor dem letzten Speichern folgen `save` und dann `stop`. Beim Beenden des Servers wird der Speicher freigegeben.

Bei einem `/restart` mit vorbereitetem Ersatzprozess übernimmt dieser die Welt. Die alte Instanz erhält zuvor `save`, aber kein `stop`. Der neue Prozess startet eine eigene Instanz. Schlägt der Neustart fehl, läuft die alte Instanz mit ihrem gesamten Speicherinhalt weiter. Spieler bleiben im Spiel. Wer die Mod des Plugins nutzt, behält Kanäle und IDs. Haben sich die Registrierungen der Plugins oder die über `pack_registry_send` gesendeten Daten geändert, durchlaufen alle Spieler erneut die Konfiguration und sehen kurz einen Ladebildschirm.

`/plugin reload` ersetzt die Instanz. Wie beim Herunterfahren erhält die alte Instanz `menu_close` für ihre offenen Menüs, `entity_save` für ihre Entitäten sowie `save` und `stop`. Danach läuft `on_unload` ohne die Instanz im regulären Heap. Die neue Instanz erhält im globalen Gültigkeitsbereich den Aufruf vom Typ `CALL_KIND_RELOAD`, sofern der Plugin-Teil ihn weiterleitet. Wie nach einem Neustart folgen `start` und für alle vorhandenen Chunks, Entitäten und Spieler die jeweiligen Aufrufe `chunk_load`, `entity_load` und `player_join`. Wird die neue Version abgelehnt, nachdem die alte bereits angehalten wurde, ist deren Speicherinhalt noch vorhanden. Sie erhält erneut `start` und alle Folgeaufrufe. Setze deshalb bei `start` den gesamten Zustand zurück. Registriert ein Plugin Blöcke, kannst du es nur unter den in den [Regeln zum Neuladen](reloading.md#when-its-refused) genannten Bedingungen neu laden.

### Ticks {#ticks}

Der Server ruft `level_tick` nacheinander für jede Welt auf, direkt nach dem Tick ihrer Blockentitäten. Der Aufruf entfällt, wenn du die Ticks mit `/tick freeze` anhältst oder wenn sich seit 300 Ticks kein Spieler in der Welt befindet und keine Chunks zwangsweise geladen bleiben. `tick_end` erfolgt einmal pro Tick, auch bei angehaltenen Ticks. Verarbeite Maschinen in `level_tick`. Sende Änderungen und hole die Ergebnisse von Dateilesevorgängen in `tick_end` ab.

Nicht jeder geladene Chunk wird in jedem Tick verarbeitet. `live_chunk_state` liefert eine Bitmaske. 1 bedeutet vollständig geladen, 2 bedeutet, dass Blöcke Ticks erhalten, und 4, dass Entitäten Ticks erhalten. Prüfe wie in Vanilla das Bit 2, bevor du eine Blockentität arbeiten lässt.

`live_chunk_pause` lässt einen Chunk stillstehen, etwa für eine wartende Arena oder ein Grundstück, auf dem niemand ist. Spieler sehen ihn weiterhin, können ihn betreten und verändern und von dem absteigen, was unter ihnen stillsteht. Seine Entitäten, Blockentitäten, geplanten Ticks und zufälligen Ticks halten an. Dort erscheinen keine Mobs, weder auf natürliche Weise noch als Patrouillen, Phantome, Katzen, Belagerungen oder fahrende Händler. Seine eigenen Mobs despawnen nicht, zählen aber weiterhin zu den Mob-Obergrenzen. Das gilt ab dem nächsten Tick der Welt, und solange enthält `live_chunk_state` das Bit 8, egal welches Plugin ihn pausiert hat. Dieses Bit kann auch bei einem nicht geladenen Chunk gesetzt sein. Prüfe deshalb das Bit 1, um zu erfahren, ob er geladen ist, und nicht, ob das Ergebnis 0 ist. Wenn in einem Chunk nie etwas ticken darf, pausiere ihn, bevor er geladen wird.

In einem pausierten Chunk wird außer Spielern nichts weggeschoben, weder durch Zusammenstöße noch durch Explosionen. Ein Mob behält seine Schadensabklingzeit. Nach einem Treffer bewirken weitere gleich starke Treffer daher nichts, bis der Chunk weiterläuft. Ein dort fallen gelassener Gegenstand lässt sich bis dahin nicht aufheben. Clients bewegen fallende Gegenstände und Pfeile von sich aus weiter, sodass Spieler sie weiterfliegen sehen können. Ein Plugin kann je Welt höchstens 65.536 Chunks pausieren, geladen oder nicht. Für einen weiteren gibt `live_chunk_pause` `budget_exceeded` zurück.

Läuft ein Chunk weiter, haben seine geplanten Ticks und Trichter noch so viel Zeit wie vorher. Reihenfolge und Abstände von Redstone bleiben also erhalten. Was als Spielzeit gespeichert ist, läuft währenddessen weiter, etwa die Abklingzeiten von Prüfungs-Spawnern und Tresoren. Schutzbereiche anderer Plugins verhindern keine Pause. Pausen bleiben bestehen, wenn ein Aufruf fehlschlägt und die Instanz neu startet, und auch bei einem Neuladen. Setze deshalb bei `stop` fort, was die neue Version vielleicht nicht mehr pausieren will. Sie werden nicht gespeichert, also setze sie bei `start` erneut.

### Chunks {#chunks}

`chunk_load` und `chunk_unload` erhältst du nur für Chunks mit Blockentitäten deines Plugins. Lies bei `chunk_load` jede davon mit `live_block_entity_read` aus. Stelle die nicht gespeicherten Werte wieder her, also die Signale von `live_signal_set` und die Begrenzungsquader von `live_block_boxes`. Schreibe bei `chunk_unload` die Änderungen und entferne die Blockentitäten aus dem Speicher der Instanz. Während dieses Aufrufs kannst du die Blockentitäten noch lesen und schreiben. Zugriffe auf die Blöcke des Chunks liefern bereits `not_found`.

Eine Struktur oder Maschine, die sich über mehrere Chunks erstreckt, kann zum Teil geladen sein. Für einen unvollständig geladenen Chunk liefern `live_block_get` und `live_blocks_read` den Status `not_found`. Behandle das nicht als Luft. Frage erneut nach, sobald der Chunk geladen ist.

### Speichern {#saving}

Der Inhalt des Arbeitsspeichers wird nicht automatisch gesichert. So speicherst du die einzelnen Daten dauerhaft.

| Daten | Speicherort |
| --- | --- |
| Blockzustand | In der Blockentität mit `live_block_entity_write` |
| Zustand einer Entität | An der Entität mit `live_entity_keep` |
| Kartenmarkierung | Auf der Karte mit `live_map_mark` |
| Eigene Daten des Plugins | In einem Datensatz mit `data_write` oder in einer Datei mit `async_file` |

Eine Blockentität in jedem Tick zu schreiben ist langsam. Markiere sie als geändert und schreibe sie erst bei Bedarf, also bei `save`, `stop`, `chunk_unload`, `chunk_watch` und `block_entity_read`. Der letzte Aufruf sorgt dafür, dass `/data get block` und `/clone` den aktuellen Zustand sehen.

Eine Änderung mit `data_write` wird nur übernommen, wenn der zugehörige Aufruf erfolgreich ist. Beim Herunterfahren bricht der Server laufende Dateizugriffe ab. Warte mit dem Schreiben einer Datei deshalb nicht bis `stop`.

### Fehler {#faults}

Löst ein Aufruf eine Panic aus oder überschreitet er sein Zeitbudget, bricht der Server ihn ab und gibt den Speicher der Instanz frei. Änderungen an der Welt über `live_*` bleiben bestehen. Anforderungen an die reguläre API verwirft der Server und offene Menüs der Instanz schließt er. Beim nächsten Aufruf erzeugt und startet er wie oben beschrieben eine neue Instanz, meist noch im selben Tick. Nach einer Zeitüberschreitung geschieht das im nächsten Tick. Auch Ereignisse und Aufgaben laufen in der Instanz. Ein Fehler darin beendet sie ebenfalls. Ihr Speicherinhalt geht ohne `save` verloren.

Auch ein negativer Rückgabestatus gilt als Fehler. In diesem Fall bleibt der Speicher jedoch erhalten. Dieselbe Instanz erhält erneut `start`, `chunk_load` und die weiteren Aufrufe. Setze deshalb bei `start` alles zurück, sonst ist jede Blockentität doppelt vorhanden. Am besten vermeidest du negative Rückgabewerte ganz. Protokolliere den Fehler und gib wie im Beispiel 0 zurück.

Nach 5 Fehlern innerhalb von 60 Sekunden wird das Plugin bis zum nächsten Serverneustart [deaktiviert](capabilities-and-budgets.md#faults). Da der Server keine Aufrufe mehr ausführt, erhält die Instanz weder `save` noch `stop`. Alle Daten, die sie noch nicht in Blockentitäten, Entitäten oder Datensätze geschrieben hat, gehen verloren. Ihre Blöcke bleiben stehen, sind aber inaktiv. Auch ihre Entitäten bleiben. Gehören sie zu einem Typ, für den `live_entity_spawn_data` verwendet wurde, sendet der Server sie jedoch nicht mehr an Clients mit der zugehörigen Mod. Ausgenommen sind Clients, die sie bereits haben, und Entitäten, deren Daten seit dem Laden ohne `when_seen` angegeben wurden.

## Was eine Änderung auslöst {#what-a-change-sets-off}

Der Server stellt die Callbacks für Blöcke des Plugins in eine Warteschlange. Sobald der auslösende Schritt endet, arbeitet er sie der Reihe nach ab. Ein Schritt kann die Verarbeitung eines Spielerpakets, ein Befehl oder ein geplanter Tick sein. In einer Funktion ist jeder Befehl ein eigener Schritt. Live-Aufrufe lassen sich nicht verschachteln. Deshalb müssen auch die durch eigene Änderungen des Plugins ausgelösten Callbacks warten. Du hast zwei Möglichkeiten, sie zu verarbeiten.

- Hole sie noch während des Aufrufs direkt nach der Änderung mit `live_event` ab. Du erhältst den ersten wartenden Callback mit 8 Byte für das Ziel und anschließend den üblichen Eingabedaten. Ist die Warteschlange leer, erhältst du nichts. Der Server geht die Welten der Reihe nach durch und liefert innerhalb einer Welt den ältesten Eintrag zuerst. Beim Ziel 0 ist ein Reiter von einer Entität des Plugins abgestiegen. Dann folgen `LIVE_CALL_ENTITY_DISMOUNT` und die zugehörigen Eingabedaten.
- Warte ab. Alles, was du nicht abgeholt hast, erhältst du nach Ende des Aufrufs als eigene Aufrufe. Bei einem Sturz mit Fallschaden kommt `fall_on` immer auf diesem Weg, da der Server auf die Antwort wartet.

`drops` kommt vor `remove` des Blocks. Die Instanz hat also noch ihre Daten zur Blockentität, obwohl der Server seine bereits entfernt hat. Holst du den Callback mit `live_event` ab, kannst du nicht darauf antworten. Lass die Stapel selbst mit `live_item_spawn` fallen. Bei einem eigenständigen Aufruf gibst du die Stapel als Antwort zurück.

Wenn du die Callbacks direkt abholst, bleibt die Reihenfolge von Vanilla erhalten. Dort sind die Nachbarblöcke nach `setBlock` bereits benachrichtigt.

```calx
/// Sets a block, then deals with what that set off among the plugin's blocks.
fn set_block(c: LiveCtx, world: World, x: i32, y: i32, z: i32, state: u32) ! AbiError {
    _ = try c.live_block_set(world, x, y, z, state, BLOCK_UPDATE_NEIGHBORS | BLOCK_UPDATE_CLIENTS)
    var due = List<(u64, List<u8>)>()
    loop {
        let one = try c.live_event()
        if one.is_empty() { break }
        due.push((u64_le(one, 0), one[8..].copy()))
    }
    // Take them all before acting on any, since acting sets off more.
    for (target, input) in due { try happened(c, target, input) }
}
```

In beiden Fällen kann der Block inzwischen ersetzt oder entfernt worden sein. Prüfe ihn also, bevor du darauf zugreifst. Auch eine im Callback genannte Entität kann noch im selben Tick verschwinden und lässt sich dann nicht mehr auslesen.

Lösen Callbacks einander aus, bricht der Server die Kette nach 512 Aufrufen pro Welt ab und protokolliert eine Warnung.

Du erhältst nur die Callbacks, die in der Blockdefinition unter `callbacks` stehen. Fehlt dort `neighbor`, erhält der Block keine Benachrichtigungen über Nachbarblöcke.

Auch folgende Benachrichtigungen kommen erst nach dem auslösenden Aufruf. Für hinzugefügte oder entfernte Entitäten erhältst du `entity_load` und `entity_unload`, für ein anderweitig geschlossenes Menü `menu_close` und für einen getöteten Mob `living_drops`. Der Server meldet dem Plugin weder `live_menu_close` noch die mit `live_block_entity_write` geschriebenen Daten zurück.

## Blöcke {#blocks}

Eine Position besteht aus drei `i32`-Werten nach dem Handle der Welt. Die meisten Aufrufe liefern die Welt mit. `live_worlds` listet die Welten auf, mit `world_by_name("minecraft:overworld")` findest du eine bestimmte Welt.

| Funktion | Wirkung |
| --- | --- |
| `live_block_get`, `live_blocks_read` | Lesen einen Blockzustand oder einen Quader mit bis zu 4096 Blockzuständen aus. |
| `live_block_set` | Setzt einen Zustand wie `setBlock` in Vanilla mit den Flags `BLOCK_UPDATE_*`. Gibt false zurück, wenn sich nichts ändert. |
| `live_block_break` | Baut einen Block mit Partikeln, Geräusch und auf Wunsch Beute ab. |
| `live_block_update` | Benachrichtigt Nachbarblöcke, Komparatoren oder Clients über eine Blockänderung. Die Auswahl erfolgt über `LIVE_UPDATE_*`. |
| `live_block_shape`, `live_survives` | Ermitteln, welchen Zustand ein Block neben einem anderen annehmen würde und ob er an einer Position bestehen kann. |
| `live_block_boxes` | Legt für einen einzelnen Block eigene Kollisions- und Umrissquader fest, sofern seine Definition `own_shape` enthält. Ist `collision` im Blockzustand leer, bestimmen die Quader nur den Umriss. Der Block bleibt durchlässig. |
| `live_signal`, `live_signal_set` | Lesen ein Redstone-Signal aus und setzen die Signale, die ein Block des Plugins ausgibt. |
| `live_tick_schedule`, `live_fluid_tick` | Planen einen Tick für den Block oder die Flüssigkeit an einer Position. Blockticks lassen sich bis zu 72000 Ticks im Voraus planen. |
| `live_block_entity_read`, `live_block_entity_write`, `live_block_entity_client` | Lesen und schreiben die gespeicherten Daten einer Blockentität und die Daten für Clients. |
| `live_sign_editor`, `live_sign_editor_set` | Die Reservierung eines geladenen Schilds lesen, setzen oder aufheben. Sie öffnet kein Fenster und bleibt nur im Speicher. Der Server prüft eingereichten Text weiterhin. Der Editor öffnet sich, wenn der Spieler das Schild anklickt oder das Plugin das Paket mit `raw_packets` sendet. |
| `live_chunk_state`, `live_chunk_watchers` | Ermitteln den Ladezustand eines Chunks und die Spieler, die ihn sehen. |
| `live_chunk_pause` | Lässt einen Chunk stillstehen oder weiterlaufen. |
| `live_drops`, `live_tree` | Ermitteln, welche Beute ein Block fallen lassen würde und was aus einem Setzling wachsen würde. |
| `live_block_projectile` | Lässt einen Vanilla-Block auf ein Projektil reagieren. |
| `live_block_placed` | Führt die Aktionen nach dem Platzieren eines Blocks aus, etwa das Platzieren der zweiten Betthälfte. Rufe diese Funktion nach `live_block_set` auf. |

Übergibst du `live_block_set` den bereits vorhandenen Zustand, passiert nichts. Ein anderer Zustand desselben Blocks erhält die Blockentität und löst kein `remove` aus. Allerdings erfolgt `place` wie bei `onPlace` in Vanilla. Prüfe deshalb in `place`, ob du den Block schon kennst, oder übergib `BLOCK_UPDATE_SKIP_ON_PLACE`.

Ist bei `remove` das Flag `BLOCK_PLACE_FLAG_SKIP_SIDE_EFFECTS` im Feld `moved` gesetzt, lass nichts aus der Blockentität fallen. `/setblock`, `/fill`, `/clone` und Kolben entfernen Blöcke auf diese Weise, außer im Modus `destroy`. Dasselbe gilt für `live_block_set` mit `BLOCK_UPDATE_SKIP_BLOCK_ENTITY_SIDEEFFECTS`.

Die mit `live_signal_set` gesetzten Signale ersetzen die des Blockzustands. `weak` und `strong` verwenden 4 Bit pro Seite. Die niedrigsten Bits gehören zu Seite 0 (unten). `analog` ist der Wert, den ein Komparator liest, also 0 bis 15 oder −1 für kein Signal. Damit der Komparator den Block überhaupt berücksichtigt, muss dessen Definition `analog: 1b` enthalten. Die Funktion benachrichtigt niemanden. Rufe anschließend `live_block_update` mit `LIVE_UPDATE_NEIGHBORS` oder `LIVE_UPDATE_COMPARATORS` auf.

### Blockentitäten {#block-entities}

Der Block gibt seinen Blockentitätstyp in `block_entity` an und der Typ den Block in `blocks`. Der Server erzeugt und entfernt die Blockentität zusammen mit dem Block. Du musst sie also nicht selbst erzeugen. Die Instanz hält für jede Blockentität ein eigenes Struct, das sie über Welt und Position zuordnet.

`live_block_entity_write` erwartet die zu speichernden Daten und die Daten für Clients, jeweils als namenloses binäres NBT-Compound. Eine leere Bytefolge lässt den jeweiligen Teil unverändert. Jeder Schreibvorgang ersetzt das gesamte Compound. Schreibe es deshalb immer vollständig. Mit `send` erhalten alle Spieler, die den Chunk sehen, sofort den Clientteil.

```calx
/// Saves a machine, and shows it to those who see it.
fn write_machine(c: LiveCtx, world: World, x: i32, y: i32, z: i32, heat: i32, lit: bool) ! AbiError {
    try c.live_block_entity_write(world, x, y, z, try nbt("\{heat: {heat}\}"), try nbt("\{lit: {lit}\}"), true)
}
```

Befehle, Strukturen und Gegenstände können ohne Rückfrage NBT-Daten in eine Blockentität schreiben. `block_entity_data` meldet das und liefert die Daten nach 24 Byte für Welt, Position und Zustand. Normalerweise folgt der Aufruf auf `place`. Bei `/setblock` und `/fill` mit `strict` entfällt jedoch `place`. Übernimm daher auch hier Blockentitäten, die du noch nicht kennst. Seit API 1.173 gilt das auch für `live_block_entity_write` eines anderen Plugins, und dessen `live_block_entity_read` fragt vorher mit `block_entity_read`. So nimmt ein Plugin, das Blöcke bewegt, auch mit, was du im Speicher hältst.

### Spawner {#spawners}

Ab API 1.158 liest du einen geladenen Monsterspawner mit `LiveSpawner.read` (`live_spawner`) und eine geladene Spawner-Lore mit `read_cart` (`live_cart_spawner`). `player_in_range` prüft, ob ein Spieler die Bedingungen erfüllt. `spawner_blocks_work` gibt die Spielregel getrennt an. Das Beispiel verlängert eine kurze Restzeit auf 200 Ticks. Ein ausstehender Reset bleibt erhalten.

```calx
import calcite.{AbiError, BlockPos, LiveCtx, World}
import calcite.spawners.{LiveSpawner}

pub fn slow_spawner(ctx: LiveCtx, world: World, pos: BlockPos) -> bool ! AbiError {
    var spawner = try LiveSpawner.read(ctx, world, pos)
    if spawner.settings.delay >= 0 and spawner.settings.delay < 200 {
        spawner.settings.delay = 200
    }
    return try spawner.edit(ctx, world, pos)
}
```

Verwende `edit` (`live_spawner_edit`) oder `edit_cart` (`live_cart_spawner_edit`) für dasselbe Ziel. Beide senden nur geänderte Zahlenwerte und geben false zurück, wenn sich nichts ändert. Hast du `next_spawn` oder `potentials` geändert, schlägt `edit` mit `bad_argument` fehl.

`LiveSpawner.reset` (`live_spawner_reset`) und `reset_cart` (`live_cart_spawner_reset`) setzen die Wartezeit sofort. Bei mindestens einem positiven Gewicht wird der nächste Spawn ausgelost. Der Reset sendet Ereignis 1 ohne Spawnversuch. Verhindert ein Schutz die Änderung oder den Reset, liefert der Aufruf `conflict`. Auch eine Lore, die eine andere Region tickt, liefert `conflict`, selbst beim Lesen. Ist das Ziel nicht geladen oder kein Spawner, kommt `not_found`.

`LiveTrialSpawner.read` (`live_trial_spawner`) gibt nur Lesezugriff auf den Prüfungsspawner. `normal` und `ominous` enthalten jeweils die geltenden Regeln in `rules`, ihre Herkunft in `source` und den gegebenenfalls gespeicherten Schlüssel in `key`. Bei `TrialSource.Missing` hat ein Neuladen den Eintrag entfernt, während der Block geladen war, und es gelten die Ersatzregeln. Ein Name, den es beim Laden des Blocks nicht gab, erscheint als `Default`. Spätere Versionen können weitere Quellen hinzufügen, die als `Other` erscheinen. `can_spawn` prüft nur Schwierigkeitsgrad und Spielregeln. Alle drei Lesezugriffe ergeben bei mehr als 1 MiB Daten `budget_exceeded`.

## Entitäten {#entities}

| Funktion | Wirkung |
| --- | --- |
| `live_entities`, `live_entity` | Liefern die nach `LIVE_ENTITIES_*` gefilterten Entitäten in einem Quader oder eine einzelne Entität als `LiveEntity`. |
| `live_entity_by_uuid`, `live_entity_numbered` | Suchen eine Entität anhand ihrer UUID oder der Netzwerk-ID aus einem Clientpaket. |
| `live_player_hook`, `live_hook_pull` | Suche den Haken des Spielers und ziehe an der Leine, ohne sie einzuholen. Ohne Fang ergibt das false. |
| `live_hook_retrieve` | Hole diesen Wurf mit der Angel in Hand 0 oder 1 ein. Der Aufruf verarbeitet den Fang und gibt den Haltbarkeitsverlust zurück. Wende die Abnutzung bei Bedarf selbst an. Es wird nie neu ausgeworfen. Dabei wird kein Geräusch abgespielt. |
| `live_hook_state`, `live_hook_timer_set`, `live_hook_restart`, `live_hook_edit` | Lies einen Wurf aus, ändere, wie lange es dauert, bis ein Fisch kommt, anbeißt oder entkommt, lass den Wurf neu auf einen Fisch warten oder lege fest, woraus seine späteren Wartezeiten gezogen werden. Siehe [Würfe mit der Angel](entities.md#fishing-casts). |
| `live_projectile_state`, `live_arrow_edit`, `live_projectile_can_hit` | Lies ein Projektil aus, ändere einen Pfeil direkt oder prüfe ein mögliches Ziel. |
| `live_entity_spawn`, `live_item_spawn`, `live_entity_remove` | Erzeugen eine Entität, lassen einen Stapel fallen oder entfernen eine Entität. |
| `live_entity_place`, `live_entity_move`, `live_entity_motion`, `live_entity_level` | Platzieren eine Entität, bewegen sie so weit, wie Blöcke es zulassen, setzen ihre Geschwindigkeit oder bringen sie in eine andere Welt. |
| `live_entity_set` | Setzt über `LIVE_FIELD_*` einen Zahlenwert der Entität, etwa Lebenspunkte in halben Herzen, Brenndauer in Ticks oder Fallstrecke in Blöcken. |
| `live_entity_get` | Liest `LIVE_FIELD_FISHING_MAX_DISTANCE` eines Angelhakens, eines der folgenden Bewegungsfelder oder [was ein Mob gerade tut](entities.md#mob-states). Weitere Werte liefern `live_entity` und `live_entity_read`. |
| `live_mob_link`, `live_mob_link_set` | Die Entität, an die sich ein Mob hält oder hinter der er her ist: das Ziel einer Froschzunge, das Lama davor oder dahinter in der Karawane, der Fisch, dem ein Schwarm folgt, das Ziel eines Mobs, das Ziel jedes Kopfes eines Withers. |
| `live_mob_spot`, `live_mob_spot_set` | Der Block, den sich ein Mob merkt: der Plattenspieler eines Hilfsgeists, das Flugziel einer Fledermaus, der Schatz eines Delfins. Typen dafür findest du unter [Mob-Zustände](entities.md#mob-states). |
| `live_entity_read`, `live_entity_write` | Lesen die gespeicherten Daten aus oder führen sie wie `/data` mit neuen Daten zusammen. Langsamer als die übrigen Funktionen. |
| `live_entity_kept`, `live_entity_keep` | Lesen und schreiben eigene Daten des Plugins, die zusammen mit einer beliebigen Entität gespeichert werden. |
| `live_entity_hurt`, `live_entity_attacked`, `live_entity_effect`, `live_entity_event`, `live_entity_swing` | Fügen Schaden zu, lösen die Folgen eines Angriffs aus, verleihen oder entfernen einen Effekt, senden ein Entitätsereignis an Clients oder lassen die Entität den Arm schwingen. |
| `live_entity_sounds` | `EntitySounds.read(ctx, who)` in `calcite.sounds` liest auch bei stummgeschalteten Entitäten die eingestellten Geräusche. Gib die Schadensart als letztes Argument an, um das Verletzungsgeräusch zu ermitteln. `fall(5)` wählt das Geräusch eines schweren Sturzes. |
| `live_entity_hurt_animation` | Zeigt den Treffer sofort ohne Schaden. Die Argumente sind dieselben wie bei `entity_hurt_animation`. |
| `live_entity_ride`, `live_entity_riders`, `live_entity_seat`, `live_entity_held` | Steuern das Reiten und liefern Informationen zu Reitern und Sitzpositionen. |
| `live_raider`, `live_raider_join`, `live_raider_leave` | Vor der Verwendung der Überfall-ID `raid_status` prüfen. Vor einem Wechsel erst den bisherigen Überfall verlassen. Mit false bei `live_raider_leave` holt ein naher Überfall den Angreifer nicht zurück. Eine Schutzregel beim Angreifer oder im Zentrum des Überfalls kann die Änderung verhindern. |
| `live_raids`, `live_raid_heroes`, `live_raid_set` | Die Überfälle einer Welt, wer in einem gekämpft hat, und seine Omenstufe oder die Zahl seiner Wellen. `Raids` in `calcite.raids` findet einen nach ID oder Ort. Eine Schutzregel im Zentrum des Überfalls kann eine Änderung ablehnen. |
| `live_entity_stack`, `live_entity_stack_set` | Lesen oder ändern über `LIVE_SLOT_*`, was die Entität hält, trägt oder selbst als Stapel darstellt. `LIVE_SLOT_ITEM` liest oder ersetzt den ganzen Stapel samt Komponenten. Ein Rahmen oder ein kleiner oder großer Feuerball nimmt einen Gegenstand an. Beim Leeren bekommt ein Feuerball wieder eine Feuerkugel. Bei einem Pfeil oder Dreizack wird der aufhebbare Stapel auf den Standard zurückgesetzt. Bei einer Gegenstandsanzeige bleiben die anderen Einstellungen erhalten. Dieser Platz öffnet kein Fahrzeuginventar. Vor 1.93 erreichte er nur fallengelassene Gegenstände und Plugin-Typen. Alle anderen ergeben `bad_argument`, auch andere geworfene Gegenstände. Ein Dreizack im Flug behält die Treue und den Glanz, mit denen er geworfen wurde. |
| `live_entity_slot`, `live_entity_client`, `live_entity_spawn_data`, `live_entity_extra` | Bestimmen, was Clients über die Entität erfahren. Dazu gehören synchronisierte Werte, Daten beim ersten Sichtkontakt, ein eigenes Spawn-Paket der Mod und synchronisierte Werte für fremde Entitäten. |
| `live_entity_box`, `live_entity_through`, `live_entity_block_effects` | Betreffen den Begrenzungsquader, einen Block, den die Entität durchquert, und die Wirkung der Blöcke, in denen sie sich befindet. |
| `live_entity_watch` | Fordert `entity_load`, `entity_unload` und `entity_tick` für Vanilla-Entitäten eines bestimmten Typs oder `item_come` an. |
| `live_watchers` | Listet die Spieler auf, die die Entität sehen. |
| `live_collide`, `live_clip`, `live_clip_hits` | Ermitteln, wie weit sich ein Quader bewegen kann und worauf eine Linie trifft. |

`live_clip` liefert weiterhin einen einzelnen `LiveHit`. `live_clip_hits` liefert für jeden Treffer einen `LiveRayHit` mit `fluid` gleich 0 für einen Block oder 1 für eine Flüssigkeit. Eine Zelle kann beide Treffer liefern, den näheren zuerst. Bei genau gleichem Abstand kommt der Block zuerst. Ohne Flüssigkeiten bleiben die Blocktreffer unverändert. Die Endpunkte bleiben fest, nicht verfügbare Zellen werden übersprungen.

`Ray.directed` nimmt Startpunkt, Richtung ungleich null und eine endliche Reichweite in Blöcken entgegen. `Ray.first_block` übergibt jeden Block- oder Flüssigkeitstreffer als `LiveRayHit` an deinen Filter und liefert den ersten passenden Treffer als `LiveRayHit?`. Das Beispiel `first_water` ignoriert Blöcke, auch Wände.

`Ray.first` prüft auch die Boxen, die `live_entities` für die Maske liefert. Beide Listen werden vor den Filtern gelesen. Liegt der Start in einer Entitätsbox, ist der Treffer der Startpunkt ohne Seite. Eine Linie der Länge null hat kein Ziel. Mit `padding` von 0 bis 4096 erweiterst du nur die Entitätsboxen.

Das Ergebnis kann `RayTarget.Block(LiveRayHit)`, `RayTarget.Fluid(LiveRayHit)` oder `RayTarget.Entity` sein. Eine Entität hat nur Vorrang, wenn sie um mehr als `1e-7` Blöcke näher liegt als der akzeptierte Block- oder Flüssigkeitstreffer. Schließe bei einem Strahl aus den Augen eines Spielers diesen Spieler aus, wie in `aim`.

`inside` ist 1, wenn die Form den Punkt bei einem Tausendstel der ursprünglichen Strecke enthält. Dieser Punkt bleibt im Ergebnis. Nur für den Vergleich der Entfernungen setzt `Ray.first` diesen Treffer auf Abstand null, wenn der Start in der getroffenen Zelle liegt. Die unteren Grenzen gehören zur Zelle, die oberen nicht.

```calx
import calcite.{AbiError, LIVE_CLIP_FLUID_WATER, LIVE_ENTITIES_LIVING, LIVE_ENTITIES_PLAYERS, LiveCtx, LiveRayHit, Player, Vec3, World}
import calcite.rays.{Ray, RayTarget}

pub fn first_water(ctx: LiveCtx, world: World, eye: Vec3, look: Vec3) -> LiveRayHit? ! AbiError {
    var ray = try Ray.directed(eye, look, 24.0)
    ray.fluids = LIVE_CLIP_FLUID_WATER
    return try ray.first_block(ctx, world, |hit| hit.fluid == 1)
}

pub fn aim(ctx: LiveCtx, player: Player, look: Vec3) -> RayTarget? ! AbiError {
    let me = try ctx.live_player(player)
    let eye = Vec3 { x: me.x, y: me.eye_y, z: me.z }
    var ray = try Ray.directed(eye, look, 24.0)
    ray.fluids = LIVE_CLIP_FLUID_WATER
    let kinds = LIVE_ENTITIES_LIVING | LIVE_ENTITIES_PLAYERS
    return try ray.first(ctx, World { raw: me.world }, kinds, |_| true, |other| other.entity != me.entity)
}
```

`source` gibt den Lautstärkeregler aus `SoundSource` an. Ein Zombie hat einen eigenen Laut für `step`. Fehlt `step`, prüfe `step_from_block`. Bei einem Spieler ist der Wert `true`, also bestimmt der Block unter den Füßen das Geräusch. Bei einer Biene ist er `false`, denn sie hat kein gewöhnliches Schrittgeräusch. Nur Mobs haben `volume` und `ambient_interval`. Das Intervall wird in Ticks angegeben. Eine Schaufensterpuppe hat keines der beiden Felder.

`ambient` hängt vom aktuellen Zustand der Entität ab. Ein Ertrunkener im Wasser liefert `minecraft:entity.drowned.ambient_water`. Würde das Spiel einen Laut zufällig auswählen, liefert die Abfrage den üblichen Laut. Sie ändert keinen Zustand und zieht keine Zufallszahlen. Ein Skelettpferd liefert `minecraft:entity.skeleton_horse.swim` für `swim`. Ein gültiges Körperteil des Drachen hat die allgemeinen Schwimm- und Platschgeräusche, aber keine Rufe des Drachen.

Ab API 1.130 gibt `ctx.live_entity_get(e, LIVE_FIELD_AIR_DRAG)` den Anteil der vertikalen Geschwindigkeit an, der in der Luft erhalten bleibt. `LIVE_FIELD_DEFAULT_GRAVITY` ist in Blöcken pro Tick zum Quadrat angegeben und enthält aktuelle Attributmodifikatoren. Eine Lore hat 0,04, im Wasser 0,005, und Tintenfische haben immer 0,08. `LIVE_FIELD_GRAVITY` ist dieselbe Zahl oder 0, solange die Schwerkraft abgeschaltet ist. Diese schreibgeschützten Werte gelten vor Effekten wie sanftem Fall. Die nächste Geschwindigkeit lässt sich daraus allein nicht ableiten.

Die drei Felder gelten für Mobs, Rüstungsständer, fallengelassene Gegenstände, Erfahrungskugeln, gezündetes TNT, fallende Blöcke, Boote, Loren, Pfeile, Dreizacke und gewöhnliche Wurfgeschosse einschließlich Lamaspucke. Andere Entitäten wie Spieler, Feuerkugeln, Raketen, Angelhaken und eigene Typen ergeben `unsupported`. Prüfe nach dem Entfernen auf `stale_handle`.

`live_entity_swing_animation(entity, hand, kind, duration, to_self)` hat dieselben Argumente wie `entity_swing` und wirkt sofort. In der ersten Hälfte eines Schwungs ist kein weiterer möglich. Auch der Gegenstand in der Hand des Spielers kann ihn verhindern. `live_entity_swing` führt weiterhin einen Schlag von sechs Ticks aus.

Eigene Entitätstypen [registrierst](registries.md#what-can-be-registered) du beim Laden. Wie bei einer Blockentität hältst du den Zustand in einem Struct im Arbeitsspeicher und speicherst dauerhafte Daten mit `live_entity_keep`. Bei `entity_unload` ist es dafür schon zu spät. Speichere die Daten entweder bei jeder Änderung oder antworte auf `entity_save` mit den zu speichernden NBT-Daten. Dieser Aufruf erfolgt unmittelbar vor dem Speichern oder Auslesen der Entität.

```calx
/// Puts a cart of the plugin's at a place, with what it carries kept on it.
fn add_cart(c: LiveCtx, kind: RegistryEntry, world: World, x: f64, y: f64, z: f64, load: i32) -> Entity ! AbiError {
    let cart = try c.live_entity_spawn(world, kind, Location { world: world.raw, x: x, y: y, z: z, yaw: 0.0f32, pitch: 0.0f32 }, [])
    try c.live_entity_keep(cart, try nbt("\{load: {load}\}"))
    return cart
}
```

Handles bleiben gültig, solange die Entität in ihrer Welt bleibt. Wechselt sie die Welt, entsteht dort eine neue Entität mit einem neuen Handle, das `live_entity_level` zurückgibt. Spieler behalten ihr Handle. Sobald eine Entität verschwunden ist, liefert `live_entity` den Status `not_found` und `live_entity_get` den Status `stale_handle`. Das ist normal. Prüfe bei jedem Zugriff, ob sie noch existiert.

Mit `entity_dismount` kann das Plugin festlegen, wo ein Reiter beim Absteigen landet. Antworte mit einem `Vec3` oder lass die Antwort leer, um dem Server die Wahl zu überlassen. `entity_seen` erhältst du nur für Entitäten, für die du bei `live_entity_spawn_data` die Option `when_seen` angegeben hast. Antworte mit den Nutzdaten für den jeweiligen Spieler. Der Server sendet Entitäten eines Plugin-Typs erst nach `entity_load` an die Clients. So kommen alle dort gesetzten Werte rechtzeitig an, auch bei einer mit `/summon` erzeugten Entität.

### Projektile {#projectiles}

Verwende `calcite.projectiles` in einer nativen Instanz mit der Berechtigung `live`. `ProjectileState.read` liefert die Familie, die optionale Besitzer-UUID und die Flugflags. Eine Familie, die ein späterer Server hinzufügt, kommt als `Other` mit ihrer Nummer. Die Besitzer-UUID kann aus lauter Nullen bestehen. Nicht anwendbare Felder liefern `none`. Zähler mit Vorzeichen behalten den gespeicherten Wert. Bei Pfeilen und Dreizacken zählt `grounded_ticks` die Ticks bis zum Verschwinden. Der Zähler kann zurückgesetzt werden.

Dieses Beispiel erhöht die Leuchtdauer eines Spektralpfeils auf 120 Ticks, wenn er das Ziel jetzt treffen kann. Die Änderung bleibt am Pfeil, auch wenn er später ein anderes Ziel trifft.

```calx
import calcite.{AbiError, Entity, LiveCtx}
import calcite.projectiles.{ArrowEdit, ProjectileState}

pub fn prepare_spectral_arrow(ctx: LiveCtx, projectile: Entity, target: Entity) -> bool ! AbiError {
    let state = try ProjectileState.read(ctx, projectile)
    let ticks = state.glow_ticks else return false
    if ticks >= 120 { return false }
    let allowed = try ProjectileState.can_hit(ctx, projectile, target)
    if not allowed { return false }
    let edit = ArrowEdit { glow_ticks: some(120) }
    return try edit.apply(ctx, projectile)
}
```

`ProjectileState.can_hit` prüft Besitzer, Fahrzeug, Team, bisherige Kontakte und Drachenteile. Der Aufruf löst weder einen Treffer noch ein Ereignis aus und erteilt keine Berechtigung. Reichweite, Schutz und Schaden werden separat geprüft. `projectile_hit_entity` stellt weiterhin eine Trefferanfrage in die Warteschlange.

Verwende `ArrowEdit` für normale Pfeile und Spektralpfeile. Setze mindestens ein Feld. `pickup` akzeptiert 0 (nie), 1 (erlaubt) oder 2 (nur im Kreativmodus). `critical` ist ein Wahrheitswert, `pierce` liegt zwischen 0 und 127 und `base_damage` muss eine endliche Zahl von 0 bis einschließlich 2147483647 sein. Nur Spektralpfeile akzeptieren `glow_ticks` mit einem Mindestwert von 0.

`apply` prüft die gesamte Änderung und bewahrt Bewegung und bisherige Kontakte. Die Methode gibt bei Änderungen true und bei gleichwertigen Werten false zurück. Ein späterer Pluginfehler macht die Änderung nicht rückgängig. Ein ungültiges Handle ergibt `bad_handle`, eine verschwundene Entität `stale_handle` und eine nicht lokale Entität oder eine in einer anderen Welt `out_of_region`. Ein falscher Typ oder eine ungültige Änderung ergibt `bad_argument`, eine pausierte Kontaktverarbeitung `conflict`.

## Spieler {#players}

| Funktion | Wirkung |
| --- | --- |
| `live_player` | Liefert Position, Reichweite, Spielmodus, ausgewählten Slot, Nahrungspunkte, Erfahrungsstufen und Flags als `LivePlayer`. |
| `live_player_stack`, `live_player_stacks`, `live_player_stack_set`, `live_player_give` | Greifen auf das Spielerinventar mit den Slots 0 bis 40 zu. |
| `live_player_cooldown`, `live_player_using` | Betreffen die Abklingzeit eines Gegenstands und das Gedrückthalten der Benutzen-Taste. |
| `live_player_stack_cooldown` | Die Gruppe des Stapels aus `use_cooldown` oder die ID des Gegenstands, falls die Gruppe fehlt. |
| `live_player_grant`, `live_player_stat_add`, `live_player_stat_value` | Erfüllen ein Fortschrittskriterium, erhöhen eine Statistik oder lesen sie aus. |
| `live_player_revoke` | Entzieht ein Kriterium eines Fortschritts oder alle. [`calcite.advancements`](players.md#advancements) liest sie mit ihren Zeitpunkten. |
| `live_player_stat_edit` | Eine Statistik korrigieren, ohne Punkte zu ändern. |
| `live_may_build`, `live_may_build_as`, `live_may_use` | Prüfen, ob Spawnschutz, Weltgrenze und Schutzregeln anderer Plugins einem Spieler auch offline erlauben, einen Block zu ändern, und ob sein Spielmodus das zulässt. |
| `live_guarded` | Prüft, ob die Schutzregeln anderer Plugins dem Plugin selbst Änderungen an einer Position erlauben. |

Jeder Spieler hat zwei Handles. Das Spieler-Handle übergibst du `live_player`, das Handle seiner Entität aus `LivePlayer.entity` den Entitätsfunktionen. Bevor dein Plugin für einen Spieler einen Block ändert, rufe `live_may_build` und `live_may_use` auf, sofern Vanilla das nicht bereits geprüft hat. Bei `live_block_set` führt der Server keine dieser Prüfungen durch. Was ein anderes Plugin mit `world_guards_set` vor Änderungen durch Plugins schützt, bleibt jedoch geschützt. Der Versuch, dort einen Block, eine Entität oder einen Behälter zu ändern, liefert `conflict`. Bei `live_block_set` und `live_block_break` erhältst du false und `live_act` hat keine Wirkung. Eigene Entitäten und Blockentitäten kann das Plugin dort weiterhin ändern, aber keine neuen hinzufügen.

Beim Verschieben nimmt das Plugin etwas in einem Aufruf weg und fügt es in einem zweiten wieder hinzu. Unter Umständen wird nur der erste Aufruf abgelehnt. So könnte eine Maschine am Rand eines geschützten Bereichs in jedem Tick eine ganze Truhe samt Inhalt oder einen herumliegenden Gegenstand duplizieren. Prüfe deshalb vor jeder Entnahme oder Übergabe alle beteiligten Positionen mit `live_guarded`. Behandle geschützte Objekte so, als wären sie nicht vorhanden. Der Rückgabewert 2 bedeutet, dass das Plugin hier nichts ändern darf. Bei 1 sind nur andere Positionen geschützt. Bei 0 gibt es in der ganzen Welt keinen Schutz, sodass eine einzige Abfrage genügt.

Von den Ereignissen anderer Plugins werden während eines Live-Aufrufs `"entity_damage"` und `"entity_heal"` ausgelöst. Ihre Handler können die Wirkung auf Spieler oder Mobs ändern oder verhindern. Verhindern sie einen Treffer, gibt `live_entity_hurt` false zurück. Rückstoß, `entity_hit` und Beute entfallen. Schutzregeln greifen zuerst. Verbieten sie einen Treffer, werden keine Handler aufgerufen. Während eigener Live-Aufrufe bleiben die Handler des Plugins für beide Ereignisse inaktiv. Das gilt auch für Plugins, in deren Dienst der Aufruf gerade läuft oder deren Ereignishandler er ausgelöst hat. Entitäten eines Plugin-Typs lösen diese Ereignisse nie aus und erhalten wie gewohnt ihren Callback `hurt`. Änderungen der Handler werden nach dem Live-Aufruf wirksam. Davon ausgenommen ist, was sie dem getroffenen Spieler geben. Die Handler können dabei weder Chunks laden noch Welten erstellen. Ihre Laufzeit zählt zum Live-Aufruf. `live_explode_with_source` und `live_explode_at` lösen während eines Live-Aufrufs `"explosion"` aus. Die Handler des aufrufenden Plugins laufen dabei nicht. Die Laufzeit der übrigen Handler zählt zum Live-Aufruf.

Klicks erreichen die Instanz, bevor der Server sie verarbeitet. Mit der Antwort 1 gilt der Klick als erledigt. Der Server benutzt keinen Block, platziert keinen Gegenstand und fragt keine weitere Live-Instanz eines anderen Plugins. Antworte daher nur bei Klicks mit 1, die dein Plugin selbst verarbeitet.

### Spielerstatistiken {#player-statistics}

`StatisticKind.Mined` zählt Blöcke. `Crafted`, `Used`, `Broken`, `PickedUp` und `Dropped` zählen Gegenstände. `Killed` und `KilledBy` zählen Entitätstypen. `from_entry` prüft die Registry auch dann, wenn Block und Gegenstand denselben Namen haben.

```calx
import calcite.{AbiError, LiveCtx, Player, RegistryEntry}
import calcite.statistics.{StatisticKind}

pub fn award_uses(ctx: LiveCtx, player: Player, item: RegistryEntry) -> i32 ! AbiError {
    let uses = try StatisticKind.Used.from_entry(ctx, item)
    try uses.award(ctx, player, 2)
    return try uses.value(ctx, player)
}
```

`named` nimmt eine kurze ID oder eine ID mit Namensraum an. Für eingebaute Zähler geht nur der Name, etwa `StatisticKind.Custom.named("jump")`. Der Server prüft den Namen bei jedem Lesen oder Erhöhen. Ein unbekannter Name ergibt `not_found`. Eine bekannte Statistik beginnt bei null.

`award` addiert standardmäßig eins. Bei null oder einem negativen Betrag meldet es `bad_argument`. Der Server begrenzt den Zähler auf `2147483647` und aktualisiert die passenden Scoreboard-Ziele wie gewohnt.

`set_count`, `increase` und `decrease` korrigieren den Zähler und liefern den neuen Wert. Der optionale Vergleichswert berücksichtigt bereits in diesem Tick verdiente Zuwächse. Bei einer Abweichung ergibt sich `conflict`. Zum Addieren oder Subtrahieren ist eine positive Zahl nötig. Ein Ergebnis außerhalb von 0 bis 2147483647 ergibt `bad_argument`. Bei beiden Fehlern bleibt der Wert unverändert.

```calx
import calcite.{AbiError, LiveCtx, Player}
import calcite.statistics.{StatisticKind}

pub fn undo_jump(ctx: LiveCtx, player: Player, displayed: i32) -> i32 ! AbiError {
    let jumps = StatisticKind.Custom.named("jump")
    return try jumps.decrease(ctx, player, expected: some(displayed))
}
```

`add_objective` erstellt ein Scoreboard-Ziel für eine eingebaute Statistik. `none` verwendet den Standardtitel. Ein vorhandenes Ziel bleibt unverändert und der Aufruf liefert `false`. Vergabe und Zurücksetzen wirken sich auf die Punkte aus. Korrekturen lassen sie unverändert. Es kann zu einer anderen Statistik gehören. Ein neues Ziel bleibt bestehen, wenn das Plugin entfernt wird. Nimm deshalb die ID des Plugins in den Namen auf.

## Behälter und Stapel {#containers-and-stacks}

Ein Stapel beginnt mit der Laufzeit-ID des Gegenstands als `u32` und der Anzahl als `i32`, jeweils in Little-Endian-Reihenfolge. Falls vorhanden, folgen die Komponenten als namenlose NBT-Daten. Eine leere Bytefolge steht für einen leeren Stapel. Die Laufzeit-ID entspricht den unteren 32 Bit des Handles, das `id_resolve(REGISTRY_ITEM, ...)` zurückgibt.

| Funktion | Wirkung |
| --- | --- |
| `live_container`, `live_container_read`, `live_container_set` | Ermitteln bei einer Truhe, einem Ofen oder einem anderen Behälter an einer Position die Anzahl der Slots, lesen deren Inhalt oder setzen den Inhalt eines Slots. |
| `live_container_side`, `live_container_may` | Ermitteln, welche Slots von einer Seite aus erreichbar sind und ob sich ein Stapel einlegen oder entnehmen lässt. |
| `live_storage_read`, `live_storage_move` | Greifen über eine Seite auf den Ressourcenspeicher eines anderen Plugins zu, so wie `Storage<T>` der Transfer API von Fabric ihn liest: Ansichten von Gegenständen, Flüssigkeiten oder Energie, Einlegen oder Entnehmen bis zu einer Menge oder nur ermitteln, wie viel bewegt würde. |
| `live_stack_encode`, `live_stack_decode`, `live_stack_json` | Kodieren einen Stapel im Paketformat oder lesen ihn aus einem Paket oder den JSON-Daten eines Rezepts. |
| `live_item`, `live_item_info`, `live_burn_time` | Die Standardkomponenten eines Gegenstands, der Block, den er platziert, und ob er in Behältergegenstände passt, sowie seine Brenndauer. |
| `live_fluid_info` | Wie eine Flüssigkeit in einer Welt ist, als `calcite.fluids.FluidInfo`: Übersetzungsschlüssel, Block, Eimer, Fließverhalten und Physik. |
| `live_craft` | Liefert das Ergebnis eines Handwerksfelds. |
| `live_craft_preview` | Übergib die Live-Stapel zeilenweise an `calcite.crafting.preview(ctx, world, width, height, grid)`. Du erhältst `recipe`, `result`, das Feld `matrix` nach einer Herstellung und `overflow` für Rückgaben, die keinen Platz hatten, jeweils mit ihrem `slot`. Der Aufruf bewegt keine Gegenstände und löst keine Spielerereignisse aus. Er steht für eine Herstellung im Feld eines Spielers oder an einer Werkbank: Ein Werker wirft alles aus, was ein Rezept zurückgibt, und stellt nie ein mit `player_only` markiertes Rezept her. |
| `live_station_preview` | Verwende in `calcite.stations` zum Garen `cooking` mit einem `Cooker` aus `calcite.recipes`, für eine Flasche und eine Brauzutat `brewing`, für alle Optionen in Menüreihenfolge `stonecutting` oder für Vorlage, Basisgegenstand und Zusatzmaterial `smithing`. Übergib die Bytes der Live-Stapel. Fehlt die Vorlage oder das Zusatzmaterial, verwende an der jeweiligen Stelle `[]`. Beim Garen, Brauen und Schmieden erhältst du `none`, wenn kein Rezept passt. Prüfe bei einem Treffer auch `result`. Wenn du denselben Rüstungsbesatz zweimal anbringst, passt das Rezept, aber es entsteht kein Gegenstand. |
| `live_act`, `live_dispense` | Verwenden einen Stapel wie ein Spieler, ohne dass ein Spieler anwesend sein muss, oder wie ein Werfer. |

Damit Trichter, Spender und Werker auf deinen Block zugreifen können, muss seine Definition `container: 1b` enthalten und die Instanz drei Aufrufe verarbeiten. Antworte auf `container_read` mit dem Byte 1 und den von dieser Seite erreichbaren Slots. Gib bei `container_may` an, ob der Stapel eingelegt oder entnommen werden darf. Bei `container_set` übernimmst du den neuen Stapel des Slots. Antworte auch auf `container_fits` mit dem Byte 1 und allen Slots, in die der Stapel gelegt werden darf und in denen dafür Platz ist. So genügt ein Aufruf für alle Slots anstelle eines eigenen `container_may` pro Slot. Ein Trichter über einem vollen Behälter benötigt nur diesen einen Aufruf. Die Live-Instanz eines anderen Plugins erreicht ihn nur, wenn die Definition zusätzlich `container_shared: 1b` hat; ohne diesen Schlüssel geben ihre Aufrufe `not_found` und ihre Instanz wird nicht gefragt, während Trichter weiter funktionieren.

Auch die Instanzen anderer Plugins erreichen den Block über die `live_container`-Funktionen. Ihre Aufrufe kommen wie die eines Trichters an, mit 6 als Seite, wenn sie über keine Seite zugreifen. Während die Instanz antwortet, kann sie nicht in die Behälter eines dritten Plugins sehen: Das ergibt `not_found`, ebenso wie ein Behälter des eigenen Plugins. `budget_exceeded` bedeutet, dass die Zeit im Tick für andere Plugins aufgebraucht ist und der Besitzer nicht gefragt wurde. Versuche es dann in einem späteren Tick erneut. `service_failed` bedeutet, dass er gefragt wurde und scheiterte. Ein Plugin mit einer `api_version` unter 1.138 erhält für beides `not_found`. Besitzer sollten zuerst prüfen und zuletzt schreiben: Nach `service_failed` von `live_container_set` kann der Stapel trotzdem abgelegt worden sein. Nach Ablauf der Zeit im Tick darf nur in Speicher noch etwas zurückgelegt werden, nicht in Container. Der Zugriff auf die Behälter eines anderen Plugins ist ab Plugin-API 1.64 möglich; ein älterer Server liefert dort `not_found`, ein Aufrufer, der ältere Server unterstützt, sollte zuerst prüfen, dass `ctx.abi_version()` mindestens `0x10040` (1.64) ist.

Damit die Instanz eines anderen Plugins den Ressourcenspeicher des Plugins erreicht, hat die Definition des Blocks `storage: 1b` und die Instanz beantwortet zwei Aufrufe, `storage_read` und `storage_move`, so wie die Transfer API von Fabric einen `Storage<T>` liest und einlegt oder entnimmt. Die Art ist ein `StorageKind`: Gegenstand, Flüssigkeit oder Energie. Eine Variante ist ohne Ressource leer, bei Energie immer. Sonst besteht sie aus der Laufzeit-ID der Ressource als `u32`, gefolgt von einem namenlosen binären NBT-Compound, falls sie Komponenten hat. Eine Ansicht besteht aus der Länge der Variante als `u32`, der Variante sowie Menge und Kapazität als `i64`. Alle Zahlen stehen in Little-Endian-Reihenfolge. Mengen sind Stückzahlen von Gegenständen, Droplets einer Flüssigkeit (81000 je Eimer) oder Energieeinheiten. `storage_read` antwortet nichts, wenn der Block auf dieser Seite keinen Speicher dieser Art hat, sonst mit dem Byte 1 und jeder über die Seite erreichbaren Ansicht mit vorangestellter Länge als `u32`. `storage_move` erhält die Art, die Höchstmenge, `take`, `simulate` und die Variante und antwortet mit der bewegten Menge oder der Menge, die bewegt würde, als `i64`. Mit `simulate` ändert sich nichts. Ein Block ohne `storage` ergibt `not_found` und wird nicht gefragt. Vergleiche Komponenten als NBT und nicht byteweise, denn ihre Schlüssel können in beliebiger Reihenfolge kommen. Ohne Komponenten folgt kein Compound, und ein leeres ist ungültig.

Die Instanzen anderer Plugins erreichen den Speicher über `live_storage_read` und `live_storage_move`, mit 6 als Seite, wenn sie keine angeben, und einem `StorageKind`. Eine echte Bewegung (`simulate` ist falsch) an einem geschützten Block ergibt `conflict`, bevor der Besitzer gefragt wird. Beim Lesen und Simulieren ist das nicht so. Während die Instanz antwortet, kann sie nicht in den Speicher eines dritten Plugins sehen: Das ergibt `not_found`, ebenso wie ein Speicher des eigenen Plugins. `budget_exceeded` bedeutet, dass die Zeit im Tick für andere Plugins aufgebraucht ist und der Besitzer nicht gefragt wurde. Versuche es dann in einem späteren Tick erneut. `service_failed` bedeutet, dass er gefragt wurde und scheiterte. Besitzer sollten zuerst prüfen und zuletzt schreiben: Nach `service_failed` von einer echten Bewegung mit `live_storage_move` kann die Ressource trotzdem bewegt worden sein, und keine Transaktion macht das rückgängig. Der Zugriff auf den Speicher eines anderen Plugins ist ab Plugin-API 1.69 möglich. Wer ältere Server unterstützt, sollte zuerst prüfen, ob `abi_version()` mindestens `0x10045` (1.69) ist.

Ein Plugin, das auf den Speicher eines anderen Plugins zugreift, kann statt der Bytes `calcite.transfer` verwenden. `ItemStorage`, `FluidStorage` und `EnergyStorage` nennen einen Block und eine Seite, und `views`, `insert` und `extract` arbeiten mit typisierten Werten. Vergleiche Varianten mit `same`, denn ihre Komponenten kommen in beliebiger Reihenfolge. Um etwas von einem Speicher in einen anderen zu bewegen, versucht `move_to` es zuerst an beiden Enden und legt zurück, was das andere nicht annimmt:

```calx
import calcite.{AbiError, LiveCtx}
import calcite.transfer.{FluidStorage, FluidVariant}

fn pour(ctx: LiveCtx, tank: FluidStorage, into: FluidStorage, fluid: FluidVariant, most: i64) -> i64 ! AbiError {
    let moved = try tank.move_to(ctx, into, fluid, most)
    return moved.amount
}
```

`amount` ist angekommen. `unconfirmed` ist, was keines der beiden Enden bestätigt: Scheitert das Plugin des Ziels, kann es die Ressource gespeichert haben, deshalb wird sie nicht zurückgelegt, sonst gäbe es sie womöglich zweimal. Verloren ist die Ressource, wenn das Entnehmen fast die ganze Zeit verbraucht hat, die der Hänger-Watchdog lässt, denn dann kann keines der beiden Enden mehr gefragt werden. Am ehesten passiert das in `start` oder mit einem niedrigen `crash-hang-seconds`. Schützt ein anderes Plugin eines der Enden, ergibt es `conflict`, bevor sich etwas bewegt. Das Simulieren allein prüft den Schutz nicht. Frage deshalb `guarded`, wenn du `extract` und `insert` selbst verwendest. `calcite.energy` bietet dasselbe für Energie in der Form von Team Reborn Energy.

`slot(n)` grenzt einen Speicher auf einen seiner Slots oder Tanks ein, ab 0 gezählt, wie `views` sie auflistet: `tank.slot(1).move_to(...)`. Ohne `calcite.transfer` ist das `live_storage_slot_move`. Der Besitzer beantwortet dafür zusätzlich `storage_slot_move`, oder mit dem Byte 0, wenn sein Speicher keine einzeln erreichbaren Slots hat. Dann lautet das Ergebnis `unsupported`, ebenso beim Simulieren, wenn der Besitzer gar nicht antwortet. Was das Ziel doch nicht annimmt, geht in denselben Slot zurück. Lässt sich dort nichts einlegen, bleibt es in `unconfirmed`.

Auch Gegenstände können etwas enthalten, etwa ein Tank oder ein Akku. Ihre Definition hat dann `storage: 1b`, und die Instanz beantwortet `item_storage_read` und `item_storage_move`. Ein anderes Plugin verwendet `HeldItems`, `HeldFluids` oder `HeldEnergy` aus `calcite.transfer` mit einem Stapel aus einem Gegenstand: `fill_from(ctx, tank, ...)` füllt ihn aus dem Speicher eines Blocks, `empty_into(ctx, tank, ...)` leert ihn hinein. Wenn sie zurückkehren, ist der Block bereits geändert, der Gegenstand aber nur in `stack`. Verwende sie deshalb nur mit einem Gegenstand, den das Plugin ändern darf, und lege `stack` gleich danach in seinen Slot zurück. Sonst gibt es das Bewegte zweimal, oder es ist verloren. `stack` kann dann ein anderer Gegenstand oder leer sein, also halte einen Platz für das bereit, was zurückkommt. Mehrere Gegenstände eines Stapels werden einzeln behandelt. Das geht ab Plugin-API 1.172.

## Menüs {#menus}

`live_menu_open(player, menu, title)` öffnet ein Menü und liefert dessen Fensternummer. Für `menu` kannst du jeden Menütyp verwenden. Vanilla-Typen wie `generic_9x1` aus `REGISTRY_MENU` funktionieren auf allen Clients. Eigene Menütypen des Plugins erfordern einen Client mit der Mod. Bei anderen Clients erhältst du `unsupported`. Bei leerem Titel sendet der Server nichts. So kann dein Plugin das Menü mit eigenen Nutzdaten öffnen.

Der Server zeigt die übermittelten Inhalte an. Die Slots verwaltest du selbst.

| Funktion | Wirkung |
| --- | --- |
| `live_menu_slots` | Gibt den Inhalt aller Slots einschließlich der 36 Spielerslots und den Stapel am Mauszeiger an. Der Client erhält nur die Änderungen. |
| `live_menu_slot` | Sendet den Inhalt eines einzelnen Slots. |
| `live_menu_number` | Sendet einen Zahlenwert des Menüs, etwa den Stand eines Fortschrittsbalkens. |
| `live_menu_close` | Schließt das Menü, ohne `menu_close` auszulösen. |

Jeden Klick erhältst du als `menu_click` mit einem `LiveMenuCall`. Dieser enthält den Slot, die Taste und die Art des Klicks als `LIVE_MENU_INPUT_*`. Das Plugin verschiebt die Stapel, schreibt die des Spielers mit `live_player_stack_set` in dessen Inventar und sendet erneut `live_menu_slots`. Der Server hat bereits geprüft, ob der Spieler genau dieses Menü geöffnet hat, noch lebt und nicht im Zuschauermodus ist. Prüfe selbst, ob der Slot existiert, die Taste zulässig ist, der Spieler noch nahe genug ist und der Block noch steht. Sende `live_menu_slots` auch nach einem abgelehnten Klick, da der Client den Stapel bereits lokal verschoben hat.

## Clients mit der Mod {#clients-with-the-mod}

Ein Client teilt mit, welche Kanäle er kennt. Was er über einen Kanal im Namensraum des Plugins sendet, etwa `crystals:grow` beim Plugin `crystals`, erhältst du auch ohne Registrierung des Kanals als `LIVE_CALL_PAYLOAD`. Auf das Spieler-Handle folgen die Länge des Kanalnamens, der Kanalname und die Daten. Da die Bytes vom Client stammen, musst du alle Längen und Zahlen prüfen und sicherstellen, dass der Spieler die angeforderte Aktion ausführen darf.

Wenn du selbst Nutzdaten senden möchtest, registriere den Kanal beim Laden mit `channel_register`. Danach kannst du wie folgt senden.

```calx
/// Sends a payload to a player's client.
fn send(c: LiveCtx, player: Player, channel: String, data: List<u8>) ! AbiError {
    let now = try c.live_player(player)
    try c.custom_payload_send(Connection { raw: now.connection }, channel, data)
}
```

Für beides brauchst du `modded_clients`. Der Server sendet die Nutzdaten nach Ende des Aufrufs. Entfernt der Aufruf nach dem Senden eine Entität, übermittelt der Server die Nutzdaten vor dem Entfernen, solange der Client die Entität noch kennt. Mit `live_chunk_watchers` und `live_watchers` erreichst du alle Spieler, die einen Block oder eine Entität sehen. Unter [Rohpakete und Clients mit Mods](raw-packets.md) erfährst du, welche Registrierungs-IDs ein Client mit der Mod braucht und was Vanilla-Clients stattdessen sehen.

## Welt und Umgebung {#the-world-around}

| Funktion | Wirkung |
| --- | --- |
| `live_worlds`, `live_world` | Listen die geöffneten Welten auf oder liefern Zeit, Wetter, Höhe, Schwierigkeitsgrad und Flags einer Welt. |
| `live_light`, `live_biome` | Ermitteln Licht und Biom an einer Position. |
| `live_environment`, `live_environment_at` | `calcite.environment.dimension(ctx, world)`, `calcite.environment.at(ctx, world, pos)`. Lies die Regeln der Dimension allein oder mit dem Biom am Block. Bei einem Bett zählt das Kopfende. Für Schlaf und Wiedereinstiegspunkt können verschiedene Bedingungen gelten. Die Abfrage zieht keine Zufallszahlen und lädt keine Chunks. |
| `live_sound`, `live_particles`, `live_level_event`, `live_destroy_progress` | Übermitteln Spielern in der Nähe Geräusche, Partikel, Weltereignisse und Abbaurisse. |
| `live_game_event`, `live_explode` | Benachrichtigen Sculk-Sensoren oder lösen eine Explosion aus. |
| `live_minecart_explode` | Lässt eine TNT-Lore explodieren. Der Schaden wird `igniter` zugerechnet, bei `none` dem, der die Lore gezündet hat. `speed` gibt Blöcke pro Tick an, `-1.0` steht für die eigene horizontale Geschwindigkeit der Lore. Ist `tnt_explodes` aus, gibt der Aufruf false zurück und entfernt nur gezündete Loren. Schadenshandler können laufen. Ein verschachteltes `explosion`-Ereignis wird nicht ausgelöst. |
| `live_explode_with_source` | Erfordert eine Entität als Verursacher. Der Chunk mit dem Mittelpunkt muss geladen sein. Mit `LIVE_EXPLODE_FLAG_INCLUDE_SOURCE` in `flags` kann die Explosion auch ihn verletzen und wegstoßen. In beiden Fällen können andere Plugins bei `explosion` die Stärke ändern, Blöcke verschonen oder die Explosion absagen. `entities` im Ereignis enthält den Verursacher, wenn die Explosion ihn treffen kann, aber keine anderen Spieler. Der Aufruf gibt false zurück, wenn es keine Explosion gab, meist weil sie abgesagt wurde. `live_explode` verschont den Verursacher und löst während des Aufrufs kein `explosion` aus. |
| `live_explode_at` | Löst eine Explosion ohne verursachende Entität aus. Der Chunk mit dem Mittelpunkt muss geladen sein. Bei `explosion` ist `source` eine leere Zeichenfolge und `actor` fehlt. Andere Plugins können die Stärke ändern, Blöcke verschonen oder die Explosion absagen. Der Aufruf gibt bei einer Absage `false` zurück und bei einer Explosion `true`, auch wenn sie nichts trifft. |
| `live_loot` | Ermittelt zufällige Beute anhand einer Beutetabelle. |
| `live_portal_exit` | Ermittelt das Ziel eines Netherportals. |
| `live_scores`, `live_score_set`, `live_objective_add` | Verwalten die Ziele und Punktestände der Anzeigetafel. |
| `live_score_triggerable`, `live_score_set_triggerable` | Prüfe oder erlaube die einmalige Nutzung von `/trigger`. Beim Freigeben wird ein fehlender Punktestand mit 0 angelegt. Wert, Anzeigename und Zahlenformat eines bestehenden Punktestands bleiben erhalten. Ein erfolgreicher Befehl sperrt ihn wieder. |
| `live_team`, `live_team_of`, `live_team_entry` | Ein Team nach Name oder Eintrag suchen oder den Scoreboard-Eintrag einer Entität ermitteln. |
| `live_team_members`, `live_team_edit`, `live_team_move` | Mitglieder auflisten, Einstellungen ändern oder mehrere Einträge gemeinsam verschieben. |
| `live_objective`, `live_objective_edit` | Liest oder ändert ein Ziel der Hauptanzeigetafel. |
| `live_score`, `live_score_edit`, `live_score_reset` | Liest, ändert oder entfernt den Punktestand eines Eintrags. |
| `live_text_resolve` | Setzt Punktestände, Selektoren und NBT-Daten in einen Text ein. |
| `live_map`, `live_map_mark`, `live_map_unmark`, `live_map_mark_data` | Betreffen Position und Maßstab einer Karte sowie die Markierungen des Plugins darauf. |

Bei einem Live-Aufruf übergibst du `calcite.explosions.explode(ctx, at, power, blocks)` eine `Location`, eine Stärke von 0 bis 128 als `f32` und einen `LIVE_EXPLOSION_*`-Modus als `u32`. Die Funktion gibt zurück, ob es zur Explosion kam. Die übrigen Argumente haben die Standardwerte `fire = false, source = none, include_source = false, damage = ""`. Mit `some(entity)` als `source` rufst du `live_explode_with_source` auf. Lässt du bei `include_source` gleich `true` den Verursacher weg, erhältst du `bad_argument`.

Bei gezündetem TNT, einem Pfeil, einem Wurfgeschoss oder einem Feuerball kannst du `require_owner: true` als letztes Argument an `explode` übergeben. Der aktuelle Besitzer muss ein Spieler, Mob oder Rüstungsständer sein, der noch lebt und in derselben Welt geladen ist. Der Schaden wird dem Besitzer zugerechnet, die direkte Quelle bleibt unverändert. Ein falscher Entitätstyp oder eine andere Welt ergibt `bad_argument`. Fehlt der Besitzer, erhältst du `not_found`. In beiden Fällen bleibt die Explosion aus. Es gibt keinen Ersatz für den Besitzer. `include_source` legt unabhängig davon fest, ob die Explosion die Quelle treffen kann.

Im Regionshandler für `explosion` übergibst du `calcite.explosions.spare_blocks(ctx, mut event, spared)` eine `List<BlockPos>`. Die Funktion entfernt die passenden Positionen aus der aktuellen Liste in `blocks` und gibt ihre Anzahl als `usize` zurück. Wenn du `power` änderst, werden die betroffenen Blöcke neu berechnet und Änderungen an der Liste verworfen. Das kann auch ein anderes Plugin vor oder nach deinem Handler tun. Die Anzahl garantiert also nicht, dass die Blöcke stehen bleiben. Für einen Bereich, der heil bleiben muss, verwende [`world_guards_set`](api/world.md#world_guards_set).

Ab API 1.97 kann eine Vibration mit `live_particles` einer bewegten Entität folgen. Setze `destination` auf `{type:'minecraft:entity',source_entity:[I;1,2,3,4]}` mit ihrer UUID und `arrival_in_ticks` auf eine positive ganze Zahl. Sie führt zu den Füßen. Mit `y_offset` in `destination` kannst du eine Höhe darüber angeben, zum Beispiel 1.62 für die Augen eines stehenden Spielers. Das Ziel muss in dieser Welt sein. Auch mit `far` oder `only` sehen nur Spieler, die das Ziel verfolgen, und der Zielspieler selbst das Partikel.

Für `live_portal_exit` muss der Server unter Umständen Chunks laden. Während eines Aufrufs ist das nicht möglich. Beim ersten Versuch erhältst du dann `conflict`. Ab dem Ende dieses Ticks liefert derselbe Aufruf 100 Ticks lang das Ergebnis. Merke dir daher die Anfrage und wiederhole sie im nächsten Tick.

### Scoreboard-Teams {#scoreboard-teams}

Die Live-Aufrufe arbeiten mit bestehenden Teams. Du kannst ihre Änderungen sofort lesen. Gewöhnliche Aufrufe zum Erstellen, Entfernen oder Formatieren eines Teams oder zum Zuweisen eines Spielers bleiben in der Warteschlange.

`LiveTeam.named` sucht nach dem genauen Namen. `LiveTeam.of` liefert `none` für einen Eintrag ohne Team. Der direkte Aufruf `live_team_of` liefert dann null Bytes. Der Schlüssel `key` verbindet den Namen mit einer positiven Seriennummer. Hole nach einem Serverneustart oder nach dem Neuerstellen des Teams einen neuen Schlüssel.

```calx
import calcite.{AbiError, LiveCtx}
import calcite.teams.{LiveTeam, TeamEdit, move_members}

pub fn move_to_team(ctx: LiveCtx, holder: String, name: String) -> i32 ! AbiError {
    let target = try LiveTeam.named(ctx, name)
    let current = try LiveTeam.of(ctx, holder)
    let source = if let team = current { some(team.key.copy()) } else { none }
    return try move_members(ctx, [holder.copy()], source, some(target.key.copy()))
}

pub fn disable_friendly_fire(ctx: LiveCtx, name: String) -> bool ! AbiError {
    let team = try LiveTeam.named(ctx, name)
    return try team.key.edit(ctx, TeamEdit { friendly_fire: some(false) })
}
```

`key.members(ctx)` liest die vollständige Mitgliederliste. `key.edit` behält ausgelassene Einstellungen bei und gibt nur bei einer Änderung true zurück.

`move_members` prüft alle 1 bis 256 verschiedenen Einträge vor dem Verschieben. Übergib `none` als Ausgangsteam für Einträge ohne Team oder als Zielteam zum Verlassen. Eine abweichende Teamzugehörigkeit oder Seriennummer ergibt `conflict`.

`LiveTeam.names(ctx)` listet ab API 1.171 alle Teams auf. `LiveTeam.all(ctx)` liest die Teams, deren Namen nicht leer sind und das Limit von 128 UTF-8-Bytes für `live_team` einhalten. `key.add(ctx, holders)` nimmt beliebig viele Einträge ins Team auf und löst sie aus ihren bisherigen Teams. Gehört einer davon zu einem Team mit längerem Namen, wird keiner verschoben und der Aufruf gibt `budget_exceeded` zurück. `key.take_off(ctx, holders)` entfernt die Einträge, die zum Team gehören, und lässt die übrigen unberührt. Beide geben zurück, wie viele Einträge gewechselt haben. Sie verschieben höchstens 256 auf einmal, daher können bei einem Fehler einige schon verschoben sein. `key.all_members(ctx)` liest ein Team beliebiger Größe, auch über die Grenzen von `members` hinaus.

Teamnamen dürfen bis zu 128 UTF-8-Bytes lang sein, Einträge bis zu 1.024. Eine Momentaufnahme oder Änderung darf bis zu 256 KiB umfassen. Die Mitgliederliste darf höchstens 4.096 Einträge enthalten. Für jede Liste gilt eine Grenze von 1 MiB. Eine Überschreitung ergibt `budget_exceeded`. Größere Teams lassen sich weiterhin ändern und können Mitglieder aufnehmen, solange Name, Einstellungen und Mitglieder zusammen höchstens 1 MiB belegen.

### Blockeffekte {#block-effects}

Ein `BlockCue` zeigt mit `live_level_event` einen Effekt, ohne die Welt zu verändern. Seine `BlockData` können vom Block an `pos` abweichen.

```calx
import calcite.{AbiError, BlockPos, LiveCtx, Player, World}
import calcite.block_cues.{BlockCue}
import calcite.block_data.{BlockData}

pub fn preview_log(ctx: LiveCtx, world: World, pos: BlockPos, player: Player) ! AbiError {
    let state = try BlockData.parse(ctx, "minecraft:oak_log[axis=x]")
    try BlockCue.broken(state, silent: true).send(ctx, world, pos, some(player))
}
```

Alle Spieler in derselben Welt, die weniger als 64 Blöcke entfernt sind, sehen die Abbaupartikel, außer `player`. Lass `silent` weg, um auch das Geräusch abzuspielen. Ohne `some(player)` sehen alle in der Nähe den Effekt. `BlockCue.brush_complete(state)` und `BlockCue.bone_meal()` sendest du genauso. Beide spielen auch ein Geräusch ab. Die Partikel des Knochenmehls hängen vom Block ab, den der Client an `pos` hat: Es muss Wasser oder ein Block sein, auf den Knochenmehl wirkt. Im Paket kann `pos.y` Werte von -2048 bis 2047 annehmen.

### Ziele und Punktestände {#objectives-and-scores}

Greife in einem nativen Plugin mit der Berechtigung `live` über `LiveCtx` und `calcite.live_scores` auf die dauerhaft gespeicherte Hauptanzeigetafel zu. `LiveObjective.named` liefert eine Momentaufnahme, deren `key` das Ziel und seine Punktestände liest und ändert. `score` liest einen einzelnen Eintrag und liefert `none`, wenn der Punktestand fehlt. Lies nach Änderungen erneut. Die positive Seriennummer `serial` gilt nur bis zum nächsten Serverstart. Fehlt das Ziel, erhältst du `not_found`. Wurde es durch ein gleichnamiges Ziel ersetzt, erhältst du `conflict`.

Dieses Beispiel blendet die Zahl für das beschreibbare Ziel `points` aus. `edit_score` vergleicht zuerst den Wert, und `create_score` setzt voraus, dass der Punktestand fehlt. Ist die Zahl bereits ausgeblendet, gibt das Beispiel false zurück.

```calx
import calcite.{AbiError, LiveCtx}
import calcite.live_scores.{LiveObjective, ScoreEdit}
import calcite.scoreboards.{ScoreFormat}

pub fn blank_score(ctx: LiveCtx, holder: String) -> bool ! AbiError {
    let points = (try LiveObjective.named(ctx, "points")).key
    let blank = ScoreEdit { format: some(ScoreFormat.Blank) }
    if let current = try points.score(ctx, holder) {
        return try points.edit_score(ctx, holder, current.value, blank)
    }
    return try points.create_score(ctx, holder, 0, blank)
}
```

`edit` erwartet ein `ObjectiveEdit`. `edit_score` und `create_score` erwarten ein `ScoreEdit`. Alle prüfen die ganze Änderung vorab und geben nur bei einer Änderung true zurück. Änderungen gelten sofort und bleiben bei einem späteren Fehler im selben Rückruf bestehen. Ausgelassene Felder behalten ihre Werte. Bei einem verfolgten Ziel oder Punktestand sendet jede Änderung höchstens eine Aktualisierung. `reset` entfernt einen Punktestand und gibt false zurück, wenn er fehlt. Nur der Wert wird mit `expected` verglichen. Ein anderer Wert oder der Versuch, einen schreibgeschützten Wert zu setzen, ergibt `conflict`. Ein schreibgeschützter Punktestand lässt sich entfernen, wie es `/scoreboard players reset` tut. Ein neuer Punktestand hat keine Beschriftung, wenn du ihm keine gibst. Bei einem Ziel mit `auto_update` wird die Beschriftung zum Anzeigenamen, sobald ein Befehl, ein Auslöser oder ein Kriterium den Punktestand ändert. Bei einem vorhandenen Punktestand kannst du weiterhin Beschriftung und Zahlenformat ändern. Neue Punktestände sind anfangs gesperrt. Änderungen der Darstellung lassen die Sperre für `/trigger` unberührt.

Die direkten Aufrufe verwenden namenlose NBT-Verbunde. Ein fehlender Punktestand ergibt null Byte. `serial`, `value` und `expected` haben den Typ `Int`. `criterion` ist eine Zeichenkette. `slots` listet die Namen der Anzeigeplätze nach ID auf. `hearts`, `auto_update`, `read_only` und `locked` sind `Byte`-Felder mit dem Wert 0 oder 1. `title` und `label` sind Textkomponenten im Speicherformat. Für `type` in `format` gibt es `minecraft:blank`, `minecraft:fixed` mit einer Komponente in `value` oder `minecraft:styled` mit Stilfeldern. Spätere Versionen können Felder, Plätze und Formate hinzufügen. Ein Format, das das SDK nicht kennt, steht in `other_format`.

Setze `clear_label` oder `clear_format` auf `Byte` 1 und lass das zugehörige Feld weg. Leere Änderungen, unbekannte oder doppelte Schlüssel, widersprüchliche Felder und falsche Typen ergeben `bad_argument`. Die Namen von Ziel und Eintrag müssen jeweils mindestens ein Zeichen enthalten und dürfen weder 32.767 UTF-16-Codeeinheiten noch 65.535 Byte in modifiziertem UTF-8 überschreiten. Eine NBT-Antwort oder Änderung über 256 KiB oder mit mehr als 64 Ebenen ergibt `budget_exceeded`.

Mit API 1.171 lässt sich die Anzeigetafel auflisten, der Inhalt der Anzeigeslots ändern und ein Ziel entfernen. Dieses Beispiel zeigt die Punkte nur in der Spielerliste, leert die Seitenleiste und entfernt die Ziele der letzten Runde:

```calx
import calcite.{AbiError, LiveCtx}
import calcite.live_scores.{DisplaySlot, LiveObjective, clear_slot}

pub fn end_round(ctx: LiveCtx) ! AbiError {
    let points = (try LiveObjective.named(ctx, "points")).key
    _ = try points.show_only(ctx, some(DisplaySlot.PlayerList))
    _ = try clear_slot(ctx, DisplaySlot.Sidebar)
    for o in try LiveObjective.all(ctx, some(String("dummy"))) {
        if o.key.name.starts_with("round.") { try o.key.remove(ctx) }
    }
}
```

`LiveObjective.names` und `LiveObjective.all` erfassen alle Ziele oder nur die mit einem bestimmten Kriterium, etwa dem von `Statistic.criterion()`. `shown_in` findet das Ziel in einem Slot. `show` zeigt ein Ziel in einem Slot anstelle des bisherigen, und `show_only` nimmt es außerdem aus allen anderen. `DisplaySlot.TeamSidebar(color)` ist die Seitenleiste für Spieler in einem Team dieser Farbe. Diese Aufrufe geben false zurück, wenn sich nichts geändert hat. `remove` entfernt auch die Punktestände des Ziels. Das Spiel erlaubt ein Ziel mit leerem Namen, aber kein anderer Aufruf kann es lesen, daher enthält nur `names` es.

`score_entries` listet alle Einträge auf, `scores_of` liest alle Punktestände eines Eintrags und `reset_scores` entfernt den Eintrag mit allen Punkteständen. Ein Eintrag, dessen letztes Ziel entfernt wurde, bleibt in der Liste, bis er zurückgesetzt wird. Die zugrunde liegenden Aufrufe sind `live_scoreboard_names` und `live_team_page` mit bis zu 4.096 Namen pro Seite, `live_display_slot`, `live_objective_remove` und `live_entry_reset`.

### Markierungen auf Karten {#marks-on-maps}

Mit `live_map_mark` setzt du eine Kartenmarkierung. Dafür brauchst du die Karten-ID aus `minecraft:map_id` des Stapels und einen eigenen Schlüssel deines Plugins. Verwendest du denselben Schlüssel erneut, änderst du die Markierung. Ihr Aussehen bestimmt ein `minecraft:map_decoration_type` aus Vanilla oder ein vom Plugin [registrierter Typ](registries.md#what-can-be-registered). Die Markierung ist innerhalb von 63 Pixeln um die Kartenmitte sichtbar. Die Funktion gibt zurück, ob sie sichtbar ist. In `data` kann dein Plugin eigene Bytes hinterlegen, etwa die Position des markierten Blocks. Ein Client mit der Mod erhält Markierungen eines vom Plugin registrierten Typs erst, nachdem das Plugin `registry_remap` für `REGISTRY_MAP_DECORATION_TYPE` aufgerufen hat.

Markierungen werden mit der Karte gespeichert. Solange das Plugin nicht geladen ist, bleiben sie erhalten, sind aber unsichtbar. Andere Plugins können dieselben Schlüssel verwenden. Kein Plugin kann die Markierungen eines anderen sehen oder ändern. Auch eine gesperrte Kopie der Karte enthält die Markierungen.

Vanilla entfernt ein verschwundenes Banner von der Karte, sobald die entsprechende Stelle neu gezeichnet wird. Für Markierungen dient `map_mark_check` demselben Zweck. Sobald die Blocksäule an der markierten Position neu gezeichnet wurde, erhältst du die Karten-ID, den Schlüssel und `data`. Prüfe den Block in der Welt. Hat er sich geändert, rufe `live_map_unmark` oder `live_map_mark` auf. Die Eingabe ist wie folgt aufgebaut.

| Bytes | |
| --- | --- |
| 0 bis 7 | Handle der Welt als `u64` |
| 8 bis 11 | Karten-ID als `i32` |
| 12 bis 15 | Länge des Schlüssels in Byte als `u32` |
| Ab 16 | Schlüssel, gefolgt von `data` |

Soll ein Klick mit der Karte wie bei einem Banner eine Markierung setzen oder entfernen, verarbeite `use_block` für `minecraft:filled_map`. Entferne die Markierung mit `live_map_unmark`, wenn `live_map_mark_data` dieselben Daten liefert, die die neue Markierung hätte. Andernfalls rufst du `live_map_mark` auf, sofern `live_map` für `counted` keinen Wert über 256 meldet.

## Datenpakete {#data-packs}

Der Ordner `data/` deines Plugins ist ein [Datenpaket](registries.md#in-a-data-pack) mit Rezepten, Tags, Beutetabellen und Fortschritten. Legst du daneben eine Datei `pack.mcmeta` mit `below_world` ab, können die eigenen Datenpakete der Welt diese Inhalte ändern.

| Funktion | Ergebnis |
| --- | --- |
| `live_resources` | Die IDs der Dateien in einem Verzeichnis aller Pakete, etwa `recipe` oder `recipe/crafting`. Eine solche ID ist beispielsweise `create:recipe/crafting/shaft.json`. |
| `live_resource` | Eine einzelne Datei aus dem Paket mit der höchsten Priorität, das sie enthält. |
| `live_tag` | Die Einträge eines Tags als Laufzeit-IDs. |
| `live_data_fix` | Eine Struktur, ein Text, ein Blockzustand oder ein Stapel, den die Funktion von einer älteren Spielversion auf die aktuelle Version aktualisiert hat. |

Lies die benötigten Daten bei `start` und erneut bei `reload` ein. So sparst du dir das Einlesen in jedem Tick. Bei beiden Aufrufen kannst du auch eigene Dateien des Plugins lesen, die Vanilla nicht verwendet, etwa Rezepte für deine Maschinen. Ein unbekannter Name liefert `not_found`. Solche Fehler übersieht man im Protokoll leicht. Lass deshalb einen Test alle Tags, Geräusche und Fortschritte nachschlagen, die im Code vorkommen.

In `calcite.pack_entries` listet `pack_files(ctx, "recipe")` jede ausgewählte Datei einschließlich der Unterordner einmal auf, sortiert nach Datei-ID. Übergib eine vollständige ID wie `probe:recipe/turning/cog.json` an `ctx.live_resource`, um die Datei aus dem höchstpriorisierten Paket zu lesen, das sie enthält.

`pack_keys(ctx, "recipe")` listet gültige Schlüssel der JSON-Einträge in derselben Reihenfolge auf, ohne den Inhalt zu lesen. Im Beispiel ergibt das `probe:turning/cog`. Mit `pack_keys(ctx, "recipe/turning")` lautet der Schlüssel `probe:cog`. Verwende ihn in `pack_value(ctx, "recipe/turning", "probe:cog")`. Nur das letzte `.json` entfällt. Ein leerer Ordner ergibt eine leere Liste.

### Tiervarianten {#animal-variants}

Mit `calcite.variants` erstellst du Varianten für Katzen, Hühner, Kühe, Frösche, Schweine, Wölfe und Zombie-Nautilusse. Frösche und Zombie-Nautilusse haben nur Texturvarianten. Wölfe verwenden `Assets.Wolf` mit Texturen für wilde, gezähmte und wütende Tiere. Speichere den ersten JSON-Wert unter `Animal.Pig.skin_path("farm:reed")` und den zweiten unter `Animal.Pig.sound_path("farm:reed")`. Lege die Textur ins Ressourcenpaket.

```calx
import calcite.{AbiError}
import calcite.sounds.{SoundEvent}
import calcite.variants.{Animal, Assets, Cue, Model, SkinVariant, SoundVariant}
import std.json.{Json}

pub fn pig_files() -> (Json, Json) ! AbiError {
    let skin = SkinVariant {
        animal: Animal.Pig,
        assets: Assets.Skin("farm:entity/reed"),
        model: Model.Cold,
    }
    let voice = SoundVariant {
        animal: Animal.Pig,
        adult: [(Cue.Ambient, SoundEvent.Named("minecraft:entity.pig.ambient"))],
    }
    return (try skin.json(), try voice.json())
}
```

Für das natürliche Spawnen fügst du `SpawnRule`-Einträge zu `spawn_conditions` hinzu. Eine Regel ohne Bedingung gilt überall. Beim Erstellen werden fehlende, aber erforderliche Werte für Jungtiere von den erwachsenen Tieren übernommen. Eine ausdrücklich leere Klanggruppe bleibt leer. Kühe verwenden eine gemeinsame Klanggruppe. `SkinVariant.read` und `SoundVariant.read` lesen JSON. Ihre `live`-Methoden lesen die Datei aus dem ausgewählten Paket mit der höchsten Priorität, das sie enthält. Beim Lesen sind beide Gruppen erforderlich, wenn das Format sie verlangt.

## Die reguläre API {#the-ordinary-api}

In einem Live-Aufruf kannst du auch Funktionen aus dem regionalen und globalen Gültigkeitsbereich verwenden, die an keine bestimmte Region gebunden sind. Dazu gehören `log`, `id_resolve`, `player_send`, `data_read` und `data_write`, `task_schedule`, `message_send`, `async_file`, `custom_payload_send` und weitere. Sie funktionieren unabhängig vom Aufenthaltsort des Spielers und erfordern dieselben Berechtigungen wie sonst. Ihre Änderungen werden erst nach Ende des Aufrufs wirksam. Schlägt er fehl, entfallen sie ganz.

Diese regulären Funktionen sind in einem Live-Callback nicht verfügbar.

| Reguläre Funktion | Fehler | Alternative |
| --- | --- | --- |
| `block_get`, `block_set`, `blocks_read`, `blocks_write` | `out_of_region` | `live_block_get`, `live_block_set`, `live_blocks_read` |
| `block_conditions` | `out_of_region` | Rufe die Funktion im Regions- oder Serverkontext auf. |
| `entity_spawn` und weitere Aufrufe für Entitäten einer Region | `wrong_phase` oder `unsupported` | `live_entity_spawn` und weitere |
| `entity_by_uuid` | `wrong_scope` | `live_entity_by_uuid` |
| `player_teleport_request` | `wrong_phase` | `live_entity_place` |

Auch ein mit `command_run_console` ausgeführter Befehl läuft erst nach Ende des Aufrufs. Seine Wirkung kannst du daher im selben Aufruf noch nicht auslesen.

Für Registrierungen beim Laden wie `registry_register`, `command_register` und `event_subscribe` gibt es keine Methode auf `LiveCtx`.

Ein Plugin kann zusätzlich [`whole_world`](calling-the-host.md#the-whole-world) nutzen. Bei Ereignissen, Befehlen und Aufgaben hat es dann über die regulären Funktionen Zugriff auf die gesamte Welt und kann den Speicher der Instanz nutzen. Live-Aufrufe bleiben unverändert. Darin liefern `chunk_load` und `player_has_played` den Fehler `wrong_scope`. Veranlasst ein anderes Plugin mit `chunk_load` das Laden oder Entladen von Chunks, erhält die Instanz nach Ende des Aufrufs dieses Plugins eine Benachrichtigung.

## Aktionen für später planen {#later}

- **Für einen Block** verwendest du `live_tick_schedule`. Dadurch wird sein Callback `tick` aufgerufen.
- **Für beliebige Aktionen in der Instanz** speicherst du üblicherweise die Anzahl der verbleibenden Ticks im Struct und zählst sie in `level_tick` oder `tick_end` herunter.
- **Mit `task_schedule`** hat die Aufgabe Zugriff auf den Speicher der Instanz, läuft aber außerhalb des Live-Gültigkeitsbereichs. Sie kann daher nur eine Nachricht für die Instanz hinterlassen. Dasselbe gilt für Ereignisse, Nachrichten und die Ergebnisse von `async_file` und `async_http`.

```calx
struct Notes {
    /// Results that came in and wait for the end of the tick.
    arrived: List<List<u8>> = List<List<u8>>()
}

impl Notes {
    fn run(mut self, c: LiveCtx, kind: u32, target: u64, input: List<u8>) ! AbiError {
        if kind == CALL_KIND_ASYNC {
            // No `live_*` function works here.
            self.arrived.push(try c.async_result(AsyncOp { raw: u64_le(input, 0) }))
        } else if kind == CALL_KIND_LIVE and u32.wrap(target) == LIVE_CALL_TICK_END {
            for one in self.arrived.copy() { try use_result(c, one) }
            self.arrived.clear()
        }
    }
}
```

Dafür muss `part_call` den Aufruftyp `CALL_KIND_ASYNC` weiterleiten. Verwendet das Plugin auch `@io` oder `kit.file`, muss es erkennen, welche Vorgänge von diesen Hilfsfunktionen stammen und welche es selbst gestartet hat.

## Grenzwerte {#limits}

| Grenze | Wert |
| --- | --- |
| Laufzeit | Unabhängig vom Tickbudget des Plugins gelten pro Aufruf 5 Sekunden oder ein Fünftel von `crash-hang-seconds` oder `max-tick-time`, falls dieser Wert kleiner ist. Für `start` gilt die doppelte Zeit. Ein höherer Wert für `tick-budget-ms` in `plugins/capabilities.toml` hat Vorrang. Dieses Limit soll nur hängende Aufrufe abbrechen. Für den gesamten Tick stehen 50 ms zur Verfügung. Strebe daher wenige Millisekunden pro Aufruf an. Die Grenze gilt für alle Aufrufe mit Zugriff auf den Speicher der Instanz, auch für Ereignisse und Aufgaben. Für Dienste und Handler für Ereignisse anderer Plugins gilt dagegen pro Aufruf das [Tickbudget](capabilities-and-budgets.md#budgets). `hold_tick` ändert daran nichts. Live-Aufrufe werden Plugins mit dieser Berechtigung nicht angerechnet. |
| Arbeitsspeicher | `plugin-heap-mb` (standardmäßig 256 MiB) oder der pluginspezifische Wert `heap-mb` in `plugins/capabilities.toml`, maximal 1024 MiB. Darin liegt alles, was die Instanz während ihrer Laufzeit im Speicher hält. |
| Protokoll | 128 Zeilen oder 64 KiB pro Aufruf. |
| `live_blocks_read` | 4096 Blöcke. |
| `live_clip`, `live_clip_hits` | 4096 Blöcke pro Achse. |
| `live_collide`, `live_entity_move`, `live_entity_box` | Der Quader und sein Bewegungsweg dürfen zusammen höchstens 33.554.432 Blöcke abdecken. Pro Achse darf der Weg höchstens 1000 Blöcke lang sein. |
| `live_tick_schedule` | 72000 Ticks. |
| Positionen | Vom Mittelpunkt aus 30.000.000 Blöcke entlang der x- und z-Achse und 20.000.000 entlang der y-Achse. |
| NBT | 496 Verschachtelungsebenen. |

Überschreitest du eine der letzten sechs Grenzen, erhältst du `bad_argument`.

Kompiliere das Plugin mit `calx build --plugin --release`. Das Create-Plugin läuft damit etwa fünfmal so schnell wie in einem Debug-Build.

## Threads {#threads}

Alle Aufrufe der Instanz laufen nacheinander im Serverthread. Der übrige Server wartet währenddessen. Du brauchst daher keine Sperren. Außerhalb des Serverthreads laufen folgende Arbeiten.

- Die Phasen der Weltgenerierung laufen auf Worker-Threads ohne Zugriff auf den Speicher der Instanz.
- Rohe Paketframes haben ihren eigenen Speicher.
- Die Ergebnisse von Datei-, HTTP-, SQL- und Socket-Operationen erhält die Instanz als Aufrufe zurück.

Auch der Live-Aufruf eines anderen Plugins kann sich nicht dazwischenschieben. Zwei Plugins mit Live-Instanzen kommen nacheinander in der Reihenfolge zum Zug, in der sie geladen wurden.

## Typische Fehler {#pitfalls}

Die meisten dieser Probleme traten bei der Umsetzung der Create-Mod als Plugin auf.

- **Ein Callback bleibt aus.** Sein Name fehlt in der Definition unter `callbacks`. Dafür gibt es keine Warnung.
- **Redstone-Signale oder Begrenzungsquader fehlen nach einem Neustart.** Die Einstellungen von `live_signal_set` und `live_block_boxes` gelten nur, bis der Block entfernt oder sein Chunk entladen wird. Setze sie bei `chunk_load` erneut.
- **Nach einem Fehler ist alles doppelt vorhanden.** Bei `start` wurde der alte Zustand nicht gelöscht. Siehe [Fehler](#faults).
- **Eine Liste ändert sich während einer Schleife.** Das Setzen eines Blocks kann Callbacks auslösen, die Blockentitäten hinzufügen oder entfernen. Durchlaufe eine Kopie der Liste und prüfe bei jedem Eintrag, ob die Blockentität noch existiert.
- **Du verarbeitest das erste `live_event`, bevor du das zweite abholst.** Dadurch löst du weitere Ereignisse aus und die Reihenfolge geht verloren. Hole erst alle Ereignisse ab und verarbeite sie anschließend.
- **Ein entladener Chunk teilt eine Maschine in zwei Teile.** Der Zugriff auf das andere Ende liefert `not_found`. Lass die Maschine unverändert und bringe sie bei `chunk_load` des betreffenden Chunks wieder in Ordnung.
- **Das Plugin sendet zu oft Daten.** Ein Client erhält die Daten einer Blockentität zusammen mit dem Chunk. Unmittelbar davor erfolgt `chunk_watch`. Schreibe dabei Werte, die der Client selbst fortschreiben kann, etwa einen Drehwinkel. Verwende `send` nur für Änderungen, die der Client nicht selbst berechnen kann.
- **Clients können das Plugin dazu bringen, zu viele Daten zu speichern.** Nutzdaten können beliebige Positionen, Spieler oder Zahlen enthalten. Begrenze die gespeicherte Datenmenge pro Spieler und lösche sie bei `player_leave`.
- **Ein Handle ist veraltet.** Nach einem Weltwechsel hat eine Entität ein anderes Handle. Speichere für dauerhafte Verweise die UUID und schlage die Entität mit `live_entity_by_uuid` nach.
- **Die Antwort auf `craft` hängt von mehr als dem Inhalt des Handwerksfelds ab.** Der Server speichert jede Antwort zwischen.
- **Rezepte mit einem `craft`-Handler.** Beide Aufrufe verwenden die vom Server gespeicherten Antworten. `live_craft` überspringt unbeantwortete Rezepte. `live_craft_preview` hält beim ersten davon an und liefert `pending`. Die normale Herstellung liefert die Antwort. Bis jemand dieses Feld ausprobiert, kann es daher bei `pending` bleiben. Live-Aufrufe lassen sich nicht verschachteln. Aus demselben Grund erfolgt `entity_save` nie während eines Aufrufs. `live_entity_read` liefert die zuletzt gespeicherten Daten.
- **Das Plugin läuft als Debug-Build.** Siehe [Grenzwerte](#limits).

## Tests {#testing}

Eine Live-Instanz braucht einen Server mit Welten. Ein [Test nur mit dem Host](testing.md#test-the-host-alone) reicht daher nicht aus. Starte einen Testserver mit einem eigenen Weltordner. Verwende dafür niemals eine Welt, die dir wichtig ist. Prüfe das Verhalten mit `/setblock`, `/data get block`, `/execute if block`, `/tick step` und `/forceload`. Was `data get block` anzeigt, wird auch gespeichert. Damit testest du zugleich `block_entity_read`.

Für jede Blockentität lohnen sich die folgenden Tests.

1. Platziere sie, benutze sie und vergleiche die Ausgabe von `/data get block` mit dem erwarteten Ergebnis.
2. Entlade ihren Chunk und lade ihn erneut. `/forceload remove` entlädt einen Chunk nur, wenn im Umkreis von drei Chunks kein Chunk zwangsweise geladen bleibt und kein Spieler in der Nähe ist.
3. Halte den Server an, starte ihn erneut und prüfe den Zustand noch einmal.
4. Teste `/setblock` mit NBT-Daten, `/setblock` mit `strict` und `/clone`.
5. Löse absichtlich eine Panic aus und prüfe, ob danach alles weiterläuft.

Im Calcite-Repository testen die Dateien unter `src/test/plugin_live*.calx` die Live-Funktionen mit einem kleinen Plugin und einem Server im selben Prozess. Den Testaufbau übernimmt `src/test/support/live_probe.calx`. Mit `src/test/plugin_live_showcase.calx` führst du das Beispiel aus.

Referenz: [Live-API](api/live.md), [Datenlayouts und Konstanten](api/types.md).
