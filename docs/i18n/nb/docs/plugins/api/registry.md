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

Legger til en fil i denne pluginens egen datapack, `plugin/<id>`, som om pluginen hadde den med seg. Bruk den til filer som avhenger av pluginens konfigurasjon. Den går foran en fil pluginen har med seg på samme sti, og et nytt kall for en sti erstatter det første. Filene gjelder bare denne oppstarten, så legg dem til hver gang pluginen lastes. Bare for en plugin som kjører native, som med `data/` i en pakke. En WASM-plugin får `unsupported`. Med `require-trusted-plugins=true` utelates de med mindre pluginen er klarert. En plugin som legger til filer, kan ikke lastes på nytt mens serveren kjører.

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

Lister advancementene serveren har lastet inn, etter at alle datapakker er tatt i bruk. Les alle sidene i ett kall, for listen kan endre seg ved en ny innlasting. Returnerer `bad_argument` ved ugyldig `after`, `not_found` hvis den ikke lenger er lastet inn, og `unsupported` i et kall som ikke når serverens data.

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
