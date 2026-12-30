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
| `spec` | `bytes` | Ein NBT-Compound mit folgenden Feldern. `path` enthält die festen Befehlswörter, von denen das erste mit einem eigenen `/` beginnen darf. `args` enthält die Argumente mit ihren Brigadier-Parsern und `optional_from` den Index des ersten optionalen Arguments. `permission` gibt den Berechtigungsknoten an. Für `scope` steht `region` für Spieler, `global` schließt die Konsole ein und `live` führt Befehle beider Quellen in der aktiven Plugin-Instanz aus. Mit dem booleschen Feld `replace` kannst du einen bereits von Vanilla verwendeten Namen übernehmen. Dafür brauchst du `whole_world`. Hinzu kommt `help`, optionaler Klartext für `/help` mit höchstens acht Zeilen und 2048 UTF-8-Bytes. Von den C0- und C1-Steuerzeichen ist nur der Zeilenvorschub LF erlaubt. Tabulatoren, DEL und das Paragrafenzeichen (`U+00A7`) für Farbcodes sind verboten. `@command` prüft den Hilfetext beim Kompilieren. Der Host prüft ihn beim Registrieren des Befehls. |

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
