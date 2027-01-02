---
title: Befehle und Zugriffsrechte
description: Befehle mit @command registrieren, Argumente auslesen, Antworten senden und Berechtigungen prüfen.
---

# Befehle und Zugriffsrechte

Beim Laden registriert ein Plugin seine Befehle. Der Host fügt sie in den Brigadier-Befehlsbaum von Vanilla ein. Dadurch können Clients die Argumente wie bei Vanilla-Befehlen vervollständigen und prüfen. Ein Befehl kann einen bestimmten Berechtigungsknoten voraussetzen. Spielern ohne diese Berechtigung sendet der Server den Befehl gar nicht erst zu. Sie können ihn auch nicht ausführen. Beim Laden registriert das Plugin außerdem seine Berechtigungsknoten und legt für jeden fest, wer die Berechtigung standardmäßig erhält.

## Beispiel {#example}

`/ping` zeigt die Latenz eines Spielers an. Den eigenen Ping darf jeder abfragen. Operatoren ab Stufe 2 dürfen auch den Ping anderer Spieler abfragen. Über die Konsole und RCON kannst du den Befehl ebenfalls ausführen, wenn du einen Spieler angibst.

```calx
import calcite.{GlobalCtx, Player}
import calcite.attrs.{Access, command, permission, plugin}
import calcite.kit.{Source, Text}

@plugin(id: "pinger", name: "Pinger", version: "0.1.0")
pub struct Pinger {
    use_ping: UsePing
    others: PingOthers
    ping: Ping
}

@permission("pinger.use")
pub struct UsePing {}

@permission("pinger.others", default: Access.Op, level: 2)
pub struct PingOthers {}

@command("ping", requires: "pinger.use")
pub fn ping(ctx: GlobalCtx, src: Source, target: Player?) -> Text ! Text {
    var who = src.player()
    if let t = target {
        if let me = src.player() {
            if t.raw != me.raw and not (try PingOthers.check(ctx, me)) {
                fail Text.plain("You can only check your own ping.")
            }
        }
        who = some(t)
    }
    let p = who else fail Text.plain("Name a player.")
    let name = try ctx.player_name(p)
    for info in try ctx.server_players() {
        if info.player == p.raw {
            return Text.plain("{name}: {info.ping_ms} ms")
        }
    }
    fail Text.plain("{name} isn't online.")
}
```

Das Plugin fordert in seiner Konfiguration die Berechtigung `commands` an. Dafür genügt ein Eintrag in `plugin.toml`.

## Befehle mit @command {#commands-with-command}

Mit `@command("name")` kennzeichnest du eine Funktion, die beim Laden des Plugins als `/name` registriert wird. Die Parameter legen fest, wie der Befehl ausgeführt wird.

- Der erste Parameter gibt den Kontext an. Mit `ctx: RegionCtx` können nur Spieler den Befehl ausführen, und zwar in ihrer jeweiligen Region. Mit `ctx: GlobalCtx` läuft er in der globalen Instanz und steht auch über die Konsole und RCON zur Verfügung. Mit `ctx: ServerCtx` läuft er bei einem Plugin mit `whole_world` im Server-Scope, und Spieler, Konsole und RCON können ihn ausführen.
- Danach kannst du mit `src: Source` abfragen, wer den Befehl ausgeführt hat. Mögliche Werte sind `Source.Player(p)`, `Source.Console` und `Source.Rcon`. Kam der Befehl von einem Spieler, liefert `src.player()` diesen Spieler.
- Die übrigen Parameter entsprechen der Reihe nach den Befehlsargumenten. Ein Argument mit optionalem Typ (`Player?`) oder einem Standardwert kannst du weglassen. Alle nachfolgenden Argumente müssen dann ebenfalls optional sein.
- Mit `requires: "node"` gibst du den erforderlichen Berechtigungsknoten an. Mit `aliases: "a, b"` registrierst du denselben Befehl unter weiteren Namen.
- Ein Name oder Alias darf aus bis zu acht Wörtern bestehen. `@command("trip show", aliases: "journey show, routes", help: "Show a trip.")` registriert drei Pfade mit derselben Funktion, denselben Argumenten, Vorschlägen und Berechtigungen. `/help trip show` zeigt den Text nur an, wenn der Absender den Befehl ausführen darf.
- `@command` prüft den Hilfetext beim Kompilieren. Der Host prüft ihn beim Registrieren des Befehls.

Die Funktion gibt entweder nichts zurück oder einen `Text`, den der Absender als Antwort erhält. Schlägt die Funktion fehl, erscheint der zurückgegebene `Text` beim Absender in Rot. Reichst du einen fehlgeschlagenen Host-Aufruf mit `try` weiter, erscheint die Meldung „the server refused it“ mit dem Namen des Status.

Jeder Befehl ist unter `/<plugin>:<name>` erreichbar. Die Kurzform `/<name>` funktioniert ebenfalls, sofern der Name nicht schon durch Vanilla, Calcite oder ein Plugin belegt ist, dessen ID in der Sortierreihenfolge früher kommt.

## Argumente {#arguments}

Der Typ jedes Parameters bestimmt, welchen Brigadier-Parser der Client verwendet. So prüft der Client das Argument schon vor dem Senden.

| Typ | Parser | Erwartete Eingabe |
| --- | --- | --- |
| `bool` | `bool` | `true` oder `false` |
| `i32`, `i64` | `integer`, `long` | Eine ganze Zahl |
| `f32`, `f64` | `float`, `double` | Eine Zahl |
| `String` | `word` | Ein Wort |
| `Phrase` | `quoted_string` | Ein Wort oder eine Wortgruppe in Anführungszeichen |
| `Greedy` | `greedy_string` | Der Rest der Zeile |
| `Player` | `entity`, genau ein Spieler | Ein Spielername oder Selektor. Das Plugin erhält das Handle des Spielers. Wie in Vanilla schlägt der Aufruf fehl, wenn kein Spieler passt. |
| `BlockPos`, `Vec3` | `block_pos`, `vec3` | Koordinaten. Relative Angaben beziehen sich auf die Position des Absenders. |
| `Uuid` | `uuid` | Eine UUID |
| Ein Typ, der `Argument` implementiert | `word`, `quoted_string` oder `greedy_string` | Text, den das Plugin selbst auswertet und für den es Vorschläge liefert |

