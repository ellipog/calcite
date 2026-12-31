---
title: Befehle
description: Befehle mit Argumenten hinzufügen, den Absendern antworten und Konsolenbefehle ausführen.
---

# Befehle

Von tools/gen_plugin_abi.calx aus plugins/api/v1/calcite_v1.toml generiert. Nicht bearbeiten.

Beim Laden registrierte Brigadier-Befehlsbäume, Antworten an Absender und Konsolenbefehle.

## command_register

Registriert einen Befehlsbaum. Der Host filtert ihn nach Berechtigungen und sendet ihn als Teil des Vanilla-Befehlsbaums an die Clients. Damit funktionieren Vervollständigung und Prüfung der Argumente wie bei Vanilla-Befehlen.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 80 | 1.0 | global, nur in der Ladephase | `commands` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_command_register(uint64_t ctx, const uint8_t* spec_ptr, size_t spec_len, uint64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `spec` | `bytes` | Ein NBT-Compound mit folgenden Feldern. `path` enthält die festen Befehlswörter, von denen das erste mit einem eigenen `/` beginnen darf. `args` enthält die Argumente mit ihren Brigadier-Parsern und `optional_from` den Index des ersten optionalen Arguments. `permission` gibt den Berechtigungsknoten an. Für `scope` steht `region` für Spieler, `global` schließt die Konsole ein und `live` führt Befehle beider Quellen in der aktiven Plugin-Instanz aus. Mit dem booleschen Feld `replace` kannst du einen bereits von Vanilla verwendeten Namen übernehmen und mit `replace_calcite` einen von Calcite. Für beides brauchst du `whole_world`. `namespace` ist einer der Datenordner des Plugins in Kleinbuchstaben und steht statt der Plugin-ID vor dem Namen. Seit 1.900 gibt es auch das boolesche Feld `joins` für einen Teil eines Befehls, den Vanilla oder ein anderes Plugin hat: Mit dem Pfad `team` und `shop` gehört `/team shop` dem Plugin, und der Rest von `/team` bleibt, wie er war, für dieselben Leute. Auch dafür brauchst du `whole_world`. Hinzu kommt `help`, optionaler Klartext für `/help` mit höchstens acht Zeilen und 2048 UTF-8-Bytes. Von den C0- und C1-Steuerzeichen ist nur der Zeilenvorschub LF erlaubt. Tabulatoren, DEL und das Paragrafenzeichen (`U+00A7`) für Farbcodes sind verboten. `@command` prüft den Hilfetext beim Kompilieren. Der Host prüft ihn beim Registrieren des Befehls. |

Ergebnis: [`handle:command`](README.md#handles). Der Befehl.

## command_reply

Antwortet dem Absender des aktuellen Befehls.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 81 | 1.0 | region, global, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_command_reply(uint64_t ctx, const uint8_t* text_ptr, size_t text_len, uint32_t failure);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `text` | `bytes` | Die Antwort als NBT-Textkomponente. |
| `failure` | `bool` | Die Antwort wie eine Vanilla-Fehlermeldung in Rot anzeigen. |

Gibt bei Erfolg 0 zurück.

## command_run_console

Führt einen Befehl als Konsole an der Barriere aus.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 82 | 1.0 | global, server, live | `console` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_command_run_console(uint64_t ctx, const uint8_t* line_ptr, size_t line_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `line` | `str` | Der Befehl ohne führendes `/`. |

Gibt bei Erfolg 0 zurück.

## command_add

Registriert einen Befehl wie `command_register`, aber nach dem Laden des Plugins. Spieler haben ihn in der nächsten Befehlsliste, die spätestens im nächsten Tick kommt. Schlägt der Aufruf fehl, wird er nicht registriert. Ein Plugin kann 4096 Befehle haben.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1501 | 1.900 | global, server, live | `commands` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_command_add(uint64_t ctx, const uint8_t* spec_ptr, size_t spec_len, uint64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `spec` | `bytes` | Die Spezifikation des Befehls, wie `command_register` sie annimmt. |

Ergebnis: [`handle:command`](README.md#handles). Der Befehl.

## command_remove

Nimmt einen vom Plugin registrierten Befehl zurück. Liefert `stale_handle` für einen, den es nicht hat.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1502 | 1.900 | global, server, live | `commands` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_command_remove(uint64_t ctx, uint64_t command);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `command` | [`handle:command`](README.md#handles) | Der Befehl. |

Gibt bei Erfolg 0 zurück.

## player_run_command

Führt an der Barriere einen Befehl als Spieler aus, mit dessen Rechten. Es ist, als hätte er ihn eingetippt, nur wird `command_preprocess` nicht ausgelöst. Einer mit signierter Nachricht wie `/msg` läuft nicht auf einem Server, der Signaturen erzwingt. Der Spieler hat, was `player_set_permissions` und die Operatorliste ihm zum Zeitpunkt der Anforderung gegeben haben, auch wenn derselbe Aufruf es zurücknimmt.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1503 | 1.900 | region, global, server, live | `player_admin` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_run_command(uint64_t ctx, uint64_t player, const uint8_t* line_ptr, size_t line_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler. |
| `line` | `str` | Der Befehl ohne führendes `/`. |

Gibt bei Erfolg 0 zurück.

## command_names

Die Namen aller Befehle, der des Servers und der von Plugins, letztere auch mit ihrem Namensraum davor, wie `shop:balance`. Ein in diesem Aufruf hinzugefügter Befehl ist dabei.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1517 | 1.900 | region, global, net, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_command_names(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Ergebnis: `bytes`. Eine NBT-Liste von Strings ohne `/`.

## command_run_now

Führt vor der Rückkehr einen Befehl als Konsole, Entität oder Befehlsblock aus, nach allem, was der Aufruf bisher getan hat. Der nächste Aufruf liest also schon das Ergebnis. Es bleibt bestehen, auch wenn der Aufruf danach fehlschlägt. `command_preprocess` wird nicht ausgelöst. Läuft gerade ein Befehl, etwa der des Plugins selbst, oder ein davon ausgelöstes Ereignis, kommt dieser wie im Spiel in dessen Warteschlange: Er läuft nach dem Aufruf und allem zuvor Gegebenen, `later` ist `command`, und `known` sagt, ob der Ausführende den Befehl hat. Mit `hears` wartet er darauf nicht. Kann er aus einem anderen Grund noch nicht laufen, wird er wie bei `command_run_console` eingereiht, und `later` nennt den Grund: `heard`, ein Plugin hört auf etwas, das der Befehl auslösen kann, und der Server ruft während des Aufrufs eines anderen kein Plugin auf, `before`, ein früherer Befehl wartet noch, `packets`, ein Plugin fängt ab, was Clients erhalten, `busy`, der Server ist mitten in etwas, `plugin`, es ist der Befehl eines anderen Plugins, oder `native`, der Aufrufer ist ein natives Plugin. Eine nicht lesbare Zeile wird nicht ausgeführt, niemand erfährt davon, und `fault` sagt, was daran falsch ist.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1522 | 1.900 | server | `console` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_command_run_now(uint64_t ctx, const uint8_t* from_ptr, size_t from_len, const uint8_t* line_ptr, size_t line_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `from` | `bytes` | Wer ihn ausführt, ein NBT-Compound. Leer ist die Konsole. `entity`, ein Handle, ist eine Entität. Eine Befehlsblocklore führt ihn als solche aus. `block`, eine Position, und `world`, ein Handle, sind ein Befehlsblock. `at`, drei Doubles, `yaw`, `pitch`, `world` und `level`, 0 bis 4, ändern, wo Konsole oder Entität ihn ausführt und was sie darf. Mit `hears` 1 kommt die Ausgabe in `said` zurück, und niemand sonst erfährt sie. Seit 1.900 führt eine Zeile mit `/function` bei `as_is` 1 die Funktion so aus, wie der Code des Spiels eine aufruft: Niemand fragt, ob sie `/function` benutzen dürfen, ihre Befehle laufen unabhängig von den eigenen Rechten, und sie erfahren, was diese sagen. Ein `@` darin geht aber nur, wenn sie es selbst benutzen dürfen. |
| `line` | `str` | Der Befehl ohne führendes `/`. |

Ergebnis: `bytes`. Ein NBT-Compound. `fault`, wenn die Zeile nicht lesbar ist, mit den englischen Worten des Spiels und der Stelle in der Zeile, dazu `known` 1. `later`, wenn er eingereiht ist, und bei `command` auch `known`. Sonst `known`, ob der Ausführende den Befehl hat, `success` und `result`, was dabei herauskam, und mit `hears` auch `said`, eine Liste von Textkomponenten.

## player_run_command_now

Führt vor der Rückkehr einen Befehl als Spieler aus, mit dessen Rechten, wie `command_run_now` für die Konsole. Kann er noch nicht laufen, wird er wie bei `player_run_command` eingereiht, und `later` nennt den Grund.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1523 | 1.900 | server | `player_admin` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_run_command_now(uint64_t ctx, uint64_t player, const uint8_t* line_ptr, size_t line_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler. |
| `line` | `str` | Der Befehl ohne führendes `/`. |

Ergebnis: `bytes`. Wie bei `command_run_now`, ohne `said`.

## argument_look

Untersucht ein Argument eines Befehls, für ein Plugin, das seine Befehle selbst liest. `read` sagt, wie weit der Leser von Minecraft an einer Textstelle kommt und was er daraus macht oder was wo falsch ist. `suggest` liefert, was Minecraft dort vervollständigt, `find`, welche Entitäten, Profile oder welchen Ort es für den Fragenden meint, und `test`, ob ein Prädikat auf einen Block oder Gegenstand zutrifft. Es ändert nichts. Ob Selektoren erlaubt sind, bestimmt der Aufrufer mit `selectors` unter `by`. Der Server prüft keine Berechtigung. Die Anleitung zu Befehlen führt Fragen und Antworten auf. Liefert `bad_argument` für eine unbekannte Frage oder einen unbekannten Typ, `stale_handle` für eine verschwundene Entität oder Welt, `budget_exceeded` für einen Text mit mehr als 32,767 UTF-16-Einheiten oder einen Selektor, der mehr als 65,536 Entitäten trifft, und `wrong_phase`, wenn der Server mitten in etwas ist und sich nicht umsehen kann. Ein natives Plugin erhält `unsupported` für `find` bei `game_profile`, weil das auf die Antwort von Mojang warten kann.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1640 | 1.900 | server | `whole_world` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_argument_look(uint64_t ctx, const uint8_t* ask_ptr, size_t ask_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `ask` | `bytes` | Was untersucht werden soll, ein NBT-Compound. |

Ergebnis: `bytes`. Was es ist, ein NBT-Compound.

## command_turn

Lässt während eines laufenden Befehls dessen Warteschlange das Plugin zurückrufen, sobald sie dort ankommt, nach allem zuvor Gegebenen: ein Aufruf für einen Befehl, dessen Eingabe `turn`, die Nummer, und ein leeres `command` enthält. So hält sich ein Plugin, das einen eigenen Befehl ausführt, an die Reihenfolge des Spiels. False, wenn kein Befehl läuft. Dann geschieht nichts.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1660 | 1.900 | server | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_command_turn(uint64_t ctx, int64_t number, uint32_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `number` | `i64` | Was der Aufruf erhält, damit das Plugin ihn wiedererkennt. |

Ergebnis: `bool`. Ob ein Befehl läuft und es jetzt hat.

## command_check

Ob eine Zeile ausgeführt werden könnte: ob der Ausführende den Befehl des ersten Worts hat und was am Rest falsch ist, wie `command_run_now` es sähe. Nichts wird ausgeführt, und niemand erfährt etwas.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1661 | 1.900 | server | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_command_check(uint64_t ctx, const uint8_t* from_ptr, size_t from_len, const uint8_t* line_ptr, size_t line_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `from` | `bytes` | Wer sie ausführen würde, wie bei `command_run_now`, oder `player`, ein Handle, für einen Spieler. |
| `line` | `str` | Der Befehl ohne führendes `/`. |

Ergebnis: `bytes`. Ein NBT-Compound: `known`, ob er den Befehl hat, und `fault`, was an der Zeile falsch ist, wenn sie nicht lesbar ist. Gibt es den Befehl nicht oder nur zur Hälfte, ist `unknown` die Textkomponente, die er dazu bekäme.
