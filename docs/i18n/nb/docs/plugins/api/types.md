---
title: Typer
description: Enum-typer i calcite_v1 og minneoppsett for poster som overføres i bolker.
---

# Typer

Generert av tools/gen_plugin_abi.calx fra plugins/api/v1/calcite_v1.toml. Ikke rediger filen for hånd.

## Enum-typer {#enums}

Enum-verdier sendes over ABI-et som `u32`. I en enum med flagg er hver verdi representert ved en bit.

### LogLevel

Alvorlighetsgraden til en logglinje.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `trace` | 0 | Detaljer for å spore et problem. |
| `debug` | 1 | Detaljer for feilsøking. |
| `info` | 2 | Normal drift. |
| `warn` | 3 | Noe operatøren bør se på. |
| `error` | 4 | Noe gikk galt. |

### GameMode

Spillerens spillmodus.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `survival` | 0 | Spillmodusen survival. |
| `creative` | 1 | Spillmodusen creative. |
| `adventure` | 2 | Spillmodusen adventure. |
| `spectator` | 3 | Spillmodusen spectator. |

### Registry

Registrene der en ID med navnerom slås opp eller registreres.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `block` | 0 | Blokker. |
| `item` | 1 | Items. |
| `entity_type` | 2 | Entitetstyper. |
| `block_entity_type` | 3 | Typer blokkentiteter. |
| `fluid` | 4 | Væsker. |
| `biome` | 5 | Biomer. |
| `dimension_type` | 6 | Dimensjonstyper. |
| `sound_event` | 7 | Lydhendelser. |
| `particle_type` | 8 | Partikkeltyper. |
| `mob_effect` | 9 | Mob-effekter. |
| `enchantment` | 10 | Enchantments. |
| `data_component_type` | 11 | Typer datakomponenter med kodeker for nettverk og NBT. |
| `menu` | 12 | Menytyper (skjermbilder). |
| `recipe_type` | 13 | Oppskriftstyper. |
| `recipe_serializer` | 14 | Serialiseringsfunksjoner for oppskrifter. |
| `command_argument_type` | 15 | Argumenttyper for kommandoer. |
| `damage_type` | 16 | Skadetyper. |
| `potion` | 17 | Eliksirer. |
| `attribute` | 18 | Entitetsattributter. |
| `game_event` | 19 | Spillhendelser, som vibrasjoner i sculk. |
| `density_function` | 20 | Tetthetsfunksjoner for verdensgenerering. |
| `structure` | 21 | Strukturer i verdensgenereringen. |
| `loot_table` | 22 | Loot tables. |
| `dimension` | 23 | Dimensjoner (level stems). |
| `villager_profession` | 24 | Yrker for landsbyboere. |

### Heightmap

Vanillas høydekarttyper.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `world_surface_wg` | 0 | Høyeste blokk som ikke er luft, under generering. |
| `world_surface` | 1 | Høyeste blokk som ikke er luft. |
| `ocean_floor_wg` | 2 | Høyeste blokk som hindrer bevegelse, under generering. |
| `ocean_floor` | 3 | Høyeste blokk som hindrer bevegelse. |
| `motion_blocking` | 4 | Høyeste blokk som hindrer bevegelse eller inneholder væske. |
| `motion_blocking_no_leaves` | 5 | Som `motion_blocking`, men uten løv. |

### ChunkLayer

Hva `chunk_layer` leser av en chunk.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `biomes` | 0 | Biomene. |
| `sky_light` | 1 | Lyset fra himmelen. |
| `block_light` | 2 | Lyset fra blokker. |
| `blocks` | 3 | Blokkene. |

### BlockMirror

Retningen et utvalg blokker speilvendes i før det roteres.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `none` | 0 | Ingen speilvending. |
| `left_right` | 1 | Snu Z-aksen slik at nord og sør bytter plass. |
| `front_back` | 2 | Snu X-aksen slik at øst og vest bytter plass. |

### BlockRotation

Rotasjonen rundt Y-aksen sett ovenfra.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `none` | 0 | Ingen rotasjon. |
| `clockwise_90` | 1 | Roter 90° med klokken, fra nord til øst. |
| `clockwise_180` | 2 | Roter 180°. |
| `counterclockwise_90` | 3 | Roter 90° mot klokken, fra nord til vest. |

### BlockUpdate

Hvordan en blokkendring utføres, med samme flagg som vanillas `setBlock`. Vanlig verdi er `neighbors` pluss `clients`. Et sett med bitflagg.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `neighbors` | 1 | Oppdater naboblokkene. |
| `clients` | 2 | Send endringen til klientene. |
| `invisible` | 4 | Hopp over ny gjengivelse på klientene. |
| `immediate` | 8 | Gjengi på nytt på klientene med en gang. |
| `known_shape` | 16 | Hopp over oppdatering av naboblokkenes form. |
| `suppress_drops` | 32 | Ikke slipp noe fra en blokk som erstattes. |
| `move_by_piston` | 64 | Blokken flyttes av et stempel. |
| `skip_shape_update_on_wire` | 128 | Hopp over oppdatering av formen på redstone-ledningene rundt blokken. |
| `skip_block_entity_sideeffects` | 256 | Blokkentiteten utfører ingen handling når den fjernes. En beholder slipper dermed ikke innholdet. |
| `skip_on_place` | 512 | Ikke kjør `onPlace` for den nye blokken. |

### Priority

Når en håndterer kjører i forhold til andre for samme hendelse eller pakke. Ved lik prioritet kjører avhengighetene først, deretter pluginene i ID-rekkefølge.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `early` | 0 | Først. Kan endre utfallet og avbryte. |
| `normal` | 1 | Standard. Kan endre utfallet og avbryte. |
| `late` | 2 | Etter `normal`. Kan endre utfallet og avbryte. |
| `observe` | 3 | Sist. Ser det endelige utfallet og kan ikke endre det. |

### CommandAnswer

Hva et kall til en plugins kommando returnerer når det ikke feilet.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `done` | 0 | Den kjørte, slik alle andre verdier fra null og opp også sier. |
| `unknown` | 1313820229 | Kommandoen finnes ikke for den som ga den, og serveren svarer som for en ukjent kommando. Tallet er ett ingen returnerer ved et uhell. |
| `threw` | 1414025815 | Det kom et unntak ut av den. Den som ga den ytterste kommandoen som kjører, får vite at den feilet, med det kallet ga ut som grunn, og det som fortsatt venter i køen, droppes, som når en av spillets egne kommandoer kaster et unntak. |

### PermissionDefault

Hvem som har en tillatelsesnode når ingen tilgangsleverandør bestemmer noe annet.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `everyone` | 0 | Alle spillere. |
| `op_level_1` | 1 | Operatører på nivå 1 eller høyere. |
| `op_level_2` | 2 | Operatører på nivå 2 eller høyere. |
| `op_level_3` | 3 | Operatører på nivå 3 eller høyere. |
| `op_level_4` | 4 | Operatører på nivå 4. |
| `nobody` | 5 | Ingen før tillatelsen gis. |
| `not_op` | 6 | Alle spillere som ikke er operatører. |

### DataOwner

Hva en lagret post tilhører og følger med (D36).

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `global` | 0 | Pluginens globale instans. Nøkkelen er 0. |
| `player` | 1 | En spiller, angitt med spillerhandle og lagret etter UUID. |
| `entity` | 2 | En entitet, angitt med entitetshandle og lagret etter UUID. Entiteten til en spiller er spilleren. De varige postene fjernes når entiteten drepes, despawner eller forkastes, og blir værende når den lastes ut. |
| `chunk` | 3 | En chunk, angitt med chunkhandle. Posten følger chunken når regioner deles eller slås sammen. |
| `world` | 4 | En verden, angitt med verdenshandle. |

### Lifetime

Hvor lenge en lagret post beholdes.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `saved` | 0 | Lagres ved siden av verdenen ved automatisk lagring og avslutning, og i rescue-journalen. |
| `session` | 1 | Beholdes i minnet til spilleren forlater serveren, entiteten er borte eller lastes ut, chunken eller verdenen lastes ut eller serveren stopper. Følger med ved hot restart. |

