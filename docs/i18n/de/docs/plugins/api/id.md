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

Prüft anhand der aktuellen Datenpakete, ob ein Registry-Eintrag zu einem Tag gehört. Derzeit nur für Blöcke in einem Aufruf des Providers `feature` verfügbar. In allen anderen Fällen lautet das Ergebnis `unsupported`. Bei Live-Aufrufen liefert `live_tag` den Inhalt eines Tags.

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

## registry_names

ID-ene i et register, også dem fra datapakker og plugins, eller ID-ene til taggene slik datapakkene definerer dem nå. `not_found` hvis serveren ikke har registeret. Oppskrifter har `recipe_names`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 524 | 1.31 | region, global, worldgen, net, storage, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_registry_names(uint64_t ctx, const uint8_t* registry_ptr, size_t registry_len, uint32_t tags, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `registry` | `str` | Registeret, for eksempel `minecraft:enchantment` eller `minecraft:worldgen/biome`. |
| `tags` | `bool` | Om den skal gi taggene i stedet, uten `#`. |

Ergebnis: `bytes`. En NBT-liste med strenger, i registerets rekkefølge.

## tag_entries

Oppføringene i en tagg, slik datapakkene definerer den nå. `not_found` hvis registeret eller taggen ikke finnes.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 539 | 1.31 | region, global, worldgen, net, storage, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_tag_entries(uint64_t ctx, const uint8_t* registry_ptr, size_t registry_len, const uint8_t* tag_ptr, size_t tag_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `registry` | `str` | Registeret den er en tagg i, for eksempel `minecraft:item`. |
| `tag` | `str` | Taggen, for eksempel `minecraft:logs`, uten `#`. |

Ergebnis: `bytes`. En NBT-liste med ID-en til hver, i taggens rekkefølge.

## registry_read

En oppføring i et register som datapakker definerer, for eksempel en fortryllelse, en sang eller et maleri. Den er den samme til serveren starter på nytt. `not_found` hvis registeret eller oppføringen ikke finnes, og `unsupported` for en serveren bare har ID-en til: dem spillet definerer i kode, som gjenstander, og det meste verdensgenereringen bruker. Effekter er med: `category`, `color` og `instant`, og `attribute_modifiers` på første nivå, slik en gjenstand har dem.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 549 | 1.31 | region, global, worldgen, net, storage, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_registry_read(uint64_t ctx, const uint8_t* registry_ptr, size_t registry_len, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `registry` | `str` | Registeret, for eksempel `minecraft:enchantment`. |
| `name` | `str` | ID-en til oppføringen, for eksempel `minecraft:sharpness`. |

Ergebnis: `bytes`. En NBT-sammensetning med feltene filen i en datapakke har.

## block_table

Alle blokker med tilstandene og egenskapene deres, til å lese én gang: med dem kan en utvidelse regne med tilstandsnumre selv. Nummeret til en tilstand er blokkens første pluss, for hver egenskap, plassen til verdien ganget med hvor mange tilstander egenskapene etter den gir.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 580 | 1.31 | region, global, worldgen, net, storage, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_block_table(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Ergebnis: `bytes`. En NBT-samling. Per blokk, i ID-rekkefølge: `blocks` har navnene, heltallslistene `first` og `default` den første tilstanden og standardtilstanden, `class` plassen i `classes` for Java-klassen vanilla har for dem, og `starts`, som har én mer, hvor egenskapene deres begynner i heltallslisten `of`. Den har plasser i `properties`, en liste med samlinger med `name` og `values`. `states` er hvor mange tilstander det finnes.

## block_facts

Hvordan hver blokktilstand er, uansett hvor den står, til å lese én gang.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 581 | 1.31 | region, global, worldgen, net, storage, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_block_facts(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Ergebnis: `bytes`. En NBT-samling. Per tilstand: bytelistene `light`, `map_color` og `sound`, en plass i `sounds`, heltallslisten `shape`, en plass i `shapes`, og heltallslisten `flags`. Per blokk: `hardness`, `resistance`, `push_reaction` (0 vanlig, 1 ødelegges, 2 blokkerer, 3 overses, 4 kan bare dyttes), `redstone` (1 gir signal, 2 leses av komparatorer, 3 begge deler), `reacts` (1 gjør noe når en blokk ved siden av endres, 2 når den settes ut, 3 begge deler) og `item`. En form er en liste med det laveste og høyeste hjørnet til hver boks, seks tall per boks. Flaggene er 1 fast, 2 kan byttes ut, 4 ingenting å kollidere med, 8 en hel kube å kollidere med, 16 væske, 32 lava setter fyr på den, 64 leder redstone, 128 tilfeldige oppdateringer, 256 kan skjule sider ved siden av seg, 512 har en væske, 1024 har en blokkentitet, 2048 slipper ingenting uten riktig verktøy, 4096 sier selv om den kveler, og 8192 at den gjør det. Fra bit 14, seks biter hver: sidene, ned, opp, nord, sør, vest og øst, som holder oppe noe helt, noe på midten, og noe stivt.

## entity_type_flags

Hva som gjelder for alle entiteter av en type, enten den er vanillas eller en plugins. `not_found` hvis typen ikke finnes.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 664 | 1.31 | region, global, worldgen, net, storage, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_entity_type_flags(uint64_t ctx, const uint8_t* kind_ptr, size_t kind_len, uint32_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `kind` | `str` | Typens ID, for eksempel `minecraft:pig`. |

Ergebnis: `u32`. Bitene i `EntityTypeFlag`. Det kan komme flere, så se bort fra dem du ikke kjenner.
