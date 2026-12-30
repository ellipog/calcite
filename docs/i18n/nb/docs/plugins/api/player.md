---
title: Spillere
description: Finn spillere, les navn og posisjon, og send dem meldinger, teleporter, helbred eller endre dem.
---

# Spillere

Generert av tools/gen_plugin_abi.calx fra plugins/api/v1/calcite_v1.toml. Ikke rediger filen for hånd.

Spillere via handles, med navn, posisjoner, meldinger, teleportering, spillmoduser og tilkoblinger.

## player_by_uuid

En spiller serveren kjenner, pålogget eller frakoblet, slått opp etter UUID.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 25 | 1.0 | region, global, net, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_by_uuid(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len, uint64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | UUID-en. |

Resultat: [`handle:player`](README.md#handles). Spilleren.

## player_by_name

En spiller serveren kjenner, slått opp etter navn uten å skille mellom store og små bokstaver.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 26 | 1.0 | region, global, net, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_by_name(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `name` | `str` | Navnet. |

Resultat: [`handle:player`](README.md#handles). Spilleren.

## player_name

Spillerens navn.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 27 | 1.0 | region, global, net, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_name(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren. |

Resultat: `str`. Navnet.

## player_uuid

Spillerens UUID.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 28 | 1.0 | region, global, net, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_uuid(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren. |

Resultat: [`layout:Uuid`](types.md#uuid). UUID-en.

## player_online

Om spilleren var pålogget ved starten av denne ticken.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 29 | 1.0 | region, global, net, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_online(uint64_t ctx, uint64_t player);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren. |

Returnerer 1 for ja og 0 for nei.

## player_send

Sender spilleren en systemmelding eller en linje over hotbaren.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 30 | 1.0 | region, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_send(uint64_t ctx, uint64_t player, const uint8_t* text_ptr, size_t text_len, uint32_t overlay);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren i denne regionen. |
| `text` | `bytes` | Meldingen som en NBT-tekstkomponent. |
| `overlay` | `bool` | Vis meldingen over hotbaren i stedet for i chatten. |

Returnerer 0 når kallet lykkes.

## player_location

Hvor spilleren er og hvilken vei spilleren ser.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 31 | 1.0 | region, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_location(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren i denne regionen. |

Resultat: [`layout:Location`](types.md#location). Posisjonen og retningen.

## player_teleport

Ber om å teleportere spilleren. Innenfor regionen skjer det med en gang. Ellers overføres spilleren ved barrieren etter at chunkene på målstedet er lastet.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 32 | 1.0 | region, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_teleport(uint64_t ctx, uint64_t player, const uint8_t* to_ptr, size_t to_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren i denne regionen. |
| `to` | [`layout:Location`](types.md#location) | Målposisjon. |

Returnerer 0 når kallet lykkes.

## player_game_mode

Spillerens spillmodus.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 33 | 1.0 | region, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_game_mode(uint64_t ctx, uint64_t player, uint32_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren i denne regionen. |

Resultat: [`enum:GameMode`](types.md#gamemode). Spillmodusen.

## player_set_game_mode

Endrer spillerens spillmodus slik `/gamemode` gjør.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 34 | 1.0 | region, server, live | `player_admin` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_set_game_mode(uint64_t ctx, uint64_t player, uint32_t mode);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren i denne regionen. |
| `mode` | [`enum:GameMode`](types.md#gamemode) | Den nye spillmodusen. |

Returnerer 0 når kallet lykkes.

## player_kick

Kobler fra en spiller med en grunn, som `/kick` gjør. Frakoblingen settes i kø: når håndtereren eller callbacken som gjorde kallet returnerer, fyrer `player_kick` som for `/kick`, og en avbrudd beholder spilleren her. Kalleren ser utfallet i sin egen `player_kick`-håndterer.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 35 | 1.0 | region, net, server, live | `player_admin` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_kick(uint64_t ctx, uint64_t player, const uint8_t* reason_ptr, size_t reason_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren. |
| `reason` | `bytes` | Begrunnelsen som en NBT-tekstkomponent. |

Returnerer 0 når kallet lykkes.

## player_locale

Språket spillerens klient er satt til.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 36 | 1.0 | region, net, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_locale(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren. |

Resultat: `str`. Språkkoden, for eksempel `en_us`.

## player_inventory

Spillerens eget inventar har 41 plasser. Plass 0–8 er hotbaren, 9–35 er resten, 36–39 er føtter, bein, bryst og hode, og 40 er den andre hånden. Endringer trer i kraft når kallet returnerer.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 37 | 1.0 | region, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_inventory(uint64_t ctx, uint64_t player, uint64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren i denne regionen. |

Resultat: [`handle:inventory`](README.md#handles). Inventaret, gyldig under dette kallet.

## player_connection

Spillerens tilkobling for egendefinerte nyttelaster og råpakker.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 38 | 1.0 | region, net, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_connection(uint64_t ctx, uint64_t player, uint64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren. |

Resultat: [`handle:connection`](README.md#handles). Tilkoblingen.

## player_transfer

Sender spilleren til en annen server slik `/transfer` gjør. Overføringen legges i kø. Når håndtereren eller callbacken som utførte kallet, returnerer, utløses `player_transfer` som ved `/transfer`. Avbrytes hendelsen, droppes overføringen. Den som kalte funksjonen, ser utfallet i sin egen `player_transfer`-håndterer.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 39 | 1.0 | region, server, live | `player_admin` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_transfer(uint64_t ctx, uint64_t player, const uint8_t* server_ptr, size_t server_len, uint32_t port);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren i denne regionen. |
| `server` | `str` | Serverens vertsnavn eller adresse. |
| `port` | `u32` | Serverens port. |

Returnerer 0 når kallet lykkes.

## team_create

Legger opprettelse av et varig lag på poengtavlen i kø hvis laget mangler.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 137 | 1.0 | global, region, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_team_create(uint64_t ctx, const uint8_t* team_ptr, size_t team_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `team` | `str` | Lagnavn med 1–16 ASCII-tegn. Bruk bokstaver, tall, punktum, understrek eller bindestrek. |

Returnerer 0 når kallet lykkes.

## team_remove

Legger fjerning av et eksisterende lag og alle medlemskapene i kø hvis laget finnes.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 138 | 1.0 | global, region, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_team_remove(uint64_t ctx, const uint8_t* team_ptr, size_t team_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `team` | `str` | Lagnavn. |

Returnerer 0 når kallet lykkes.

## team_format

Legger formatering av et faktisk lag i kø. Manglende lag ignoreres. Andre laginnstillinger beholdes.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 139 | 1.0 | global, region, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_team_format(uint64_t ctx, const uint8_t* team_ptr, size_t team_len, int32_t color, const uint8_t* prefix_ptr, size_t prefix_len, const uint8_t* suffix_ptr, size_t suffix_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `team` | `str` | Lagnavn. |
| `color` | `i32` | Vanilla-farge fra 0 til 15, eller -1 for å nullstille. |
| `prefix` | `str` | Markering før navnet på hvert medlem, opptil 256 byte. |
| `suffix` | `str` | Markering etter navnet på hvert medlem, opptil 256 byte. |

Returnerer 0 når kallet lykkes.

## player_set_team

Legger en endring av faktisk lagmedlemskap i kø. Dette erstatter eventuelt tidligere lag. Manglende lag ignoreres.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 140 | 1.0 | global, region, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_set_team(uint64_t ctx, uint64_t player, const uint8_t* team_ptr, size_t team_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Pålogget spiller. |
| `team` | `str` | Lagnavn, eller tomt for å forlate laget. |

Returnerer 0 når kallet lykkes.

## player_set_prefix

Legger et prefiks for denne økten i kø. Det vises ved avsenderen i chatten, i tab-listen og som egen tekst over hodet. Lag og signert innhold forblir uendret.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 141 | 1.0 | global, region, server, live | `virtual` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_set_prefix(uint64_t ctx, uint64_t player, const uint8_t* prefix_ptr, size_t prefix_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Pålogget spiller. |
| `prefix` | `str` | Markering på opptil 256 byte, eller tomt for å fjerne prefikset ditt. |

Returnerer 0 når kallet lykkes.

## player_set_op_level

Legger et midlertidig op-nivå i kø. Det gjelder til det fjernes, spilleren kobler fra eller pluginen lastes ut. Skriver ikke til ops.json.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 142 | 1.0 | global, region, server, live | `session_op` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_set_op_level(uint64_t ctx, uint64_t player, int32_t level);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Pålogget spiller. |
| `level` | `i32` | Gjeldende op-nivå fra 0 til 4. |

Returnerer 0 når kallet lykkes.

## player_clear_op_level

Legger fjerning av overstyringen din i kø, slik at det gjeldende permanente op-nivået tas i bruk igjen.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 143 | 1.0 | global, region, server, live | `session_op` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_clear_op_level(uint64_t ctx, uint64_t player);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Pålogget spiller. |

Returnerer 0 når kallet lykkes.

## player_entity

Returnerer entiteten til en lokal spiller for `entity_snapshot`. Handlet blir ugyldig når spilleren respawner, bytter verden eller kobler fra. De andre entitetskallene godtar det også, unntatt `entity_remove`, `entity_nbt_merge` og `entity_nbt_remove`, som gir `denied` for en spiller.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 144 | 1.0 | region, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_entity(uint64_t ctx, uint64_t player, uint64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren i denne regionen. |

Resultat: [`handle:entity`](README.md#handles). Spillerens entitet.

## player_abilities

Spillerens evner omfatter flytillatelse, om spilleren flyr, om spilleren er usårbar, samt flyhastighet og gangfart.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 145 | 1.0 | region, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_abilities(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren i denne regionen. |

Resultat: [`layout:Abilities`](types.md#abilities). Evnene.

## player_set_abilities

Endrer spillerens evner og sender dem til klienten når kallet lykkes. Lesing gjenspeiler endringer i evner og spillmodus i rekkefølgen kallene ble gjort. Bytte av spillmodus oppdaterer flaggene og beholder begge hastighetene. Ved bytte til creative sjekker serveren om spilleren kan lande nær bakken når endringen trer i kraft.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 146 | 1.0 | region, server, live | `player_admin` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_set_abilities(uint64_t ctx, uint64_t player, const uint8_t* abilities_ptr, size_t abilities_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren i denne regionen. |
| `abilities` | [`layout:Abilities`](types.md#abilities) | Bare bit 0–3 er gyldige. Spilleren må ha flytillatelse for å fly. Begge hastighetene må være endelige tall fra og med 0 til og med 1. |

Returnerer 0 når kallet lykkes.

## player_heal

Helbreder en levende spiller i regionen når kallet lykkes, opptil spillerens gjeldende maksimale helse. Den vanlige ticken for spilleren sender eventuelle endringer i helse til klienten.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 164 | 1.0 | region, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_heal(uint64_t ctx, uint64_t player, float amount);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren i denne regionen. |
| `amount` | `f32` | Antall helsepoeng som skal legges til. Må være et endelig, ikke-negativt tall. Gjenoppliver ikke en død spiller. |

Returnerer 0 når kallet lykkes.

## player_play_sound

Sender en lyd bare til denne spilleren i den kallende regionen. Serveren sjekker ikke avstanden.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 166 | 1.0 | region, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_play_sound(uint64_t ctx, uint64_t player, uint64_t sound, const uint8_t* at_ptr, size_t at_len, float volume, float pitch);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren som mottar effekten. |
| `sound` | [`handle:registry_entry`](README.md#handles) | Lydhendelsen. |
| `at` | [`layout:Vec3`](types.md#vec3) | Posisjonen i spillerens verden. |
| `volume` | `f32` | Volum. 1 er normalt. |
| `pitch` | `f32` | Tonehøyde. 1 er normalt. |

Returnerer 0 når kallet lykkes.

## player_particles

Sender partikler bare til denne spilleren i den kallende regionen. Serveren sjekker ikke avstanden. Partikkeltyper med tilleggsvalg gir `unsupported`: vis dem med `particle_show`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 167 | 1.0 | region, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_particles(uint64_t ctx, uint64_t player, uint64_t particle, const uint8_t* at_ptr, size_t at_len, const uint8_t* spread_ptr, size_t spread_len, int32_t count, float speed);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren som mottar effekten. |
| `particle` | [`handle:registry_entry`](README.md#handles) | Partikkeltypen. |
| `at` | [`layout:Vec3`](types.md#vec3) | Posisjonen i spillerens verden. |
| `spread` | [`layout:Vec3`](types.md#vec3) | Spredningen langs hver akse. |
| `count` | `i32` | Antall. |
| `speed` | `f32` | Farten. |

Returnerer 0 når kallet lykkes.

## player_prefix

Leser gjeldende pluginprefiks fra øyeblikksbildet av spilleren, med midlertidige lag foran grunnprefikset. Tar ikke med formatering fra lag på poengtavlen eller endringer som står i kø.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 172 | 1.0 | global, region, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_prefix(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Pålogget spiller. |

Resultat: `bytes`. Prefikset som en NBT-tekstkomponent, eller en tom tekstkomponent hvis prefikset mangler.

## player_set_prefix_layer

Legger et midlertidig lag for den kallende pluginen i kø. Det siste laget som ble lagt til, kommer først. Oppdaterer du et lag, beholder det plassen sin. Lagene vises før grunnprefikset og fjernes når spilleren kobler fra, pluginen lastes ut eller pluginen lastes på nytt uten feil.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 173 | 1.0 | global, region, server, live | `virtual` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_set_prefix_layer(uint64_t ctx, uint64_t player, const uint8_t* prefix_ptr, size_t prefix_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Pålogget spiller. |
| `prefix` | `str` | Markering på opptil 256 byte, eller tomt for å fjerne bare ditt lag. |

Returnerer 0 når kallet lykkes.

## connection_player

Spilleren på den aktive tilkoblingen i spilltilstanden, for eksempel den som sendte en egendefinert nyttelast. Handlet har samme plass og generasjon som tilkoblingen.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 174 | 1.0 | net | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_connection_player(uint64_t ctx, uint64_t connection, uint64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Den aktive tilkoblingen. |

Resultat: [`handle:player`](README.md#handles). Spilleren.

## player_merchant

Handelsmannen spilleren har handelsmenyen åpen hos. Gir `not_found` hvis ingen handelsmeny er åpen.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 175 | 1.0 | region, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_merchant(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren i denne regionen. |

Resultat: [`layout:Merchant`](types.md#merchant). Handelsmannen.

## player_merchant_reset

Trekker nye tilbud for landsbyboeren spilleren har handelsmenyen åpen hos, slik vanilla trekker de første tilbudene basert på yrke og nivå. Viser dem til spilleren når kallet returnerer, hvis menyen fortsatt er åpen. Gir `not_found` hvis ingen meny er åpen, og `bad_argument` for en omreisende handelsmann.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 176 | 1.0 | region, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_merchant_reset(uint64_t ctx, uint64_t player);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren i denne regionen. |

Returnerer 0 når kallet lykkes.

## player_give_experience

Gir en levende spiller i denne regionen erfaringspoeng når kallet lykkes, slik `/xp add <player> <points> points` gjør. Nivået, erfaringslinjen og totalen oppdateres og sendes til klienten igjen.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 177 | 1.0 | region, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_give_experience(uint64_t ctx, uint64_t player, int32_t points);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren i denne regionen. |
| `points` | `i32` | Erfaringspoeng som skal legges til. Et negativt tall trekker fra poeng ned til 0. |

Returnerer 0 når kallet lykkes.

## player_send_title

Sender først tidsinnstillinger og deretter undertittel og tittel til én spiller når kallet lykkes.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 185 | 1.1 | region, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_send_title(uint64_t ctx, uint64_t player, const uint8_t* title_ptr, size_t title_len, const uint8_t* subtitle_ptr, size_t subtitle_len, int32_t fade_in, int32_t stay, int32_t fade_out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren i denne regionen. |
| `title` | `bytes` | Tittel som en NBT-tekstkomponent. Send en tom bytesekvens for å beholde tittelen. |
| `subtitle` | `bytes` | Undertittel som en NBT-tekstkomponent. Send en tom bytesekvens for å beholde undertittelen. |
| `fade_in` | `i32` | Antall tick for inntoning, minst 0. |
| `stay` | `i32` | Antall tick teksten skal vises, minst 0. |
| `fade_out` | `i32` | Antall tick for uttoning, minst 0. |

Returnerer 0 når kallet lykkes.

## player_clear_title

Fjerner tittelen og undertittelen for én spiller når kallet lykkes.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 186 | 1.1 | region, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_clear_title(uint64_t ctx, uint64_t player, uint32_t reset);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren i denne regionen. |
| `reset` | `bool` | Tilbakestill også tidsinnstillingene til klientens standardverdier. |

Returnerer 0 når kallet lykkes.

## player_food

Leser spillerens matnivå og metning, inkludert endringer som er lagt klare i dette kallet.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 187 | 1.1 | region, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_food(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren i denne regionen. |

Resultat: [`layout:FoodStatus`](types.md#foodstatus). Matnivå og metning.

## player_set_food

Setter matnivå og metning når kallet lykkes, og synkroniserer klienten. Utmattelsen endres ikke.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 188 | 1.1 | region, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_set_food(uint64_t ctx, uint64_t player, int32_t food, float saturation);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren i denne regionen. |
| `food` | `i32` | Matnivå fra 0 til 20. |
| `saturation` | `f32` | Metning fra 0 til og med matnivået. |

Returnerer 0 når kallet lykkes.

## player_open_book

Åpner en ferdigskrevet bok for én spiller når kallet lykkes, uten å endre inventaret. Klienten sender ingen hendelse når spilleren blar eller lukker boken.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 189 | 1.1 | region, server, live | `virtual` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_open_book(uint64_t ctx, uint64_t player, const uint8_t* book_ptr, size_t book_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren i denne regionen. |
| `book` | `bytes` | En itemstabel med en ferdigskrevet bok som navnløs NBT-compound med written_book_content. Sidene sendes slik de er. |

Returnerer 0 når kallet lykkes.

## player_selected_slot

Plassen spilleren har valgt på hotbaren (0–8, som på hotbaren i `player_inventory`).

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 198 | 1.1 | region, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_selected_slot(uint64_t ctx, uint64_t player, uint32_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren i denne regionen. |

Resultat: `u32`. Indeksen til den valgte plassen på hotbaren, fra 0 til 8.

## player_ban_create

Banner en spiller etter en vellykket global kommando eller planlagt callback. En pålogget spiller blir også koblet fra. En aktiv ban eller en annen ventende endring for samme spiller gir conflict.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 202 | 1.1 | global, server, live | `moderation` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_ban_create(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len, const uint8_t* name_ptr, size_t name_len, int64_t expires, const uint8_t* reason_ptr, size_t reason_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | Spillerens UUID. |
| `name` | `str` | Spillerens navn. |
| `expires` | `i64` | Utløpstid i millisekunder siden Unix-epoken, eller null for en permanent ban. Tiden rundes opp til nærmeste hele sekund ved lagring. |
| `reason` | `str` | Grunnen til at spilleren er bannet, eller en tom streng for å bruke standardgrunnen. |

Returnerer 0 når kallet lykkes.

## player_ban_read

Leser spillerens aktive ban under en global kommando eller planlagt callback. Ventende endringer tas ikke med. Gir not_found hvis spilleren ikke er bannet.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 203 | 1.1 | global, server, live | `moderation` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_ban_read(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | Spillerens UUID. |

Resultat: `bytes`. En NBT-compound med strengene entry, name og source, created i millisekunder siden Unix-epoken og eventuelt expires i samme tidsformat og reason. Strengen entry er bare gyldig fram til serveren starter på nytt.

## player_ban_pardon

Opphever en ban etter en vellykket global kommando eller planlagt callback hvis samme oppføring fortsatt er aktiv. Gir not_found hvis spilleren ikke er bannet, og conflict ved en annen oppføring eller en annen ventende endring.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 204 | 1.1 | global, server, live | `moderation` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_ban_pardon(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len, const uint8_t* entry_ptr, size_t entry_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | Spillerens UUID. |
| `entry` | `str` | Strengen entry fra player_ban_read. |

Returnerer 0 når kallet lykkes.

## player_skin

Leser den synlige teksturegenskapen til en tilkoblet spiller fra det siste øyeblikksbildet. Ventende endringer er utelatt. Bruk `kit.player_head` for å få ett hode med dette utseendet eller et vanlig hode hvis egenskapen mangler.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 234 | 1.6 | global, region, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_skin(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Tilkoblet spiller. |

Resultat: `bytes`. Et navnløst NBT-objekt med strengen value og eventuelt strengen signature, eller et tomt objekt for standardutseendet.

## player_set_skin

Legger et midlertidig teksturlag for denne pluginen i kø. Nye lag kommer først. Oppdateringer beholder plassen. Andre klienter kan avvise teksturen eller signaturen. Kontoen endres ikke, og spilleren tvinges ikke til å respawne lokalt. Spillerens egen klient mottar endringen når spilleren respawner eller bytter dimensjon på vanlig måte utenfor spectator.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 235 | 1.6 | global, region, server, live | `virtual` | `virtual` | versjonsuavhengig |

```c
int32_t calcite_v1_player_set_skin(uint64_t ctx, uint64_t player, const uint8_t* skin_ptr, size_t skin_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Tilkoblet spiller. |
| `skin` | `bytes` | Navnløst NBT-objekt med value og eventuelt signature i Base64. Bruk en vanlig teksturegenskap med nettadresser til Minecraft-teksturer. |

Returnerer 0 når kallet lykkes.

## player_reset_skin

Fjerner bare teksturlaget til denne pluginen. Lag utløper også ved frakobling, avlasting og vellykket omlasting.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 236 | 1.6 | global, region, server, live | `virtual` | `virtual` | versjonsuavhengig |

```c
int32_t calcite_v1_player_reset_skin(uint64_t ctx, uint64_t player);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Tilkoblet spiller. |

Returnerer 0 når kallet lykkes.

## player_experience

Leser spillerens bekreftede erfaring ved starten av denne callbacken. Ventende endringer er utelatt.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 241 | 1.6 | region, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_experience(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren i denne regionen. |

Resultat: [`layout:ExperienceStatus`](types.md#experiencestatus). Nivå, fremdrift og lagret totalsum.

## player_advancement_done

Sjekker om spilleren har fullført en advancement. Returnerer `bad_argument` ved ugyldig ID og `not_found` ved ukjent advancement.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 242 | 1.6 | region, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_advancement_done(uint64_t ctx, uint64_t player, const uint8_t* id_ptr, size_t id_len, uint32_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren i denne regionen. |
| `id` | `str` | ID for advancementen. Standard navnerom er `minecraft`. |

Resultat: `bool`. Sann hvis det er fullført, usann hvis det finnes, men er ufullført.

## player_teleport_cost

Legger en teleportering i kø og trekker nivåer bare når flyttingen lykkes. Null bruker `player_teleport`. Ved positiv pris avbrytes reisen uten trekk hvis målverdenen endres, en målchunk ikke er lastet inn, eller spilleren mangler nivåer ved flytting. Koordinater i den angitte verdenen kan endres.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 243 | 1.6 | region, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_teleport_cost(uint64_t ctx, uint64_t player, const uint8_t* to_ptr, size_t to_len, int32_t levels);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren i denne regionen. |
| `to` | [`layout:Location`](types.md#location) | Målposisjon. |
| `levels` | `i32` | Antall nivåer å trekke. Negativ pris gir `bad_argument`. |

Returnerer 0 når kallet lykkes.

## player_equipment_effects

Erstatter de passive bonusene fra denne pluginen for gjeldende player_equipment_changed. Vanlige effekter av samme type har forrang. Blant utstyrsbonusene vinner høyeste forsterker. Bonusene lagres aldri og opphører ved utstyrsbytte, død, frakobling, tap av tilgang eller ny innlasting. Utdaterte endringer i køen forkastes.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 247 | 1.7 | region, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_equipment_effects(uint64_t ctx, uint64_t player, int64_t revision, const uint8_t* rows_ptr, size_t rows_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren i denne utstyrshendelsen. |
| `revision` | `i64` | Den positive revisjonen fra gjeldende hendelse. |
| `rows` | `bytes` | Sammensatt NBT-tagg med opptil åtte effekt-ID-er fra minecraft og forsterkere av typen Int fra 0 til 255. En tom tagg fjerner bonusene. Støttede effekter (speed, haste, strength, jump_boost, resistance, fire_resistance, water_breathing, night_vision, slow_falling, dolphins_grace). |

Returnerer 0 når kallet lykkes.

## player_mining_views

Les opptil 32 nylige gruveobservasjoner for en tilkoblet spiller i denne regionen. En pakke i køen bekrefter verken mottak, hva spilleren så, eller hensikten. Manglende opplysninger forblir ukjente.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 253 | 1.9 | region, server, live | `mining_observer` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_mining_views(uint64_t ctx, uint64_t player, int64_t after, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren som er tilkoblet i denne regionen. |
| `after` | `i64` | Les etter dette sekvensnummeret. Begynn på null. Negative verdier er ugyldige. |

Resultat: `bytes`. En navnløs NBT-compound med økt, verden, markør, tegn på hull og ordnede oppføringer. Hendelsesguiden beskriver feltene.

## mining_visibility_settings

Les gjeldende innstillinger for malmsynlighet uten å vise verdensfrø eller nøkler til lokkeblokker.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 254 | 1.9 | global, region, server, live | `mining_observer` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_mining_visibility_settings(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: `bytes`. En navnløs NBT-compound med innstillingene.

## mining_visibility_stats

Les samlede tellere for malmsynlighet uten spilleridentiteter eller posisjoner.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 255 | 1.9 | global, region, server, live | `mining_observer` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_mining_visibility_stats(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: `bytes`. En navnløs NBT-compound med tellerne.

## player_visibility_profile

Les synlighetsprofilen og tilgjengelige begrensninger i regionen.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 256 | 1.9 | region, server, live | `visibility_control` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_visibility_profile(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spillerens gjeldende økt. |

Resultat: `bytes`. Navnløs NBT-struktur med verden, revisjon, profil, gjenstående tick, stråler, lokkeblokker og støtte for streng modus.

## player_set_visibility_profile

Legg en midlertidig strengere profil i kø med revisjonen fra `player_visibility_profile`. Bare pluginen som eier profilen, kan fornye eller fjerne den. Operatørens verdensinnstillinger er fortsatt minstevernet. Les på nytt i neste ramme for å bekrefte.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 257 | 1.9 | region, server, live | `visibility_control` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_set_visibility_profile(uint64_t ctx, uint64_t player, int64_t revision, uint32_t profile, int32_t ticks);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spillerens gjeldende økt. |
| `revision` | `i64` | Gjeldende revisjon i verdenen. Avvik gir conflict. |
| `profile` | [`enum:VisibilityProfile`](types.md#visibilityprofile) | `ordinary` fjerner din egen profil. En verdi denne serveren ikke har, gir `bad_argument`, og `strict_rays` uten `hide-ores-raycast` gir `unsupported`. |
| `ticks` | `i32` | Hvor lenge profilen varer, 1 til 1200 serverticker, eller 0 for fjerning. |

Returnerer 0 når kallet lykkes.

## player_set_time

Viser én spiller en egen tid på døgnet, på standardklokken i verdenen spilleren er i, når kallet lykkes. Ingenting endres for serveren eller andre. Det varer til tiden settes igjen, spilleren går, serveren starter på nytt eller pluginen stopper eller lastes på nytt. Setter to plugins den, gjelder den siste.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 265 | 1.11 | region, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_set_time(uint64_t ctx, uint64_t player, int32_t mode, int32_t ticks);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren i denne regionen. |
| `mode` | `i32` | 0 for verdenens tid, 1 for å holde den på `ticks`, eller 2 for `ticks` foran verdenens. |
| `ticks` | `i32` | Klokketicks, 24 000 på et døgn, under null bare i modus 2. Ignoreres i modus 0. |

Returnerer 0 når kallet lykkes.

## player_set_weather

Viser én spiller et eget vær, i verdener som har vær, når kallet lykkes. Ingenting endres for serveren eller andre, og lynet slår fortsatt ned der det gjør. Det varer like lenge som `player_set_time`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 266 | 1.11 | region, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_set_weather(uint64_t ctx, uint64_t player, int32_t weather);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren i denne regionen. |
| `weather` | `i32` | 0 klart, 1 regn, 2 torden, eller -1 for verdenens. |

Returnerer 0 når kallet lykkes.

## player_teleport_cost_points

`player_teleport_cost` med prisen i erfaringspoeng, som er verdt det samme på alle nivåer. Spilleren kan bruke poengene opp til nivået sitt og dem i erfaringslinjen, ikke den lagrede totalen. Poengene trekkes bare når flyttingen lykkes. Null bruker `player_teleport`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 270 | 1.15 | region, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_teleport_cost_points(uint64_t ctx, uint64_t player, const uint8_t* to_ptr, size_t to_len, int32_t points);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren i denne regionen. |
| `to` | [`layout:Location`](types.md#location) | Målposisjon. |
| `points` | `i32` | Antall poeng å trekke. Negativ pris gir `bad_argument`. |

Returnerer 0 når kallet lykkes.

## player_give_levels

Gir en levende spiller i denne regionen hele nivåer når kallet lykkes, slik `/xp add <player> <levels> levels` gjør. Erfaringslinjen er like full som før.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 271 | 1.15 | region, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_give_levels(uint64_t ctx, uint64_t player, int32_t levels);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren i denne regionen. |
| `levels` | `i32` | Nivåer som skal legges til. Et negativt tall fjerner nivåer. Fjernes flere enn spilleren har, blir det nivå 0 og en tom linje. |

Returnerer 0 når kallet lykkes.

## player_set_experience

Erstatter nivået, erfaringslinjen og den lagrede totalen til en levende spiller når kallet lykkes, og sender dem til klienten. Det `player_experience` leste tidligere, gjenopprettes nøyaktig. Spiller ingen nivålyd.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 272 | 1.15 | region, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_set_experience(uint64_t ctx, uint64_t player, const uint8_t* experience_ptr, size_t experience_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren i denne regionen. |
| `experience` | [`layout:ExperienceStatus`](types.md#experiencestatus) | Nivå fra 0 til 238609311, fremdrift fra 0 og under 1, og en total på minst 0. |

Returnerer 0 når kallet lykkes.

## player_show_experience

Viser en spiller et annet nivå og en annen erfaringslinje, for eksempel en nedtelling, uten å endre erfaringen. Det blir stående til den virkelige erfaringen sendes neste gang, som når den endres eller spilleren gjenoppstår. Vis det `player_experience` leser, for å sette den tilbake.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 273 | 1.15 | region, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_show_experience(uint64_t ctx, uint64_t player, int32_t level, float progress);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren i denne regionen. |
| `level` | `i32` | Nivået som vises, minst 0. Med 0 vises ikke noe tall. |
| `progress` | `f32` | Hvor full linjen vises, fra 0 til 1. |

Returnerer 0 når kallet lykkes.

## player_has_played

Om en spiller har vært på denne serveren før, pålogget eller ikke: Spilleren har lagrede data, eller hadde det ved innlogging. `player_by_name` og `player_uuid` gir UUID-en til en spiller som ikke er pålogget.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 282 | 1.20 | server | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_has_played(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | UUID-en til spilleren. |

Returnerer 1 for ja og 0 for nei.

## player_op_level

Operatørnivået til en spiller, pålogget eller ikke.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 296 | 1.20 | region, global, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_op_level(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | UUID-en til spilleren. |

Returnerer antallet. 1 til 4, eller 0 for en spiller som ikke er operatør.

## player_sound

Spiller en lyd for én spiller, med samme navn som i `/playsound`, så en lyd som bare finnes i en resource pack virker også.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 297 | 1.20 | region, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_sound(uint64_t ctx, uint64_t player, const uint8_t* sound_ptr, size_t sound_len, uint32_t category, const uint8_t* at_ptr, size_t at_len, float volume, float pitch);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren. |
| `sound` | `str` | ID-en til lyden, for eksempel `minecraft:entity.enderman.teleport`. |
| `category` | [`enum:SoundCategory`](types.md#soundcategory) | Glidebryteren den spilles under. |
| `at` | [`layout:Vec3`](types.md#vec3) | Hvor i verdenen til spilleren. |
| `volume` | `f32` | Volum, 1 for normalt. |
| `pitch` | `f32` | Tonehøyde, 1 for normal. |

Returnerer 0 når kallet lykkes.

## player_move_by

Flytter en spiller et stykke i verdenen de er i, slik `/tp @s ~100 ~ ~` gjør. Klienten legger det til der den er akkurat da, og fortsetter å gå og se seg rundt som før, noe `player_teleport` stopper. Ellers virker den som `player_teleport`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 424 | 1.24 | region, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_move_by(uint64_t ctx, uint64_t player, const uint8_t* by_ptr, size_t by_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren i denne regionen. |
| `by` | [`layout:Vec3`](types.md#vec3) | Hvor langt langs hver akse. |

Returnerer 0 når kallet lykkes.

## player_set_suffix

Legger markering i kø som vises etter navnet på en spiller, både for avsenderen i chatten og i tab-listen, bak det et lag legger til navnet. I teksten over hodet, som er en egen linje over navnet, står det etter prefikset. Lag og signerte meldinger forblir som de er. Bare suffikset fra én plugin vises om gangen: å sette et erstatter det fra en annen plugin. Det overlever at pluginen lastes på nytt, og forsvinner når spilleren kobler fra eller pluginen slås av.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 429 | 1.29 | global, region, server, live | `virtual` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_set_suffix(uint64_t ctx, uint64_t player, const uint8_t* suffix_ptr, size_t suffix_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Pålogget spiller. |
| `suffix` | `str` | Markering på opptil 256 byte uten kontrolltegn, eller tomt for å fjerne suffikset ditt. Suffikset fra en annen plugin blir stående. |

Returnerer 0 når kallet lykkes.

## player_suffix

Leser suffikset pluginer har gitt en spiller, fra øyeblikksbildet av spilleren. Tar ikke med det et lag legger til etter navnet, eller endringer som står i kø.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 430 | 1.29 | global, region, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_suffix(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Pålogget spiller. |

Resultat: `bytes`. Suffikset som en NBT-tekstkomponent, eller en tom tekstkomponent hvis det ikke finnes noe suffiks.

## player_merchant_preview

Reserverer framtidige tilbud og sender en forhåndsvisning hvis menyen til samme landsbyboer fortsatt er åpen og klienten har meldt inn kanalen. Nyttelasten er 0 hvis listen er tom, ellers 1 etterfulgt av tilbudene i vanilla-format. Tilbudene lagres og blir tilgjengelige ved nivåopprykk. Uten `protocol` i `plugin.toml` får du `unsupported`. Tilbudene trekkes der landsbyboeren står ved forhåndsvisningen. Prisene tar ikke hensyn til omdømme eller Landsbyens helt. Ved nullstilling kan utforskerkart fra grunnspillet trekkes på nytt frem til nivået låses opp. Da søker serveren i bakgrunnen fra landsbyboerens nåværende posisjon. Karttilbudene vises når kartene er klare. Hvis serveren ikke finner et mål, prøver den et annet ubrukt tilbud fra samme sett. Bare grunnspillets kartmodifikator med påfølgende forkastingsfilter utsettes. Andre datapakker kan fortsatt søke i samme tikk. Grupper med kart som allerede er laget, beholdes. For store nyttelaster utelates uten feilmelding. Be om ny forhåndsvisning etter nullstilling og nivåopprykk. `not_found` uten åpen meny eller registrert kanal. `bad_argument` for en omreisende handelsmann. `denied` hvis pluginen ikke kan bruke kanalen.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 444 | 1.54 | region, server, live | `world_write` | `raw_packets` | bundet til protokollversjonen |

```c
int32_t calcite_v1_player_merchant_preview(uint64_t ctx, uint64_t player, const uint8_t* channel_ptr, size_t channel_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren med den åpne handelsmenyen. |
| `channel` | `str` | Spillkanalen registrert av pluginen. |

Returnerer 0 når kallet lykkes.

## player_enchantment_seed

Leser frøet et trolldomsbord lager tilbudene til en spiller fra. Det endres hver gang spilleren fortryller. Ventende endringer er utelatt.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 447 | 1.61 | region, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_enchantment_seed(uint64_t ctx, uint64_t player, int32_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren i denne regionen. |

Resultat: `i32`. Seedet.

## player_set_enchantment_seed

Setter frøet et trolldomsbord lager tilbudene til en spiller fra, når kallet lykkes. Et bord spilleren har åpent, lager tilbudene på nytt i neste tick. Samme gjenstand, frø og bokhyller gir alltid de samme tilbudene. Frøet spilleren allerede hadde, endrer ingenting.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 448 | 1.61 | region, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_set_enchantment_seed(uint64_t ctx, uint64_t player, int32_t seed);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren i denne regionen. |
| `seed` | `i32` | Frøet. En spiller som er lagret med 0, får et tilfeldig neste gang vedkommende blir med. |

Returnerer 0 når kallet lykkes.

## player_post_effects

Lister spillerens ettereffekter i rekkefølge, med endringene i dette kallet.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 457 | 1.74 | region, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_post_effects(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren i denne regionen. |

Resultat: `bytes`. En navnløs NBT-liste med strenger som inneholder hele effekt-ID-ene.

## player_set_post_effects

Erstatter listen når kallet lykkes. Første forekomst av hver ID beholdes. En tom liste fjerner alle effekter.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 458 | 1.74 | region, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_set_post_effects(uint64_t ctx, uint64_t player, const uint8_t* effects_ptr, size_t effects_len, uint32_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren i denne regionen. |
| `effects` | `bytes` | En navnløs NBT-liste med opptil 1 024 strenger. Både inndataene og listen med hele ID-er må få plass i 1 MiB hver. |

Resultat: `bool`. Om listen ble endret.

## player_change_post_effect

Legger til en manglende ettereffekt sist eller fjerner det første treffet.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 459 | 1.74 | region, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_change_post_effect(uint64_t ctx, uint64_t player, const uint8_t* effect_ptr, size_t effect_len, uint32_t add, uint32_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren i denne regionen. |
| `effect` | `str` | En effekt-ID. Uten navnerom brukes `minecraft`. |
| `add` | `bool` | True for å legge til, false for å fjerne. |

Resultat: `bool`. Om listen ble endret.

## player_resend_post_effects

Sender den gjeldende listen på nytt når kallet lykkes, selv om den er uendret.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 460 | 1.74 | region, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_resend_post_effects(uint64_t ctx, uint64_t player);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren i denne regionen. |

Returnerer 0 når kallet lykkes.

## player_chunk_sent

Sjekker om en chunk i spillerens verden er sendt. Laster den aldri. Gir `stale_handle` for en spiller som har gått eller som døde og ikke er i noen verden, `out_of_region` for en i en annen region, `wrong_phase` mens klienten konfigureres på nytt eller spilleren bytter verden, `not_found` mens visningen holdes tilbake ved opptak eller avspilling, og `unsupported` i et kall som ikke når tilkoblingen.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 463 | 1.77 | region, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_chunk_sent(uint64_t ctx, uint64_t player, int32_t chunk_x, int32_t chunk_z, uint32_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren i denne regionen. |
| `chunk_x` | `i32` | Chunkens X. |
| `chunk_z` | `i32` | Chunkens Z. |

Resultat: `bool`. Sant fra serveren sender chunken og så lenge den regnes som sendt. Bekrefter ikke mottak.

## player_sent_chunks

Kopierer chunkene som serveren har sendt til spilleren og fortsatt regner som sendt. Kallet må ha tilgang til spilleren. Gir `stale_handle` for en spiller som har gått eller som døde og ikke er i noen verden, `out_of_region` for en i en annen region, `wrong_phase` mens klienten konfigureres på nytt eller spilleren bytter verden, `not_found` mens visningen holdes tilbake ved opptak eller avspilling, og `unsupported` i et kall som ikke når tilkoblingen.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 464 | 1.77 | region, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_sent_chunks(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren i denne regionen. |

Resultat: `bytes`. Alle verdier er little-endian: størrelsen på hodet som `u32` (nå 32), synsavstanden som `i32`, verdenens handle som `u64`, så sentrum X, sentrum Z og bredden som `i32` og 4 nullbyte. Etter hodet kommer én bit per chunk, den laveste biten i hver byte først, fylt opp til 8 byte: rader etter X og innenfor en rad etter Z, begge fra sentrum minus halve bredden, rundet ned. En satt bit er en sendt chunk. Bredde 0 betyr at det ikke finnes noen visning ennå. En senere versjon kan gjøre hodet lengre, så hopp over så mange byte som det sier. `SentChunks.read` leser dette.

## player_spin_attack

Starter spillerens spinnangrep etter et vellykket kall, eller avslutter det. Treforkens skyv, løft og lyd håndteres separat. Returnerer `denied` for tilskuere og spillere som rir.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 474 | 1.85 | region, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_spin_attack(uint64_t ctx, uint64_t player, int32_t ticks, float damage, const uint8_t* item_ptr, size_t item_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | En levende spiller i denne regionen. |
| `ticks` | `i32` | Varighet i tikk, 1 til 1200, eller 0 for å avslutte det pågående angrepet. |
| `damage` | `f32` | Endelig, ikke-negativ grunnskade før nedkjøling og andre justeringer. |
| `item` | `bytes` | En NBT-stabel som eget våpen, eller en tom bytesekvens for et ubevæpnet angrep. |

Returnerer 0 når kallet lykkes.

## player_teleport_request

Be om å teleportere en spiller når målchunkene er klare. Krever abonnement på `player_teleport_result`. Forespørselen venter på barrieren også innenfor én region. Gir `wrong_phase` utenfor eget kall eller uten abonnement og `budget_exceeded` når 8 reiser venter for denne spilleren eller 256 på serveren, alle plugins medregnet.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 479 | 1.89 | region, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_teleport_request(uint64_t ctx, uint64_t player, const uint8_t* to_ptr, size_t to_len, int64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren i denne regionen. |
| `to` | [`layout:Location`](types.md#location) | Det absolutte målet. |

Resultat: `i64`. Et positivt forespørselsnummer. Det bekrefter ennå ingen ankomst.

## player_reconfigure

Ber om ny konfigurering for en spiller i spill. Krever også `modded_clients`. Ved neste tickbarriere gjelder den første forespørselen for hver spiller. Etter at registrene er synkronisert, kjøres bare den valgte oppgaven fra dette programtillegget. Bruk `config_task_finish` i oppgavens nettverkstilbakekall for å fortsette spillet eller avvise klienten. Et vellykket kall legger forespørselen i kø. Returnerer `conflict` for en opptatt spiller, `unsupported` for en oversatt eller gateway-tilkoblet klient og under opptak, `denied` for oppgaven til en annen plugin og `wrong_phase` for en spiller som er død eller allerede konfigureres.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 484 | 1.100 | region, server, live | `player_admin` | `modded_clients` | versjonsuavhengig |

```c
int32_t calcite_v1_player_reconfigure(uint64_t ctx, uint64_t player, uint64_t task);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren i denne regionen. |
| `task` | [`handle:config_task`](README.md#handles) | En konfigureringsoppgave registrert av dette programtillegget. |

Returnerer 0 når kallet lykkes.

## player_ally_rules

Leser de midlertidige alliansereglene denne pluginen har satt for en spiller, inkludert endringer i dette kallet.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 493 | 1.112 | region, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_ally_rules(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren i denne regionen. |

Resultat: `bytes`. En sammensatt NBT-tagg i nettverksformat med en sammensatt tagg for hver regelnøkkel, som har `team`. Senere versjoner kan legge til felt.

## player_set_ally_rule

Legger til eller erstatter en regel for en spiller. Så lenge laget finnes, regnes lagets skapninger og rustningsstativer som allierte. Lagmedlemskap og PvP forblir uendret. En femte nøkkel til sammen for alle plugins gir `budget_exceeded`. Senere versjoner kan tillate flere. Reglene utløper når spilleren kobler fra, pluginen deaktiveres eller lastes på nytt, eller serveren starter på nytt.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 494 | 1.112 | region, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_set_ally_rule(uint64_t ctx, uint64_t player, const uint8_t* key_ptr, size_t key_len, const uint8_t* team_ptr, size_t team_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren i denne regionen. |
| `key` | `str` | En nøkkel i navnerommet til denne pluginen, på opptil 128 byte. |
| `team` | `str` | Lagnavn på opptil 128 byte: ASCII-bokstaver, tall, punktum, understrek, bindestrek eller plusstegn, som i `/team add`. |

Returnerer 0 når kallet lykkes.

## player_remove_ally_rule

Fjerner en av reglene denne pluginen har satt for spilleren. En manglende nøkkel har ingen virkning.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 495 | 1.112 | region, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_remove_ally_rule(uint64_t ctx, uint64_t player, const uint8_t* key_ptr, size_t key_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren i denne regionen. |
| `key` | `str` | En nøkkel i navnerommet til denne pluginen, på opptil 128 byte. |

Returnerer 0 når kallet lykkes.

## player_change_server

Sender en spiller til en annen server i nettverket på forbindelsen spilleren allerede har. Flyttingen legges i kø. Når håndtereren eller callbacken som utførte kallet, returnerer, utløses `player_change_server`, og avbryter du, droppes flyttingen. Spilleren spiller videre her til den andre serveren har plass. Har den ikke det, blir spilleren her og får vite hvorfor i chatten. Returnerer `not_found` for en server som ikke er med i nettverket, `bad_argument` for denne serveren og `denied` i en håndterer for `player_transfer` eller `player_change_server`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 511 | 1.136 | region, server, live | `player_admin` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_change_server(uint64_t ctx, uint64_t player, const uint8_t* server_ptr, size_t server_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren i denne regionen. |
| `server` | `str` | Serverens ID i `network.toml`. |

Returnerer 0 når kallet lykkes.

## player_menu_view

Leser den gjeldende menyen i et område- eller serverkall med tilgang til inventaret. Gir `wrong_phase` mens en skapning har tur, mens et klikk eller en oppskrift legger menyen til side, når nødvendige entiteter er utilgjengelige, eller når en tjeneste, en tilbyder eller `mob_ai` leser en sporet visning. Gir `denied` for en skjerm uten sporing eller fra et annet programtillegg, `conflict` for en ugyldig beholder eller en som har fått en `LootTable`, `unsupported` for en skjerm fra en aktiv instans og `budget_exceeded` over 1 MiB.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 526 | 1.147 | region, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_menu_view(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren i dette området. |

Resultat: `bytes`. En navnløs NBT-forbindelse. Den valgfrie stabelen `carried` følger med `viewer` (Long), `serial` (Long), `window` (Int), `state` (Int), `menu` (String), `size` (Int). Feltet `contents` bruker desimale indekser og utelater tomme plasser. Ekstrafeltene avhenger av menyen. Les den med `MenuView.read`. Ekstrafeltene danner én av disse gruppene (`view` + `revision` (Long), `furnace` (IntArray), `brewing` (IntArray), `selected` (Int) + `choices` (List<String>), `hint` + `active` (Int) + `offers` (List<Compound>)). `menu` er en meny-ID, `mount` for et ridedyr eller `inventory` for spillerens eget håndverksfelt. En automatisk arbeidsbenk har ni inndataplasser her og ingen resultatplass. Senere versjoner kan legge til felt.

## player_sound_with

Som `player_sound` med valgfrie innstillinger. Pakken inneholder den faste rekkevidden. Serveren sender den til spilleren uansett avstand.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 532 | 1.151 | region, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_sound_with(uint64_t ctx, uint64_t player, const uint8_t* sound_ptr, size_t sound_len, uint32_t category, const uint8_t* at_ptr, size_t at_len, float volume, float pitch, const uint8_t* options_ptr, size_t options_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren. |
| `sound` | `str` | ID-en til lyden, for eksempel `minecraft:entity.enderman.teleport`. |
| `category` | [`enum:SoundCategory`](types.md#soundcategory) | Glidebryteren den spilles under. |
| `at` | [`layout:Vec3`](types.md#vec3) | Hvor i verdenen til spilleren. |
| `volume` | `f32` | Volum, 1 for normalt. |
| `pitch` | `f32` | Tonehøyde, 1 for normal. |
| `options` | [`layout:SoundOptions`](types.md#soundoptions) | Valgfrie innstillinger for lydvariant, koding og rekkevidde. Sett ubrukte felt til null. |

Returnerer 0 når kallet lykkes.

## player_sky

Les tiden og været som er angitt for én spiller, med ventende endringer fra dette kallet. Spillerens egen tid gjelder bare standardklokken. En spiller i en annen region gir `out_of_region`. Senere versjoner kan legge til flere verdier for `mode` og `weather`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 536 | 1.153 | region, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_sky(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren i denne regionen. |

Resultat: `bytes`. En NBT-sammensetning med `mode` og `ticks` fra `player_set_time`, `weather` fra `player_set_weather` (heltall) og `has_weather` (byte). Hvis det finnes en standardklokke, inneholder `clock` feltene `name`, `ticks`, `fraction` og `rate` slik serveren ville sendt dem.

## player_profile_by_name

Legger et profiloppslag etter kontonavn i kø. Abonner først på `player_profile_result`. Leverandører, tjenestebehandlere, kommandoforslag og live-instanser kan ikke legge oppslag i kø. Det samme gjelder i `server_stopping` og ved utlasting.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 557 | 1.160 | global, server, live | `net_http` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_profile_by_name(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint32_t cache_only, int64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `name` | `str` | Én til seksten ASCII-bokstaver, sifre eller understreker. Et navneoppslag kan lese en gyldig kobling til en UUID. Det oppretter ingen frakoblede identiteter og endrer verken lagrede brukere eller rekkefølgen etter siste bruk. |
| `cache_only` | `bool` | Sjekk bare mellomlageret. Ikke start en nettverksforespørsel. |

Resultat: `i64`. Det positive nummeret som oppslaget ga tilbake.

## player_profile_by_uuid

Legger et profiloppslag etter UUID i kø. Abonner først på `player_profile_result`. Leverandører, tjenestebehandlere, kommandoforslag og live-instanser kan ikke legge oppslag i kø. Det samme gjelder i `server_stopping` og ved utlasting.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 558 | 1.160 | global, server, live | `net_http` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_profile_by_uuid(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len, uint32_t cache_only, int64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | Kontoens UUID. |
| `cache_only` | `bool` | Sjekk bare mellomlageret. Ikke start en nettverksforespørsel. |

Resultat: `i64`. Det positive nummeret som oppslaget ga tilbake.

## player_advancement

Leser hvor langt spilleren er kommet i en advancement akkurat nå. I et live-kall teller det kallet selv nettopp har gitt eller tatt tilbake, med. Returnerer `bad_argument` ved ugyldig ID, `not_found` ved ukjent advancement, `budget_exceeded` over 1 MiB og `unsupported` i et kall som ikke når spillerens tilkobling.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 588 | 1.171 | region, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_advancement(uint64_t ctx, uint64_t player, const uint8_t* id_ptr, size_t id_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren i denne regionen. |
| `id` | `str` | ID for advancementen. Standard navnerom er `minecraft`. |

Resultat: `bytes`. En sammensatt NBT-tagg uten navn med strengen `id`, byteflagget `done` og listen `criteria`. Hvert kriterium er en sammensatt tagg med strengen `name` og, hvis spilleren har det, long-verdien `obtained` i millisekunder siden 1970 UTC. Spillet lagrer hele sekunder, så millisekundene er borte når framgangen er lastet inn på nytt. Senere versjoner kan legge til felt.

## player_counters

Leser det serveren teller for en spiller: angrepsstyrke, inaktiv tid, plukking av erfaring, utmattelse fra sult og advarsler fra sculkskrikere. Endringer vises når hendelsen eller trinnet de ble gjort i, er over.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 631 | 1.177 | region, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_counters(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren i denne regionen. |

Resultat: [`layout:PlayerCounters`](types.md#playercounters). Tellerne nå.

## player_counters_edit

Endrer valgte tellere for en spiller etter et vellykket kall, enten alle eller ingen, så snart hendelsen eller trinnet er over. Ingenting sendes til klienten, og angrepsindikatoren der teller selv.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 632 | 1.177 | region, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_counters_edit(uint64_t ctx, uint64_t player, const uint8_t* edit_ptr, size_t edit_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren i denne regionen. |
| `edit` | [`layout:PlayerCountersEdit`](types.md#playercountersedit) | Endringene. |

Returnerer 0 når kallet lykkes.

## player_set_last_death

Setter stedet der en spiller sist døde, eller glemmer det, når kallet lykkes. Klienten får vite det neste gang spilleren kobler til, gjenoppstår eller bytter verden, og fra da av peker et gjenfinnerkompass dit.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 633 | 1.177 | region, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_set_last_death(uint64_t ctx, uint64_t player, uint64_t world, const uint8_t* pos_ptr, size_t pos_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren i denne regionen. |
| `world` | [`handle:world`](README.md#handles) | Verdenen, som må være lastet nå, eller 0 for å glemme stedet. Nullhandlet er tillatt. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Blokken, med Y fra -2048 til 2047. Bare nuller for å glemme stedet. |

Returnerer 0 når kallet lykkes.

## player_food_rates

Leser hvor ofte mat helbreder en spiller og sult skader spilleren, inkludert det dette kallet og tidligere håndterere har satt.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 634 | 1.177 | region, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_food_rates(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren i denne regionen. |

Resultat: [`layout:FoodRates`](types.md#foodrates). Verdiene nå.

## player_set_food_rates

Setter hvor ofte mat helbreder en spiller og sult skader spilleren når kallet lykkes, alle tre verdiene samtidig og ikke for noen andre. Lesinger gir dem med en gang, og de gjelder så snart hendelsen eller trinnet er over. De varer til spilleren dør eller går, eller til en hot restart, og lagres ikke.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 635 | 1.177 | region, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_set_food_rates(uint64_t ctx, uint64_t player, const uint8_t* rates_ptr, size_t rates_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren i denne regionen. |
| `rates` | [`layout:FoodRates`](types.md#foodrates) | Verdiene. |

Returnerer 0 når kallet lykkes.

## player_set_view

Setter hva klienten til en spiller får vite om en annen spiller eller en entitet, når kallet lykkes. Bare klienten endres. Alle andre ser fortsatt målet, og det beveger seg, kolliderer, slår og blir slått som før. Hver plugin har sin egen visning av et mål, og spilleren får den som viser minst. Målet vises derfor igjen når ingen plugin holder det tilbake. Mens det er skjult, kommer ikke noe en plugin viser for det, fram, og klienten kan ikke gjøre noe med det via ID-en. En visning varer til pluginen setter en annen, stopper eller lastes på nytt, til en av spillerne går, eller til entiteten er borte eller lastet ut. Å sette en visning av spilleren selv gir `bad_argument`. Det gjør også `unlisted` for en entitet. En entitet må være i denne regionen, mens en annen spiller kan være hvor som helst. En plugin kan holde opptil 1024 mål tilbake fra én spiller, og ett til gir `budget_exceeded`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 645 | 1.177 | region, server, live | `virtual` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_set_view(uint64_t ctx, uint64_t player, uint64_t target, uint32_t view);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren som eier klienten, i denne regionen. |
| `target` | `u64` | Handlet til en spiller eller en entitet. |
| `view` | [`enum:PlayerView`](types.md#playerview) | `shown` avslutter visningen fra denne pluginen. En verdi denne serveren ikke har, gir `bad_argument`. |

Returnerer 0 når kallet lykkes.

## player_view

Leser hva pluginene gjør et mål til for én spiller, med det dette kallet har satt. Kallet sier ikke om målet er nær nok til å ses. En spiller som ikke står i tab-listen på grunn av et `tab_list`-objekt, regnes som `unlisted`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 646 | 1.177 | region, server, live | `virtual` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_view(uint64_t ctx, uint64_t player, uint64_t target, uint32_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren som eier klienten, i denne regionen. |
| `target` | `u64` | Handlet til en spiller eller en entitet, som for `player_set_view`. |

Resultat: `u32`. `PlayerView`-verdien spilleren får i bit 0 til 7, og verdien fra denne pluginen i bit 8 til 15. Se bort fra de andre bitene.

## player_set_list_order

Setter hvor en spiller står i tab-listen til alle, når kallet lykkes. Høyere tall kommer først, og alle starter på 0. Det varer til det settes igjen, spilleren går, eller pluginen stopper eller lastes på nytt. Setter to plugins det, gjelder det siste.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 647 | 1.177 | region, server, live | `virtual` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_set_list_order(uint64_t ctx, uint64_t player, int32_t order);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren i denne regionen. |
| `order` | `i32` | Rekkefølgen, minst 0. 0 avslutter også rekkefølgen fra denne pluginen. |

Returnerer 0 når kallet lykkes.

## player_list_order

Leser rekkefølgen til en spiller i tab-listen, med det dette kallet har satt.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 648 | 1.177 | region, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_list_order(uint64_t ctx, uint64_t player, int32_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren i denne regionen. |

Resultat: `i32`. Rekkefølgen, 0 hvis ingen plugin har satt en annen.

## player_show_blocks

Viser en spiller andre blokker i stedet for de virkelige, én gang. Ingenting endres for serveren eller andre spillere. Hver av dem blir stående til klienten til spilleren får blokken tilsendt neste gang, som når den endres, spilleren bruker den, chunken sendes på nytt eller spilleren står på den uten at det egentlig er noe der. Å ødelegge en der det egentlig ikke er noe, fjerner den bare et øyeblikk. Et falskt blokkobjekt på samme sted blir liggende øverst. Blokker over eller under verdenen og i chunker klienten ikke har, utelates. Gir `bad_argument` for mer enn 4096 blokker, byte som ikke er hele rader, en tilstand som ikke finnes, eller en posisjon utenfor det tillatte koordinatområdet.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 649 | 1.177 | region, server, live | `virtual` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_show_blocks(uint64_t ctx, uint64_t player, const uint8_t* blocks_ptr, size_t blocks_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren i denne regionen. |
| `blocks` | `bytes` | Én rad på 16 byte for hver blokk, i little-endian-format: X, Y og Z som `i32`, deretter blokktilstanden som en `u32`, eller 0xFFFFFFFF for det spilleren ville sett der uten dette kallet. Av to rader for samme sted gjelder den siste. |

Returnerer 0 når kallet lykkes.

## player_show_block_entity

Viser en spiller andre data i en blokkentitet, én gang, for eksempel teksten på et skilt. En klient ignorerer dem hvis de ikke passer til blokken den har der, så vis blokken først. Bare feltene klienter vanligvis får, blir sendt. Dataene blir stående til klienten får andre data eller en annen blokk der, eller spilleren ødelegger den. De utelates der en blokk fra `player_show_blocks` ville blitt utelatt, og der det ligger et falskt blokkobjekt. Gir `bad_argument` for en type klienter ikke får noe av, for eksempel en kiste, eller en posisjon utenfor det tillatte koordinatområdet, og `bad_layout` for byte som ikke er én enkelt NBT-tagg.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 650 | 1.177 | region, server, live | `virtual` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_show_block_entity(uint64_t ctx, uint64_t player, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* nbt_ptr, size_t nbt_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren i denne regionen. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Hvor blokken er, i verdenen til spilleren. |
| `nbt` | `bytes` | Dataene som en NBT-compound, slik `block_entity_nbt_read` gir dem. Verdien i `id` er typen. |

Returnerer 0 når kallet lykkes.

## player_show_destroy_progress

Viser en spiller sprekker i en blokk, én gang, som om noe holdt på å ødelegge den. En klient fjerner dem etter 20 sekunder hvis den ikke får dem på nytt, og viser dem i bare én blokk om gangen for hver entitet som ødelegger, og hvert tall. Gjør ingenting over eller under verdenen eller i en chunk klienten ikke har. Gir `bad_argument` for en framdrift utenfor -1 til 9 eller en posisjon utenfor det tillatte koordinatområdet.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 651 | 1.177 | region, server, live | `virtual` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_show_destroy_progress(uint64_t ctx, uint64_t player, uint64_t breaker, int32_t number, const uint8_t* pos_ptr, size_t pos_len, int32_t progress);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren i denne regionen. |
| `breaker` | [`handle:entity`](README.md#handles) | Entiteten i denne regionen som ser ut til å ødelegge blokken, eller null for å bruke `number`. Nullhandlet er tillatt. |
| `number` | `i32` | Hvem sprekkene tilhører når det ikke er oppgitt hvem som ødelegger blokken: et eget tall fra pluginen under 0, eller nettverks-ID-en til en entitet. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Hvor blokken er, i verdenen til spilleren. |
| `progress` | `i32` | 0 til 9, eller -1 for å fjerne dem. |

Returnerer 0 når kallet lykkes.

## player_show_equipment

Viser en spiller annet utstyr på en levende entitet, én gang. Entiteten beholder det den har. En plass vises slik til det som virkelig er der endres, eller klienten til spilleren mister entiteten av syne. Gjør ingenting hvis klienten ikke har entiteten. Gir `bad_argument` for en entitet som ikke er levende, en ukjent plass eller en stabel som ikke kan leses, `bad_layout` for byte som ikke er én enkelt NBT-tagg, `stale_handle` for en mottaker som har gått eller er død, og `out_of_region` hvis entiteten eller mottakeren er utenfor regionen.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 652 | 1.177 | region, server, live | `virtual` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_show_equipment(uint64_t ctx, uint64_t player, uint64_t entity, const uint8_t* equipment_ptr, size_t equipment_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Mottakeren i denne regionen. |
| `entity` | [`handle:entity`](README.md#handles) | Hvem utstyret tilhører, i denne regionen. Det kan være mottakeren selv. |
| `equipment` | `bytes` | En compound med stabler slik `item_make` gir dem, etter plass: `mainhand`, `offhand`, `head`, `chest`, `legs`, `feet`, `body` og `saddle`. En tom compound viser plassen som tom, og en utelatt plass forblir som den er. Helt uten plasser vises det entiteten virkelig har, på nytt. |

Returnerer 0 når kallet lykkes.

## player_show_effect

Viser en spiller en mob-effekt på en levende entitet, én gang, uten å gi entiteten den. En klient fjerner ikke en effekt når tiden er ute, så vis den som borte når du er ferdig. Gjør ingenting hvis klienten ikke har entiteten. Gir `bad_argument` for en entitet som ikke er levende, eller et tall utenfor det tillatte området, `bad_handle` for noe som ikke er en mob-effekt, `stale_handle` for en mottaker som har gått eller er død, og `out_of_region` hvis entiteten eller mottakeren er utenfor regionen.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 653 | 1.177 | region, server, live | `virtual` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_show_effect(uint64_t ctx, uint64_t player, uint64_t entity, uint64_t effect, int32_t duration, int32_t amplifier, uint32_t flags);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Mottakeren i denne regionen. |
| `entity` | [`handle:entity`](README.md#handles) | Hvem som ser ut til å ha den, i denne regionen. Det kan være mottakeren selv. |
| `effect` | [`handle:registry_entry`](README.md#handles) | Mob-effekten. |
| `duration` | `i32` | Antall tick, minst 1, -1 for ubegrenset varighet eller 0 for å vise den som borte. |
| `amplifier` | `i32` | Nivået minus én, fra 0 til 255. |
| `flags` | `u32` | Bitflaggene er 1 for omgivelseseffekt, 2 for å vise partikler og 4 for å vise ikon. Ingen andre bit er tillatt. |

Returnerer 0 når kallet lykkes.

## player_show_entity_event

Spiller av en hendelse fra en entitet for en spiller, én gang, for eksempel 35 for en totem som brukes. Ingenting skjer på serveren. Gjør ingenting hvis klienten ikke har entiteten. Gir `bad_argument` for et tall over 127, for 21 på noe annet enn en vokter og for 63 på noe annet enn en snufser, siden klienten da mister tilkoblingen, `stale_handle` for en mottaker som har gått eller er død, og `out_of_region` hvis entiteten eller mottakeren er utenfor regionen.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 654 | 1.177 | region, server, live | `virtual` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_show_entity_event(uint64_t ctx, uint64_t player, uint64_t entity, uint32_t event);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Mottakeren i denne regionen. |
| `entity` | [`handle:entity`](README.md#handles) | Hvem hendelsen tilhører, i denne regionen. Det kan være mottakeren selv. |
| `event` | `u32` | Hendelsens nummer, 0 til 127. |

Returnerer 0 når kallet lykkes.