### TaskOwner

Hva en planlagt oppgave følger. Den kjører i regionen der eieren er når oppgaven utløses.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `global` | 0 | Den globale instansen. Nøkkelen er 0. |
| `player` | 1 | En spiller. Oppgaven fjernes når spilleren logger ut. |
| `entity` | 2 | En entitet. Oppgaven fjernes når entiteten er borte eller lastes ut. Entiteten til en spiller er spilleren. |
| `chunk` | 3 | En chunk. Oppgaven fjernes når chunken lastes ut. En kjøring som kommer mens chunken ikke er helt lastet inn, hoppes over. |

### MessageTarget

Hvor en melding sendes. Meldinger leveres ved barrieren etter stigende avsender-ID og deretter i senderekkefølge (D50).

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `global` | 0 | Pluginens globale instans. Nøkkelen er 0. |
| `player` | 1 | Regionen der spilleren er. |
| `entity` | 2 | Regionen der entiteten er. Meldingen forkastes hvis entiteten er borte eller lastet ut innen da. |
| `chunk` | 3 | Regionen der chunken er. Meldingen forkastes hvis chunken ikke er lastet inn innen da, med mindre flaggene ber om å laste den inn. |

### ProviderMode

Hvordan en leverandør reserverer et spillsystem.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `wrap` | 0 | Pakker inn neste leverandør og kan kalle den med `provider_call_next`. Lag kombineres i prioritetsrekkefølge. |
| `replace` | 1 | Erstatter hele systemet for sitt mål. Én plugin vinner for hvert mål. Konflikter logges og meldes til operatørene i chatten. |

### WorldOpenState

Status for åpning av en dynamisk verden ved siste tick-barriere.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `pending` | 0 | Ikke publisert ennå. |
| `ready` | 1 | Publisert og klar til bruk. |
| `failed` | 2 | Verdenen kunne ikke åpnes. |

### AccessList

En liste som sier hvem som får bli med, eller hva de får gjøre.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `operators` | 0 | Operatørene. |
| `whitelist` | 1 | Hvitelisten. |
| `bans` | 2 | De utestengte spillerne. |
| `ip_bans` | 3 | De utestengte IP-adressene. |

### VirtualKind

Typer objekter som bare finnes som pakker.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `fake_block` | 0 | Blokker som vises i stedet for de virkelige. |
| `fake_entity` | 1 | En entitet som bare finnes som pakker. Dette omfatter også visningsentiteter. |
| `hologram` | 2 | Tekstlinjer som svever på en posisjon. |
| `boss_bar` | 3 | En bossbar. |
| `scoreboard` | 4 | Et sidepanel med justerbare poengsummer, et mål i listen eller under navnet, eller et lag med regler for den som ser det. Verdenens poengtavle endres ikke. |
| `tab_list` | 5 | En kunstig oppføring, topptekst og bunntekst eller spillere som skjules fra tab-listen for denne spilleren. |
| `dialog` | 6 | Et dialogvindu. |
| `camera` | 7 | En kameraposisjon spilleren ser fra. |
| `world_border` | 8 | En world border som bare denne spilleren ser. |

### FileOp

Hva en asynkron filoperasjon gjør i pluginens egen mappe.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `read` | 0 | Leser hele filen. |
| `write` | 1 | Erstatter filen atomisk. |
| `append` | 2 | Legger til innhold på slutten av filen. |
| `delete` | 3 | Fjerner filen. |
| `list` | 4 | Lister navnene i en mappe, ett per linje. |

### PackSource

Hva `resource_pack_publish` lager pakken av.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `file` | 0 | En ferdig zip under `plugins/<id>/files/`, som serveres akkurat som den er. |
| `folder` | 1 | En mappe under `plugins/<id>/files/`, som Calcite zipper. Navn som starter med punktum, tas ikke med. |
| `zip` | 2 | Bytene til en ferdig zip, som serveres akkurat som de er. |
| `entries` | 3 | Filer Calcite zipper: en NBT-compound uten navn fra hver sti i pakken, som `assets/minecraft/lang/en_us.json`, til innholdet som en bytetabell. |

### SocketKind

Typer asynkrone sockets.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `tcp` | 0 | En TCP-tilkobling. |
| `udp` | 1 | En UDP-socket. |
| `websocket` | 2 | En WebSocket-tilkobling. |
| `tls` | 3 | En TCP-tilkobling kryptert med TLS, til en server som alltid får sertifikatet sitt kontrollert. Sertifikater i PEM etter et linjeskift i adressen brukes i stedet for systemets. |

### ProtocolState

Tilkoblingstilstandene i protokollen.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `handshake` | 0 | Håndtrykket. |
| `status` | 1 | Statusping. |
| `login` | 2 | Innlogging. |
| `configuration` | 3 | Konfigurasjon. |
| `play` | 4 | Spill. |

### Direction

Hvilken vei en pakke sendes.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `serverbound` | 0 | Fra klienten til serveren. |
| `clientbound` | 1 | Fra serveren til klienten. |

### FrameDirection

Retningsverdier pakket i `(target >> 8) & 0xFF` for `CallKind.frame`-kall.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `serverbound` | 0 | Fra klienten til serveren. |
| `clientbound` | 1 | Fra serveren til klienten. |
| `closed` | 2 | Tilkoblingen ble lukket. Kallet er skrivebeskyttet; endrende net-kall returnerer `wrong_phase`. |
| `accepted` | 3 | Godkjent innlogging før konfigurasjon eller venting på bekreftelse. Pakke-ID er null. Inndata er den endelige profilen i NBT med `name`, `uuid` (IntArray) og eventuelle `properties`. Send innloggingssvaret med `frame_emit` i retningen `clientbound`; `serverbound` med `frame_emit`, `packet_cancel`, `packet_replace`, `frame_replace`, `connection_protocol_set`, `registry_remap_fallback`, `async_http` og `async_sql` returnerer `wrong_phase`. |

### CallKind

