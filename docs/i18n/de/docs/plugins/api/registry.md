---
title: Eigene Registrys
description: Eigene Blöcke, Gegenstände, Rezepte und andere Einträge hinzufügen, bevor die Welt geladen wird.
---

# Eigene Registrys

Von tools/gen_plugin_abi.calx aus plugins/api/v1/calcite_v1.toml generiert. Nicht bearbeiten.

Plugins registrieren ihre Einträge beim Laden. Neue IDs stehen am Ende der synchronisierten Register. Die Regeln für das Neuladen findest du unter `registry_register` und `recipe_register`.

## registry_register

Registriert einen Eintrag beim Laden des Plugins. Welten speichern seine ID mit Namensraum. Mit `reconfigure` kann dasselbe Plugin einen Gegenstand mit kompatiblen Änderungen an Standardwerten, `swings` oder `breaks_blocks` erneut deklarieren und das Handle behalten. Basiert der Gegenstand auf einem Vanilla-Gegenstand, ersetzt `reloadable:1b` die Definition. Mit `{retired:1b}` bleibt die ID für gespeicherte Stapel reserviert.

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

Registriert beim Laden ein Rezept. Verwende das Präfix `minecraft:` mit `crafting_shaped`, `crafting_shapeless`, `crafting_transmute`, `smelting`, `blasting`, `smoking`, `campfire_cooking`, `brewing`, `stonecutting`, `smithing_transform` oder `smithing_trim`. Datenpakete haben Vorrang. Standardmäßig erfordern Änderungen einen Neustart. Mit `plugin-reload-registry-policy=reconfigure` ersetzt ein erfolgreiches Neuladen die gesamte Rezeptliste dieses Plugins. Nicht mehr aufgeführte Rezepte entfallen. Zulässig sind 256 Rezepte pro Plugin und 1024 insgesamt. Setze bei formgebundenen, formlosen und Transmutationsrezepten `player_only` auf true, um automatisches Herstellen und das Mischen von Farbstoffen zu überspringen. Prüfe die Spielerberechtigungen in `craft_item`. Der Standardwert ist false. Gib für eine Rüstungsverzierung ein benanntes Muster unter `pattern` statt `result` an. Der Server überspringt Rezepte mit fehlenden Mustern. Registriere das eigene Rezept mit seinem Beispiel `calcite:example` über `recipe_register` nach dem Serializer. Von Rezepten mit eigenem Serializer aus Datenpaketen bleibt nur der Typ erhalten, deshalb musst du Beispiele über diese API angeben.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 233 | 1.6 | global, nur in der Ladephase | `registries` | `custom_registries` | versionsunabhängig |

```c
int32_t calcite_v1_recipe_register(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* definition_ptr, size_t definition_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `name` | `str` | Rezept-ID im Namensraum dieses Plugins, höchstens 256 Bytes. |
| `definition` | `str` | JSON im Datenpaketformat mit bis zu 8192 Bytes. Ergebnisse und Zutaten im Herstellungsraster können eingebaute Gegenstände oder bereits von diesem Plugin registrierte Gegenstände auf Vanilla-Basis sein. Ab 1.107 kann ein Feld im Raster auch ein einzelnes Gegenstands-Tag sein, etwa `#minecraft:planks`. Im Raster prüft `{item, components}` jede aufgeführte Komponente vollständig, einschließlich der Standardwerte des Gegenstands. Diese Rezepte erscheinen nicht im Rezeptbuch. Ergebnisse und Rasterprüfungen unterstützen Namen, Beschreibungen, Gegenstandsmodelle, benutzerdefinierte Modelldaten, `minecraft:potion_contents` und `minecraft:potion_duration_scale` (Float, 0–64). Ein Trank kann eine eingebaute Basis mit bis zu 32 eigenen Effekten kombinieren (1–1000000 Ticks, Verstärker 0–255). Stationen akzeptieren als Eingaben Vanilla-IDs oder nicht leere ID-Listen. Koch- und Steinsägerezepte verwenden jeweils ein `ingredient`. Kochen erfordert `cookingtime` (1–32767 Ticks). Der optionale Wert `experience` liegt zwischen 0 und 32767 und muss für Lagerfeuer 0 sein. Braurezepte verwenden die Objekte `input` und `reagent` mit `item` und einem optionalen Filter `potion_contents.potions` für Basistränke. Jede passende Flasche ergibt einen Gegenstand gemäß `output`. Schmiederezepte erfordern `base`, akzeptieren optional `template` und `addition` und ergeben einen Gegenstand gemäß `result`. Transmutationen verwenden getrennte Vanilla-IDs oder Listen für `input` und `material`. Sie übertragen den Komponenten-Patch der Eingabe ohne Überschreibungen auf einen anderen Vanilla-Gegenstand unter `result`. `material_count` legt die Anzahl der Slots auf 1 bis 8 fest (Standard 1). Beim Brauen lässt sich auch `potion_contents.effects` mit `contains`, `count` und `size` filtern. Jede Prüfung ordnet Effekt-IDs optionale Bereiche für `duration` und `amplifier` sowie Wahrheitswerte für `ambient` und `visible` zu. Jede Liste und jede Prüfung akzeptiert 1 bis 32 Einträge. Sind `potions` und `effects` angegeben, müssen beide passen. |