Für einen eigenen Argumenttyp implementierst du `Argument`. Mit `READS` legst du fest, wie der Text eingelesen wird (`"word"`, `"phrase"` oder `"greedy"`). `parse_arg(raw)` liefert den Wert oder erklärt, warum die Eingabe ungültig ist. `suggest_arg(partial)` liefert passende Ergänzungen zur bisherigen Eingabe. Während der Spieler tippt, fragt der Client diese Vorschläge beim Server ab. Das Plugin erhält dann über die Befehlsfunktion eine Anfrage zur Vervollständigung, ohne den Befehl auszuführen.

`@command` erzeugt den Code zum Einlesen der Argumente. Du kannst Befehle auch selbst registrieren, wie es das Beispielplugin Homes macht, um jedem Spieler seine eigenen Heimpunkte vorzuschlagen. Zum Einlesen stehen dir dann die folgenden SDK-Funktionen zur Verfügung.

| SDK-Funktion | Aufgabe |
| --- | --- |
| `CommandInput.read(data)` | Liest die Eingaben des Befehlsaufrufs aus. `command` enthält den registrierten Namen, `label` den Namen wie eingegeben, etwa `shop:balance`, `path` alle Wörter des Befehlspfads, `sender` den Absender als `Source` und `args` die Argumente nach Namen. Bei einer Anfrage zur Vervollständigung enthält `suggest` das Argument und den bisher eingegebenen Text. |
| `arg_text(cmd, name)` | Liefert ein `String`-Argument oder den unverarbeiteten Text eines eigenen Argumenttyps. |
| `arg_value<T>(cmd, name)` | Liest ein Argument als `T` ein, etwa als `i32`, `BlockPos` oder `Greedy`. |
| `arg_player(cmd, name)` | Liefert ein `Player`-Argument. |
| `arg_parsed<T>(cmd, name)` | Liest ein eigenes Argument mit `T.parse_arg` ein. |
| `need(value, name)` | Liefert den Wert oder meldet den Fehler „missing argument“, wenn ein Pflichtargument fehlt. |
| `reply(ctx, text, failure)` | Sendet `text` an den Absender. Ist `failure` wahr, erscheint der Text in Rot. |
| `suggest(ctx, options)` | Beantwortet eine Anfrage zur Vervollständigung. Der Server sendet die ersten 1000 Vorschläge. Jeder ersetzt das gesamte Argument. Um bei einem `greedy`-Argument erst ab einem späteren Wort zu ergänzen, gib ein Compound mit `options` und `from` aus. Letzteres gibt die Anzahl der UTF-16-Codeeinheiten vor diesem Wort an. Ein Vorschlag kann dort auch selbst ein Compound sein, mit seinem `text`, einem `tooltip` als Textkomponente und einer `number`, nach der er sortiert wird. |
| `command_spec(path, args, optional_from, permission, scope, replace)` | Erstellt die Spezifikation für `command_register`. `replace` ist optional und übernimmt bei true `/<name>` von Vanilla, wie der gleichnamige Schlüssel unten. Mit `arg_spec` beschreibst du die einzelnen Argumente. |
| `command_spec(path, args, optional_from, permission, scope, replace, help)` | Erstellt die Spezifikation für `command_register`. `replace` ist optional und übernimmt bei true `/<name>` von Vanilla, wie der gleichnamige Schlüssel unten. Mit `arg_spec` beschreibst du die einzelnen Argumente. |

Die `arg_`-Funktionen geben `none` zurück, wenn ein Argument fehlt. Passt die Eingabe nicht zum Typ, liefern sie einen Fehler vom Typ `Text`.

### Parser auswählen {#choosing-a-parser}

Mit `parsers` in `@command` wählst du den Parser für einen Parameter anhand seines Namens. Trenne die Paare `name=parser` durch Kommas. Gib jeden Parameter höchstens einmal an und verwende den Typ aus der Tabelle. Die Aliasnamen nutzen dieselben Parser.

```calx
import calcite.{GlobalCtx}
import calcite.attrs.{command, plugin}
import calcite.kit.{DoubleRange, IntRange, Text}

@plugin(id: "surveyor")
pub struct Surveyor {
    measure: Measure
}

@command("measure", aliases: "sample", parsers: "delay=time, levels=int_range, size=float_range, anchor=entity_anchor")
pub fn measure(_ctx: GlobalCtx, delay: i32, levels: IntRange, size: DoubleRange, anchor: String = "feet") -> Text {
    return Text.plain("{delay} ticks {levels.contains(4)} {size.contains(1.125)} {anchor}")
}
```

Auf `/measure 1.25s 2..4 1..2 eyes` erhältst du die Antwort `25 ticks true true eyes`. Beim Aufruf über den Alias `/sample 0 4 ..1.125` gilt der Standardwert `feet`.

| Typ | Parser | Eingabe und Ergebnis |
| --- | --- | --- |
| `i32` | `time` | Ticks mit `t` oder ohne Einheit, Sekunden mit `s` (20 Ticks), Tage mit `d` (24000 Ticks). |
| `IntRange` | `int_range` | Ganzzahlbereich mit eingeschlossenen Grenzen vom Typ `i32?`. |
| `DoubleRange` | `float_range` | Dezimalbereich mit eingeschlossenen Grenzen vom Typ `f64?`. |
| `String` | `entity_anchor` | `feet`, `eyes` |
| `String` | `heightmap` | `world_surface`, `ocean_floor`, `motion_blocking`, `motion_blocking_no_leaves` |
| `String` | `template_mirror` | `none`, `left_right`, `front_back` |
| `String` | `template_rotation` | `none`, `clockwise_90`, `180`, `counterclockwise_90` |
| `String` | `objective_criteria` | Ein Kriterium wie `dummy` oder eine gültige Statistik wie `minecraft.mined:minecraft.stone`. |
| `i32` | `team_color` | Farbnamen nach ID von 0 bis 15 (`black`, `dark_blue`, `dark_green`, `dark_aqua`, `dark_red`, `dark_purple`, `gold`, `gray`, `dark_gray`, `blue`, `green`, `aqua`, `red`, `light_purple`, `yellow`, `white`) |
| `i32` | `scoreboard_slot` | `list` ergibt 0, `sidebar` 1 und `below_name` 2. Bei `sidebar.team.<color>` addierst du 3 zur Farb-ID. `sidebar.team.gold` ergibt 9. |