Hvorfor hosten kaller pluginens `calcite_v1_on_call`. Les eventuelle inndata med `invocation_input`.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `event` | 0 | En hendelse. Målet er hendelsens ID. Bare når pluginen abonnerer på samme hendelse med flere prioriteter, inneholder de 32 høyeste bitene prioriteten pluss én. Inndataene er en NBT-compound med hendelsesfeltene. |
| `command` | 1 | En kommando. Målet er kommandohandlet. Inndataene er argumentene som en NBT-compound. |
| `task` | 2 | En oppgave ble utløst. Målet er callbacknummeret som ble gitt til `task_schedule`. Inndataene er verdiene oppgaven har fanget opp. |
| `message` | 3 | En melding kom fram. Målet er kanalen. Inndataene er nyttelasten. |
| `provider` | 4 | En leverandøroperasjon. Mottakeren er handlet til leverandøren eller, for operasjonen `goal` i `mob_ai`, handlet fra `goal_add`. Operasjonen og inndataene følger beskrivelsen hos leverandøren. |
| `service` | 5 | En annen plugin kalte en eksportert tjeneste. Målet er tjenestehandlet. Inndataene er funksjonsindeksen som en u32 i little-endian-format, den kallende pluginens ID som én lengdebyte og tilsvarende antall byte, og til slutt innsenderens inndata. En tjeneste sjekker innsenderens ID før den handler på vegne av denne. |
| `async` | 6 | En asynkron operasjon ble fullført. Målet er callbacknummeret. Les resultatet med `async_result`. |
| `packet` | 7 | En oppfanget pakke. Målet er abonnementshandlet. Les pakken med `packet_read`. |
| `config_task` | 8 | Et trinn i en konfigurasjonsoppgave. Målet er oppgavehandlet. Ved start er inndataene klientens NUL-separerte kanalliste, som kan være tom. Ved svar er det kanalen som en protokollstreng etterfulgt av nyttelasten. |
| `reload` | 9 | Pluginen ble lastet på nytt under kjøring. Den nye versjonens `calcite_v1_on_load` lyktes, og den nye versjonen overtok. Målet er 0. Inndataene er versjonen som ble erstattet, i UTF-8. |
| `rpc` | 10 | En klient på administrasjonsserveren kalte en metode registrert med `rpc_register`. Målet er metodehandlet. Inndataene er forespørselens `params` som JSON-tekst, eller tomt hvis feltet mangler. Resultatet settes med `invocation_output` som JSON-tekst. Uten resultat blir svaret `null`. Negativ status gir feil -32603 med utdatateksten på opptil 1 KiB som `data`. Som ved et avvist tjenestekall teller dette ikke som en kjørefeil. Ved panikk eller overskredet budsjett returneres feilen uten `data`. |
| `callback` | 11 | En callback for en egendefinert blokk eller entitetstype fra listen `callbacks`. Den kalles på pluginen som registrerte typen. Målet er handlet til typens registeroppføring. Inndataene er callbackens bit, en `BlockCallback` eller `EntityCallback` som en u32 i little-endian-format, etterfulgt av posten som callbacken angir. Callbacken kjører på tick-tråden i blokkens eller entitetens region og bruker tick-budsjettet. `use`, `break` og `interact` kjører når spilleren utfører handlingen. En entitets `tick` og deretter `physics` kjører når turen avsluttes, og `hurt` kjører etter kampkjeden. En blokks `neighbor`, `place`, `tick` og `random_tick` kjører i utløsningsrekkefølge ved slutten av steget som utløste dem. Callbacken kan lese og endre blokker i sin region. Svaret kan være tomt. For `use` og `interact` kan det også være én byte med verdien 1 når pluginen har håndtert handlingen og malens egen kode skal hoppes over. For `hurt` kan det være én byte med verdien 1 for å godta treffet, og for `physics` en `Vec3`. For `neighbor`, `tick`, `random_tick` og `place` kan det være en forsinkelse på 1–72 000 tick som en u32 i little-endian-format. Det planlegger en tick på blokkens posisjon hvis blokken fortsatt har samme tilstand. Andre svar regnes som feil. Et mislykket kall gjør ingenting mer. |
| `dialog` | 12 | Spillerens første gyldige svar på en virtuell dialog sendes bare til eieren og belastes klientbudsjettet. Målet er det virtuelle objektets handle. Inndataene er en NBT-compound med player (spillerhandle som Long), button (Int, fra 0) og fields (compound med feltene i dialogen etter navn: en String du ikke kan stole på for et tekstfelt, ID-en som er valgt som String for et valg, 0 eller 1 som Byte for en avkrysningsboks og en Float for en glidebryter). Returverdien er en statuskode og inneholder ingen pakke. |
| `service_undo` | 13 | Et tjenestekall som hadde bedt om varsling, ble angret. Varselet leveres etter det ytterste kallet i tjenestekallets kontekst med opprinnelig tjenestehandle og inndata. |
| `frame` | 14 | En rå protokollramme på en tilkobling denne pluginen har tatt over med `connection_translate`, eller et varsel om lukking eller godkjent innlogging. `target` pakker protokolltilstand (`target & 0xFF`), `FrameDirection` (`(target >> 8) & 0xFF`: 0 mot server, 1 mot klient, 2 lukket, 3 godkjent) og pakke-ID på linjen (`target >> 16`, eller 0 ved `closed` og `accepted`). Inndata (`packet_read` eller `invocation_input`) er pakkekroppen uten lengde og ID, tom ved `closed`, eller den endelige NBT-profilen ved `accepted`. Bruk `packet_cancel` for å droppe, `packet_replace` for å bytte kropp med samme ID, `frame_replace` for å bytte både ID og kropp, og `frame_emit` for å sende ekstra rammer i begge retninger (bare `clientbound` ved `accepted`). Ved `closed` er kallet skrivebeskyttet. Hvis et `frame`-kall feiler, feiler Calcite lukket og kobler fra klienten. |

### TranslateFlag

Valg som sendes til `connection_translate` når en plugin tar over en tilkobling for rå rammeoversettelse. Et sett med bitflagg.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `own_login` | 1 | Pluginen styrer innloggingsutvekslingen i stedet for Calcites 26.4.1 X25519-flyt. Calcite sender alle innkommende login-rammer til `frame`-kall og venter på `connection_login_complete` eller `connection_disconnect`. |
| `connection_heap` | 2 | Bare for det native Calx-SDK-et. `calcite.abi.connection_frame` lagrer tilstand i en egen heap per tilkobling (begrenset til 256 aktive tilkoblingsheaper på hele serveren) med samme grense som pluginens heap. Den frigjøres ved lukking, feil eller avlasting. Andre kjøremiljøer returnerer unsupported. |
| `notify_accepted` | 4 | Krever `own_login`. Be om én `accepted`-melding etter alle adgangskontroller, også venting på en tidligere tilkobling. Ingen melding ved avslag. |
| `legacy_login` | 8 | La Calcite autentisere oversatte klienter fra utgitte versjoner fra 1.8 til og med 26.3 med klientens egen nøkkelutveksling. Kan ikke kombineres med `own_login`. |
| `resume` | 16 | Pluginen kan ta over tilkoblingen igjen i play etter en varm omstart, så spilleren fortsatt er tilkoblet. Den nye prosessen viser pluginene klientens håndtrykk på nytt. Den som gjør krav på tilkoblingen med dette valget, får rammer til klienten i `play` som fjerner bosslinjene og spillerlisten, og deretter `start_configuration`, konfigurasjon og `login` som for en ny spiller. `connection_state_read` gir den det pluginen med samme ID sist lagret i den gamle prosessen. Uten dette valget må spilleren koble til på nytt. |

### EventFlag

Hva `event_flags` sier om den aktive hendelsen. Et sett med bitflagg.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `cancellable` | 1 | Håndtereren kan avbryte den. Uten denne biten gir `event_cancel` `denied`. Et veto i `player_break_check` eller `block_break_check` kan likevel ikke trekkes tilbake. |
| `writable` | 2 | Håndtereren kan endre minst ett av feltene. `event_set_field` kan likevel avvise et annet, for eksempel `drops` i `block_break` når noen items allerede har spawnet. |
| `cancelled` | 4 | Den er avbrutt så langt, som `event_cancelled` sier. |

### ParticleFlag

Hvordan `particle_show` viser en partikkel. Et sett med bitflagg.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `force` | 1 | Som `/particle` med `force`: opptil 512 blokker unna, også for spillere som har skrudd ned partikler. Uten denne biten viser en klient ingen som er over 32 blokker unna. |

### BlockCallback

Callbackene til en egendefinert blokk har én bit hver, som angitt i `callbacks` i definisjonen. De avgjør hvilke blokkmetoder fra vanilla pluginen håndterer for blokken.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `neighbor` | 1 | `neighborChanged` kjører når en naboblokk endres, etter malens egen metode og mens blokken fortsatt har samme tilstand. Inndata er `BlockNeighborCall`. |
| `tick` | 2 | `tick` kjører etter malens egen metode ved en planlagt tick på posisjonen. Inndata er `BlockTickCall`. |
| `random_tick` | 4 | `randomTick` kjører etter malens egen metode når blokken får en tilfeldig tick. Tilstandene får tilfeldige tick. Inndata er `BlockTickCall`. |
| `use` | 8 | `useWithoutItem` og `useItemOn` kjører før malens egen metode når en spiller bruker blokken. Inndata er `BlockUseCall`. |
| `break` | 16 | `playerDestroy` kjører etter malens egen metode når en spiller ødelegger blokken. Inndata er `BlockBreakCall`. |
| `place` | 32 | `onPlace` kjører etter malens egen metode når blokken plasseres. Inndata er `BlockPlaceCall`. |

### EntityCallback

