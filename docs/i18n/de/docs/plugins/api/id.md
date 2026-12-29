---
title: IDs mit Namensraum
description: Blöcke, Gegenstände und andere Einträge über Namen wie minecraft:stone nachschlagen, damit das Plugin auch bei Änderungen der numerischen Minecraft-IDs funktioniert.
---

# IDs mit Namensraum

Von tools/gen_plugin_abi.calx aus plugins/api/v1/calcite_v1.toml generiert. Nicht bearbeiten.

Beim Laden werden IDs mit Namensraum in Laufzeit-Handles aufgelöst. So enthalten kompilierte Plugins keine fest eingebauten numerischen Vanilla-IDs und müssen nach Minecraft-Updates nicht neu kompiliert werden.

## id_resolve

Löst eine ID mit Namensraum in einer Vanilla- oder Plugin-Registry auf.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 18 | 1.0 | region, global, worldgen, net, storage, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_id_resolve(uint64_t ctx, uint32_t registry, const uint8_t* name_ptr, size_t name_len, uint64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `registry` | [`enum:Registry`](types.md#registry) | Die Registry. |
| `name` | `str` | Die ID, wie `minecraft:diamond_sword`. |

Ergebnis: [`handle:registry_entry`](README.md#handles). Der Eintrag.

## id_name

Die ID eines Registry-Eintrags einschließlich Namensraum.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 19 | 1.0 | region, global, worldgen, net, storage, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_id_name(uint64_t ctx, uint64_t entry, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entry` | [`handle:registry_entry`](README.md#handles) | Der Eintrag. |

Ergebnis: `str`. Die ID.

## id_in_tag

Prüft anhand der aktuellen Datenpakete, ob ein Registry-Eintrag zu einem Tag gehört. Registries ohne Tag-Tabelle (Beutetabellen und Dimensionen) liefern `unsupported`. Fehlt das Tag in der Registry, lautet das Ergebnis `not_found`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 20 | 1.0 | region, global, worldgen, net, storage, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_id_in_tag(uint64_t ctx, uint64_t entry, const uint8_t* tag_ptr, size_t tag_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entry` | [`handle:registry_entry`](README.md#handles) | Der Eintrag. |
| `tag` | `str` | Das Tag, wie `minecraft:logs`, ohne das `#`. |

Gibt 1 für ja und 0 für nein zurück.

## block_state_resolve

Ermittelt den Blockzustand aus der Schreibweise für Befehle.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 21 | 1.0 | region, global, worldgen, net, storage, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_block_state_resolve(uint64_t ctx, const uint8_t* state_ptr, size_t state_len, uint32_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `state` | `str` | Der Blockzustand, etwa `minecraft:chest[facing=north]`. Für ausgelassene Eigenschaften gelten die Standardwerte. |

Ergebnis: `u32`. Die Laufzeit-ID des Blockzustands. Sie gilt bis zum nächsten Serverstart.

## block_state_name

Ein Blockzustand mit Blocknamen und sämtlichen Eigenschaften.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 22 | 1.0 | region, global, worldgen, net, storage, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_block_state_name(uint64_t ctx, uint32_t state, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `state` | `u32` | Die Laufzeit-ID des Blockzustands. |

Ergebnis: `str`. Der Blockzustand, etwa `minecraft:chest[facing=north,type=single,waterlogged=false]`.

## game_event_info

Liest die Reichweite und die Schwingungsfrequenz eines eingebauten Spielereignisses. Bei einem Ereignis eines Plugins ist das Ergebnis `unsupported`, bei einem unbekannten Eintrag oder einem Eintrag aus einer anderen Registry `bad_handle`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 468 | 1.80 | region, global, worldgen, net, storage, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_game_event_info(uint64_t ctx, uint64_t event, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `event` | [`handle:registry_entry`](README.md#handles) | Ein Eintrag der Registry für Spielereignisse. |

Ergebnis: [`layout:GameEventInfo`](types.md#gameeventinfo). Reichweite und Frequenz des Ereignisses.

## synced_entry_name

Schlägt einen Namen in einer synchronisierten Datenpaket-Registry nach. Ein fehlender oder leerer Namensraum steht für `minecraft`. Liefert `wrong_phase` beim Laden des Plugins oder vor dem Binden der Registrys, `bad_argument` bei einer ungültigen oder zu langen ID und `not_found` bei einem unbekannten Eintrag oder einer Registry außerhalb dieser Gruppe.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 492 | 1.106 | region, global, worldgen, net, storage, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_synced_entry_name(uint64_t ctx, const uint8_t* registry_ptr, size_t registry_len, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `registry` | `str` | Die synchronisierte Registry, etwa `minecraft:cat_variant`. |
| `name` | `str` | Der gesuchte Eintrag, etwa `black`. |

Ergebnis: `str`. Die vollständige ID, etwa `minecraft:black`.