Gibt bei Erfolg 0 zurück.

## recipe_stream

Kodiert die aktiven Rezepte für Clients mit Mods. Enthalten sind Rezepte aus geladenen Datenpaketen und Plugin-Deklarationen, die ein unterstützter Vanilla-Stream-Codec abbilden kann, auch solche mit `player_only`. Eigene Crafting-Serializer können in `calcite:example` ein geprüftes geformtes oder formloses Beispiel angeben. Zutaten mit Komponentenbedingungen und eigene Matcher ohne Beispiel fehlen. Bevor die Rezepte bereit sind, folgt `wrong_phase`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 431 | 1.37 | global, region, net, server, live | `modded_clients` | `raw_packets` | protokollgebunden |

```c
int32_t calcite_v1_recipe_stream(uint64_t ctx, const uint8_t* serializers_ptr, size_t serializers_len, uint64_t offset, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `serializers` | `str` | Die IDs der Serializer, die der Client unterstützt, mit Namensraum und durch Leerzeichen getrennt. Höchstens 32 KiB. |
| `offset` | `u64` | Das erste zu lesende Byte. Jeder Aufruf liefert höchstens 1 MiB. Erhöhe den Wert um die Länge des Ergebnisses, bis es leer ist, und lass die anderen Argumente gleich. Lies alles in einem einzigen Aufruf deines Handlers, da sich die Rezepte dazwischen ändern können. |

Ergebnis: `bytes`. Die Anzahl der Gruppen als VarInt. Jede Gruppe enthält die ID eines Serializers und die Anzahl der Rezepte als VarInt, danach für jedes Rezept seine ID und die Daten des Vanilla-Stream-Codecs.

## recipe_holders_stream

Kodiert die aktiven Rezepte als Vanilla-Rezepteinträge, mit den vorhandenen Rezepttypen. Eigene Crafting-Serializer können in `calcite:example` ein geprüftes geformtes oder formloses Beispiel angeben. Rezepte mit `player_only` sind enthalten. Zutaten mit Komponentenbedingungen und eigene Matcher ohne Beispiel fehlen. Bevor die Rezepte bereit sind, folgt `wrong_phase`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 433 | 1.37 | global, region, net, server, live | `modded_clients` | `raw_packets` | protokollgebunden |

```c
int32_t calcite_v1_recipe_holders_stream(uint64_t ctx, uint64_t offset, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `offset` | `u64` | Das erste zu lesende Byte. Jeder Aufruf liefert höchstens 1 MiB. Erhöhe den Wert um die Länge des Ergebnisses, bis es leer ist, und lass die anderen Argumente gleich. Lies alles in einem einzigen Aufruf deines Handlers, da sich die Rezepte dazwischen ändern können. |

Ergebnis: `bytes`. Die Anzahl der Rezepttypen als VarInt und ihre Registry-IDs als VarInt, danach die Anzahl der Rezepte als VarInt. Jedes Rezept besteht aus seiner ID, der Registry-ID des Serializers als VarInt und den Daten des Vanilla-Stream-Codecs.

## data_pack_file

Fügt dem eigenen Datenpaket dieses Plugins, `plugin/<id>`, eine Datei hinzu, als hätte das Plugin sie mitgeliefert. Gedacht für Dateien, die von der Konfiguration des Plugins abhängen. Sie hat Vorrang vor einer mitgelieferten Datei unter demselben Pfad, und ein zweiter Aufruf für einen Pfad ersetzt den ersten. Die Dateien gelten nur für diesen Start, füge sie also bei jedem Laden des Plugins hinzu. Nur für nativ laufende Plugins, wie beim `data/` eines Bundles. Ein WASM-Plugin erhält `unsupported`. Mit `require-trusted-plugins=true` werden sie ausgelassen, außer das Plugin ist vertrauenswürdig. Ein Plugin, das Dateien hinzufügt, lässt sich nicht im laufenden Betrieb neu laden. `data_pack_put` erstellt stattdessen ein zweites Paket, auch für WASM-Plugins.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 506 | 1.134 | global, nur in der Ladephase | `registries` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_data_pack_file(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, const uint8_t* contents_ptr, size_t contents_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `path` | `str` | Der Pfad der Datei im Paket, `data/<namespace>/` und mehr, etwa `data/kettle/recipe/infusion.json`, bis zu 200 Bytes. Jeder Teil enthält nur Kleinbuchstaben, Ziffern, `_`, `-` und `.`, höchstens 100 davon, beginnt und endet nicht mit `.` und ist kein Name, den Windows als Gerät öffnet, etwa `con`. Alles andere gibt `bad_argument` zurück, ebenso eine Datei, wo eine andere hinzugefügte einen Ordner braucht. |
| `contents` | `bytes` | Die Bytes der Datei. |

Gibt bei Erfolg 0 zurück.

## loot_table_add

Fügt einer Beutetabelle beim Laden Pools hinzu. Sie werden nach denen der Tabelle ausgewertet, in der Ladereihenfolge der Plugins, und bei jedem Laden der Datenpakete erneut eingefügt. Beim Auswerten der Tabelle läuft kein Plugin-Code. Der Server protokolliert eine Ergänzung, die er nicht verwenden kann, und lädt die Tabelle ohne sie. Standardmäßig erfordern Änderungen einen Neustart. Mit `plugin-reload-registry-policy=reconfigure` ersetzt ein Neuladen die gesamte Liste dieses Plugins, und die Tabellen folgen beim nächsten `/reload`. Zulässig sind 256 Ergänzungen pro Plugin und 1024 insgesamt.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 548 | 1.157 | global, nur in der Ladephase | `registries` | `custom_registries` | versionsunabhängig |

```c
int32_t calcite_v1_loot_table_add(uint64_t ctx, const uint8_t* table_ptr, size_t table_len, const uint8_t* definition_ptr, size_t definition_len, uint32_t flags);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `table` | `str` | Die ID der Tabelle, etwa `minecraft:chests/simple_dungeon` oder `minecraft:blocks/stone`, bis 256 Byte. |
| `definition` | `str` | Datenpaket-JSON bis 8192 Byte: ein Objekt, das nur `pools` enthält, eine nicht leere Liste von Beutepools. |
| `flags` | `u32` | `LootAdd`-Flags. Bei 0 bleibt eine Tabelle aus einem Datenpaket der Welt unverändert, mit `data_packs` wird sie auch dort ergänzt. |

Gibt bei Erfolg 0 zurück.

## advancement_list

Listet die geladenen Fortschritte des Servers auf, nachdem alle Datenpakete angewendet wurden. Lies alle Seiten in einem Aufruf, denn ein Neuladen kann die Liste ändern. Gibt `bad_argument` bei einem ungültig formatierten `after` zurück, `not_found`, wenn es nicht mehr geladen ist, und `unsupported` in einem Aufruf ohne Zugriff auf die Daten des Servers. Mit `whole_world` liefert `advancement_ids` im Server-Scope alle auf einmal.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 586 | 1.171 | region, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_advancement_list(uint64_t ctx, const uint8_t* after_ptr, size_t after_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `after` | `str` | Beginne mit einer leeren Zeichenkette. Übergib für die nächste Seite die zuletzt zurückgegebene ID. Sie selbst wird dabei ausgelassen. |

Ergebnis: `str`. Vollständige IDs in der Reihenfolge des Servers, eine pro Zeile, höchstens 1.024 IDs und 1 MiB. Leer am Ende der Liste.

## advancement_info

Liest einen geladenen Fortschritt, nachdem alle Datenpakete angewendet wurden. Dabei wird nie eine Datei gelesen. Gibt `bad_argument` bei einer ungültig formatierten ID zurück, `not_found` bei einem unbekannten Fortschritt, `budget_exceeded` bei mehr als 1 MiB und `unsupported` in einem Aufruf ohne Zugriff auf die Daten des Servers.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 587 | 1.171 | region, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_advancement_info(uint64_t ctx, const uint8_t* id_ptr, size_t id_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `id` | `str` | Die ID des Fortschritts. Der Standardnamensraum ist `minecraft`. |

Ergebnis: `bytes`. Ein unbenannter NBT-Verbund. `id`, `parent` und `root` sind Zeichenketten, `children` und `criteria` Listen von Zeichenketten und `requirements` eine Liste solcher Listen, aus denen jeweils ein Kriterium genügt. `name` ist die Textkomponente, die der Chat zeigt. `display` ist ein Verbund mit `title`, `description`, `icon`, `frame` (`task`, `goal` oder `challenge`), `background` und den Byte-Flags `show_toast`, `announce_to_chat` und `hidden`. `parent` fehlt bei einer Wurzel oder wenn der übergeordnete Fortschritt nicht geladen ist, `root`, wenn ein Vorfahre nicht geladen ist, `display`, wenn der Fortschritt nie angezeigt wird, und `background`, wenn es keinen gibt. Spätere Versionen können Felder hinzufügen.

## advancement_ids

Alle vorhandenen Fortschritte, auch solche, die nur Rezepte geben, in einer Liste. `advancement_list` liefert dieselben IDs seitenweise als Text, auch in einem Aufruf in einer Region.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1518 | 1.900 | server | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_advancement_ids(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Ergebnis: `bytes`. Eine NBT-Liste mit der ID jedes Fortschritts, in der Reihenfolge des Servers.

## advancement_read

Was ein Fortschritt ist: wie er angezeigt wird, wo er in seinem Baum steht und was er verlangt. `not_found`, wenn es keinen mit dieser ID gibt.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1519 | 1.900 | server | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_advancement_read(uint64_t ctx, const uint8_t* id_ptr, size_t id_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `id` | `str` | Seine ID. Ohne Angabe gilt der Namensraum `minecraft`. |

Ergebnis: `bytes`. Ein NBT-Compound: `id`, `name`, wie der Chat ihn zeigt, `criteria`, eine Liste ihrer Namen, `requirements`, eine Liste von Listen davon, von denen je eines genügt, `parent`, falls vorhanden, `root` und `children` als IDs. Ein sichtbarer Fortschritt hat außerdem `display` mit `title`, `description`, `icon`, `frame` (`task`, `goal` oder `challenge`), `background`, falls vorhanden, `toast`, `announce`, `hidden`, `x` und `y`.

## recipe_add

Fügt im laufenden Betrieb ein Rezept hinzu. Es bleibt bis zu `/reload`, einem Neustart oder `recipe_remove`. `conflict`, wenn es eines mit dieser ID gibt, und `bad_argument`, wenn es kein Rezept ist.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1540 | 1.900 | server | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_recipe_add(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* recipe_ptr, size_t recipe_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `name` | `str` | Die ID des Rezepts, in einem beliebigen Namensraum. |
| `recipe` | `bytes` | Ein NBT-Compound mit den Feldern eines Rezepts aus einem Datenpaket. Das Ergebnis ist ein ganzer Gegenstandsstapel mit beliebigen Komponenten. Eine Zutat kann ein Compound mit `calcite:exact` sein, einer Liste von Gegenstandsstapeln, um nur diese anzunehmen. Das Ergebnis eines Schmiederezepts übernimmt auch die Komponenten seiner Basis, außer `calcite:copies` ist false. |

Gibt bei Erfolg 0 zurück.

## recipe_remove

Nimmt ein Rezept bis zu `/reload` oder einem Neustart weg, auch das eines Datenpakets. `not_found`, wenn es das Rezept nicht gibt.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1541 | 1.900 | server | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_recipe_remove(uint64_t ctx, const uint8_t* name_ptr, size_t name_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `name` | `str` | Die ID des Rezepts. |

Gibt bei Erfolg 0 zurück.

## recipe_reset

Stellt die Rezepte so wieder her, wie die Datenpakete sie haben, oder nimmt alle weg.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1542 | 1.900 | server | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_recipe_reset(uint64_t ctx, uint32_t empty);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `empty` | `bool` | Ob alle Rezepte weggenommen werden. |

Gibt bei Erfolg 0 zurück.

## recipe_names

Die ID jedes Rezepts, in der Reihenfolge, in der der Server sie abgleicht.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1543 | 1.900 | server | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_recipe_names(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Ergebnis: `bytes`. Eine NBT-Liste von Strings.

## recipe_read

Ein Rezept, wie `recipe_add` es annimmt. `not_found`, wenn es das Rezept nicht gibt.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1544 | 1.900 | server | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_recipe_read(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `name` | `str` | Die ID des Rezepts. |

Ergebnis: `bytes`. Ein NBT-Compound mit den Feldern des Rezepts.

## recipe_match

Was ein Herstellungsraster ergäbe, ohne es herzustellen. Es gelten die Rezepte vom Beginn des Aufrufs. `not_found`, wenn es nichts ergibt.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1545 | 1.900 | server | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_recipe_match(uint64_t ctx, int32_t width, int32_t height, const uint8_t* items_ptr, size_t items_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `width` | `i32` | Die Breite des Rasters, 1 bis 3. |
| `height` | `i32` | Die Höhe des Rasters, 1 bis 3. |
| `items` | `bytes` | Ein NBT-Compound mit den Gegenstandsstapeln nach Slot, ab 0 Zeile für Zeile gezählt. Lass leere Slots weg. |

Ergebnis: `bytes`. Ein NBT-Compound mit `recipe`, der ID, `result`, dem hergestellten Gegenstandsstapel, und `remaining`, den im Raster verbleibenden Stapeln nach Slot, etwa leeren Eimern.

## advancement_load

Fügt im laufenden Betrieb einen Fortschritt hinzu. Der Rest des Aufrufs kann ihn lesen und vergeben. Clients erfahren davon am Ende des Ticks, mit Einblendung, wenn er bis dahin vergeben ist. `keep` legt fest, ob die Welt ihn behält, wie bei Paper in ihrem Datenpaket `bukkit`. Wird er nicht behalten, gibt es ihn bis zu `/reload` oder einem Neustart. Liefert `conflict`, wenn es die ID schon gibt, und `bad_argument`, wenn es kein Fortschritt ist oder die ID mit `keep` kein Dateiname sein kann.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1645 | 1.900 | server | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_advancement_load(uint64_t ctx, const uint8_t* id_ptr, size_t id_len, const uint8_t* json_ptr, size_t json_len, uint32_t keep);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `id` | `str` | Seine ID. Ohne Angabe gilt der Namensraum `minecraft`. |
| `json` | `str` | Der Fortschritt, wie er in der Datei eines Datenpakets steht. |
| `keep` | `bool` | Ob die Welt ihn behält. |

Gibt bei Erfolg 0 zurück.

## advancement_remove

Entfernt einen Fortschritt aus dem, was die Welt für `advancement_load` behält. Wie bei Paper bleibt er bis zu `/reload` oder einem Neustart und kann bis dahin noch vergeben werden.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1646 | 1.900 | server | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_advancement_remove(uint64_t ctx, const uint8_t* id_ptr, size_t id_len, uint32_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `id` | `str` | Seine ID. Ohne Angabe gilt der Namensraum `minecraft`. |

Ergebnis: `bool`. Ob die Welt ihn behalten hatte.

## brew_mix_add

Fügt im laufenden Betrieb eine Mischung für Braustände hinzu. Sie verbraucht eine Zutat und macht aus jeder angenommenen Flasche das Ergebnis. Mischungen gehen Rezepten vor, die zuletzt hinzugefügte zuerst. Sie stehen nicht in der Rezeptliste, aber `recipe_read` und `recipe_remove` nehmen ihre IDs an. Sie bleibt bis zu einem Neustart, `brew_mix_remove` oder dem Neuladen der Plugins. `conflict`, wenn es eine Mischung oder ein Rezept mit ihrer ID gibt, und `bad_argument`, wenn es keine Mischung ist.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1700 | 1.900 | server | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_brew_mix_add(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* mix_ptr, size_t mix_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `name` | `str` | Die ID der Mischung, in einem beliebigen Namensraum. |
| `mix` | `bytes` | Ein NBT-Compound mit `input`, dem Inhalt der Flaschenslots, `ingredient` und `result`, einem ganzen Gegenstandsstapel mit beliebigen Komponenten. Die ersten beiden sind eine Zutat wie bei `recipe_add` oder `calcite:asks`, um zu jedem Stapel per `brew_mix` gefragt zu werden. Die Slots lassen Gegenstandstypen zu, nicht Stapel. Nenne bei `calcite:asks` also in `input_items` und `ingredient_items`, welche, jeweils ebenfalls als Zutat. Ohne das zweite braut eine Mischung nie, es sei denn, ein anderes Rezept nimmt den Gegenstand der Zutat an. |

Gibt bei Erfolg 0 zurück.

## brew_mix_remove

Entfernt eine Mischung wieder. `not_found`, wenn es keine solche gibt.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1701 | 1.900 | server | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_brew_mix_remove(uint64_t ctx, const uint8_t* name_ptr, size_t name_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `name` | `str` | Die ID der zu entfernenden Mischung. |

Gibt bei Erfolg 0 zurück.

## brew_mix_reset

Entfernt alle von Plugins hinzugefügten Mischungen.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1702 | 1.900 | server | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_brew_mix_reset(uint64_t ctx);
```

Gibt bei Erfolg 0 zurück.

## data_pack_put

Legt eine Datei in ein zweites Datenpaket des Plugins, `plugin/<id>/made`, das nach den Paketen der Welt und dem Ordner `data` des Plugins geladen wird. Native Plugins und WASM-Plugins können es verwenden, anders als `data_pack_file`, das das mitgelieferte Paket des Plugins ergänzt. Das Paket kann jedes Register und jeden Tag in jedem Namensraum ergänzen und ändern, was das Spiel hat. Das Paket entsteht bei jedem Laden des Plugins neu. Gib also jedes Mal alle Dateien an. Im laufenden Betrieb lässt sich das Plugin nur neu laden, wenn es dieselben Dateien angibt. `bad_argument` bei falschem Pfad oder JSON, mit dem Grund in `last_error`. `denied` ohne die Berechtigung `console` für alles, was Befehle ausführen kann: `function`, `structure`, `worldgen`, `trial_spawner` und die Tags von Funktionen. Lässt sich das Paket beim Serverstart nicht lesen, deaktiviert der Server das Plugin und startet ohne es.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1703 | 1.900 | global, nur in der Ladephase | `registries` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_data_pack_put(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, const uint8_t* contents_ptr, size_t contents_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `path` | `str` | Der Pfad der Datei im Paket, etwa `data/my_plugin/enchantment/zap.json`. Vor `data` kann der Ordner eines Overlays stehen, und auch `pack.mcmeta` ist eine Datei. |
| `contents` | `bytes` | Der Inhalt der Datei, höchstens 16 MiB. |

Gibt bei Erfolg 0 zurück.

## data_pack_read

Liest vor dem Laden der Welt die JSON-Dateien in einem Ordner der geladenen Datenpakete: des Pakets von Minecraft, der Pakete der Welt und der Pakete zuvor geladener Plugins. Was dieses Plugin angibt, ist noch nicht dabei. `bad_argument`, wenn es kein Ordner ist, den ein Paket haben kann.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1704 | 1.900 | global, nur in der Ladephase | `registries` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_data_pack_read(uint64_t ctx, const uint8_t* folder_ptr, size_t folder_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `folder` | `str` | Der Ordner in jedem Namensraum, etwa `tags/item` oder `enchantment`. Unterordner zählen mit. |

Ergebnis: `bytes`. Ein NBT-Compound mit einer Liste für die ID jeder Datei: die Datei, wie jedes Paket sie hat, als Byte-Array, die des untersten Pakets zuerst.
