---
title: Spieler
description: Spieler finden, ihre Position abfragen, ihnen Nachrichten schicken, sie teleportieren und ihren Zustand ändern.
---

# Spieler

In deinem Plugin verweist ein `Player`-Handle auf einen Spieler. Im Handler erhältst du es aus dem Ereignis (`e.player("player")`). Mit `server_players`, `player_by_name` und `player_by_uuid` kannst du Spieler suchen. Ein Handle gilt für genau eine Sitzung. Sobald der Spieler den Server verlässt, meldet `player_online` ihn als offline und die übrigen Aufrufe schlagen mit `stale_handle` fehl.

Ein Spieler auf dem Todesbildschirm ist weiterhin online. Sein Inventar, seine Nahrung, seine Erfahrung und seine Fortschritte lassen sich lesen. Aufrufe, die sie ändern oder die Entität des Spielers verwenden, schlagen bis zu seinem Respawn mit `stale_handle` fehl. Ältere Versionen von Calcite verweigern auch das Lesen.

Importiere für eine Momentaufnahme eines lebenden Spielers `calcite.player_history.{PlayerHistory}` und rufe in einem Regions-, Server- oder Live-Handler `try PlayerHistory.read(ctx, player)` auf. Du erhältst die Punkte des Todesbildschirms, die Schlafdauer, die Erschöpfung, den vorigen Spielmodus, falls bekannt, ob der Spieler den Abspann gesehen hat und seine Warnungen durch Sculk-Kreischer. Der letzte Todesort und der gewählte Spawnpunkt können jeweils fehlen. Dimensions-ID und Blockposition sagen nichts darüber aus, ob der Spieler dort sicher wiedererscheinen kann.

Der Aufruf liest das gesamte Entity-Compound einmal. Es gelten dieselben Regionsgrenzen und dasselbe Limit von 1 MiB wie bei `entity_nbt_read`. Verwende das Ergebnis im selben Aufruf weiter. Wenn du das Compound schon hast, nimm `PlayerHistory.from_nbt(tag)`.

```calx
import calcite.{AbiError, GAME_MODE_ADVENTURE, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event, Text, tell, to_bytes}
import std.nbt.{Tag}

@plugin(id: "lobby", name: "Lobby", version: "0.1.0")
pub struct Lobby {
    join: Join
}

// Everyone joins in adventure mode, on the lobby team, with bread in the
// first hotbar slot if it's empty.
@on("player_join")
pub fn join(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    if try ctx.player_game_mode(player) != GAME_MODE_ADVENTURE {
        try ctx.player_set_game_mode(player, GAME_MODE_ADVENTURE)
    }
    try ctx.team_create(String("lobby"))
    try ctx.player_set_team(player, String("lobby"))
    let bag = try ctx.player_inventory(player)
    if (try ctx.inventory_get(bag, 0)).is_empty() {
        var bread = LinkedMap<String, Tag>()
        bread.insert(String("id"), Tag.String(String("minecraft:bread")))
        bread.insert(String("count"), Tag.Int(3))
        try ctx.inventory_set(bag, 0, to_bytes(Tag.Compound(bread)))
    }
    let name = try ctx.player_name(player)
    try tell(ctx, player, Text.plain("Welcome, {name}"))
}
```

Das Plugin fordert die Berechtigungen `events`, `player_admin` und `world_write` in `plugin.toml` an. Alle drei werden auf Anfrage gewährt.

Der Server merkt Änderungen vor und übernimmt sie der Reihe nach, sobald der Handler zurückkehrt. Die meisten Änderungen siehst du schon beim nächsten Lesen im selben Aufruf. So liefert `player_game_mode` direkt nach `player_set_game_mode` den neuen Spielmodus. Ausnahmen wie Erfahrung, Präfixe, Suffixe und Skins sind unten beschrieben.

## Regionen {#regions}

Die meisten Aufrufe funktionieren nur für Spieler in der aufrufenden Region. Bei Spielern in anderen Regionen erhältst du `out_of_region`. Betrifft ein Ereignis einen Spieler, läuft der Handler in dessen Region. Die Abfragen `player_by_name`, `player_by_uuid`, `player_online`, `player_name` und `player_uuid` funktionieren in jeder Region, in der globalen Instanz und im Netzwerk-Thread.

## Spieler finden {#finding-players}

| Aufruf | Rückgabewert | Fehler |
| --- | --- | --- |
| `player_by_uuid(uuid)` | Der Spieler mit dieser UUID, wenn er online ist oder der Server ihn von einer früheren Sitzung kennt. | `not_found`. Beim Laden `wrong_phase`. |
| `player_by_name(name)` | Wie oben, aber die Suche erfolgt nach Namen ohne Beachtung der Groß- und Kleinschreibung. | `not_found`. Beim Laden `wrong_phase`. |
| `player_online(player)` | Gibt an, ob der Spieler zu Beginn des Ticks online war. Mit einem Handle aus einer früheren Sitzung gilt er als offline. | Beim Laden `wrong_phase`. |
| `player_name(player)` | Der Name des Spielers. | `stale_handle`, wenn der Server den Spieler nicht kennt. |
| `player_uuid(player)` | Die UUID des Spielers. | `stale_handle`. |
| `player_locale(player)` | Die im Client eingestellte Sprache, etwa `en_us`. Im Netzwerk-Thread funktioniert die Abfrage für alle Spieler, die online sind. | `stale_handle`. `out_of_region` bei einer Abfrage aus einer Region oder der globalen Instanz, wenn sich der Spieler in einer anderen Region befindet. |

Ist ein bereits bekannter Spieler offline, kannst du sein Handle nur mit `player_name`, `player_uuid` und `player_online` verwenden.

## Kontoprofile {#account-profiles}

Ab API 1.160 kannst du `player_profile_by_name` und `player_profile_by_uuid` nur in `GlobalCtx` oder in `ServerCtx` mit `whole_world` aufrufen. Fordere zuerst `events` und `net_http` an und abonniere `"player_profile_result"`. Namen bestehen aus 1 bis 16 ASCII-Buchstaben, Ziffern oder Unterstrichen.

In Providern, Diensthandlern, der Befehlsvervollständigung, Live-Instanzen, `server_stopping` und beim Entladen sind keine Abfragen möglich. Antwortet ein Befehl mit einem Fehler, verwirft der Server dessen Abfragen.

Für jede angenommene Anfrage erhältst du einen positiven `i64`-Wert, der `request` im Ereignis entspricht. Der Server nimmt pro Tick bis zu 4 Anfragen aus der Warteschlange und sendet höchstens 1 an die Kontodienste. Bis zum Ende der Zustellung zählt jede Anfrage für die Grenzen von 8 pro Plugin und 64 pro Server. Bei voller Warteschlange erhältst du `budget_exceeded`.

Neuladen oder Deaktivieren beendet die Zustellung. Laufende Dienstaufrufe belegen ihren Platz, bis der Server die Antworten abgeholt hat.

Die Abfragen nutzen denselben größenbegrenzten Profilcache wie `/fetchprofile`. Die Namenssuche kann eine gültige UUID-Zuordnung lesen. Sie erzeugt keine Offline-Identitäten und ändert weder gespeicherte Benutzer noch deren Reihenfolge nach letzter Nutzung. Mit `cache_only: true` vermeidest du Netzwerkanfragen.

Lies das Ereignis mit `ProfileResult.read(e)`. Bei `ok` enthält `profile` die UUID, den Namen und die Eigenschaften mit optionalen Signaturen. Die Reihenfolge der Eigenschaften im Ereignis kann von der Dienstantwort abweichen. `cached` gilt auch für gespeicherte negative Antworten. `not_found` bedeutet, dass kein Konto passt oder dass mit `cache_only` nichts im Cache steht. `io_error` bedeutet, dass die Kontodienste ausgefallen sind, was nichts über das Konto aussagt. Lehnen sie eine Anfrage ab, weil es zu viele waren, sendet der Server ihnen 60 Sekunden lang keine Abfragen, nach drei Fehlern in Folge 30 Sekunden lang. Eine Abfrage, die sie braucht, erhält in dieser Zeit sofort `io_error`. Im Ereignis bedeutet `budget_exceeded`, dass das Profil zum Senden zu groß war.

Dieses Beispiel braucht außerdem `commands`. Wer den Befehl ausführt, erhält die Anfragenummer. Der Server protokolliert die Anzahl der Eigenschaften oder den Ergebnisstatus.

