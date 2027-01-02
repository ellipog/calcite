---
title: Hendelsesfunksjoner
description: Abonner på hendelser i serveren, endre eller avbryt dem, og definer pluginens egne hendelser.
---

# Hendelsesfunksjoner

Generert av tools/gen_plugin_abi.calx fra plugins/api/v1/calcite_v1.toml. Ikke rediger filen for hånd.

Abonnement på hendelser, endring og avbryting av den aktive hendelsen og hendelser definert av plugins.

## event_subscribe

Lar pluginen abonnere på en hendelse. Hosten sender bare ut hendelser som minst én plugin abonnerer på, så ubrukte hendelser koster ingenting. Noen hendelser krever en rettighet i tillegg til `events`, og gir `missing_capability` uten den: `action_audit` for `block_break_check`, `block_break_committed`, `item_pickup_committed` og `world_restore_result`, `protect_mining` for `player_break_check` med en prioritet under `observe`, `mine_as_player` for `player_mined` og `player_break_result`, og `virtual` for `virtual_menu`. `player_teleport_result`, `player_drop_result` og `terrain_result` krever også `world_write`. `plugin_broadcast` krever `broadcast_filter`. Abonnement på `service_change` krever også `messaging`. `player_profile_result` trenger også `net_http`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 74 | 1.0 | global, bare i innlastingsfasen | `events` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_event_subscribe(uint64_t ctx, uint32_t event, uint32_t priority, uint64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `event` | `event` | Hendelsens ID. |
| `priority` | [`enum:Priority`](types.md#priority) | Når håndtereren kjører. |

Resultat: [`handle:subscription`](README.md#handles). Abonnementet.

## event_cancel

Avbryter den aktive hendelsen eller opphever avbrytelsen. Hendelsen forblir avbrutt til en senere håndterer eventuelt opphever avbrytelsen. Gir `denied` i en `observe`-håndterer eller når hendelsen ikke kan avbrytes, for eksempel ved enkelte `block_break`-hendelser. Endringene til hver håndterer trer i kraft når den returnerer, uansett om hendelsen til slutt avbrytes. Et veto i `player_break_check`, `block_break_check` eller `player_sign_command` kan ikke oppheves, og et forsøk gir `denied`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 75 | 1.0 | region, global, net, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_event_cancel(uint64_t ctx, uint32_t cancelled);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `cancelled` | `bool` | Om hendelsen er avbrutt. |

Returnerer 0 når kallet lykkes.

## event_cancelled

Om den aktive hendelsen er avbrutt så langt.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 76 | 1.0 | region, global, net, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_event_cancelled(uint64_t ctx);
```

Returnerer 1 for ja og 0 for nei.

## event_set_field

Endrer et skrivbart felt i den aktive hendelsen. Senere håndterere ser endringen, og ved en pluginhendelse ser også den som utløste hendelsen den. Gir `denied` i en `observe`-håndterer, for skrivebeskyttede felt i en pluginhendelse og for felt som ikke lenger kan endres, som `drops` i `block_break` når noen items allerede har spawnet. For innebygde hendelser gir en verdi av feil type eller utenfor feltets grenser `bad_argument`. Det gjør også et item, alene eller i en liste, som er ugyldig eller ikke kan lagres, for eksempel fordi det mangler `id`, er ukjent eller har for dypt nøstede data. `drops` i `block_break`, `entity_death` og `player_death` kan heller ikke ha et verktøy uten holdbarhet igjen. For pluginhendelser gir ukjente feltnavn `not_found` og verdier med feil NBT-tagg `bad_argument`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 77 | 1.0 | region, global, net, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_event_set_field(uint64_t ctx, const uint8_t* field_ptr, size_t field_len, const uint8_t* value_ptr, size_t value_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `field` | `str` | Feltnavnet. |
| `value` | `bytes` | Ny verdi som NBT-taggen felttypen bruker. En tom verdi utelater et valgfritt felt. Felt i pluginhendelser kan ikke utelates. |

Returnerer 0 når kallet lykkes.

## event_define

Definerer en pluginhendelse andre plugins kan abonnere på. Hendelsen beholder ID-en når pluginen lastes på nytt under kjøring. En ny versjon som definerer hendelsen på nytt, kan legge til felt. Fjerner den et felt eller endrer type eller skrivetilgang, avvises den nye versjonen. Ugyldig navn eller skjema gir `bad_argument`. Et navn som pluginen allerede har definert under denne innlastingen, gir `conflict`. Mer enn 256 hendelser definert av samme plugin i denne serverkjøringen gir `budget_exceeded`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 78 | 1.0 | global, bare i innlastingsfasen | `messaging` | `plugin_events` | versjonsuavhengig |

```c
int32_t calcite_v1_event_define(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* schema_ptr, size_t schema_len, uint32_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `name` | `str` | Hendelsens navn i pluginens navnerom. Som for tjenester kan du bruke 1 til 128 tegn fra `a-z`, `0-9`, `_`, `-` og `.`. |
| `schema` | `bytes` | En NBT-compound med én oppføring per felt, opptil 64. Hver oppføring er en compound med `type`, en streng som forteller abonnentene felttypen, og `mutable`, en byte med verdien 1 hvis abonnentene kan endre feltet med `event_set_field`. Uten `mutable` er feltet skrivebeskyttet. |

Resultat: `u32`. Hendelsens ID, minst `plugin_event_base`.

## event_fire

Utløser en hendelse pluginen har definert. Abonnentene kjører i denne konteksten før kallet returnerer, med samme rekkefølge og regler for avbryting som innebygde hendelser. Som ved tjenestekall får hver håndterer høyst tiden som gjenstår for den som utløste hendelsen. Kallkjeden kan være opptil fire nivåer dyp medregnet tjenestekall og utløsning av hendelser. Endringene beholdes bare hvis det utløsende kallet lykkes. Håndterere uten tid igjen eller med en plugin som allerede er i kjeden, hoppes over. Andre plugins sine hendelser og kall fra `mob_ai`, `on_unload` og en tilgangsleverandør gir `denied`. En ukjent hendelse gir `not_found`. Nyttelasten må ha nøyaktig feltene i skjemaet, hvert navn én gang i korteste form, og ingen rå nullbyte i strenger. Den kan være på høyst 1 MiB, og NBT-typen til hver verdi må passe til feltet. Hosten sjekker kjente NBT-typer, også for elementer i lister. Egendefinerte typenavn angir ikke noe bestemt NBT-format. Feil i nyttelasten gir `bad_argument` selv uten abonnenter. Kall fra `on_load` gir `wrong_phase`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 79 | 1.0 | region, global, server, live | `messaging` | `plugin_events` | versjonsuavhengig |

```c
int32_t calcite_v1_event_fire(uint64_t ctx, uint32_t event, const uint8_t* payload_ptr, size_t payload_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `event` | `u32` | ID-en fra `event_define`. |
| `payload` | `bytes` | Feltene som en NBT-compound med alle feltene i skjemaet. |

Resultat: `bytes`. Først én byte med verdien 1 hvis hendelsen endte som avbrutt, ellers 0. Deretter følger feltene slik håndtererne etterlot dem, som en NBT-compound. Hvis ingen håndterer satte et felt, brukes de opprinnelige bytene fra nyttelasten.

## event_lookup

Finner hendelsen til en annen plugin etter navn, slik at du kan abonnere med `event_subscribe`. Har den kallende pluginen en obligatorisk eller valgfri avhengighet til pluginen som definerer hendelsen, lastes sistnevnte først. Gir `not_found` hvis pluginen ikke er lastet eller ikke definerer hendelsen.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 156 | 1.0 | global, bare i innlastingsfasen | `events` | `plugin_events` | versjonsuavhengig |

```c
int32_t calcite_v1_event_lookup(uint64_t ctx, const uint8_t* plugin_ptr, size_t plugin_len, const uint8_t* name_ptr, size_t name_len, uint32_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `plugin` | `str` | ID-en til pluginen som definerer hendelsen. |
| `name` | `str` | Hendelsens navn. |

Resultat: `u32`. Hendelsens ID.

## event_flags

Hva håndtereren kan gjøre med den aktive hendelsen: om den kan avbryte den eller endre et av feltene, og om hendelsen er avbrutt så langt. Les dette før en handling som forutsetter at hendelsen avbrytes, siden noen hendelser ikke alltid kan avbrytes, for eksempel `block_break`. En `observe`-håndterer får verken `cancellable` eller `writable`. Gir `wrong_phase` utenfor en hendelseshåndterer.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 275 | 1.17 | region, global, net, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_event_flags(uint64_t ctx, uint32_t* out);
```

Resultat: [`enum:EventFlag`](types.md#eventflag). Bitene i `EventFlag`.

## event_subscribe_filtered

Abonnerer på en hendelse for entitetene et filter slipper gjennom, så håndtereren ikke kalles for de andre. Det virker for `entity_death`, `entity_land`, `mob_block_contact`, `player_attack_entity`, `player_spin_contact`, `player_interact_entity`, `effect_apply`, `entity_effect_tick`, `sulfur_launch`, `projectile_hit`, `projectile_enter_liquid`, `portal_use` og `portal_exit`, og gir `bad_argument` for andre hendelser. For begge prosjektilhendelsene sjekker filteret selve prosjektilet. En plugin kan abonnere på en hendelse én gang per prioritet, med eller uten filter. Andre gang returneres `conflict`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 439 | 1.43 | global, bare i innlastingsfasen | `events` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_event_subscribe_filtered(uint64_t ctx, uint32_t event, uint32_t priority, uint64_t filter, uint64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `event` | `event` | ID-en til hendelsen. |
| `priority` | [`enum:Priority`](types.md#priority) | Når håndtereren kjører. |
| `filter` | [`handle:filter`](README.md#handles) | Filteret, et av pluginens egne. |

Resultat: [`handle:subscription`](README.md#handles). Abonnementet.

## event_set_required

Om spillere kan fortsette å bryte blokker uten pluginens `player_break_check`-håndterer med prioriteten `priority` når pluginen er slått av. En håndterer er påkrevd med mindre dette kallet sier noe annet: Så lenge pluginen er slått av, avvises hvert brudd til serveren starter på nytt. Med `required` false går bruddene videre uten den. Mens pluginen kjører, avviser et mislykket kall til håndtereren fortsatt det bruddet. Gir `unsupported` for en annen hendelse, `bad_argument` for `observe`, som aldri stopper et brudd, og `not_found` hvis pluginen ikke abonnerer med `priority`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 443 | 1.47 | global, bare i innlastingsfasen | `events` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_event_set_required(uint64_t ctx, uint32_t event, uint32_t priority, uint32_t required);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `event` | `event` | ID-en til `player_break_check`. |
| `priority` | [`enum:Priority`](types.md#priority) | Prioriteten håndtereren abonnerer med. |
| `required` | `bool` | Om brudd avvises uten håndtereren. |

Returnerer 0 når kallet lykkes.

## event_mend_plan

Under `item_mend` kan du se forslaget for dette trinnet med alle endringer hittil i mål, mengde og gjenværende erfaring. Avbrytes reparasjonen eller er målet ugyldig, brukes ingen erfaring. Utenfor hendelsen returneres `wrong_phase`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 514 | 1.137 | region, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_event_mend_plan(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: `bytes`. En navnløs NBT-sammensetning med Int-feltene `target`, `amount`, `spent` og `left` og Byte-feltet `cancelled`. Mengden begrenses av skaden på målet. Senere behandlere kan endre forslaget.

## event_levels

Sier på hvilke av de seks nivåene i `EventLevel` pluginen hører en innebygd hendelse den abonnerer på, i stedet for prioritetene i `event_subscribe`. Det gjelder fra kallet er over, også mens serveren kjører, og et tomt sett gjør at pluginen ikke kalles for hendelsen. På samme nivå går handlere i den rekkefølgen de kom. `early`, `normal` og `late` er de samme som i `Priority`, og `observe` kommer etter alle seks. Hvert kall sier hvilke nivåer det gjelder: Målet er hendelsens ID pluss settet ganger 2^40. Nivåer som følger etter hverandre uten at andre lytter imellom, kommer i ett kall. En `@on`-håndterer for hendelsen kalles for hvert av dem.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 754 | 1.193 | region, global, net, server, live | `events` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_event_levels(uint64_t ctx, uint32_t event, uint32_t levels);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `event` | `event` | Hendelsens ID. En plugins egen hendelse gir `bad_argument`, og en pluginen ikke abonnerer på, gir `not_found`. |
| `levels` | [`enum:EventLevel`](types.md#eventlevel) | Bitene i `EventLevel`, 0 for ingen. Andre biter gir `bad_argument`. |

Returnerer 0 når kallet lykkes.