In `CommandInput.args` stehen `i32` und `String` als `Tag.Int` bzw. `Tag.String`. Ein Bereich ist ein `Tag.Compound` mit `min` und `max`. Beide haben bei ganzen Zahlen den Typ `Tag.Int` und bei Dezimalzahlen `Tag.Double`. Ein einzelner Wert setzt beide Grenzen. Bei `2..` entfällt die Obergrenze, bei `..4` die Untergrenze. Eine fehlende Grenze liest du als `none`. Fehlen beide Grenzen oder sind sie vertauscht, schlägt das Einlesen fehl.

### Befehlsspezifikation {#the-spec}

Verwende einen NBT-Verbund für genauere Regeln für Argumente, etwa Zahlenbereiche.

| Schlüssel | Inhalt |
| --- | --- |
| `path` | Liste mit 1 bis 8 fest vorgegebenen Wörtern des Befehls. Das erste darf mit einem `/` beginnen. So entstehen Befehle wie `//set`. |
| `args` | Liste mit bis zu 16 Argumenten |
| `optional_from` | Index des ersten optionalen Arguments. Sind alle Argumente Pflicht, gib die Anzahl der Argumente an. |
| `permission` | Erforderlicher Berechtigungsknoten oder eine leere Zeichenkette |
| `scope` | Mit `"region"` läuft der Befehl nur für Spieler in ihrer jeweiligen Region. Mit `"global"` läuft er in der globalen Instanz und ist auch über Konsole und RCON verfügbar. Für `"live"` gilt dasselbe in der [Live-Instanz](live-instance.md#the-calls-it-gets) des Plugins. |
| `replace` | Boolescher Wert. Hat dein Plugin die Berechtigung `whole_world`, kann es wie ein Bukkit-Plugin den Namen `/<name>` eines Vanilla-Befehls übernehmen. Der Vanilla-Befehl ist dann unter `/minecraft:<name>` erreichbar. In Funktionen bleibt er wie bisher verfügbar. |
| `replace_calcite` | Dasselbe für einen Namen von Calcite selbst, etwa `/health`. Der Befehl von Calcite heißt dann `/calcite:<name>`, und das Log meldet das einmal. |
| `blocks` | Boolescher Wert. Auch Befehlsblöcke und Loren mit Befehlsblock führen den Befehl aus, mit dem Geltungsbereich `"global"`. `CommandInput.block` sagt, welcher es war, und `sender` ist `Source.Console`. Übernimmt der Befehl den Namen eines Spielbefehls, führen auch Befehlsblöcke unter diesem Namen den des Plugins aus und den des Spiels mit `minecraft:` davor. Ohne `blocks` gehört der Name dort weiter dem Spiel. `block.name` ist seine Bezeichnung: der eigene Name, `@` ohne einen solchen oder der Name der Entität, als die `execute as` den Befehl ausführt. |
| `alias` | Boolescher Wert. Der Name ist nur ein weiterer Name eines Befehls. Heißt der Befehl eines anderen Plugins so, bekommt dieser `/<name>`, egal welcher zuerst kommt. |
| `qualified_only` | Boolescher Wert. Der Befehl ist nur `/<plugin>:<name>`. `/<name>` bleibt bei dem, was sonst so heißt, oder ist ein unbekannter Befehl. Mit `replace` ist der Vanilla-Befehl dieses Namens nur `/minecraft:<name>`. |
| `namespace` | Einer der [Datenordner](data-and-config.md) des Plugins in Kleinbuchstaben, etwa `shop`: Der Befehl heißt dann `/shop:<name>` statt `/<plugin>:<name>`. Befehle mit gleichem Pfad und verschiedenen Namensräumen sind verschiedene Befehle, und der erste bekommt den bloßen Namen. Erfordert die Berechtigung `data_folder`. Mit `whole_world` ist auch jedes andere Wort möglich, aber nicht `minecraft`, `calcite` oder die ID oder der Ordner eines anderen Plugins. |
| `help` | Optionaler Klartext für `/help` mit höchstens acht Zeilen und 2048 UTF-8-Bytes. Von den C0- und C1-Steuerzeichen ist nur der Zeilenvorschub LF erlaubt. Tabulatoren, DEL und das Paragrafenzeichen (`U+00A7`) für Farbcodes sind verboten. |

Gibt ein Befehlsaufruf `COMMAND_ANSWER_UNKNOWN` zurück, gilt der Befehl für den Absender als unbekannt. Er erhält die übliche Servermeldung für unbekannte Befehle.

Jedes Argument hat einen Namen (`name`) und einen Parser (`parser`). Optional kannst du `props` angeben und mit `suggest: "ask_server"` Vorschläge vom Plugin anfordern. Zur Auswahl stehen die Vanilla-Parser `angle`, `block_pos`, `block_state`, `bool`, `column_pos`, `component`, `dimension`, `double`, `entity`, `entity_anchor`, `float`, `float_range`, `game_profile`, `gamemode`, `greedy_string`, `heightmap`, `hex_color`, `int_range`, `integer`, `item_stack`, `long`, `message`, `nbt_compound_tag`, `nbt_tag`, `objective`, `objective_criteria`, `pattern`, `quoted_string`, `resource`, `resource_location`, `rotation`, `scoreboard_slot`, `swizzle`, `team`, `team_color`, `template_mirror`, `template_rotation`, `time`, `uuid`, `vec2`, `vec3` und `word`.

Welche Angaben du in `props` machen kannst, hängt vom Parser ab.

- `integer`, `long`, `float` und `double` akzeptieren `min` und `max` im jeweiligen Zahlentyp. Beide Werte müssen endlich sein und `min` darf nicht größer als `max` sein. Zahlen außerhalb dieser Grenzen weist der Client schon vor dem Senden zurück.
- `time` rechnet die Dauer in Ticks um und rundet auf die nächste ganze Zahl. Genau in der Mitte gilt die größere Zahl. Anschließend prüft der Parser die Grenzen `min` und `max` in `props`. Beide sind eingeschlossen und haben den vorzeichenbehafteten Typ `i32`. Sie müssen im Bereich `-2147483648..2147483647` liegen. Die Voreinstellung ist `0..2147483647`. Um −20 bis 200 Ticks zuzulassen, importiere `time_arg` aus `calcite.kit` und übergib `[time_arg("delay", -20, some(200))]` als `args` an `command_spec`.
- `entity` akzeptiert die Byte-Werte `single` (nur ein Treffer) und `players` (nur Spieler).
- Bei `resource` gibst du mit `registry` an, in welcher Registry die ID enthalten sein muss.
- `pattern` prüft `props.pattern` auf Client und Server. Das optionale `props.error` enthält Text mit Formatierung bis zu 256 UTF-8-Bytes. Die SDK-Funktion `pattern_arg(name, pattern, error, ask_server)` nimmt einen `Text` oder `none` an und fordert standardmäßig keine Vorschläge an. Client und Server zeigen `props.error`, wenn am Anfang des Arguments nichts passt. Passt nur der erste Teil, etwa bei `vault:main!`, zeigen sie die Minecraft-Meldung über ein fehlendes Leerzeichen. Lies den Treffer mit `arg_text` oder wandle ihn mit `arg_parsed<T>` um. Beantworte Anfragen nach Vorschlägen, bevor du unvollständige Eingaben verarbeitest.

  Das Muster und sein längster Treffer dürfen jeweils höchstens 128 ASCII-Zeichen haben. Erlaubt sind Buchstaben, Ziffern, `_`, `-`, `:`, `/` und `#`. In einer Klasse `[...]` sind auch `.` und aufsteigende Bereiche innerhalb von `a-z`, `A-Z` oder `0-9` erlaubt. Setze einen wörtlichen Bindestrich in einer Klasse ans Ende. Wiederhole ein Zeichen oder eine Klasse mit `{n}` oder `{min,max}`. Verwende positive Dezimalzahlen ohne führende Nullen, wobei `min` höchstens `max` ist. Nach einer variablen Wiederholung dürfen das nächste Zeichen oder die nächste Klasse keine Zeichen mit ihr gemeinsam haben. So akzeptiert `[a-z0-9_.-]{1,16}:[a-z0-9_./-]{1,64}` etwa `vault:main/blue-2.0`.

Dieser Plugin-Baustein registriert den Befehl `/kit give <player> <count>` und begrenzt die Anzahl auf 1 bis 64.

```calx
import calcite.{AbiError, GlobalCtx}
import calcite.kit.{Part, arg_spec, command_spec}
import std.nbt.{Tag}

pub struct KitCommand {}

impl Part for KitCommand {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        var who = LinkedMap<String, Tag>()
        who.insert(String("single"), Tag.Byte(1))
        who.insert(String("players"), Tag.Byte(1))
        var limits = LinkedMap<String, Tag>()
        limits.insert(String("min"), Tag.Int(1))
        limits.insert(String("max"), Tag.Int(64))
        let args: List<Tag> = [arg_spec("player", String("entity"), who, false), arg_spec("count", String("integer"), limits, false)]
        _ = try ctx.command_register(command_spec(["kit", "give"], args, 2, String("kits.give"), "region"))
    }
}
```

Wie im Beispielplugin Homes verarbeitet anschließend `part_call` den Aufruf. `CommandInput.read` liefert in `path` alle Wörter des Befehlspfads. So kannst du Befehle unterscheiden, die mit demselben Wort beginnen. `command` enthält nur das erste Wort. Ältere Server senden nur dieses Wort, sodass auch `path` nur ein Wort enthält. Vergleiche dann `target` aus dem Aufruf mit dem Handle, das `command_register` zurückgegeben hat.

Registrierst du einen Befehl mit dem Pfad `["/set"]` oder mit `@command("/set")`, lautet er im Chat `//set` und mit Plugin-ID `/<plugin>:/set`. Konsole und RCON entfernen am Zeilenanfang ein `/`, also gibst du auch dort `//set` ein. In einer Funktionsdatei darf eine Zeile nicht mit `/` beginnen. Schreibe dort `<plugin>:/set`. `command_run_console` übernimmt die Zeile unverändert und erwartet deshalb `/set`. Ältere Server lehnen solche Namen mit `bad_layout` ab.

### Ein einzelnes Argument {#one-argument-by-itself}

Ein Plugin mit `whole_world`, das seine Befehle mit eigenem Code liest, kann den Server ein einzelnes Argument auswerten lassen. Es registriert den Befehl mit einem `greedy_string` und fragt `argument_look` nach jedem Teil der Zeile. Der Server antwortet mit den Parsern und Vervollständigungen seiner eigenen Befehle. Ein Selektor, ein Block oder ein Gegenstand wird also wie bei Vanilla gelesen, mit denselben Fehlern. So findest du die Spieler, die ein Selektor bezeichnet:

```calx
import calcite.{AbiError, Entity, ServerCtx}
import calcite.kit.{to_bytes}
import std.nbt.{Tag, decode_any}

pub fn players_at(ctx: ServerCtx, who: Entity, line: String, at: i32) -> List<Entity> ! AbiError {
    var props = LinkedMap<String, Tag>()
    props.insert(String("players"), Tag.Byte(1))
    var by = LinkedMap<String, Tag>()
    by.insert(String("entity"), Tag.Long(i64.wrap(who.raw)))
    by.insert(String("selectors"), Tag.Byte(1))
    var ask = LinkedMap<String, Tag>()
    ask.insert(String("do"), Tag.String(String("find")))
    ask.insert(String("type"), Tag.String(String("entity")))
    ask.insert(String("props"), Tag.Compound(props))
    ask.insert(String("text"), Tag.String(line.copy()))
    ask.insert(String("at"), Tag.Int(at))
    ask.insert(String("by"), Tag.Compound(by))
    let bytes = try ctx.argument_look(to_bytes(Tag.Compound(ask)))
    var start: usize = 0
    let ok(said) = decode_any(bytes, mut start) else return []
    let Tag.LongArray(found) = said.get("found") ?? Tag.End else return []
    return found.map(|raw| Entity { raw: u64.wrap(raw) })
}
```

Die Frage ist ein NBT-Compound:

| Schlüssel | Inhalt |
| --- | --- |
| `do` | `read`, `suggest`, `find` oder `test`. |
| `type` | Der Typ des Arguments: jeder von Vanilla außer `score_holder`, etwa `entity` oder `block_predicate`. Die Texte von Brigadier sind `word`, `quoted_string` und `greedy_string`. |
| `props` | Was der Typ annimmt, wie in einer Spezifikation. `vec3` und `vec2` nehmen auch das Byte `center` an, 0, um ganze Zahlen zu lassen, wie sie sind, und sie nicht in die Mitte des Blocks zu verschieben. `time` nimmt `min` an. |
| `text` | Die Zeile, bis zu 32.767 UTF-16-Einheiten. |
| `at` | Wo in `text` das Argument beginnt, ohne Angabe 0. |
| `by` | Ein Compound mit dem Fragenden: `entity`, das Handle einer Entität, `world`, `pos` und `turn` (Drehung und Neigung), falls es nicht dort ist, wo diese Entität ist, und das Byte `selectors`, 1, wenn er Selektoren wie `@a` verwenden darf. Der Server prüft dafür keine Berechtigung, also prüfe sie vorher. Ohne `by` ist es die Konsole, ohne Selektoren. |
| `world`, `pos` | Der Block, an dem ein `block_predicate` geprüft wird. |
| `item` | Der Stapel, an dem ein `item_predicate` geprüft wird. |
| `about` | Das Handle der Entität, die `*` in den Punkteständen einer `component` meint. |

Auch die Antwort ist ein Compound:

| `do` | Antwort |
| --- | --- |
| `read` | `end`, wo in `text` das Argument endet, und `value`, was es sagt. Ein Argument, das etwas zu Findendes nennt, hat kein `value`. |
| `suggest` | `options`, jeweils mit `text`, einem `tooltip`, falls vorhanden, und einer `number`, falls es eine Zahl ist, sowie `start` und `end`, den Teil von `text`, den sie ersetzen. Die ersten 16.384 werden geliefert. Gibt es mehr, sagt `total`, wie viele. |
| `find` | `found`: die Handles der Entitäten, die ein Selektor auswählt, `uuid` und `name` jedes Spielers eines `game_profile`, die Stelle, die Koordinaten nennen, Drehung und Neigung einer `rotation`, die Zahl eines `angle`, der Name einer `function` oder die Namen aller in einem Tag, der Text einer `message` mit den Namen, die ihre Selektoren auswählen, oder eine `component`, in der Selektoren, Punktestände und NBT durch ihren Inhalt ersetzt sind. |
| `test` | `passed`: 1, 0 oder -1 für einen Block in einem nicht geladenen Chunk. |

Lässt sich das Argument nicht lesen oder gibt es die eine Entität nicht, die es nennen soll, hat die Antwort nur `error`, die Meldung von Vanilla als Textkomponente, und `cursor`, die Stelle in `text` oder -1 für keine. Stellen werden in UTF-16-Einheiten gezählt, wie bei Brigadier.

### Was ein Spieler angezeigt bekommt {#what-a-player-is-shown}

Ein Client vervollständigt und prüft einen Befehl anhand des Befehlsbaums, den der Server ihm sendet. Ein Plugin, das einen `greedy_string` annimmt und die Zeile selbst liest, kann dem Client trotzdem die echten Argumente seines Befehls zeigen. Jedes Mal, bevor der Client eines Spielers die Befehle erhält, wird `"commands_sent"` mit `trees` ausgelöst, einer anfangs leeren Liste. Füge für jeden Befehl, der anders erscheinen soll, ein Compound hinzu, und lass stehen, was andere Plugins hinzugefügt haben:

| Schlüssel | Inhalt |
| --- | --- |
| `commands` | Eine Liste der Handles, die `command_register` für die Befehle geliefert hat. Ein Baum, dessen Knoten `names` haben, braucht keine. |
| `nodes` | Eine Liste der Knoten des Baums, der Befehl selbst zuerst. Ist sie leer, wird dem Spieler der Befehl nicht angezeigt. |

Ein Knoten ist ein Compound:

| Schlüssel | Inhalt |
| --- | --- |
| `name` | Das Wort oder der Name des Arguments. |
| `parser`, `props` | Typ eines Arguments und was er annimmt, wie bei `argument_look`. `pattern`, `score_holder` und die Typen für Beute, Slotquellen und Zahlenanbieter lassen sich nicht anzeigen. Ein Knoten ohne `parser` ist ein Wort. |
| `suggest` | `ask_server`, damit das Plugin das Argument vervollständigt, wie in einer Spezifikation. |
| `runs` | Das Byte 1, wenn der Befehl hier enden kann. |
| `restricted` | Das Byte 1, wenn manche Spieler ihn nicht verwenden dürfen. Der Client fragt dann nach, bevor ein Klick im Chat ihn ausführt. |
| `children` | Die Positionen in `nodes` der Knoten, die folgen können. |
| `redirect` | Die Position des Knotens, dessen Kinder auf diesen folgen, oder -1 für alle vorhandenen Befehle, wie nach `execute run`. |
| `names` | Die Namen der Befehle, als die ein Wort gezeigt wird, wie sie in `commands` des Ereignisses stehen. Sie können von jedem stammen. Auch ein Name, den niemand hat, wird gezeigt, lässt sich aber nicht ausführen. |
| `adds` | Das Byte 1, um die `children` des Knotens neben das zu stellen, was diese Befehle schon haben, statt an dessen Stelle. |

Der Server liest den Befehl weiterhin so, wie er registriert ist. Das hier entscheidet also nicht, wer ihn ausführen kann. Ein Baum, mit dem kein Client etwas anfangen könnte, etwa einer mit einem Kreis oder einem unbekannten Parser, wird mit einer Warnung im Log ausgelassen. Der Spieler sieht dann die Argumente, mit denen der Befehl registriert ist. Alle Bäume für einen Spieler zusammen können 8.192 Knoten haben.

## Berechtigungsknoten {#permission-nodes}

Mit `@permission("node")` kennzeichnest du eine leere Struktur und registrierst den Berechtigungsknoten beim Laden. Die Struktur erhält die Methoden `node()` und `check(ctx, player)`. Letztere ruft `permission_check` auf. Der Name eines Knotens ist 1 bis 128 Byte lang und besteht aus durch Punkte getrennten Teilen. Jeder Teil darf Kleinbuchstaben, Ziffern, `_` und `-` enthalten. Beispiele sind `homes.use` und `homes.admin.reload`.

Wer die Berechtigung standardmäßig erhält, legst du mit `PermissionDefault` fest.

| `@permission` | `PermissionDefault` | Wer die Berechtigung erhält |
| --- | --- | --- |
| `default: Access.Everyone` (Standard) | `everyone` | Alle Spieler |
| `default: Access.Op, level: n` | `op_level_1` bis `op_level_4` | Operatoren ab Stufe `n`. Ohne Angabe gilt für `level` der Wert 1. |
| `default: Access.Nobody` | `nobody` | Niemand, bis ein Berechtigungsanbieter die Berechtigung erteilt. |
| Nur `permission_register` | `not_op` | Alle Spieler, die keine Operatoren sind. |

Ein Plugin, das als Berechtigungsanbieter dient, kann jedem Spieler jede Berechtigung erteilen oder verweigern. Bei `require-trusted-plugins=true` darf es einen Minecraft-Befehl nur erlauben, wenn es selbst `session_op` hat. Ein Verbot gilt immer. Trifft der Anbieter keine Entscheidung, greift die Standardeinstellung. Mehr dazu findest du unter [Anbieter](providers.md). Berechtigungen für Knoten, die kein Plugin registriert hat, haben nur Operatoren der Stufe 4. Soll dein Anbieter Minecraft-Befehle erlauben, fordere `session_op` in `plugin.toml` an.

Befehle mit `requires` fehlen im Befehlsbaum von Spielern ohne die nötige Berechtigung. Sie können ihn auch nicht ausführen. Ändern sich die verfügbaren Befehle eines Spielers, schickt ihm der Server einen neuen Baum. Das passiert etwa, wenn ein Knoten registriert, ein Plugin geladen oder entladen oder die Operatorstufe geändert wird. Auch ein Berechtigungsanbieter kann die Aktualisierung mit `permission_invalidate` auslösen. Hängen seine Antworten vom Ort des Spielers oder von der Zeit ab, ruft er es auch bei solchen Änderungen auf. Sonst wird der Baum erst nach 30 Sekunden neu ermittelt. Beim Ausführen oder Vervollständigen eines Befehls wird der Anbieter immer neu gefragt. Über die Konsole und RCON kannst du unabhängig vom Berechtigungsknoten alle globalen Befehle ausführen. Regionsbefehle stehen dort nicht zur Verfügung.

Jede Region speichert die Ergebnisse bis zum Ende des Ticks zwischen. Eine erneute Prüfung desselben Knotens für denselben Spieler kostet deshalb kaum Zeit.

### Die Befehle von Minecraft {#minecrafts-commands}

Mit `player_set_permissions` kann ein Plugin mit `player_admin` Spielern auch die Befehle von Minecraft selbst geben und ihnen die nehmen, die sonst alle haben. Ihre Knoten heißen wie bei Paper: `minecraft.command.` und der Befehl, etwa `minecraft.command.time`. Dazu gehört auch `minecraft.command.op`: Wer es erhält, kann `/op` ausführen und sich damit selbst zum Operator machen. Gib `player_admin` nur Plugins, denen du das zutraust. Standardmäßig reicht `player_admin` für jeden Befehl, wie bei Paper. Bei `require-trusted-plugins=true` zählt ein auf true gesetzter Knoten eines Minecraft-Befehls oder `minecraft.commandblock` nur, wenn das Plugin auch `session_op` hat. Zum Wegnehmen eines Befehls reicht auch dort `player_admin`. Das Log meldet einmal, welchem Plugin die Freigabe fehlt.

- Ein Befehl, der eine Operatorstufe verlangt, steht Spielern mit der Stufe oder dem Knoten offen. Den Knoten wegzunehmen nimmt einem Operator nichts.
- `/me`, `/msg`, `/teammsg`, `/random`, `/trigger`, `/help` und `/list` verlangen keine Stufe. Sobald ein Plugin etwas zu ihrem Knoten sagt, entscheidet er allein, auch bei Operatoren. Für `/tell` und `/w` gilt `minecraft.command.msg` und für `/help` `bukkit.command.help`.
- Nach `execute run` braucht ein Befehl seinen eigenen Knoten. Selektoren wie `@a` brauchen `minecraft.command.selector`.
- Für Spieler ohne die Stufe zählen noch einige weitere Knoten: `minecraft.commandblock` zum Ändern und Abbauen von Befehlsblöcken im Kreativmodus, `minecraft.debugstick` für den Debug-Stick dort, `minecraft.debugstick.always` für ihn in jedem Modus und `minecraft.nbt.place` zum Platzieren eines Spawners mit seinen Daten. `minecraft.nbt.copy` gilt für das Aufnehmen eines Blocks mit seinen Daten, was alle dürfen, bis es ihnen genommen wird. `minecraft.admin.command_feedback` entscheidet allein, wer von den Befehlen anderer erfährt.

Ein Spieler, zu dem kein Plugin etwas sagt, hat die Befehle seiner Operatorstufe. Was ein Plugin sagt, gilt ab dem nächsten eingegebenen Befehl. Der Client erhält seine Befehle deswegen nicht erneut: Das erledigt die [Aktion](entities.md#acts) `commands`.

## API-Aufrufe {#calls}

| Aufruf | Funktion | Mögliche Fehler |
| --- | --- | --- |
| `command_register(spec)` | Registriert einen Befehl anhand einer NBT-Spezifikation mit festem Befehlspfad, Argumenten und Parsern, erstem optionalem Argument, Berechtigungsknoten und Geltungsbereich. Gibt das Handle des Befehls zurück. `@command` nutzt diesen Aufruf. Nur in der globalen Instanz während des Ladens verfügbar. Erfordert `commands`. | `bad_layout` bei ungültiger Spezifikation. Den Grund findest du im Serverprotokoll. Der Pfad darf höchstens 8 Wörter enthalten. Jedes Wort muss 1 bis 64 Bytes lang sein und darf weder Leerzeichen, Steuerzeichen oder `:` noch Buchstaben von `A` bis `Z` enthalten. Weitere Fehlerquellen sind mehr als 16 Argumente, doppelte Argumentnamen, ein `message`-Argument mit einem Namen von mehr als 16 Zeichen, unpassende Grenzwerte oder ein Parser, den Plugin-Befehle nicht nutzen dürfen. `conflict` bei einem vom Plugin bereits registrierten Pfad oder wenn ein festes Wort und ein Argument an derselben Stelle gleich heißen. `bad_argument` bei einer Plugin-ID mit `.`, da sie sich nicht als Befehlspräfix eignet. `missing_capability`, wenn `replace` true ist und das Plugin `whole_world` nicht hat. `wrong_phase` nach dem Laden. |
| `command_reply(text, failure)` | Antwortet dem Absender des aktuellen Befehls. Ist `failure` wahr, erscheint die Antwort in Rot. `text` ist eine NBT-Textkomponente. Bei erfolgreicher Rückkehr sendet der Host die Antworten der Reihe nach, bei einem Fehler verwirft er sie. In der regionalen und der globalen Instanz sowie im Server- und Live-Kontext verfügbar. | `bad_argument`, wenn `text` keine Textkomponente oder größer als 1 MiB ist. `budget_exceeded`, sobald die ausstehenden Änderungen des Aufrufs 8 MiB überschreiten. |
| `command_run_console(line)` | Stellt einen Befehl ohne führendes `/` in die Warteschlange. An der nächsten Synchronisationsbarriere führt die Konsole ihn aus. Schlägt der Callback fehl, verwirft der Host die darin eingereihten Befehle. Wird er in `"player_quit"` angefordert, läuft er, solange der Spieler noch da ist, und was er an ihm ändert, wird gespeichert. In der globalen Instanz sowie im Server- und Live-Kontext verfügbar. Erfordert `console`. Damit kann das Plugin jeden Befehl ausführen. Bei `require-trusted-plugins=true` muss ein Operator dem Plugin daher [diese Berechtigung erteilen](capabilities-and-budgets.md#capabilities) oder ihm vertrauen. | `bad_argument` bei einer leeren Zeile oder einem Zeilenumbruch in der Eingabe. `budget_exceeded`, wenn das Byte-Budget für die Auswirkungen des Aufrufs aufgebraucht ist. |
| `command_add(spec)` | Registriert einen Befehl nach dem Laden des Plugins, mit der Spezifikation von `command_register`. Spieler haben ihn spätestens im nächsten Tick. Ein fehlgeschlagener Callback registriert keinen. Globale Instanz. | Wie `command_register` und `budget_exceeded` bei mehr als 4096 Befehlen. |
| `command_remove(command)` | Nimmt einen vom Plugin registrierten Befehl zurück. Globale Instanz. | `stale_handle` für einen, den es nicht hat. |
| `argument_look(ask)` | Liest, vervollständigt, findet oder prüft [ein einzelnes Argument](#one-argument-by-itself), wie die Befehle des Servers selbst. Es ändert nichts. Nur im Server-Scope. | `bad_argument` für eine unbekannte Frage oder einen unbekannten Typ oder ein `at` außerhalb des Texts. `stale_handle` für eine Entität oder Welt, die es nicht mehr gibt. `budget_exceeded` für einen Text über 32.767 UTF-16-Einheiten oder einen Selektor, der mehr als 65.536 Entitäten auswählt. `wrong_phase`, wenn der Server mitten in etwas ist und nicht nachsehen kann. `unsupported` für ein natives Plugin, das mit `find` nach einem `game_profile` fragt, da dafür eventuell Mojang gefragt werden muss. |
| `command_names()` | Die Namen aller Befehle, die des Servers selbst und die der Plugins, als NBT-Liste von Strings. Der eines Plugins steht dort auch mit seinem Namensraum, `<namespace>:<name>`. Region, globale Instanz und Netzwerk. | `wrong_phase` während des Ladens. |
| `player_run_command(player, line)` | Stellt einen Befehl ohne führendes `/` in die Warteschlange, der an der Barriere als der Spieler läuft, als hätte er ihn eingetippt, aber ohne `"command_preprocess"`. Es gelten seine Berechtigungen zum Zeitpunkt der Anforderung, auch wenn derselbe Aufruf sie zurücknimmt. Region oder globale Instanz. Erfordert `player_admin`. | `bad_argument` bei einer leeren Zeile oder einem Zeilenumbruch. `stale_handle` für einen Spieler, der nicht mehr da ist. |
| `command_run_now(from, line)` | Führt einen Befehl vor der Rückkehr aus, als Konsole, Entität oder Befehlsblock, und liefert sein Ergebnis. Läuft gerade ein Befehl, etwa in einem Handler von `@command` oder eines von ihm ausgelösten Ereignisses, kommt er wie im Spiel in dessen Warteschlange und läuft nach dem Aufruf: Die Antwort hat dann `later` mit `command`. Geht es nicht, etwa weil ein Plugin auf etwas hört, das der Befehl auslöst, wird er wie oben eingereiht, und die Antwort hat `later` mit dem Grund. Eine nicht lesbare Zeile wird nicht ausgeführt, und die Antwort hat `fault` mit dem Fehler. Nur im Server-Scope. | Wie `command_run_console` und `stale_handle`, wenn es den Ausführenden nicht mehr gibt. |
| `player_run_command_now(player, line)` | Dasselbe als ein Spieler. | Wie `player_run_command`. |
| `command_turn(number)` | Lässt, während ein Befehl läuft, dessen Warteschlange das Plugin zurückrufen, sobald sie dort ankommt: ein Aufruf für einen Befehl, dessen `CommandInput.turn` die Zahl ist. False, wenn kein Befehl läuft. Nur im Server-Scope. | |
| `command_check(from, line)` | Ob der in `from` Genannte den Befehl hat, mit dem die Zeile beginnt, in `known`, und was an der Zeile falsch ist, in `fault`, wenn sie sich nicht lesen lässt. `from` ist wie bei `command_run_now` oder hat `player`. Nur im Server-Scope. | `stale_handle`, wenn es ihn nicht mehr gibt. |
| `permission_register(node, granted_to)` | Registriert einen Knoten mit seinem `PermissionDefault`. Eine erneute Registrierung ändert den Standardwert. `@permission` nutzt diesen Aufruf. Nur in der globalen Instanz während des Ladens verfügbar. | `bad_argument` bei einem ungültigen Knoten oder einem Standardwert über 6. `conflict`, wenn ein anderes Plugin den Knoten registriert hat. `wrong_phase` nach dem Laden. |
| `permission_set_default(node, granted_to)` | Dasselbe nach dem Laden des Plugins. Es gilt sofort, auch für die Befehle, die Spieler sehen, und wird bei einem Fehlschlag des Aufrufs zurückgenommen. Region, globale Instanz und Netzwerk. | Wie `permission_register`, aber nie `wrong_phase`. `budget_exceeded`, sobald der Server 65536 Knoten hat. |
| `permission_register_namespace(prefix, granted_to)` | Legt den Standardwert für alle Knoten unterhalb von `prefix` fest, auch für später verwendete Knoten wie `homes.warp.spawn` unter `homes.warp`. Das Präfix selbst ist ausgenommen. Die Einstellung gilt, bis das Plugin entladen wird. Nur in der globalen Instanz während des Ladens verfügbar. | `bad_argument`, wenn das Präfix weder der Plugin-ID entspricht noch darunter liegt, länger als 126 Byte ist oder der Standardwert über 6 liegt. `wrong_phase` nach dem Laden. |
| `permission_list(in_namespaces, after, limit)` | Listet zuerst die registrierten Knoten und dann die Namensräume auf, jeweils mit der ID des Plugins und dem deklarierten Standardwert. Die SDK-Funktion `calcite.permissions.registrations` liest in einem globalen, Server- oder Live-Aufruf bis zu 128 Zeilen pro Aufruf. Beginne mit `false` und einem leeren Namen. Übergib dann jeweils `is_namespace` und `name` aus der letzten Zeile, bis du eine leere Seite erhältst. Während die Plugins laden, enthält die Liste nur, was bis dahin registriert wurde. | `bad_argument`, wenn der Grenzwert außerhalb des Bereichs von 1 bis 128 liegt oder ein nicht leerer Name ungültig ist. |
| `permission_check(player, node)` | Prüft, ob der Spieler die Berechtigung hat (1 für ja, 0 für nein). Falls ein Berechtigungsanbieter registriert ist, fragt der Host ihn. Andernfalls entscheiden der Standardwert und die Operatorstufe des Spielers. In der regionalen und der globalen Instanz sowie im Netzwerk-, Server- und Live-Kontext verfügbar. | `bad_handle`, wenn das Handle nicht zu einem Spieler gehört. `stale_handle`, wenn der Server den Spieler nicht kennt. `denied` innerhalb der eigenen Prüfung eines Berechtigungsanbieters. |
| `player_set_permissions(player, nodes)` | Gibt einem Spieler Knoten oder nimmt sie ihm, egal was sonst etwas anderes sagt. `nodes` ist ein NBT-Compound mit einem Byte je Knoten, 1 oder 0. Es ersetzt alles, was das Plugin zuvor zu dem Spieler gesagt hat. Ein leeres Compound nimmt es also zurück. Widersprechen sich Plugins, entscheidet das, das zuletzt aufgerufen hat. Es gilt, bis der Spieler geht oder das Plugin neu geladen wird. Region oder globale Instanz. Erfordert `player_admin`. | `bad_argument` für einen ungültigen Knoten. `budget_exceeded` bei mehr als 4096 Knoten. `stale_handle` für einen Spieler, der nicht mehr da ist. |
| `permission_answers(on)` | Lässt den Server das Plugin nach Knoten fragen, zu denen es mit `player_set_permissions` nichts gesagt hat, oder beendet das. Das `permission_check` eines anderen Plugins im globalen Scope oder im Server-Scope wartet dann auf die Antwort. Das Plugin gibt sie in einem Aufruf der Art `provider` mit dem Ziel 0, so wie ein Berechtigungsanbieter seine gibt. Eine Prüfung in einer Region wartet nie. Die Antwort gilt, bis das Plugin wieder etwas zu diesem Spieler sagt. Rufen mehrere Plugins das auf, wird das letzte gefragt. Region oder globale Instanz. Erfordert `player_admin`. | |
| `permission_nodes(seen)` | Die von Plugins registrierten und von ihren Befehlen verlangten Knoten, jeweils mit ihrem `PermissionDefault`, und eine `version`. Beim nächsten Mal als `seen` übergeben, lässt sie die Knoten weg, wenn sich nichts geändert hat. Region, globale Instanz und Netzwerk. | |

Treffen mehrere Regeln zu, hat Vorrang, was `player_set_permissions` zu dem Spieler sagt. Danach folgen die Antwort des Plugins, das `permission_answers` aufgerufen hat, die des Berechtigungsanbieters, die Registrierung des Knotens selbst und schließlich das längste passende Präfix.

Um die Deklaration für `homes.edit` zu finden, importiere `PermissionLookup` aus `calcite.permissions` und beginne mit `var lookup = try PermissionLookup.new("homes.edit")`. Ungültige Namen, etwa mit Großbuchstaben, führen zu `bad_argument`. Rufe im selben Callback für jede Seite der Registrierungen `lookup.add(page)` auf. Nach der letzten Seite liefert `lookup.found()` die passende Registrierung oder `none`. Ein Namensraum gilt nur für Namen, bei denen nach dem Präfix ein Punkt folgt. Die deklarierte Voreinstellung kann von der tatsächlichen Berechtigung eines Spielers abweichen. Prüfe den Zugriff mit `permission_check`.

Die API-Referenz findest du unter [command](api/command.md) und [permission](api/permission.md).