Callbackene til en egendefinert entitetstype har én bit hver, som angitt i `callbacks` i definisjonen.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `tick` | 1 | Entitetens tick etter malens egen. Inndata er `EntityTickCall`. |
| `physics` | 2 | Bevegelse og fysikk med `EntityPhysicsCall` som inndata. Kjører etter `tick`. Svar med en `Vec3` for bevegelse med kollisjonssjekk, eller med ingenting for å stå stille. |
| `collide` | 4 | Kollisjon med andre entiteter. Inndata er `EntityCollideCall`. Rapporterer bare overlapping, uten å skyve. |
| `interact` | 8 | En spillers interaksjon med entiteten, før malens egen metode. Inndata er `EntityInteractCall`. |
| `hurt` | 16 | Skade på entiteten. Inndata er `EntityHurtCall`. Kjører etter kampkjeden. 1 godtar treffet, mens 0 eller manglende svar ignorerer det. |

### GoalSelector

Hvilken av mobens målvelgere endringen gjelder.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `goals` | 0 | Vanlige mål, `goalSelector`. |
| `targets` | 1 | Angrepsmål, `targetSelector`. |

### GoalPhase

Hva mobens målvelger spør et pluginmål om i operasjonen `goal` i `mob_ai`.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `can_use` | 0 | Om målet kan starte, `canUse`. |
| `can_continue` | 1 | Om målet kan fortsette, `canContinueToUse`. |
| `start` | 2 | Målet starter, `start`. |
| `stop` | 3 | Målet stopper, `stop`. |
| `tick` | 4 | Målet kjører i denne ticken, `tick`. |

### MoveCause

Hvorfor en spiller flyttet seg. Foreløpig melder `player_move_block` bare `walk`.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `walk` | 0 | Spilleren beveget seg selv. |
| `teleport` | 1 | Teleportering. |
| `vehicle` | 2 | Et kjøretøy eller ridedyr spilleren sitter på. |
| `pushed` | 3 | Skyvet av en entitet, et stempel eller vann. |

### TeleportCause

Hvorfor spilleren teleporteres utenom respawn.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `command` | 0 | En serverkommando. |
| `plugin` | 1 | En plugin kalte funksjonen for å teleportere en spiller. |
| `portal` | 2 | Reise gjennom en portal. |
| `ender_pearl` | 3 | En enderperle landet. |
| `chorus_fruit` | 4 | Spilleren spiste en chorusfrukt. |

### Adoption

Hvordan en spiller ble overført ved hot restart.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `kept` | 0 | Spilleren ble værende i spillet på samme tilkobling. |
| `reconfigured` | 1 | Spilleren beholdt tilkoblingen og gikk gjennom konfigurasjonen på nytt. |
| `transferred` | 2 | Spilleren ble overført og kom tilbake på en ny tilkobling. |

### Hand

Hvilken hånd en interaksjon bruker.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `main` | 0 | Hovedhånden. |
| `off` | 1 | Den andre hånden. |

### ResourcePackAction

Hva klienten rapporterte om en resource pack.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `successfully_loaded` | 0 | Pakken ble lastet inn. |
| `declined` | 1 | Klienten avslo pakken. |
| `failed_download` | 2 | Nedlastingen mislyktes. |
| `accepted` | 3 | Klienten godtok tilbudet. |
| `downloaded` | 4 | Nedlastingen ble fullført. |
| `invalid_url` | 5 | Adressen var ugyldig. |
| `failed_reload` | 6 | Kunne ikke laste inn den nedlastede pakken. |
| `discarded` | 7 | Klienten forkastet pakken. |

### VirtualInteractAction

Hva spilleren prøvde å gjøre med en falsk entitet.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `attack` | 0 | Et angrep. |
| `interact` | 1 | Bruk med en av hendene. |

### Face

En side av en blokk.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `down` | 0 | -Y. |
| `up` | 1 | +Y. |
| `north` | 2 | -Z. |
| `south` | 3 | +Z. |
| `west` | 4 | -X. |
| `east` | 5 | +X. |

### ClickAction

Hva et klikk i inventaret gjør, etter vanillas klikktyper.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `pickup` | 0 | Plukk opp eller legg ned. |
| `quick_move` | 1 | Shift-klikk. |
| `swap` | 2 | Bytt med en plass på hotbaren eller den andre hånden. |
| `clone` | 3 | Kopier med midtknappen i creative. |
| `throw` | 4 | Kast. |
| `quick_craft` | 5 | Dra over flere plasser. |
| `pickup_all` | 6 | Dobbeltklikk for å samle. |

### SpawnReason

Hvorfor en entitet spawnet.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `natural` | 0 | Naturlig spawning. |
| `spawner` | 1 | En spawner eller trial spawner. |
| `spawn_egg` | 2 | Et spawnegg. |
| `breeding` | 3 | Avl. |
| `command` | 4 | En kommando. |
| `plugin` | 5 | En plugin. |
| `chunk_generation` | 6 | Generering av chunker. |
| `structure` | 7 | En struktur. |
| `conversion` | 8 | En annen entitet forvandles, for eksempel når en zombielandsbyboer kureres. |
| `other` | 9 | Andre årsaker. |

### WorldgenStage

Trinn i chunkgenereringen som en leverandør for verdensgenerering kan erstatte eller pakke inn.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `structure_starts` | 0 | Plasserer startpunkter for strukturer. |
| `biomes` | 1 | Fyller biombufferne. |
| `terrain` | 2 | Fyller bufferne for blokktilstander med grunnterrenget. |
| `surface_and_carvers` | 3 | Bruker de sammenslåtte overflatereglene og graver ut huler og raviner. Verdien 4 er ikke et eget trinn. |
| `features` | 5 | Plasserer features og strukturdeler. |
| `initial_mobs` | 6 | Spawner de første mobene i chunken. Et lag kan beholde eller stanse vanillas spawning og legge til entiteter, men kan verken lese eller endre mobene fra vanilla. |

### PathType

Hvordan stifinningen klassifiserer en blokk, i samme rekkefølge som vanillas `PathType`. Standard tilleggskostnad står i parentes.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `blocked` | 0 | `BLOCKED`, en blokk moben ikke kommer gjennom (-1). |
| `open` | 1 | `OPEN`, luft eller en blokk moben kommer gjennom (0). |
| `walkable` | 2 | `WALKABLE`, en åpen blokk moben kan stå i, over en solid blokk (0). |
| `walkable_door` | 3 | `WALKABLE_DOOR` (0). |
| `drop_down` | 4 | `DROP_DOWN`, en luke, et vannliljeblad eller et stort dryppblad (0). |
| `powder_snow` | 5 | `POWDER_SNOW` (-1). |
| `on_top_of_powder_snow` | 6 | `ON_TOP_OF_POWDER_SNOW`, en åpen blokk over puddersnø (0). |
| `fence` | 7 | `FENCE`, et gjerde, en mur eller en lukket grind (-1). |
| `lava` | 8 | `LAVA` (-1). |
| `water` | 9 | `WATER` (8). |
| `water_border` | 10 | `WATER_BORDER`, en åpen blokk ved siden av vann (8). |
| `rail` | 11 | `RAIL` (0). |
| `unpassable_rail` | 12 | `UNPASSABLE_RAIL` (-1). |
| `fire_in_neighbor` | 13 | `FIRE_IN_NEIGHBOR`, en åpen blokk ved siden av ild eller lava (8). |
| `fire` | 14 | `FIRE`, ild, lava, en magmablokk, en gryte med lava eller et tent bål (16). |
| `damaging_in_neighbor` | 15 | `DAMAGING_IN_NEIGHBOR`, en åpen blokk ved siden av en skadelig blokk (8). |
| `damaging` | 16 | `DAMAGING`, en kaktus eller søtbærbusk (-1). |
| `door_open` | 17 | `DOOR_OPEN` (0). |
| `door_wood_closed` | 18 | `DOOR_WOOD_CLOSED`, en lukket dør som kan åpnes for hånd (-1). |
| `door_iron_closed` | 19 | `DOOR_IRON_CLOSED`, en lukket dør som ikke kan åpnes for hånd (-1). |
| `breach` | 20 | `BREACH`, luft over vann som en delfin kan hoppe gjennom (4). |
| `leaves` | 21 | `LEAVES` (-1). |
| `sticky` | 22 | `STICKY`, en honningblokk (8). |
| `avoid_in_air` | 23 | `AVOID_IN_AIR`, kakao (0). |
| `damage_cautious` | 24 | `DAMAGE_CAUTIOUS`, en witherrose eller spiss dryppstein (0). |
| `on_top_of_drop_down` | 25 | `ON_TOP_OF_DROP_DOWN`, en åpen blokk over en blokk av typen drop-down (0). |
| `big_mobs_close_to_danger` | 26 | `BIG_MOBS_CLOSE_TO_DANGER` (4). |

