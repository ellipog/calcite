---
title: Inventarer og items
description: Les og endre inventarer, lag items, og åpne menyer uten en blokk bak.
---

# Inventarer og items

Generert av tools/gen_plugin_abi.calx fra plugins/api/v1/calcite_v1.toml. Ikke rediger filen for hånd.

Inventarer via handles, virtuelle beholdere og stabler med items i NBT-format.

## inventory_size

Hvor mange plasser et inventar har. Gir `conflict` for redigeringen av en sporet meny etter at en skriving til den har feilet, hvis pluginen oppgir API 1.174 eller nyere.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 68 | 1.0 | region, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_inventory_size(uint64_t ctx, uint64_t inventory);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | Inventaret. |

Returnerer antallet. Antall plasser i inventaret.

## inventory_get

Itemstabelen på en plass. Gir `conflict` for redigeringen av en sporet meny etter at en skriving til den har feilet, hvis pluginen oppgir API 1.174 eller nyere.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 69 | 1.0 | region, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_inventory_get(uint64_t ctx, uint64_t inventory, uint32_t slot, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | Inventaret. |
| `slot` | `u32` | Plassen. |

Resultat: `bytes`. Itemstabelen som NBT, eller tomt for en ledig plass.

## inventory_set

Legger en itemstabel på en plass. Gir `denied` for et skrivebeskyttet øyeblikksbilde, for eksempel det fra `inventory_click`, og `conflict` for inventaret til en spiller etter `player_drop_slot`, `player_drop_stack`, `player_grant_items` eller `player_item_transaction` i samme kall. Gir også `conflict` for spillerens inventar i `item_damage`, `item_mend`, `projectile_prepare`, `projectile_launch`, `projectile_fired` og `player_advancement_awarded`, også i tjenester og egendefinerte hendelser de kaller. Mens en plugin med `follows = "paper"` kjører, slipper `item_damage` og `item_mend` kallet gjennom, men ikke mens spilleren gjør seg ferdig med å spise eller drikke. Da ligger stabelen på plass før gjenstanden slites eller repareres, og en som legges på gjenstandens egen plass, blir som den er.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 70 | 1.0 | region, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_inventory_set(uint64_t ctx, uint64_t inventory, uint32_t slot, const uint8_t* item_ptr, size_t item_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | Inventaret. |
| `slot` | `u32` | Plassen. |
| `item` | `bytes` | Itemstabelen som NBT, eller tomt for å tømme plassen. |

Returnerer 0 når kallet lykkes.

## inventory_open_virtual

Legger åpning av en virtuell kiste, ambolt eller trakt i kø. Det trengs ingen fysisk blokk. Klikk utløser `inventory_click` uten å flytte items. Gir `unsupported` for andre menytyper, og `denied` i en håndterer for `container_open` eller `container_close`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 71 | 1.0 | region, server, live | `virtual` | `virtual` | versjonsuavhengig |

```c
int32_t calcite_v1_inventory_open_virtual(uint64_t ctx, uint64_t player, uint64_t menu, const uint8_t* title_ptr, size_t title_len, uint64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren i denne regionen. |
| `menu` | [`handle:registry_entry`](README.md#handles) | Menytypen. |
| `title` | `bytes` | Tittelen som en NBT-tekstkomponent. |

Resultat: [`handle:inventory`](README.md#handles). Beholderens inventar. Du kan skrive til det under dette kallet.

## item_make

Lager en itemstabel og sjekker datakomponentene mot de tilhørende kodekene.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 72 | 1.0 | region, global, worldgen, net, storage, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_item_make(uint64_t ctx, uint64_t item, int32_t count, const uint8_t* components_ptr, size_t components_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `item` | [`handle:registry_entry`](README.md#handles) | Itemet. |
| `count` | `i32` | Størrelsen på stabelen. |
| `components` | `bytes` | En NBT-compound med endringer i datakomponentene, eller tomt. |

Resultat: `bytes`. Itemstabelen som NBT.

## item_component

Én datakomponent i en itemstabel. Bruker standardverdien til itemet hvis stabelen ikke endrer komponenten.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 73 | 1.0 | region, global, worldgen, net, storage, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_item_component(uint64_t ctx, const uint8_t* stack_ptr, size_t stack_len, uint64_t component, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `stack` | `bytes` | Itemstabelen som NBT. |
| `component` | [`handle:registry_entry`](README.md#handles) | Typen datakomponent. |

Resultat: `bytes`. Verdien til komponenten som NBT, eller tomt hvis komponenten mangler i stabelen.

## inventory_track_virtual

Begynn å følge en virtuell meny én gang i kallet som åpner den. Bare eieren mottar varsler fra `virtual_menu`. Vent på `opened` før du redigerer eller lukker visningen.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 221 | 1.4 | region, server, live | `virtual` | `virtual` | versjonsuavhengig |

```c
int32_t calcite_v1_inventory_track_virtual(uint64_t ctx, uint64_t inventory, int64_t key, int64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | Inventaret som `inventory_open_virtual` returnerte. |
| `key` | `i64` | Et tall som pluginen velger. Det kan være null eller større. |

Resultat: `i64`. Et positivt visningsnummer for denne spilleren, bare gyldig til serveren stopper.

## inventory_edit_virtual

Rediger en kopi av plassene som vises i den åpne menyen din. Endringene trer i kraft samlet hvis kallet lykkes og samme visning fortsatt er åpen.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 222 | 1.4 | region, server, live | `virtual` | `virtual` | versjonsuavhengig |

```c
int32_t calcite_v1_inventory_edit_virtual(uint64_t ctx, uint64_t player, int64_t view, uint64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren som ser på menyen i denne regionen. |
| `view` | `i64` | Visningsnummeret som `inventory_track_virtual` returnerte. |

Resultat: [`handle:inventory`](README.md#handles). En redigerbar kopi som bare er gyldig under dette kallet. Skriving med `inventory_set` krever `world_write`.

## inventory_close_virtual

Legger en forespørsel om å lukke den åpne menyen din i kø. Menyen lukkes bare hvis kallet lykkes og samme visning fortsatt er åpen.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 223 | 1.4 | region, server, live | `virtual` | `virtual` | versjonsuavhengig |

```c
int32_t calcite_v1_inventory_close_virtual(uint64_t ctx, uint64_t player, int64_t view);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren som ser på menyen i denne regionen. |
| `view` | `i64` | Visningsnummeret som `inventory_track_virtual` returnerte. |

Returnerer 0 når kallet lykkes.

## inventory_set_virtual_title

Angi en ny tittel ved redigering av en sporet virtuell kiste. Tittelen og plassene oppdateres samtidig uten å lukke visningen. Hvis en skriving mislykkes, forkastes hele endringen.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 231 | 1.6 | region, server, live | `virtual` | `virtual` | versjonsuavhengig |

```c
int32_t calcite_v1_inventory_set_virtual_title(uint64_t ctx, uint64_t inventory, const uint8_t* title_ptr, size_t title_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | Redigeringen som `inventory_edit_virtual` returnerte i dette kallet. |
| `title` | `bytes` | Tittelen som en NBT-tekstkomponent. |

Returnerer 0 når kallet lykkes.

## player_grant_sequence

Les det siste bekreftede tildelingsnummeret for denne pluginen og spilleren som sendte en regionkommando. Bekreft tildelingen i en senere kommando. En godtatt forespørsel er ikke en bekreftelse. Numrene gjelder bare i den aktive økten og serverprosessen.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 237 | 1.6 | region, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_grant_sequence(uint64_t ctx, uint64_t player, int64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren som sendte kommandoen. |

Resultat: `i64`. Null før første tildeling, deretter siste bekreftede nummer.

## player_grant_items

Klargjør én samlet tildeling til avsenderens 36 plasser i hotbaren og inventaret. For lite plass gir denied også i creative. Gjentatt eller hoppet over nummer eller en motstridende endring av en plass gir conflict. Ingenting slippes og utstyr endres ikke. Alt legges til etter en vellykket kommando og de øvrige endringene bare hvis økt, posisjon, valgt plass og innhold er uendret. Et feilsvar avbryter tildelingen. Sjekk player_grant_sequence senere.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 238 | 1.6 | region, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_grant_items(uint64_t ctx, uint64_t player, int64_t sequence, const uint8_t* items_ptr, size_t items_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren som sendte kommandoen. |
| `sequence` | `i64` | Neste nummer fra og med én. Bruk samme nummer ved nytt forsøk i samme økt. |
| `items` | `bytes` | En navnløs NBT-liste med 1 til 36 gyldige stabler, opptil 262144 byte. Hver stabel må være innenfor sin grense. |

Returnerer 0 når kallet lykkes.

## player_item_lore

Erstatter beskrivelsene fra denne pluginen i inventaret og den åpne beholderen til én spiller. Bruker calcite:lore i custom_data eller itemets ID i pluginens navnerom. Den lagrede stabelen endres ikke. I creative vises originalen. Slettes ved ny innlasting eller frakobling.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 246 | 1.7 | region, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_item_lore(uint64_t ctx, uint64_t player, const uint8_t* rows_ptr, size_t rows_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren i denne regionen. |
| `rows` | `bytes` | En NBT-struktur med opptil 32 ID-er og 16 linjer per ID, 256 UTF-8-byte per linje og 8192 byte totalt. En tom liste skjuler beskrivelsen. Send null byte for å fjerne endringene. |

Returnerer 0 når kallet lykkes.

## inventory_set_virtual_interactive

Lar spillere flytte items i en virtuell meny som følges, i kallet som åpner den. `put` og `take` har én bit for hver plass, den laveste for plass 0: en plass kan ta imot items, gi dem fra seg, gjøre begge deler eller være låst som en knapp, ved alle klikk en kiste godtar. Uten noen bit er det en meny med knapper, som uten dette kallet. `inventory_click` kommer fortsatt før et klikk og kan avbryte det. Deretter sender `virtual_menu` `click` når items er flyttet, også for et klikk som ikke flyttet noe, og `closed` med det som lå i plassene. De er pluginens, så den bør lagre dem ved hvert klikk: når menyen lukkes, gis bare det markøren holder, tilbake. `conflict` for en meny som ikke følges, `unsupported` for en ambolt, `bad_argument` for en bit etter den siste plassen, og `denied` for menyen til en annen plugin eller en som allerede er åpen.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 425 | 1.25 | region, server, live | `virtual` | `virtual` | versjonsuavhengig |

```c
int32_t calcite_v1_inventory_set_virtual_interactive(uint64_t ctx, uint64_t inventory, uint64_t put, uint64_t take);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | Inventaret som `inventory_open_virtual` returnerte. |
| `put` | `u64` | Plassene spillere kan legge items i. |
| `take` | `u64` | Plassene spillere kan ta items ut av. |

Returnerer 0 når kallet lykkes.

## crafting_transfer

Legger en atomisk flytting til spillerens åpne arbeidsbenk i kø fra en tilpasset spillmelding. Bare de ni rutene og de 36 hovedplassene i inventaret brukes. Bare en fullført plassering endrer beholdningene og oppdaterer resultatet. Med en svarkanal eid av pluginen legges 1 ved suksess eller 0 ved avslag bakerst i svaret. `recipe_book_place` kommer først, og avbrytes den, avslås flyttingen.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 432 | 1.37 | net | `world_write` | `modded_clients` | versjonsuavhengig |

```c
int32_t calcite_v1_crafting_transfer(uint64_t ctx, const uint8_t* moves_ptr, size_t moves_len, uint32_t use_max, const uint8_t* reply_ptr, size_t reply_len, const uint8_t* reply_prefix_ptr, size_t reply_prefix_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `moves` | `bytes` | 1 til 45 grupper på tre byte: kildeplass (1 til 45), rute (1 til 9) og positivt antall per sett. |
| `use_max` | `bool` | Legg inn flest mulige komplette sett. |
| `reply` | `str` | Valgfri svarkanal i spillfasen. |
| `reply_prefix` | `bytes` | Opptil 128 byte før resultatet. Tomt uten svarkanal. |

Returnerer 0 når kallet lykkes.

## player_item_sequence

Les nummeret på den siste fullførte gjenstandstransaksjonen for dette programtillegget og spilleren. Sjekk nummeret i et senere kall. Det lagres med inventaret. En skadet kvittering gir bad_layout. Når 1024 ID-er for programtillegg er registrert, får en ny ID budget_exceeded.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 445 | 1.58 | region, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_item_sequence(uint64_t ctx, uint64_t player, int64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren som kallet har tilgang til inventaret til. |

Resultat: `i64`. Null før første transaksjon, deretter det siste fullførte nummeret.

## player_item_transaction

Forbered erstatninger og belønninger sammen i avsenderens regionkommando eller i den første behandleren av player_use_item som setter handled til true. Andre kall gir wrong_phase. Hvis den brukte plassen mangler eller er uendret, eller forespørselen er ugyldig, får du bad_argument. Bare plassmangel gir denied. En utdatert stabel, feil nummer, samme plass flere ganger eller en konkurrerende skriving som after_use gir conflict. Ugyldig NBT eller en skadet kvittering gir bad_layout. Overskridelse av grensen for kvitteringer eller effekter gir budget_exceeded. Hvis kommandoen mislykkes, bruken avbrytes eller noen skriver til inventaret igjen, kan planen fortsatt forkastes uten varsel. Sjekk player_item_sequence senere.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 446 | 1.58 | region, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_item_transaction(uint64_t ctx, uint64_t player, int64_t sequence, const uint8_t* request_ptr, size_t request_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren som sendte kommandoen eller bruker gjenstanden. |
| `sequence` | `i64` | Neste nummer fra og med én. Bruk samme nummer ved nytt forsøk. |
| `request` | `bytes` | En navnløs NBT-sammensetning på høyst 262144 byte, inkludert både before og after. Listen changes har 1 til 41 ulike plasser. Hver rad har en Int kalt slot og de valgfrie stablene before og after. En manglende stabel betyr tom plass. Den valgfrie listen give legger til 1 til 36 stabler etter erstatningene. En kommando kan sende bare give. |

Returnerer 0 når kallet lykkes.

## item_crafting_remainder

Returnerer itemet som vanligvis blir igjen i arbeidsruten når én enhet av ingrediensen brukes opp. Det blir igjen ett, med standardkomponentene sine. `not_found` hvis ingenting blir igjen eller hvis itemet som blir igjen er utilgjengelig. `bad_handle` hvis oppføringen er ugyldig, itemet er tatt ut av bruk eller oppføringen tilhører et annet register. `wrong_phase` under innlasting eller før itemregistrene er klare.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 480 | 1.90 | region, global, worldgen, net, storage, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_item_crafting_remainder(uint64_t ctx, uint64_t item, uint64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `item` | [`handle:registry_entry`](README.md#handles) | Ingrediensens oppføring i itemregisteret. |

Resultat: [`handle:registry_entry`](README.md#handles). Registeroppføringen til itemet som blir igjen.

## item_potion

Leser eliksirinnholdet i en stabel, grunneffektene før bruk og fargen som vises. Ingen effekter påføres.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 489 | 1.104 | region, global, worldgen, net, storage, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_item_potion(uint64_t ctx, const uint8_t* stack_ptr, size_t stack_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `stack` | `bytes` | Stabelen som NBT. |

Resultat: `bytes`. En sammensatt NBT-verdi med lagret `contents`, listen `base_effects` og 32-bits heltallet `color`. Hver effekt har en `id`. Mangler `duration`, i ticks og med -1 for uten slutt, eller `amplifier`, er verdien 0. Mangler `ambient`, er den false, `show_particles` er true, og `show_icon` er lik `show_particles`. `amplifier` er en byte som leses uten fortegn, fra 0 til 255. Tom bytefølge når komponenten mangler eller stabelen er tom.

## trade_price

Beregner den første kostnaden etter samme regler som handelsmenyen. Endrer verken tilbudet, lageret eller spilleren. Gir `wrong_phase` under lasting eller før gjenstandsregistrene er klare og `bad_argument` ved ugyldig tilbud eller kunde.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 515 | 1.140 | region, global, worldgen, net, storage, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_trade_price(uint64_t ctx, const uint8_t* offer_ptr, size_t offer_len, uint32_t villager, int32_t reputation, int32_t hero, int32_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `offer` | `bytes` | En navnløs NBT-liste fra en handelsleverandør med nøyaktig ett tilbud, opptil 1 MiB. |
| `villager` | `bool` | Beregn spesialprisen for kunden til en landsbyboer på nytt. Med false brukes den lagrede verdien. |
| `reputation` | `i32` | Omdømme hos denne landsbyboeren. Bruk 0 for lagret pris. |
| `hero` | `i32` | Forsterker for Landsbyens helt fra 0 til 255 eller -1 uten effekt. Bruk -1 for lagret pris. |

Resultat: `i32`. Antall gjenstander i den første kostnaden fra 1 til stabelgrensen.

## enchantment_conflicts

Om fortryllelsene er like eller den ene utelukker den andre. Returnerer `wrong_phase` under innlasting.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 517 | 1.142 | region, global, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_enchantment_conflicts(uint64_t ctx, uint64_t first, uint64_t second);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `first` | [`handle:registry_entry`](README.md#handles) | Den første fortryllelsen. |
| `second` | [`handle:registry_entry`](README.md#handles) | Den andre fortryllelsen. |

Returnerer 1 for ja og 0 for nei.

## enchantment_supports

Om fortryllelsen kan brukes på denne gjenstandstypen etter gjeldende regler. Returnerer `wrong_phase` under innlasting.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 518 | 1.142 | region, global, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_enchantment_supports(uint64_t ctx, uint64_t enchantment, uint64_t item, uint32_t primary);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `enchantment` | [`handle:registry_entry`](README.md#handles) | Fortryllelsen. |
| `item` | [`handle:registry_entry`](README.md#handles) | Gjenstandstypen. |
| `primary` | `bool` | Krev også at gjenstanden er blant de primære ved nivåbasert utvalg. |

Returnerer 1 for ja og 0 for nei.

## item_enchantment_preview

Velger fortryllelser uten å bruke dem på gjenstanden eller bruke spillerens frø. Ser bort fra eksisterende nivåer. Returnerer `wrong_phase` under innlasting og `not_found` hvis taggen mangler.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 519 | 1.142 | region, global, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_item_enchantment_preview(uint64_t ctx, const uint8_t* stack_ptr, size_t stack_len, int32_t cost, int64_t seed, const uint8_t* tag_ptr, size_t tag_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `stack` | `bytes` | En ikke-tom stabel som NBT, med eventuelle endringer i `enchantable`. |
| `cost` | `i32` | Kostnaden i nivåer før tilfeldig justering, fra 1 til 238609311. |
| `seed` | `i64` | Frøet til en ny tilfeldig tallgenerator av den gamle typen. |
| `tag` | `str` | En fortryllelsestagg uten `#` eller en tom streng for alle fortryllelser. |

Resultat: `bytes`. En NBT-liste i den rekkefølgen fortryllelsene ble valgt. Hver sammensetning har en streng `id` og et felt `level` av typen Int. Listen er tom hvis ingen oppfyller kravene.

## item_defaults

De registrerte standardverdiene for gjenstandstypen før stabelen overstyrer eller fjerner verdier. Returnerer `wrong_phase` i `on_load`, også når pluginen lastes inn på nytt.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 520 | 1.142 | region, global, worldgen, net, storage, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_item_defaults(uint64_t ctx, uint64_t item, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `item` | [`handle:registry_entry`](README.md#handles) | Gjenstandstypen. |

Resultat: `bytes`. En binær NBT-sammensetning med fullstendige komponent-ID-er som nøkler.

## player_drop_slot

Legger ett kast fra kommandosenderens inventar i kø. En tom plass gir `not_found`. Et nytt kast, en tildeling, en gjenstandstransaksjon eller en skriving til senderens inventar i samme kall gir `conflict` uansett rekkefølge. Gir `denied` for alle andre enn kommandosenderen og for en bundet gjenstand, `wrong_phase` når kommandoen kjører inne i et annet kast eller en inventarendring, `stale_handle` for en spiller som er på vei ut, og `budget_exceeded` for en stabel som er for stor for kallet. Selv om kommandoen lykkes, må både `item_drop` og `entity_spawn` tillate kastet. Det avvises med `changed` hvis senderen har flyttet seg, byttet verden, spillmodus eller valgt plass, eller åpnet eller lukket en meny siden kallet, også når kommandoen selv gjorde det. Se `player_drop_result`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 582 | 1.169 | region, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_drop_slot(uint64_t ctx, uint64_t player, int64_t request, uint32_t slot, int32_t amount, uint32_t scatter);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren som kjører denne kommandoen. |
| `request` | `i64` | Et positivt tall som pluginen velger for å koble forespørselen til resultatet. Gjenbruk av tallet hindrer ikke et nytt kast. |
| `slot` | `u32` | En plass i inventaret fra 0 til 40, inkludert plassene for rustning og den andre hånden. |
| `amount` | `i32` | Antallet som skal tas ut. Oppgi minst én gjenstand. Det tas høyst ut så mange som er tilgjengelige. Å endre gjenstanden som skal kastes, påvirker ikke dette antallet. |
| `scatter` | `bool` | Med true kastes gjenstanden i en tilfeldig retning. Med false kastes den i retningen spilleren ser. |

Returnerer 0 når kallet lykkes.

## player_drop_stack

Legger et kast av en ny stabel i kø for kommandosenderen uten å ta noe fra inventaret. Deler grensen og kontrollene med `player_drop_slot`. Et vellykket kall legger bare forespørselen i kø.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 583 | 1.169 | region, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_drop_stack(uint64_t ctx, uint64_t player, int64_t request, const uint8_t* stack_ptr, size_t stack_len, uint32_t scatter);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren som kjører denne kommandoen. |
| `request` | `i64` | Et positivt tall som pluginen velger for å koble forespørselen til resultatet. Gjenbruk av tallet hindrer ikke et nytt kast. |
| `stack` | `bytes` | Én navnløs sammensatt tagg for en gjenstand, på opptil 262144 byte. Antallet må være innenfor grensen for stabelen. |
| `scatter` | `bool` | Med true kastes gjenstanden i en tilfeldig retning. Med false kastes den i retningen spilleren ser. |

Returnerer 0 når kallet lykkes.

## item_compost_chance

Sjansen, fra 0 til 1, for at ett item fra en stabel legger et lag til en kompostbinge. Følger komponenten `compostable` på stabelen og de innlastede datapakkene. En kompostbinge med 7 eller flere lag tar ingenting, så der er sjansen 0. Returnerer `not_found` for en tom stabel eller et item kompostbinger ikke tar, `unsupported` hvis en datapakke lar sjansen avhenge av mer enn blokktilstanden til kompostbingen, `bad_argument` for en ugyldig stabel eller tilstand og `wrong_phase` under innlasting. Ugyldig NBT-format eller ekstra byte etter NBT-dataene gir `bad_layout`. Bare tilstander for kompostbinger er gyldige. Regneoperasjoner og regler som krever mer enn 256 leverandørtrinn, gir også `unsupported`. Det gjør også et navngitt predikat, en `uniform` eller `binomial` der grensene eller antall forsøk selv trekkes, og en `binomial` der `p` ikke er et vanlig tall.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 609 | 1.176 | region, global, worldgen, net, storage, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_item_compost_chance(uint64_t ctx, const uint8_t* stack_ptr, size_t stack_len, uint32_t state, double* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `stack` | `bytes` | Itemstabelen som NBT. |
| `state` | `u32` | Blokktilstanden til kompostbingen. I vanilla får en tom alltid det første laget. |

Resultat: `f64`. Sjansen. 0 betyr også et item kompostbinger tar uten noen gang å få et lag til.

## item_parse

Leser en gjenstand skrevet som i en kommando, for eksempel `minecraft:stick[max_stack_size=5]`. Det som kommer etter den, leses ikke.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1516 | 1.900 | region, global, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_item_parse(uint64_t ctx, const uint8_t* text_ptr, size_t text_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `text` | `str` | Teksten. |

Resultat: `bytes`. En NBT-samling: `item`, en stabel med én, og `read`, hvor mange UTF-16-enheter av teksten den tar, eller ellers `error`, hva som er galt med den på engelsk, slik en kommando sier det.

## menu_info

Menyen en spiller har åpen, med det dette kallet har endret på den. Spillerens eget inventar er også en, med tallet 0.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1525 | 1.900 | server | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_menu_info(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren. |

Resultat: `bytes`. En NBT-samling: `number`, et nytt for hver åpning, `id`, beholder-ID-en som pakkene har, 0 for spillerens eget, `last_id`, den siste en av menyene deres hadde, som den neste følger etter, fra 1 til 100, `menu`, ID-en til menytypen, `inventory` for spillerens eget eller `mount` for et dyrs, `size`, plassene over spillerens egne, `slots`, alle sammen, og `title`. De den har: `container`, pluginens egen, `world` og `pos` for blokken, `entity`, `of`, ID-en til blokken eller enhetstypen, `name`, det som er skrevet i en ambolt, og `offers`, det en handelsmann selger. `keeps` er 1 når innholdet blir i menyen når den lukkes, i stedet for å gå tilbake til spilleren.

## inventory_find

Inventaret til alt som har et. Det som legges i det, gjelder når kallet er ferdig. `not_found` hvis det ikke finnes.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1526 | 1.900 | server | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_inventory_find(uint64_t ctx, const uint8_t* holder_ptr, size_t holder_len, uint64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `holder` | `bytes` | En NBT-samling med én av disse, en referanse: `player`, `ender_chest` for en spiller, `menu` for en spiller, som har alle plassene i det spilleren har åpent og pekeren sist, eller `quiet_menu`, de samme plassene, der et bord ikke lager noe av det som legges i, `entity`, `equipment` for en enhet, 8 plasser fra hovedhånden til salen, eller `quiet_equipment`, de samme plassene, der ingen hører det som tas på. Eller `container`, tallet til en av pluginens egne som noen har åpen, eller `block`, posisjonen, med `world`. |

Resultat: [`handle:inventory`](README.md#handles). Inventaret, for dette kallet.

## inventory_read

Alle plassene i et inventar på én gang.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1527 | 1.900 | server | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_inventory_read(uint64_t ctx, uint64_t inventory, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | Inventaret. |

Resultat: `bytes`. En NBT-liste med en gjenstandsstabel for hver plass, og en tom samling for en som er tom.

## menu_open

Åpner en meny for en spiller når kallet er ferdig, hvis ikke en `container_open`-behandler avbryter det. Klikk flytter gjenstander i den som i alle andre. Spillere som åpner samme beholder, deler den, og den er borte når den siste lukker den.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1528 | 1.900 | server | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_menu_open(uint64_t ctx, uint64_t player, const uint8_t* menu_ptr, size_t menu_len, const uint8_t* title_ptr, size_t title_len, const uint8_t* over_ptr, size_t over_len, const uint8_t* items_ptr, size_t items_len, int64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren. |
| `menu` | `str` | ID-en til menytypen, eller tom for å gå etter blokken eller enheten. |
| `title` | `bytes` | Tittelen som en NBT-tekstkomponent, eller tom for menyens egen. |
| `over` | `bytes` | Hva den viser, som for `inventory_find`: `player`, `ender_chest`, `entity`, `block` eller `container`, med et tall pluginen velger for en ny. Tom for en meny som virker av seg selv, slik som en ambolt. `station`, en posisjon i spillerens verden, er det samme ved den blokken, og den lukkes langt derfra hvis ikke `stay` er 1. Med `keep` lik 1 forblir det som ligger i menyens egne plasser pluginens, og spilleren får det ikke tilbake når den lukkes. `id`, fra 1 til 100, er beholder-ID-en den får i stedet for den neste. `offers`, en liste som `menu_set_offers` tar, er menyen til en handelsmann som selger dem. |
| `items` | `bytes` | Det en ny beholder eller en meny som virker av seg selv, starter med, slik `inventory_read` gir det, eller tom for ingenting. |

Resultat: `i64`. Tallet til menyen, som `menu_info` har når den er åpen.

## menu_close

Lukker menyen en spiller har åpen når kallet er ferdig. Er ingen åpen, lukkes spillerens eget inventar hvis det er på skjermen.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1529 | 1.900 | server | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_menu_close(uint64_t ctx, uint64_t player);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren. |

Returnerer 0 når kallet lykkes.

## menu_set_title

Endrer tittelen på menyen en spiller har åpen, som sendes til spilleren på nytt.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1530 | 1.900 | server | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_menu_set_title(uint64_t ctx, uint64_t player, const uint8_t* title_ptr, size_t title_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren. |
| `title` | `bytes` | Tittelen, som en NBT-tekstkomponent. |

Returnerer 0 når kallet lykkes.

## menu_refresh

Sender en spiller alt i inventaret og menyen de har åpen på nytt.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1531 | 1.900 | server | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_menu_refresh(uint64_t ctx, uint64_t player);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren. |

Returnerer 0 når kallet lykkes.

## menu_property

Et av tallene en meny viser utenom gjenstandene, for eksempel hvor langt pilen i en smelteovn er kommet.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1532 | 1.900 | server | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_menu_property(uint64_t ctx, uint64_t player, int32_t property, int32_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren. |
| `property` | `i32` | Plassen, som i protokollen. En ambolt har tre til: 1 er hvor mange gjenstander reparasjonen tar, 2 den laveste kostnaden som er for høy, og 3 om fortryllelser kan gå over sitt høyeste nivå. |

Resultat: `i32`. Tallet, 0 hvis menyen ikke har noe der.

## menu_set_property

Endrer et av disse tallene. I en meny som holder på det, slik som kostnaden på en ambolt, siden i en lesepult, effektene i et fyrlys eller plassene i en fabrikator, gjelder det. I andre er det bare spilleren som ser det, til serveren neste gang sender sitt eget.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1533 | 1.900 | server | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_menu_set_property(uint64_t ctx, uint64_t player, int32_t property, int32_t value);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren. |
| `property` | `i32` | Plassen, slik `menu_property` har den. |
| `value` | `i32` | Tallet. |

Returnerer 0 når kallet lykkes.

## container_revision

Forteller om en av pluginens beholdere er endret, uten å lese den. `not_found` hvis ingen har den åpen.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1537 | 1.900 | server | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_container_revision(uint64_t ctx, int64_t container, int64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `container` | `i64` | Tallet til beholderen. |

Resultat: `i64`. Et tall som vokser for hver endring.

## item_upgrade

En gjenstandsstabel som en eldre versjon av Minecraft lagret, slik denne lagrer den. `bad_argument` for en som ikke kan leses.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1538 | 1.900 | region, global, worldgen, net, storage, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_item_upgrade(uint64_t ctx, const uint8_t* item_ptr, size_t item_len, int32_t version, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `item` | `bytes` | Gjenstandsstabelen som NBT, i den formen den versjonen hadde. |
| `version` | `i32` | Dataversjonen til den versjonen, for eksempel 3700 for 1.20.4. |

Resultat: `bytes`. Gjenstandsstabelen som NBT.

## menu_set_offers

Endrer hva menyen til en handelsmann selger, der pluginen åpnet den med `offers`. `unsupported` for alle andre.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1548 | 1.900 | server | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_menu_set_offers(uint64_t ctx, uint64_t player, const uint8_t* offers_ptr, size_t offers_len, uint32_t show);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren. |
| `offers` | `bytes` | En NBT-liste med tilbud, hvert slik en landsbyboers lagres. |
| `show` | `bool` | Om spilleren ser dem nå. Betalingen sjekkes mot dem uansett. |

Returnerer 0 når kallet lykkes.

## item_to_packet

En gjenstandsstabel slik en pakke til en klient har den, for en pakke som en plugin skriver: hvor mange, og hvis det ikke er 0 gjenstandens nummer og det den har utover det. `bad_argument` for en som ikke kan leses.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1620 | 1.900 | region, global, worldgen, net, storage, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_item_to_packet(uint64_t ctx, const uint8_t* item_ptr, size_t item_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `item` | `bytes` | Gjenstandsstabelen som NBT, eller ingen byte for ingen. |

Resultat: `bytes`. Bytene dens i pakken.

## item_from_packet

Gjenstandsstabelen som en pakke til en klient har på et sted. `bad_argument` der det ikke er noen.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1621 | 1.900 | region, global, worldgen, net, storage, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_item_from_packet(uint64_t ctx, const uint8_t* data_ptr, size_t data_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `data` | `bytes` | Bytene i pakken fra gjenstandsstabelen og utover. Det kan komme mer etter den. |

Resultat: `bytes`. En NBT-compound: `item`, gjenstandsstabelen som NBT, utelatt for ingen, og `size`, hvor mange av bytene den tok.

## menu_leave

Lukker menyen en spiller har åpen når kallet er ferdig, uten å si fra til klienten. Den fortsetter å vise menyen til en annen åpnes i stedet, så musepekeren blir der den er, eller til `menu_close`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1622 | 1.900 | server | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_menu_leave(uint64_t ctx, uint64_t player);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren. |

Returnerer 0 når kallet lykkes.
