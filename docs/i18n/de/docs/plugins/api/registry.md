---
title: Eigene Registrys
description: Eigene Blöcke, Gegenstände, Rezepte und andere Einträge hinzufügen, bevor die Welt geladen wird.
---

# Eigene Registrys

Von tools/gen_plugin_abi.calx aus plugins/api/v1/calcite_v1.toml generiert. Nicht bearbeiten.

Eigene Registry-Einträge werden beim Laden des Plugins vor dem Laden der Welt ausschließlich angehängt.

## registry_register

Fügt vor dem Laden der Welt einen Registry-Eintrag hinzu. Einträge werden nur angehängt und unter ihrer ID mit Namensraum gespeichert. So bleiben sie in der Welt auch bei Plugin-Updates erhalten.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 97 | 1.0 | global, nur in der Ladephase | `registries` | `custom_registries` | versionsunabhängig |

```c
int32_t calcite_v1_registry_register(uint64_t ctx, uint32_t registry, const uint8_t* name_ptr, size_t name_len, const uint8_t* definition_ptr, size_t definition_len, uint64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `registry` | [`enum:Registry`](types.md#registry) | Die Registry. |
| `name` | `str` | Die ID des Eintrags im Namensraum des Plugins. |
| `definition` | `bytes` | Der Eintrag als NBT-Compound gemäß dem Datenpaketformat der Registry oder der Referenzdokumentation. Bei Blöcken und Entitäten kann `display` auf die ID eines Gegenstandsmodells aus dem bereitgestellten Ressourcenpaket des Plugins verweisen. Entitäten benötigen zusätzlich `template`. |

Ergebnis: [`handle:registry_entry`](README.md#handles). Der Eintrag.

## block_states_register

Legt die Eigenschaften eines benutzerdefinierten Blocks fest. Aus ihnen ergeben sich die fortlaufenden IDs der Blockzustände. Für jeden Zustand werden Formen, Licht und Geräusche festgelegt.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 98 | 1.0 | global, nur in der Ladephase | `registries` | `custom_registries` | versionsunabhängig |

```c
int32_t calcite_v1_block_states_register(uint64_t ctx, uint64_t block, const uint8_t* properties_ptr, size_t properties_len, uint32_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `block` | [`handle:registry_entry`](README.md#handles) | Der benutzerdefinierte Block. |
| `properties` | `bytes` | Ein NBT-Compound mit Eigenschaften und Einstellungen je Zustand. |

Ergebnis: `u32`. Die erste Zustands-ID des Blocks. Die weiteren IDs folgen der Reihenfolge eines Stellenwertsystems mit gemischten Basen.

## recipe_register

Registriert beim Laden ein Rezept. Verwende das Präfix `minecraft:` mit `crafting_shaped`, `crafting_shapeless`, `crafting_transmute`, `smelting`, `blasting`, `smoking`, `campfire_cooking`, `brewing`, `stonecutting`, `smithing_transform` oder `smithing_trim`. Datenpakete haben Vorrang. Änderungen erfordern einen Serverneustart. Zulässig sind 256 Rezepte pro Plugin und 1024 insgesamt. Setze bei formgebundenen, formlosen und Transmutationsrezepten `player_only` auf true, um automatisches Herstellen und das Mischen von Farbstoffen zu überspringen. Prüfe die Spielerberechtigungen in `craft_item`. Der Standardwert ist false. Gib für eine Rüstungsverzierung ein benanntes Muster unter `pattern` statt `result` an. Der Server überspringt Rezepte mit fehlenden Mustern.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 233 | 1.6 | global, nur in der Ladephase | `registries` | `custom_registries` | versionsunabhängig |

```c
int32_t calcite_v1_recipe_register(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* definition_ptr, size_t definition_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `name` | `str` | Rezept-ID im Namensraum dieses Plugins, höchstens 256 Bytes. |
| `definition` | `str` | JSON im Datenpaketformat mit bis zu 8192 Bytes. Ergebnisse und Zutaten im Herstellungsraster können eingebaute Gegenstände oder bereits von diesem Plugin registrierte Gegenstände auf Vanilla-Basis sein. Im Raster prüft `{item, components}` jede aufgeführte Komponente vollständig, einschließlich der Standardwerte des Gegenstands. Diese Rezepte erscheinen nicht im Rezeptbuch. Ergebnisse und Rasterprüfungen unterstützen Namen, Beschreibungen, Gegenstandsmodelle, benutzerdefinierte Modelldaten, `minecraft:potion_contents` und `minecraft:potion_duration_scale` (Float, 0–64). Ein Trank kann eine eingebaute Basis mit bis zu 32 eigenen Effekten kombinieren (1–1000000 Ticks, Verstärker 0–255). Stationen akzeptieren als Eingaben Vanilla-IDs oder nicht leere ID-Listen. Koch- und Steinsägerezepte verwenden jeweils ein `ingredient`. Kochen erfordert `cookingtime` (1–32767 Ticks). Der optionale Wert `experience` liegt zwischen 0 und 32767 und muss für Lagerfeuer 0 sein. Braurezepte verwenden die Objekte `input` und `reagent` mit `item` und einem optionalen Filter `potion_contents.potions` für Basistränke. Jede passende Flasche ergibt einen Gegenstand gemäß `output`. Schmiederezepte erfordern `base`, akzeptieren optional `template` und `addition` und ergeben einen Gegenstand gemäß `result`. Transmutationen verwenden getrennte Vanilla-IDs oder Listen für `input` und `material`. Sie übertragen den Komponenten-Patch der Eingabe ohne Überschreibungen auf einen anderen Vanilla-Gegenstand unter `result`. `material_count` legt die Anzahl der Slots auf 1 bis 8 fest (Standard 1). Beim Brauen lässt sich auch `potion_contents.effects` mit `contains`, `count` und `size` filtern. Jede Prüfung ordnet Effekt-IDs optionale Bereiche für `duration` und `amplifier` sowie Wahrheitswerte für `ambient` und `visible` zu. Jede Liste und jede Prüfung akzeptiert 1 bis 32 Einträge. Sind `potions` und `effects` angegeben, müssen beide passen. |

Gibt bei Erfolg 0 zurück.

## advancement_list

Alle advancements som finnes, også de som bare gir oppskrifter.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 518 | 1.31 | server | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_advancement_list(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Ergebnis: `bytes`. En NBT-liste med ID-en til hver av dem, i rekkefølgen serveren har dem.

## advancement_read

Hva en advancement er: hvordan den vises, hvor den er i treet sitt og hva som skal til. `not_found` hvis ingen har denne ID-en.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 519 | 1.31 | server | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_advancement_read(uint64_t ctx, const uint8_t* id_ptr, size_t id_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `id` | `str` | ID-en. Standard navnerom er `minecraft`. |

Ergebnis: `bytes`. En NBT-sammensetning: `id`, `name` slik den står i chatten, `criteria`, en liste med navnene på kriteriene, `requirements`, en liste med lister av dem, der ett fra hver er nok, `parent` hvis den har en, `root` og `children`, som ID-er. En som vises, har også `display` med `title`, `description`, `icon`, `frame` (`task`, `goal` eller `challenge`), `background` hvis den har en, `toast`, `announce`, `hidden`, `x` og `y`.

## recipe_add

Legger til en oppskrift mens serveren kjører. Den er der til `/reload`, en omstart eller `recipe_remove`. `conflict` hvis det finnes en med samme ID, og `bad_argument` hvis det ikke er en oppskrift.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 540 | 1.31 | server | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_recipe_add(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* recipe_ptr, size_t recipe_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `name` | `str` | ID-en til oppskriften, i et hvilket som helst navnerom. |
| `recipe` | `bytes` | En NBT-sammensetning med feltene en oppskrift i en datapakke har. Resultatet er en hel gjenstandsstabel med hvilke som helst komponenter. En ingrediens kan være en sammensetning med `calcite:exact`, en liste med gjenstandsstabler, for bare å ta imot dem. Resultatet av en smioppskrift har også komponentene til gjenstanden den lages av, med mindre `calcite:copies` er usann. En oppskrift for crafting, smiing eller tilberedning med `calcite:by_claim` satt til sann passer bare der en registrering for `recipes` navngir den. |

Gibt bei Erfolg 0 zurück.

## recipe_remove

Tar bort en oppskrift til `/reload` eller en omstart, også en fra en datapakke. `not_found` hvis oppskriften ikke finnes.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 541 | 1.31 | server | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_recipe_remove(uint64_t ctx, const uint8_t* name_ptr, size_t name_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `name` | `str` | ID-en til oppskriften. |

Gibt bei Erfolg 0 zurück.

## recipe_reset

Setter oppskriftene tilbake slik datapakkene har dem, eller tar bort alle.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 542 | 1.31 | server | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_recipe_reset(uint64_t ctx, uint32_t empty);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `empty` | `bool` | Om alle oppskriftene skal bort. |

Gibt bei Erfolg 0 zurück.

## recipe_names

ID-en til hver oppskrift, i rekkefølgen serveren prøver dem.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 543 | 1.31 | server | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_recipe_names(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Ergebnis: `bytes`. En NBT-liste med strenger.

## recipe_read

En oppskrift, slik `recipe_add` tar imot den. `not_found` hvis oppskriften ikke finnes.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 544 | 1.31 | server | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_recipe_read(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `name` | `str` | ID-en til oppskriften. |

Ergebnis: `bytes`. En NBT-sammensetning med feltene til oppskriften.

## recipe_match

Det et håndverksrutenett ville laget, uten å lage det. Den bruker oppskriftene slik de var da kallet begynte. `not_found` hvis det ikke blir noe.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 545 | 1.31 | server | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_recipe_match(uint64_t ctx, int32_t width, int32_t height, const uint8_t* items_ptr, size_t items_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `width` | `i32` | Bredden på rutenettet, 1 til 3. |
| `height` | `i32` | Høyden på rutenettet, 1 til 3. |
| `items` | `bytes` | En NBT-sammensetning med gjenstandsstablene etter plass, talt fra 0 rad for rad. Utelat tomme plasser. |

Ergebnis: `bytes`. En NBT-sammensetning med `recipe`, ID-en til oppskriften, `result`, stabelen den lager, og `remaining`, stablene som blir igjen i rutenettet etter plass, for eksempel tomme bøtter.

## advancement_load

Legger til en advancement mens serveren kjører. Resten av kallet kan lese den og gi den, og klientene får vite det når ticket er over, med varselet hvis den er gitt innen da. `keep` sier om verdenen skal beholde den, i datapakken `bukkit`, slik Paper gjør. En som ikke beholdes, er der til `/reload` eller en omstart. `conflict` hvis det finnes en med samme ID, og `bad_argument` hvis det ikke er en advancement eller, med `keep`, hvis ID-en ikke kan være et filnavn.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 645 | 1.31 | server | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_advancement_load(uint64_t ctx, const uint8_t* id_ptr, size_t id_len, const uint8_t* json_ptr, size_t json_len, uint32_t keep);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `id` | `str` | ID-en. Standard navnerom er `minecraft`. |
| `json` | `str` | Advancementen, slik fila i en datapakke har den. |
| `keep` | `bool` | Om verdenen skal beholde den. |

Gibt bei Erfolg 0 zurück.

## advancement_remove

Tar en advancement ut av det verdenen beholder for `advancement_load`. Som i Paper blir den værende til `/reload` eller en omstart, så en spiller kan fortsatt få den.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 646 | 1.31 | server | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_advancement_remove(uint64_t ctx, const uint8_t* id_ptr, size_t id_len, uint32_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `id` | `str` | ID-en. Standard navnerom er `minecraft`. |

Ergebnis: `bool`. Om verdenen beholdt den.

## brew_mix_add

Legger til en blanding for bryggestativer mens serveren kjører. Den bruker én av ingrediensen og gjør hver flaske den tar til resultatet. Blandinger kommer før oppskrifter, den sist tillagte først. De er ikke i listen over oppskrifter, men `recipe_read` og `recipe_remove` tar ID-ene deres. Den er der til en omstart, `brew_mix_remove` eller en omlasting av pluginene. `conflict` hvis det finnes en blanding eller en oppskrift med samme ID, og `bad_argument` hvis det ikke er en blanding.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 700 | 1.31 | server | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_brew_mix_add(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* mix_ptr, size_t mix_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `name` | `str` | ID-en til blandingen, i et hvilket som helst navnerom. |
| `mix` | `bytes` | En NBT-sammensetning med `input`, det som går i plassene til flaskene, `ingredient` og `result`, en hel gjenstandsstabel med hvilke som helst komponenter. De to første er en ingrediens slik `recipe_add` tar den, eller `calcite:asks` for å bli spurt om hver stabel av hendelsen `brew_mix`. Plassene slipper inn gjenstander og ikke stabler, så med `calcite:asks` sier du hvilke i `input_items` og `ingredient_items`, som også er ingredienser. Uten den andre blir blandingen aldri brygget, med mindre en annen oppskrift tar gjenstanden til ingrediensen. |

Gibt bei Erfolg 0 zurück.

## brew_mix_remove

Tar bort en blanding igjen. `not_found` hvis blandingen ikke finnes.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 701 | 1.31 | server | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_brew_mix_remove(uint64_t ctx, const uint8_t* name_ptr, size_t name_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `name` | `str` | ID-en til blandingen. |

Gibt bei Erfolg 0 zurück.

## brew_mix_reset

Tar bort alle blandinger plugins har lagt til.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 702 | 1.31 | server | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_brew_mix_reset(uint64_t ctx);
```

Gibt bei Erfolg 0 zurück.

## data_pack_file

Legger en fil i pluginens egen datapakke, som lastes etter verdenens pakker og pluginens `data`-mappe. Den kan legge til i alle registre og tagger i alle navnerom, og endre det spillet har. Pakken lages på nytt hver gang pluginen lastes, så gi alle filene hver gang. Mens serveren kjører, kan pluginen bare lastes på nytt hvis den gir de samme filene. `bad_argument` hvis banen eller JSON-en er feil, med grunnen i `last_error`. `denied` uten rettigheten `console` for det som kan kjøre kommandoer: `function`, `structure`, `worldgen`, `trial_spawner` og tagger for funksjoner. Hvis pakken ikke kan leses når serveren starter, slår serveren av pluginen og starter uten den.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 703 | 1.31 | global, nur in der Ladephase | `registries` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_data_pack_file(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, const uint8_t* contents_ptr, size_t contents_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `path` | `str` | Filens bane i pakken, som `data/my_plugin/enchantment/zap.json`. En overlay-mappe kan stå foran `data`, og `pack.mcmeta` er også en fil. |
| `contents` | `bytes` | Innholdet i filen, høyst 16 MiB. |

Gibt bei Erfolg 0 zurück.

## data_pack_read

Leser JSON-filene i en mappe i datapakkene som lastes, før verdenen gjør det: Minecrafts egen pakke, verdenens, og dem fra pluginene som er lastet før denne. Det denne pluginen gir, er ikke der ennå. `bad_argument` hvis det ikke er en mappe en pakke kan ha.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 704 | 1.31 | global, nur in der Ladephase | `registries` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_data_pack_read(uint64_t ctx, const uint8_t* folder_ptr, size_t folder_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `folder` | `str` | Mappen i hvert navnerom, som `tags/item` eller `enchantment`. Mappene i den teller også. |

Ergebnis: `bytes`. En NBT-compound med en liste for hver fils ID: filen slik hver pakke har den, som en byte-array, den laveste pakkens først.
