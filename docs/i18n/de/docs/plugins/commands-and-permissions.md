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
| `CommandInput.read(data)` | Liest die Eingaben des Befehlsaufrufs aus. `command` enthält den registrierten Namen, `path` alle Wörter des Befehlspfads, `sender` den Absender als `Source` und `args` die Argumente nach Namen. Bei einer Anfrage zur Vervollständigung enthält `suggest` das Argument und den bisher eingegebenen Text. |
| `arg_text(cmd, name)` | Liefert ein `String`-Argument oder den unverarbeiteten Text eines eigenen Argumenttyps. |
| `arg_value<T>(cmd, name)` | Liest ein Argument als `T` ein, etwa als `i32`, `BlockPos` oder `Greedy`. |
| `arg_player(cmd, name)` | Liefert ein `Player`-Argument. |
| `arg_parsed<T>(cmd, name)` | Liest ein eigenes Argument mit `T.parse_arg` ein. |
| `need(value, name)` | Liefert den Wert oder meldet den Fehler „missing argument“, wenn ein Pflichtargument fehlt. |
| `reply(ctx, text, failure)` | Sendet `text` an den Absender. Ist `failure` wahr, erscheint der Text in Rot. |
| `suggest(ctx, options)` | Beantwortet eine Anfrage zur Vervollständigung. Der Server sendet die ersten 256 Vorschläge. Jeder ersetzt das gesamte Argument. Um bei einem `greedy`-Argument erst ab einem späteren Wort zu ergänzen, gib ein Compound mit `options` und `from` aus. Letzteres gibt die Anzahl der UTF-16-Codeeinheiten vor diesem Wort an. |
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
| `replace` | Boolescher Wert. Hat dein Plugin die Berechtigung `whole_world`, kann es wie ein Bukkit-Plugin den Namen `/<name>` eines Vanilla-Befehls übernehmen. Der Vanilla-Befehl ist dann unter `/minecraft:<name>` erreichbar. In Funktionen bleibt er wie bisher verfügbar. Befehlsnamen von Calcite kannst du nicht übernehmen. |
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

## API-Aufrufe {#calls}