### HitCooldown

Hvordan et treff påvirkes av offerets ventetid mellom skader. Dette er svaret fra operasjonen `invulnerability` i `combat`.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `ignore` | 0 | Ingenting. Treffet ignoreres. |
| `excess` | 1 | Bare skaden som overstiger skaden fra treffet som startet ventetiden, uten knockback, skadeanimasjon eller ny ventetid. |
| `full` | 2 | Hele skaden med knockback og skadeanimasjon. Starter en ny ventetid. |

### KnockbackKind

Hva som skyver offeret i operasjonen `knockback` i `combat`.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `hurt` | 0 | Selve skadens knockback, 0,4 bort fra skadekilden eller langs banen til et prosjektil. Et spydstikk gir samme virkning. |
| `attack` | 1 | Ekstra knockback ved nærkamp fra angriperens `attack_knockback`, våpen eller sprint, eller fra en geit eller nautilus som stormer fram. |
| `sweep` | 2 | Skyvet hver entitet får av et sveip som treffer den. |
| `shield` | 3 | Skyvet en spiller får når skjoldet blokkerer en del av treffet. |
| `projectile` | 4 | Knockback fra våpenet ved treff med pil eller trefork. |
| `explosion` | 5 | Skyvet fra en eksplosjon. |

### BlockRuleAction

Hva en blokk gjør i stedet for å kjøre sin egen kode, angitt med `action` i en `BlockRuleAnswer`.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `vanilla` | 0 | Blokkens egen kode kjører som om ingen har reservert den. |
| `keep` | 1 | Ingenting kjører, og blokken forblir uendret. |
| `set` | 2 | Blokken får tilstanden fra svaret, og ingenting annet kjører. |

### VirtualMenuPhase

Hva som skjedde med en virtuell meny som følges.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `opened` | 0 | Menyen ble åpnet. |
| `click` | 1 | Den gjeldende menyen mottok et klikk som ikke ble avbrutt. |
| `closed` | 2 | Visningen ble lukket og er ikke lenger gyldig. |
| `rejected` | 3 | Den forespurte menyen ble ikke åpnet. |

### VisibilityProfile

Hvor mye `hide-ores-raycast` viser én spiller, for `player_set_visibility_profile`. En profil viser alltid mindre enn operatørens innstillinger, aldri mer. Senere versjoner kan legge til flere.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `ordinary` | 0 | Operatørens innstillinger. |
| `strict_rays` | 1 | Linjene trekkes fra der øynene til spilleren er, ikke fra der de snart vil være. |

### DataFolderKind

Hva en sti i pluginens datamappe er.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `file` | 0 | En fil. |
| `folder` | 1 | En mappe. |

### SoundCategory

Volumglidebryteren en klient spiller en lyd under.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `master` | 0 | Bare hovedvolumet. |
| `music` | 1 | Musikk. |
| `record` | 2 | Platespillere og noteblokker. |
| `weather` | 3 | Vær. |
| `block` | 4 | Blokker. |
| `hostile` | 5 | Fiendtlige skapninger. |
| `neutral` | 6 | Vennlige skapninger. |
| `player` | 7 | Spillere. |
| `ambient` | 8 | Omgivelser. |
| `voice` | 9 | Stemmer og tale. |
| `ui` | 10 | Brukergrensesnittet. |

### AsyncWaitEnd

Hva som avsluttet en `async_wait`.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `result` | 0 | En av pluginens operasjoner har et resultat, eller en socket en melding. |
| `time_up` | 1 | Ingenting kom i løpet av tiden det ble bedt om. |
| `limit` | 2 | Ingenting kom i løpet av tiden serveren har til det. |
| `nothing` | 3 | Ingen av pluginens operasjoner pågår, så ingenting kan komme. |

## Minneoppsett {#layouts}

Minneoppsettene bruker faste poster i little-endian-format, likt i C, Calx og WASM. Forskyvninger og størrelser angis i byte.

### Uuid

En UUID delt i to slik Javas `UUID` lagrer den. 16 byte, justert til 8 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `most` | `u64` | 0 | De 64 mest signifikante bitene. |
| `least` | `u64` | 8 | De 64 minst signifikante bitene. |

### BlockPos

En blokkposisjon. 12 byte, justert til 4 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `x` | `i32` | 0 | X-koordinat. |
| `y` | `i32` | 4 | Y-koordinat. |
| `z` | `i32` | 8 | Z-koordinat. |

### Vec3

En posisjon eller vektor. 24 byte, justert til 8 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `x` | `f64` | 0 | X-koordinat. |
| `y` | `f64` | 8 | Y-koordinat. |
| `z` | `f64` | 16 | Z-koordinat. |

### Location

En verden, en posisjon og en rotasjon. 40 byte, justert til 8 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | Verdenens handle. |
| `x` | `f64` | 8 | X-koordinat. |
| `y` | `f64` | 16 | Y-koordinat. |
| `z` | `f64` | 24 | Z-koordinat. |
| `yaw` | `f32` | 32 | Vannrett synsvinkel i grader. |
| `pitch` | `f32` | 36 | Loddrett synsvinkel i grader. |

### BlockBox

Et blokkområde med begge hjørner inkludert. Buffere for flere blokker inneholder én tilstand av typen `u32` per blokk, ordnet etter Y, deretter Z og så X. 24 byte, justert til 4 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `min_x` | `i32` | 0 | Laveste X. |
| `min_y` | `i32` | 4 | Laveste Y. |
| `min_z` | `i32` | 8 | Laveste Z. |
| `max_x` | `i32` | 12 | Høyeste X. |
| `max_y` | `i32` | 16 | Høyeste Y. |
| `max_z` | `i32` | 20 | Høyeste Z. |

### EntitySnapshot

En entitet slik den var da kallet ble gjort. 96 byte, justert til 8 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | Entitetens handle. |
| `kind` | `u64` | 8 | Entitetstypens `registry_entry`-handle. |
| `uuid_most` | `u64` | 16 | Den mest signifikante halvdelen av entitetens UUID. |
| `uuid_least` | `u64` | 24 | Den minst signifikante halvdelen av entitetens UUID. |
| `x` | `f64` | 32 | X-koordinat. |
| `y` | `f64` | 40 | Y-koordinat. |
| `z` | `f64` | 48 | Z-koordinat. |
| `vx` | `f64` | 56 | Hastighet langs X-aksen i blokker per tick. |
| `vy` | `f64` | 64 | Hastighet langs Y-aksen i blokker per tick. |
| `vz` | `f64` | 72 | Hastighet langs Z-aksen i blokker per tick. |
| `yaw` | `f32` | 80 | Vannrett synsvinkel i grader. |
| `pitch` | `f32` | 84 | Loddrett synsvinkel i grader. |
| `health` | `f32` | 88 | Helse, eller 0 for en entitet som ikke er levende. |
| `flags` | `u32` | 92 | Bitflaggene er 1 på bakken, 2 sniker, 4 sprinter, 8 brenner, 16 usynlig, 32 gløder, 64 levende og 128 spiller. |

### PlayerInfo

En spiller i oversikten ved starten av ticken. 88 byte, justert til 8 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `player` | `u64` | 0 | Spillerens handle. |
| `world` | `u64` | 8 | Verdenen spilleren er i. |
| `uuid_most` | `u64` | 16 | Den mest signifikante halvdelen av spillerens UUID. |
| `uuid_least` | `u64` | 24 | Den minst signifikante halvdelen av spillerens UUID. |
| `x` | `f64` | 32 | X-koordinat. |
| `y` | `f64` | 40 | Y-koordinat. |
| `z` | `f64` | 48 | Z-koordinat. |
| `game_mode` | `u32` | 56 | Spillerens `GameMode`. |
| `ping_ms` | `u32` | 60 | Forsinkelsen til spilleren i millisekunder. |
| `name_len` | `u32` | 64 | Antall byte i bruk i `name`. |
| `name` | `u8[16]` | 68 | Tomt hvis navnet ikke får plass i 16 ASCII-byte. Bruk `player_name` for å få hele navnet. |
| `reserved` | `u32` | 84 | Null. |