```calx
import calcite.{AbiError, GlobalCtx, LOG_LEVEL_INFO}
import calcite.attrs.{command, on, plugin}
import calcite.kit.{Event, Text}
import calcite.profiles.{ProfileResult}

@plugin(id: "profilecheck", api: "1.160")
pub struct ProfileCheck {
    lookup: Lookup
    ready: Ready
}

@command("cachedprofile")
pub fn lookup(ctx: GlobalCtx, name: String) -> Text ! Text {
    let request = try ctx.player_profile_by_name(name, cache_only: true)
    return Text.plain("Queued request {request}")
}

@on("player_profile_result")
pub fn ready(ctx: GlobalCtx, e: Event) ! AbiError {
    let result = try ProfileResult.read(e)
    if let profile = result.profile {
        let count = profile.properties.len()
        try ctx.log(LOG_LEVEL_INFO, "Request {result.request} returned {count} properties")
    } else {
        try ctx.log(LOG_LEVEL_INFO, "Request {result.request} returned status {result.status}")
    }
}
```

## Spielerdaten abfragen {#reading-a-player}

| Aufruf | Rückgabewert | Fehler |
| --- | --- | --- |
| `player_location(player)` | Ein `Location` mit dem Welt-Handle sowie `x`, `y`, `z`, `yaw` und `pitch`. | `out_of_region`, `stale_handle`. |
| `player_game_mode(player)` | `GAME_MODE_SURVIVAL`, `GAME_MODE_CREATIVE`, `GAME_MODE_ADVENTURE` oder `GAME_MODE_SPECTATOR`. | `out_of_region`, `stale_handle`. |
| `player_abilities(player)` | Ein `Abilities` mit `flags` (1 unverwundbar, 2 fliegt, 4 darf fliegen, 8 Kreativmodus mit sofortigem Blockabbau und ohne Gegenstandsverbrauch), `fly_speed` und `walk_speed`. | `out_of_region`, `stale_handle`. |
| `player_experience(player)` | Ein `ExperienceStatus` mit den zu Beginn des Callbacks festgeschriebenen Werten für Level (`level`), Füllstand des Erfahrungsbalkens (`progress`) und gespeicherte Gesamtpunktzahl `total` (`XpTotal`). Vorgemerkte Änderungen durch `player_give_experience` sind noch nicht enthalten. | `wrong_phase`, wenn keine Momentaufnahme vorliegt. `out_of_region`, `stale_handle`. |
| `player_enchantment_seed(player)` | Liest den Startwert für den Zaubertisch zu Beginn des Rückrufs. | `wrong_phase` ohne Momentaufnahme. `out_of_region`, `stale_handle`. |
| `player_advancement_done(player, id)` | Gibt an, ob der Spieler einen Fortschritt wie `minecraft:story/root` abgeschlossen hat. Nur bei einem bekannten, noch offenen Fortschritt erhältst du `false`. | `bad_argument` bei ungültiger ID, `not_found` bei unbekanntem Fortschritt. `wrong_phase`, wenn keine Momentaufnahme vorliegt. `out_of_region`, `stale_handle`. |
| `player_advancement(player, id)` | Der Stand des Spielers bei einem Fortschritt mit dem Zeitpunkt jedes Kriteriums. `AdvancementProgress.read` wertet ihn aus: siehe [Fortschritte](#advancements). | `bad_argument`, `not_found`, `budget_exceeded`, `unsupported`, `out_of_region`, `stale_handle`. |
| `player_entity(player)` | Die `Entity` des Spielers für `entity_snapshot`. Das Handle verfällt beim Respawn, beim Weltwechsel und beim Verlassen des Servers. | `unsupported`, solange die Spielerentität noch nicht existiert. `out_of_region`, `stale_handle`. |
| `player_inventory(player)` | Das Inventar des Spielers für diesen Aufruf. Siehe [Inventare](inventories.md). | `out_of_region`, `stale_handle`. |
| `player_selected_slot(player)` | Der Index des ausgewählten Slots in der Schnellzugriffsleiste von `0` bis `8` (wie in `player_inventory`). | `out_of_region`, `stale_handle`. |
| `player_merchant(player)` | Ein `Merchant` für das geöffnete Handelsmenü mit der `entity` des Händlers, der Handelserfahrung `xp` und dem `level` des Dorfbewohners sowie `flags` (1 Dorfbewohner statt fahrender Händler, 2 hat einen Arbeitsplatz). Bei einem fahrenden Händler sind `xp` und `level` jeweils 0. | `not_found`, wenn kein Handelsmenü geöffnet ist. `out_of_region`, `stale_handle`. |

Für einen Chunk genügt `player_chunk_sent(player, chunk_x, chunk_z)`. Für mehrere einmal `player_sent_chunks(player)` aufrufen und `contains(x, z)`, `contains_key(key)` oder `next()` nutzen. Ein Chunk vor dem ersten Versand fehlt, auch wenn der Server seine Entitäten schon verfolgt. Kein Aufruf lädt Chunks oder wartet auf den Client. Die Momentaufnahme bleibt unverändert. Ein Chunk, der neu gesendet werden muss, gilt nicht als gesendet, solange er wartet. In `chunk_watch` einer Live-Instanz zählen die Chunks, die gleich gesendet werden, noch nicht.

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.sent_chunks.{SentChunks}

pub fn visible(ctx: RegionCtx, p: Player) -> i32 ! AbiError {
    var chunks = try SentChunks.read(try ctx.player_sent_chunks(p))
    var count = 0
    while let chunk = chunks.next() {
        if chunk.z < 0 { count += 1 }
    }
    return count
}
```

Jedes Ergebnis von `next()` hat eine Welt, X und Z. `key()` speichert X in den unteren und Z in den oberen 32 Bits. `rewind()` beginnt von vorn. Liefert `stale_handle` für einen Spieler, der gegangen ist oder nach seinem Tod in keiner Welt ist, `out_of_region` für einen in einer anderen Region, `wrong_phase`, solange der Client neu konfiguriert wird oder der Spieler die Welt wechselt, `not_found`, solange die Ansicht während der Aufzeichnung oder Wiedergabe zurückgehalten wird, und `unsupported` in einem Aufruf, der die Verbindung nicht erreicht.

## Rezeptbuch {#recipe-book}

Verwende `RecipeBook.read(ctx, player)` in einem Regions-, Server- oder Live-Aufruf mit Lesezugriff auf die Entität des Spielers. Der Aufruf liest einmal den gesamten Verbund. Dabei gilt die Grenze von 1 MiB für `entity_nbt_read`. Liegt der Verbund schon vor, verwende `RecipeBook.from_nbt(tag)`.

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.recipe_book.{RecipeBook}

pub fn highlighted(ctx: RegionCtx, player: Player, id: String) -> bool? ! AbiError {
    let book = (try RecipeBook.read(ctx, player)) else return none
    return some(book.highlighted.contains(id))
}
```

Fehlt `recipeBook`, ist das Ergebnis `none`. Ein leeres Buch enthält zwei leere Mengen. `known` enthält die erlernten Rezepte und `highlighted` die noch zur Anzeige markierten. Beide behalten die gespeicherte Reihenfolge der IDs mit Namensraum bei. Nach dem Neuladen können in beiden Mengen IDs entfernter Rezepte verbleiben. Ein bekanntes Rezept ist nicht unbedingt herstellbar.

Bei `crafting`, `furnace`, `blast_furnace` und `smoker` geben `open` und `filtering` an, ob der jeweilige Reiter geöffnet ist und ob der Spieler den Filter für herstellbare Rezepte ausgewählt hat.

## Fortschritte {#advancements}

`calcite.advancements` liest die geladenen Fortschritte des Servers, nachdem alle Datenpakete angewendet wurden, und den Stand eines Spielers bei einem davon. Verwende es in einem Regions-, Server- oder Live-Aufruf mit API 1.171.

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.advancements.{Advancement, AdvancementProgress}

pub fn to_go(ctx: RegionCtx, player: Player) -> String ! AbiError {
    let goal = try Advancement.read(ctx, "minecraft:adventure/adventuring_time")
    let progress = try AdvancementProgress.read(ctx, player, goal.id)
    if progress.done { return String("Done") }
    return "{progress.remaining().len()} of {goal.criteria.len()} criteria to go"
}
```

`Advancement.ids(ctx)` listet die IDs aller geladenen Fortschritte auf, auch die von Rezepten. `Advancement.read` liefert zu einem Fortschritt den `name`, wie ihn der Chat zeigt, die `criteria` und den Platz im Baum mit `parent`, `root` und den direkten `children`. `requirements` enthält Gruppen von Kriterien, von denen ein Spieler je eines braucht. `display` ist `none`, wenn der Fortschritt nie angezeigt wird. `root` ist `none`, wenn ein Vorfahre nicht geladen ist.

`AdvancementProgress.read` sagt mit `done`, ob der Spieler fertig ist. `awarded()` und `remaining()` teilen die Kriterien auf, und `obtained(criterion)` liefert den Zeitpunkt in Millisekunden seit 1970 UTC. Das Spiel speichert ganze Sekunden, daher gehen die Millisekunden verloren, wenn der Spieler neu beitritt oder die Datenpakete neu geladen werden. Beide Ergebnisse sind Kopien. Lies sie nach einer Änderung erneut.

Ein unbekannter Fortschritt gibt `not_found` zurück und eine ungültig formatierte ID `bad_argument`. Ein Ergebnis über 1 MiB gibt `budget_exceeded` zurück, ein Aufruf ohne Zugriff auf die Daten des Servers oder die Verbindung des Spielers `unsupported`. Dahinter stehen die Aufrufe `advancement_list`, `advancement_info` und `player_advancement`.

Ein natives Plugin kann den Stand in seiner [Live-Instanz](live-instance.md#players) auch ändern. Dort gibt `progress.award(ctx, criterion)` dem Spieler ein Kriterium, und `progress.revoke(ctx, criterion)` entzieht es wieder. Beide geben zurück, ob sich etwas geändert hat. Beim Entziehen bleiben Belohnungen erhalten.

## Spielerzustand ändern und Aktionen auslösen {#changing-a-player}

| Aufruf | Wirkung | Fehler |
| --- | --- | --- |
| `player_send(player, text, overlay)` | Sendet eine Systemnachricht. Ist `overlay` wahr, erscheint sie über der Schnellzugriffsleiste. Für `text` brauchst du eine NBT-Textkomponente, die du mit `Text.component` erstellst. `tell` fasst diese Schritte zusammen. | `bad_layout`, wenn `text` keine NBT-Daten enthält, `bad_argument`, wenn es keine Textkomponente ist oder die Größe 1 MiB überschreitet. `stale_handle`, wenn der Spieler gerade den Server verlässt. |
| `player_teleport(player, to)` | Teleportiert den Spieler zu einer `Location`. Innerhalb der Region geschieht das sofort. Andernfalls übernimmt die Zielregion den Spieler, sobald ihre Chunks geladen sind. Benötigt `world_write`. | `bad_argument` bei nicht endlichen Koordinaten oder Blickwinkeln sowie bei Werten außerhalb dieser Grenzen: −30.000.000 ≤ X, Z < 30.000.000 und −20.000.000 ≤ Y < 20.000.000. `bad_handle`, wenn `to.world` keine Welt bezeichnet. `stale_handle`, wenn die Welt nicht geladen ist oder der Spieler tot ist, gerade respawnt oder den Server verlässt. `denied` in einem `"player_teleport"`-Handler. Ändere dort direkt das Feld `to` des Ereignisses. |
| `player_teleport_request(player, to)` | Fordert eine Teleportation an, sobald die Zielchunks bereit sind. Erfordert ein Abonnement von `player_teleport_result`. Auch innerhalb einer Region wartet die Anfrage auf die Barriere. Außerhalb des eigenen Aufrufs oder ohne Abonnement gilt `wrong_phase`, bei 8 wartenden Reisen dieses Spielers oder 256 auf dem Server (alle Plugins zusammen) `budget_exceeded`. | Gleiche Prüfungen für Spieler und Ziel wie bei `player_teleport`. Erfordert `world_write`. |
| `player_move_by(player, by)` | Verschiebt den Spieler innerhalb seiner Welt um den angegebenen Versatz, ähnlich wie `/tp @s ~100 ~ ~`. Der Client addiert den Versatz zur dann aktuellen Position. So kann der Spieler weiterlaufen und sich umsehen, während `player_teleport` beides unterbricht. Das eignet sich für Übergänge zwischen zwei gleich aussehenden Orten. Benötigt `world_write`. | Wie bei `player_teleport`. Du erhältst `bad_argument`, wenn eine Komponente des Versatzes nicht endlich ist oder das Ziel außerhalb der genannten Grenzen liegt. |
| `player_teleport_cost(player, to, levels)` | Merkt eine Teleportation zum Preis von `levels` Erfahrungsleveln vor. Benötigt `world_write`. Bei einem Preis von 0 verhält sich der Aufruf wie `player_teleport`. Bei kostenpflichtigen Teleportationen prüft der Server den Levelstand erneut und zieht die Level erst bei der Ankunft ab. Die Zielkoordinaten dürfen sich innerhalb der angeforderten Welt ändern. Bei Abbruch, Umleitung in eine andere Welt, ungeladenem Zielchunk oder zu wenigen Leveln zum Zeitpunkt der Teleportation fallen keine Kosten an. | Wie bei `player_teleport`, zusätzlich `bad_argument` bei negativem Preis, `denied` bei zu wenigen Leveln zum Zeitpunkt der Anfrage und `wrong_phase`, wenn keine Momentaufnahme der Erfahrung vorliegt. |
| `player_teleport_cost_points(player, to, points)` | Merkt eine Teleportation für `points` Erfahrungspunkte vor. Ein Punkt ist auf jedem Level gleich viel wert. Es zählen die für das aktuelle Level nötigen Punkte und die Punkte im Erfahrungsbalken. Der Wert `total` bleibt unberücksichtigt. Wie bei `player_teleport_cost` wird erst bei Ankunft abgerechnet. Benötigt `world_write`. | Wie bei `player_teleport_cost`. Bei zu wenigen Punkten zum Zeitpunkt der Anfrage erhältst du `denied`. |
| `player_set_game_mode(player, mode)` | Ändert den Spielmodus wie `/gamemode`. Benötigt `player_admin`. | `bad_argument` bei unbekanntem Spielmodus. |
| `player_heal(player, amount)` | Heilt nach erfolgreichem Aufruf einen lebenden Spieler in dieser Region bis höchstens zur aktuellen Maximalgesundheit. Benötigt `world_write`. Der Client erhält die Änderung über das übliche Gesundheitspaket. Du kannst die Funktion aus `item_consumed` aufrufen. | `bad_argument` bei einem negativen oder nicht endlichen Wert. Tote Spieler werden nicht wiederbelebt. |
| `player_spin_attack(player, ticks, damage, item)` | Startet nach erfolgreichem Aufruf einen Drehangriff eines lebenden Spielers für 1 bis 1200 Ticks. Ein neuer Drehangriff ersetzt den vorigen, auch den eines Dreizacks, und 0 Ticks beenden ihn. Der Grundschaden muss endlich und nicht negativ sein. Gib einen NBT-Stapel oder für einen unbewaffneten Angriff leere Bytes an. Die Kopie nutzt keinen der Gegenstände in den Händen ab. Eine so übergebene Axt setzt keinen Schild außer Kraft, und bei einem unbewaffneten Angriff kann ein Schwert in der Haupthand trotzdem einen Rundumschlag auslösen. Der Aufruf erzeugt weder Schub noch Auftrieb oder Klang. Der Angriff endet beim Aufprall, nach Ablauf der Zeit oder wenn der Spieler zum Zuschauer wird. Benötigt `world_write`. | `denied` bei Zuschauern und reitenden Spielern, außer bei 0 Ticks. `bad_argument` bei ungültigen Werten, `bad_layout` bei Bytes, die kein NBT sind. `stale_handle` bei toten Spielern oder solchen, die den Server verlassen, `out_of_region` bei Spielern, die nicht hier sind, `unsupported` ohne Entität. `wrong_phase`, solange der Server noch keinen Stapel lesen kann. Bei einem fehlgeschlagenen Aufruf, Wiedereinstieg nach dem Tod oder Weltwechsel entfällt der Auftrag. |
| `player_give_experience(player, points)` | Gibt einem lebenden Spieler in dieser Region nach erfolgreichem Aufruf wie `/xp add <player> <points> points` Erfahrungspunkte. Der Server aktualisiert Level, Erfahrungsbalken und Gesamtpunktzahl und sendet sie erneut an den Client. Ein negativer Wert für `points` zieht Punkte bis auf 0 ab. Benötigt `world_write`. | `stale_handle` oder `out_of_region`, wenn der Spieler nicht in dieser Region ist oder keine Entität hat. |
| `player_give_levels(player, levels)` | Vergibt nach erfolgreichem Aufruf wie `/xp add <player> <levels> levels` ganze Level. Der Füllstand des Erfahrungsbalkens bleibt erhalten. Negative Werte für `levels` ziehen Level ab, höchstens bis Level 0 mit leerem Balken. Benötigt `world_write`. | `stale_handle` oder `out_of_region`, wenn der Spieler nicht in dieser Region ist oder keine Entität hat. |
| `player_set_experience(player, experience)` | Ersetzt Level, Erfahrungsbalken und gespeicherte Gesamtpunktzahl. Mit einem zuvor ausgelesenen `ExperienceStatus` stellst du den ursprünglichen Stand exakt wieder her, etwa nach einem Minispiel. Dabei ertönt kein Ton für den Levelaufstieg. Benötigt `world_write`. | `bad_argument` bei einem Level außerhalb von 0 bis 238609311, einem Füllstand unter 0 oder ab 1 oder einer negativen Gesamtpunktzahl. |
| `player_show_experience(player, level, progress)` | Zeigt nur im Client dieses Spielers ein anderes Level und einen anderen Balken an, etwa für einen Countdown. Die tatsächliche Erfahrung bleibt unverändert. Die Anzeige gilt bis zur nächsten Übertragung der echten Werte. Um sie vorher wiederherzustellen, zeige die Werte aus `player_experience` an. | `bad_argument` bei negativem Level oder einem Füllstand außerhalb von 0 bis 1. |
| `player_set_enchantment_seed(player, seed)` | Setzt den Startwert nach erfolgreichem Aufruf. Ein offener Tisch aktualisiert seine Angebote im nächsten Tick. Gleicher Gegenstand, Startwert und gleiche Bücherregale ergeben dieselben Angebote. Erfordert `world_write`. | `stale_handle` oder `out_of_region`, wenn der Spieler fehlt oder keine Entität hat. |
| `player_merchant_reset(player)` | Wählt für den Dorfbewohner im geöffneten Handelsmenü neue Angebote aus und zeigt sie samt Preisen an. Die Auswahl erfolgt wie bei den ersten Angeboten in Vanilla anhand von Beruf und Stufe. Nach der Rückkehr aus dem Aufruf muss das Menü noch geöffnet sein. Benötigt `world_write`. Dein Plugin entscheidet, welche Dorfbewohner infrage kommen. Frage dazu zuerst `player_merchant` ab. | `not_found`, wenn kein Handelsmenü geöffnet ist. `bad_argument` bei einem fahrenden Händler. |
| `player_merchant_preview(player, channel)` | `world_write`, `modded_clients`. Reserviert spätere Handelsangebote und sendet eine Vorschau, solange das Menü desselben Dorfbewohners offen ist und der Client den Kanal angemeldet hat. Die Nutzlast beginnt mit 0 bei einer leeren Liste oder mit 1 gefolgt von der Vanilla-Kodierung der Angebote. Die Angebote bleiben gespeichert und werden beim Stufenaufstieg verfügbar. Ohne `protocol` in `plugin.toml` wird `unsupported` zurückgegeben. Die Angebote richten sich nach dem Standort des Dorfbewohners zur Vorschauzeit. Ruf und Held des Dorfes beeinflussen die angezeigten Preise nicht. Beim Zurücksetzen können Vanilla-Entdeckerkarten bis zur Freischaltung neu ausgelost werden. Erst dann sucht der Server im Hintergrund vom aktuellen Standort des Dorfbewohners aus nach Zielen. Kartenangebote erscheinen, sobald die Karten fertig sind. Findet der Server kein Ziel, versucht er ein anderes, noch nicht verwendetes Angebot derselben Gruppe. Nur die Vanilla-Kombination aus Kartenmodifikator und anschließendem Verwerfungsfilter wird aufgeschoben. Bei anderen Datenpaketen kann die Suche im Tick stattfinden. Gruppen mit bereits erstellten Karten bleiben erhalten. Zu große Nutzlasten entfallen ohne Fehlermeldung. Nach einem Zurücksetzen oder Stufenaufstieg die Vorschau erneut anfordern. | `not_found` ohne geöffnetes Handelsmenü oder bei unregistriertem Kanal. `bad_argument` bei einem fahrenden Händler. `denied` bei fehlender Kanalberechtigung. |
| `player_set_abilities(player, abilities)` | Ändert die Fähigkeiten und sendet sie an den Client. Benötigt `player_admin`. | `bad_argument` bei einem Flagwert über 15, bei aktivem Flug ohne Flugerlaubnis oder einer Geschwindigkeit außerhalb von 0 bis 1. |
| `player_kick(player, reason)` | Trennt die Verbindung des Spielers wie `/kick` unter Angabe eines Grundes. Die Trennung wird vorgemerkt. Sobald der aufrufende Handler oder Callback zurückkehrt, wird wie bei `/kick` das Ereignis `"player_kick"` ausgelöst. Bei einem Abbruch bleibt der Spieler hier. Das Ergebnis erfährst du im eigenen `"player_kick"`-Handler. Benötigt `player_admin`. | `bad_argument` oder `bad_layout`, wenn der Grund keine NBT-Textkomponente ist. `denied` in einem Handler für `"player_kick"` oder `"player_transfer"`. `stale_handle`, wenn der Spieler gerade den Server verlässt. |
| `player_transfer(player, server, port)` | Leitet den Spieler wie `/transfer` an einen anderen Server weiter. Die Weiterleitung wird vorgemerkt. Sobald der aufrufende Handler oder Callback zurückkehrt, wird wie bei `/transfer` das Ereignis `"player_transfer"` ausgelöst. Ein Abbruch verhindert die Weiterleitung. Das Ergebnis erfährst du im eigenen `"player_transfer"`-Handler. Benötigt `player_admin`. | `bad_argument`, wenn `server` leer oder länger als 32767 Byte ist oder der Port außerhalb von 1 bis 65535 liegt. `denied` in einem `"player_transfer"`-Handler. `stale_handle`, wenn der Spieler gerade den Server verlässt. |
| `player_change_server(player, server)` | Schickt den Spieler über seine bestehende Verbindung auf einen anderen Server des [Netzwerks](../guide/network.md), angegeben mit dessen ID aus `network.toml`. Der Wechsel wird vorgemerkt. Sobald der aufrufende Handler oder Callback zurückkehrt, wird `"player_change_server"` ausgelöst. Ein Abbruch verhindert den Wechsel. Der Spieler spielt hier weiter, bis der andere Server einen Platz für ihn hat. Hat er keinen, bleibt der Spieler und erfährt den Grund im Chat. Benötigt `player_admin`. | `not_found` für einen Server, der nicht zum Netzwerk gehört. `bad_argument` für diesen Server. `denied` in einem `"player_change_server"`- oder `"player_transfer"`-Handler. `stale_handle`, wenn der Spieler gerade den Server verlässt. |
| `player_connection(player)` | Liefert die Verbindung des Spielers für [eigene Nutzdaten und Rohpakete](raw-packets.md). In Handlern für `player_login` und `configuration_start` funktioniert das auch für den Spieler des Ereignisses, der noch nicht online ist. | `stale_handle`, wenn der Spieler offline ist oder gerade den Server verlässt. |
| `connection_player(connection)` | Liefert im Netzwerk-Thread umgekehrt den Spieler zur Verbindung des aktuellen Aufrufs, etwa den Absender eigener Nutzdaten. | `wrong_phase` außerhalb eines Netzwerkaufrufs oder bevor die Verbindung die Spielphase erreicht hat. |

Die Berechnungen übernimmt `calcite.experience`. Mit `spendable(xp)` ermittelst du die verfügbaren Punkte eines Spielers, mit `to_reach(level)` die für ein Level insgesamt nötigen Punkte und mit `needed(level)` die Punkte bis zum nächsten Level. `from_points(points)` liefert den zu einer Punktzahl gehörenden `ExperienceStatus`. `spend(ctx, player, points)` zieht die Punkte nur bei ausreichendem Guthaben ab und meldet, ob das gelungen ist. Verwende die Funktion pro Aufruf nur einmal je Spieler, da sie vorgemerkte Änderungen noch nicht sieht. `drop_points(ctx, world, at, points)` lässt Erfahrungskugeln im entsprechenden Wert fallen.

Eine Teleportation löst `"player_teleport"` aus. Das Feld `cause` nennt den Auslöser: Befehl, Enderperle, Chorusfrucht, Portal oder Plugin.

## Zähler und letzter Todesort {#counters-and-last-death}

`player_counters(player)` liest alles auf einmal, was der Server für einen Spieler zählt. Ein `CounterEdit` aus `calcite.player_counters` ändert es. Beides braucht API 1.177.

| Feld | Was es zählt | Änderbar auf |
| --- | --- | --- |
| `idle_ms` | Millisekunden seit der letzten Aktion des Spielers, wie `player-idle-timeout` sie zählt. | 0, mit `mark_active`. |
| `attack_ticks`, `attack_period` | Ticks, seit die Angriffsstärke zuletzt neu begann, und Ticks bis zum vollen Angriff beim aktuellen Angriffstempo. `attack_strength(counters)` liefert den Anteil des nächsten Angriffs, von 0 bis 1. | 0 Ticks, mit `restart_attack`. |
| `experience_cooldown` | Ticks, bis der Spieler die nächste Erfahrungskugel aufnehmen kann. | Ein negativer Wert verhindert das Aufnehmen, bis er geändert wird. Ein Respawn (auch nach dem Abspann), ein Beitritt und ein Hot Restart setzen ihn wieder auf 0. |
| `exhaustion` | Erschöpfung durch Hunger. Über 4 zieht der nächste Tick 4 ab und verbraucht einen Sättigungspunkt oder, wenn keiner übrig ist, einen Hungerpunkt. | 0 bis 40. |
| `food_timer` | Ticks bis zur nächsten Heilung durch Nahrung oder zum nächsten Hungerschaden. | Nur lesbar. |
| `warning_level`, `since_warning`, `warning_cooldown` | Warnungen durch Sculk-Kreischer, die Ticks seit der letzten und die Ticks, bis die nächste zählen kann. Nach 12.000 Ticks ohne Warnung sinkt die Stufe um 1. | 0 bis 4 für die Stufe, mindestens 0 für die Ticks. `warn` fügt eine Warnung hinzu, wie ein Kreischer es tut. |

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.player_counters.{CounterEdit, attack_strength}

// In `player_attack_entity`, a parry costs the attacker their attack strength and leaves them hungrier.
pub fn parried(ctx: RegionCtx, attacker: Player) -> bool ! AbiError {
    let now = try ctx.player_counters(attacker)
    if attack_strength(now) < 0.9f32 { return false }
    let tired = (now.exhaustion + 2.0f32).min(40.0f32)
    try CounterEdit { restart_attack: true, exhaustion: some(tired) }.apply(ctx, attacker)
    return true
}
```

Ruf `parried` bei `"player_attack_entity"` auf, also noch vor dem Schlag. Bei `"entity_damage"` hat der Schlag die Angriffsstärke schon zurückgesetzt, und `parried` gibt `false` zurück. Auch die Änderung greift vor dem Schlag, `restart_attack` schwächt also auch ihn.

Eine Änderung braucht `world_write`. War der Aufruf erfolgreich, führt der Server sie vollständig aus, sobald das Ereignis oder der [Schritt](worlds-and-blocks.md#when-blocks-are-set) vorbei ist. Bis dahin lesen derselbe Aufruf und spätere Handler noch die alten Werte. Erhöhen zwei von ihnen denselben Zähler, gilt also nur die letzte Änderung. Eine leere Änderung oder ein Wert außerhalb des Bereichs scheitert mit `bad_argument`. Ein Spieler in einer anderen Region ergibt `out_of_region`. Ist der Spieler gegangen oder gestorben und in keiner Welt mehr, kommt `stale_handle`. Der Client erfährt nichts davon, seine Angriffsanzeige zählt selbst. Ohne SDK nimmt `player_counters_edit` dieselben Änderungen als Datensatz mit einem Bit für jede.

`player_food_rates(player)` liest, wie oft Nahrung einen Spieler heilt und Hunger ihm schadet. `player_set_food_rates(player, rates)` ändert das nur für diesen Spieler.

| Feld | Ticks zwischen | Normal |
| --- | --- | --- |
| `saturated_heal_period` | Heilungen bei 20 Hungerpunkten, solange Sättigung übrig ist. | 10 |
| `heal_period` | Anderen Heilungen, ab 18 Hungerpunkten. | 80 |
| `starve_period` | Hungerschäden bei 0 Hungerpunkten. | 80 |

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.player_counters.{normal_food_rates}

// Food heals someone resting at an inn twice as often, until they leave it.
pub fn rest(ctx: RegionCtx, player: Player, resting: bool) ! AbiError {
    var rates = normal_food_rates()
    if resting { rates.heal_period = 40 }
    try ctx.player_set_food_rates(player, rates)
}
```

Zum Ändern brauchst du `world_write`. War der Aufruf erfolgreich, ändern sich alle drei Werte zusammen, sobald das Ereignis oder der Schritt vorbei ist. Derselbe Aufruf und spätere Handler lesen sofort die neuen Werte. Lies sie also zuerst, wenn du nur einen ändern und die anderen behalten willst. Ein Wert unter 1 scheitert mit `bad_argument` und ändert nichts. Was `food_timer` gezählt hat, bleibt erhalten, ein kürzerer Abstand kann also schon beim nächsten Tick vorbei sein. Egal wie kurz `starve_period` ist, Hunger schadet einem Spieler höchstens alle 10 Ticks. Die eigene Heilung im Schwierigkeitsgrad Friedlich und die Spielregel `natural_health_regeneration` wirken wie bisher.

Die Werte bleiben, wenn der Spieler die Welt wechselt, das End verlässt oder in die Konfiguration zurückkehrt, und wenn das Plugin deaktiviert wird. Nach einem Tod, beim Beitritt und nach einem Hot Restart hat der Spieler wieder die normalen, die `normal_food_rates()` liefert. Gespeichert werden sie nie.

Um die Werte oder ein negatives `experience_cooldown` erneut zu setzen, nutze `"player_join"` und `"hot_restart_adopt"`. `"player_respawn"` tritt auf, bevor es den neuen Spieler gibt. Was du dort setzt, scheitert mit `stale_handle` oder geht verloren. Plane dort stattdessen eine [Aufgabe für den Spieler](tasks-and-messages.md#tasks) mit einem `delay` von 1 ein.

`player_set_last_death(player, world, pos)` ändert den Ort in `PlayerHistory`, an dem ein Spieler zuletzt gestorben ist. Mit `none` und `BlockPos {}` wird er vergessen. Der Client erfährt davon, wenn der Spieler das nächste Mal beitritt, wieder einsteigt oder die Welt wechselt. Ab dann zeigt ein Bergungskompass dorthin. Die Welt muss geladen sein und Y zwischen -2048 und 2047 liegen. Erfordert `world_write`.

## Spielersperren {#player-bans}

Für diese Aufrufe brauchst du `moderation`. Sie funktionieren nur in Befehlen und geplanten Callbacks der globalen Instanz (sonst `wrong_phase`). Du liest und änderst dieselben Sperren wie mit `/ban` und `/pardon`. Da die UUID den Spieler identifiziert, kann er dabei offline sein.

| Aufruf | Wirkung | Fehler |
| --- | --- | --- |
| `player_ban_create(uuid, name, expires, reason)` | Sperrt den Spieler, sobald der Aufruf zurückkehrt. `expires` ist ein Unix-Zeitstempel in Millisekunden, aufgerundet auf die nächste volle Sekunde. 0 bedeutet eine dauerhafte Sperre. Bleibt `reason` leer, verwendet der Server seinen Standardgrund. | `bad_argument` bei ungültigem Spielernamen, einem Grund mit mehr als 4096 Byte oder einem Ablaufzeitpunkt `expires` in der Vergangenheit oder nach dem Jahr 9999. `conflict`, wenn der Spieler bereits gesperrt ist oder eine Änderung seiner Sperre aussteht. |
| `player_ban_read(uuid)` | Liefert die aktive Sperre als NBT-Compound mit `entry`, `name`, `source`, `created` und, sofern vorhanden, `expires` und `reason`. Änderungen aus dem aktuellen Aufruf sind noch nicht enthalten. | `not_found`, wenn keine Sperre besteht. |
| `player_ban_pardon(uuid, entry)` | Hebt die Sperre auf, deren `entry`-Token du von `player_ban_read` erhalten hast. So kann ein Plugin nur eine Sperre aufheben, die es zuvor gelesen hat. Das Token gilt bis zum nächsten Serverneustart. | `not_found`, wenn keine Sperre besteht. `conflict` bei einem anderen Eintrag oder einer ausstehenden Änderung. |

Bei der ersten Anmeldung nach Ablauf einer befristeten Sperre führt der Server die übrigen Prüfungen wie die der Whitelist durch.

Mit `/tempban` sperrst du einen Spieler für die angegebene Anzahl von Minuten:

```calx
import calcite.{GlobalCtx, Player}
import calcite.attrs.{Access, command, permission, plugin}
import calcite.kit.{Text, now_millis}

@plugin(id: "tempban", name: "Temporary bans", version: "0.1.0")
pub struct TempBan {
    use_tempban: UseTempBan
    tempban: Tempban
}

@permission("tempban.use", default: Access.Op, level: 3)
pub struct UseTempBan {}

@command("tempban", requires: "tempban.use")
pub fn tempban(ctx: GlobalCtx, who: Player, minutes: i32) -> Text ! Text {
    if minutes < 1 { fail Text.plain("Give at least one minute.") }
    let name = try ctx.player_name(who)
    let until = (try now_millis(ctx)) + i64(minutes) * 60000
    try ctx.player_ban_create(try ctx.player_uuid(who), name.copy(), until, String("Take a break."))
    return Text.plain("Banned {name} for {minutes} minutes.")
}
```

Ist der Spieler online, trennt der Server die Verbindung mit der üblichen Sperrmeldung von Vanilla.

## Teams, Präfixe und Operatorstufen {#teams-prefixes-and-operator-levels}

Diese Aufrufe kannst du in einer Region oder in der globalen Instanz für alle Spieler verwenden, die online sind.

| Aufruf | Wirkung | Fehler |
| --- | --- | --- |
| `team_create(team)` | Erstellt ein Scoreboard-Team, falls es noch nicht existiert. Es wird mit der Welt gespeichert. Benötigt `world_write`. | `bad_argument`, wenn der Name nicht aus 1 bis 16 ASCII-Buchstaben, Ziffern, Punkten, Unterstrichen oder Bindestrichen besteht. |
| `team_remove(team)` | Entfernt ein Team und alle Mitgliedschaften darin. Benötigt `world_write`. | `bad_argument` bei ungültigem Namen. |
| `team_format(team, color, prefix, suffix)` | Legt die Teamfarbe (0 bis 15, −1 zum Zurücksetzen) und den formatierten Text vor und hinter den Namen der Mitglieder fest. Die übrigen Teamoptionen bleiben erhalten. Fehlt das Team, passiert nichts. Benötigt `world_write`. | `bad_argument` bei ungültigem Namen, unzulässigem Farbwert oder einem Präfix oder Suffix mit mehr als 256 Byte. |
| `player_set_team(player, team)` | Ordnet den Spieler einem Team zu. Mit `""` entfernst du ihn aus seinem bisherigen Team. Fehlt das angegebene Team, passiert nichts. Benötigt `world_write`. | `bad_argument` bei ungültigem Namen. `stale_handle`, wenn der Spieler offline ist. |
| `player_set_prefix(player, prefix)` | Zeigt im Chat, in der Tab-Liste und über dem Kopf des Spielers formatierten Text vor seinem Namen an. Mit `""` entfernst du das Präfix. Teams und signierter Chat bleiben unverändert. Benötigt `virtual`. | `bad_argument` bei mehr als 256 Byte. `stale_handle`. |
| `player_set_prefix_layer(player, prefix)` | Fügt auf dieselbe Weise ein vorübergehendes Präfix wie `[AFK]` hinzu. Jedes Plugin hat dafür eine eigene Ebene. Neue Ebenen erscheinen vor älteren und vor dem Basispräfix. Beim Aktualisieren behält die Ebene ihre Position. Mit `""` entfernst du nur die Ebene deines Plugins. Sie entfällt auch, wenn der Spieler die Verbindung trennt oder das Plugin entladen oder neu geladen wird. Benötigt `virtual`. | `bad_argument` bei mehr als 256 Byte. `stale_handle`. |
| `player_prefix(player)` | Liefert das von Plugins gesetzte Präfix mit allen Ebenen als NBT-Textkomponente. Teampräfixe und vorgemerkte Änderungen sind nicht enthalten. | `stale_handle`. |
| `player_set_suffix(player, suffix)` | Zeigt im Chat und in der Tab-Liste formatierten Text nach dem Namen des Spielers an, und zwar nach dem Zusatz seines Teams. Das Schild über dem Kopf ist eine eigene Zeile über dem Namen. Dort folgt das Suffix auf das Präfix. Teams und signierter Chat bleiben unverändert. Es ist immer nur das Suffix eines Plugins zu sehen. Das zuletzt gesetzte ersetzt das eines anderen Plugins, und `""` entfernt nur das eigene. Benötigt `virtual`. | `bad_argument` bei mehr als 256 Byte oder einem Steuerzeichen wie einem Zeilenumbruch. `stale_handle`. |
| `player_suffix(player)` | Liefert das von Plugins gesetzte Suffix als NBT-Textkomponente. Teams und vorgemerkte Änderungen sind nicht enthalten. | `stale_handle`. |
| `player_set_op_level(player, level)` | Gibt dem Spieler eine Operatorstufe von 0 bis 4. Sie gilt, bis du sie entfernst, der Spieler die Verbindung trennt oder das Plugin entladen wird. `ops.json` bleibt unverändert. Benötigt `session_op`. | `bad_argument` außerhalb von 0 bis 4. `stale_handle`. |
| `player_clear_op_level(player)` | Entfernt die vom Plugin gesetzte Operatorstufe. Damit gilt wieder die gespeicherte Stufe des Spielers. Benötigt `session_op`. | `stale_handle`. |

Präfix und Suffix gelten, bis du sie entfernst, der Spieler die Verbindung trennt oder das Plugin deaktiviert wird. Ein Neuladen des Plugins überstehen sie. Auch ein Hot Restart beendet sie, und danach tritt `"player_join"` nicht auf. Setze beide daher beim Beitritt, bei `"hot_restart_adopt"` und bei jeder Änderung des Rangs. Setzt du, was bereits gilt, sendet der Server nichts.

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.attrs.{Access, on, permission, plugin}
import calcite.kit.{Event, has_permission}

@plugin(id: "badges", name: "Badges", version: "0.1.0", api: "1.26")
pub struct Badges {
    staff: Staff
    member: Member
    join: Join
    back: Back
}

@permission("badges.staff", default: Access.Op)
pub struct Staff {}

@permission("badges.member", default: Access.Everyone)
pub struct Member {}

// `[Staff] Steve *` in chat and the tab list. Call it again when a rank changes.
fn show(ctx: RegionCtx, player: Player) ! AbiError {
    let staff = try has_permission(ctx, player, "badges.staff")
    let member = try has_permission(ctx, player, "badges.member")
    try ctx.player_set_prefix(player, if staff { "<red>[Staff]</red> " } else { "" })
    try ctx.player_set_suffix(player, if member { " <gold>*</gold>" } else { "" })
}

@on("player_join")
pub fn join(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    try show(ctx, player)
}

// A hot restart brought them along without a join.
@on("hot_restart_adopt")
pub fn back(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    try show(ctx, player)
}
```

Fordert das Manifest `session_op` an, erhält das Plugin diese Berechtigung, sofern der Serverbetreiber sie nicht verweigert. Bei `require-trusted-plugins=true` ist ein ausdrücklicher `grant`-Eintrag in `plugins/capabilities.toml` erforderlich, auch für Plugins aus `trusted-plugins`. Siehe [Berechtigungen](capabilities-and-budgets.md#capabilities).

## Vorübergehende Verbündete {#temporary-allies}

Ab API 1.112 kann ein Plugin mit `world_write` für einen Spieler in seiner Region einen Waffenstillstand mit einem Team der Anzeigetafel einrichten. Mit `ctx.player_set_ally_rule(player, "camp:visit", "keepers")` lassen etwa die Wachen einen Gast passieren. Kreaturen und Rüstungsständer des Teams gelten bei Bündnisprüfungen als Verbündete, etwa bei der Zielwahl und bei Schwungangriffen. Die meisten Mobs, die den Spieler schon verfolgen, geben auf. Sie schlagen nicht zurück, wenn der Spieler sie verletzt, und die Haustiere des Spielers sind nicht Teil des Waffenstillstands. Das Team des Spielers, PvP und die Regeln für direkten Schaden bleiben unverändert. Fehlt das Team, greift die Regel erst, wenn ein Team mit diesem Namen existiert.

Verwende einen Schlüssel im Namensraum deines Plugins mit höchstens 128 Byte. Derselbe Schlüssel ersetzt die Regel. Ein Spieler kann vier Regeln gleichzeitig haben, die aller Plugins zusammengezählt. Eine fünfte ergibt `budget_exceeded`. Spätere Versionen können mehr erlauben. `player_ally_rules(player)` liefert deine Regeln als NBT-Compound im Netzwerkformat, zum Beispiel `{"camp:visit": {team: "keepers"}}`, einschließlich ausstehender Änderungen dieses Aufrufs. Spätere Versionen können Felder ergänzen. `player_remove_ally_rule(player, key)` entfernt eine Regel. Scheitert der Aufruf, werden seine Änderungen verworfen. Die Regeln verfallen, wenn der Spieler die Verbindung trennt, das Plugin gestoppt oder neu geladen wird oder der Server neu startet.

## Spieler und Entitäten ausblenden {#hiding-players-and-entities}

Ab API 1.177 kann ein Plugin festlegen, was der Client eines Spielers von einem anderen Spieler oder einer Entität zeigt. Sonst ändert sich nichts. Ein ausgeblendeter Spieler bewegt sich, kollidiert, trifft und wird getroffen wie zuvor, und Befehle und Selektoren finden ihn weiterhin.

| Aufruf | Wirkung | Fehler |
| --- | --- | --- |
| `player_set_view(player, target, view)` | Legt einen `PlayerView` für das Handle eines Spielers oder einer Entität fest. `hidden` zeigt nichts davon, und ein Spieler fehlt auch in der Tab-Liste und auf der Ortungsleiste. `unlisted` hält einen Spieler nur aus der Tab-Liste heraus. `shown` beendet die Ansicht dieses Plugins. Benötigt `virtual`. | `bad_argument` für den Spieler selbst oder für `unlisted` bei einer Entität. `out_of_region`, wenn der Spieler oder die Entität nicht in dieser Region ist. `budget_exceeded` bei mehr als 1024 Zielen. |
| `player_view(player, target)` | Liest die Ansicht, die der Spieler bekommt, in den Bits 0 bis 7 und die dieses Plugins in den Bits 8 bis 15. Benötigt `virtual`. | `out_of_region`. `stale_handle`. |
| `player_set_list_order(player, order)` | Setzt einen Spieler in der Tab-Liste aller an eine Stelle. Höhere Zahlen kommen zuerst, und alle beginnen bei 0. Benötigt `virtual`. | `bad_argument` unter 0. `out_of_region`. |
| `player_list_order(player)` | Liest diese Stelle. | `out_of_region`. `stale_handle`. |

`calcite.visibility` fasst diese Aufrufe zusammen. Diese Funktion blendet jemanden aus oder wieder ein und gibt zurück, ob der Betrachter ihn jetzt sehen kann:

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.visibility.{hide_player, show_player, view_of_player}

pub fn toggle(ctx: RegionCtx, viewer: Player, other: Player) -> bool ! AbiError {
    if (try view_of_player(ctx, viewer, other)).can_see() {
        try hide_player(ctx, viewer, other)
    } else {
        try show_player(ctx, viewer, other)
    }
    return (try view_of_player(ctx, viewer, other)).can_see()
}
```

In `calcite.visibility` ändern `hide_player` und `show_player` die Sichtbarkeit in der Welt. `unlist_player` und `list_player` ändern unabhängig davon die Tab-Liste. Bei beiden Einschränkungen ist `ours` gleich `HiddenUnlisted`, für den Client gilt `Hidden`. Nach dem Einblenden bleibt der Spieler von der Liste fern.

Jedes Plugin hat seine eigene Ansicht, und der Spieler bekommt die, die am wenigsten zeigt. Beendest du deine, bleibt jemand ausgeblendet, solange ein anderes Plugin ihn ausblendet. Auch ein `HiddenPlayers`-Objekt zählt und hält einen Spieler unabhängig von der Ansicht aus der Tab-Liste heraus. Beim Lesen ist enthalten, was derselbe Aufruf festgelegt hat.

Ausblenden hat Vorrang vor [einmaligem Zeigen](virtual-objects.md#showing-something-once). Solange ein Spieler oder eine Entität ausgeblendet ist, erreichen Ausrüstung, Effekte, Ereignisse und Risse, die ein Plugin davon zeigt, den Betrachter nicht, und der Client des Betrachters kann über die ID nichts damit tun. Wird das Ziel wieder gezeigt, bekommt der Betrachter es so, wie es dann ist.

Der Betrachter muss in der aufrufenden Region sein, ebenso eine Entität. Ein anderer Spieler kann überall sein. Um jemanden vor allen auszublenden, legst du es für jeden Betrachter aus der Region fest, in der er sich befindet.

Eine Ansicht endet, wenn das Plugin gestoppt oder neu geladen wird, wenn einer der beiden Spieler geht oder wenn die Entität verschwunden oder entladen ist. Auch nach einem Hot-Restart sind alle wieder zu sehen. Wer beitritt, ist zu sehen, bis ein Plugin ihn ausblendet. Blende ihn also in `"player_join"` erneut aus. Worauf der Betrachter reitet, bleibt sichtbar, bis er absteigt.

Was ein ausgeblendeter Spieler im Chat schreibt, kommt weiterhin an, aber ohne sein signiertes Profil. Geräusche, Partikel, Geschosse, veränderte Blöcke und Markierungen auf gemeinsamen Karten können weiterhin auffallen. Verlass dich nicht allein auf das Ausblenden, um etwas geheim zu halten.

## Titel, Nahrung und Bücher {#titles-food-and-books}

Für diese Aufrufe brauchst du ein Manifest für API 1.1. Der Spieler muss sich in der aufrufenden Region befinden.

| Aufruf | Wirkung | Fehler |
| --- | --- | --- |
| `player_send_title(player, title, subtitle, fade_in, stay, fade_out)` | Sendet zuerst die Zeitangaben in Ticks, dann den Untertitel und zuletzt den Titel. Beide Zeilen sind NBT-Textkomponenten. Eine leere Bytefolge lässt die jeweilige Zeile unverändert. | `bad_argument` bei negativen Zeitangaben, einer Gesamtdauer über 2.147.483.647 Ticks oder wenn eine Zeile keine Textkomponente ist. |
| `player_clear_title(player, reset)` | Löscht beide Zeilen. Ist `reset` wahr, gelten wieder die Standardzeiten des Clients. | `out_of_region`, `stale_handle`. |
| `player_set_time(player, mode, ticks)` | Zeigt diesem Spieler eine eigene Tageszeit an. Modus 1 hält die Zeit bei `ticks` an, Modus 2 lässt sie der Weltzeit um `ticks` Ticks vorauslaufen und Modus 0 stellt die Weltzeit wieder her. Die Einstellung gilt, bis der Spieler den Server verlässt, der Server neu startet oder das Plugin neu geladen wird. | `bad_argument` bei einem anderen Modus oder wenn `ticks` in Modus 1 negativ ist. `out_of_region`, `stale_handle`. |
| `player_set_weather(player, weather)` | Zeigt diesem Spieler eigenes Wetter an. 0 steht für klaren Himmel, 1 für Regen, 2 für Gewitter und −1 für das Wetter der Welt. Die Einstellung gilt so lange wie die persönliche Tageszeit. | `bad_argument` bei anderen Werten. `out_of_region`, `stale_handle`. |
| `player_food(player)` | Ein `FoodStatus` mit dem Nahrungswert `food` (0 bis 20) und der Sättigung `saturation` (0 bis `food`). Frühere Änderungen aus diesem Aufruf sind bereits enthalten. | `out_of_region`, `stale_handle`. |
| `player_set_food(player, food, saturation)` | Setzt beide Werte und übermittelt sie an den Client. Die Erschöpfung bleibt unverändert. Benötigt `world_write`. | `bad_argument` bei Werten außerhalb dieser Bereiche. |
| `player_open_book(player, book)` | Öffnet ein beschriebenes Buch auf dem Bildschirm des Spielers, ohne es ihm zu geben. `book` ist ein Gegenstandsstapel im NBT-Format. Der Client meldet weder das Umblättern noch das Schließen des Buchs. Verwende für Bestätigungen daher einen [Dialog](virtual-objects.md). Benötigt `virtual`. | `bad_argument`, wenn der Stapel kein `minecraft:written_book` mit `written_book_content` ist oder mehr als 1 MiB umfasst. |

Mit `WritableBook` und `WrittenBook` aus `calcite.books` bearbeitest du eine unabhängige Kopie. Hier erstellt `.signed` eine signierte Kopie. Der Entwurf hat weiterhin eine Seite, der Spieler sieht zwei. Zum Öffnen brauchst du `virtual`. Der Client meldet das Umblättern nicht.

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.books.{BookPage, BookText, WritableBook}
import calcite.kit.{Text}

pub fn show_guide(ctx: RegionCtx, player: Player) ! AbiError {
    var draft = WritableBook {}
    try draft.add_page(BookText.plain("Welcome"))
    var guide = try draft.signed(BookText.plain("Guide"), "Ridge")
    try guide.add_page(try BookPage.from_text(ctx, Text.parse("<gold>Follow the trail"), none))
    try ctx.player_open_book(player, try guide.build(ctx))
}
```

Bei beiden Typen kopiert `.read(ctx, item)` die Buchdaten aus einem `ItemEdit`. `.write(ctx, mut item)` prüft das Buch, bevor es den Editor ändert. `.build(ctx)` erstellt einen neuen Bücherstapel. Um das Buch mit Feder eines Spielers zu signieren, rufe `.sign(ctx, mut item)` auf dem `WrittenBook` auf. Der Gegenstand wird zu einem beschriebenen Buch und behält Namen, Beschreibung und übrige Daten. `.write` auf ein Buch mit Feder gibt `bad_argument` zurück. Die Seitenzahlen für `.set_page` beginnen bei 1.

`BookText` enthält den ursprünglichen String `raw` und optional den gefilterten String `filtered`. `BookPage` verwendet für beide Felder NBT-Textkomponenten. Ein unsigniertes Buch fasst bis zu 100 Seiten mit jeweils höchstens 1024 UTF-16-Codeeinheiten. Der Titel eines signierten Buchs darf bis zu 32 Codeeinheiten lang sein. `generation` reicht von 0 bis 3. Der Server prüft die formatierten Seiten signierter Bücher.

`player_post_effects` liest die geordnete Liste der Shader, die der Client auf die Welt anwendet. `player_set_post_effects` nimmt eine Liste von IDs entgegen, `player_change_post_effect` eine ID und einen Schalter. Beide melden, ob sich die Liste geändert hat. Eine leere Liste entfernt alle Effekte. Änderungen erreichen den Client normalerweise am Ende des Ticks. `player_resend_post_effects` fordert bei erfolgreichem Aufruf ein neues Paket an. Ändern und erneutes Senden erfordern `world_write`.

Verwende eine namenlose NBT-Liste aus Zeichenketten mit höchstens 1.024 IDs und 1 MiB vor und nach dem Ergänzen der Namensräume. Eine vollständige ID darf bis zu 32.767 ASCII-Bytes lang sein. Fehlerhaftes NBT ergibt `bad_layout`, eine ungültige ID oder eine zu große Liste `bad_argument`. Bei einer zu großen gespeicherten Liste liefern Lesen, Ändern eines Eintrags und erneutes Senden `budget_exceeded`. Die Liste lässt sich weiterhin ersetzen oder leeren.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event, Text}

@plugin(id: "titles", name: "Titles", version: "0.1.0")
pub struct Titles {
    arrive: Arrive
}

// Half a second in, three seconds on screen, one second out.
@on("player_join")
pub fn arrive(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let title = try Text.parse("<gold>Welcome</gold>").component(ctx)
    let below = try Text.plain("Type /help to get started").component(ctx)
    try ctx.player_send_title(player, title, below, 10, 60, 20)
}
```

## Geräusche und Partikel für einzelne Spieler {#sounds-and-particles-for-one-player}

`player_play_sound(player, sound, at, volume, pitch)` und `player_particles(player, particle, at, spread, count, speed)` senden Geräusche und Partikel nur an den angegebenen Spieler. Die Position in seiner Welt darf beliebig weit entfernt sein. `world_play_sound` und `world_particles` erreichen dagegen alle Spieler in der Nähe der Position. Unter [Welten und Blöcke](worlds-and-blocks.md#sounds-and-particles) findest du auch die möglichen Fehler. Für Partikel mit Optionen wie farbigen Staub übergibst du den Spieler an `particle_show`.

## Ausrüstungsboni {#gear-bonuses}

Mit `player_equipment_effects(player, revision, rows)` verleihst du einem Spieler Effekte für seine angelegte Ausrüstung. Das funktioniert nur in einem `"player_equipment_changed"`-Handler und erfordert `world_write`. `rows` ist ein NBT-Compound mit Effekt-IDs und Verstärkerstufen von 0 bis 255. Er ersetzt alle bisher von deinem Plugin vergebenen Ausrüstungsboni. Ein leerer Compound entfernt sie.

- Wähle höchstens acht Effekte aus `speed`, `haste`, `strength`, `jump_boost`, `resistance`, `fire_resistance`, `water_breathing`, `night_vision`, `slow_falling` und `dolphins_grace`. Stelle jeder ID `minecraft:` voran.
- Die Effekte enden beim Ausrüstungswechsel, beim Tod, beim Trennen der Verbindung oder wenn das Plugin neu geladen wird. Sie werden nie gespeichert.
- Du erhältst `wrong_phase` in einem anderen Handler, `denied` bei einem anderen Spieler als dem des Ereignisses, `conflict` bei einer veralteten `revision` oder wenn das Ereignis `unavailable` meldet und `bad_argument` bei einem unzulässigen Effekt oder einer ungültigen Verstärkerstufe.

Die [Hilfsfunktionen für Ausrüstung](inventories.md#equipment-sets-and-stats) im SDK erstellen `rows` aus den Setboni.

## Temporäre Skins {#temporary-skins}

| Aufruf | Wirkung | Fehler |
| --- | --- | --- |
| `player_skin(player)` | Liefert den Skin, den andere sehen, als NBT-Compound mit der Zeichenkette `value` und optional einer `signature`. Ein leerer Compound steht für den Standardskin. Vorgemerkte Änderungen sind noch nicht enthalten. | `stale_handle`. |
| `player_set_skin(player, skin)` | Zeigt einen anderen Skin im selben Format an. Jedes Plugin hat eine eigene Ebene. Die neueste liegt oben. Benötigt `virtual`. | `bad_argument`, wenn `value` länger als 8192 Byte oder `signature` länger als 1024 Byte ist, wenn die Texturangabe keine Base64-kodierte textures-Eigenschaft mit `SKIN` ist oder wenn die Textur nicht auf `textures.minecraft.net` liegt. |
| `player_reset_skin(player)` | Entfernt nur die Ebene dieses Plugins. Benötigt `virtual`. | `stale_handle`. |

Das Spielerkonto bleibt unverändert. Die Ebene entfällt, wenn der Spieler die Verbindung trennt oder das Plugin entladen oder neu geladen wird. Andere Spieler sehen den neuen Skin mit kurzer Verzögerung, weil der Server begrenzt, wie oft er ihn erneut sendet. Der Spieler selbst sieht ihn nach dem nächsten Respawn oder Dimensionswechsel. Ein Client kann eine Textur ablehnen, wenn die Signaturprüfung fehlschlägt.

`kit.player_head(ctx, player)` liefert einen Spielerkopf mit dem Skin, den andere sehen, als NBT-Daten eines Gegenstandsstapels.

In einer [Live-Instanz](live-instance.md#players) funktionieren diese Aufrufe für alle Spieler. `live_player` und weitere Aufrufe wirken dort sofort.

## Texturen und Köpfe {#textures-and-heads}

`ProfileTextures` aus `calcite.profiles` liest Skin, Umhang und Elytren aus einer Liste von Profileigenschaften, etwa denen eines `PlayerProfile`. Ändere die Felder und schreibe sie mit `write` zurück. Andere Eigenschaften bleiben, wie sie sind. Sind die Texturen fehlerhaft, scheitert `read` mit `bad_layout`.

Eine `Texture` ist der Hash, unter dem sie auf dem Texturserver des Spiels liegt, also 40 bis 64 hexadezimale Ziffern in Kleinbuchstaben. `Texture.at` nimmt die ganze Adresse und lehnt jeden anderen Server ab. Nichts wird abgerufen, ein Hash ohne Textur fällt also nicht auf.

Eine Signatur gilt nur für die Texturen, mit denen sie kam. Nach einer Änderung erzeugt `write` eine Eigenschaft ohne Signatur und Zeitangabe. Clients zeigen bei einem Spieler dann den Standardskin, Köpfe brauchen dagegen keine Signatur. Bei gleichen Texturen bleibt die Eigenschaft unverändert. Der Server reicht Signaturen ungeprüft weiter, eine vorhandene beweist also nichts.

`HeadProfile` ist das Profil eines Spielerkopfs. `of_item` liest es aus einem Stapel, und `put_on` setzt es, auch mit dem, was ein Ressourcenpaket beisteuert. Steht nur ein Name oder eine ID darin, sucht das Spiel den Spieler. So entsteht ein Kopf aus einem Hash:

```calx
import calcite.{AbiError, RegionCtx}
import calcite.items.{new_item}
import calcite.profiles.{HeadProfile, ProfileTextures, Skin, Texture}

fn trophy(ctx: RegionCtx, hash: String) -> List<u8> ! AbiError {
    var head = HeadProfile {}
    ProfileTextures { skin: some(Skin { texture: try Texture.of(hash) }) }.write(mut head.properties)
    var item = try new_item("player_head")
    try head.put_on(mut item)
    return try item.build(ctx)
}
```

`text()` liefert den Kopf für eine Textzeile und `item_hover(ctx, item)` das `hover_event`, das einen Stapel zeigt. `visible_skin(ctx, player)` liest den Skin, den andere sehen, als Eigenschaft, und `skin()` macht aus einer die Bytes für `player_set_skin`.

Referenz: [player](api/player.md).
