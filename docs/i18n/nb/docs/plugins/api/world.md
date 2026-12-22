---
title: Verdener
description: Funksjonene i gruppen world i calcite_v1.
---

# Verdener

Generert av tools/gen_plugin_abi.calx fra plugins/api/v1/calcite_v1.toml. Ikke rediger filen for hånd.

Verdener, høydekart, lyder og partikler samt verdener som opprettes mens serveren kjører.

## world_by_name

En innlastet verden slått opp etter dimensjonens ID.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 51 | 1.0 | region, global | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_world_by_name(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `name` | `str` | Dimensjonen, for eksempel `minecraft:the_nether`. |

Resultat: [`handle:world`](README.md#handles). Verdenen.

## world_name

Dimensjons-ID-en til en verden.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 52 | 1.0 | region, global, worldgen | ingen | `core` | versjonsuavhengig |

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
| 53 | 1.0 | global | `dynamic_worlds` | `dynamic_worlds` | versjonsuavhengig |

```c
int32_t calcite_v1_world_create(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* settings_ptr, size_t settings_len, uint64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `name` | `str` | Den nye dimensjonens ID i pluginens navnerom. |
| `settings` | `bytes` | En NBT-compound med strengene `dimension_type` og `generator` (ID for støyinnstillinger i vanilla), `seed` som long og eventuelt strengene `storage` (standard er `anvil`, ellers navnet fra en plugins `storage_claim`) og `source` (navn på en Anvil-mal, bare brukt med `anvil` og hvis målet ikke finnes). |

Resultat: [`handle:world`](README.md#handles). Verdenen som venter på å bli åpnet.

## world_unload

Legger utlasting av en verden pluginen har opprettet, i kø til tick-barrieren og returnerer pending. Gjenta kallet for å hente resultatet. En konflikt betyr at verdenen har spillere eller er opptatt. Pluginen kan teleportere spillerne ut og prøve igjen. Kallet flytter ingen spillere og lykkes bare hvis dataene lagres varig.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 54 | 1.0 | global | `dynamic_worlds` | `dynamic_worlds` | versjonsuavhengig |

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
| 55 | 1.0 | region | ingen | `core` | versjonsuavhengig |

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
| 56 | 1.0 | region | ingen | `core` | versjonsuavhengig |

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

Viser partikler innenfor vanillas vanlige rekkevidde på 32 blokker. Posisjonen må være i den kallende regionen. Partikkeltyper som krever tilleggsvalg, gir `unsupported`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 57 | 1.0 | region | ingen | `core` | versjonsuavhengig |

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
| 170 | 1.0 | global | `dynamic_worlds` | `dynamic_worlds` | versjonsuavhengig |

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
| 190 | 1.1 | global | ingen | `core` | versjonsuavhengig |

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
| 191 | 1.1 | global | `world_write` | `core` | versjonsuavhengig |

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
| 192 | 1.1 | global | `world_write` | `core` | versjonsuavhengig |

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
| 193 | 1.1 | global | `world_write` | `core` | versjonsuavhengig |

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
| 194 | 1.1 | global | `world_write` | `core` | versjonsuavhengig |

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
| 195 | 1.1 | global | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_world_set_difficulty(uint64_t ctx, uint64_t world, int32_t difficulty);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Den innlastede verdenen. |
| `difficulty` | `i32` | 0 for peaceful, 1 for easy, 2 for normal eller 3 for hard. |

Returnerer 0 når kallet lykkes.

## world_set_time

Stiller standardklokken i den valgte verdenen ved tick-barrieren.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 196 | 1.1 | global | `world_write` | `core` | versjonsuavhengig |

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
| 197 | 1.1 | global | `world_write` | `core` | versjonsuavhengig |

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

Laster ut en tom, dynamisk Anvil-verden med varig lagring og erstatter det eneste øyeblikksbildet utenfor ticken. Gjenta kallet etter `pending`. Åpne verdenen på nytt etter navn når operasjonen er ferdig. Gir `unsupported` når `rescue-journal` er på, og det er standard.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 199 | 1.1 | global | `dynamic_worlds` | `dynamic_worlds` | versjonsuavhengig |

```c
int32_t calcite_v1_world_snapshot(uint64_t ctx, uint64_t world);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Pluginens dynamiske Anvil-verden. |

Returnerer 0 når kallet lykkes.

## world_rollback

Laster ut en tom, dynamisk Anvil-verden og gjenoppretter øyeblikksbildet utenfor ticken. Gjenta kallet etter `pending`. Åpne verdenen på nytt etter navn når operasjonen er ferdig. Gir `unsupported` når `rescue-journal` er på, og det er standard.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 200 | 1.1 | global | `dynamic_worlds` | `dynamic_worlds` | versjonsuavhengig |

```c
int32_t calcite_v1_world_rollback(uint64_t ctx, uint64_t world);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Pluginens dynamiske Anvil-verden. |

Returnerer 0 når kallet lykkes.

## world_delete

Laster ut og sletter en tom, dynamisk Anvil-verden og øyeblikksbildet utenfor ticken. Gjenta kallet etter `pending`. Malen forblir uendret. Gir `unsupported` når `rescue-journal` er på, og det er standard.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 201 | 1.1 | global | `dynamic_worlds` | `dynamic_worlds` | versjonsuavhengig |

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
| 225 | 1.5 | region, global | ingen | `core` | versjonsuavhengig |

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
| 226 | 1.5 | region, global | `world_write` | `core` | versjonsuavhengig |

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
| 230 | 1.5 | region | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_world_restore(uint64_t ctx, uint64_t world, const uint8_t* plan_ptr, size_t plan_len, int64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen til regionen som kaller. |
| `plan` | `bytes` | Planen som en NBT-compound. Se veiledningen for verdener og blokker. |

Resultat: `i64`. Et forespørselsnummer som gjelder for denne pluginen. Bare `world_restore_result` forteller om noe ble endret.