### ChunkSection

En hel chunkseksjon på 16 × 16 × 16 med kjøretids-ID-er for blokktilstander og biomindekser som sendes over ABI-et samlet én gang per seksjon. 16648 byte, justert til 4 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `states` | `u32[4096]` | 0 | Blokktilstands-ID-er på indeks `(y * 16 + z) * 16 + x`. |
| `biomes` | `u32[64]` | 16384 | Kjøretids-ID-er for biomer per celle på 4 × 4 × 4, på indeks `(y * 4 + z) * 4 + x`. |
| `non_air` | `u32` | 16640 | Antall tilstander som ikke er luft. Ved skriving teller hosten på nytt. |
| `reserved` | `u32` | 16644 | Null. |

### BlockLook

Hvordan en blokk er der den står, utenom tilstanden. 48 byte, justert til 8 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `biome` | `u64` | 0 | Biomet dens, en registeroppføring. |
| `light` | `i32` | 8 | Det sterkeste av lyset fra himmelen og fra blokker, 0 til 15, om natten som om dagen. |
| `sky_light` | `i32` | 12 | Lyset fra himmelen. |
| `block_light` | `i32` | 16 | Lyset fra blokker. |
| `power` | `u32` | 20 | Redstone-signalet blokken gir mot hver side, fire bit hver: ned, opp, nord, sør, vest og øst. |
| `around` | `u32` | 24 | Signalet blokken ved hver side gir mot denne, på samme måte. |
| `direct_power` | `i32` | 28 | Det sterkeste signalet blokkene rundt gir den direkte. |
| `temperature` | `f32` | 32 | Hvor varmt det er der. Det blir kaldere med høyden. |
| `downfall` | `f32` | 36 | Hvor vått biomet er. |
| `stands` | `u32` | 40 | 1 hvis tilstanden det ble spurt om kan stå der, ellers 0. |
| `working` | `u32` | 44 | For en beholder med lokk, hvor mange spillere som har den åpen, og 65536 i tillegg så lenge en plugin holder den åpen. For en kanaliserer, 1 så lenge den er aktiv. For en klokke, to tall på 16 biter: i den nedre halvdelen hvor mange tikk den har ristet pluss 1, i den øvre hvor mange tikk den har gitt gjenklang pluss 1, hvert av dem 0 så lenge den ikke gjør det. 0 for alle andre blokker. |

### StageInfo

Trinnet i chunkgenereringen som kallet for verdensgenerering arbeider med. 40 byte, justert til 8 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | Verdenens handle. |
| `dimension` | `u64` | 8 | Dimensjonstypens `registry_entry`-handle. |
| `chunk_x` | `i32` | 16 | Chunkens X-koordinat. |
| `chunk_z` | `i32` | 20 | Chunkens Z-koordinat. |
| `min_y` | `i32` | 24 | Laveste Y-koordinat for blokker i verdenen. |
| `height` | `i32` | 28 | Verdenens høyde i blokker. |
| `stage` | `u32` | 32 | Genereringstrinnet `WorldgenStage`. |
| `reserved` | `u32` | 36 | Null. |

### Abilities

Spillerens evner slik vanilla lagrer dem og sender dem i pakken for spillerevner. 12 byte, justert til 4 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `flags` | `u32` | 0 | Bitflaggene er 1 usårbar, 2 flyr, 4 kan fly og 8 bygger umiddelbart (creative). |
| `fly_speed` | `f32` | 4 | Flyhastighet. Standard i vanilla er 0,05. |
| `walk_speed` | `f32` | 8 | Gangfart. Standard i vanilla er 0,1. |

### BlockTickCall

Nyttelasten for en egendefinert blokks `tick`- eller `random_tick`-callback etter callbackbiten på 4 byte, eller leverandørens `random_tick`-inndata etter operasjons-ID-en. 24 byte, justert til 8 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | Verdenens handle. |
| `x` | `i32` | 8 | X-koordinat. |
| `y` | `i32` | 12 | Y-koordinat. |
| `z` | `i32` | 16 | Z-koordinat. |
| `state` | `u32` | 20 | Blokktilstandens kjøretids-ID. |

### BlockNeighborCall

En egendefinert blokks `neighbor`-callback etter callbackbiten på 4 byte. 40 byte, justert til 8 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | Verdenens handle. |
| `x` | `i32` | 8 | X-koordinat. |
| `y` | `i32` | 12 | Y-koordinat. |
| `z` | `i32` | 16 | Z-koordinat. |
| `state` | `u32` | 20 | Blokktilstandens kjøretids-ID. |
| `source` | `u64` | 24 | `registry_entry`-handlet til blokken som ble endret, slik vanillas `neighborChanged` mottar det. |
| `moved` | `u32` | 32 | 1 hvis et stempel flyttet blokken, ellers 0. |
| `orientation` | `u32` | 36 | Indeksen til vanillas `Orientation` som fulgte med oppdateringen (`getIndex`), fra 0 til 47 hvis verdenen har `redstone_experiments`. Ellers 4 294 967 295, som er maksverdien for `u32`. |

### BlockUseCall

En egendefinert blokks `use`-callback etter callbackbiten på 4 byte. 72 byte, justert til 8 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | Verdenens handle. |
| `x` | `i32` | 8 | X-koordinat. |
| `y` | `i32` | 12 | Y-koordinat. |
| `z` | `i32` | 16 | Z-koordinat. |
| `state` | `u32` | 20 | Blokktilstandens kjøretids-ID. |
| `player` | `u64` | 24 | Spillerens handle. |
| `hand` | `u32` | 32 | 0 for hovedhånden, 1 for den andre hånden. |
| `face` | `u32` | 36 | Siden spilleren klikket på. 0 er ned, 1 opp, 2 nord, 3 sør, 4 vest og 5 øst. |
| `flags` | `u32` | 40 | Bitflaggene er 1 for sniking og 2 for et item i den aktuelle hånden. |
| `reserved` | `u32` | 44 | Null. |
| `hit_x` | `f64` | 48 | X-koordinaten til treffpunktet. |
| `hit_y` | `f64` | 56 | Y-koordinaten til treffpunktet. |
| `hit_z` | `f64` | 64 | Z-koordinaten til treffpunktet. |

### BlockBreakCall

En egendefinert blokks `break`-callback etter callbackbiten på 4 byte. 32 byte, justert til 8 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | Verdenens handle. |
| `x` | `i32` | 8 | X-koordinat. |
| `y` | `i32` | 12 | Y-koordinat. |
| `z` | `i32` | 16 | Z-koordinat. |
| `state` | `u32` | 20 | Kjøretids-ID-en til blokktilstanden den hadde. |
| `player` | `u64` | 24 | Spillerens handle. |

### BlockPlaceCall

En egendefinert blokks `place`-callback etter callbackbiten på 4 byte. 32 byte, justert til 8 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | Verdenens handle. |
| `x` | `i32` | 8 | X-koordinat. |
| `y` | `i32` | 12 | Y-koordinat. |
| `z` | `i32` | 16 | Z-koordinat. |
| `state` | `u32` | 20 | Blokktilstandens kjøretids-ID. |
| `old` | `u32` | 24 | Kjøretids-ID-en til blokktilstanden den erstattet. |
| `moved` | `u32` | 28 | 1 hvis et stempel flyttet blokken, ellers 0. |

### EntityTickCall

En egendefinert entitets `tick`-callback etter callbackbiten på 4 byte. 48 byte, justert til 8 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | Entitetens handle. |
| `world` | `u64` | 8 | Verdenens handle. |
| `x` | `f64` | 16 | X-koordinat. |
| `y` | `f64` | 24 | Y-koordinat. |
| `z` | `f64` | 32 | Z-koordinat. |
| `ticks` | `u32` | 40 | Antall tick den har levd, inkludert denne. |
| `reserved` | `u32` | 44 | Null. |

