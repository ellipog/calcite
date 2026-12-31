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

Liest Reichweite und Schwingungsfrequenz. Ein registriertes Ereignis ohne Benachrichtigungseinstellungen liefert `unsupported`. Ein unbekannter Eintrag oder ein Eintrag aus einer anderen Registry liefert `bad_handle`.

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

## effect_info

Liest die Effektdefinition und die Attributmodifikatoren für die angegebene Stärke. Ein unbekannter Eintrag ergibt `bad_handle`. Ein Verstärker außerhalb des Bereichs von 0 bis 255 ergibt `bad_argument`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 524 | 1.145 | region, global, worldgen, net, storage, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_effect_info(uint64_t ctx, uint64_t effect, int32_t amplifier, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `effect` | [`handle:registry_entry`](README.md#handles) | Ein eingebauter oder von einem Plugin registrierter Eintrag in `mob_effect`. |
| `amplifier` | `i32` | Verstärker von 0 bis 255. Die erste Stufe hat den Wert 0. |

Ergebnis: `bytes`. Ein NBT-Verbund mit `id` und `category` (Strings), `color` (Int), `instant` (Byte) und der Liste `modifiers`. Jeder Modifikator ist ein Verbund mit `id`, `attribute` und `operation` (Strings) sowie `amount` (Double). Gibt es keine Modifikatoren, ist die Liste leer. Effekte können auch `particle` (String) mit `tinted` (Byte) sowie `sound` (String) enthalten. Spätere Versionen können Schlüssel hinzufügen.

## potion_effects

Liest die Effekte eines Grundtranks in ihrer Reihenfolge. Ein unbekannter Eintrag ergibt `bad_handle`. Ein registrierter Name ohne eingebaute Definition ergibt `unsupported`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 525 | 1.145 | region, global, worldgen, net, storage, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_potion_effects(uint64_t ctx, uint64_t potion, float scale, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `potion` | [`handle:registry_entry`](README.md#handles) | Ein Eintrag in `potion`. |
| `scale` | `f32` | Faktor für die Dauer. Mit 1 bleibt sie unverändert. Ein negativer Wert, NaN oder Unendlich ergibt `bad_argument`. Bei 0 verkürzt sich jede positive Dauer auf einen Tick. |

Ergebnis: `bytes`. Ein NBT-Verbund mit der Liste `effects`, die bei Wasser leer ist. Jeder Effekt hat eine `id`. Fehlt `duration`, in Ticks und mit -1 für unbegrenzt, oder `amplifier`, gilt 0. Fehlt `ambient`, gilt false, bei `show_particles` true und bei `show_icon` derselbe Wert wie bei `show_particles`. `amplifier` ist ein Byte ohne Vorzeichen von 0 bis 255. Spätere Versionen können Schlüssel hinzufügen.

## id_translation_key

Der Übersetzungsschlüssel für den Namen eines Blocks, Gegenstands oder Entitätstyps, etwa `block.minecraft.stone`. Eine Fackel, ein Schild, ein Kopf oder ein Banner an einer Wand hat den Schlüssel der stehenden Variante. Der eines Gegenstands stammt aus dem Standardwert von `item_name`. Der Eintrag eines Plugins hat einen im Namensraum des Plugins, den ein Ressourcenpaket übersetzen kann. Gibt `not_found` für einen Gegenstand mit ausgeschriebenem Namen zurück, `unsupported` für ein anderes Register, `bad_handle` für ein Handle ohne Eintrag und `wrong_phase` während des Ladens.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 610 | 1.176 | region, global, worldgen, net, storage, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_id_translation_key(uint64_t ctx, uint64_t entry, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entry` | [`handle:registry_entry`](README.md#handles) | Der Block, Gegenstand oder Entitätstyp. |

Ergebnis: `str`. Der Schlüssel.
