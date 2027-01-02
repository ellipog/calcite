---
title: Verdener
description: Opprett, kopier, lagre og gjenopprett verdener, sett tid, vær, grense og vanskelighetsgrad, og spill av lyder og partikler.
---

# Verdener

Generert av tools/gen_plugin_abi.calx fra plugins/api/v1/calcite_v1.toml. Ikke rediger filen for hånd.

Verdener, høydekart, lyder og partikler samt verdener som opprettes mens serveren kjører.

## world_by_name

En innlastet verden slått opp etter dimensjonens ID.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 51 | 1.0 | region, global, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_world_by_name(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `name` | `str` | Dimensjonen, for eksempel `minecraft:the_nether`. |

Resultat: [`handle:world`](README.md#handles). Verdenen.

## world_name

Dimensjons-ID-en til en verden. En lukket verden har den fortsatt i sin `world_unload` og i `player_change_world` for spillere som måtte forlate den.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 52 | 1.0 | region, global, worldgen, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_world_name(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |

Resultat: `str`. ID-en.

## world_create

Oppretter eller laster inn en verden mens serveren kjører. Handlet du får, har først ventestatus. Sjekk det med `world_open_state`. Verdenen publiseres ved første tick-barriere etter vellykket åpning. Hvis åpningen fortsatt forberedes, kan handlet stå på vent også etter neste tick.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 53 | 1.0 | global, server, live | `dynamic_worlds` | `dynamic_worlds` | versjonsuavhengig |

```c
int32_t calcite_v1_world_create(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* settings_ptr, size_t settings_len, uint64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `name` | `str` | Den nye dimensjonens ID i pluginens navnerom. |
| `settings` | `bytes` | En NBT-compound med strengene `dimension_type` og `generator` (ID for støyinnstillinger i vanilla eller `minecraft:flat`), `seed` som long og eventuelt strengene `storage` (standard er `anvil`, ellers navnet fra en plugins `storage_claim`) og `source` (navn på en Anvil-mal, bare brukt med `anvil` og hvis målet ikke finnes). Fra API 1.11 kan strengen `like` navngi en lastet verden i stedet for `dimension_type`, `generator` og `seed`. Den nye verdenen genereres da som den, uten at pluginen får vite seedet. Fra API 1.186 kopierer `source_area`, en int-array med minste x og z og største x og z i blokker, bare de regionfilene i malen som har en blokk i det området. Resten genereres, og malens tvangslastede chunker blir ikke med. Det ignoreres når verdenen allerede finnes, slik `source` blir. Fra API 1.188 kopierer den valgfrie strengen `snapshot` et øyeblikksbilde inn i en ny Anvil-verden i samme navnerom med samsvarende innstillinger og uten leverandørbindinger (for eksempel `vault:arena`); eldre servere ignorerer den. For `minecraft:flat` kreves `flat` med `biome` og `layers`. Ved støygenerering kan `biome` angi ett fast biom. Begge godtar `structures` (`0b` eller `1b`). Utelat disse valgene med `like` og behold dem uendret når verden åpnes igjen. |

Resultat: [`handle:world`](README.md#handles). Verdenen som venter på å bli åpnet.

## world_unload

Legger utlasting av en verden pluginen har opprettet, i kø til tick-barrieren og returnerer pending. Gjenta kallet for å hente resultatet. En konflikt betyr at verdenen har spillere eller er opptatt. Pluginen kan teleportere spillerne ut og prøve igjen. Kallet flytter ingen spillere og lykkes bare hvis dataene lagres varig.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 54 | 1.0 | global, server, live | `dynamic_worlds` | `dynamic_worlds` | versjonsuavhengig |

```c
int32_t calcite_v1_world_unload(uint64_t ctx, uint64_t world, uint32_t save);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `save` | `bool` | Må være true. Utlasting uten lagring støttes ikke. |

Returnerer 0 når kallet lykkes.

## world_top_y

Toppen av en kolonne ifølge et av vanillas høydekart. Verdenen leses under kallet på samme måte som med `block_get`. En chunk beholder fire høydekart. `world_surface_wg` og `ocean_floor_wg` finnes bare under generering og gir derfor `bad_argument`. En annen verden eller en kolonne utenfor den kallende regionen gir `out_of_region`. Hvis chunken ikke er ferdig lastet, får du `not_found`. Kall fra en tilgangsleverandør gir `wrong_phase`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 55 | 1.0 | region, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_world_top_y(uint64_t ctx, uint64_t world, int32_t x, int32_t z, uint32_t heightmap, int32_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `x` | `i32` | Blokkens X-koordinat i denne regionen. |
| `z` | `i32` | Blokkens Z-koordinat i denne regionen. |
| `heightmap` | [`enum:Heightmap`](types.md#heightmap) | Høydekartet. |

Resultat: `i32`. Y-koordinaten over den høyeste blokken som oppfyller kriteriet.

## world_play_sound

Spiller en lyd i den kallende regionens verden for spillere innenfor vanillas lydrekkevidde. Posisjonen må være i den kallende regionen.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 56 | 1.0 | region, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_world_play_sound(uint64_t ctx, uint64_t world, uint64_t sound, const uint8_t* at_ptr, size_t at_len, float volume, float pitch);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `sound` | [`handle:registry_entry`](README.md#handles) | Lydhendelsen. |
| `at` | [`layout:Vec3`](types.md#vec3) | Posisjonen. |
| `volume` | `f32` | Volum. 1 er normalt. |
| `pitch` | `f32` | Tonehøyde. 1 er normalt. |

Returnerer 0 når kallet lykkes.

## world_particles

Viser partikler innenfor vanillas vanlige rekkevidde på 32 blokker. Posisjonen må være i den kallende regionen. Partikkeltyper med tilleggsvalg gir `unsupported`: vis dem med `particle_show`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 57 | 1.0 | region, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_world_particles(uint64_t ctx, uint64_t world, uint64_t particle, const uint8_t* at_ptr, size_t at_len, const uint8_t* spread_ptr, size_t spread_len, int32_t count, float speed);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `particle` | [`handle:registry_entry`](README.md#handles) | Partikkeltypen. |
| `at` | [`layout:Vec3`](types.md#vec3) | Midtpunktet. |
| `spread` | [`layout:Vec3`](types.md#vec3) | Spredningen langs hver akse. |
| `count` | `i32` | Antall. |
| `speed` | `f32` | Farten. |

Returnerer 0 når kallet lykkes.

## world_open_state

Angir om den forespurte verdenen venter på åpning, er publisert eller ikke kunne åpnes. En verden som venter eller ikke kunne åpnes, kan ikke slås opp etter navn.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 170 | 1.0 | global, server, live | `dynamic_worlds` | `dynamic_worlds` | versjonsuavhengig |

```c
int32_t calcite_v1_world_open_state(uint64_t ctx, uint64_t world, uint32_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Handlet fra `world_create`. |

Resultat: [`enum:WorldOpenState`](types.md#worldopenstate). Utfallet ved siste tick-barriere.

## world_border

Leser den faktiske grensen (world border) i en innlastet verden, inkludert godkjente endringer i kø fra dette kallet.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 190 | 1.1 | global, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_world_border(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Den innlastede verdenen. |

Resultat: [`layout:WorldBorderState`](types.md#worldborderstate). Tilstanden til world border.

## world_set_border_size

Legger en endring av diameteren på den faktiske grensen (world border) i kø. Den trer i kraft ved tick-barrieren når kallet lykkes.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 191 | 1.1 | global, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_world_set_border_size(uint64_t ctx, uint64_t world, double diameter, int32_t ticks);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Den innlastede verdenen. |
| `diameter` | `f64` | Ønsket diameter i blokker, fra 1 til 59 999 968. |
| `ticks` | `i32` | Varighet i tick, eller null for umiddelbar endring. |

Returnerer 0 når kallet lykkes.

## world_set_border_center

Legger en endring av midtpunktet for den faktiske grensen (world border) i kø. Den trer i kraft ved tick-barrieren når kallet lykkes.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 192 | 1.1 | global, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_world_set_border_center(uint64_t ctx, uint64_t world, double x, double z);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Den innlastede verdenen. |
| `x` | `f64` | Midtpunktets X-koordinat i blokker, høyst 29 999 984 fra null. |
| `z` | `f64` | Midtpunktets Z-koordinat i blokker, høyst 29 999 984 fra null. |

Returnerer 0 når kallet lykkes.

## world_set_pvp

Legger endring av PvP-innstillingen i den valgte verdenen i kø til tick-barrieren.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 193 | 1.1 | global, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_world_set_pvp(uint64_t ctx, uint64_t world, uint32_t enabled);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Den innlastede verdenen. |
| `enabled` | `bool` | Om innstillingen er aktivert. |

Returnerer 0 når kallet lykkes.

## world_set_spawning

Legger overstyring av regelen spawn_mobs i den valgte verdenen i kø til tick-barrieren.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 194 | 1.1 | global, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_world_set_spawning(uint64_t ctx, uint64_t world, uint32_t enabled);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Den innlastede verdenen. |
| `enabled` | `bool` | Om innstillingen er aktivert. |

Returnerer 0 når kallet lykkes.

## world_set_difficulty

Setter vanskelighetsgraden i den valgte verdenen ved tick-barrieren.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 195 | 1.1 | global, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_world_set_difficulty(uint64_t ctx, uint64_t world, int32_t difficulty);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Den innlastede verdenen. |
| `difficulty` | `i32` | 0 for fredelig, 1 for lett, 2 for normal eller 3 for vanskelig. |

Returnerer 0 når kallet lykkes.

## world_set_time

Stiller standardklokken i den valgte verdenen ved tick-barrieren.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 196 | 1.1 | global, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_world_set_time(uint64_t ctx, uint64_t world, int32_t ticks);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Den innlastede verdenen. |
| `ticks` | `i32` | Antall tick som har gått på klokken, minst 0. |

Returnerer 0 når kallet lykkes.

## world_set_weather

Setter været i den valgte verdenen ved tick-barrieren.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 197 | 1.1 | global, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_world_set_weather(uint64_t ctx, uint64_t world, int32_t weather, int32_t ticks);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Den innlastede verdenen. |
| `weather` | `i32` | 0 for klart vær, 1 for regn eller 2 for torden. |
| `ticks` | `i32` | Varighet i tick, større enn 0. |

Returnerer 0 når kallet lykkes.

## world_snapshot

Laster ut en tom, dynamisk Anvil-verden med varig lagring og erstatter det eneste øyeblikksbildet utenfor ticken. Gjenta kallet etter `pending`. Åpne verdenen på nytt etter navn når operasjonen er ferdig.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 199 | 1.1 | global, server, live | `dynamic_worlds` | `dynamic_worlds` | versjonsuavhengig |

```c
int32_t calcite_v1_world_snapshot(uint64_t ctx, uint64_t world);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Pluginens dynamiske Anvil-verden. |

Returnerer 0 når kallet lykkes.

## world_rollback

Laster ut en tom, dynamisk Anvil-verden og gjenoppretter øyeblikksbildet utenfor ticken. Gjenta kallet etter `pending`. Åpne verdenen på nytt etter navn når operasjonen er ferdig. Etter `io_error` er filene til verdenen som før.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 200 | 1.1 | global, server, live | `dynamic_worlds` | `dynamic_worlds` | versjonsuavhengig |

```c
int32_t calcite_v1_world_rollback(uint64_t ctx, uint64_t world);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Pluginens dynamiske Anvil-verden. |

Returnerer 0 når kallet lykkes.

## world_delete

Laster ut og sletter en tom, dynamisk Anvil-verden og øyeblikksbildet utenfor ticken. Gjenta kallet etter `pending`. Malen forblir uendret. Etter `io_error` er filene til verdenen som før.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 201 | 1.1 | global, server, live | `dynamic_worlds` | `dynamic_worlds` | versjonsuavhengig |

```c
int32_t calcite_v1_world_delete(uint64_t ctx, uint64_t world);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Pluginens dynamiske Anvil-verden. |

Returnerer 0 når kallet lykkes.

## terrain_top_y

Leser en kolonne fra et høydekart i en ferdig chunk i en publisert verden, også utenfor regionen til kallet. Returnerer `pending` hvis chunken ikke er ferdig. Laster ikke terreng og godtar ikke høydekart fra verdensgenerering.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 225 | 1.5 | region, global, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_terrain_top_y(uint64_t ctx, uint64_t world, int32_t x, int32_t z, uint32_t heightmap, int32_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Målverdenen. |
| `x` | `i32` | Blokkens X-koordinat innenfor verdensgrensene. |
| `z` | `i32` | Blokkens Z-koordinat innenfor verdensgrensene. |
| `heightmap` | [`enum:Heightmap`](types.md#heightmap) | Høydekartet som brukes i den aktive verdenen. |

Resultat: `i32`. Y-koordinaten over den høyeste blokken som passer.

## terrain_request

Legger en midlertidig lastetillatelse for målchunken i kø etter et vellykket kall. Tillatelsen tas i bruk i en senere tick uten å flytte spilleren. Sjekk om chunken er klar med `terrain_top_y` eller `terrain_block_get`. Returnerer `budget_exceeded` når det samlede antallet ventende og aktive tillatelser på serveren når grensen i `plugin-terrain-tickets`. Standardgrensen er 16.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 226 | 1.5 | region, global, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_terrain_request(uint64_t ctx, uint64_t world, int32_t x, int32_t z);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Målverdenen. |
| `x` | `i32` | Blokkens X-koordinat innenfor verdensgrensene. |
| `z` | `i32` | Blokkens Z-koordinat innenfor verdensgrensene. |

Returnerer 0 når kallet lykkes.

## world_restore

Setter i kø en betinget gjenoppretting av relaterte blokker, items på bakken og spillerplasser. Krever også `action_audit` og et abonnement på `world_restore_result`. Når neste tick starter, sammenligner serveren hver blokk, hvert item og hver plass planen forventer med verdenen, og endrer så alt eller ingenting. Returnerer `conflict` for en plan som ville etterlate mer av et item enn den finner, `bad_argument` for en ugyldig plan eller flagg som ville latt en beholder miste innholdet, `out_of_region` for en blokk utenfor regionen til kallet, `budget_exceeded` over 4 096 oppføringer eller 1 MiB i ett kall eller med 256 gjenopprettinger som venter, og `wrong_phase` der `block_set` ville gjort det.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 230 | 1.5 | region, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_world_restore(uint64_t ctx, uint64_t world, const uint8_t* plan_ptr, size_t plan_len, int64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen til regionen som kaller. |
| `plan` | `bytes` | Planen som en NBT-compound. Se guiden for verdener og blokker. |

Resultat: `i64`. Et forespørselsnummer som gjelder for denne pluginen. Bare `world_restore_result` forteller om noe ble endret.

## world_changes_watch

Angir hva denne pluginen overvåker av endringer i en verden. Så lenge en plugin overvåker, lagrer serveren hver endring av en blokk, og når det er bedt om det, av innholdet i beholdere og andre blokkentiteter og av det som skjer med hvert item på bakken, uansett hva som gjorde den, i rekkefølgen de skjedde. Det starter ved neste tick, erstatter det pluginen overvåket der før, beholdes ved omlasting og slutter når pluginen lastes ut eller slås av. Les endringene med `world_changes_read`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 258 | 1.11 | region, global, server, live | `action_audit` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_world_changes_watch(uint64_t ctx, uint64_t world, uint32_t kinds);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `kinds` | `u32` | 1 for blokker, pluss 2 for plasser i beholdere og blokkentitetsdata, 4 for items på bakken og 8 for rammer, malerier, rustningsstativer, båter, gruvevogner og End-krystaller, eller 0 for å stoppe. Fra API 1.42 legger du til 16 for hver plass i det som rammer, rustningsstativer, båter med kiste, gruvevogner med kiste og trakt og enderkister inneholder. Da er 8 også med. En eldre server avviser 16 med `bad_argument`. |

Returnerer 0 når kallet lykkes.

## world_changes_read

Leser en side av de lagrede endringene i en overvåket verden, eldste først, uten å bruke dem opp for andre plugins. Å be om endringer fra et nummer sier at denne pluginen er ferdig med dem før det; serveren glemmer dem når alle plugins som overvåker verdenen, er ferdige. Den lagrer høyst 262 144 endringer eller 32 MiB data og kaster de eldste utover det, som siden teller som tapt. En ny logg begynner når serveren starter, når verdenen lastes inn igjen, og når en plugin begynner å overvåke en verden ingen overvåket. Et nummer fra en tidligere logg gir en side fra den eldste endringen som er lagret, og 9 223 372 036 854 775 807 tapte, for ingen talte det som endret seg imellom. Returnerer `not_found` for en verden pluginen ikke overvåker ennå, og `wrong_phase` i et kall som ikke kan lese verdenen. En side har også med de slagene endringer som bare en annen plugin har bedt om, og senere servere kan få flere slag, så hopp over dem du ikke kjenner.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 259 | 1.11 | region, global, server, live | `action_audit` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_world_changes_read(uint64_t ctx, uint64_t world, int64_t from, int32_t most, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `from` | `i64` | Nummeret på den første endringen som skal leses, fra forrige side, eller 0 for den eldste, uten noe tapt. |
| `most` | `i32` | Høyst så mange endringer, fra 1 til 16 384. En side er høyst 1 MiB, eller én større endring alene. |

Resultat: `bytes`. Little-endian: `i64`-nummeret å lese videre fra, `i64`-nummeret til den første endringen her, antall tapte (`i64`), antall som venter (`i64`), og `i32`-antallene endringer og årsaker. Hver endring er 56 byte: spilltid `i64`, x, y, z `i32`, gammel og ny blokktilstand `u32`, plass `i32` eller -1, slag `i32` (0 en blokk, 1 blokkentitetsdata, 2 en plass, 3 et item som havner i verdenen, 4 tatt av en spiller, mob eller trakt, 5 slått sammen med et annet, 6 tapt, 7 en ramme, et maleri, et rustningsstativ, en båt, en gruvevogn eller en End-krystall satt opp, 8 en som er borte, 9 en plass i det en entitet eller en enderkiste inneholder), indeksen `i32` til årsaken, lengdene `i32` på dataene før og etter, og 8 nullbyte. Hver årsak er årsaken `i32`, flagg `i32` (1 har en aktør, 2 har et sted), aktørens UUID som to `i64`, x, y, z `i32` den kom fra, og så entitetstypen og plugin-ID-en, hver med lengde `i32` og UTF-8. Deretter følger dataene før og etter for hver endring, i rekkefølge, som NBT. For et item inneholder etterdataene itemstabelen og førdataene to UUID-er, hver som to `i64`: først itemets egen UUID, så UUID-en til spilleren eller moben som kastet itemet (type 3), UUID-en til itemet det ble slått sammen med (type 5) eller nuller. Årsakene er de i `world_guards_set`, samt 0 noe annet, 1 en spiller, 2 en plugin, 3 en kommando, med spilleren som kjørte den som aktør, 19 en trakt, 28 redstone, 29 en portal og 30 et item som lå for lenge. Type 7 og 8 gir entitetens UUID på samme måte som for et item, med entitetens data som etterdata. Slag 9 har som data før UUID-en til den som har det, som to `i64`, entitetstypen som en lengde `i32` og UTF-8, og så stabelen som NBT, tom for ingen, og som data etter stabelen. For en enderkiste er det spilleren den tilhører, der spilleren er, som `minecraft:player`. En ramme har plass 0, og blokktilstandene er hvor langt itemet var og er dreid, fra 0 til 7. Plassene i et rustningsstativ er 0 hovedhånd, 1 den andre hånden, 2 føtter, 3 bein, 4 bryst og 5 hode. Når det bes om 16, står det en entitet inneholdt da den ble ødelagt, i dataene for slag 8 og har ingen egne endringer.

## world_guards_set

Erstatter boksene i en verden denne pluginen beskytter. Serveren avviser selv det en boks nekter, uten å kalle pluginen, på hver tråd som kjører verdenen, og fortsetter med det om pluginen slås av etter en feil eller av budsjettet. Boksene gjelder fra neste tick til de erstattes eller pluginen lastes ut. En omlasting beholder dem, og det gjør en omstart også: de lagres med verdenen og gjelder før dens første tick. Boksene til en plugin som ikke er der, venter på den. Blant en plugins bokser avgjør den med høyest prioritet som sier noe om en årsak, og en avvisning vinner ved likhet; ingen boks kan tillate det en annen plugins boks avviser. Årsakene en boks kan nevne, er 2 det en annen plugin endrer, 3 det en kommando endrer, 4 TNT, 5 creepere, 6 ildkuler, 7 wither, 8 andre eksplosjoner, 9 ild som sprer seg, 10 ild som brenner bort blokker, 11 lava som tenner ild, 12 lyn, 13 vann, 14 lava, 15 lava eller vann som blir til stein eller is, 16 stempler, 17 fallende blokker, 18 utskytere, 20 mobs, 21 vekst, også med beinmel, 22 gress, sopp og sculk som sprer seg, 23 løv, koraller, gress og nylium som dør, 24 snø og is som dannes, 25 snø og is som smelter, 26 dyrket jord som tørker, og 27 kobber som anløper. Kode 29 gjelder tenning av en Nether-portal. Et forbud ett sted innenfor rammen stopper hele portalen. Ilden er utgangspunktet. Fire til er ikke blokkendringer: 32 en spiller som skader en annen når en av dem er i boksen, 33 mobs som dukker opp av seg selv eller fra en mobskaper, 34 all skade på en spiller, og 35 rammer, malerier, rustningsstativer, fartøyer og End-krystaller som skades av et prosjektil, en mob eller en eksplosjon. Resten er det spillere gjør, som en boks avviser for alle andre enn medlemmene: 36 å ødelegge blokker, det som henger, stativer og fartøyer, 37 å plassere eller endre dem, 38 å bruke dører, knapper, spaker, senger og arbeidsbenker, 39 å åpne det som holder items, selv om boka på en lesepult kan leses, 40 å bruke mobs og fartøyer, 41 å skade dyr, 42 å skade monstre, 43 å tråkke ned dyrket jord, skilpaddeegg og is, 44 trykkplater, snubletråder og store dryppblader, 45 å gå inn i boksen og 46 ut av den, til fots, ridende, gjennom en portal eller flyttet av en annen plugin, 47 å slippe items, 48 å plukke dem opp, og 49 en enderperle eller korusfrukt derfra eller dit. Det samme gjelder 53, å komme til boksen med en kommandos teleportering, ved å bli med eller ved å gjenoppstå. En som ville blitt med eller gjenoppstått der, havner ved verdenens startpunkt, selv om en boks avviser det også. En spillers skudd mot en blokk regnes som spillerens egen handling, også etter at spilleren har gått, og det samme gjelder når det spilleren rir på, går over noe av 44. Skudd fra en utskyter eller en mob og items som er sluppet, er ingens. Medlemmer slipper også 2 og 3, og ingen boks stopper sin egen plugin. De siste er 50 en spiller som skades av et fall, 51 en spiller som skades av en mob, 52 monstre som dukker opp der andre mobs får lov, 54 å bli frisk av mat eller i fredelig modus, og 55 å bli sulten, de to siste også for medlemmer. Både 2 og 3 omfatter å legge til, flytte, skade og fjerne andre entiteter enn spillere, og å endre dataene og itemene deres. En eksplosjon en boks avviser, sparer også rammene, maleriene, stativene, fartøyene og itemene på bakken i den. Alt en boks med en liste over typer sier, gjelder bare dem, eller alt unntatt dem, og resten overlater den til boksene under. Den kan nevne 4 til 8, om entiteten som eksploderer, som senger og livsankre ikke har; 20, om moben; 21, 22, 23 og 25, om blokken som vokser, sprer seg, dør eller smelter, eller det stedet dens blir til; 24, om det som dannes; 33 og 52, om moben; 35 og 40 til 42, om entiteten; 36, om blokken eller entiteten som ødelegges; 37, om blokken som plasseres eller endres, entiteten som settes opp eller endres, eller itemet som brukes der den har noe med det å gjøre, noe den ikke har når man stiller en forsterker, plukker bær eller dreier det som er i en ramme; 38, 39, 43 og 44, om blokken, eller entiteten som åpnes; og 49, om itemet. Et navn gjelder i alle registre som har det, et som ingen av dem har, gjelder ingenting, og en tagg står for det den inneholder, også etter `/reload`. Bokser med samme nummer er ett sted for det som kommer utenfra. Returnerer `bad_argument` for en feilformet boks, en melding som er for lang til å vises, lister som er lengre enn de får være, eller en annen årsak, og for en årsak som ikke handler om noen type, i en boks med en liste over typer. En melding som er en tekstkomponent, feiler slik `player_send` gjør: med `bad_layout` for byte som ikke er NBT, `bad_argument` for en som ikke er en komponent, og `wrong_phase` før serveren kan lese en.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 260 | 1.11 | region, global, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_world_guards_set(uint64_t ctx, uint64_t world, const uint8_t* boxes_ptr, size_t boxes_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `boxes` | `bytes` | Little-endian, høyst 65 536 bokser og 8 MiB, eller ingenting for ikke å beskytte noe. Først antallene `u32` av bokser, grupper, hjørner og meldinger, gruppen `u32` ingen boks avviser, og antallet `u32` lister. Så 80 byte per boks: laveste x, y, z `i32`, høyeste x, y, z `i32`, begge inne i boksen, prioriteten `i32`, gruppen `u32` av medlemmer, indeksen `u32` til første hjørne i polygonet den er skåret til og antallet `u32` hjørner, 3 til 1 024, eller 0 for hele boksen, meldingen `u32` en avvist spiller får se, merket `u32` som `player_boxes_changed` forteller om, eller 0, og så tre `u64`-masker med én bit per årsak, `1 << cause`: de nektede, de tillatte og de som nektes bare når de kommer utenfra, som ikke kan være 2, 3, eller 36 eller mer, så listen `u32` over mobbene boksens 33 og 52 gjelder, eller 0 for alle, listen `u16` over typene som alt i boksen gjelder for, en av de første 4 096, pluss 32 768 for alt unntatt dem, eller 0 for alt, og nummeret `u16` på boksene den er ett sted sammen med, eller 0. De to var 4 nullbyte før 1.40. Deretter hver gruppe, et antall `u32`, 4 nullbyte og spillernes UUID-er som to `i64`; hvert hjørne, x, z `i32`; hver melding, en lengde `u32` og UTF-8, høyst 65 535 byte i Modified UTF-8, eller fra 1.40, med den høyeste biten i lengden satt, høyst 64 KiB av en tekstkomponents NBT slik `player_send` tar den; og hver liste, et antall `u32` og ID-er skrevet som meldingene, av entitetstyper for mobs, og av blokker, entitetstyper og items, eller tagger med dem etter en `#`, for typer. Bruk `types` for å beskytte pluginens egne mobs mot angrep fra spillere. Som i 1.0 beskytter bokser uten `types` fortsatt objekter med `pickable` mot direkte slag og prosjektiler med `ACT_BREAK` og `ACT_PLACED_HURT`. Tagger og navn som `:bat` gir bare treff i `types`. Den gamle lista `mobs` bruker fortsatt bare ID-er for entitetstyper når mobs dukker opp. Bare lister som `types` bruker, teller med i grensen på 65 536 navn per kall, og hver delte liste telles én gang. Grupper, meldinger og lister telles fra 1, og 0 er ingen. |

Returnerer 0 når kallet lykkes.

## world_edit

Setter en redigering av et hvilket som helst antall blokker, biomer og entiteter hvor som helst i en verden i kø. Den starter ved neste tick, endrer blokkene i oppgitt rekkefølge, høyst `rate` per tick, laster chunkene den trenger når den når dem, og fortsetter selv om pluginen lastes ut. Blokker som erstattes, slipper ingenting, uansett hva de inneholder. En blokk som ikke er den forventede, eller som en annen plugins boks avviser, blir stående og telles som en konflikt. Følg den og hent radene som angrer den med `world_edit_read`. Serverens endringer viser pluginen og `actor` som årsak. En redigering som pågår når serveren stopper, fullføres ikke senere, og en som ikke får plass til flere angrerader, stopper der. Sett bit 30 i `flags` for å kunne angre begge deler så langt de kom. En redigering med den biten stopper også hvis pluginen slås av. Får ikke radene plass, venter den i opptil ett minutt på at pluginen leser videre. En redigering som lagrer angrerader, lar blokken stå og teller en feil hvis den ikke kan skrive blokkentitetens NBT. Bare med bit 30 satt hopper den også over en blokk eller entitet og teller en feil hvis angreraden og sidehodet på 64 byte til sammen ville overskride 1 MiB. Returnerer `budget_exceeded` med 64 MiB av pluginens redigeringer og angrerader i verdenen, og `bad_argument` for feilformede rader, en ukjent blokktilstand eller en høyde utenfor verdenen.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 261 | 1.11 | region, global, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_world_edit(uint64_t ctx, uint64_t world, uint32_t flags, int32_t rate, int64_t actor_most, int64_t actor_least, const uint8_t* rows_ptr, size_t rows_len, int64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `flags` | `u32` | `BLOCK_UPDATE_*`-flagg for hver blokk, som for `block_set`. Bit 31 lagrer ingen angrerader. Bit 30, fra API 1.31, lar `world_edit_read` gi dem mens redigeringen pågår, og kan ikke brukes sammen med bit 31. En eldre server avviser den med `bad_argument`. |
| `rate` | `i32` | Høyst så mange blokker per tick, fra 1 til 65 536. Redigeringene i en verden deler 65 536. Åtte blokker som blir stående som de var, teller som én. |
| `actor_most` | `i64` | Den mest signifikante halvdelen av UUID-en til spilleren den er for, eller 0. |
| `actor_least` | `i64` | Den minst signifikante halvdelen, eller 0. |
| `rows` | `bytes` | Blokkene, little-endian: x, y, z `i32`, tilstanden `u32` som forventes der nå, eller 0xFFFFFFFF for hvilken som helst, tilstanden `u32` som skal settes, og så lengden `i32` på blokkentitetens data og disse dataene som et NBT-compound. En negativ lengde er en annen slags rad: -1 setter en linje med blokker, fulgt av antallet `i32` østover; -2 setter et biom, der tilstanden er biomets register-ID, i så mange celler på 4 x 4 x 4 oppover som `i32` etter den sier; -3 legger til en entitet, fulgt av lengden `i32` på dens NBT og selve NBT-en; og -4 fjerner en entitet og alt som rir på den unntatt spillere, fulgt av dens UUID som to `i64`. -6 setter en boks: 12, og så tre størrelser `i32`, mot øst, oppover og mot sør, på høyst 268 435 456 blokker i alt. Den går chunk for chunk, og i hver av dem mot øst, mot sør og så oppover. -7 navngir et sett tilstander og -8 en blanding av dem, for radene etter den i dette kallet: et nummer fra 0 til 63 som x, 0 som y og z, lengden `i32` på resten, og så 1 til 4 096 par av `u32`. Parene i et sett er den første og den siste tilstanden i hvert område, den forventede tilstanden er 0 for disse eller 1 for alle unntatt disse, og tilstanden er 0. Parene i en blanding er en tilstand og hvor mye den veier, minst 1 og 2 147 483 647 i alt, og den forventede tilstanden og tilstanden er den lave og den høye halvdelen av en seed. En blokk, linje eller boks har da 0xC0000000 pluss nummeret på et sett som den forventede tilstanden, eller pluss nummeret på en blanding som den som skal settes, men ikke sammen med dataene til en blokkentitet. En blokk et sett utelater, gås gjennom og er ikke en konflikt. En blanding velger bare ut fra plassen til blokken og seeden, likt i alle versjoner. Å navngi en teller mot `rate` som like mange blokker som den har par. Fra API 1.33 setter -9 plasser i beholderen der og lar de andre og blokken være, selv om en utskåret bokhylle, en platespiller og en lesepult da viser i tilstanden hva de inneholder: 0 som tilstanden som skal settes, lengden `i32` på resten, og så for hver av 1 til 256 plasser, ingen av dem to ganger, nummeret `i32`, lengden `i32` på stabelen som forventes i den, eller -1 for hva som helst, lengden `i32` på stabelen som skal legges der, og begge som NBT-compounder uten plass, slik `world_changes_read` gir dem, eller tomme for ingen. Plass -1 er det blokkentiteten har utenom items, som teksten på et skilt eller platen i en platespiller. Hver plass teller som en blokk. En loot table i plass -1 mislykkes, siden looten ville tatt plassen til alt beholderen inneholder. En plass som ikke inneholder det som forventes, er en konflikt, og det er alle sammen når det ikke er noen blokkentitet der eller looten ikke er trukket ennå, og en som ikke ville beholdt stabelen, mislykkes. En stabel er ikke et item som er laget eller tapt, så ingen hendelse spør om den. -5 plasserer radene etter den, fram til neste -5: 0 som lengden, og en `BlockMirror` som den forventede tilstanden og en `BlockRotation` som tilstanden. De speiles, dreies så om blokken i 0, 0, 0 og flyttes så med x, y og z. Det gjelder også tilstandene til blokker og entiteter, og en entitet opp ned forblir stående, bortsett fra rammer og malerier. Biomer går til cellen der hjørnet av deres havner. En forventet tilstand sammenlignes slik den er gitt, og -4 endres ikke. Én slik rad kan komme i tillegg til 1 MiB. En eldre server avviser en redigering med noen av disse med `bad_argument`. |

Resultat: `i64`. Nummeret på redigeringen.

## world_edit_read

Hvor langt en av pluginens redigeringer er kommet og, når den er ferdig, radene som angrer den, med den sist endrede blokken først. Gi radene til `world_edit` for å angre; hver rad forventer blokken redigeringen etterlot, så det som er endret siden, blir stående. En redigering satt i kø med bit 30 i `flags`, eller en kopi med 4 i `kinds`, gir radene sine også mens den pågår, i den rekkefølgen den laget dem, så det som angrer den, er de radene fra den siste til den første. En rad endres aldri når den først kan leses, og radene fra en tick kan leses fra pakkefasen i den ticken. Å lese en slik redigering fra et tall over 0 sier at denne pluginen har radene før det, som serveren glemmer hvis kallet lykkes, og som ikke lenger teller mot de 64 MiB. En lesing fra før den første raden som fortsatt holdes, gir ingen rader, bare tallet å fortsette fra. Mens serveren er satt på pause uten spillere på, venter en slik redigering, siden ingen plugin kalles. En ferdig redigering beholdes i 12 000 ticks. Returnerer `not_found` for alle andre redigeringer og i ticken den settes i kø. For en kopi fra `world_copy` gir den det som ble kopiert.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 262 | 1.11 | region, global, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_world_edit_read(uint64_t ctx, uint64_t world, int64_t edit, int64_t from, int32_t most, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `edit` | `i64` | Nummeret på redigeringen. |
| `from` | `i64` | Hvor mange rader som skal hoppes over, fra forrige side, eller 0. |
| `most` | `i32` | Høyst så mange angrerader, fra 0 til 65 536. En side er høyst 1 MiB. Bare redigeringer og kopier uten strømming kan gi en større rad alene. |

Resultat: `bytes`. Little-endian: tilstanden `i32` (0 venter, 1 pågår, 2 ferdig, 3 stoppet), antallet `u32` konflikter som boksen til en annen plugin avviste, som stopper på maksimum og er 0 i byte 4 til 7 med mindre redigeringen har bit 30 satt (fra API 1.31), og så som `i64` antall blokker gjennomgått, alle blokkene, de endrede, konflikter, de som mislyktes, hvor mange angrerader som skal hoppes over neste gang, og hvor mange det er i alt, også de glemte. Så følger angreradene slik `world_edit` tar dem.

## world_edit_end

Stopper en av pluginens redigeringer der den er når neste tick starter, og beholder radene som angrer det den gjorde, eller glemmer en som er ferdig.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 263 | 1.11 | region, global, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_world_edit_end(uint64_t ctx, uint64_t world, int64_t edit);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `edit` | `i64` | Nummeret på redigeringen. |

Returnerer 0 når kallet lykkes.

## world_copy

Setter i kø en kopi av en boks hvor som helst i en verden til rader `world_edit` tar imot. Den starter i neste tick, leser høyst `rate` blokker per tick og laster chunkene den trenger etter hvert som den når dem, én etter én. Følg den med `world_edit_read`, som gir radene når den er ferdig, det først kopierte først, og glem den med `world_edit_end`. Det som endres bak den mens den går, er ikke med. For å lime dem inn et annet sted legger du den samme forskyvningen til plassen i hver rad, eller, fra API 1.34, setter en rad -5 foran dem, som også kan speile og dreie dem. En kopi som ville holdt mer enn 64 MiB sammen med pluginens redigeringer, stopper der, så les en større mens den pågår, med 4 i `kinds`. Med 4 i `kinds` stopper kopien før en rad som sammen med sidehodet på 64 byte ville overskride 1 MiB. Returnerer `budget_exceeded` for mer enn 268 435 456 blokker eller uten plass igjen, og `bad_argument` for en boks med hjørnene feil vei eller utenfor verdenen.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 264 | 1.11 | region, global, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_world_copy(uint64_t ctx, uint64_t world, const uint8_t* box_ptr, size_t box_len, uint32_t kinds, int32_t rate, int64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `box` | [`layout:BlockBox`](types.md#blockbox) | Boksen, med begge hjørnene i den. |
| `kinds` | `u32` | Hva som kopieres i tillegg til blokker og blokkentitetsdata: 1 for biomer, 2 for entiteter unntatt spillere. Legg til 4, fra API 1.31, for å lese radene mens den pågår, slik `world_edit_read` sier. En eldre server avviser den med `bad_argument`. |
| `rate` | `i32` | Det meste av blokker å lese per tick, fra 1 til 65 536. Redigeringer og kopier i en verden deler 65 536. |

Resultat: `i64`. Nummeret på kopien, som for en redigering.

## particle_show

Viser partikler av alle vanillas typer, med tilleggsvalgene `/particle` tar, for eksempel fargen til `minecraft:dust` eller blokken til `minecraft:block`. Posisjonen må være i den kallende regionen med mindre `player` er oppgitt. Gir `bad_argument` for en type eller tilleggsvalg vanilla ikke kan lese eller et item som ikke kan sendes, og `unsupported` for en partikkeltype en plugin har registrert.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 276 | 1.18 | region, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_particle_show(uint64_t ctx, uint64_t world, const uint8_t* particle_ptr, size_t particle_len, const uint8_t* at_ptr, size_t at_len, const uint8_t* spread_ptr, size_t spread_len, int32_t count, float speed, uint32_t flags, uint64_t player);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `particle` | `bytes` | En navnløs binær NBT-compound: `type` og typens tilleggsvalg, som i `/particle`. Fra 1.193 også `speeds`, tre flyttall for aksene i stedet for `speed`, og `randomization`, som er `default`, `alternative` eller `alternative_with_speed`. |
| `at` | [`layout:Vec3`](types.md#vec3) | Midtpunktet. |
| `spread` | [`layout:Vec3`](types.md#vec3) | Spredningen langs hver akse. |
| `count` | `i32` | Antall. Med 0 vises én partikkel som beveger seg langs `spread` med farten `speed`. |
| `speed` | `f32` | Farten. |
| `flags` | [`enum:ParticleFlag`](types.md#particleflag) | Biter fra `ParticleFlag`, eller 0. Andre biter gir `bad_argument`. |
| `player` | [`handle:player`](README.md#handles) | Den eneste spilleren som får dem. Spilleren må være i denne regionen og i `world`. Null for alle spillere innenfor 32 blokker, eller 512 med `force`. Nullhandlet er tillatt. |

Returnerer 0 når kallet lykkes.

## chunk_loaded

Om en chunk i en innlastet verden er lastet inn, slik at blokkene kan leses. Laster ikke inn noe: be om en chunk med `terrain_request`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 279 | 1.20 | region, global, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_chunk_loaded(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t chunk_z);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `chunk_x` | `i32` | X for chunken. |
| `chunk_z` | `i32` | Z for chunken. |

Returnerer 1 for ja og 0 for nei.

## chunk_load

Laster inn en chunk før kallet returnerer, og lager den hvis den ikke finnes, slik at blokkene kan leses. Serveren venter på den, slik Paper gjør, og den tiden teller ikke mot pluginens budsjetter. Gir 0 når serveren ikke kan vente, for eksempel for en hendelse midt i ticken til en entitet eller mens en chunk lastes inn eller ut, eller når en tick har ventet 15 sekunder på filene og chunkene til pluginene, mindre når `crash-hang-seconds` eller `max-tick-time` er under 25 sekunder: chunken kan være der i en senere tick. Chunken holdes ikke inne: den kan lastes ut igjen noen tick senere. Bare WebAssembly-plugins kan vente på en: en native plugin får `unsupported` for en chunk som ikke er lastet inn, og ber om den med `terrain_request`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 291 | 1.20 | server | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_chunk_load(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t chunk_z);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `chunk_x` | `i32` | X for chunken. |
| `chunk_z` | `i32` | Z for chunken. |

Returnerer 1 for ja og 0 for nei.

## world_uuid

UUID-en til en verden, den samme etter en omstart: den Bukkit la igjen i `uid.dat` i verdensmappen, eller en som lages av verdenens seed og dimensjon.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 295 | 1.20 | region, global, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_world_uuid(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |

Resultat: [`layout:Uuid`](types.md#uuid). UUID-en.

## world_sound

Spiller en lyd for alle spillere som er nære nok til å høre den, med samme slags navn som i `player_sound`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 298 | 1.20 | region, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_world_sound(uint64_t ctx, uint64_t world, const uint8_t* sound_ptr, size_t sound_len, uint32_t category, const uint8_t* at_ptr, size_t at_len, float volume, float pitch);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen til denne regionen. |
| `sound` | `str` | ID-en til lyden. |
| `category` | [`enum:SoundCategory`](types.md#soundcategory) | Glidebryteren den spilles under. |
| `at` | [`layout:Vec3`](types.md#vec3) | Hvor. |
| `volume` | `f32` | Volum, 1 for normalt. Over 1 høres den lenger unna. |
| `pitch` | `f32` | Tonehøyde, 1 for normal. |

Returnerer 0 når kallet lykkes.

## world_state

Leser tiden, været, vanskelighetsgraden og innstillingene i en innlastet verden, medregnet det dette kallet har satt med `world_set_*`. Månen følger en tid satt i dette kallet først når den er tatt i bruk. `server_tick` gir spilltiden, som alle verdener deler. Gir `stale_handle` for en verden som ikke er lastet inn, `pending` for en som fortsatt åpnes, `io_error` for en som ikke kunne åpnes, `bad_handle` for et handle som ikke tilhører en verden, og `wrong_phase` mens pluginen lastes.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 422 | 1.23 | region, global, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_world_state(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Den innlastede verdenen. |

Resultat: [`layout:WorldState`](types.md#worldstate). Verdenens tilstand.

## world_game_rule

Leser en spillregel i en innlastet verden. Verdenene deler reglene, men `pvp` og `spawn_mobs` gir det `world_set_pvp` og `world_set_spawning`, eller `/gamerule` i en verden en plugin har laget, har satt for denne verdenen. Gir `not_found` for en regel serveren ikke har, eller en regel der eksperimentet er slått av, `stale_handle` for en verden som ikke er lastet inn, `pending` for en som fortsatt åpnes, `io_error` for en som ikke kunne åpnes, `bad_handle` for et handle som ikke tilhører en verden, og `wrong_phase` mens pluginen lastes.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 423 | 1.23 | region, global, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_world_game_rule(uint64_t ctx, uint64_t world, const uint8_t* rule_ptr, size_t rule_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Den innlastede verdenen. |
| `rule` | `str` | Regelens ID, for eksempel `minecraft:keep_inventory`. `minecraft:` kan utelates. |

Resultat: `str`. `true`, `false` eller et heltall, slik `/gamerule` viser det.

## world_guards_read

Boksene denne pluginen beskytter i en verden, for eksempel dem den finner der etter en omstart. Den gir det som gjelder nå, altså ikke det samme kall har satt, og aldri boksene til en annen plugin. Sett sammen sidene, så tar `world_guards_set` dem som de er. Boksene kommer med høyeste prioritet først og ellers i den rekkefølgen de ble gitt, medlemmene i hver gruppe etter UUID, og navn med navnerom. En plugin som ikke har noen der, leser et sett uten bokser.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 437 | 1.40 | region, global, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_world_guards_read(uint64_t ctx, uint64_t world, int64_t from, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `from` | `i64` | Hvor mange byte som skal hoppes over: 0, og så like mange som er lest. Les alle sidene i ett kall, siden hver av dem er av boksene som gjelder akkurat da. |

Resultat: `bytes`. Little-endian: antallet byte `i64` det er i alt, og så opptil 1 MiB av dem fra `from`, slik `world_guards_set` tar dem, og ingen etter slutten.

## chunk_entities_loaded

Om chunken er helt lastet og entitetene er klare. En chunk som er satt på pause eller er tom, kan også være klar. Kallet laster ikke chunken og starter ingen lesing. Svaret forblir usant for en chunk der de lagrede entitetene ikke kan leses. Entitetene kan også forsvinne og leses på nytt mens chunken forblir lastet, så sjekk og søk i samme kall.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 482 | 1.94 | region, global, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_chunk_entities_loaded(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t chunk_z);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `chunk_x` | `i32` | X for chunken. |
| `chunk_z` | `i32` | Z for chunken. |

Returnerer 1 for ja og 0 for nei.

## world_game_features

Lister spillfunksjonene som er slått på i en innlastet verden.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 507 | 1.135 | region, global, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_world_game_features(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Den innlastede verdenen. |

Resultat: `bytes`. En NBT-liste med funksjonenes ID-er som tekststrenger. Rekkefølgen kan endre seg.

## world_void_damage

Leser regelen med endringene som er lagt i kø i dette kallet.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 527 | 1.148 | region, global, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_world_void_damage(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Den innlastede verdenen. |

Resultat: [`layout:WorldVoid`](types.md#worldvoid). Skade fra tomrommet for levende skapninger i en innlastet verden.

## world_set_void_damage

Legger regelen i kø til tickgrensen. Den gjelder til verdenen lastes ut. Negativ skade og ikke-endelige verdier gir `bad_argument`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 528 | 1.148 | global, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_world_set_void_damage(uint64_t ctx, uint64_t world, uint32_t enabled, float amount, double offset);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Den innlastede verdenen. |
| `enabled` | `bool` | Om tomrommet skal gjøre skade. |
| `amount` | `f32` | Skade per treff før vanlige skaderegler. Null hopper over treffet. |
| `offset` | `f64` | Høyde i forhold til nedre byggegrense. Negative verdier legger skadeterskelen under denne grensen. Standardverdien er -64. Skaden gjelder bare under terskelen. |

Returnerer 0 når kallet lykkes.

## world_sound_with

Som `world_sound` med valgfrie innstillinger. En fast rekkevidde, eller den en plugin registrerte lyden med, erstatter radiusen basert på volum. Bare spillere med avstand mindre enn radiusen får lyden, og klienten demper den fortsatt etter volumet.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 533 | 1.151 | region, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_world_sound_with(uint64_t ctx, uint64_t world, const uint8_t* sound_ptr, size_t sound_len, uint32_t category, const uint8_t* at_ptr, size_t at_len, float volume, float pitch, const uint8_t* options_ptr, size_t options_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen til denne regionen. |
| `sound` | `str` | ID-en til lyden. |
| `category` | [`enum:SoundCategory`](types.md#soundcategory) | Glidebryteren den spilles under. |
| `at` | [`layout:Vec3`](types.md#vec3) | Hvor. |
| `volume` | `f32` | Volum, 1 for normalt. Over 1 høres den lenger unna. |
| `pitch` | `f32` | Tonehøyde, 1 for normal. |
| `options` | [`layout:SoundOptions`](types.md#soundoptions) | Valgfrie innstillinger for lydvariant, koding og rekkevidde. Sett ubrukte felt til null. |

Returnerer 0 når kallet lykkes.

## world_clock

Les en klokke i denne verdenen, enten den går eller er satt på pause. Tar med tidsendringer som er lagt i kø i dette kallet. En ugyldig nøkkel gir `bad_argument`, og en ukjent nøkkel gir `not_found`. `paused` er pausen til klokken selv og forblir usann mens `/tick freeze` holder klokkene igjen. En verden som er borte gir `stale_handle`, og en som fortsatt åpnes gir `pending`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 535 | 1.153 | region, global, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_world_clock(uint64_t ctx, uint64_t world, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `name` | `str` | En nøkkel i `world_clock` eller en tom streng for standardklokken. |

Resultat: `bytes`. En NBT-sammensetning med `name` (streng), `ticks` (long), `fraction` og innstilt `rate` (float) og byteflaggene `paused`, `advance_time`, `is_default` og `own_clocks`. Tom hvis ingen klokke er angitt og verdenen mangler standardklokke.

## terrain_request_batch

Ber om midlertidige lastebilletter for alle chunkene eller ingen. Lasting kan generere terreng. Abonner først på `terrain_result`. Deler billettgrense med `terrain_request`. Grensen gjelder hele serveren. En klar chunk blir værende innlastet til resultatet er levert. Lastes pluginen inn på nytt, faller resultatet bort.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 537 | 1.154 | region, global, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_terrain_request_batch(uint64_t ctx, uint64_t world, const uint8_t* chunks_ptr, size_t chunks_len, uint32_t flags, int64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Målverdenen. |
| `chunks` | `bytes` | Ett til seksten par chunkkoordinater. Hvert par er X fulgt av Z som `i32` i little-endian-rekkefølge fra og med -1875000 til og med 1874999. |
| `flags` | `u32` | Bit 0 fornyer klare billetter innenfor serverens grense. Andre biter gir `bad_argument`. |

Resultat: `i64`. Et positivt nummer for denne forespørselen, som også står i `terrain_result`.

## region_owns_chunks

Sjekker om kallet rår over et rektangel av chunker, med begge hjørnene. Grensene må stå i riktig rekkefølge, få plass i 32-bits blokkkoordinater med fortegn og dekke høyst 1 024 chunker. Ingen chunker lastes eller reserveres.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 538 | 1.154 | region, global, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_region_owns_chunks(uint64_t ctx, uint64_t world, int32_t min_x, int32_t min_z, int32_t max_x, int32_t max_z, uint32_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `min_x` | `i32` | Minste X for chunkene. |
| `min_z` | `i32` | Minste Z for chunkene. |
| `max_x` | `i32` | Største X for chunkene. |
| `max_z` | `i32` | Største Z for chunkene. |

Resultat: `bool`. Sant i serveromfanget eller når regionen rår over alle chunkene, også dem den låner midlertidig. Usant i globale kall og livekall.

## world_drop_item

Legger den oppgitte stabelen i kø som en gjenstandsentitet uten å endre inventaret. Før en ID reserveres, sjekker serveren bindingene i stabelen og innholdet og om stabelen kan lagres. Reglene for virkeområde, beskyttelse og avbrudd er de samme som for `entity_spawn`. Ingen hendelser for gjenstander kastet av spillere utløses.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 584 | 1.169 | region, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_world_drop_item(uint64_t ctx, uint64_t world, const uint8_t* at_ptr, size_t at_len, const uint8_t* stack_ptr, size_t stack_len, const uint8_t* settings_ptr, size_t settings_len, uint64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `at` | [`layout:Vec3`](types.md#vec3) | Posisjonen i regionen der kallet gjøres. |
| `stack` | `bytes` | En ikke-tom stabel som NBT, høyst 262144 byte. |
| `settings` | `bytes` | En valgfri NBT-sammensetning på høyst 1024 byte. `Health`, `Age` og `PickupDelay` er korte heltall, mens `Owner` og `Thrower` er UUID-er. Standard ventetid før gjenstanden kan plukkes opp, er ti tikk. |

Resultat: [`handle:entity`](README.md#handles). Den reserverte entiteten. Ved en senere avvisning kan du sitte igjen med et ugyldig handle.

## world_set_biome_remap

Viser spillere andre biomer i den valgte verdenen ved å bytte ut biom-ID-er bare i pakkene. Tabellen gjelder fra tick-barrieren og sendes med `chunks_biomes` til spillere som har chunks der. Alle parene gjelder samtidig, så to biomer kan bytte plass. Står en `from_id` flere ganger, gjelder den siste. En verden har bare én tabell: En ny erstatter den gamle, også en annen plugins, som ikke får beskjed og ikke får tabellen sin tilbake. Lagrede chunks endres aldri, og tabellen fjernes når pluginen som eier den, lastes ut eller deaktiveres. En tom buffer, eller en som ikke endrer noe, fjerner tabellen til denne pluginen. Hver endring sender hver spiller der biomene i alle chunkene de har, så ikke gjør det i hver tick. Chunks mer enn 33 chunks fra spilleren kan beholde biomene de ble sendt med, til de sendes på nytt. Returnerer `bad_argument` når `pairs` er over 65 536 byte, ikke er et multiplum av 8 byte eller inneholder en biom-ID utenfor gyldig område.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 611 | 1.178 | global, server, live | `virtual` | `virtual` | versjonsuavhengig |

```c
int32_t calcite_v1_world_set_biome_remap(uint64_t ctx, uint64_t world, const uint8_t* pairs_ptr, size_t pairs_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Den lastede verdenen. |
| `pairs` | `bytes` | Pakkede little-endian `[u32 from_id, u32 to_id]`-par med kjøretids-biom-ID-er, høyst 8192. En ID er de nederste 32 bitene av handle-en fra `id_resolve`. |

Returnerer 0 når kallet lykkes.

## world_clear_biome_remap

Fjerner ved tick-barrieren biomtabellen denne pluginen har satt med `world_set_biome_remap` i den valgte verdenen, og sender de ekte biomene til spillere som har chunks der. En annen plugins tabell blir stående.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 612 | 1.178 | global, server, live | `virtual` | `virtual` | versjonsuavhengig |

```c
int32_t calcite_v1_world_clear_biome_remap(uint64_t ctx, uint64_t world);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Den lastede verdenen. |

Returnerer 0 når kallet lykkes.

## world_feature_preview

Setter i kø en prøve av en feature, for eksempel `minecraft:oak`, hvor som helst i en verden, uten å endre verdenen. Den laster de ni chunkene rundt posisjonen, og en verden prøver én feature per tick. Følg den med `world_edit_read`, som gir blokkene og blokkenhetsdataene den ville satt, som rader `world_edit` tar imot, og glem den med `world_edit_end`. Hver rad forventer blokken som var der. Sendt gjennom `world_edit` respekterer radene derfor boksene til andre plugins, kan angres og lar det som er endret siden, være i fred. Features fra datapakker og feature-typer fra plugins virker også. Samme seed i en uendret verden gir de samme radene. Radene er ikke alt `/place feature` gjør: Entiteter er ikke med og telles som mislykket, og blokkticks og nabooppdateringer er heller ikke med. En ukjent feature ender stoppet med -1 i `failed`, og en som feiler underveis, med -2, begge uten rader. Har en stoppet 0 eller mer, var det ikke plass nok, og radene er ufullstendige. En som ikke finner plass, ender som ferdig, vanligvis uten rader. Returnerer `bad_argument` for en ID uten navnerom eller en posisjon utenfor verdenen, og `budget_exceeded` når det ikke er plass igjen eller 64 av pluginens forhåndsvisninger allerede venter i den verdenen.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 615 | 1.186 | region, global, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_world_feature_preview(uint64_t ctx, uint64_t world, const uint8_t* feature_ptr, size_t feature_len, const uint8_t* pos_ptr, size_t pos_len, int64_t seed, int64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `feature` | `str` | ID-en til featuren, slik `/place feature` tar den. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Hvor den skal prøves. |
| `seed` | `i64` | Seeden for de tilfeldige valgene. |

Resultat: `i64`. Nummeret på forhåndsvisningen, som for en redigering.

## world_template_list

Verdensmalene serverens eier har lagt i `world-templates`, som `world_create` tar som `source`. Hver er en linje med navnet, et mellomrom og når mappen `region` sist ble endret i Unix-millisekunder, den nyeste først. Senere versjoner kan legge til mer på linjen etter et nytt mellomrom, så les tidspunktet bare frem til det neste. Tidspunktet er når filer sist ble lagt til i eller fjernet fra mappen, så en sikkerhetskopi som oppdateres på stedet, beholder det gamle. En eier kan ha sikkerhetskopier der som en plugin gjenoppretter fra. Den leser disken hver gang, så ikke kall den hver tick. Lister høyst 4 096, som ikke alltid er de nyeste når det finnes flere, og utelater mapper uten en `region`-mappe eller med et navn `source` ikke tar. Returnerer `unsupported` når eieren ikke har satt en mappe, `io_error` hvis den ikke kan leses, og `budget_exceeded` når plugins har ventet for lenge på filer i denne ticken.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 617 | 1.186 | global, server, live | `dynamic_worlds` | `dynamic_worlds` | versjonsuavhengig |

```c
int32_t calcite_v1_world_template_list(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: `str`. Linjene, tomt hvis det ikke er noen.

## world_regenerate

Erstatter øyeblikksbildet før den tomme verdenen genereres på nytt med samme innstillinger. Sjekk som ved `world_snapshot`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 618 | 1.188 | global, server, live | `dynamic_worlds` | `dynamic_worlds` | versjonsuavhengig |

```c
int32_t calcite_v1_world_regenerate(uint64_t ctx, uint64_t world);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Pluginens dynamiske Anvil-verden. |

Returnerer 0 når kallet lykkes.

## world_set_game_rule

Lagrer regelen ved slutten av tikket bare for denne dimensjonen.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 619 | 1.189 | global, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_world_set_game_rule(uint64_t ctx, uint64_t world, const uint8_t* rule_ptr, size_t rule_len, const uint8_t* value_ptr, size_t value_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Innlastet verden. |
| `rule` | `str` | Bare `minecraft:natural_health_regeneration`. |
| `value` | `str` | `true`, `false` eller tom for å arve. |

Returnerer 0 når kallet lykkes.

## world_set_border_effects

Setter varsler og skade sammen. Verdiene må være endelige og ikke negative.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 620 | 1.189 | global, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_world_set_border_effects(uint64_t ctx, uint64_t world, int32_t distance, int32_t ticks, double buffer, double damage);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Innlastet verden. |
| `distance` | `i32` | Varselavstand i blokker. |
| `ticks` | `i32` | Varseltid i tikk. |
| `buffer` | `f64` | Trygg avstand utenfor i blokker. |
| `damage` | `f64` | Skade per blokk utover dette. |

Returnerer 0 når kallet lykkes.

## recovery_watch

Starter eller stanser registreringen av historikk for gjenoppretting for denne pluginen.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 639 | 1.192 | region, global, server, live | `recovery_history` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_recovery_watch(uint64_t ctx, uint32_t enabled);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `enabled` | `bool` | true for å starte overvåkingen, false for å stoppe den. |

Returnerer 0 når kallet lykkes.

## recovery_query

Legger en forespørsel om gjenopprettingsdata i kø. Les svaret med `recovery_result`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 640 | 1.192 | region, global, server, live | `recovery_read` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_recovery_query(uint64_t ctx, const uint8_t* request_ptr, size_t request_len, int64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `request` | `bytes` | En navnløs NBT-sammensetning med `kind` og `body` for forespørselen. |

Resultat: `i64`. Et forespørselsnummer for denne pluginen.

## recovery_apply

Legger en gjenoppretting med tilstandskontroll i kø. Krever også `world_write` og `action_audit`. Kompensasjon krever i tillegg `recovery_compensate`. Sjekk utfallet med `recovery_result`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 641 | 1.192 | region, global, server, live | `recovery_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_recovery_apply(uint64_t ctx, const uint8_t* request_ptr, size_t request_len, int64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `request` | `bytes` | En navnløs NBT-sammensetning med `kind` og `body` for operasjonen. |

Resultat: `i64`. Et forespørselsnummer for denne pluginen. At forespørselen er godtatt, bekrefter ikke i seg selv at noe er endret.

## recovery_result

Leser et byteområde fra et uforanderlig NBT-svar. Gir `not_found` mens svaret er under behandling og `stale_handle` hvis forespørselsnummeret er utløpt eller tilhører en annen plugin.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 642 | 1.192 | region, global, server, live | `recovery_read` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_recovery_result(uint64_t ctx, int64_t ticket, int32_t offset, int32_t limit, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `ticket` | `i64` | Forespørselsnummeret denne pluginen fikk fra `recovery_query` eller `recovery_apply`. |
| `offset` | `i32` | Den første byten som skal leses, regnet fra null. |
| `limit` | `i32` | Antall byte som skal leses, fra 1 til 1 048 576. |

Resultat: `bytes`. De forespurte bytene fram til slutten av svaret. En kortere side enn forespurt markerer slutten, også når den er på null byte.

## world_look

Leser én del av en innlastet verden, der det dette kallet og kallene før det har gjort med den er regnet med. `time` har `clock`, klokken den går etter, der den har en, `time`, tikkene på den klokken, eller 0 uten klokke, `paused` der den står stille, `rate`, hvor fort den går, `game_time`, `fixed` der dagen står stille, `bright` der himmelen er så lys at ingen kan sove, og `burns` der sola setter fyr på monstre. `weather` har `raining`, `thundering` og hvor mange tikk klarværet, `clear`, regnet, `rain`, og tordenen, `thunder`, varer til. `rules` har serverens spillregler, der av/på-regler er en byte. `settings` har `dimension_type`, `seed`, `difficulty`, `hardcore`, `pvp`, `spawning`, `sea_level`, `logical_height`, `scale`, `ambient_light`, `sky_light`, `ceiling`, `flat`, `autosave`, `view_distance`, `simulation_distance`, `structures`, som er 1 der det lages strukturer, `weather`, som er 1 der det kan regne, og `made` og `without` slik `world_open` fikk dem, eller 0. `spawning` har `monsters` og `animals`, 1 der de dukker opp av seg selv, og `limits` og `every`, hvor mange det kan være per spiller og hvor mange tick det går mellom hver gang det kommer flere, for `monster`, `creature`, `ambient`, `axolotls`, `underground_water_creature`, `water_creature` og `water_ambient` i tur og orden. `ticks` har serverens tickhastighet, `rate`, om den er frosset, `frozen`, eller spurter, `sprinting`, hvor mange `steps` og hvor mye av en `sprint` som gjenstår, hvor lang tid de siste tickene tok, `times`, og snittet, `average`, i nanosekunder. `raids` har `raids`, hvert med nummeret sitt, `raid`, `started`, `status`, som er `ongoing`, `victory`, `loss` eller `stopped`, `ticks`, `omen`, hvor mange av bølgene, `waves`, som har kommet, `spawned`, `pos`, UUID-ene til heltene, `heroes`, handlene til angriperne, `raiders`, og helsen deres til sammen, `health`. `battle` har, i en verden med en dragekamp, `killed`, `previously_killed`, UUID-en til dragen, `dragon`, hvor utgangsportalen er, `portal`, hvor langt den er kommet med å vende tilbake, `stage`, 0 til 4, hvor mange `gateways` som gjenstår, og UUID-ene til krystallene som henter den tilbake, `crystals`. Begge har en `bar`, bosslinjen på skjermen til spillerne: `title`, `color` og `style`, hver et tall, `flags`, 1 for mørk himmel, 2 for musikk og 4 for tåke, lagt sammen, `visible`, `progress` og UUID-ene til spillerne som ser den, `players`. `border` har `damage` for hver blokk forbi `buffer`, `warning_distance` og `warning_time` i tikk. `spawn` har `pos`, `yaw` og `pitch`, eller bare `height`, Y-en generatoren ville hatt den på, der verdenen ikke har fått noen. `spawn` sier også med `first` om spillere kommer til denne verdenen først. `generator` har `stem`, som er verdenens `type` og `generator` slik en dimensjon i en datapakke har dem, `seed`, `structures` og `server`, som er 1 for en verden serveren lager av seg selv. `chunks` har chunkene som er lastet inn, `loaded`, og de som holdes innlastet, `forced`, pakket som `x & 0xFFFFFFFF | z << 32`. Gir `bad_argument` for andre deler.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 702 | 1.193 | server | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_world_look(uint64_t ctx, uint64_t world, const uint8_t* part_ptr, size_t part_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Den innlastede verdenen. |
| `part` | `str` | Hvilken del. |

Resultat: `bytes`. Delen som et NBT-compound.

## world_change

Endrer noe ved en innlastet verden ved tick-barrieren etter et vellykket kall. `world_look` viser det med en gang. Gir `not_found` for en spillregel som ikke finnes, `unsupported` for en klokke eller et vær verdenen ikke har, og `bad_argument` for alt annet som ikke går.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 703 | 1.193 | server | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_world_change(uint64_t ctx, uint64_t world, const uint8_t* act_ptr, size_t act_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Den innlastede verdenen. |
| `act` | `bytes` | Et NBT-compound der `act` sier hva. `rule` setter serverens spillregel `rule` til `value`, 1 eller 0 for av/på, eller verdenens egen hvis det er `pvp` eller `spawn_mobs` og en plugin har laget verdenen. `time` stiller klokken i verdenen til `time` tikk. `weather` setter `raining`, `thundering` og hvor mange tikk klarværet, `clear`, regnet, `rain`, og tordenen, `thunder`, varer til. `spawn` setter startstedet: `pos`, `yaw` og `pitch`. Spillere starter bare der i oververdenen. Med `first` satt til 1 kommer spillere til den verdenen først fra nå av. `border` setter `damage`, `buffer`, `warning_distance` og `warning_time`. `clock` stanser verdenens klokke med `paused` eller gir den en annen `rate`. `autosave` sier om verdenen lagres av seg selv. `distances` setter hvor langt spillerne ser i den, `view`, og hvor langt fra dem den går, `simulation`, 2 til 32 chunker, eller -1 for serverens egen. `spawning` sier om `monsters` og `animals` dukker opp av seg selv, og setter `limit` og `every` for én `category`, for eksempel `minecraft:monster`, eller -1 for spillets egne. `ticks` setter serverens tickhastighet, `rate`, fryser den med `frozen`, og lar den gå `steps` tick mens den er frosset eller en `sprint` på så mange tick, der 0 stopper begge. `raid` setter `omen` og `waves` for raidet med nummeret `raid`. `battle` setter `previously_killed`, henter dragen tilbake med `respawn`, med krystallene som har disse UUID-ene, `crystals`, eller dem rundt portalen, tar det til et trinn, `stage`, 0 til 4, eller avslutter det med -1, setter krystallene på tårnene tilbake med `reset`, lager en `gateway`, ved `pos` hvis den er der, og lager utgangsportalen, `portal`, åpen hvis den er 1. `bar` endrer bosslinjen til raidet med nummeret `raid`, eller uten nummer den til dragekampen: alt det linjen har, og hvem den vises for med `add` og `remove`, lister med UUID-er til spillere. `game_event` lager spillhendelsen `event`, som `minecraft:step`, ved de tre doublene `at`, av entiteten med håndtaket `by` hvis det er med, så sculk hører den. `force` holder chunken `x`, `z` innlastet hvis `forced` er 1, og slipper den hvis det er 0. `ticket` gjør det for pluginen, med `held`, til den slippes eller pluginen stopper. `load` laster chunken `x`, `z` i senere tikk og slipper den kort tid etter: `chunk_loaded` sier når den er der. `inhabited` setter hvor mange tikk, `ticks`, spillere har vært i nærheten av den. `resend` sender den én gang til til spillerne som har den. `save` lagrer verdenene. Det som utelates i `weather` og `border`, blir som det er. |

Returnerer 0 når kallet lykkes.

## feature_look

Hva en feature, som et tre, ville satt på et sted, uten å sette det. Det blir forskjellig hver gang. Chunker rundt som ikke er lastet inn, regnes som luft. Gir det samme som `block_get` der blokken ikke kan leses, `not_found` for en feature som ikke finnes, og `budget_exceeded` for en med flere blokker enn det er plass til. Bare WebAssembly-plugins kan spørre: en native plugin får `unsupported`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 704 | 1.193 | server | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_feature_look(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* feature_ptr, size_t feature_len, uint32_t is_placed, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Posisjonen. |
| `feature` | `str` | ID-en til featuren. |
| `is_placed` | `bool` | Om det er ID-en til en plassert feature, som selv velger steder rundt posisjonen. |

Resultat: `bytes`. Et NBT-compound: `placed`, 1 hvis den ville blitt plassert der, `blocks`, X, Y, Z og tilstanden til hver blokk etter tur, `data`, en liste med blokkentitetene, hver med `pos` og `data`, og `entities`, entitetenes data.

## chunk_look

Leser én del av hvordan en chunk er akkurat nå, uten å laste den inn. `state` har `loaded`, `generated`, `forced`, `inhabited`, tikkene spillere har vært i nærheten, `ticking`, hvor mye av den som tikker: 0 ingenting, 1 blokkene, 2 entitetene også, og `tickets`, ID-ene til pluginene som holder den innlastet. Chunker i en flat verden der ingenting er satt, lagres ikke, så de regnes bare som `generated` fra serveren startet. `contents` har `block_entities`, X, Y og Z for hver blokkentitet etter tur. `viewers` har `players`, håndtakene til spillerne som har den i klienten. `structures` har `structures`, en liste over strukturene som når inn i den, hver med sin `id`, chunken `x`, `z` den begynner i, og `pieces`, det laveste og det høyeste hjørnet av hver del, seks tall hver. Gir `bad_argument` for en annen del. En native plugin får `unsupported` for `state` til en chunk som ikke er lastet inn.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 705 | 1.193 | server | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_chunk_look(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t chunk_z, const uint8_t* part_ptr, size_t part_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `chunk_x` | `i32` | X for chunken. |
| `chunk_z` | `i32` | Z for chunken. |
| `part` | `str` | Hvilken del. |

Resultat: `bytes`. Delen, som et NBT-compound.

## chunk_layer

Blokkene, biomene eller lyset i en hel innlastet chunk i ett kall. Gir `not_found` der chunken ikke er innlastet.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 706 | 1.193 | server | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_chunk_layer(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t chunk_z, uint32_t layer, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `chunk_x` | `i32` | X for chunken. |
| `chunk_z` | `i32` | Z for chunken. |
| `layer` | [`enum:ChunkLayer`](types.md#chunklayer) | Hvilket av dem. |

Resultat: `bytes`. Seksjonene i chunken fra den laveste. Hver begynner med en byte: 1 der én verdi for hele seksjonen følger, 0 der det er én for hver blokk, med indeksen `(y * 16 + z) * 16 + x`. En blokk er en little-endian `u32`, tilstanden, et biom også, nummeret i registeret, og et lysnivå en byte.

## world_open

Åpner en verden mens kallet venter, og lager den hvis det ikke finnes noen med det navnet. Den er der resten av kallet. En verden som har vært åpnet før, beholder innstillingene den ble laget med, uansett hva som gis nå: de i `data/minecraft/world_gen_settings.dat`, så det en plugin har endret der mens verdenen var lukket, gjelder. En ny får spawnen sin der vanilla ville lagt en ny verdens, med mindre pluginen lager noe av terrenget. Returnerer `conflict` når en verden med det navnet er åpen, `io_error` når den ikke kan lages eller leses, med årsaken i loggen, og `wrong_phase` midt i annet arbeid med verdenene, som i en hendelse om en blokk som endrer seg av seg selv. Native plugins, opptak og avspillinger får `unsupported`: for dem åpner `world_create` en verden.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 708 | 1.193 | server | `dynamic_worlds` | `dynamic_worlds` | versjonsuavhengig |

```c
int32_t calcite_v1_world_open(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* settings_ptr, size_t settings_len, uint64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `name` | `str` | Verdenens ID, i et hvilket som helst navnerom. |
| `settings` | `bytes` | En NBT-compound med strengen `dimension_type`, strengen `generator` (en ID for støyinnstillinger, `minecraft:flat` eller `minecraft:debug`, verdenen med alle blokktilstander), `seed` som long, compounden `flat` med innstillingene til en flat verden, slik `generator_settings` har dem i `server.properties`, eventuelt strengen `biome`, det eneste biomet i en verden med støyinnstillinger, og eventuelt byten `structures`, som er 0 for en verden uten strukturer. Strengen `like` kan navngi en lastet verden i stedet for `dimension_type`, `generator`, `seed` og `flat`. Compounden `stem` kan stå i stedet for `dimension_type`, `generator` og `flat`, men ikke sammen med `like`: `type` og `generator` for verdenen, slik en dimensjon i en datapakke har dem. Byten `temporary` er 1 for en verden som slettes når den lukkes, eller ved neste start etter et krasj: da gir en verden med det navnet som er lagret fra før, `io_error`, og verken `world_load` eller `world_unload` sier fra om den. Inten `made` er det pluginen lager av verdenen selv, `1 << stage` for stegene `biomes`, `terrain` og `surface_and_carvers` i `WorldgenStage`: `terrain_wanted` sier fra om chunker som venter på den. Inten `without` er det vanilla ikke lager: 1 for støyen, 2 for overflaten, 4 for huler, 8 for features og det strukturer bygges av, og 16 for mobbene en chunk kommer med. Ingen av dem lagres med verdenen, som er vanilla sin når den åpnes uten dem. `rules` er en compound med en byte, 1 eller 0, for `pvp`, `spawn_mobs` eller begge, som en ny verden da har for seg selv. En som finnes fra før eller er kopiert fra en eldre, beholder det den har. Strengen `older` er navnet på en verden som en plugin laget på en Bukkit-server fra før 26.1, med mappen ved siden av serverens verden. Har `name` ingen mappe ennå, kopierer serveren den, i dagens oppsett og med seeden, spawnen, tiden, været, vanskelighetsgraden, grensen og chunk-billettene den hadde, og åpner kopien. Den eldre mappen endres aldri. Kan den ikke kopieres, blir svaret `io_error`, og det blir det også når det tar mer enn ti sekunder mens spillere er på. Det krever `whole_world`, og uten den er svaret `denied`. |

Resultat: [`handle:world`](README.md#handles). Verdenen.

## world_close

Lukker en verden som en plugin har åpnet, mens kallet venter. Med `whole_world` lukker det også serverens egen Nether eller End, som åpnes igjen slik de var, med `world_open` eller ved neste start. Etterpå er handlet borte. Det kallet gjorde før det, gjøres først: Spillere det sendte til en annen verden, er ute av den, og med `save` lagres også det som kallet endret i den. Plugins får høre om `player_change_world` for disse spillerne når kallet er over. Returnerer `conflict` når en spiller er i den, `denied` for Oververdenen, og for Nether eller End uten den tillatelsen, `io_error` når den ikke kan lagres, og ellers det samme som `world_open`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 709 | 1.193 | server | `dynamic_worlds` | `dynamic_worlds` | versjonsuavhengig |

```c
int32_t calcite_v1_world_close(uint64_t ctx, uint64_t world, uint32_t save);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `save` | `bool` | Om det som er endret i den, skal lagres. Uten det er den slik den sist ble lagret når den åpnes igjen, og serveren lagrer verdener av seg selv med noen minutters mellomrom. |

Returnerer 0 når kallet lykkes.

## terrain_next

Den neste chunken som venter på denne pluginen, i en verden den åpnet med `made`. En chunk-arbeider venter med den til `terrain_make` gir svaret. Returnerer `not_found` når ingen venter. Hendelsen `terrain_wanted` sier når en gjør det. `chunk_load` kan ikke vente på en slik chunk og gir 0: Da lager pluginen det som venter, og laster den inn på nytt. Native plugins får `unsupported`: En `worldgen`-leverandør lager terreng for dem.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 710 | 1.193 | region, global, server, live | `dynamic_worlds` | `dynamic_worlds` | versjonsuavhengig |

```c
int32_t calcite_v1_terrain_next(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: `bytes`. En NBT-compound: `id` som long, strengen `name` med ID-en til verdenen, intene `x` og `z`, inten `stage`, en `WorldgenStage`, intene `min_y` og `height`, bytearrayet `biomes` og, når vanilla har laget noe av den fra før, bytearrayet `blocks`, begge slik `terrain_make` tar dem.

## terrain_make

Gir en chunk fra `terrain_next` blokkene og biomene sine, og lar genereringen av den gå videre. Returnerer `not_found` når chunken ikke venter lenger, og `bad_argument` for blokker eller biomer som ikke er en chunk i denne verdenen. Da venter den fortsatt.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 711 | 1.193 | region, global, server, live | `dynamic_worlds` | `dynamic_worlds` | versjonsuavhengig |

```c
int32_t calcite_v1_terrain_make(uint64_t ctx, uint64_t id, const uint8_t* blocks_ptr, size_t blocks_len, const uint8_t* biomes_ptr, size_t biomes_len, uint32_t again);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `id` | `u64` | `id`-en til chunken. |
| `blocks` | `bytes` | Blokkene i chunken, én seksjon etter den andre fra den laveste, eller ingenting for å la dem være. Hver begynner med en byte: 1 når det følger én tilstand for hele seksjonen, 0 når det følger én for hver blokk, på indeksen `(y * 16 + z) * 16 + x`. En tilstand er en `u32` i little-endian. |
| `biomes` | `bytes` | Biomene i samme form, med 64 av dem per seksjon, ett for hver fjerde blokk i hver retning, på indeksen `(y * 4 + z) * 4 + x`, eller ingenting for å la dem være. |
| `again` | `bool` | Om pluginen skal bli spurt om dette steget for de andre chunkene i verdenen. Ellers forblir de som de er herfra. |

Returnerer 0 når kallet lykkes.

## loot_look

Hva en loot table gir, trukket fra pluginens egen tilfeldighet, uten å legge det noe sted. Returnerer `not_found` for en tabell som ikke finnes. Bare WebAssembly-plugins kan spørre: en native plugin får `unsupported`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 712 | 1.193 | server | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_loot_look(uint64_t ctx, uint64_t world, const uint8_t* roll_ptr, size_t roll_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen den trekkes i. |
| `roll` | `bytes` | Et NBT-compound med ID-en til `table`, og med `pos`, tre doubles, der den trekkes. Uten `pos` kommer bare tabellens `type` tilbake. `random` er tilstanden til tilfeldigheten den trekker fra, en long, `luck` en float, `this` handlen til entiteten looten gjelder og `killer` den til spilleren som drepte den. `filled` sprer det over plassene i en beholder: en byte for hver, 1 der plassen har noe. |

Resultat: `bytes`. Et NBT-compound: `type`, tabellens, `items`, stablene, `slots`, hvilken plass hver går til der `filled` ble gitt, og `over`, 1 der det var flere enn det er plass til, og `random`, tilstanden til tilfeldigheten etterpå.

## template_read

Leser en strukturmal slik filen har den: en fra datapakkene eller fra verdenens `generated`-mappe. Returnerer `not_found` for en som ikke finnes. Bare WebAssembly-plugins kan spørre: en native plugin får `unsupported`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 713 | 1.193 | server | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_template_read(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `name` | `str` | Malens ID, som `minecraft:igloo/top`. |

Resultat: `bytes`. Malen, som et NBT-compound.

## template_look

Hva en strukturmal ville satt på et sted, uten å sette det. Chunker som ikke er lastet inn, regnes som luft. Returnerer `bad_argument` for en mal som ikke gir mening. Bare WebAssembly-plugins kan spørre: en native plugin får `unsupported`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 714 | 1.193 | server | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_template_look(uint64_t ctx, uint64_t world, const uint8_t* template_ptr, size_t template_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `template` | `bytes` | Et NBT-compound med malen og hvordan den plasseres. `size` har hvor mange blokker den er langs X, Y og Z, høyst 96 hver, og `states` tilstandene deres langs X, så Z, så Y, -1 der den lar blokken være. `data` lister blokkentitetene, hver med `at`, plassen blant `states`, og `data`, og `entities` entitetene, hver med `pos`, tre doubles, `block`, tre heltall, og `data`. `pos` sier hvor det første hjørnet kommer, `rotation` er `none`, `clockwise_90`, `180` eller `counterclockwise_90`, `mirror` er `none`, `left_right` eller `front_back`, `integrity` er delen av blokkene som beholdes, 0 til 1, valgt med long-verdien `seed`, og `with_entities` er 0 for å utelate entitetene. |

Resultat: `bytes`. Et NBT-compound: `placed`, 1 hvis den ville blitt plassert, `from` og `size`, boksen den dekker, `states`, hva hver blokk i boksen ville blitt, i samme rekkefølge, -1 der ingenting endres, `beside`, X, Y, Z og tilstanden til hver blokk rundt som endres med den, `data`, en liste med blokkentiteter, hver med `pos` og `data`, `entities`, entitetenes data med `Pos`, og `random`, tilstanden til tilfeldigheten den ble valgt med, etterpå.

## map_look

Leser én del av et kart. `view` har midten, `x` og `z`, `scale`, 0 til 4, `dimension`, ID-en til verdenen det er av, `tracking` og `unlimited`, om det viser spillere og også dem langt unna, `locked`, og `drawn`, ID-en til pluginen som tegner det, der en gjør det. `picture` har `colors`, en byte for hver av de 128 ganger 128 pikslene, rad for rad, og `icons`, det som er på det, hver med sin `type`, en ID i `minecraft:map_decoration_type`, `x` og `y` fra -128 til 127, `rotation`, 0 til 15, og `name`, der den har et. Returnerer `not_found` for et kart som ikke finnes. Bare WebAssembly-plugins kan spørre: en native plugin får `unsupported`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 715 | 1.193 | server | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_map_look(uint64_t ctx, int32_t map, const uint8_t* part_ptr, size_t part_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `map` | `i32` | Kartets nummer, slik en gjenstand har det i `minecraft:map_id`. |
| `part` | `str` | Hvilken del. |

Resultat: `bytes`. Delen, som et NBT-compound.

## map_change

Lager et kart eller endrer et, med en gang. Returnerer `not_found` for et kart som ikke finnes. Bare WebAssembly-plugins kan: en native plugin får `unsupported`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 716 | 1.193 | server | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_map_change(uint64_t ctx, const uint8_t* act_ptr, size_t act_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `act` | `bytes` | Et NBT-compound der `act` sier hva. `make` lager et kart over `world`, en handle, rundt `x`, `z`, med sin `scale`, `tracking` og `unlimited`, slik `map_look` har dem. `explore` lager et som viser omrisset av landskapet, slik et utforskerkart gjør, av `world` rundt `x`, `z` med `scale`. `set` gir `map` de av `x`, `z`, `scale`, `world`, `tracking`, `unlimited` og `locked` som er med. `draw` sier om pluginen tegner `map` selv, `drawn`. Serveren sender ingen et slikt kart: `map_wanted` spør pluginen om det, og den viser det med `show_map` i `entity_act`. |

Resultat: `bytes`. Et NBT-compound med nummeret til `map`.

## structure_look

Hva en struktur laget på et sted ville satt i én chunk, uten å sette det. Det er den strukturen verdenens seed gir stedet, uansett biome. Spørres det om chunkene etter hverandre innenfor ett tikk, er det den samme hele tiden, og delene beholder høyden den første chunken ga dem. Chunker som ikke er lastet inn, regnes som luft. Returnerer `not_found` for en struktur som ikke finnes, `bad_argument` for et sted utenfor verdenen, og `budget_exceeded` for en chunk med flere blokker enn det er plass til. Bare WebAssembly-plugins kan spørre: en native plugin får `unsupported`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 735 | 1.193 | server | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_structure_look(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* structure_ptr, size_t structure_len, int32_t chunk_x, int32_t chunk_z, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Posisjonen. Strukturen starter i chunken til posisjonen. |
| `structure` | `str` | ID-en til strukturen. |
| `chunk_x` | `i32` | X for chunken. Svaret har `box` for alle chunker, også dem strukturen ikke er i. |
| `chunk_z` | `i32` | Z for chunken. |

Resultat: `bytes`. Et NBT-compound: `placed`, 1 hvis strukturen kan være der, `box`, det laveste og det høyeste hjørnet av hele strukturen, og det den ville satt i chunken: `blocks`, `data` og `entities` slik `feature_look` har dem.

## data_upgrade

Et stykke av en verden som en eldre versjon av Minecraft lagret, slik denne lagrer det. `kind` er `block_state`, `block_entity`, `entity`, `chunk`, `player` eller `structure`, eller `item_name` eller `biome`, som har ID-en sin i `id`. En chunk kan ha dimensjonen sin som `dimension` i `__context`, der Minecraft legger den. Et stykke som er like nytt, kommer tilbake som det er. Gir `bad_argument` for et slag som ikke finnes, og for et stykke Minecraft ikke kan oppgradere. `item_upgrade` gjør det for en gjenstandsstabel.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 736 | 1.193 | region, global, worldgen, net, storage, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_data_upgrade(uint64_t ctx, const uint8_t* kind_ptr, size_t kind_len, const uint8_t* data_ptr, size_t data_len, int32_t version, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `kind` | `str` | Hva det er. |
| `data` | `bytes` | Stykket, et NBT-compound i den formen den versjonen hadde. |
| `version` | `i32` | Dataversjonen til den versjonen, for eksempel 3700 for 1.20.4. |

Resultat: `bytes`. Stykket, som et NBT-compound.

## chunks_load

Laster inn flere chunker før kallet returnerer, slik `chunk_load` laster inn én, og lager de nye side om side. Gir `budget_exceeded` for mer enn 4096.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 737 | 1.193 | server | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_chunks_load(uint64_t ctx, uint64_t world, const uint8_t* chunks_ptr, size_t chunks_len, uint32_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `chunks` | `bytes` | X og Z for hver chunk som little-endian `i32`-er. |

Resultat: `u32`. Hvor mange av dem som er lastet inn nå. Færre enn det ble bedt om når serveren ikke kan vente, eller har ventet så lenge den kan i denne ticken.

## world_move_out

Flytter mappen til en verden som ikke er åpen, til pluginens datamappe, mens kallet venter. Det er for en plugin som tar vare på den gamle verdenen når den lager en ny med samme navn. Det skjer i ett steg, så en server som stopper imens, etterlater verdenen på det ene stedet eller det andre. Ligger datamappen på en annen disk, blir mappen først kopiert og så slettet, og en stopp mellom de to etterlater begge. For en mappe serveren ikke laget, trenger pluginen også `whole_world`. Returnerer `conflict` når det alt ligger noe på stien, `not_found` når verdenen ikke finnes eller mappen over stien mangler, og ellers det samme som `world_remove` og `data_folder_make`. `last_error` gir grunnen.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 762 | 1.193 | server | `dynamic_worlds` | `dynamic_worlds` | versjonsuavhengig |

```c
int32_t calcite_v1_world_move_out(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* path_ptr, size_t path_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `name` | `str` | ID-en til verdenen, i et hvilket som helst navnerom. |
| `path` | `str` | Hvor i datamappen mappen skal, etter reglene for `data_folder_make`. |

Returnerer 0 når kallet lykkes.

## world_remove

Sletter mappen til en verden som ikke er åpen, mens kallet venter. Navnet kan brukes igjen til en ny verden. Den flyttes først til side i ett steg, så en server som stopper imens, etterlater verdenen hel eller borte. For en mappe serveren ikke laget, som en som ble kopiert inn for hånd, trenger pluginen også `whole_world`. Returnerer `not_found` når mappen ikke finnes, `denied` uten den tillatelsen eller for Oververdenen, `conflict` når verdenen er åpen eller på vei, en lagringsleverandør har den, eller en annen verden eller en lenke ligger i mappen, `io_error` når disken svikter, og ellers det samme som `world_open`. `last_error` gir grunnen.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 767 | 1.193 | server | `dynamic_worlds` | `dynamic_worlds` | versjonsuavhengig |

```c
int32_t calcite_v1_world_remove(uint64_t ctx, const uint8_t* name_ptr, size_t name_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `name` | `str` | ID-en til verdenen, i et hvilket som helst navnerom. |

Returnerer 0 når kallet lykkes.

## world_clone

Kopierer mappen til en verden til et nytt navn, mens kallet venter. Chunkene, skapningene, interessepunktene og dataene følger med, og innstillingene den ble laget med, og `world_open` åpner kopien. En åpen verden lagres først. Kopien lages ved siden av plassen sin og flyttes inn hel, så en server som stopper imens, etterlater ingen. For en mappe serveren ikke laget, trenger pluginen også `whole_world`. Returnerer `not_found` når verdenen ikke finnes, `conflict` når det nye navnet er opptatt eller en lagringsleverandør har verdenen, `io_error` når den ikke kan lagres eller disken svikter, og ellers det samme som `world_remove`. `last_error` gir grunnen.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 768 | 1.193 | server | `dynamic_worlds` | `dynamic_worlds` | versjonsuavhengig |

```c
int32_t calcite_v1_world_clone(uint64_t ctx, const uint8_t* from_ptr, size_t from_len, const uint8_t* to_ptr, size_t to_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `from` | `str` | ID-en til verdenen som kopieres, åpen eller ikke. |
| `to` | `str` | ID-en til kopien, i et hvilket som helst navnerom. |

Returnerer 0 når kallet lykkes.
