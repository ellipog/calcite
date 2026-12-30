---
title: Egna register
description: Lägg till en plugins egna block, föremål, recept och andra poster innan världen laddas.
---

# Egna register

Genererad av tools/gen_plugin_abi.calx från plugins/api/v1/calcite_v1.toml. Redigera inte.

Ett insticksprogram registrerar poster när det läses in. Nya ID:n läggs sist i de synkroniserade registren. Se `registry_register` och `recipe_register` för reglerna vid omladdning.

## registry_register

Registrerar en post när pluginen läses in. Världen sparar dess id med namnrymd. Med `reconfigure` kan samma plugin deklarera ett föremål på nytt med kompatibla ändringar av standardvärdena, `swings` eller `breaks_blocks` och behålla handtaget. Om föremålet bygger på ett vanilla-föremål kan du använda `reloadable:1b` för att ersätta definitionen eller `{retired:1b}` för att reservera id:t för sparade staplar.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 97 | 1.0 | global, bara laddningsfasen | `registries` | `custom_registries` | versionstålig |

```c
int32_t calcite_v1_registry_register(uint64_t ctx, uint32_t registry, const uint8_t* name_ptr, size_t name_len, const uint8_t* definition_ptr, size_t definition_len, uint64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `registry` | [`enum:Registry`](types.md#registry) | Registret. |
| `name` | `str` | Postens id, i pluginens namnrymd. |
| `definition` | `bytes` | Posten, som en NBT-compound i den form som registrets datapaketformat eller referensdokumentationen anger. Ett block eller en entitet kan sätta `display` till ett id för en föremålsmodell från pluginens serverade resurspaket; en entitet behöver också en `template`. |

Resultat: [`handle:registry_entry`](README.md#handles). Posten.

## block_states_register

Ger ett eget block dess egenskaper, som skapar dess sammanhängande blocktillstånds-id:n, med varje tillstånds former, ljus och ljud.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 98 | 1.0 | global, bara laddningsfasen | `registries` | `custom_registries` | versionstålig |

```c
int32_t calcite_v1_block_states_register(uint64_t ctx, uint64_t block, const uint8_t* properties_ptr, size_t properties_len, uint32_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `block` | [`handle:registry_entry`](README.md#handles) | Det egna blocket. |
| `properties` | `bytes` | En NBT-compound med egenskaper och inställningar per tillstånd. |

Resultat: `u32`. Blockets första tillstånds-id. Resten följer i mixed-radix-ordning.

## recipe_register

Registrera ett recept vid laddningen. Använd prefixet `minecraft:` med `crafting_shaped`, `crafting_shapeless`, `crafting_transmute`, `smelting`, `blasting`, `smoking`, `campfire_cooking`, `brewing`, `stonecutting`, `smithing_transform` eller `smithing_trim`. Datapaket har företräde. Som standard kräver ändringar en omstart. Med `plugin-reload-registry-policy=reconfigure` ersätts hela receptlistan för denna plugin vid en lyckad omladdning. Utelämnade recept tas bort. Gränserna är 256 recept per plugin och 1024 totalt. För formade, formlösa och transmutationsrecept, sätt `player_only` till true för att hoppa över automatisk tillverkning och färgblandning. Kontrollera spelarens behörigheter i `craft_item`. Standardvärdet är false. För rustningsdekor anger du ett namngivet `pattern` i stället för `result`. Servern hoppar över recept med saknade mönster. Registrera det egna receptet och calcite:example-exemplet med recipe_register efter serialiseraren. Egna recept som läses direkt från datapaket behåller bara typen, så exemplen måste deklareras genom detta API.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 233 | 1.6 | global, bara laddningsfasen | `registries` | `custom_registries` | versionstålig |

```c
int32_t calcite_v1_recipe_register(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* definition_ptr, size_t definition_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `name` | `str` | Recept-id i den här pluginens namnrymd, upp till 256 byte. |
| `definition` | `str` | JSON i datapaketsformat på upp till 8192 byte. Resultat och ingredienser i rutnätet kan använda inbyggda föremål eller vanilla-baserade föremål som den här pluginen redan har registrerat. Från och med 1.107 kan en ruta i rutnätet också vara en föremålstagg, till exempel `#minecraft:planks`. I rutnätet matchar `{item, components}` varje angiven komponent i fullt omfång, inklusive föremålets standardvärden. Sådana recept visas inte i receptboken. Resultat och kontroller i rutnätet stöder namn, beskrivning, föremålsmodeller, egen modelldata, `minecraft:potion_contents` och `minecraft:potion_duration_scale` (flyttal 0–64). En brygd kan kombinera en inbyggd grundbrygd med upp till 32 egna effekter (1–1000000 tickar, förstärkare 0–255). Stationers indata använder vanilla-id:n eller icke-tomma listor med id:n. Tillagning och stenhuggning tar ett `ingredient`. Tillagning kräver `cookingtime` (1–32767 tickar). Valfri `experience` ligger mellan 0 och 32767 och måste vara 0 för lägereldar. Bryggning tar objekten `input` och `reagent` med `item` och ett valfritt `potion_contents.potions`-filter för grundbrygder. Varje matchande flaska ger ett `output`-föremål. Smide kräver `base`, godtar valfria `template` och `addition`, och ger ett `result`-föremål. Transmutation tar skilda vanilla-id:n eller listor för `input` och `material`. Den kopierar indatats komponentpatch till ett annat vanilla-`result` utan åsidosättningar. `material_count` är ett fast antal platser från 1 till 8 (standard 1). Bryggning kan också filtrera `potion_contents.effects` med `contains`, `count` och `size`. Varje test kopplar effekt-id:n till valfria intervall för `duration` och `amplifier`, plus booleska `ambient` och `visible`. Varje lista och test godtar 1 till 32 poster. Både `potions` och `effects` måste matcha om de anges. |

Returnerar 0 vid framgång.

## recipe_stream

Kodar recepten från den aktiva tabellen för modifierade klienter. Den tar med recept från inlästa datapaket och plugindeklarationer som en stödd vanilla-strömkodare kan representera. Egna crafting-serialiserare kan ange ett validerat shaped- eller shapeless-exempel i `calcite:example`. Recept endast för spelare tas med. Ingredienser med komponentvillkor och egna matchare utan exempel utelämnas. Ger `wrong_phase` innan recepten är klara.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 431 | 1.37 | global, region, net, server, live | `modded_clients` | `raw_packets` | protokollbunden |

```c
int32_t calcite_v1_recipe_stream(uint64_t ctx, const uint8_t* serializers_ptr, size_t serializers_len, uint64_t offset, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `serializers` | `str` | Namnrymds-ID:n för de serialiserare som klienten stöder, åtskilda med mellanslag. Högst 32 KiB. |
| `offset` | `u64` | Första byte att läsa. Varje anrop ger högst 1 MiB. Gå fram med antalet mottagna byte tills resultatet är tomt, med övriga argument oförändrade. Läs allt i ett och samma återanrop, eftersom recepten kan ändras mellan två. |

Resultat: `bytes`. Antalet grupper som VarInt. Varje grupp innehåller serialiserarens ID, antalet recept som VarInt och sedan varje recepts ID och data enligt vanillas nätverkskodek.

## recipe_holders_stream

Kodar de aktiva recepten som vanillas recepthållare, inklusive de recepttyper som finns. Egna crafting-serialiserare kan ange ett validerat shaped- eller shapeless-exempel i `calcite:example`. Recept endast för spelare tas med. Ingredienser med komponentvillkor och egna matchare utan exempel utelämnas. Ger `wrong_phase` innan recepten är klara.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 433 | 1.37 | global, region, net, server, live | `modded_clients` | `raw_packets` | protokollbunden |

```c
int32_t calcite_v1_recipe_holders_stream(uint64_t ctx, uint64_t offset, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `offset` | `u64` | Första byte att läsa. Varje anrop ger högst 1 MiB. Gå fram med antalet mottagna byte tills resultatet är tomt, med övriga argument oförändrade. Läs allt i ett och samma återanrop, eftersom recepten kan ändras mellan två. |

Resultat: `bytes`. Antal typer och deras register-ID:n som VarInt, följt av antalet recept som VarInt. Varje recept har sin identifierare, serialiserarens register-ID som VarInt och vanillas kodade receptdata.

## data_pack_file

Lägger till en fil i den här pluginens eget datapaket, `plugin/<id>`, som om pluginen hade den med sig. Använd det för filer som beror på pluginens konfiguration. Den går före en fil som pluginen har med sig på samma sökväg, och ett andra anrop för en sökväg ersätter det första. Filerna gäller bara den här starten, så lägg till dem varje gång pluginen laddas. Bara för en plugin som körs native, som med `data/` i ett paket. En WASM-plugin får `unsupported`. Med `require-trusted-plugins=true` utelämnas de om inte pluginen är betrodd. En plugin som lägger till filer kan inte laddas om medan servern körs. `data_pack_put` skapar i stället ett andra datapaket, och det kan även WASM-plugins använda.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 506 | 1.134 | global, bara laddningsfasen | `registries` | `core` | versionstålig |

```c
int32_t calcite_v1_data_pack_file(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, const uint8_t* contents_ptr, size_t contents_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `path` | `str` | Filens sökväg i paketet, `data/<namespace>/` och mer, till exempel `data/kettle/recipe/infusion.json`, på högst 200 byte. Varje del har bara små bokstäver, siffror, `_`, `-` och `.`, högst 100 av dem, börjar eller slutar inte med `.` och är inte ett namn som Windows öppnar som en enhet, till exempel `con`. Allt annat ger `bad_argument`, liksom en fil där en annan tillagd fil behöver en mapp. |
| `contents` | `bytes` | Filens byte. |

Returnerar 0 vid framgång.

## loot_table_add

Lägger till pooler i en loot-tabell vid laddningen. De slås efter tabellens egna, i den ordning pluginerna laddas, och läggs till på nytt varje gång datapaketen laddas. Ingen pluginkod körs när tabellen slås. Servern loggar ett tillägg som den inte kan använda och laddar tabellen utan det. Som standard kräver ändringar en omstart. Med `plugin-reload-registry-policy=reconfigure` ersätter en omladdning hela listan för denna plugin, och tabellerna följer efter vid nästa `/reload`. Gränserna är 256 tillägg per plugin och 1024 totalt.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 548 | 1.157 | global, bara laddningsfasen | `registries` | `custom_registries` | versionstålig |

```c
int32_t calcite_v1_loot_table_add(uint64_t ctx, const uint8_t* table_ptr, size_t table_len, const uint8_t* definition_ptr, size_t definition_len, uint32_t flags);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `table` | `str` | Tabellens id, till exempel `minecraft:chests/simple_dungeon` eller `minecraft:blocks/stone`, högst 256 byte. |
| `definition` | `str` | Datapaket-JSON på högst 8192 byte: ett objekt som bara innehåller `pools`, en lista med loot-pooler som inte är tom. |
| `flags` | `u32` | `LootAdd`-flaggor. 0 lämnar en tabell från ett av världens datapaket orörd, och `data_packs` lägger till poolerna även där. |

Returnerar 0 vid framgång.

## advancement_list

Listar de framsteg som servern har laddat, efter att alla datapaket har tillämpats. Läs alla sidor i ett anrop, eftersom en omladdning kan ändra listan. Returnerar `bad_argument` för ett felaktigt `after`, `not_found` om det inte längre är laddat och `unsupported` i ett anrop som inte når serverns data. Med `whole_world` ger `advancement_ids` alla på en gång i serveromfånget.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 586 | 1.171 | region, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_advancement_list(uint64_t ctx, const uint8_t* after_ptr, size_t after_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `after` | `str` | Börja med en tom sträng. För nästa sida anger du det senast returnerade id:t. Läsningen fortsätter efter det. |

Resultat: `str`. Fullständiga id:n i serverns ordning, ett per rad, högst 1 024 stycken och 1 MiB. Tomt i slutet av listan.

## advancement_info

Läser ett laddat framsteg, efter att alla datapaket har tillämpats. Ingen fil läses. Returnerar `bad_argument` för ett felaktigt id, `not_found` för ett okänt framsteg, `budget_exceeded` över 1 MiB och `unsupported` i ett anrop som inte når serverns data.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 587 | 1.171 | region, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_advancement_info(uint64_t ctx, const uint8_t* id_ptr, size_t id_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `id` | `str` | Framstegets id. Namnrymden är som standard `minecraft`. |

Resultat: `bytes`. En sammansatt NBT-tagg utan namn. `id`, `parent` och `root` är strängar, `children` och `criteria` är listor med strängar och `requirements` är en lista med sådana listor, där ett kriterium ur varje räcker. `name` är textkomponenten som chatten visar. `display` är en sammansatt tagg med `title`, `description`, `icon`, `frame` (`task`, `goal` eller `challenge`), `background` och byteflaggorna `show_toast`, `announce_to_chat` och `hidden`. `parent` saknas för en rot eller om det överordnade framsteget inte är laddat, `root` om en föregångare inte är laddad, `display` om framsteget aldrig visas och `background` om det inte finns någon. Senare versioner kan lägga till fält.

## advancement_ids

Alla framsteg som finns, även de som bara ger recept, i en enda lista. `advancement_list` ger samma id sida för sida som text, även i ett anrop i en region.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1518 | 1.900 | server | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_advancement_ids(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: `bytes`. En NBT-lista med id:t för vart och ett, i den ordning servern har dem.

## advancement_read

Vad ett framsteg är: hur det visas, var i sitt träd det är och vad som krävs. `not_found` om inget har detta id.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1519 | 1.900 | server | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_advancement_read(uint64_t ctx, const uint8_t* id_ptr, size_t id_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `id` | `str` | Dess id. Namnrymden är som standard `minecraft`. |

Resultat: `bytes`. En NBT-sammansättning: `id`, `name` som det står i chatten, `criteria`, en lista med kriteriernas namn, `requirements`, en lista med listor av dem, där ett ur varje räcker, `parent` om det har ett, `root` och `children`, som id. Ett som visas har också `display` med `title`, `description`, `icon`, `frame` (`task`, `goal` eller `challenge`), `background` om det har en, `toast`, `announce`, `hidden`, `x` och `y`.

## recipe_add

Lägger till ett recept medan servern körs. Det finns kvar till `/reload`, en omstart eller `recipe_remove`. `conflict` om det finns ett med samma ID, och `bad_argument` om det inte är ett recept.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1540 | 1.900 | server | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_recipe_add(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* recipe_ptr, size_t recipe_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `name` | `str` | Receptets ID, i vilken namnrymd som helst. |
| `recipe` | `bytes` | En NBT-sammansättning med fälten ett recept i ett datapaket har. Resultatet är en hel föremålsstapel med vilka komponenter som helst. En ingrediens kan vara en sammansättning med `calcite:exact`, en lista med föremålsstaplar, för att bara ta emot dem. Resultatet av ett smidesrecept har också basens komponenter, om inte `calcite:copies` är falskt. Ett recept för tillverkning, smide eller tillagning med `calcite:by_claim` satt till sant passar bara där ett anspråk på `recipes` namnger det. |

Returnerar 0 vid framgång.

## recipe_remove

Tar bort ett recept till `/reload` eller en omstart, även ett från ett datapaket. `not_found` om receptet inte finns.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1541 | 1.900 | server | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_recipe_remove(uint64_t ctx, const uint8_t* name_ptr, size_t name_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `name` | `str` | Receptets ID. |

Returnerar 0 vid framgång.

## recipe_reset

Återställer recepten så som datapaketen har dem, eller tar bort alla.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1542 | 1.900 | server | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_recipe_reset(uint64_t ctx, uint32_t empty);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `empty` | `bool` | Om alla recept ska tas bort. |

Returnerar 0 vid framgång.

## recipe_names

ID:t för varje recept, i den ordning servern prövar dem.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1543 | 1.900 | server | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_recipe_names(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: `bytes`. En NBT-lista med strängar.

## recipe_read

Ett recept, så som `recipe_add` tar emot det. `not_found` om receptet inte finns.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1544 | 1.900 | server | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_recipe_read(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `name` | `str` | Receptets ID. |

Resultat: `bytes`. En NBT-sammansättning med receptets fält.

## recipe_match

Vad ett tillverkningsrutnät skulle ge, utan att tillverka det. Den använder recepten som de var när anropet började. `not_found` om det inte blir något.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1545 | 1.900 | server | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_recipe_match(uint64_t ctx, int32_t width, int32_t height, const uint8_t* items_ptr, size_t items_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `width` | `i32` | Rutnätets bredd, 1 till 3. |
| `height` | `i32` | Rutnätets höjd, 1 till 3. |
| `items` | `bytes` | En NBT-sammansättning med föremålsstaplarna efter plats, räknat från 0 rad för rad. Utelämna tomma platser. |

Resultat: `bytes`. En NBT-sammansättning med `recipe`, receptets ID, `result`, stapeln det ger, och `remaining`, staplarna som blir kvar i rutnätet efter plats, till exempel tomma hinkar.

## advancement_load

Lägger till ett framsteg medan servern körs. Resten av anropet kan läsa det och ge det, och klienterna får veta det när ticken är slut, med aviseringen om det har getts innan dess. `keep` säger om världen ska behålla det, i datapaketet `bukkit`, som Paper gör. Ett som inte behålls finns till `/reload` eller en omstart. `conflict` om det finns ett med samma id, och `bad_argument` om det inte är ett framsteg eller, med `keep`, om id:t inte kan vara ett filnamn.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1645 | 1.900 | server | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_advancement_load(uint64_t ctx, const uint8_t* id_ptr, size_t id_len, const uint8_t* json_ptr, size_t json_len, uint32_t keep);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `id` | `str` | Dess id. Namnrymden är som standard `minecraft`. |
| `json` | `str` | Framsteget, som filen i ett datapaket har det. |
| `keep` | `bool` | Om världen ska behålla det. |

Returnerar 0 vid framgång.

## advancement_remove

Tar bort ett framsteg ur det som världen behåller för `advancement_load`. Som i Paper finns det kvar till `/reload` eller en omstart, så en spelare kan fortfarande få det.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1646 | 1.900 | server | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_advancement_remove(uint64_t ctx, const uint8_t* id_ptr, size_t id_len, uint32_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `id` | `str` | Dess id. Namnrymden är som standard `minecraft`. |

Resultat: `bool`. Om världen behöll det.

## brew_mix_add

Lägger till en blandning för bryggställ medan servern körs. Den använder en av ingrediensen och gör varje flaska den tar till resultatet. Blandningar kommer före recept, den senast tillagda först. De finns inte i listan över recept, men `recipe_read` och `recipe_remove` tar deras ID:n. Den finns kvar till en omstart, `brew_mix_remove` eller en omladdning av pluginerna. `conflict` om det finns en blandning eller ett recept med samma ID, och `bad_argument` om det inte är en blandning.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1700 | 1.900 | server | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_brew_mix_add(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* mix_ptr, size_t mix_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `name` | `str` | Blandningens ID, i valfri namnrymd. |
| `mix` | `bytes` | En NBT-sammansättning med `input`, det som går i flaskornas platser, `ingredient` och `result`, en hel föremålsstapel med valfria komponenter. De två första är en ingrediens så som `recipe_add` tar den, eller `calcite:asks` för att händelsen `brew_mix` ska fråga om varje stapel. Platserna släpper in föremål och inte staplar, så med `calcite:asks` säger du vilka i `input_items` och `ingredient_items`, som också är ingredienser. Utan den andra bryggs blandningen aldrig, om inte ett annat recept tar ingrediensens föremål. |

Returnerar 0 vid framgång.

## brew_mix_remove

Tar bort en blandning igen. `not_found` om blandningen inte finns.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1701 | 1.900 | server | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_brew_mix_remove(uint64_t ctx, const uint8_t* name_ptr, size_t name_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `name` | `str` | Blandningens ID. |

Returnerar 0 vid framgång.

## brew_mix_reset

Tar bort alla blandningar som plugins har lagt till.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1702 | 1.900 | server | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_brew_mix_reset(uint64_t ctx);
```

Returnerar 0 vid framgång.

## data_pack_put

Lägger en fil i ett andra datapaket för pluginen, `plugin/<id>/made`, som läses in efter världens paket och pluginens mapp `data`. Både native plugins och WASM-plugins kan använda det, till skillnad från `data_pack_file`, som lägger filer i paketet som pluginen har med sig. Det kan lägga till i alla register och taggar i alla namnrymder, och ändra det spelet har. Paketet görs på nytt varje gång pluginen laddas, så ge alla filer varje gång. Medan servern kör kan pluginen bara laddas om ifall den ger samma filer. `bad_argument` om sökvägen eller JSON:en är fel, med orsaken i `last_error`. `denied` utan behörigheten `console` för sådant som kan köra kommandon: `function`, `structure`, `worldgen`, `trial_spawner` och taggar för funktioner. Om paketet inte går att läsa när servern startar stänger servern av pluginen och startar utan den.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1703 | 1.900 | global, bara laddningsfasen | `registries` | `core` | versionstålig |

```c
int32_t calcite_v1_data_pack_put(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, const uint8_t* contents_ptr, size_t contents_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `path` | `str` | Filens sökväg i paketet, till exempel `data/my_plugin/enchantment/zap.json`. En overlay-mapp kan stå före `data`, och `pack.mcmeta` är också en fil. |
| `contents` | `bytes` | Det som står i filen, högst 16 MiB. |

Returnerar 0 vid framgång.

## data_pack_read

Läser JSON-filerna i en mapp i de datapaket som läses in, innan världen gör det: Minecrafts eget paket, världens, och de från pluginer som laddats före den här. Det som den här pluginen ger finns inte där än. `bad_argument` om det inte är en mapp som ett paket kan ha.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1704 | 1.900 | global, bara laddningsfasen | `registries` | `core` | versionstålig |

```c
int32_t calcite_v1_data_pack_read(uint64_t ctx, const uint8_t* folder_ptr, size_t folder_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `folder` | `str` | Mappen i varje namnrymd, till exempel `tags/item` eller `enchantment`. Mapparna i den räknas också. |

Resultat: `bytes`. En NBT-compound med en lista för varje fils ID: filen så som varje paket har den, som en byte-array, det lägsta paketets först.