### EntityInteractCall

En egendefinert entitets `interact`-callback etter callbackbiten på 4 byte. 56 byte, justert til 8 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | Entitetens handle. |
| `world` | `u64` | 8 | Verdenens handle. |
| `player` | `u64` | 16 | Spillerens handle. |
| `hand` | `u32` | 24 | 0 for hovedhånden, 1 for den andre hånden. |
| `flags` | `u32` | 28 | Bitflaggene er 1 for at punktet nedenfor er angitt og 2 for sniking. |
| `x` | `f64` | 32 | X-koordinaten der spilleren klikket, relativt til entitetens posisjon. |
| `y` | `f64` | 40 | Y-koordinaten der spilleren klikket, relativt til entitetens posisjon. |
| `z` | `f64` | 48 | Z-koordinaten der spilleren klikket, relativt til entitetens posisjon. |

### EntityPhysicsCall

En egendefinert entitets `physics`-callback etter callbackbiten på 4 byte. Kjører etter `tick`. Svar med en `Vec3` for bevegelse med kollisjonssjekk, eller med ingenting for å stå stille. 72 byte, justert til 8 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | Entitetens handle. |
| `world` | `u64` | 8 | Verdenens handle. |
| `x` | `f64` | 16 | X-koordinat. |
| `y` | `f64` | 24 | Y-koordinat. |
| `z` | `f64` | 32 | Z-koordinat. |
| `vx` | `f64` | 40 | Bevegelse langs X-aksen i blokker per tick. |
| `vy` | `f64` | 48 | Bevegelse langs Y-aksen i blokker per tick. |
| `vz` | `f64` | 56 | Bevegelse langs Z-aksen i blokker per tick. |
| `flags` | `u32` | 64 | Bit 1 betyr at entiteten er på bakken. |
| `reserved` | `u32` | 68 | Null. |

### EntityCollideCall

En egendefinert entitets `collide`-callback etter callbackbiten på 4 byte. Rapporterer bare overlapping, uten å skyve. 32 byte, justert til 8 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | Entitetens handle. |
| `world` | `u64` | 8 | Verdenens handle. |
| `other` | `u64` | 16 | Handlet til den andre entiteten. |
| `other_kind` | `u64` | 24 | Typen til den andre entiteten, angitt med typens `registry_entry`-handle. |

### EntityHurtCall

En egendefinert entitets `hurt`-callback etter callbackbiten på 4 byte. Kjører etter kampkjeden. 1 godtar treffet, mens 0 eller manglende svar ignorerer det. 40 byte, justert til 8 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | Entitetens handle. |
| `world` | `u64` | 8 | Verdenens handle. |
| `damage_type` | `u64` | 16 | Skadetypens `registry_entry`-handle. |
| `attacker` | `u64` | 24 | Angriperens handle, eller 0 hvis det ikke finnes noen angriper. |
| `amount` | `f32` | 32 | Skaden. |
| `reserved` | `u32` | 36 | Null. |

### WorldBorderState

Den faktiske grensen (world border) i en innlastet verden. 40 byte, justert til 8 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `center_x` | `f64` | 0 | Midtpunktets X-koordinat i blokker. |
| `center_z` | `f64` | 8 | Midtpunktets Z-koordinat i blokker. |
| `diameter` | `f64` | 16 | Gjeldende diameter i blokker. |
| `target` | `f64` | 24 | Ønsket diameter i blokker. |
| `remaining_ticks` | `i64` | 32 | Gjenstående tick i den pågående overgangen, eller null. |

### DamageSource

Kilden til skaden fra treffet slik `combat`-operasjonene mottar den. 56 byte, justert til 8 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `damage_type` | `u64` | 0 | Skadetypens `registry_entry`-handle. |
| `attacker` | `u64` | 8 | Entitetshandlet til den som krediteres for skaden (`getEntity`), eller 0 hvis ingen. |
| `direct` | `u64` | 16 | Handlet til entiteten som påførte skaden direkte (`getDirectEntity`), for eksempel en pil, eller 0 hvis ingen. |
| `x` | `f64` | 24 | Skadekildens X-koordinat fra `getSourcePosition` når 512 er satt i `flags`. |
| `y` | `f64` | 32 | Skadekildens Y-koordinat. |
| `z` | `f64` | 40 | Skadekildens Z-koordinat. |
| `flags` | `u32` | 48 | Bitflagg fra skadetypens tagger. 1 omgår rustning, 2 omgår effekter, 4 omgår motstand, 8 omgår enchantments, 16 omgår ventetiden mellom skader, 32 angir et prosjektil, 64 en eksplosjon, 128 ingen knockback og 256 skalering etter vanskelighetsgrad. 512 betyr at skadekilden har en posisjon. |
| `reserved` | `u32` | 52 | Null. |

### DamageIn

Grunnlaget for operasjonen `damage` i `combat` er vanillas inndata for reduksjon fra rustning, Resistance, beskyttelse og heksemotstand. Vanilla har allerede trukket de tilfeldige verdiene. 28 byte, justert til 4 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `amount` | `f32` | 0 | Skaden som når rustningen etter treffets egne endringer og ventetiden mellom skader. |
| `armor` | `f32` | 4 | Offerets rustning etter slitasjen fra treffet, angitt med attributtet `armor` rundet ned. Dette gjelder også når skaden omgår rustningen. |
| `toughness` | `f32` | 8 | Attributtet `armor_toughness` etter slitasjen fra treffet. |
| `armor_share` | `f32` | 12 | Når 1 er satt i `flags`, brukes den trukne andelen av skaden som rustningen tar etter våpenets `armor_effectiveness`-effekter, fra 0 til 1. Ellers gjelder vanillas rustningsformel. |
| `protection` | `f32` | 16 | Den trukne beskyttelsen mot skaden fra enchantments på utstyret. Verdien er 0 når vanilla ikke trekker noen verdi, for eksempel når Resistance har tatt all skaden. |
| `resistance` | `i32` | 20 | Forsterkeren til Resistance-effekten, eller -1 uten effekt. |
| `flags` | `u32` | 24 | Bitflagg. 1 betyr at `armor_share` inneholder våpenets effekt på rustningen, 2 at offeret er en heks, 4 at offeret skadet seg selv og 8 at skadetypen er med i `#witch_resistant_to`. |

### CooldownIn

Operasjonen `invulnerability` i `combat` tar utgangspunkt i et treff og offerets ventetid mellom skader. 12 byte, justert til 4 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `amount` | `f32` | 0 | Skaden fra treffet etter treffets egne endringer. |
| `last_hurt` | `f32` | 4 | Skaden fra treffet som startet ventetiden, `lastHurt`. |
| `cooldown` | `i32` | 8 | Antall tick igjen av ventetiden, `invulnerableTime`. |

### CooldownOut

Svaret fra operasjonen `invulnerability` i `combat`. 8 byte, justert til 4 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `outcome` | `u32` | 0 | Utfallet `HitCooldown`. |
| `cooldown` | `i32` | 4 | Ved `full` angis ny ventetid fra 0 til 1 200 tick. Vanilla bruker 20. Ignoreres ellers. |

### KnockbackIn

