---
title: Server, tid og tilfeldighet
description: Les spilltiden og hvilke spillere som er pålogget, send en melding til alle, og få tilfeldige tall som blir like ved avspilling.
---

# Server, tid og tilfeldighet

Generert av tools/gen_plugin_abi.calx fra plugins/api/v1/calcite_v1.toml. Ikke rediger filen for hånd.

Spilltid, klokkeslett for ticken, spilleroversikt, fellesmeldinger og pluginens egne deterministiske strømmer av tilfeldige tall (D44).

## server_tick

Antall tick siden verdenen ble opprettet, altså vanillas spilltid.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 10 | 1.0 | region, global, worldgen, net, storage, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_server_tick(uint64_t ctx, int64_t* out);
```

Resultat: `i64`. Spilltiden.

## server_now_millis

Klokkeslettet leses én gang ved starten av ticken og registreres i inndataloggen. Alle som spør i samme tick, får samme tid, og `--replay` gjenskaper den (D44).

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 11 | 1.0 | region, global, net, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_server_now_millis(uint64_t ctx, int64_t* out);
```

Resultat: `i64`. Millisekunder siden Unix-epoken.

## server_players

Spilleroversikten ved starten av denne ticken, i fast rekkefølge.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 12 | 1.0 | region, global, net, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_server_players(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: [`layouts:PlayerInfo`](types.md#playerinfo). Én post per pålogget spiller.

## server_broadcast

Sender en systemmelding til alle påloggede spillere eller alle med en bestemt tillatelse. Den distribueres ved barrieren i samme tick. Returnerer `denied` under `plugin_broadcast`, også i tjenester som en behandler kaller.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 13 | 1.0 | region, global, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_server_broadcast(uint64_t ctx, const uint8_t* text_ptr, size_t text_len, const uint8_t* permission_ptr, size_t permission_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `text` | `bytes` | Meldingen som en NBT-tekstkomponent. |
| `permission` | `str` | Tillatelsesnoden spilleren må ha, eller tomt for alle. |

Returnerer 0 når kallet lykkes.

## server_protocol

Protokollversjonen serveren bruker.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 14 | 1.0 | region, global, worldgen, net, storage, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_server_protocol(uint64_t ctx, uint32_t* out);
```

Resultat: `u32`. Protokollens versjonsnummer.

## server_game_version

Minecraft-versjonen serveren kjører, for eksempel `26.4`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 15 | 1.0 | region, global, worldgen, net, storage, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_server_game_version(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: `str`. Versjonsnavnet.

## random_u64

Neste verdi fra pluginens egen strøm av tilfeldige tall i denne regionen, den globale instansen eller dette trinnet i chunkgenereringen. Strømmen har deterministisk seed (D44). For en plugin med `follows = "paper"` kommer den i stedet fra en hemmelighet fra systemet, som ingen kan regne ut.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 16 | 1.0 | region, global, worldgen, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_random_u64(uint64_t ctx, uint64_t* out);
```

Resultat: `u64`. 64 tilfeldige bit.

## random_bytes

Byte fra samme strøm som `random_u64`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 17 | 1.0 | region, global, worldgen, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_random_bytes(uint64_t ctx, uint32_t len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `len` | `u32` | Antall byte. |

Resultat: `bytes`. `len` tilfeldige byte.

## server_worlds

Alle innlastede verdener med byggehøyde, Overworld først. `world_name` gir navnet på en verden.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 278 | 1.20 | region, global, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_server_worlds(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: [`layouts:WorldInfo`](types.md#worldinfo). Én post per verden.

## server_online_mode

Om serveren sjekker spillernes kontoer hos Mojang, `online-mode`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 292 | 1.20 | region, global, net, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_server_online_mode(uint64_t ctx);
```

Returnerer 1 for ja og 0 for nei.

## server_max_players

Hvor mange spillere serveren tar imot, `max-players`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 293 | 1.20 | region, global, net, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_server_max_players(uint64_t ctx);
```

Returnerer antallet. Det høyeste antallet spillere.

## server_level_name

Navnet på mappen til verdenen, `level-name`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 294 | 1.20 | region, global, net, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_server_level_name(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: `str`. Navnet, for eksempel `world`.

## server_plugins

Viser aktive plugins i den rekkefølgen de ble lastet inn. En ny versjon vises først når den tar over. En liste over 1 MiB gir `budget_exceeded`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 487 | 1.103 | region, global, net, server, live | `messaging` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_server_plugins(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: `str`. Ett par `id version` per linje, uten byggmetadata. Hopp over det en rad har etter dem, for senere versjoner kan legge til mer. Tom hvis ingen plugins er aktive.

## server_ticking_worlds

Om dette kallet kjører mens serveren er midt i tikket til en verden, uansett hvilken. Et fryst tikk teller også. Nøstede kall ser samme fase. Både `tick_start` og `tick_end` kjører utenfor den.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 499 | 1.121 | region, global, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_server_ticking_worlds(uint64_t ctx);
```

Returnerer 1 for ja og 0 for nei.

## server_pause_hold

Bestemmer om denne pluginen hindrer pause på tom server. Bruk `on_load`, en global kommando eller en global oppgave. Ellers returneres `wrong_phase`, også i en kommando fra en `live`-plugin, som heller kan planlegge en global oppgave. Bare den siste forespørselen i et vellykket kall gjelder. En ukjent kommando eller en kommando som melder feil, endrer ingenting. Forespørselen bortfaller når pluginen deaktiveres eller erstattes.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 500 | 1.123 | global, server, live | `pause_hold` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_server_pause_hold(uint64_t ctx, uint32_t ticks);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `ticks` | `u32` | Hvor mange servertikk forespørselen gjelder, eller en verdi fra `PauseHold`. Erstatter det som er igjen av denne pluginens forrige forespørsel, og påvirker ikke andres. |

Returnerer 0 når kallet lykkes.

## server_paused

Viser siste avgjørelse om pause på tom server. Avlesning endrer ikke nedtellingen. En forespørsel gjelder fra neste avgjørelse. Verdien er uavhengig av `/tick freeze`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 501 | 1.123 | region, global, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_server_paused(uint64_t ctx);
```

Returnerer 1 for ja og 0 for nei.

## network_servers

Serverne i nettverket denne serveren er med i, den selv medregnet, i samme rekkefølge som i `network.toml`. Tom for en server som ikke er med i et nettverk.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 510 | 1.136 | region, global, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_network_servers(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: `bytes`. En navnløs NBT-liste med compounds, én for hver server: strengene `id` og `name`, og bytene `entry` og `here`, som er 1 for serveren nye spillere kommer til og for denne.

## plugin_description

Leser beskrivelsen av en aktiv plugin og kontrollerer avhengighetene mot de aktive versjonene. Ved ny innlasting vises den gamle beskrivelsen til erstatningen tar over. En ugyldig ID gir `bad_argument`. En plugin som mangler eller er deaktivert, gir `not_found`. Beskrivelsen kan ha opptil 128 avhengigheter og 512 versjonssammenligninger. Teksten som undersøkes og resultatet har hver sin grense på 64 KiB. Overskridelser gir `budget_exceeded`. `server_plugins` forblir tilgjengelig. En plugin kan ennå ikke lese sin egen nye beskrivelse i `on_load`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 540 | 1.155 | region, global, net, server, live | `messaging` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_plugin_description(uint64_t ctx, const uint8_t* plugin_ptr, size_t plugin_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `plugin` | `str` | Tilleggets nøyaktige ID. |

Resultat: `bytes`. En navnløs NBT-sammensetning. Strenger `id`, `name`, `version`. To long-verdier `api_major`, `api_minor`. Valgfri streng `mc_version`. Flaggbyte `reloadable`. Liste over sammensetninger sortert etter ID `dependencies` (`id`, `soft`, `state`). `state` (én av `absent`, `mismatch`, `matched`). Senere versjoner kan legge til flere tilstander.

## server_build

Les spillversjonen, protokollen og API-versjonen til serveren som kjører, og offentlige utgivelsesdata som ble lagt inn ved bygging. Lokale bygg kan mangle slike data.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 541 | 1.155 | region, global, worldgen, net, storage, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_server_build(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: `bytes`. En navnløs NBT-sammensetning. Strengene `channel` og `game_version`, int-verdien `protocol`, long-verdiene `api_major` og `api_minor` og de valgfrie strengene `tag`, `commit`, `commit_time` og `base_time`. `channel` er `release`, `nightly`, `maintenance`, `custom` eller `dev`, og senere versjoner kan legge til flere. `tag` er en utgivelsestag som `v1.1.0`, `commit` en full commit-hash, og tidspunktene er i UTC, for eksempel `2026-12-25T03:27:28Z`.

## scoreboard_read

Verdenens resultattavle slik den er nå, uten det dette kallet har bedt om å endre: NBT-samlingen spillet lagrer den som, med `Objectives`, `PlayerScores`, `DisplaySlots` og `Teams`, hver av dem utelatt når den er tom.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1508 | 1.900 | server | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_scoreboard_read(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: `bytes`. Resultattavlen.

## scoreboard_change

Endrer verdenens resultattavle når kallet er over, i den oppgitte rekkefølgen, slik `/scoreboard` og `/team` gjør, men uten et ord til noen. En endring som ikke kan gjøres, slik som poeng i et mål som ikke finnes, utelates.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1509 | 1.900 | global, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_scoreboard_change(uint64_t ctx, const uint8_t* changes_ptr, size_t changes_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `changes` | `bytes` | En NBT-liste med samlinger som hver har en `op`, i de formene veiledningen om spillere gir. |

Returnerer 0 når kallet lykkes.

## access_read

En av listene som sier hvem som får bli med, og hva de får gjøre, uten det dette kallet har bedt om å endre.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1510 | 1.900 | region, global, net, server, live | `moderation` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_access_read(uint64_t ctx, uint32_t list, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `list` | [`enum:AccessList`](types.md#accesslist) | Listen. |

Resultat: `bytes`. En NBT-liste med samlinger. En operatør har `uuid`, `name`, `level` og `bypass`, en spiller på hvitelisten `uuid` og `name`, en utestengelse `uuid` og `name` eller ellers `ip`, `created` og `source`, og `expires` og `reason` der den har dem. Tider er i millisekunder siden 1970.

## access_change

Endrer en av disse listene når kallet er over, og lagrer den. Ingen får beskjed, og ingen som er her, kobles fra: det gjør `player_kick`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1511 | 1.900 | global, server, live | `moderation` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_access_change(uint64_t ctx, uint32_t list, const uint8_t* entry_ptr, size_t entry_len, uint32_t add);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `list` | [`enum:AccessList`](types.md#accesslist) | Listen. |
| `entry` | `bytes` | En NBT-samling slik `access_read` gir en. `uuid`, eller `ip`, sier hvem det gjelder, og resten kan utelates. |
| `add` | `bool` | Om den skal legges til, over en som er der, eller tas av. |

Returnerer 0 når kallet lykkes.

## server_settings

Innstillingene serveren kjører med nå, etter navnene i `server.properties`. En kommando eller administrasjonsgrensesnittet kan ha endret en siden serveren startet. Alle innstillingene vanilla kjenner er med, bortsett fra passord, nøkler og lignende.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1512 | 1.900 | region, global, net, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_server_settings(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: `bytes`. En NBT-samling: en byte for hver som er av eller på, en int for et tall og en streng for resten. `server-port` er 0 til serveren lytter.

## server_set_setting

Endrer en innstilling og det den gjør når kallet er over, og skriver den til `server.properties`, slik administrasjonsgrensesnittet gjør. `not_found` for en som ikke kan endres mens serveren kjører, og `bad_argument` for en verdi den ikke kan ha.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1513 | 1.900 | global, server, live | `console` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_server_set_setting(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* value_ptr, size_t value_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `name` | `str` | Navnet i `server.properties`, for eksempel `max-players` eller `white-list`. |
| `value` | `bytes` | Verdien, slik `server_settings` gir den. |

Returnerer 0 når kallet lykkes.

## server_data_version

Nummeret spillet gir formatet på de lagrede dataene sine, som øker med hver versjon: 5141 for 26.4.1.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1515 | 1.900 | region, global, worldgen, net, storage, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_server_data_version(uint64_t ctx, int32_t* out);
```

Resultat: `i32`. Nummeret.

## server_data_packs

Datapakkene serveren har funnet, og hvilke av dem som er på, slik `/datapack list` har dem. Et NBT-compound med to lister. `packs` har et compound for hver pakke i rekkefølgen til ID-ene: `id`, `title` og `description` som tekstkomponenter, `shown`, teksten den kommandoen viser av den, `source` (`built_in`, `feature`, `world` eller `plugin`), `compatibility` (`compatible`, `too_old`, `too_new` eller `unknown`) og `features`, funksjonsflaggene den trenger. `enabled` har ID-ene til dem som er på, i rekkefølgen de lastes. Kjør `datapack` med `command_run_console` for å slå en på eller av.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1641 | 1.900 | region, global, net, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_server_data_packs(uint64_t ctx, uint32_t refresh, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `refresh` | `bool` | Om den skal lete etter pakker på nytt først, som `/datapack list` gjør. Det går bare i server-scopet, ellers blir det `wrong_scope`. En pakke som er borte, er av etterpå, og ellers endres ingenting før neste omlasting. |

Resultat: `bytes`. Pakkene, et NBT-compound.

## server_time_zone

Navnet på tidssonen serverens maskin er i, slik tz-databasen har det, for eksempel `Europe/Oslo`. Det er for en plugin som viser et klokkeslett eller venter på et. Hvor langt sonen ligger foran UTC, endrer seg i løpet av året, så slå det opp for tidspunktet det gjelder. Navnet er `UTC` når maskinen ikke oppgir noe. Det leses når serveren starter, og registreres i inndataloggen, så `--replay` gir det samme.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1670 | 1.900 | region, global, worldgen, net, storage, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_server_time_zone(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: `str`. Navnet, for eksempel `Europe/Oslo`.
