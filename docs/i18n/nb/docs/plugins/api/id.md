---
title: ID-er med navnerom
description: Slå opp blokker, items og annet etter navn, for eksempel minecraft:stone, så en plugin fortsatt virker når tall-ID-ene i Minecraft endres.
---

# ID-er med navnerom

Generert av tools/gen_plugin_abi.calx fra plugins/api/v1/calcite_v1.toml. Ikke rediger filen for hånd.

Oppslag av ID-er med navnerom ved innlasting. Kompilerte plugins får handles i stedet for innebygde numeriske vanilla-ID-er og tåler Minecraft-oppdateringer uten å bygges på nytt.

## id_resolve

Slår opp en ID med navnerom i et register fra vanilla eller en plugin.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 18 | 1.0 | region, global, worldgen, net, storage, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_id_resolve(uint64_t ctx, uint32_t registry, const uint8_t* name_ptr, size_t name_len, uint64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `registry` | [`enum:Registry`](types.md#registry) | Registeret. |
| `name` | `str` | ID-en, for eksempel `minecraft:diamond_sword`. |

Resultat: [`handle:registry_entry`](README.md#handles). Oppføringen.

## id_name

ID-en med navnerom for en registeroppføring.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 19 | 1.0 | region, global, worldgen, net, storage, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_id_name(uint64_t ctx, uint64_t entry, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entry` | [`handle:registry_entry`](README.md#handles) | Oppføringen. |

Resultat: `str`. ID-en.

## id_in_tag

Sjekker om en registeroppføring er med i en tagg slik gjeldende datapacks definerer den. Registre uten taggtabell her (loot-tabeller og dimensjoner) gir `unsupported`; en tagg som registeret ikke har gir `not_found`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 20 | 1.0 | region, global, worldgen, net, storage, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_id_in_tag(uint64_t ctx, uint64_t entry, const uint8_t* tag_ptr, size_t tag_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entry` | [`handle:registry_entry`](README.md#handles) | Oppføringen. |
| `tag` | `str` | Taggen, for eksempel `minecraft:logs`, uten `#`. |

Returnerer 1 for ja og 0 for nei.

## block_state_resolve

Slår opp en blokktilstand skrevet slik den angis i kommandoer.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 21 | 1.0 | region, global, worldgen, net, storage, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_block_state_resolve(uint64_t ctx, const uint8_t* state_ptr, size_t state_len, uint32_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `state` | `str` | Tilstanden, for eksempel `minecraft:chest[facing=north]`. Utelatte egenskaper får standardverdiene sine. |

Resultat: `u32`. Blokktilstandens kjøretids-ID. Den er gyldig så lenge serveren kjører.

## block_state_name

En blokktilstand skrevet ut med blokk og alle egenskaper.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 22 | 1.0 | region, global, worldgen, net, storage, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_block_state_name(uint64_t ctx, uint32_t state, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `state` | `u32` | Blokktilstandens kjøretids-ID. |

Resultat: `str`. Tilstanden, for eksempel `minecraft:chest[facing=north,type=single,waterlogged=false]`.

## game_event_info

Leser rekkevidde og vibrasjonsfrekvens. En registrert hendelse uten varslingsinnstillinger gir `unsupported`. En ukjent oppføring eller en oppføring fra et annet register gir `bad_handle`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 468 | 1.80 | region, global, worldgen, net, storage, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_game_event_info(uint64_t ctx, uint64_t event, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `event` | [`handle:registry_entry`](README.md#handles) | En oppføring i registeret for spillhendelser. |

Resultat: [`layout:GameEventInfo`](types.md#gameeventinfo). Hendelsens rekkevidde og frekvens.

## synced_entry_name

Slår opp ett navn i et synkronisert datapakkeregister. Mangler navnerommet eller er det tomt, brukes `minecraft`. Gir `wrong_phase` mens programtillegget lastes eller før registrene er bundet, `bad_argument` ved ugyldig eller for lang ID og `not_found` ved en ukjent oppføring eller et register utenfor denne gruppen.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 492 | 1.106 | region, global, worldgen, net, storage, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_synced_entry_name(uint64_t ctx, const uint8_t* registry_ptr, size_t registry_len, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `registry` | `str` | Det synkroniserte registeret, for eksempel `minecraft:cat_variant`. |
| `name` | `str` | Oppføringen som skal slås opp, for eksempel `black`. |

Resultat: `str`. Hele ID-en, for eksempel `minecraft:black`.

## effect_info

Les definisjonen av effekten og hvordan den endrer attributter ved angitt styrke. En ukjent oppføring gir `bad_handle`. En forsterker utenfor området 0 til 255 gir `bad_argument`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 524 | 1.145 | region, global, worldgen, net, storage, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_effect_info(uint64_t ctx, uint64_t effect, int32_t amplifier, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `effect` | [`handle:registry_entry`](README.md#handles) | En innebygd `mob_effect`-oppføring eller en som en plugin har registrert. |
| `amplifier` | `i32` | Forsterker fra 0 til 255, der 0 er første nivå. |

Resultat: `bytes`. En sammensatt NBT-verdi med `id` og `category` (strenger), `color` (int), `instant` (byte) og listen `modifiers`. Hver endring er en sammensatt verdi med `id`, `attribute` og `operation` (strenger) og `amount` (double). Listen er tom hvis ingen attributter endres. En effekt kan også ha `particle` (streng) med `tinted` (byte) og `sound` (streng). Senere versjoner kan legge til nøkler.

## potion_effects

Les effektene til en grunndrikk i rekkefølge. En ukjent oppføring gir `bad_handle`. Et registrert navn uten en innebygd definisjon gir `unsupported`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 525 | 1.145 | region, global, worldgen, net, storage, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_potion_effects(uint64_t ctx, uint64_t potion, float scale, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `potion` | [`handle:registry_entry`](README.md#handles) | En `potion`-oppføring. |
| `scale` | `f32` | Faktor for varigheten. Bruk 1 for å beholde den opprinnelige varigheten. En negativ verdi, NaN eller uendelig gir `bad_argument`. Med 0 blir alle positive varigheter til ett tick. |

Resultat: `bytes`. En sammensatt NBT-verdi med listen `effects`, som er tom for vann. Hver effekt har en `id`. Mangler `duration`, i ticks og med -1 for uten slutt, eller `amplifier`, er verdien 0. Mangler `ambient`, er den false, `show_particles` er true, og `show_icon` er lik `show_particles`. `amplifier` er en byte som leses uten fortegn, fra 0 til 255. Senere versjoner kan legge til nøkler.

## id_translation_key

Oversettelsesnøkkelen for navnet på en blokk, et item eller en entitetstype, for eksempel `block.minecraft.stone`. En fakkel, et skilt, et hode eller et banner på en vegg har nøkkelen til den som står. Nøkkelen til et item kommer fra standardverdien av `item_name`. Oppføringen til en plugin har en i pluginens navnerom, som en ressurspakke kan oversette. Returnerer `not_found` for et item der navnet er skrevet ut, `unsupported` for et annet register, `bad_handle` for et handle som ikke viser til noe, og `wrong_phase` under innlasting.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 610 | 1.176 | region, global, worldgen, net, storage, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_id_translation_key(uint64_t ctx, uint64_t entry, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entry` | [`handle:registry_entry`](README.md#handles) | Blokken, itemet eller entitetstypen. |

Resultat: `str`. Nøkkelen.

## registry_names

ID-ene i et register, også dem fra datapakker og plugins, eller ID-ene til taggene slik datapakkene definerer dem nå. `not_found` hvis serveren ikke har registeret. Oppskrifter har `recipe_names`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1524 | 1.900 | region, global, worldgen, net, storage, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_registry_names(uint64_t ctx, const uint8_t* registry_ptr, size_t registry_len, uint32_t tags, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `registry` | `str` | Registeret, for eksempel `minecraft:enchantment` eller `minecraft:worldgen/biome`. |
| `tags` | `bool` | Om den skal gi taggene i stedet, uten `#`. |

Resultat: `bytes`. En NBT-liste med strenger, i registerets rekkefølge.

## tag_entries

Oppføringene i en tagg, slik datapakkene definerer den nå. `not_found` hvis registeret eller taggen ikke finnes.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1539 | 1.900 | region, global, worldgen, net, storage, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_tag_entries(uint64_t ctx, const uint8_t* registry_ptr, size_t registry_len, const uint8_t* tag_ptr, size_t tag_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `registry` | `str` | Registeret den er en tagg i, for eksempel `minecraft:item`. |
| `tag` | `str` | Taggen, for eksempel `minecraft:logs`, uten `#`. |

Resultat: `bytes`. En NBT-liste med ID-en til hver, i taggens rekkefølge.

## registry_read

En oppføring i et register som datapakker definerer, for eksempel en fortryllelse, en sang eller et maleri. Den er den samme til serveren starter på nytt. `not_found` hvis registeret eller oppføringen ikke finnes, og `unsupported` for en serveren bare har ID-en til: dem spillet definerer i kode, som gjenstander, og de få der filen ikke er et objekt, som en tetthetsfunksjon som er et tall. Effekter er med: `category`, `color` og `instant`, og `attribute_modifiers` på første nivå, slik en gjenstand har dem.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1549 | 1.900 | region, global, worldgen, net, storage, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_registry_read(uint64_t ctx, const uint8_t* registry_ptr, size_t registry_len, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `registry` | `str` | Registeret, for eksempel `minecraft:enchantment`. |
| `name` | `str` | ID-en til oppføringen, for eksempel `minecraft:sharpness`. |

Resultat: `bytes`. En NBT-sammensetning med feltene filen i en datapakke har.

## block_table

Alle blokker med tilstandene og egenskapene deres, til å lese én gang: med dem kan en utvidelse regne med tilstandsnumre selv. Nummeret til en tilstand er blokkens første pluss, for hver egenskap, plassen til verdien ganget med hvor mange tilstander egenskapene etter den gir.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1580 | 1.900 | region, global, worldgen, net, storage, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_block_table(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: `bytes`. En NBT-samling. Per blokk, i ID-rekkefølge: `blocks` har navnene, heltallslistene `first` og `default` den første tilstanden og standardtilstanden, `class` plassen i `classes` for Java-klassen vanilla har for dem, og `starts`, som har én mer, hvor egenskapene deres begynner i heltallslisten `of`. Den har plasser i `properties`, en liste med samlinger med `name` og `values`. `states` er hvor mange tilstander det finnes.

## block_facts

Hvordan hver blokktilstand er, uansett hvor den står, til å lese én gang.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1581 | 1.900 | region, global, worldgen, net, storage, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_block_facts(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: `bytes`. En NBT-samling. Per tilstand: bytelistene `light`, `map_color` og `sound`, en plass i `sounds`, heltallslisten `shape`, en plass i `shapes`, og heltallslisten `flags`. Per blokk: `hardness`, `resistance`, `push_reaction` (0 vanlig, 1 ødelegges, 2 blokkerer, 3 overses, 4 kan bare dyttes), `redstone` (1 gir signal, 2 leses av komparatorer, 3 begge deler), `reacts` (1 gjør noe når en blokk ved siden av endres, 2 når den settes ut, 3 begge deler) og `item`. En form er en liste med det laveste og høyeste hjørnet til hver boks, seks tall per boks. Flaggene er 1 fast, 2 kan byttes ut, 4 ingenting å kollidere med, 8 en hel kube å kollidere med, 16 væske, 32 lava setter fyr på den, 64 leder redstone, 128 tilfeldige oppdateringer, 256 kan skjule sider ved siden av seg, 512 har en væske, 1024 har en blokkentitet, 2048 slipper ingenting uten riktig verktøy, 4096 sier selv om den kveler, og 8192 at den gjør det. Fra bit 14, seks biter hver: sidene, ned, opp, nord, sør, vest og øst, som holder oppe noe helt, noe på midten, og noe stivt.

## entity_type_flags

Hva som gjelder for alle entiteter av en type, enten den er vanillas eller en plugins. `not_found` hvis typen ikke finnes.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1664 | 1.900 | region, global, worldgen, net, storage, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_entity_type_flags(uint64_t ctx, const uint8_t* kind_ptr, size_t kind_len, uint32_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `kind` | `str` | Typens ID, for eksempel `minecraft:pig`. |

Resultat: `u32`. Bitene i `EntityTypeFlag`. Det kan komme flere, så se bort fra dem du ikke kjenner.
