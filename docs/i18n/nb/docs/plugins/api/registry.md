---
title: Egendefinerte registre
description: Legg til pluginens egne blokker, items, oppskrifter og andre oppføringer før verdenen lastes.
---

# Egendefinerte registre

Generert av tools/gen_plugin_abi.calx fra plugins/api/v1/calcite_v1.toml. Ikke rediger filen for hånd.

En plugin registrerer oppføringer når den lastes inn. Nye ID-er legges til sist i de synkroniserte registrene. Se `registry_register` og `recipe_register` for reglene ved ny innlasting.

## registry_register

Registrerer en oppføring når pluginen lastes inn. Verdenen lagrer ID-en med navnerom. Med `reconfigure` kan samme plugin deklarere et item på nytt med kompatible endringer i standardverdiene, `swings` eller `breaks_blocks` og beholde handlet. For et item med et vanilla-item som grunnlag kan du bruke `reloadable:1b` for å erstatte definisjonen eller `{retired:1b}` for å reservere ID-en for lagrede stabler.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 97 | 1.0 | global, bare i innlastingsfasen | `registries` | `custom_registries` | versjonsuavhengig |

```c
int32_t calcite_v1_registry_register(uint64_t ctx, uint32_t registry, const uint8_t* name_ptr, size_t name_len, const uint8_t* definition_ptr, size_t definition_len, uint64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `registry` | [`enum:Registry`](types.md#registry) | Registeret. |
| `name` | `str` | Oppføringens ID i pluginens navnerom. |
| `definition` | `bytes` | Oppføringen som en NBT-compound i formatet som er angitt i registerets datapack-format eller i referansedokumentasjonen. For en blokk eller entitet kan du sette `display` til en itemmodell-ID fra en resource pack pluginen leverer. En entitet trenger også en `template`. |

Resultat: [`handle:registry_entry`](README.md#handles). Oppføringen.

## block_states_register

Gir en egendefinert blokk egenskapene som bestemmer sammenhengende ID-er for blokktilstandene, med former, lys og lyder for hver tilstand.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 98 | 1.0 | global, bare i innlastingsfasen | `registries` | `custom_registries` | versjonsuavhengig |

```c
int32_t calcite_v1_block_states_register(uint64_t ctx, uint64_t block, const uint8_t* properties_ptr, size_t properties_len, uint32_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `block` | [`handle:registry_entry`](README.md#handles) | Den egendefinerte blokken. |
| `properties` | `bytes` | En NBT-compound med egenskaper og innstillinger for hver tilstand. |

Resultat: `u32`. Blokkens første tilstands-ID. Resten følger i rekkefølge etter et tallsystem med blandet grunntall.

## recipe_register

Registrer en oppskrift ved lasting. Bruk prefikset `minecraft:` med `crafting_shaped`, `crafting_shapeless`, `crafting_transmute`, `smelting`, `blasting`, `smoking`, `campfire_cooking`, `brewing`, `stonecutting`, `smithing_transform` eller `smithing_trim`. Datapacks har forrang. Som standard krever endringer omstart. Med `plugin-reload-registry-policy=reconfigure` erstattes hele oppskriftslisten til denne pluginen når den lastes inn på nytt uten feil. Oppskrifter som utelates, fjernes. Grensen er 256 oppskrifter per plugin og 1024 totalt. Sett `player_only` til true for formede, formløse og transmutasjonsoppskrifter for å utelate dem fra automatisk produksjon og blanding av fargestoffer. Kontroller spillerens tillatelser i `craft_item`. Standardverdien er false. For rustningsdekor angir du en navngitt `pattern` i stedet for `result`. Serveren hopper over oppskrifter som mangler et tilgjengelig mønster. Registrer den egne oppskriften og calcite:example-eksemplet med recipe_register etter serialisereren. Egne oppskrifter lest direkte fra datapakker beholder bare typen, så eksemplene må erklæres gjennom dette API-et.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 233 | 1.6 | global, bare i innlastingsfasen | `registries` | `custom_registries` | versjonsuavhengig |

```c
int32_t calcite_v1_recipe_register(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* definition_ptr, size_t definition_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `name` | `str` | Oppskrifts-ID i navnerommet til denne pluginen, opptil 256 byte. |
| `definition` | `str` | JSON i datapack-format, opptil 8192 byte. Resultater og ingredienser i rutenettet kan bruke innebygde items eller varianter som pluginen allerede har registrert med et innebygd item som grunnlag. Fra og med 1.107 kan et felt i rutenettet også være én gjenstandstagg, for eksempel `#minecraft:planks`. I rutenettet krever `{item, components}` nøyaktig samsvar for hver angitt komponent, også når itemets standardverdi gjelder. Slike oppskrifter vises ikke i oppskriftsboken. Resultater og kontroller i rutenettet støtter navn, beskrivelse, item-modell, egendefinerte modelldata, `minecraft:potion_contents` og `minecraft:potion_duration_scale` (flyttall 0–64). En eliksir kan kombinere en innebygd grunneliksir og opptil 32 egendefinerte effekter (1–1000000 tick, forsterker 0–255). Stasjoner tar innebygde ID-er eller ikke-tomme lister med slike ID-er. Varmebehandling og steinhogging bruker ett `ingredient`. Varmebehandling krever `cookingtime` (1–32767 tick). Valgfri `experience` kan være 0–32767, men må være 0 for leirbål. Ved brygging er `input` og `reagent` objekter med `item` og et valgfritt filter for grunneliksirer i `potion_contents.potions`. `output` gir ett item per flaske som passer. Smiing krever `base`, tillater `template` og `addition` som valgfrie felt og gir ett item i `result`. Transmutasjon bruker separate vanlige ID-er eller lister uten overlapp for `input` og `material`. Endringene i komponentene til inngangselementet kopieres til ett annet vanlig `result` uten overstyringer. `material_count` angir et fast antall plasser fra 1 til 8, som standard 1. For brygging kan du også filtrere `potion_contents.effects` med `contains`, `count` og `size`. Hver test knytter effekt-ID-er til valgfrie intervaller for `duration` og `amplifier` og boolske `ambient` og `visible`. Hver liste og test godtar 1 til 32 oppføringer. Angir du både `potions` og `effects`, må begge stemme. |

Returnerer 0 når kallet lykkes.

## recipe_stream

Koder oppskriftene i den aktive tabellen for moddede klienter. Den tar med oppskrifter fra innlastede datapakker og pluginerklæringer som en støttet vanilla strømkodek kan representere. Egne crafting-serialiserere kan oppgi et validert shaped- eller shapeless-eksempel i `calcite:example`. Oppskrifter kun for spillere tas med. Ingredienser med komponentkrav og egne matchere uten eksempel utelates. Gir `wrong_phase` før oppskriftene er klare.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 431 | 1.37 | global, region, net, server, live | `modded_clients` | `raw_packets` | bundet til protokollversjonen |

```c
int32_t calcite_v1_recipe_stream(uint64_t ctx, const uint8_t* serializers_ptr, size_t serializers_len, uint64_t offset, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `serializers` | `str` | Navneroms-ID-er til serializerne klienten støtter, atskilt med mellomrom. Høyst 32 KiB. |
| `offset` | `u64` | Første byte som leses. Hvert kall gir opptil 1 MiB. Gå frem med antall mottatte byte til resultatet er tomt, med de samme øvrige argumentene. Les alt i ett og samme tilbakekall, siden oppskriftene kan endre seg mellom to. |

Resultat: `bytes`. Antall grupper som VarInt. Hver gruppe har en serializer-ID, antall oppskrifter som VarInt og deretter hver oppskrifts ID og vanilla-nettverkskodekens data.

## recipe_holders_stream

Koder de aktive oppskriftene som vanillas oppskriftsholdere, inkludert oppskriftstypene som finnes. Egne crafting-serialiserere kan oppgi et validert shaped- eller shapeless-eksempel i `calcite:example`. Oppskrifter kun for spillere tas med. Ingredienser med komponentkrav og egne matchere uten eksempel utelates. Gir `wrong_phase` før oppskriftene er klare.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 433 | 1.37 | global, region, net, server, live | `modded_clients` | `raw_packets` | bundet til protokollversjonen |

```c
int32_t calcite_v1_recipe_holders_stream(uint64_t ctx, uint64_t offset, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `offset` | `u64` | Første byte som leses. Hvert kall gir opptil 1 MiB. Gå frem med antall mottatte byte til resultatet er tomt, med de samme øvrige argumentene. Les alt i ett og samme tilbakekall, siden oppskriftene kan endre seg mellom to. |

Resultat: `bytes`. Antall typer og type-ID-er som VarInt, så antall oppskrifter som VarInt. Hver oppskrift har identifikator, serializerens register-ID som VarInt og data etter vanillas kodek.

## data_pack_file

Legger til en fil i denne pluginens egen datapack, `plugin/<id>`, som om pluginen hadde den med seg. Bruk den til filer som avhenger av pluginens konfigurasjon. Den går foran en fil pluginen har med seg på samme sti, og et nytt kall for en sti erstatter det første. Filene gjelder bare denne oppstarten, så legg dem til hver gang pluginen lastes. Bare for en plugin som kjører native, som med `data/` i en pakke. En WASM-plugin får `unsupported`. Med `require-trusted-plugins=true` utelates de med mindre pluginen er klarert. En plugin som legger til filer, kan ikke lastes på nytt mens serveren kjører. `data_pack_put` lager i stedet en datapakke nummer to, og den kan WASM-plugins også bruke.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 506 | 1.134 | global, bare i innlastingsfasen | `registries` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_data_pack_file(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, const uint8_t* contents_ptr, size_t contents_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `path` | `str` | Filens sti i pakken, `data/<namespace>/` og mer, for eksempel `data/kettle/recipe/infusion.json`, på opptil 200 byte. Hver del har bare små bokstaver, sifre, `_`, `-` og `.`, høyst 100 av dem, starter eller slutter ikke med `.` og er ikke et navn Windows åpner som en enhet, for eksempel `con`. Alt annet gir `bad_argument`, og det gjør også en fil der en annen fil du har lagt til, trenger en mappe. |
| `contents` | `bytes` | Filens byte. |

Returnerer 0 når kallet lykkes.

## loot_table_add

Legger puljer til en loot-tabell ved lasting. De trekkes etter tabellens egne, i rekkefølgen pluginene lastes inn, og legges til på nytt hver gang datapakkene lastes. Ingen pluginkode kjøres når tabellen trekkes. Serveren logger et tillegg den ikke kan bruke, og laster tabellen uten det. Som standard krever endringer omstart. Med `plugin-reload-registry-policy=reconfigure` erstatter en ny innlasting hele listen til denne pluginen, og tabellene følger etter ved neste `/reload`. Grensen er 256 tillegg per plugin og 1024 totalt.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 548 | 1.157 | global, bare i innlastingsfasen | `registries` | `custom_registries` | versjonsuavhengig |

```c
int32_t calcite_v1_loot_table_add(uint64_t ctx, const uint8_t* table_ptr, size_t table_len, const uint8_t* definition_ptr, size_t definition_len, uint32_t flags);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `table` | `str` | ID-en til tabellen, for eksempel `minecraft:chests/simple_dungeon` eller `minecraft:blocks/stone`, opptil 256 byte. |
| `definition` | `str` | Datapakke-JSON på opptil 8192 byte: et objekt som bare inneholder `pools`, en ikke-tom liste med loot-puljer. |
| `flags` | `u32` | `LootAdd`-flagg. 0 lar en tabell fra en av verdenens datapakker være i fred, og `data_packs` legger til puljene også der. |

Returnerer 0 når kallet lykkes.

## advancement_list

Lister advancementene serveren har lastet inn, etter at alle datapakker er tatt i bruk. Les alle sidene i ett kall, for listen kan endre seg ved en ny innlasting. Returnerer `bad_argument` ved ugyldig `after`, `not_found` hvis den ikke lenger er lastet inn, og `unsupported` i et kall som ikke når serverens data. Med `whole_world` gir `advancement_ids` alle på én gang i servervirkeområdet.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 586 | 1.171 | region, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_advancement_list(uint64_t ctx, const uint8_t* after_ptr, size_t after_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `after` | `str` | Begynn med en tom streng. For neste side oppgir du den siste ID-en du fikk. Lesingen fortsetter etter den. |

Resultat: `str`. Fullstendige ID-er i serverens rekkefølge, én per linje, opptil 1024 av dem og 1 MiB. Tom ved slutten av listen.

## advancement_info

Leser én innlastet advancement, etter at alle datapakker er tatt i bruk. Ingen fil leses. Returnerer `bad_argument` ved ugyldig ID, `not_found` ved ukjent advancement, `budget_exceeded` over 1 MiB og `unsupported` i et kall som ikke når serverens data.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 587 | 1.171 | region, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_advancement_info(uint64_t ctx, const uint8_t* id_ptr, size_t id_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `id` | `str` | ID for advancementen. Standard navnerom er `minecraft`. |

Resultat: `bytes`. En sammensatt NBT-tagg uten navn. `id`, `parent` og `root` er strenger, `children` og `criteria` er lister med strenger, og `requirements` er en liste med slike lister, der ett kriterium fra hver er nok. `name` er tekstkomponenten chatten viser. `display` er en sammensatt tagg med `title`, `description`, `icon`, `frame` (`task`, `goal` eller `challenge`), `background` og byteflaggene `show_toast`, `announce_to_chat` og `hidden`. `parent` mangler for en rot eller hvis den overordnede ikke er lastet inn, `root` hvis en forgjenger ikke er lastet inn, `display` hvis advancementen aldri vises, og `background` hvis det ikke er noen. Senere versjoner kan legge til felt.

## advancement_ids

Alle advancements som finnes, også de som bare gir oppskrifter, i én liste. `advancement_list` gir de samme ID-ene side for side som tekst, også i et kall i en region.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1518 | 1.900 | server | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_advancement_ids(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: `bytes`. En NBT-liste med ID-en til hver av dem, i rekkefølgen serveren har dem.

## advancement_read

Hva en advancement er: hvordan den vises, hvor den er i treet sitt og hva som skal til. `not_found` hvis ingen har denne ID-en.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1519 | 1.900 | server | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_advancement_read(uint64_t ctx, const uint8_t* id_ptr, size_t id_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `id` | `str` | ID-en. Standard navnerom er `minecraft`. |

Resultat: `bytes`. En NBT-sammensetning: `id`, `name` slik den står i chatten, `criteria`, en liste med navnene på kriteriene, `requirements`, en liste med lister av dem, der ett fra hver er nok, `parent` hvis den har en, `root` og `children`, som ID-er. En som vises, har også `display` med `title`, `description`, `icon`, `frame` (`task`, `goal` eller `challenge`), `background` hvis den har en, `toast`, `announce`, `hidden`, `x` og `y`.

## recipe_add

Legger til en oppskrift mens serveren kjører. Den er der til `/reload`, en omstart eller `recipe_remove`. `conflict` hvis det finnes en med samme ID, og `bad_argument` hvis det ikke er en oppskrift.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1540 | 1.900 | server | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_recipe_add(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* recipe_ptr, size_t recipe_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `name` | `str` | ID-en til oppskriften, i et hvilket som helst navnerom. |
| `recipe` | `bytes` | En NBT-sammensetning med feltene en oppskrift i en datapakke har. Resultatet er en hel gjenstandsstabel med hvilke som helst komponenter. En ingrediens kan være en sammensetning med `calcite:exact`, en liste med gjenstandsstabler, for bare å ta imot dem. Resultatet av en smioppskrift har også komponentene til gjenstanden den lages av, med mindre `calcite:copies` er usann. En oppskrift for crafting, smiing eller tilberedning med `calcite:by_claim` satt til sann passer bare der en registrering for `recipes` navngir den. |

Returnerer 0 når kallet lykkes.

## recipe_remove

Tar bort en oppskrift til `/reload` eller en omstart, også en fra en datapakke. `not_found` hvis oppskriften ikke finnes.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1541 | 1.900 | server | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_recipe_remove(uint64_t ctx, const uint8_t* name_ptr, size_t name_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `name` | `str` | ID-en til oppskriften. |

Returnerer 0 når kallet lykkes.

## recipe_reset

Setter oppskriftene tilbake slik datapakkene har dem, eller tar bort alle.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1542 | 1.900 | server | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_recipe_reset(uint64_t ctx, uint32_t empty);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `empty` | `bool` | Om alle oppskriftene skal bort. |

Returnerer 0 når kallet lykkes.

## recipe_names

ID-en til hver oppskrift, i rekkefølgen serveren prøver dem.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1543 | 1.900 | server | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_recipe_names(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: `bytes`. En NBT-liste med strenger.

## recipe_read

En oppskrift, slik `recipe_add` tar imot den. `not_found` hvis oppskriften ikke finnes.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1544 | 1.900 | server | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_recipe_read(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `name` | `str` | ID-en til oppskriften. |

Resultat: `bytes`. En NBT-sammensetning med feltene til oppskriften.

## recipe_match

Det et håndverksrutenett ville laget, uten å lage det. Den bruker oppskriftene slik de var da kallet begynte. `not_found` hvis det ikke blir noe.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1545 | 1.900 | server | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_recipe_match(uint64_t ctx, int32_t width, int32_t height, const uint8_t* items_ptr, size_t items_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `width` | `i32` | Bredden på rutenettet, 1 til 3. |
| `height` | `i32` | Høyden på rutenettet, 1 til 3. |
| `items` | `bytes` | En NBT-sammensetning med gjenstandsstablene etter plass, talt fra 0 rad for rad. Utelat tomme plasser. |

Resultat: `bytes`. En NBT-sammensetning med `recipe`, ID-en til oppskriften, `result`, stabelen den lager, og `remaining`, stablene som blir igjen i rutenettet etter plass, for eksempel tomme bøtter.

## advancement_load

Legger til en advancement mens serveren kjører. Resten av kallet kan lese den og gi den, og klientene får vite det når ticket er over, med varselet hvis den er gitt innen da. `keep` sier om verdenen skal beholde den, i datapakken `bukkit`, slik Paper gjør. En som ikke beholdes, er der til `/reload` eller en omstart. `conflict` hvis det finnes en med samme ID, og `bad_argument` hvis det ikke er en advancement eller, med `keep`, hvis ID-en ikke kan være et filnavn.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1645 | 1.900 | server | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_advancement_load(uint64_t ctx, const uint8_t* id_ptr, size_t id_len, const uint8_t* json_ptr, size_t json_len, uint32_t keep);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `id` | `str` | ID-en. Standard navnerom er `minecraft`. |
| `json` | `str` | Advancementen, slik fila i en datapakke har den. |
| `keep` | `bool` | Om verdenen skal beholde den. |

Returnerer 0 når kallet lykkes.

## advancement_remove

Tar en advancement ut av det verdenen beholder for `advancement_load`. Som i Paper blir den værende til `/reload` eller en omstart, så en spiller kan fortsatt få den.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1646 | 1.900 | server | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_advancement_remove(uint64_t ctx, const uint8_t* id_ptr, size_t id_len, uint32_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `id` | `str` | ID-en. Standard navnerom er `minecraft`. |

Resultat: `bool`. Om verdenen beholdt den.

## brew_mix_add

Legger til en blanding for bryggestativer mens serveren kjører. Den bruker én av ingrediensen og gjør hver flaske den tar til resultatet. Blandinger kommer før oppskrifter, den sist tillagte først. De er ikke i listen over oppskrifter, men `recipe_read` og `recipe_remove` tar ID-ene deres. Den er der til en omstart, `brew_mix_remove` eller en omlasting av pluginene. `conflict` hvis det finnes en blanding eller en oppskrift med samme ID, og `bad_argument` hvis det ikke er en blanding.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1700 | 1.900 | server | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_brew_mix_add(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* mix_ptr, size_t mix_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `name` | `str` | ID-en til blandingen, i et hvilket som helst navnerom. |
| `mix` | `bytes` | En NBT-sammensetning med `input`, det som går i plassene til flaskene, `ingredient` og `result`, en hel gjenstandsstabel med hvilke som helst komponenter. De to første er en ingrediens slik `recipe_add` tar den, eller `calcite:asks` for å bli spurt om hver stabel av hendelsen `brew_mix`. Plassene slipper inn gjenstander og ikke stabler, så med `calcite:asks` sier du hvilke i `input_items` og `ingredient_items`, som også er ingredienser. Uten den andre blir blandingen aldri brygget, med mindre en annen oppskrift tar gjenstanden til ingrediensen. |

Returnerer 0 når kallet lykkes.

## brew_mix_remove

Tar bort en blanding igjen. `not_found` hvis blandingen ikke finnes.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1701 | 1.900 | server | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_brew_mix_remove(uint64_t ctx, const uint8_t* name_ptr, size_t name_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `name` | `str` | ID-en til blandingen. |

Returnerer 0 når kallet lykkes.

## brew_mix_reset

Tar bort alle blandinger plugins har lagt til.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1702 | 1.900 | server | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_brew_mix_reset(uint64_t ctx);
```

Returnerer 0 når kallet lykkes.

## data_pack_put

Legger en fil i en datapakke nummer to for pluginen, `plugin/<id>/made`, som lastes etter verdenens pakker og pluginens `data`-mappe. Både native plugins og WASM-plugins kan bruke den, i motsetning til `data_pack_file`, som legger filer i pakken pluginen har med seg. Den kan legge til i alle registre og tagger i alle navnerom, og endre det spillet har. Pakken lages på nytt hver gang pluginen lastes, så gi alle filene hver gang. Mens serveren kjører, kan pluginen bare lastes på nytt hvis den gir de samme filene. `bad_argument` hvis banen eller JSON-en er feil, med grunnen i `last_error`. `denied` uten rettigheten `console` for det som kan kjøre kommandoer: `function`, `structure`, `worldgen`, `trial_spawner` og tagger for funksjoner. Hvis pakken ikke kan leses når serveren starter, slår serveren av pluginen og starter uten den.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1703 | 1.900 | global, bare i innlastingsfasen | `registries` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_data_pack_put(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, const uint8_t* contents_ptr, size_t contents_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `path` | `str` | Filens bane i pakken, som `data/my_plugin/enchantment/zap.json`. En overlay-mappe kan stå foran `data`, og `pack.mcmeta` er også en fil. |
| `contents` | `bytes` | Innholdet i filen, høyst 16 MiB. |

Returnerer 0 når kallet lykkes.

## data_pack_read

Leser JSON-filene i en mappe i datapakkene som lastes, før verdenen gjør det: Minecrafts egen pakke, verdenens, og dem fra pluginene som er lastet før denne. Det denne pluginen gir, er ikke der ennå. `bad_argument` hvis det ikke er en mappe en pakke kan ha.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1704 | 1.900 | global, bare i innlastingsfasen | `registries` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_data_pack_read(uint64_t ctx, const uint8_t* folder_ptr, size_t folder_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `folder` | `str` | Mappen i hvert navnerom, som `tags/item` eller `enchantment`. Mappene i den teller også. |

Resultat: `bytes`. En NBT-compound med en liste for hver fils ID: filen slik hver pakke har den, som en byte-array, den laveste pakkens først.
