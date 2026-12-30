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

## registry_names

Die IDs in einer Registry, auch die von Datenpaketen und Plugins, oder die ihrer Tags, wie die Datenpakete sie jetzt definieren. `not_found`, wenn der Server diese Registry nicht hat. Für Rezepte gibt es `recipe_names`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1524 | 1.900 | region, global, worldgen, net, storage, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_registry_names(uint64_t ctx, const uint8_t* registry_ptr, size_t registry_len, uint32_t tags, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `registry` | `str` | Die Registry, etwa `minecraft:enchantment` oder `minecraft:worldgen/biome`. |
| `tags` | `bool` | Ob stattdessen ihre Tags geliefert werden, ohne das `#`. |

Ergebnis: `bytes`. Eine NBT-Liste von Strings in der Reihenfolge der Registry.

## tag_entries

Die Einträge eines Tags, wie die Datenpakete ihn jetzt definieren. `not_found`, wenn es die Registry oder den Tag nicht gibt.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1539 | 1.900 | region, global, worldgen, net, storage, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_tag_entries(uint64_t ctx, const uint8_t* registry_ptr, size_t registry_len, const uint8_t* tag_ptr, size_t tag_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `registry` | `str` | Die Registry, zu der der Tag gehört, etwa `minecraft:item`. |
| `tag` | `str` | Das Tag, wie `minecraft:logs`, ohne das `#`. |

Ergebnis: `bytes`. Eine NBT-Liste mit der ID jedes Eintrags, in der Reihenfolge des Tags.

## registry_read

Ein Eintrag einer Registry, die Datenpakete definieren, etwa eine Verzauberung, ein Musikstück oder ein Gemälde. Er bleibt bis zum Neustart des Servers gleich. `not_found`, wenn es die Registry oder den Eintrag nicht gibt, und `unsupported` für einen, von dem der Server nur die ID hat: Das sind die, die das Spiel im Code definiert, etwa Gegenstände, und die wenigen, deren Datei kein Objekt ist, etwa eine Dichtefunktion, die eine Zahl ist. Einen Statuseffekt gibt es: seine `category`, `color` und `instant` sowie seine `attribute_modifiers` auf der ersten Stufe, wie ein Gegenstand sie hat.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1549 | 1.900 | region, global, worldgen, net, storage, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_registry_read(uint64_t ctx, const uint8_t* registry_ptr, size_t registry_len, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `registry` | `str` | Die Registry, etwa `minecraft:enchantment`. |
| `name` | `str` | Die ID des Eintrags, etwa `minecraft:sharpness`. |

Ergebnis: `bytes`. Ein NBT-Compound mit den Feldern, die seine Datei in einem Datenpaket hat.

## block_table

Alle Blöcke mit ihren Zuständen und deren Eigenschaften, zum einmaligen Lesen. Damit kann ein Plugin selbst mit Zustandsnummern arbeiten. Die Nummer eines Zustands ist die erste seines Blocks plus für jede Eigenschaft der Platz ihres Werts mal die Anzahl der Zustände, die die nachfolgenden Eigenschaften ergeben.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1580 | 1.900 | region, global, worldgen, net, storage, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_block_table(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Ergebnis: `bytes`. Ein NBT-Compound. Nach Block in der Reihenfolge der IDs: `blocks` enthält die Namen, die Int-Arrays `first` und `default` den ersten und den Standardzustand, `class` die Stelle der Java-Klasse aus Vanilla in `classes` und `starts`, das einen Eintrag mehr hat, wo die Eigenschaften im Int-Array `of` beginnen. Dieses enthält Stellen in `properties`, einer Liste von Compounds mit `name` und `values`. `states` ist die Anzahl der Zustände.

## block_facts

Die Eigenschaften jedes Blockzustands, unabhängig vom Ort, zum einmaligen Lesen.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1581 | 1.900 | region, global, worldgen, net, storage, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_block_facts(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Ergebnis: `bytes`. Ein NBT-Compound. Nach Zustand: die Byte-Arrays `light`, `map_color` und `sound`, eine Stelle in `sounds`, das Int-Array `shape`, eine Stelle in `shapes`, und das Int-Array `flags`. Nach Block: `hardness`, `resistance`, `push_reaction` (0 normal, 1 zerstören, 2 blockieren, 3 ignorieren, 4 nur schieben), `redstone` (1 gibt ein Signal, 2 wird von Komparatoren gelesen, 3 beides), `reacts` (1 tut etwas, wenn sich ein Nachbarblock ändert, 2 beim Setzen, 3 beides) und `item`. Eine Form ist eine Liste der untersten und obersten Ecken von Quadern, je sechs Zahlen. Die Flags sind 1 fest, 2 ersetzbar, 4 keine Kollision, 8 Kollision als voller Würfel, 16 flüssig, 32 von Lava entzündbar, 64 leitet Redstone, 128 Zufallsticks, 256 kann benachbarte Flächen verdecken, 512 hat eine Flüssigkeit, 1024 hat eine Blockentität, 2048 lässt ohne passendes Werkzeug nichts fallen, 4096 bestimmt selbst, ob er erstickt, und 8192, dass er es tut. Ab Bit 14 folgen je sechs Bits für die Seiten unten, oben, Norden, Süden, Westen und Osten: Sie tragen etwas Ganzes, etwas in ihrer Mitte und etwas Starres.

## entity_type_flags

Was für alle Entitäten eines Typs gilt, egal ob er aus Vanilla oder von einem Plugin stammt. `not_found`, wenn es den Typ nicht gibt.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1664 | 1.900 | region, global, worldgen, net, storage, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_entity_type_flags(uint64_t ctx, const uint8_t* kind_ptr, size_t kind_len, uint32_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `kind` | `str` | Die ID des Typs, etwa `minecraft:pig`. |

Ergebnis: `u32`. Die Bits von `EntityTypeFlag`. Es können weitere hinzukommen. Ignoriere daher unbekannte Bits.