Operasjonen `knockback` i `combat` tar utgangspunkt i vanillas inndata for skyvet. Vanilla har allerede trukket retningen. 48 byte, justert til 8 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `strength` | `f64` | 0 | Styrken på skyvet i vanilla før offerets motstand. For `hurt` og `sweep` er den 0,4, for `attack` brukes angrepets styrke, for `shield` 0,5 og for `projectile` seks tideler av våpenets knockback. For `explosion` multipliseres nærheten til midtpunktet med andelen av offeret som er synlig derfra, og med eksplosjonens knockback-faktor, slik en vindladning angir den. |
| `resistance` | `f64` | 8 | Hvor mye offeret motstår. Vanligvis brukes attributtet `knockback_resistance`. For `explosion` brukes `explosion_knockback_resistance` slik det er etter eksplosjonsskaden. |
| `x` | `f64` | 16 | Retningens X-komponent. For `hurt`, `attack`, `sweep` og `shield` brukes den vannrette retningen offeret skyves bort fra, slik vanillas `knockback` mottar den, uten normalisering. For `projectile` brukes pilens vannrette bevegelse. For `explosion` brukes en enhetsvektor bort fra midtpunktet, eller null. |
| `y` | `f64` | 24 | Retningens Y-komponent for `explosion`, ellers 0. |
| `z` | `f64` | 32 | Retningens Z-komponent. |
| `kind` | `u32` | 40 | Typen `KnockbackKind`. |
| `flags` | `u32` | 44 | Bit 1 betyr at vanilla trakk retningen fra offerets tilfeldighetskilde. Det skjer når `x * x + z * z` for den angitte retningen er under 1,0E-5 og det er noe skyv igjen etter motstanden. |

### BlockPowerCall

Inndata for blokkens `redstone_power` etter operasjons-ID-en på 4 byte. 32 byte, justert til 8 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | Verdenens handle. |
| `x` | `i32` | 8 | X-koordinat. |
| `y` | `i32` | 12 | Y-koordinat. |
| `z` | `i32` | 16 | Z-koordinat. |
| `state` | `u32` | 20 | Blokktilstandens kjøretids-ID. |
| `face` | `u32` | 24 | Vanillas Direction-indeks fra avleseren mot blokken, i rekkefølgen ned, opp, nord, sør, vest, øst. |
| `direct` | `u32` | 28 | 0 for svakt signal (`getSignal`), 1 for direkte signal (`getDirectSignal`). |

### BlockRuleAnswer

Svaret fra operasjonene `neighbor_changed` og `random_tick` i `block_rules`. 8 byte, justert til 4 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `action` | `u32` | 0 | Handlingen `BlockRuleAction`. |
| `state` | `u32` | 4 | Ved `set` angis kjøretids-ID-en til den nye blokktilstanden. Ignoreres ellers. |

### FluidTickCall

En aktiv, planlagt væske-tick som samsvarer med væsken. 40 byte, justert til 8 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | Verdenshandle. |
| `x` | `i32` | 8 | Blokkens X-koordinat. |
| `y` | `i32` | 12 | Blokkens Y-koordinat. |
| `z` | `i32` | 16 | Blokkens Z-koordinat. |
| `state` | `u32` | 20 | Blokktilstandens kjøretids-ID. |
| `fluid` | `u32` | 24 | Væskens register-ID. |
| `amount` | `i32` | 28 | Væskemengde fra 1 til 8. |
| `flags` | `u32` | 32 | Bit 0 angir en kilde. Væske med mengde 8 som ikke er en kilde, er fallende. |
| `reserved` | `u32` | 36 | Null. |

### FluidSpreadCall

Målposisjon valgt for spredning under en planlagt væske-tick. 56 byte, justert til 8 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | Verdenshandle. |
| `x` | `i32` | 8 | Startpunktets X-koordinat. |
| `y` | `i32` | 12 | Startpunktets Y-koordinat. |
| `z` | `i32` | 16 | Startpunktets Z-koordinat. |
| `to_x` | `i32` | 20 | Målpunktets X-koordinat. |
| `to_y` | `i32` | 24 | Målpunktets Y-koordinat. |
| `to_z` | `i32` | 28 | Målpunktets Z-koordinat. |
| `state` | `u32` | 32 | Kjøretids-ID for blokktilstanden ved startpunktet. |
| `to_state` | `u32` | 36 | Kjøretids-ID for blokktilstanden ved målpunktet. |
| `fluid` | `u32` | 40 | Foreslått register-ID for væsken. |
| `amount` | `i32` | 44 | Foreslått væskemengde. |
| `flags` | `u32` | 48 | Bit 0 angir en foreslått kilde. |
| `direction` | `u32` | 52 | Retningen er 0 ned, 2 nord, 3 sør, 4 vest eller 5 øst. |

### FluidTickAnswer

Avgjørelsen for en planlagt væske-tick. 20 byte, justert til 4 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `action` | `u32` | 0 | 0 bruker vanilla, 1 beholder tilstanden og 2 overstyrer. De andre feltene brukes bare ved overstyring. |
| `drop_off` | `i32` | 4 | Mengde som går tapt per blokk, fra 1 til 8. |
| `slope` | `i32` | 8 | Største søkeavstand for skråninger, fra 1 til 4. |
| `delay` | `i32` | 12 | Grunnforsinkelse fra 1 til 1 200 tick. Vanillas multiplikator for lava gjelder fortsatt. |
| `converts` | `u32` | 16 | 0 eller 1 angir om to nabokilder kan danne en ny kilde. |

### Merchant

Handelsmannen spilleren har handelsmenyen åpen hos, slik handelsmannen var da kallet ble gjort. 24 byte, justert til 8 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | Handelsmannens entitetshandle. |
| `xp` | `i32` | 8 | Landsbyboerens handelserfaring, 0 for en omreisende handelsmann. |
| `level` | `i32` | 12 | Landsbyboerens nivå fra 1 til 5, 0 for en omreisende handelsmann. |
| `flags` | `u32` | 16 | Bit 1 angir en landsbyboer framfor en omreisende handelsmann. Bit 2 angir at landsbyboeren har en arbeidsplass. |
| `reserved` | `u32` | 20 | Null. |

### FoodStatus

Spillerens matnivå og metning. 8 byte, justert til 4 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `food` | `i32` | 0 | Matnivå fra 0 til 20. |
| `saturation` | `f32` | 4 | Metning fra 0 til og med matnivået. |

### ExperienceStatus

Spillerens erfaring ved starten av callbacken. 12 byte, justert til 4 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `level` | `i32` | 0 | Nåværende nivå. |
| `progress` | `f32` | 4 | Andelen av erfaringsmåleren som er fylt på vei mot neste nivå. |
| `total` | `i32` | 8 | Den lagrede telleren `XpTotal`, uavhengig av nivå og fremdrift. |

### WorldInfo

En innlastet verden og byggehøyden dens. 16 byte, justert til 8 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | Handlet til verdenen. |
| `min_y` | `i32` | 8 | Laveste Y for en blokk. |
| `height` | `i32` | 12 | Hvor mange blokker høy den er: høyeste Y for en blokk er `min_y + height - 1`. |

### PluginLimits

Hva koden til en plugin kan bruke på denne serveren. 16 byte, justert til 8 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `memory_bytes` | `u64` | 0 | Hvor mye minne den kan ha, i byte. Trenger den mer, stoppes den. |
| `stack_bytes` | `u64` | 8 | Hvor mye av stacken et kall kan bruke, i byte, 0 for en native plugin, der kallene bruker serverens egen. Et kall som går dypere, stoppes. |

### DataFolderStat

Det `data_folder_stat` fant. 24 byte, justert til 8 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `size` | `u64` | 0 | Filens størrelse i byte, 0 for en mappe. |
| `modified` | `i64` | 8 | Når den sist ble endret, i millisekunder siden 1970. |
| `kind` | `u32` | 16 | En `DataFolderKind`. |
| `reserved` | `u32` | 20 | Null. |

### AsyncWait

Hva `async_wait` førte til. 16 byte, justert til 8 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `op` | `u64` | 0 | Operasjonen, for `async_result`, eller 0 når ingenting kom. |
| `waited_ms` | `u32` | 8 | Hvor lenge serveren ble holdt igjen, i millisekunder, slik det er registrert i inndataloggen. `server_now_millis` forblir det den var. |
| `end` | `u32` | 12 | En `AsyncWaitEnd`. |

### DataFolderSpace

Det `data_folder_space` fant, alt i byte. 24 byte, justert til 8 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `total` | `u64` | 0 | Hvor stor disken er. |
| `free` | `u64` | 8 | Hvor mye av den som er ledig, medregnet det systemet holder av til seg selv. |
| `usable` | `u64` | 16 | Hvor mye av den serveren kan fylle. |
