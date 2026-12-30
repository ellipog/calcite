---
title: Virtuelle Objekte
description: Hologramme, Bossleisten und virtuelle Blöcke nur den ausgewählten Spielern anzeigen.
---

# Virtuelle Objekte

Ein virtuelles Objekt existiert nur in den Paketen, die der Server an ausgewählte Spieler schickt. So kannst du etwa echte Blöcke durch andere ersetzen oder Entitäten, schwebenden Text und Bossleisten einblenden. Der Server legt dafür weder Blöcke noch Entitäten an. Nur die ausgewählten Spieler sehen das Objekt.

Unterstützt werden virtuelle Blöcke und Entitäten, Hologramme, Bossleisten, Seitenleisten, Teams, Einträge in der Spielerliste, Dialoge, Kameras und individuelle Weltgrenzen. Die [Tabelle der Objekttypen](#kinds) gibt dir einen Überblick. Prüfe vor der Verwendung mit `has_feature(FEATURE_VIRTUAL)`, ob die Funktion verfügbar ist.

## Aufrufe {#calls}

Du erstellst ein zunächst unsichtbares Objekt, blendest es für jeden Spieler einzeln ein und löschst es für alle auf einmal. Dafür braucht dein Plugin die Berechtigung `virtual`, die es auf Anfrage erhält.

| Aufruf | Wirkung | Mögliche Fehler |
| --- | --- | --- |
| `virtual_create(kind, spec)` | Erstellt aus einem NBT-Compound ein zunächst unsichtbares Objekt vom Typ `VIRTUAL_KIND_*`. In regionalen und globalen Instanzen verfügbar. | `unsupported` bei einem nicht implementierten Typ, `bad_layout`, wenn sich `spec` nicht dekodieren lässt, `bad_argument` bei einem Verstoß gegen die Typvorgaben, `denied` bei Überschreitung von 4096 Objekten pro Plugin oder 128 MiB für alle Plugins zusammen, `not_found` bei einer unbekannten Welt, `wrong_phase` während eines `mob_ai`-Aufrufs. |
| `virtual_update(object, spec)` | Ändert die in `spec` angegebenen Felder und sendet das Objekt erneut an alle Spieler, die es sehen. In regionalen und globalen Instanzen verfügbar. | `bad_layout`, `bad_argument`, `not_found` bei einer unbekannten Welt, `denied` bei Überschreitung des Spielerlimits oder der gemeinsamen Speichergrenze von 128 MiB. |
| `virtual_show(object, player)` | Blendet das Objekt für einen Spieler in der aufrufenden Region ein. Erneutes Einblenden hat keine Wirkung. | `stale_handle`, wenn der Spieler den Server verlassen hat, `out_of_region` bei einem Spieler in einer anderen Region, `denied` bei Überschreitung des Spielerlimits oder der gemeinsamen Speichergrenze von 128 MiB oder wenn ein anderer Spieler den Dialog bereits sieht. |
| `virtual_hide(object, player)` | Blendet das Objekt für einen Spieler in der aufrufenden Region aus. Erneutes Ausblenden hat keine Wirkung. | `stale_handle`, wenn der Spieler den Server verlassen hat, `out_of_region` bei einem Spieler in einer anderen Region. |
| `virtual_destroy(object)` | Entfernt das Objekt bei allen Spielern, die es sehen. In regionalen und globalen Instanzen verfügbar. | |

Für alle Aufrufe gilt außerdem, dass ein Handle, das zu keinem Objekt des Plugins gehört, zu `bad_handle` führt. Wurde das Objekt bereits gelöscht, erhältst du `stale_handle`.

Pro Ausführung eines Handlers, einer Aufgabe oder eines Befehls darfst du höchstens 16384 Änderungen an deinen Objekten vornehmen. Insgesamt dürfen sie höchstens 1048576 virtuelle Blöcke betreffen. Jeder Block in der Spezifikation zählt einmal und dann noch einmal für jeden Spieler, an den er beim Einblenden, Ausblenden, Ändern oder Löschen des Objekts gesendet wird. Überschreitet eine Änderung eines der Limits, schlägt sie mit `denied` fehl. Die erste Änderung pro Ausführung ist unabhängig von der Blockzahl immer zulässig. So kannst du auch ein Objekt ändern oder löschen, das viele Spieler sehen.

Für die Objekte aller Plugins stehen zusammen 128 MiB zur Verfügung. Ein einzelnes Plugin kann diesen Speicher vollständig belegen. Für jedes Objekt zählt die Datenmenge, die bei einem Hot-Restart übernommen wird. Dazu gehören 16 Byte pro virtuellem Block, die Felder einer virtuellen Entität oder eines Hologramms (wie beim Limit von 256 KiB), die Felder einer Bossleiste, einer Anzeigetafel, eines Spielerlisteneintrags oder eines Dialogs, 64 Byte pro Weltgrenze, 16 Byte pro Spieler, der das Objekt sieht, sowie 32 Byte zuzüglich der Namen von Welt und Plugin. Würde das Erstellen, Einblenden oder Vergrößern eines Objekts das Gesamtlimit überschreiten, schlägt der Aufruf mit `denied` fehl. Der Server protokolliert dann pro Plugin höchstens einmal pro Minute eine Warnung mit dessen Namen. Beim Löschen, Ausblenden oder Verkleinern wird wieder Speicher frei.

Änderungen werden wirksam, sobald der Aufruf zurückkehrt. Die Spieler erhalten sie am Ende des Ticks. Weitere Aufrufe innerhalb derselben Ausführung sehen die Änderungen bereits. So kannst du mit einem einzigen Befehl ein Objekt erstellen, einblenden und wieder löschen. Bricht die Ausführung mit einem Fehler ab, werden alle ihre Änderungen verworfen.

## Objekttypen {#kinds}

| Typ | Beschreibung |
| --- | --- |
| `VIRTUAL_KIND_FAKE_BLOCK` | [Blöcke](#fake-blocks), die anstelle der echten Blöcke erscheinen. |
| `VIRTUAL_KIND_FAKE_ENTITY` | Eine [Entität](#fake-entities-and-holograms), auch eine Anzeigeentität oder ein [virtueller Spieler](#fake-players). |
| `VIRTUAL_KIND_HOLOGRAM` | [Textzeilen](#fake-entities-and-holograms), die an einer bestimmten Position schweben. |
| `VIRTUAL_KIND_BOSS_BAR` | Eine [Bossleiste](#virtual-hud). |
| `VIRTUAL_KIND_SCOREBOARD` | Eine [Seitenleiste, ein Team oder Punktestände](#virtual-hud) in der Spielerliste oder unter den Namen. |
| `VIRTUAL_KIND_TAB_LIST` | Ein Eintrag in der [Spielerliste](#virtual-hud), deren Kopf- und Fußzeile oder ausgeblendete Spieler. |
| `VIRTUAL_KIND_DIALOG` | Ein [Dialogfenster](#dialogs). |
| `VIRTUAL_KIND_CAMERA` | Eine [Kameraposition](#camera-and-border), aus der der Spieler die Welt sieht. |
| `VIRTUAL_KIND_WORLD_BORDER` | Eine [Weltgrenze](#camera-and-border), die nur dieser Spieler sieht. |

## Dialoge {#dialogs}

Erstelle einen Dialog mit `calcite.kit.Dialog.notice`, `Dialog.confirmation` oder einem `Dialog` mit bis zu acht Schaltflächen. Übergib `dialog.spec()` an `virtual_create(VIRTUAL_KIND_DIALOG, ...)` und rufe `virtual_show` für einen Spieler auf. Rufe `virtual_hide` auf, bevor du dasselbe Objekt einem anderen Spieler zeigst. Eine Aktualisierung ersetzt die gesamte Dialogspezifikation.

Der Titel und jede Beschriftung bestehen aus jeweils 1 bis 1024 Byte reinem Text. Für `kind` sind `notice` (eine Schaltfläche), `confirmation` (zwei Schaltflächen) und `multi_action` zulässig.

Ein Dialog kann bis zu 16 Eingabefelder enthalten. Sie erscheinen in der Reihenfolge, in der du sie hinzufügst.

| Methode | Eingabefeld | Wert in der Antwort |
| --- | --- | --- |
| `text(name, label, max_length: 32, lines: 1, initial: "")` | Textfeld | Der eingegebene Text in `fields`. |
| `checkbox(name, label, initial: false)` | Kontrollkästchen | Ob das Häkchen gesetzt ist, steht in `flags`. |
| `choice(name, label, options, initial: "")` | Schaltfläche zum Wechseln zwischen bis zu 64 Optionen. `options` ordnet jeder Options-ID eine Beschriftung zu. Vorausgewählt ist `initial` oder die erste Option. | Die ID der gewählten Option in `fields`. |
| `number(name, label, start, end, step: 0.0, initial: none)` | Schieberegler von `start` bis `end`. Der Anfangswert ist `initial` oder andernfalls `start`. Gibst du `step` an, rastet der Regler nur in ganzen Schritten ab der unteren Grenze ein. | Der gewählte Zahlenwert in `numbers`. |

Namen und Options-IDs dürfen 1 bis 32 Zeichen lang sein und nur Kleinbuchstaben, Ziffern und `_` enthalten. Jeder Feldname muss eindeutig sein. Ein Textfeld darf bis zu 64 Zeilen haben, alle Textfelder eines Dialogs zusammen höchstens 8192 Zeichen. In mehrzeiligen Feldern zählen auch automatisch umgebrochene Zeilen mit jeweils etwa 32 Zeichen. Benötigt der Text aus `initial` mehr Zeilen, als das Feld bietet, bleibt es leer. Mit `fields` kannst du auf einmal bis zu acht Textfelder mit je 32 Zeichen hinzufügen. Dazu ordnest du jedem Namen eine Beschriftung zu. Diese Felder erscheinen vor den übrigen Eingabefeldern.

Bei einem Schieberegler muss `start` kleiner als `end` sein. Der Anfangswert `initial` muss im angegebenen Bereich liegen und die Schrittweite `step` darf die Differenz der Grenzwerte nicht überschreiten. Der Regler erreicht `end` nur, wenn sich der Bereich in eine ganze Anzahl von Schritten aufteilen lässt.

Mit `paragraph(text)` und `item(stack, description: "", tooltip: true, decorations: true)` kannst du unter der Nachricht insgesamt bis zu 16 Textabsätze und Gegenstände einfügen. Als `stack` übergibst du den Rückgabewert von `item_make`. Daneben erscheint `description`. Mit `decorations` steuerst du die Anzeige der Anzahl und des Schadensbalkens.

Wenn dein Plugin die Spezifikation selbst im NBT-Format schreibt, gibst du unter `inputs` eine Liste von Compounds an. Jeder enthält `kind` (`text`, `checkbox`, `choice` oder `number`), `name`, `label` und die oben beschriebenen Argumente unter denselben Namen. Dabei ist `options` eine Liste von `{id, label}`. Die Liste `body` enthält `{text}` und `{item, description, tooltip, decorations}`. Verwende für `max_length` und `lines` Ganzzahlen (Int), für die Reglerwerte Gleitkommazahlen (Float) und für Ein/Aus-Werte Bytes. Ältere Server, die `inputs` und `body` noch nicht unterstützen, geben `bad_argument` zurück, sobald eines dieser Felder vorkommt. Ab `abi_version` 1.18 unterstützen alle Server beide Felder.

Füge einen Handler `@on_dialog fn answered(ctx: GlobalCtx, answer: DialogAnswer) ! AbiError` hinzu und binde den zugehörigen Teil in `@plugin` ein. Die Antwort enthält das Objekt, den Spieler, den bei null beginnenden Schaltflächenindex und die Werte nach Eingabename. Vertraue den Texten vom Client nicht. Sie können Zeichen enthalten, die sich im Feld gar nicht eingeben lassen, etwa `§`. Antworten mit ungültigen Optionen oder zu langen Texten gelangen nicht zum Plugin. Ein neuer Dialog ersetzt den vorherigen. Pro Anzeige wird höchstens eine Antwort angenommen. Ein Neuladen macht die bisherige Anzeige ungültig. Bei einem Hot-Restart gehen Dialoge verloren.

`/nick` fragt nach einem Spitznamen und zeigt ihn vor dem Spielernamen an.

```calx
import calcite.{AbiError, GlobalCtx, RegionCtx, VIRTUAL_KIND_DIALOG}
import calcite.attrs.{command, on_dialog, permission, plugin}
import calcite.kit.{Dialog, DialogAnswer, Source, Text}

@plugin(id: "nick", name: "Nicknames", version: "0.1.0")
pub struct Nicknames {
    use_nick: UseNick
    nick: Nick
    answered: Answered
}

@permission("nick.use")
pub struct UseNick {}

@command("nick", requires: "nick.use")
pub fn nick(ctx: RegionCtx, src: Source) ! Text {
    let player = src.player() else fail Text.plain("Only players can use this.")
    var ask = Dialog { title: "Nickname", buttons: ["Save", "Cancel"] }
    ask.fields.insert("nickname", "What should people call you?")
    try ctx.virtual_show(try ctx.virtual_create(VIRTUAL_KIND_DIALOG, ask.spec()), player)
}

@on_dialog
pub fn answered(ctx: GlobalCtx, answer: DialogAnswer) ! AbiError {
    try ctx.virtual_destroy(answer.object)
    if answer.button != 0 { return }
    let given = if let text = answer.fields.find("nickname") { text.copy() } else { String() }
    // The text comes from the client, so nothing but letters gets into the markup.
    var clean = String()
    for b in given.to_bytes() {
        if (b >= 65 and b <= 90) or (b >= 97 and b <= 122) { clean.push_str(String.from_utf8([b]) ?? String()) }
    }
    try ctx.player_set_prefix(answer.player, if clean.is_empty() { String() } else { "[{clean}] " })
}
```

In diesem Formular wählst du eine Farbe und eine Zahl aus.

```calx
var form = Dialog { title: "Order wool", buttons: ["Order", "Cancel"] }
let wool = try ctx.id_resolve(REGISTRY_ITEM, "minecraft:white_wool")
try form.item(try ctx.item_make(wool, 1, []), description: "Sheared today")
var colours = LinkedMap<String, String>()
colours.insert("white", "White")
colours.insert("red", "Red")
form.choice("colour", "Colour", colours)
form.number("count", "How many", 1.0, 64.0, step: 1.0)
form.checkbox("gift", "Wrap it")
```

### Dialoge im Pausenmenü {#pause-screen-dialogs}

`pause_dialog_set(dialog)` fügt dem Esc-Menü der Spieler eine Schaltfläche hinzu, die einen Dialog deines Plugins öffnet, und `dialog_show(player, dialog)` zeigt einem Spieler sofort einen. Beide nehmen den Dialog so, wie er in einem Datenpaket steht, als NBT, und brauchen `virtual`. Der Client führt selbst aus, was die Schaltflächen sagen, etwa einen Befehl als der Spieler. Deshalb wird kein `@on_dialog`-Handler aufgerufen.

- `pause_dialog_set` gilt für Spieler, die ab dann beitreten. Rufe es in `"server_started"` auf, bevor jemand beitreten kann, und in `@on_reload`, da ein Live-Reload den Dialog entfernt. Ein leerer Wert entfernt ihn ebenfalls.
- Der Text der Schaltfläche ist der `external_title` des Dialogs. Sein `title` steht über dem Dialog.
- Beide geben `bad_argument` für einen Dialog zurück, den Vanilla nicht lesen kann. `pause_dialog_set` gibt `wrong_phase` zurück, während der Server startet.

Das [Beispiel Servers](../../plugins/samples/README.md#servers) verwendet beide.

## Kamera und Weltgrenze {#camera-and-border}

Für die Kamera gibst du `world`, `pos` (drei Double-Werte) und optional `rotation` (Drehung und Neigung als zwei Float-Werte) an. Die Kamera muss sich in der Welt und in Reichweite des Spielers befinden, und der Client muss den Chunk bereits erhalten haben. Für die Weltgrenze sind alle Angaben optional. Dazu gehören `center` (zwei Double-Werte), `size` (Double), `warning_blocks` und `warning_time` (nicht negative Ganzzahlen, Zeit in Sekunden). Für ausgelassene Felder gelten die Vanilla-Standardwerte. Das Objekt mit dem höchsten Handle hat Vorrang. Blendest du es aus, erscheint wieder die nächste Ansicht oder die des Spiels. Die tatsächliche Weltgrenze bleibt unverändert.

## Virtuelles HUD {#virtual-hud}

Bossleisten, Seitenleisten, Teams und Einträge in der Spielerliste erhalten in jeder Dimension nur die ausgewählten Spieler. Verlässt ein Spieler den Server, verliert er seine Ansicht. Beim Neuladen des Plugins werden dessen Objekte entfernt. Überschneiden sich Seitenleisten oder Teamzugehörigkeiten, hat das Objekt mit dem höchsten Handle Vorrang. Entfernst du es, erscheint wieder die nächste Einblendung oder die aktuelle Anzeigetafel der Welt.

Textfelder akzeptieren Zeichenketten oder Textkomponenten. Bei einer Aktualisierung kannst du unveränderte Felder weglassen. Den Modus der Anzeigetafel kannst du dabei nicht wechseln.

- `VIRTUAL_KIND_BOSS_BAR`: `title` ist erforderlich. `progress` ist ein Float zwischen 0 und 1 (Standardwert 1). Die Ganzzahlen `color`, `overlay` und `flags` haben den Standardwert 0. Ihre zulässigen Bereiche sind in dieser Reihenfolge 0 bis 6, 0 bis 4 und 0 bis 7.
- `VIRTUAL_KIND_SCOREBOARD`: Im Standardmodus `mode: sidebar` gibst du `title` und unter `lines` bis zu 15 Textzeilen an. Für `mode: team` gibst du `title`, optional `prefix` und `suffix`, die Ganzzahl `color` (−1 für keine Farbe oder 0 bis 15) und unter `members` bis zu 64 verschiedene Namen von Punkteträgern (je 40 Byte) an. Für `mode: list` und `mode: below_name` brauchst du `title` und ein Compound `scores`, das bis zu 64 Namen von Punkteträgern (je höchstens 40 Byte) NBT-Ganzzahlen zuordnet. Für jeden Anzeigeplatz hat das jeweils höchste Handle Vorrang. Entfernst du das Objekt, erscheint wieder die nächste Einblendung oder das aktuelle Anzeigetafelziel der Welt.
- Für `VIRTUAL_KIND_TAB_LIST` ist `label` beim Erstellen eines Eintrags (`mode: entry`) erforderlich. Die Ganzzahlen `latency` (Millisekunden) und `order` dürfen nicht negativ sein und haben den Standardwert 0. Einträge mit höherem `order` stehen weiter oben. Für `mode: header_footer` gibst du `header` und `footer` an. Das Objekt mit dem höchsten Handle hat Vorrang. Entfernst du es, erscheint wieder die nächste Einblendung. Gibt es keine weitere, werden beide Felder geleert.

Im Modus `mode: sidebar` kannst du auch bis zu 15 `entries` anstelle von `lines` angeben. Jedes Compound enthält die Beschriftung `label`, den Punktestand `score` als NBT-Ganzzahl (auch negative Werte sind zulässig) und optional `number_format`. Mit `{mode:"blank"}` blendest du die Zahl aus, mit `{mode:"styled",style:{bold:1b}}` formatierst du sie und mit `{mode:"fixed",text:"Points"}` ersetzt du sie durch Text. Ohne Format erscheint die Zahl als einfache Ganzzahl. Setzt du bei einer Aktualisierung `entries`, ersetzt du damit `lines` und umgekehrt.

Im Modus `mode: team` kannst du außerdem `name_tag_visibility` (`always`, `never`, `hideForOtherTeams`, `hideForOwnTeam`), `collision_rule` (`always`, `never`, `pushOtherTeams`, `pushOwnTeam`) und die beiden Wahrheitswerte `friendly_fire` und `see_friendly_invisibles` als NBT-Bytes (`0b` oder `1b`) angeben. Die ersten beiden Einstellungen haben die Standardwerte `always` und `always`, beide Wahrheitswerte den Standardwert `0b`. Nur der jeweilige Spieler erhält diese Einstellungen. Sie wirken sich weder auf Kollisionen noch auf Kämpfe auf dem Server aus.

Mit der Berechtigung `virtual` kannst du über `calcite.boss_bars` ausgewählten Spielern eine Bossleiste anzeigen. Gib den Titel mit `BossBar.named` an oder setze `title` auf eine Textkomponente. Standardmäßig ist die Leiste voll, rosa und ohne Unterteilungen. Alle Effekte sind aus.

```calx
import calcite.{AbiError, Player, RegionCtx, VIRTUAL_KIND_BOSS_BAR, VirtualObject}
import calcite.boss_bars.{BarColor, BarFlags, BarOverlay, BossBar}

pub fn charge(ctx: RegionCtx, player: Player) -> VirtualObject ! AbiError {
    var bar = BossBar.named("Charge")
    bar.color = some(BarColor.Blue)
    bar.overlay = some(BarOverlay.Notched10)
    bar.flags = some(BarFlags { darken_screen: true })
    let handle = try ctx.virtual_create(VIRTUAL_KIND_BOSS_BAR, try bar.spec())
    try ctx.virtual_show(handle, player)
    return handle
}

pub fn halfway(ctx: RegionCtx, handle: VirtualObject) ! AbiError {
    let patch = BossBar { progress: some(0.5f32) }
    try ctx.virtual_update(handle, try patch.spec())
}
```

Bei einer Aktualisierung bleiben ausgelassene Felder erhalten. `progress` muss eine endliche Zahl zwischen 0 und 1 einschließlich sein. Mit `flags` ersetzt du `darken_screen`, `play_music` und `create_fog` zusammen. `some(BarFlags {})` schaltet alle drei aus. Mit `virtual_hide` blendest du die Leiste für einen Spieler aus, mit `virtual_destroy` entfernst du sie für alle.

Mit `calcite.scoreboards` kannst du eine Anzeigetafel erstellen. Verwende `Sidebar.plain` für einfache Zeilen oder `SidebarRows.Entries` für einzelne Punktestände und Zahlenformate. Für Punktestände neben den Spielernamen verwende `ScoreView` mit `ScoreSlot.PlayerList` oder `ScoreSlot.BelowName`.

Für ein Team beginnst du mit `var team = TeamView.named("Blue")` und setzt `team.members = some(["Alex"])`. Übergib `VIRTUAL_KIND_SCOREBOARD` und `try team.spec()` an `virtual_create`. Zeige das Team einem Spieler mit `virtual_show`. Um die Namensschilder auszublenden, definiere `let patch = TeamView { name_tag_visibility: some(NameTagVisibility.Never) }` und übergib das Handle und `try patch.spec()` an `virtual_update`. Lässt du `members` weg, bleibt Alex im Team. Mit `members: some(List<String>())` entfernst du alle Mitglieder aus dem virtuellen Team.

Mit der Berechtigung `virtual` kannst du über `calcite.tab_list` die Spielerliste für einen Betrachter anpassen. Erstelle für jeden Modus ein eigenes Objekt mit `VIRTUAL_KIND_TAB_LIST` und `.spec()`. Verwende `TabEntry` für einen Eintrag, `TabHeader` für Kopf- und Fußzeile und `HiddenPlayers` für die auszublendenden Spieler. Beim Aktualisieren muss der Modus gleich bleiben.

```calx
import calcite.{AbiError, Player, RegionCtx, Uuid, VIRTUAL_KIND_TAB_LIST, VirtualObject}
import calcite.tab_list.{HiddenPlayers, TabEntry, TabHeader}
import std.nbt.{Tag}

pub fn show_tab_entry(ctx: RegionCtx, viewer: Player) -> VirtualObject ! AbiError {
    var entry = TabEntry.named("Blue team")
    entry.latency = some(35)
    entry.order = some(2)
    let handle = try ctx.virtual_create(VIRTUAL_KIND_TAB_LIST, try entry.spec())
    try ctx.virtual_show(handle, viewer)
    return handle
}

pub fn clear_tab_footer(ctx: RegionCtx, handle: VirtualObject) ! AbiError {
    let patch = TabHeader { footer: some(Tag.String("")) }
    try ctx.virtual_update(handle, try patch.spec())
}

pub fn set_hidden_players(ctx: RegionCtx, handle: VirtualObject, players: own List<Uuid>) ! AbiError {
    let hidden = HiddenPlayers { players: players }
    try ctx.virtual_update(handle, try hidden.spec())
}
```

Übergib `clear_tab_footer` das Handle eines `TabHeader`-Objekts. Lässt du `header` weg, bleibt die Kopfzeile erhalten. Mit `some(Tag.String(""))` leerst du das jeweilige Feld. Übergib `set_hidden_players` das Handle eines `HiddenPlayers`-Objekts und bis zu 64 verschiedene `calcite.Uuid`-Werte (`most` und `least`). Jede Aktualisierung ersetzt die Liste. Eine leere Liste blendet alle Spieler wieder ein, die nur dieses Objekt ausgeblendet hat. `hidden.spec()` schreibt jede UUID als Zeichenkette.

Im Modus `mode: hidden_players` gibst du unter `players` bis zu 64 verschiedene Spieler-UUIDs als Zeichenketten an. Solange mindestens ein eingeblendetes Objekt eine UUID ausblendet, bleibt der zugehörige Eintrag für den Betrachter verborgen, auch wenn der betreffende Spieler dem Server erneut beitritt. Profil, Entität und Skin bleiben erhalten. Blendest du das letzte solche Objekt aus, löschst du es oder lädst du sein Plugin neu, erscheint der Eintrag wieder. Nach einem Hot-Restart bleiben die von geladenen Plugins ausgeblendeten Einträge verborgen. Einträge, die ausschließlich von nicht geladenen Plugins ausgeblendet wurden, erscheinen wieder.

## Virtuelle Blöcke {#fake-blocks}

Ein Objekt für virtuelle Blöcke fasst mehrere Blockzustände derselben Welt zusammen.

| Feld | Typ | Beschreibung |
| --- | --- | --- |
| `world` | String | Die Welt, etwa `"overworld"` oder `"minecraft:the_nether"`. Beim Erstellen erforderlich. |
| `blocks` | Liste von Compounds | Jeder Eintrag enthält `pos` als `IntArray` mit x, y und z sowie `state` als `Int` mit der ID des Blockzustands. |

Bei einer Aktualisierung kannst du auch nur eines der beiden Felder angeben. Das andere bleibt unverändert. Weitere Felder sind unzulässig. Jede Position darf nur einmal vorkommen und der Server muss den Blockzustand kennen. Ein Objekt darf höchstens 4096 Blöcke enthalten, eine Spezifikation höchstens 256 KiB umfassen. Pro Spieler sind über alle Plugins hinweg höchstens 65536 virtuelle Blöcke sichtbar.

```calx
import calcite.{AbiError, RegionCtx, VIRTUAL_KIND_FAKE_BLOCK, VirtualObject}
import calcite.kit.{Source, to_bytes}
import std.nbt.{Tag}

// Shows the player who ran the command a row of `state` blocks only they see.
fn row_for(ctx: RegionCtx, src: Source, x: i32, y: i32, z: i32, state: i32) -> VirtualObject ! AbiError {
    let player = src.player() else fail AbiError { code: -1 }
    var blocks = List<Tag>()
    for i in 0..5 {
        var b = LinkedMap<String, Tag>()
        b.insert(String("pos"), Tag.IntArray([x + i, y, z]))
        b.insert(String("state"), Tag.Int(state))
        blocks.push(Tag.Compound(b))
    }
    var spec = LinkedMap<String, Tag>()
    spec.insert(String("world"), Tag.String(String("overworld")))
    spec.insert(String("blocks"), Tag.List(blocks))
    let o = try ctx.virtual_create(VIRTUAL_KIND_FAKE_BLOCK, to_bytes(Tag.Compound(spec)))
    try ctx.virtual_show(o, player)
    return o
}
```

Decken zwei für denselben Spieler sichtbare Objekte dieselbe Position ab, hat das zuletzt erstellte Vorrang. Blendest du es aus oder löschst du es, erscheint wieder das andere Objekt. Bleibt keines übrig, sieht der Spieler den echten Block.

Nur der Client sieht den virtuellen Block. Der Server geht bei allen Berechnungen weiterhin vom echten Block aus.

- Das Licht stammt vom echten Block. Der Client beleuchtet den virtuellen Block wie jeden anderen Block, den er erhält.
- Nur der Client berücksichtigt Kollisionen mit dem virtuellen Block. Steht ein Spieler auf einem virtuellen Boden über Luft, schwebt er aus Sicht des Servers. Nach 80 Ticks wirft ihn der Server wegen Fliegens aus dem Spiel, wie bei jedem Block, der nur auf dem Client existiert. Meldet der Client Bodenkontakt, obwohl sich unter dem Spieler nichts befindet, sendet der Server die Blöcke unter dem Spieler erneut. Dabei sieht der Spieler wieder den virtuellen Boden.
- Ein virtueller Block verdeckt die Blockentität des echten Blocks. Der Server sendet ihre Daten erst wieder, wenn du den virtuellen Block ausblendest. Virtuelle Truhen und Schilder haben keine Blockentität. Deshalb erscheinen Truhen leer und Schilder unbeschriftet.

## Virtuelle Entitäten und Hologramme {#fake-entities-and-holograms}

Eine virtuelle Entität kann jeden Typ haben, den der Server an einen Client senden kann, außer Enderdrache. Ein Hologramm ist eine Textanzeige aus einzelnen Zeilen, die sich immer zum jeweiligen Betrachter ausrichtet.

| Feld | Typ | Beschreibung |
| --- | --- | --- |
| `world` | String | Die Welt. Beim Erstellen erforderlich. |
| `pos` | Liste mit 3 Double-Werten | Die Koordinaten x, y und z. Beim Erstellen erforderlich. |
| `rotation` | Liste mit 2 Float-Werten | Drehung und Neigung in Grad. Standardmäßig beide 0. |
| `range` | Int | Horizontale Sichtweite in Blöcken, von 1 bis zur Reichweite des jeweiligen Typs. Diese ist zugleich der Standardwert. |
| `type` | String | Nur für virtuelle Entitäten. Der Entitätstyp, etwa `"zombie"` oder `"minecraft:block_display"`. Beim Erstellen erforderlich. |
| `data` | Int | Nur für virtuelle Entitäten. Daten des Spawn-Pakets, etwa die Zustands-ID eines fallenden Blocks. Wie bei einem echten fallenden Block erhält jeder Client die ID aus seiner eigenen Nummerierung. Standardwert 0. |
| `invisible` | Byte | Nur für virtuelle Entitäten. 1 für unsichtbar, 0 für sichtbar. |
| `pose` | String | Nur für virtuelle Entitäten. Name der Pose in Kleinbuchstaben, etwa `"crouching"` oder `"sleeping"`. |
| `name` | String | Nur für [virtuelle Spieler](#fake-players). Der Name mit 1 bis 16 Zeichen. Für virtuelle Spieler erforderlich. |
| `skin` | Compound | Nur für [virtuelle Spieler](#fake-players). Der Skin im Format von `player_skin`. Ein leerer Compound steht für den Standardskin, der auch ohne Angabe gilt. |
| `equipment` | Compound | Nur für virtuelle Entitäten eines lebenden Typs. Die gehaltenen und getragenen Stapel im Format von `item_make`, je Slot: `mainhand`, `offhand`, `head`, `chest`, `legs`, `feet`, `body` und `saddle`. Ein leerer Compound leert den Slot. Benötigt API 1.65. |
| `look_range` | Int | Nur für virtuelle Entitäten eines lebenden Typs. Bis zu dieser Entfernung in Blöcken, 0 bis 64, schaut die Entität Spieler an. Jeder Spieler sieht, dass sie ihn selbst anschaut. Weiter entfernte Spieler sehen sie in Richtung ihrer `rotation`. Ohne Angabe gilt 0, also nie. Benötigt API 1.65. |
| `lines` | Liste | Nur für Hologramme. Bis zu 256 Zeilen, jeweils als Zeichenkette oder Textkomponente. |
| `nbt` | Compound | Werte aus der folgenden Liste im Speicherformat der Entität. |

In `nbt` kannst du für alle Typen `CustomName`, `CustomNameVisible`, `Silent`, `NoGravity`, `Glowing` und `TicksFrozen` angeben. Für Block-, Gegenstands- und Textanzeigen stehen zusätzlich die Anzeigefelder (`transformation`, `billboard`, `brightness`, `view_range`, `shadow_radius`, `shadow_strength`, `width`, `height`, `glow_color_override`, `interpolation_duration`, `start_interpolation`, `teleport_duration`) zur Verfügung. Hinzu kommen für Blockanzeigen `block_state`, für Gegenstandsanzeigen `item` und `item_display` und für Textanzeigen `text`, `line_width`, `text_opacity`, `background`, `shadow`, `see_through`, `default_background` und `alignment`. Für Interaktionsentitäten kannst du `width`, `height` und `response` angeben. Der Server liest die Werte genauso ein wie beim Laden der jeweiligen Entität. Kann er einen Wert nicht lesen, bleibt der Standardwert erhalten. Den Text eines Hologramms legt `lines` fest, unabhängig von `nbt`.

Bei einer Aktualisierung kannst du beliebige dieser Felder angeben. Die übrigen bleiben unverändert. Werte in `nbt` ergänzen die bisherigen Angaben. Änderst du `type`, gilt die Reichweite des neuen Typs, sofern du `range` nicht angibst. Nur die für alle Typen zulässigen `nbt`-Werte bleiben erhalten. Auch `name` und `skin` eines virtuellen Spielers sowie `equipment` und `look_range` entfallen. Bei einer Aktualisierung ändert `equipment` nur die angegebenen Slots. Jeder Spieler sieht über alle Plugins hinweg höchstens 4096 virtuelle Entitäten. Die Felder eines Objekts dürfen einschließlich der Textzeilen und der `nbt`-Werte aller Aktualisierungen höchstens 256 KiB belegen. Jede Zeichenkette darf in Modified UTF-8 höchstens 65535 Byte lang sein. Listen und Compounds dürfen im Übernahmeformat für Hot-Restarts höchstens 512 Ebenen tief verschachtelt sein. Eine Textzeile liegt dabei auf Ebene vier, ein `nbt`-Wert auf Ebene zwei. Für das Limit von 1048576 virtuellen Blöcken pro Ausführung zählen die Felder als ein Block plus ein weiterer pro 16 Byte. Eine Aktualisierung, die nur `pos`, `rotation` oder beides angibt, zählt als ein Block plus ein weiterer pro Spieler, dem die Entität angezeigt wird. Lass die anderen Felder daher weg, wenn du eine Entität bewegst. Die virtuellen Entitäten und Hologramme eines Plugins dürfen zusammen höchstens 32 MiB belegen. Würde das Erstellen oder Aktualisieren diese Grenze überschreiten, erhältst du `denied`.

Eine Aktualisierung kann außerdem `animation` angeben. Eine virtuelle Entität eines lebenden Typs führt sie einmal aus: `swing_main_hand`, `swing_off_hand` oder `hurt`. Die Hand schwingt so, wie es zum gehaltenen Gegenstand gehört. `hurt` spielt keinen Ton ab. Nur Spieler, die die Entität in diesem Moment in Reichweite haben, sehen die Animation, und nichts davon wird gespeichert. Gib sie allein oder zusammen mit `pos` und `rotation` an, zusammen zählt das nicht mehr als eine Bewegung. Benötigt API 1.65.

```calx
import calcite.{AbiError, RegionCtx, VIRTUAL_KIND_HOLOGRAM, VirtualObject}
import calcite.kit.{Source, to_bytes}
import std.nbt.{Tag}

// Shows the player who ran the command two lines of text only they see.
fn sign_for(ctx: RegionCtx, src: Source, x: f64, y: f64, z: f64) -> VirtualObject ! AbiError {
    let player = src.player() else fail AbiError { code: -1 }
    var spec = LinkedMap<String, Tag>()
    spec.insert(String("world"), Tag.String(String("overworld")))
    spec.insert(String("pos"), Tag.List([Tag.Double(x), Tag.Double(y), Tag.Double(z)]))
    spec.insert(String("lines"), Tag.List([Tag.String(String("Welcome")), Tag.String(String("to the shop"))]))
    let o = try ctx.virtual_create(VIRTUAL_KIND_HOLOGRAM, to_bytes(Tag.Compound(spec)))
    try ctx.virtual_show(o, player)
    return o
}
```

Wie bei einer echten Entität erhält der Client eine für ihn eingeblendete virtuelle Entität erst, wenn er ihren Chunk hat und die horizontale Entfernung weder die Reichweite der Entität noch die Sichtweite des Spielers überschreitet. Verlässt die Entität diesen Bereich, wird sie entfernt. Kehrt sie zurück, wird sie erneut gesendet. Bewegungen und Wertänderungen überträgt der Server als solche. Ändern sich Typ, Welt, Name oder Skin, entfernt er die Entität und sendet sie erneut.

Nur der Client sieht die virtuelle Entität. Von sich aus bewegt sie sich nicht, fällt nicht und macht keine Geräusche. Ihre Netzwerk-ID ist negativ und damit von den IDs echter Entitäten getrennt. Erzeugt ein Plugin mit einem selbst gesendeten Rohpaket auf einem Client eine echte Entität mit der ID einer virtuellen Entität, erhält die virtuelle Entität auf diesem Client eine andere ID.

Abonniere `virtual_interact`, um zu erfahren, wenn Spieler die von deinem Plugin erzeugten virtuellen Entitäten angreifen oder benutzen. Das Ereignis enthält den Spieler, das Handle des virtuellen Objekts und die Aktion. Bei Benutzung erfährst du außerdem, welche Hand der Spieler verwendet hat, wo er die Entität relativ zu ihrer Position getroffen hat und ob er die Schleichtaste gedrückt hielt. Diese drei Angaben stammen vom Client. Es wird keine Vanilla-Aktion ausgeführt. Klicks auf virtuelle Entitäten, die beim Neuladen eines Plugins entfernt wurden, werden ignoriert.

## Virtuelle Spieler {#fake-players}

Eine virtuelle Entität vom Typ `player` ist ein virtueller Spieler, etwa ein Händler. Dafür brauchst du API 1.65. Ein älterer Server antwortet mit `bad_argument`.

`calcite.kit.FakeEntity` baut die Angaben zusammen. Beginne für eine Aktualisierung mit einem leeren und gib nur an, was sich ändert.

```calx
import calcite.{AbiError, REGISTRY_ITEM, RegionCtx, VIRTUAL_KIND_FAKE_ENTITY, VirtualObject}
import calcite.kit.{FakeEntity, Source}

// Shows the player who ran the command a guard only they see, with their own skin and a sword.
fn guard_for(ctx: RegionCtx, src: Source, x: f64, y: f64, z: f64) -> VirtualObject ! AbiError {
    let player = src.player() else fail AbiError { code: -1 }
    var guard = FakeEntity.player("Guard")
    guard.place(x, y, z, "overworld")
    guard.look(16)
    try guard.skin(try ctx.player_skin(player))
    let sword = try ctx.item_make(try ctx.id_resolve(REGISTRY_ITEM, "minecraft:iron_sword"), 1, [])
    try guard.wear("mainhand", sword)
    let o = try ctx.virtual_create(VIRTUAL_KIND_FAKE_ENTITY, guard.bytes())
    try ctx.virtual_show(o, player)
    return o
}

// Has the guard step to a place and swing its sword.
fn strike(ctx: RegionCtx, guard: VirtualObject, x: f64, y: f64, z: f64) ! AbiError {
    var step = FakeEntity {}
    step.place(x, y, z)
    step.animate("swing_main_hand")
    try ctx.virtual_update(guard, step.bytes())
}
```

Er verhält sich wie jede andere virtuelle Entität, auch bei Klicks. Er steht nicht in der Spielerliste, und der Server zählt ihn nicht als Spieler. Beim Tippen im Chat schlägt der Client den Namen trotzdem vor.

Der Text über dem Kopf ist `name`, nicht `CustomName`. Möchtest du ihn einfärben, ausblenden oder ergänzen, erstelle ein [Team](#virtual-hud) mit dem Namen in `members` und zeige es denselben Spielern an. Ein virtueller Spieler mit demselben Namen wie ein echter teilt sich dessen Team. Präfix und Farbe des einen erscheinen also auch beim anderen.

Clients zeigen nur Skins an, die Mojang signiert hat. Gib deshalb auch die `signature` an. Ohne sie erscheint der Standardskin.

## Etwas einmalig zeigen {#showing-something-once}

Sechs Aufrufe ändern, was ein einzelner Spieler sieht. Danach musst du nichts ausblenden oder löschen. Die Welt, die Entität und die Ansicht aller anderen bleiben, wie sie sind. Auch dafür braucht dein Plugin die Berechtigung `virtual`.

| Aufruf | Zeigt | Dauer |
| --- | --- | --- |
| `player_show_blocks` | Bis zu 4096 andere Blöcke. | Bis der Client den Block erneut erhält. |
| `player_show_block_entity` | Andere Daten in einer Blockentität, etwa den Text eines Schilds. | Bis der Client dort andere Daten oder einen anderen Block erhält oder der Spieler den Block abbaut. |
| `player_show_destroy_progress` | Risse in einem Block. | Bis du sie entfernst oder 20 Sekunden vergangen sind. |
| `player_show_equipment` | Andere Ausrüstung an einem Spieler, Mob oder Rüstungsständer. | Bis sich der tatsächliche Inhalt des Slots ändert oder der Client die Entität aus den Augen verliert. |
| `player_show_effect` | Einen Statuseffekt an einer lebenden Entität. | Bis du ihn als verschwunden zeigst. |
| `player_show_entity_event` | Ein Ereignis einer Entität, etwa ein benutztes Totem. | Bis es abgespielt ist. |

Der Server merkt sich nicht, was er gezeigt hat. Er sendet einen Block erneut, wenn sich der Block ändert, sein Chunk erneut gesendet wird oder der Spieler ihn benutzt. Dasselbe geschieht, sobald der Spieler darauf steht, obwohl dort in Wirklichkeit nichts ist. Ein so gezeigter Boden verschwindet also unter ihm. Einen gezeigten Block, an dessen Stelle in Wirklichkeit nichts ist, wird man durch Abbauen nicht los, weil der Client ihn wiederherstellt. Was bleiben soll, zeigst du als [virtuellen Block](#fake-blocks) oder [virtuelle Entität](#fake-entities-and-holograms).

`calcite.illusions` stellt die Angaben für die Aufrufe zusammen und macht das Gezeigte rückgängig. Im Beispiel zerbricht die Waffe eines Bosses an einem Block, den nur `viewer` sieht, bis `mend` wieder zeigt, was wirklich da ist:

```calx
import calcite.{AbiError, BlockPos, Entity, Player, RegionCtx}
import calcite.equipment.{Slot}
import calcite.illusions.{ShownBlocks, ShownGear, break_event, crack_stage, restore_gear}

fn shatter(ctx: RegionCtx, viewer: Player, boss: Entity, at: BlockPos, state: u32) ! AbiError {
    var block = ShownBlocks {}
    block.put(at, state)
    try block.send(ctx, viewer)
    try ctx.player_show_destroy_progress(viewer, some(boss), 0, at, try crack_stage(0.5f32))
    var gear = ShownGear {}
    try gear.wear(Slot.MainHand, [])
    try gear.send(ctx, viewer, boss)
    try ctx.player_show_entity_event(viewer, boss, break_event(Slot.MainHand))
}

fn mend(ctx: RegionCtx, viewer: Player, boss: Entity, at: BlockPos) ! AbiError {
    var block = ShownBlocks {}
    block.restore(at)
    try block.send(ctx, viewer)
    try ctx.player_show_destroy_progress(viewer, some(boss), 0, at, -1)
    try restore_gear(ctx, viewer, boss)
}
```

Was der Client nicht hat, wird ohne Fehler ausgelassen: Blöcke in Chunks, die er nicht erhalten hat, und Entitäten, die für ihn zu weit entfernt oder [ausgeblendet](players.md#hiding-players-and-entities) sind. Außerdem gilt:

- Ein Effekt, den ein Spieler an sich selbst sieht, wirkt auf seinen eigenen Client. Schwebekraft hebt ihn an, und der Server wirft ihn wegen Fliegens aus dem Spiel.
- Ein Client beendet einen Effekt nie von selbst. `hide_effect` zeigt ihn als verschwunden, und `restore_effect` zeigt Spielern, was sie tatsächlich haben.
- Risse gehören zu der Entität, die sie verursacht, und erscheinen immer nur in einem Block. Für Risse ohne Verursacher übergibst du statt der Entität eine Zahl unter 0. Diese Zahlen teilen sich alle Plugins.
- Eine Live-Instanz kann die ersten drei Aufrufe nutzen und gibt für Risse eine Zahl an. Die übrigen suchen eine Entität in einer Region und schlagen dort mit `unsupported` fehl.

## Neuladen und Neustarts {#reloads-and-restarts}

Sobald die neue Version des Plugins geladen ist, entfernt der Server die Objekte der alten Version bei allen Spielern. Die alten Handles sind dann ungültig. Schlägt das Neuladen fehl, behält die alte Version ihre Objekte. Wird ein Plugin entladen oder nach einem Fehler deaktiviert, werden seine Objekte entfernt.

Bei einem Hot-Restart übernimmt der neue Prozess alle Objekte außer Dialogen samt Handles und der Information, wer sie sieht. Spieler, die im Spiel bleiben, sehen weiterhin dieselben Objekte. Wer die Konfigurationsphase erneut durchläuft, erhält die Chunks mitsamt den virtuellen Blöcken. Bei der Übernahme eines Spielers werden virtuelle Entitäten entfernt und erneut gesendet. Lädt ein Plugin im neuen Prozess nicht, werden seine Objekte entfernt und die echten Blöcke erneut gesendet. Überschreiten die übernommenen Daten ein Limit, etwa die gemeinsamen 128 MiB, berücksichtigt der Server die Objekte in der Reihenfolge ihrer Erstellung. Objekte, die nicht mehr hineinpassen, entfernt er auf dieselbe Weise.

Wer den Server verlässt und erneut beitritt, sieht die Objekte zunächst nicht mehr. Blende sie für diesen Spieler erneut ein.

Mit `inventory_open_virtual` öffnest du ein Containerfenster ohne zugehörigen Block. Mehr dazu findest du unter [Inventare](inventories.md). Auch `player_set_prefix` und `player_set_suffix` benötigen die Berechtigung `virtual`, siehe [Spieler](players.md).

Referenz: [virtual](api/virtual.md).
