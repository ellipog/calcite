---
title: Text
description: Auszeichnungstext mit Farben, Stilen und Klickaktionen in Minecraft-Text umwandeln und reinen Text extrahieren.
---

# Text

Von tools/gen_plugin_abi.calx aus plugins/api/v1/calcite_v1.toml generiert. Nicht bearbeiten.

Textkomponenten werden im NBT-Format über die ABI übertragen, wie es auch das Protokoll verwendet.

## text_parse

Wandelt Markup im MiniMessage-Stil in eine Textkomponente um. Unterstützt werden Farben, Stile, Klick- und Hover-Aktionen sowie Übersetzungsschlüssel.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 23 | 1.0 | region, global, worldgen, net, storage, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_text_parse(uint64_t ctx, const uint8_t* markup_ptr, size_t markup_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `markup` | `str` | Das Markup, etwa `<green>Home <white>set`. |

Ergebnis: `bytes`. Die Komponente als NBT.

## text_plain

Der Klartext einer Textkomponente mit übersetzbaren Teilen auf Englisch.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 24 | 1.0 | region, global, worldgen, net, storage, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_text_plain(uint64_t ctx, const uint8_t* text_ptr, size_t text_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `text` | `bytes` | Die Komponente als NBT. |

Ergebnis: `str`. Der Klartext.