| Aufruf | Funktion | Mögliche Fehler |
| --- | --- | --- |
| `command_register(spec)` | Registriert einen Befehl anhand einer NBT-Spezifikation mit festem Befehlspfad, Argumenten und Parsern, erstem optionalem Argument, Berechtigungsknoten und Geltungsbereich. Gibt das Handle des Befehls zurück. `@command` nutzt diesen Aufruf. Nur in der globalen Instanz während des Ladens verfügbar. Erfordert `commands`. | `bad_layout` bei ungültiger Spezifikation. Den Grund findest du im Serverprotokoll. Der Pfad darf höchstens 8 Wörter enthalten. Jedes Wort muss aus 1 bis 64 Kleinbuchstaben, Ziffern oder den Zeichen `_`, `-` und `.` bestehen. Vor dem ersten Wort darf ein `/` stehen. Weitere Fehlerquellen sind mehr als 16 Argumente, doppelte Argumentnamen, ein `message`-Argument mit einem Namen von mehr als 16 Zeichen, unpassende Grenzwerte oder ein Parser, den Plugin-Befehle nicht nutzen dürfen. `conflict` bei einem vom Plugin bereits registrierten Pfad oder wenn ein festes Wort und ein Argument an derselben Stelle gleich heißen. `bad_argument` bei einer Plugin-ID mit `.`, da sie sich nicht als Befehlspräfix eignet. `missing_capability`, wenn `replace` true ist und das Plugin `whole_world` nicht hat. `wrong_phase` nach dem Laden. |
| `command_reply(text, failure)` | Antwortet dem Absender des aktuellen Befehls. Ist `failure` wahr, erscheint die Antwort in Rot. `text` ist eine NBT-Textkomponente. Bei erfolgreicher Rückkehr sendet der Host die Antworten der Reihe nach, bei einem Fehler verwirft er sie. In der regionalen und der globalen Instanz sowie im Server- und Live-Kontext verfügbar. | `bad_argument`, wenn `text` keine Textkomponente oder größer als 1 MiB ist. `budget_exceeded`, sobald die ausstehenden Änderungen des Aufrufs 8 MiB überschreiten. |
| `command_run_console(line)` | Stellt einen Befehl ohne führendes `/` in die Warteschlange. An der nächsten Synchronisationsbarriere führt die Konsole ihn aus. Schlägt der Callback fehl, verwirft der Host die darin eingereihten Befehle. In der globalen Instanz sowie im Server- und Live-Kontext verfügbar. Erfordert `console`. Damit kann das Plugin jeden Befehl ausführen. Bei `require-trusted-plugins=true` muss ein Operator dem Plugin daher [diese Berechtigung erteilen](capabilities-and-budgets.md#capabilities) oder ihm vertrauen. | `bad_argument` bei einer leeren Zeile oder einem Zeilenumbruch in der Eingabe. `budget_exceeded`, wenn das Byte-Budget für die Auswirkungen des Aufrufs aufgebraucht ist. |
| `permission_register(node, granted_to)` | Registriert einen Knoten mit seinem `PermissionDefault`. Eine erneute Registrierung ändert den Standardwert. `@permission` nutzt diesen Aufruf. Nur in der globalen Instanz während des Ladens verfügbar. | `bad_argument` bei einem ungültigen Knoten oder einem Standardwert über 6. `conflict`, wenn ein anderes Plugin den Knoten registriert hat. `wrong_phase` nach dem Laden. |
| `permission_register_namespace(prefix, granted_to)` | Legt den Standardwert für alle Knoten unterhalb von `prefix` fest, auch für später verwendete Knoten wie `homes.warp.spawn` unter `homes.warp`. Das Präfix selbst ist ausgenommen. Die Einstellung gilt, bis das Plugin entladen wird. Nur in der globalen Instanz während des Ladens verfügbar. | `bad_argument`, wenn das Präfix weder der Plugin-ID entspricht noch darunter liegt, länger als 126 Byte ist oder der Standardwert über 6 liegt. `wrong_phase` nach dem Laden. |
| `permission_list(in_namespaces, after, limit)` | Listet zuerst die registrierten Knoten und dann die Namensräume auf, jeweils mit der ID des Plugins und dem deklarierten Standardwert. Die SDK-Funktion `calcite.permissions.registrations` liest in einem globalen, Server- oder Live-Aufruf bis zu 128 Zeilen pro Aufruf. Beginne mit `false` und einem leeren Namen. Übergib dann jeweils `is_namespace` und `name` aus der letzten Zeile, bis du eine leere Seite erhältst. Während die Plugins laden, enthält die Liste nur, was bis dahin registriert wurde. | `bad_argument`, wenn der Grenzwert außerhalb des Bereichs von 1 bis 128 liegt oder ein nicht leerer Name ungültig ist. |
| `permission_check(player, node)` | Prüft, ob der Spieler die Berechtigung hat (1 für ja, 0 für nein). Falls ein Berechtigungsanbieter registriert ist, fragt der Host ihn. Andernfalls entscheiden der Standardwert und die Operatorstufe des Spielers. In der regionalen und der globalen Instanz sowie im Netzwerk-, Server- und Live-Kontext verfügbar. | `bad_handle`, wenn das Handle nicht zu einem Spieler gehört. `stale_handle`, wenn der Server den Spieler nicht kennt. `denied` innerhalb der eigenen Prüfung eines Berechtigungsanbieters. |

Treffen mehrere Regeln zu, hat die Entscheidung des Berechtigungsanbieters Vorrang. Danach folgen die Registrierung des Knotens selbst und schließlich das längste passende Präfix.

Um die Deklaration für `homes.edit` zu finden, importiere `PermissionLookup` aus `calcite.permissions` und beginne mit `var lookup = try PermissionLookup.new("homes.edit")`. Ungültige Namen, etwa mit Großbuchstaben, führen zu `bad_argument`. Rufe im selben Callback für jede Seite der Registrierungen `lookup.add(page)` auf. Nach der letzten Seite liefert `lookup.found()` die passende Registrierung oder `none`. Ein Namensraum gilt nur für Namen, bei denen nach dem Präfix ein Punkt folgt. Die deklarierte Voreinstellung kann von der tatsächlichen Berechtigung eines Spielers abweichen. Prüfe den Zugriff mit `permission_check`.

Die API-Referenz findest du unter [command](api/command.md) und [permission](api/permission.md).
