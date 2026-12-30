---
title: Typer
description: Alle enum-typer og postoppsett i plugin-API-et, med verdier, felter og størrelser.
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
| `map_decoration_type` | 25 | Hvordan merker på kart ser ut, for `live_map_mark`. |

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

### BlockMirror

Retningen et utvalg blokker speilvendes i før det roteres.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `none` | 0 | Ingen speilvending. |
| `left_right` | 1 | Snu Z-aksen slik at nord og sør bytter plass. |
| `front_back` | 2 | Snu X-aksen slik at øst og vest bytter plass. |
| `upside_down` | 4 | Snu Y-aksen, slik at hver blokk som kan stå opp ned, snus. |
| `upside_down_left_right` | 5 | Snu Y og Z, som `upside_down` og `left_right` sammen. |
| `upside_down_front_back` | 6 | Snu Y og X, som `upside_down` og `front_back` sammen. |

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

### BlockPlaceFlag

Hvordan en egendefinert blokk ble plassert eller fjernet, i `moved` i `BlockPlaceCall`. Et sett med bitflagg.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `piston` | 1 | Et stempel flyttet den. |
| `skip_side_effects` | 2 | For `remove`: blokken ble fjernet med `skip_block_entity_sideeffects` fra `BlockUpdate`, slik `/setblock`, `/fill`, `/clone` og stempler gjør, så innholdet i blokkentiteten droppes ikke. |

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
| `entries` | 5 | Lister det som er i en mappe etter navn, ett per linje: størrelsen i byte, -1 for en mappe, når det sist ble endret i millisekunder siden 1970, og navnet, med mellomrom mellom. Lenker utelates. Siden 1.22. |

### PackSource

Hva `resource_pack_publish` lager pakken av.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `file` | 0 | En ferdig zip under `plugins/<id>/files/`, som serveres akkurat som den er. |
| `folder` | 1 | En mappe under `plugins/<id>/files/`, som Calcite zipper. Navn som starter med punktum, tas ikke med. |
| `zip` | 2 | Bytene til en ferdig zip, som serveres akkurat som de er. |
| `entries` | 3 | Filer Calcite zipper: en NBT-compound uten navn fra hver sti i pakken, som `assets/minecraft/lang/en_us.json`, til innholdet som en bytetabell. |
| `bundle` | 4 | En ferdig zip i pluginens egen `assets/`-mappe, som serveres akkurat som den er: i `.calcite`-filen, eller i mappen til en plugin serveren bygger. En server før 1.35 svarer `bad_argument`. |

### SocketKind

Typer asynkrone sockets.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `tcp` | 0 | En TCP-tilkobling. |
| `udp` | 1 | En UDP-socket. |
| `websocket` | 2 | En WebSocket-tilkobling. |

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
| `callback` | 11 | En callback for en egendefinert blokk, et item eller en entitetstype fra listen `callbacks`. Den kalles på pluginen som registrerte typen. Målet er handlet til typens registeroppføring. Inndataene er callbackens bit, en `BlockCallback`, `ItemCallback` eller `EntityCallback` som en u32 i little-endian-format, etterfulgt av posten som callbacken angir. Callbacken kjører på tick-tråden i blokkens eller entitetens region og bruker tick-budsjettet. `use`, `before_break`, `break` og `interact` kjører når spilleren utfører handlingen. En entitets `tick` og deretter `physics` kjører når turen avsluttes, og `hurt` kjører etter kampkjeden. En blokks `neighbor`, `place`, `tick` og `random_tick` kjører i utløsningsrekkefølge ved slutten av steget som utløste dem. Callbacken kan lese og endre blokker i sin region. Svaret kan være tomt. For `use`, `fall_on`, `before_break`, `interact`, `finish` og `release` kan det også være én byte med verdien 1 når pluginen har håndtert handlingen og malens egen kode skal hoppes over. For `drops`, `pick`, `stacked_on` og `stacked_on_me` kan det være stabler. For `hurt` kan det være én byte med verdien 1 for å godta treffet, og for `physics` en `Vec3`. For `neighbor`, `tick`, `random_tick` og `place` kan det være en forsinkelse på 1–72 000 tick som en u32 i little-endian-format. Det planlegger en tick på blokkens posisjon hvis blokken fortsatt har samme tilstand. Andre svar regnes som feil, og et kall som mislykkes, gjør ikke noe mer. |
| `dialog` | 12 | Spillerens første gyldige svar på en virtuell dialog sendes bare til eieren og belastes klientbudsjettet. Målet er det virtuelle objektets handle. Inndataene er en NBT-compound med player (spillerhandle som Long), button (Int, fra 0) og fields (compound med feltene i dialogen etter navn: en String du ikke kan stole på for et tekstfelt, ID-en som er valgt som String for et valg, 0 eller 1 som Byte for en avkrysningsboks og en Float for en glidebryter). Returverdien er en statuskode og inneholder ingen pakke. |
| `service_undo` | 13 | Et tjenestekall som hadde bedt om varsling, ble angret. Varselet leveres etter det ytterste kallet i tjenestekallets kontekst med opprinnelig tjenestehandle og inndata. |
| `frame` | 14 | En rå protokollramme på en tilkobling denne pluginen har tatt over med `connection_translate`, eller et varsel om lukking eller godkjent innlogging. `target` pakker protokolltilstand (`target & 0xFF`), `FrameDirection` (`(target >> 8) & 0xFF`: 0 mot server, 1 mot klient, 2 lukket, 3 godkjent) og pakke-ID på linjen (`target >> 16`, eller 0 ved `closed` og `accepted`). Inndata (`packet_read` eller `invocation_input`) er pakkekroppen uten lengde og ID, tom ved `closed`, eller den endelige NBT-profilen ved `accepted`. Bruk `packet_cancel` for å droppe, `packet_replace` for å bytte kropp med samme ID, `frame_replace` for å bytte både ID og kropp, og `frame_emit` for å sende ekstra rammer i begge retninger (bare `clientbound` ved `accepted`). Ved `closed` er kallet skrivebeskyttet. Hvis et `frame`-kall feiler, feiler Calcite lukket og kobler fra klienten. |
| `live` | 15 | Et kall til pluginens live-instans. Målet er en `LiveCall`, og inndataene er det som står under det kallet. |

### LiveCall

Det serveren kaller en live-instans for, ved siden av kallene alle plugins får.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `start` | 1 | Verdenene er åpne. Dette er instansens første kall, og det kommer igjen etter en feil eller en omlasting, før alt annet. Etter et kall som fikk panic eller gikk tom for tid eller minne, er det en ny instans, siden minnet til den gamle er frigjort. Etter et kall som returnerte en negativ status, er det den samme instansen med minnet i behold, som begynner forfra: `chunk_load`, `entity_load` og `player_join` kommer igjen for alt som finnes. Det et mislykket kall endret med `live_*`-funksjonene, blir stående, og det kallet ba de andre om, også `data_write`, forkastes. Ingen inndata. |
| `stop` | 2 | Instansens siste kall, etter `save`: serveren stopper, før den siste lagringen, eller pluginen lastes på nytt. Avvises den nye versjonen etter det, fortsetter den gamle, og den samme instansen får `start` igjen. Ingen inndata. |
| `level_tick` | 3 | Blokkentitetene i en verden har ticket. Inndata: verdenens handle som en `u64` i little-endian-format. |
| `tick_end` | 4 | Alle verdenene har ticket. Ingen inndata. |
| `chunk_load` | 5 | En chunk med blokkentiteter fra pluginen er ferdig lastet. Inndata: verdenens handle som en `u64` i little-endian-format, chunkens X og Z som `i32` i little-endian-format, og deretter for hver av blokkentitetene X, Y og Z som `i32` i little-endian-format og blokktilstanden som en `u32` i little-endian-format. |
| `save` | 6 | Serveren skal til å lagre alt, eller `stop` kommer som neste kall: skriv det som er endret. Ingen inndata. |
| `chunk_unload` | 7 | En chunk med blokkentiteter fra pluginen er ikke lenger ferdig lastet: skriv det som er endret i den. Inndata er som for `chunk_load`. |
| `use_block` | 8 | En spiller bruker en blokk, hvilken som helst blokk med hva som helst i hånden, før blokken og det spilleren holder, gjør noe. Inndata er `BlockUseCall`. Svar med byten 1 hvis det er håndtert, 2 når blokken skal brukes selv om spilleren sniker med noe i en hånd, som ellers bare bruker det hånden holder, eller 0. |
| `item_use_on` | 9 | En spiller bruker et av pluginens items på en blokk som ikke håndterte det. Inndata er `BlockUseCall`. Svar med byten 1 hvis det er håndtert, eller 0. |
| `item_use` | 10 | En spiller bruker det hånden holder, i luften. Inndata er `EntityInteractCall`, uten entitet. Svar med byten 1 hvis det er håndtert, eller 0. |
| `use_entity` | 11 | En spiller bruker en entitet, hvilken som helst med hva som helst i hånden, før entiteten gjør noe. Inndata er `EntityInteractCall`. Svar med byten 1 hvis det er håndtert, eller 0. |
| `attack_block` | 12 | En spiller begynner å ødelegge en blokk. Inndata er `BlockUseCall`. Svar med byten 1 hvis det er håndtert og blokken skal bli stående, eller 0. |
| `attack_entity` | 13 | En spiller angriper en entitet. Inndata er `EntityInteractCall`. Svar med byten 1 hvis det er håndtert og entiteten ikke skal skades, eller 0. |
| `menu_click` | 14 | En spiller klikket i en meny `live_menu_open` åpnet. Inndata er `LiveMenuCall`. Pluginen flytter stablene og sender menyen på nytt. |
| `menu_button` | 15 | En spiller trykket på en knapp i en meny `live_menu_open` åpnet. Inndata er `LiveMenuCall`. |
| `menu_close` | 16 | En spiller lukket en meny `live_menu_open` åpnet, forlot spillet, døde eller fikk en annen meny åpnet i stedet. Inndata er `LiveMenuCall`. Dette kommer etter at kallet som gjorde det, er over. |
| `entity_load` | 17 | En entitet av en av pluginens typer kom inn i en verden, ny eller sammen med chunken, eller var der da instansen startet. Eller dataene dens ble skrevet mens den var der, av `/data` eller noe annet enn pluginens egne live-kall, så les det som er lagret på den, på nytt. Inndata er `LiveEntityCall`, og deretter en `u32` i little-endian-format: 1 når den var der fra før og dataene ble skrevet, ellers 0. For en entitet et live-kall spawnet, kommer dette etter det kallet. |
| `entity_unload` | 18 | En entitet av en av pluginens typer forlot en verden: chunken ble lagret, den dro til en annen verden, eller den er borte for godt. Inndata er `LiveEntityCall`, og deretter 1 som en `u32` i little-endian-format når den er borte for godt, ellers 0. Da er det for sent å lagre noe på den. Bruk `live_entity_keep` på det som må vare, når det endres. |
| `living_drops` | 19 | En mob døde, før det den dropper er der. Drepte et live-kall den, kommer dette etter det kallet. Spillere og rustningsstativer spørres det ikke om. Inndata er `LiveEntityCall`, skadetypens ID med lengden foran som en `u32` i little-endian-format, og deretter hver stabel på samme måte. Svar med ingenting for å la dropsene være som de er, eller med byten 1 og deretter, på samme måte, hver stabel moben skal droppe i stedet. |
| `reload` | 20 | Datapackene ble lest på nytt: tagger, oppskrifter og resten kan være annerledes. Ingen inndata. |
| `player_join` | 21 | En spiller kom inn og er i verdenen, eller var der da instansen startet. Inndata: spillerens handle som en `u64` i little-endian-format. |
| `player_leave` | 22 | En spiller skal til å forlate spillet, og er ikke lagret ennå: spilleren kan fortsatt leses og endres. Inndata: spillerens handle som en `u64` i little-endian-format. |
| `payload` | 23 | Klienten til en spiller sendte en egendefinert nyttelast på en kanal med pluginens ID som navnerom, enten kanalen er registrert eller ikke. Inndata: spillerens handle som en `u64` i little-endian-format, kanalen med lengden foran som en `u32` i little-endian-format, og deretter dataene i nyttelasten. |
| `block_entity_data` | 24 | Serveren la NBT i en av pluginens blokkentiteter: `/data`, `/setblock`, `/fill` og `/clone`, en struktur, eller itemet den ble plassert fra. Eller den kom inn i verdenen uten blokkens `place`, med eller uten NBT, siden `strict` i `/setblock`, `/fill`, `/clone` og `/place template` utelater det. Kallet kommer etter blokkens `place` når det finnes et, idet steget som gjorde det, avsluttes. Det en struktur la der, har `calcite:placed`, en byte med verdien 1, også i en generert chunk, til `live_block_entity_write` legger noe annet der. Det pluginens egen `live_block_entity_write` legger der, meldes ikke. Det en annen plugin legger der, meldes fra og med 1.173. Inndata: verdenens handle som en `u64` i little-endian-format, X, Y og Z som `i32` i little-endian-format og blokktilstanden som en `u32` i little-endian-format, og deretter det den inneholder nå, slik `live_block_entity_read` gir det. |
| `container_read` | 25 | En hopper, hopper-minecart, dropper eller crafter vil legge en stabel i en av pluginens blokker som har `container` i definisjonen, eller ta en ut. Inndata: verdenens handle som en `u64` i little-endian-format, X, Y og Z som `i32` i little-endian-format, blokktilstanden som en `u32` i little-endian-format og siden den nås fra som en `u32` i little-endian-format. Svar med ingenting når det ikke er noen beholder der nå. Ellers svarer du med byten 1, og deretter for hver plass siden når, i rekkefølge, nummeret og lengden på stabelen som `u32` i little-endian-format og så stabelen. Kommer også når instansen til en annen plugin når blokken med `live_container` og lignende, som krever `container_shared`; oppgir den ingen side, er siden 6, som gjelder alle plasser. |
| `container_may` | 26 | Om en stabel kan legges i en plass `container_read` ga, `canPlaceItem` og `canPlaceItemThroughFace`, eller tas ut av den, `canTakeItem` og `canTakeItemThroughFace`. Inndata er som for `container_read`, deretter plassen og 1 for å ta eller 0 for å legge inn som `u32` i little-endian-format, og stabelen: den som legges inn, eller hele stabelen i plassen. Svar med byten 1 hvis det er lov, eller 0. En plugin som svarer på `container_fits`, blir bare spurt om dette for en stabel som skal tas. |
| `container_set` | 27 | En plass `container_read` ga, inneholder nå en annen stabel. Inndata er som for `container_read`, deretter plassen som en `u32` i little-endian-format og stabelen. |
| `chunk_watch` | 28 | Klienten til en spiller skal til å få en chunk med blokkentiteter fra pluginen: bruk `live_block_entity_write` på det som er endret i dem siden sist, så får klienten det. Inndata: spillerens handle som en `u64` i little-endian-format, og deretter som for `chunk_load`. |
| `block_fit` | 29 | `/setblock` eller `/fill` skal til å plassere en av pluginens blokker som har `shape`-callbacken i definisjonen, eller en struktur gjorde det nettopp, `updateFromNeighbourShapes`. Inndata: verdenens handle som en `u64` i little-endian-format, X, Y og Z som `i32` i little-endian-format og blokktilstanden som en `u32` i little-endian-format. Svar med tilstanden den får blant blokkene rundt som en `u32` i little-endian-format, eller ingenting for å la den være. Egenskaper kommandoen navngir, beholder verdiene sine. |
| `projectile_hit` | 30 | Et prosjektil traff en blokk, hvilken som helst, når en av pluginens blokker har `projectile`-callbacken. Dette kommer når steget som gjorde det, avsluttes: et kastet item er borte da, og det som kom av det, har skjedd, selv om ingenting kom av det når blokkens definisjon har det i `absorbs`. Inndata: verdenens, prosjektilets og eierens handles som `u64` i little-endian-format, det siste 0 når det ikke er en spiller her, blokkens X, Y og Z som `i32` i little-endian-format, tilstanden og siden som `u32` i little-endian-format, treffpunktet som tre `f64` i little-endian-format, prosjektilets type med lengden foran som en `u32` i little-endian-format, og deretter stabelen et kastet item eller en pil er, hvis det finnes en. |
| `block_entity_read` | 31 | Serveren skal til å lese en av pluginens blokkentiteter: `/data`, `/clone`, `/loot`, `/execute if`, eller en spiller som lagrer en strukturblokk, plukker blokken med dataene eller kopierer den med F3+I. Bruk `live_block_entity_write` på det som er endret i den. Fra og med 1.173 kommer det også før en annen plugins `live_block_entity_read`, som kan skje midt i et tick. En strukturblokk som redstone får til å lagre, finner det som ble skrevet sist. Inndata er som for `block_fit`. Ingen svar. |
| `block_mined` | 32 | En spiller ødela en blokk, rett etter at `mineBlock` slet på det spilleren holder, og før blokken dropper noe. Inndata: spillerens og verdenens handles som `u64` i little-endian-format, X, Y og Z som `i32` i little-endian-format, tilstanden blokken hadde, som en `u32` i little-endian-format, 1 som en `u32` i little-endian-format når `mineBlock` ble kalt, eller 0 i creative, og deretter stabelen spilleren nå har i hovedhånden. Ingen svar. |
| `entity_hit` | 33 | Angrepet til en spiller traff en levende entitet, eller støtet til et spyd gjorde det, rett før våpenets `hurtEnemy`: skaden er gjort, men våpenet er ikke slitt ennå. Hånden er den med våpenet. Et rustningsstativ kan ikke leses eller endres under kallet. Inndata er `EntityInteractCall`. Ingen svar. |
| `entity_seen` | 40 | En spiller begynner å se en entitet som `live_entity_spawn_data` ba om det for. Inndata er `LiveEntityCall`, og deretter spillerens handle som en `u64` i little-endian-format. Svar med nyttelasten spilleren får sammen med den, eller ingenting hvis spilleren ikke skal få mer enn pakkene for en vanlig entitet. |
| `entity_dismount` | 41 | En rytter forlot en entitet av en av pluginens typer: av seg selv, på grunn av pluginen eller fordi en av dem ble fjernet. Inndata er `LiveEntityCall` for ridedyret eller kjøretøyet, rytterens handle som en `u64` i little-endian-format, og deretter stedet serveren setter rytteren, som en `Vec3`. Svar med ingenting, eller med en `Vec3` for å sette rytteren der i stedet, også en spiller. Svaret brukes ikke hvis en av de to er borte da. Er det et live-kall fra pluginen som utløste det, kan `live_event` ta det før kallet er over. Ellers kommer det etterpå. |
| `entity_save` | 42 | En entitet av en av pluginens typer skal til å lagres, sammen med chunken, verdenen, spilleren som rir den, eller i en struktur, eller tas til en annen dimensjon. Eller dataene skal til å leses, av `/data`, `nbt=` i en velger og lignende, som spør høyst én gang per tick. Et live-kall kan ikke gjøres inni et annet, så det et live-kall leser eller kjører, får det som ble lagret sist. Inndata er `LiveEntityCall`. Svar med det som skal lagres på den fra nå av, slik `live_entity_keep` tar det, eller ingenting for å la det være som det er. |
| `entity_tick` | 43 | En entitet av en type `live_entity_watch` ba om, skal til å ticke, enten den rir eller ikke. Inndata er `LiveEntityCall`. Ingen svar. |
| `item_come` | 44 | En item-entitet med et av pluginens items kom inn i en verden, ny eller sammen med chunken, der `live_entity_watch` ba om det, og ingen klient har den ennå. Pluginen kan fjerne den med `live_entity_remove` og sette inn en egen entitet der. Inndata er `LiveEntityCall`. Ingen svar. |
| `craft` | 45 | Det et craftingrutenett lager etter en oppskrift av en av pluginens `recipe_serializer`-typer som har `crafting` i definisjonen, `matches` og `assemble` i `CustomRecipe`: på en craftingbenk, i spillerens eget rutenett eller i en crafter, før oppskriftene etter den i oppskriftsbehandlerens rekkefølge. Inndata: bredden og høyden på rutenettet som `u32` i little-endian-format, beskåret til innholdet slik `CraftingInput` er, oppskriftens ID med lengden foran som en `u32` i little-endian-format, og deretter på samme måte stabelen i hver plass, rad for rad, med antallet 1. Svar med stabelen den lager, eller ingenting når den ikke passer. Svaret beholdes for det samme rutenettet til oppskriftene leses på nytt eller instansen starter på nytt, så det kan ikke avhenge av noe annet. |
| `map_mark_check` | 46 | Et kart noen har i hånden, ble tegnet på nytt der et av pluginens merker er, `checkBanners`. Pluginen kan endre merket med `live_map_mark` eller fjerne det med `live_map_unmark` når det merket sto for, ikke er der lenger. Kallet følger kolonnen av blokker merket ble satt på, og kommer like etter at den er tegnet, for et kart som ikke er låst, i en dimensjon uten tak. Inndata: verdenens handle som en `u64` i little-endian-format, kartets ID som en `i32` i little-endian-format, merkets nøkkel med lengden foran som en `u32` i little-endian-format, og deretter dataene. Ingen svar. |
| `container_fits` | 60 | `container_may` for en stabel som skal legges inn, spurt én gang for alle plassene: hvilke av dem `container_read` gir, kan stabelen legges i, etter `canPlaceItem` og `canPlaceItemThroughFace`. Inndata er som for `container_read`, og deretter stabelen. Svar med byten 1, og deretter numrene på de plassene som `u32` i little-endian-format i valgfri rekkefølge, eller ingen hvis den ikke kan legges noe sted. Utelat en plass som ikke har rom for den nå, siden ingenting ville gått dit uansett. En hopper spør om dette først, og leser bare beholderen når det finnes en plass. Der blokken ikke er en beholder på den siden, svarer du bare med byten 1. En plugin som svarer med ingenting eller 0, blir fra da av spurt med `container_may` for hver plass i stedet, til instansen starter på nytt. Svar derfor for alle beholderne til pluginen eller for ingen av dem. |
| `storage_read` | 61 | Instansen til en annen plugin leser ressurslageret til en av pluginens blokker, der definisjonen har `storage`, med `live_storage_read`. Inndata: verdenens handle som `u64`, X, Y og Z som `i32`, blokktilstanden som `u32`, siden som `u32` (6 når ingen er oppgitt) og ressurstypen som `u32` (`StorageKind`), alle i little-endian-format. Svar ingenting når blokken ikke har et lager av den typen på den siden, ellers byten 1 og deretter hver visning med lengden foran som `u32`: lengden på varianten som `u32`, varianten, og mengden og kapasiteten som `i64`. En variant er tom når det ikke er noen ressurs, og alltid for energi. Ellers er den ressursens kjøretids-ID som `u32`, etterfulgt av et navnløst binært NBT-compound hvis den har komponenter. |
| `storage_move` | 62 | Instansen til en annen plugin legger en ressurs i, eller tar den ut av, en av pluginens blokker der definisjonen har `storage`, med `live_storage_move`. Inndata som for `storage_read`, deretter det meste som skal flyttes som `i64`, 1 for å ta ut eller 0 for å legge inn som `u32`, 1 for bare å simulere eller 0 for å flytte som `u32`, og varianten, alle tall i little-endian-format. Bare samme ressurs med samme komponenter flyttes. Svar mengden som ble flyttet, eller ville blitt flyttet, som `i64`. Endre ingenting når det simuleres. Sjekk først og skriv sist: Kalleren får `service_failed` når dette kallet feiler, selv om ressursen alt er flyttet. Sammenlign komponenter som NBT, ikke byte for byte, fordi nøklene kan komme i hvilken som helst rekkefølge. Uten komponenter er det ikke noe compound, og et tomt compound er ugyldig. Svar 0 når ingenting flyttes: Manglende svar på en ekte flytting regnes som en feil. |
| `storage_slot_move` | 63 | Instansen til en annen plugin legger en ressurs i, eller tar den ut av, én enkelt plass eller tank i en av pluginens blokker der definisjonen har `storage`, med `live_storage_slot_move`. Inndata som for `storage_move`, med plassen som `u32` i little-endian-format foran varianten. Plassene telles fra 0 i den rekkefølgen pluginen lister visningene i `storage_read` for samme side, så ta med de tomme også: En plass må beholde nummeret sitt. Svar bare byten 0, og flytt ingenting, når lageret ikke kan nås plass for plass, ellers byten 1 og mengden som ble flyttet, eller ville blitt flyttet, som `i64` i little-endian-format: 0 for en plass den ikke har. Resten er som for `storage_move`. |
| `item_storage_read` | 64 | Instansen til en annen plugin leser med `live_item_storage_read` hva en av pluginens gjenstander inneholder, når definisjonen har `storage`. Inndata: typen som `u32` i little-endian-format (`StorageKind`), så en stabel på én, som i live-kallene. Svar som for `storage_read`: ingenting når gjenstanden ikke inneholder noe av den typen, ellers byten 1 og visningene. |
| `item_storage_move` | 65 | Instansen til en annen plugin spør med `live_item_storage_move` hva en av pluginens gjenstander blir til når en ressurs legges i eller tas ut, når definisjonen har `storage`. Inndata: typen som `u32` (`StorageKind`), det meste som skal flyttes som `i64`, 1 for å ta ut eller 0 for å legge inn som `u32`, stabelen på én med lengden foran som `u32`, og varianten som for `storage_move`, alle tall i little-endian-format. Svar ingenting når gjenstanden ikke inneholder noe av den typen, ellers byten 1, mengden som ble flyttet som `i64`, og stabelen slik den er da, på én eller tom. Endre ingenting annet: Kalleren kan forkaste svaret, og da har ingenting skjedd. |

### LiveWatch

Det `live_entity_watch` ber om, biter som kan kombineres.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `come` | 1 | `entity_load` og `entity_unload` for dem, som for pluginens egne. |
| `tick` | 2 | `entity_tick` før hver av tickene deres. |
| `items` | 4 | For `minecraft:item`, og alene: `item_come` for hver med et av pluginens items. |

### StorageKind

Hva et lager inneholder, for `live_storage_read` og `live_storage_move`, og for eierens kall `storage_read` og `storage_move`.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `item` | 1 | Gjenstander: En variant er gjenstandens kjøretids-ID med valgfrie komponenter, og mengder er antall. |
| `fluid` | 2 | Væsker: En variant er væskens kjøretids-ID med valgfrie komponenter, og mengder er droplets, 81000 i en bøtte. |
| `energy` | 3 | Energi: Varianter er tomme, og mengder og kapasiteter er energienheter. |

### LiveUpdate

Det `live_block_update` varsler.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `neighbors` | 0 | `updateNeighborsAt`: de seks blokkene rundt. |
| `neighbors_except` | 1 | `updateNeighborsAtExceptFromFacing`: blokkene rundt unntatt den på `side`. |
| `comparators` | 2 | `updateNeighbourForOutputSignal`: komparatorene som leser den. |
| `one` | 3 | `neighborChanged` for blokken selv. |
| `clients` | 4 | `sendBlockUpdated`: blokken og blokkentiteten sendes på nytt. |
| `shapes` | 5 | `updateNeighbourShapes`: blokkene rundt tilpasser seg tilstanden `source` der. |
| `indirect` | 6 | `updateIndirectNeighbourShapes`: blokkene tilstanden `source` der når lenger unna, slik redstone-støv gjør. |

### LiveSignal

Hvilket redstone-signal `live_signal` leser.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `best` | 0 | `getBestNeighborSignal`: det sterkeste signalet blokkene rundt gir den. |
| `from` | 1 | `getSignal`: det blokken på posisjonen gir en blokk på den andre siden av den, sett fra `side`. |
| `direct_from` | 2 | `getDirectSignal`, som `from`. |
| `direct_to` | 3 | `getDirectSignalTo`: det sterkeste direkte signalet blokkene rundt gir den. |
| `analog` | 4 | `getAnalogOutputSignal`: det en komparator på `side` leser av den. |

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
| `neighbor` | 1 | `neighborChanged` kjører når en naboblokk endres, etter malens egen metode og mens blokken fortsatt har samme tilstand. Inndata er `BlockNeighborCall`, og for en live-instans følger `BlockPos` for endringen etter den. |
| `tick` | 2 | `tick` kjører etter malens egen metode ved en planlagt tick på posisjonen. Inndata er `BlockTickCall`. |
| `random_tick` | 4 | `randomTick` kjører etter malens egen metode når blokken får en tilfeldig tick. Tilstandene får tilfeldige tick. Inndata er `BlockTickCall`. |
| `use` | 8 | `useWithoutItem` og `useItemOn` kjører før malens egen metode når en spiller bruker blokken. Inndata er `BlockUseCall`. |
| `break` | 16 | `playerDestroy` kjører etter malens egen metode når en spiller ødelegger blokken. Inndata er `BlockBreakCall`. |
| `place` | 32 | `onPlace` kjører etter malens egen metode når blokken plasseres. Inndata er `BlockPlaceCall`. |
| `remove` | 64 | Blokken ble erstattet av en annen blokk. Inndata er `BlockPlaceCall`, der `state` er tilstanden den hadde og `old` er den som er der nå. Har `moved` `skip_side_effects`, skal den ikke droppe noe av det den inneholder. |
| `shape` | 128 | `updateShape`: en naboblokk endret form. Etter malens egen metode. Inndata er `BlockNeighborCall`, der `source` er blokken der og `orientation` er siden den er på: 0 ned, 1 opp, 2 nord, 3 sør, 4 vest, 5 øst. |
| `inside` | 256 | `entityInside`: boksen til en entitet var inne i blokkens rom under bevegelsene i en tick, uansett formen på blokken. Én gang per blokk og tick, etter at entitetene i verdenen har ticket, og for en spiller etter spillerens egen tick. Inndata er `BlockEntityCall`. |
| `land` | 512 | En entitet flyttet seg, og dette er blokken den står på, `getOnPosLegacy`, enten den falt eller ikke: hver av dens egne bevegelser mens den står der. Etter de samme tickene som `inside`. Inndata er `BlockEntityCall`. |
| `step_on` | 1024 | `stepOn`: en entitet står på blokken idet blokker virker på entiteten, hver tick. Etter de samme tickene som `inside`. Inndata er `BlockEntityCall`. |
| `fall_on` | 2048 | `fallOn`: en entitet landet på blokken etter et fall. Inndata er `BlockEntityCall`, der `amount` er hvor langt den falt. Kallet kommer før fallet skader, for alt annet enn spillere etter de samme tickene som `inside`. Svaret 1 stopper skaden, og for en minecart skaden på dem som sitter i den. Ellers bestemmer blokkens `fall_damage`, eller det den regnes som med `counts_as`, hvor mye som er igjen av fallet. Svaret endrer ingenting for en fallende blokk eller en TNT-minecart som sprenger. |
| `projectile` | 4096 | `onProjectileHit`: et prosjektil traff blokken. Inndata er `BlockEntityCall`, der `side` og `at` sier hvor, og `by` er spilleren som skjøt det. Prosjektilet kan være borte allerede. |
| `minecart` | 8192 | En minecart kjørte langs blokken, når den er en skinne: hver tick, og på den første skinnen i en tick med `minecart_improvements`. Etter de samme tickene som `inside`. Inndata er `BlockEntityCall`. |
| `neighbor_changed_entity` | 16384 | Det en komparator leser av naboblokken i nord, sør, vest eller øst, endret seg, slik stablene i en beholder gjør. Inndata er `BlockNeighborCall`, der `source` er blokken der, og for en live-instans følger dens `BlockPos`. |
| `before_break` | 32768 | `playerWillDestroy`: en spiller er i ferd med å ødelegge blokken, og den og blokkentiteten er der fortsatt. Inndata er `BlockBreakCall`. Svaret 1 gjør at blokken blir stående slik pluginen etterlot den, uten at noe droppes, som når `removeBlock` ikke endrer noe. |
| `drops` | 65536 | `getDrops`: blokken skal til å droppe det den dropper, i stedet for loot tabelen dens, når `block_drops` er på. Inndata er `BlockEntityCall`, der `entity` er den som ødela blokken eller 0, og `amount` er radiusen til eksplosjonen som gjorde det eller 0. Deretter følger verktøyet, en stabel slik live-funksjonene tar dem, eller ingenting. Når en spiller ødelegger blokken, er den og blokkentiteten der fortsatt. Ellers kommer kallet når steget avsluttes, før blokkens egen `remove`. Svar med hver stabel som skal droppes, med lengden foran som en `u32` i little-endian-format. Et kall som mislykkes, dropper det loot tabelen sier. Tas det med `live_event`, besvares det ikke: da dropper pluginen stablene selv. |
| `pick` | 131072 | `getCloneItemStack`: en spiller plukker blokken med midtknappen. Inndata er `BlockEntityCall`, der `entity` er spilleren og `amount` er 1 når dataene også skal med på stabelen, ellers 0. Svar med stabelen med lengden foran som en `u32` i little-endian-format, eller ingenting for ingen stabel. Et kall som mislykkes, gir tilstandens `picked`-item, eller blokkens eget. |
| `open` | 262144 | `DoorBlock.setOpen`: en mob eller en wind charge åpner eller lukker blokken, når definisjonen har `door`. Inndata er `BlockEntityCall`, der `entity` er moben eller 0, og `amount` er 1 for å åpne og 0 for å lukke. Pluginen setter blokken, spiller av lyden og sender spillhendelsen. Uten denne callbacken settes bare `open`. |

### EntityCallback

Callbackene til en egendefinert entitetstype har én bit hver, som angitt i `callbacks` i definisjonen.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `tick` | 1 | Entitetens tick etter malens egen. Inndata er `EntityTickCall`. |
| `physics` | 2 | Bevegelse og fysikk med `EntityPhysicsCall` som inndata. Kjører etter `tick`. Svar med en `Vec3` for bevegelse med kollisjonssjekk, eller med ingenting for å stå stille. |
| `collide` | 4 | Kollisjon med andre entiteter, også dem som rir på den. Inndata er `EntityCollideCall`. Rapporterer bare overlapping, uten å skyve. |
| `interact` | 8 | En spillers interaksjon med entiteten, før malens egen metode. Inndata er `EntityInteractCall`. |
| `hurt` | 16 | Skade på entiteten. Inndata er `EntityHurtCall`. Kjører etter kampkjeden. 1 godtar treffet, mens 0 eller manglende svar ignorerer det. |

### ItemCallback

Callbackene til et egendefinert item, én bit hver, slik `callbacks` i definisjonen navngir dem. Hver av dem kalles når en spiller gjør noe, og `dispense` når ticken til en dispenser avsluttes, på tick-budsjettet.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `use_tick` | 1 | `onUseTick`: en spiller fortsatte å bruke itemet i en tick, før ticken trekkes fra det som gjenstår. Partiklene og lyden til noe spiselig kommer først, og en stabel med `minecraft:kinetic_weapon` får ikke kallet. Inndata er `ItemUseCall`. |
| `finish` | 2 | `finishUsingItem`: bruken varte alle tickene sine. Inndata er `ItemUseCall`. Svar 1 når pluginen utførte virkningen, og da blir det hånden holder etter kallet, værende der. Ellers brukes itemet opp slik `minecraft:consumable` sier. Nedkjølingen og `minecraft:use_remainder` kommer etterpå i begge tilfeller. |
| `release` | 4 | `releaseUsing`: spilleren slapp itemet før bruken var over, og holder fortsatt det samme itemet. Inndata er `ItemUseCall`. Svar 1 når det gjorde noe, og da følger nedkjølingen og `minecraft:use_remainder`. |
| `stacked_on` | 8 | `overrideStackedOnOther`: en spiller klikket på en plass med itemet på markøren. Inndata er `ItemClickCall`. Svar med ingenting for klikkets egen virkning, eller med det plassen og deretter markøren skal ha i stedet, hver som en stabel med lengden foran som en `u32` i little-endian-format. En endring plassen ikke tillater, blir ikke gjort, og klikket gjør ingenting. |
| `stacked_on_me` | 16 | `overrideOtherStackedOnMe`: en spiller klikket på en plass itemet ligger i, med en annen stabel eller ingenting på markøren, og den stabelen tok ikke klikket. Inndata og svar er som for `stacked_on`. |
| `dispense` | 32 | `DispenseBehavior.execute`: en dispenser valgte itemet for å slippe det ut. Inndata er `ItemDispenseCall`. Svar 1 når ett item i stabelen er brukt opp, og da får du lyden og røyken til en dispenser. Ellers skjer det `minecraft:dispense_behavior` sier. |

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

### TeleportRelative

Hvilke deler av teleporteringen som er relative når hendelsen starter. Et sett med bitflagg.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `x` | 1 | Flytt i forhold til spillerens nåværende X-koordinat. |
| `y` | 2 | Flytt i forhold til spillerens nåværende Y-koordinat. |
| `z` | 4 | Flytt i forhold til spillerens nåværende Z-koordinat. |
| `yaw` | 8 | Snu i forhold til retningen spilleren ser i vannrett. |
| `pitch` | 16 | Vipp i forhold til vinkelen spilleren ser i loddrett. |
| `velocity_x` | 32 | Behold hastigheten langs X-aksen. |
| `velocity_y` | 64 | Behold hastigheten langs Y-aksen. |
| `velocity_z` | 128 | Behold hastigheten langs Z-aksen. |
| `rotate_velocity` | 256 | Roter hastighetsvektoren etter endringen i vannrett og loddrett synsvinkel før hastigheten videreføres. |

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

### LootAction

Hva programtillegget som reserverte beholderen, ber om når en spiller åpner den.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `none` | 0 | Avvis åpningen eller trekk tilbake en tidligere forespørsel. |
| `resume` | 1 | Fortsett en lagret visning uten å trekke nytt bytte. |
| `roll` | 2 | Trekk bytte til denne spilleren fra tabellen. |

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
| `natural` | 0 | Naturlig spawning, medregnet patruljer, phantoms, beleiringer, katter og omreisende handelsmenn. |
| `spawner` | 1 | En spawner eller trial spawner. |
| `spawn_egg` | 2 | Et spawnegg. |
| `breeding` | 3 | Avl, klekking, eller en shulker eller allay som lager en til. |
| `command` | 4 | En kommando. |
| `plugin` | 5 | En plugin. |
| `chunk_generation` | 6 | Generering av chunker, medregnet strukturene i dem. |
| `structure` | 7 | En struktur som settes inn i verdenen, for eksempel med `/place`. |
| `conversion` | 8 | En annen entitet forvandles, for eksempel når en zombielandsbyboer kureres. |
| `other` | 9 | Andre årsaker, for eksempel en gjenstand som slippes, et prosjektil, en fallende blokk, en golem som bygges, eller et raid. |

### OrbSource

Belønningen som skapte en erfaringskule. Senere versjoner kan legge til flere.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `bottle` | 0 | En erfaringsflaske knuste. |
| `trade` | 1 | En kjøpmann ga en belønning for en handel. |
| `breeding` | 2 | Dyr paret seg. |
| `fishing` | 3 | En spiller dro inn en fangst. |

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
| `complete` | 9 | Lager en uavhengig chunk fra luft, med biomer og terrengdetaljer. Calcite beregner høydekart. Verktøyene hopper over den første spawningen i vanilla og sammenligner entitetene fra generatoren. Bare i generatorverktøyene. |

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

### WorldFlag

Hva som gjelder i en verden, som bitene i `WorldState.flags`. Et sett med bitflagg.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `raining` | 1 | Det regner, slik `weather_change` oppgir det. Spillerne ser regnet tilta over omtrent fem sekunder. |
| `thundering` | 2 | Torden er på, slik `weather_change` oppgir det. Den vises bare mens det også regner. |
| `has_weather` | 4 | Verdenen kan ha vær. Uten denne biten verken regner eller tordner det. |
| `has_clock` | 8 | Verdenen har en klokke som tiden følger. |
| `fixed_time` | 16 | Verdenstypen holder himmelen på ett tidspunkt, slik Nethers og Ends gjør. Klokken i End går likevel. |
| `time_running` | 32 | Klokken går: den er ikke satt på pause, og spillregelen `advance_time` er på. `/tick freeze` teller ikke, selv om klokken står stille da. |
| `hardcore` | 64 | Serverens verden er i hardcore-modus. |
| `pvp` | 128 | Spillere kan skade hverandre. |
| `spawning` | 256 | Mobber dukker opp av seg selv. |

### WorldStateField

Hva en `world_state_change`-hendelse gjelder, og dermed hva `before` og `after` inneholder. Senere versjoner kan legge til flere.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `time` | 0 | `WorldState.time`, flyttet på annen måte enn ved at tiden går. |
| `weather` | 1 | Bitene `raining` og `thundering` fra `WorldFlag`: 0 klart, 1 regn, 3 torden, 2 torden uten regn, som spillerne ser som klart. |
| `difficulty` | 2 | `WorldState.difficulty`. |
| `pvp` | 3 | Om spillere kan skade hverandre, 0 eller 1. |
| `spawning` | 4 | Om mobber dukker opp av seg selv, 0 eller 1. |
| `time_running` | 5 | Om klokken går, 0 eller 1, noe `/tick freeze` ikke endrer. |

### StateCause

Hva som endret en verdens tilstand eller en spillregel. Senere versjoner kan legge til flere.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `command` | 0 | En kommando, uansett hvem som kjørte den. |
| `sleep` | 1 | Spillere sov gjennom natten. |
| `cycle` | 2 | Værets egen syklus. |
| `plugin` | 3 | Et `world_set_*`-kall fra en plugin. |
| `client` | 4 | En operatør, fra menyene i spillet sitt. |
| `management` | 5 | Administrasjonsserveren. |
| `test` | 6 | Miljøet til en spilltest. |

### BlockFlag

Det som gjelder for en blokktilstand, som bitene i `BlockInfo.flags`. Test bitene du trenger, for senere versjoner kan sette flere. Et sett med bitflagg.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `air` | 1 | Luft, huleluft eller tomromsluft. |
| `solid` | 2 | Solid etter spillets egne regler, mest ut fra hvor stor kollisjonsformen er: en helle er det, og et teppe er det ikke. |
| `replaceable` | 4 | En blokk som plasseres der, tar plassen dens, som med kort gress og vann. |
| `liquid` | 8 | Vann, lava eller en boblekolonne. En vannfylt blokk er det ikke, selv om den har en `fluid`. |
| `fluid_source` | 16 | Væsken i den er en kilde. |
| `full_cube` | 32 | Alle seks kollisjonsflatene samsvarer med sidene på en hel blokk. |
| `opaque` | 64 | En hel kube som skjuler det som er bak, slik stein gjør og glass ikke gjør. |
| `conductor` | 128 | Redstone-strøm går gjennom den. |
| `needs_tool` | 256 | Den slipper ingenting uten at den ødelegges med riktig verktøy. |
| `lava_burns` | 512 | Lava i nærheten kan sette fyr på den. |
| `random_ticks` | 1024 | Den får tilfeldige ticks, slik avlinger gjør. |
| `collides` | 2048 | Noe kan støte mot den: kollisjonsformen er ikke tom. |
| `falls` | 4096 | Den faller når ingenting holder den oppe, slik sand, en ambolt, stillas og hengende spiss dryppstein gjør. |
| `held_by_block_entity` | 8192 | Bare blokkentiteten hindrer et stempel i å flytte den, så `BlockInfo.push` er `blocked` selv om selve blokken kunne flyttes, slik som en kiste. Det som flytter blokker med dataene deres, kan ta den med. Obsidian eller en blokk som sier at den er `immoveable`, kan ikke tas med. |

### PushReaction

Hva et stempel gjør med en blokk, for `BlockInfo.push`.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `moves` | 0 | Dytter og trekker den. |
| `pushes` | 1 | Dytter den og trekker den aldri, som med glasert terrakotta. |
| `breaks` | 2 | Ødelegger den. |
| `blocked` | 3 | Kan ikke flytte den, som med obsidian, grunnfjell, et utstrakt stempel og de fleste blokker med blokkentitet. |

### BlockShapeKind

Hvilken av blokkens former `block_shape` gir.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `collision` | 0 | Det entiteter støter mot. Vann og lava har ingen. |
| `outline` | 1 | Det en spiller peker på, tegnet rundt blokken de ser på. |

### SoundSource

Hvilken voluminnstilling en lyd følger.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `master` | 0 | Hovedvolum. |
| `music` | 1 | Musikk. |
| `records` | 2 | Platespillere og noteblokker. |
| `weather` | 3 | Vær. |
| `blocks` | 4 | Blokker. |
| `hostile` | 5 | Fiendtlige mobs. |
| `neutral` | 6 | Vennlige mobs. |
| `players` | 7 | Spillere. |
| `ambient` | 8 | Omgivelser. |
| `voice` | 9 | Tale. |
| `ui` | 10 | Grensesnittet. |

### LiveClip

Hvilken av blokkens former en linje treffer, `ClipContext.Block`.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `collider` | 0 | Kollisjonsformen. |
| `outline` | 1 | Omrisset. |
| `visual` | 2 | Den visuelle formen. |
| `fall_damage` | 3 | Kollisjonsformen, eller hele blokken der den nullstiller fall. |

### LiveClipFluid

Hvilke væsker en linje treffer, `ClipContext.Fluid`.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `none` | 0 | Ingen. |
| `source` | 1 | Kilder. |
| `any` | 2 | Alle. |
| `water` | 3 | Vann. |

### LiveExplosion

Hva en eksplosjon gjør med blokker, `Level.ExplosionInteraction`.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `none` | 0 | Ingenting. |
| `block` | 1 | Ødelegger dem, som en seng gjør. |
| `mob` | 2 | Ødelegger dem der mobs har lov. |
| `tnt` | 3 | Ødelegger dem, som TNT gjør. |
| `trigger` | 4 | Utløser dem, som en wind charge gjør. |

### LiveLight

Hvilket lys `live_light` leser.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `sky` | 0 | Himmelens, ikke svakere om natten. |
| `block` | 1 | Det blokker gir. |
| `both` | 2 | `getMaxLocalRawBrightness`: det sterkeste av de to, der himmelen er så mørk som den er nå. |

### LiveEntities

Hvilke entiteter `live_entities` gir. Et sett med bitflagg.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `players` | 1 | Spillere. |
| `items` | 2 | Item-entiteter. |
| `living` | 4 | Andre levende entiteter. |
| `own` | 8 | Entiteter av pluginens typer. |
| `others` | 16 | Resten. |

### LiveRemove

Hvordan `live_entity_remove` fjerner en entitet.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `discard` | 0 | Den er borte, som med `discard`. |
| `kill` | 1 | Den dør, som med `kill`, og dropper det den dropper. |

### LivePlace

Hvordan `live_entity_place` flytter en entitet.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `set` | 0 | `setPos` og rotasjonen: klientene ser den bevege seg dit. For en spiller endres bare serverens side. |
| `teleport` | 1 | `teleportTo`: klientene ser den der med en gang. |

### LiveMover

Det som flytter en entitet, `MoverType`.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `self` | 0 | Den selv. |
| `player` | 1 | En spiller. |
| `piston` | 2 | Et stempel. |
| `shulker_box` | 3 | En shulker-boks. |
| `shulker` | 4 | En shulker. |

### LiveField

Et tallfelt for en entitet. Flagg er 0 eller 1. Avstander måles i blokker.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `on_ground` | 0 | Om den er på bakken. |
| `fall_distance` | 1 | Hvor langt den har falt, i blokker. |
| `fire_ticks` | 2 | Hvor mange tick den brenner. |
| `no_gravity` | 3 | Om tyngdekraften ikke trekker i den. |
| `air` | 4 | Luften den har igjen, i tick. |
| `invulnerable` | 5 | Om den ikke kan skades. |
| `silent` | 6 | Om den ikke lager lyder. |
| `glowing` | 7 | Om den gløder. |
| `invisible` | 8 | Om den er usynlig. |
| `head_yaw` | 9 | Hodets yaw, i grader. En av pluginens egne entiteter har det fra det settes første gang, og det sendes som for en levende entitet. Lagres ikke. |
| `body_yaw` | 10 | Kroppens yaw, i grader. Den sendes ikke, siden klientene regner den ut selv, og den gjør ingenting for pluginens egne entiteter. |
| `health` | 11 | Helsen, i halve hjerter. |
| `item_age` | 12 | Alderen til en item-entitet, i tick. |
| `pickup_delay` | 13 | Hvor mange tick en item-entitet ikke kan plukkes opp. |
| `portal_cooldown` | 14 | Hvor mange tick den ikke kan bruke en portal. |
| `exhaustion` | 15 | Det som legges til en spillers utmattelse, der 4 tar ett poeng metthet eller mat. |
| `no_physics` | 16 | Om den går gjennom blokker. |
| `sneaking` | 17 | Om den sniker. |
| `fire_immune` | 18 | Om ild ikke skader en item-entitet, en spiller eller en av pluginens egne entiteter. For spillere og pluginens egne entiteter lagres det ikke. |
| `gliding` | 64 | Om en levende entitet glir, med eller uten elytra. Serveren stopper en spiller som ikke kan gli, i spillerens neste tick. |
| `closed` | 65 | Om ingenting kan sette seg på den uten `live_entity_ride` med `force` eller `/ride`. Slik er pluginens egne entiteter alltid. Lagres ikke. |
| `shaken` | 66 | En båt eller en minecart rister som når den blir truffet, med denne skaden, som synker med 1 per tick: den går i stykker når neste treff tar skaden over 40. |
| `sitting` | 67 | Om en ulv, katt, papegøye eller nautilus er i sittestillingen. Siden 1.175 også om en rev eller panda sitter. |
| `float_ticks` | 68 | Hvor mange tick en spiller har svevd i luften, alene og på det spilleren styrer: serveren kicker den som svever i mer enn 80. Sett 0 hver tick for en som holdes oppe. |
| `furnace_fuel` | 69 | Drivstoffet til en ovn-minecart, i tick. |
| `step_height` | 70 | Grunnverdien for attributtet step height på en levende entitet, i blokker. Lagres. |
| `xxa` | 71 | Hvordan en mob går mot venstre av seg selv, `xxa`, under 0 mot høyre, til den bestemmer neste bevegelse. |
| `zza` | 72 | Hvordan en mob går framover av seg selv, `zza`, under 0 bakover, til den bestemmer neste bevegelse. |
| `no_action_time` | 73 | Hvor mange tick en levende entitet ikke har gjort noe: en mob over 100 rusler ikke rundt, og for de andre har det ingen virkning. |
| `breathes` | 74 | Hvordan en spiller puster: 0 som i vanilla, 1 også under vann, som med water breathing, 2 ikke i det hele tatt, som med øynene under vann, uansett hvor spilleren er. Lagres ikke. |
| `unseen` | 75 | Om mobs bare ser en spiller på 2 blokkers avstand eller mindre, `getVisibilityPercent` 0. Mobs som jager spilleren eller er sinte på spilleren, gir seg på hver sekstende av tickene sine. Lagres ikke. |
| `box_width` | 76 | Bredden på boksen til en spiller, i blokker, i stedet for den kroppsstillingen gir, eller 0 for å gå tilbake til den. Lagres ikke. |
| `box_height` | 77 | Høyden på boksen til en spiller, i blokker, i stedet for den kroppsstillingen gir, eller 0 for å gå tilbake til den. Lagres ikke. |
| `box_eyes` | 78 | Hvor mange blokker over føttene øynene til en spiller er, i stedet for det kroppsstillingen gir, eller 0 for å gå tilbake til den. Lagres ikke. |
| `heavy` | 79 | Om en spiller under vann ikke skal regnes som under vann, `isUnderWater`, slik at spilleren går der og ikke begynner å svømme. Pusten og gravefarten følger ikke dette. Lagres ikke. |
| `damage_cooldown` | 80 | Hvor mange tick til en levende entitet bare tar den skaden som overstiger den forrige, `damageCooldownTime`: det gjelder så lenge tallet er over 10. |
| `needs_sync` | 81 | Om stedet og farten sendes ved neste oppdatering, `needsSync`, selv om det ikke er tid for det ennå. |
| `fishing_max_distance` | 82 | Hvor langt denne fiskekroken kan være fra fiskeren, i blokker, over 0 og opptil 512. Den starter på 32. Den nye grensen sjekkes neste tick eller når snøret sveives inn. |
| `air_drag` | 83 | Skrivebeskyttet. Andelen av den loddrette farten som beholdes i lufta, med gjeldende justering av luftmotstanden for levende vesener. |
| `default_gravity` | 84 | Skrivebeskyttet. Tyngdeakselerasjonen i blokker per tick i andre, også når tyngdekraften er slått av. Gjeldende attributtjusteringer og den lavere verdien for en gruvevogn i vann er med. |
| `gravity` | 85 | Skrivebeskyttet. Det samme tallet, eller 0 så lenge tyngdekraften er slått av. Effekter som sakte fall er ikke med. |
| `interested` | 86 | Om en rev eller ulv legger hodet på skakke. En rev med KI og uten et levende mål slutter i neste tick. |
| `crouching` | 87 | Om en rev huker seg ned. Med KI og uten et levende mål slutter den i neste tick. |
| `sleeping` | 88 | Om en rev sover. Med KI våkner den av vann, tordenvær eller et mål. |
| `pouncing` | 89 | Om en rev kaster seg over et bytte. Det endrer bare stillingen og får den ikke til å hoppe. |
| `faceplanted` | 90 | Om en rev sitter fast med hodet i snøen. Med KI kommer den løs etter rundt 2 sekunder. |
| `defending` | 91 | Om en rev forsvarer noen den stoler på. Det tar slutt når den mister målet sitt. |
| `rolling` | 92 | Om en panda ruller. Det varer i 32 tick og tar så slutt. |
| `on_back` | 93 | Om en panda ligger på ryggen. |
| `sneezing` | 94 | Om en panda er i ferd med å nyse. Skriver du 0, stopper det, og `sneeze_ticks` blir 0. |
| `sneeze_ticks` | 95 | Hvor mange tick en panda har vært i ferd med å nyse, 0 til 20. Så lenge `sneezing` er på, nyser den i ticken etter 20. |
| `eating_ticks` | 96 | Hvor mange tick en panda har spist, 0 til 32767, eller 0 når den ikke spiser. Sitter den ikke, eller holder den ikke noe, slutter den i neste tick. |
| `unhappy_ticks` | 97 | Hvor mange tick til en panda rister på hodet, 0 til 32767. |
| `lying` | 98 | Om en katt ligger. |
| `head_up` | 99 | Om en katt slapper av med hodet hevet, slik den gjør rett før den legger seg på en seng. |
| `rearing` | 100 | Om en hest, et esel, et muldyr, en udød hest eller en isbjørn står på bakbeina. En hest blir stående til du skriver 0, noen setter seg på den eller den steiler av seg selv. |
| `dashing` | 101 | Om en kamel eller nautilus spurter fram. Skriver du 1, begynner ventetiden til neste spurt, men dyret får ikke noe dytt framover. |
| `dancing` | 102 | Om en allay eller piglin danser. Skriver du 0, slutter den. Skriver du 1, danser en piglin til du stopper den. `live_mob_spot_set` med en platespiller får en allay til å begynne. |
| `playing_dead` | 103 | Om en axolotl spiller død. Skriver du 1 for en med KI, varer det i 200 tick, som etter et slag. |
| `shivering` | 104 | Om en strider skjelver og går saktere. Med KI sjekker den på nytt hver tick hva den står i. |
| `resting` | 105 | Om en flaggermus henger og hviler. Med KI flyr den av gårde når det ikke er en solid blokk over den. |
| `sniffer_state` | 106 | Hva en sniffer gjør: 0 ingenting, 1 er fornøyd, 2 værer, 3 snuser, 4 leter, 5 graver, 6 reiser seg. Det høres når den går over til 1, 2, 3 eller 6. Når den graver, slipper den et frø etter 120 tick. |
| `golem_state` | 107 | Hva en kobbergolem gjør ved en kiste: 0 ingenting, 1 tar ut et item, 2 finner ingen å ta, 3 legger inn et item, 4 har ikke plass til det. |
| `wet` | 108 | Skrivebeskyttet. Om en ulv er våt, fram til den har ristet seg tørr. |
| `max_temper` | 109 | Skrivebeskyttet. Det høyeste temperamentet en hest, kamel eller lama av den typen kan ha. Jo nærmere dette temperamentet er, desto lettere lar dyret seg temme. |
| `going_home` | 110 | Skrivebeskyttet. Om en skilpadde er på vei til hjemstranden sin. |
| `laying_egg` | 111 | Skrivebeskyttet. Om en skilpadde graver for å legge eggene sine. |
| `school_size` | 112 | Skrivebeskyttet. Hvor mange fisk det er i stimen denne torsken, laksen eller tropiske fisken leder, medregnet den selv, eller 1. |
| `max_school_size` | 113 | Skrivebeskyttet. Hvor mange fisk av den typen en stim kan ha. |
| `shearable` | 114 | Skrivebeskyttet. Om en saks ville gjort noe nå, for en sau, mooshroom, bogged, snøgolem, svovelkube eller kobbergolem. |
| `can_explode` | 115 | Skrivebeskyttet. Om en svovelkube har en blokk som eksploderer, og ikke er tent ennå. |
| `aggressive` | 116 | Om en mob er aggressiv, som når den angriper: En zombie løfter armene, og et skjelett sikter. Med KI endrer angrepet det igjen. |
| `screaming` | 117 | Om en enderman gaper og skriker i stedet for å lage de vanlige lydene sine. Med KI endres det når den finner eller mister et mål. |
| `stared_at` | 118 | Om en enderman har merket at en spiller stirrer på den. Med KI tar det slutt når den mister målet sitt. |
| `charging` | 119 | Om en vex stormer fram, en ghast er i ferd med å skyte, eller en piglin eller pillager lader armbrøsten. Slår du det på, endres bare utseendet til moben, og ingen angrep starter. |
| `spell` | 120 | Trylleformelen en evoker eller illusioner viser: 0 ingen, 1 tilkalle vex, 2 hoggtenner, 3 farge en sau rød, 4 forsvinne, 5 blende. Den kaster ingenting. Med KI blir den satt til 0 når den neste trylleformelen er ferdig. |
| `celebrating` | 121 | Om en heks, illager eller ravager feirer, slik angripere gjør når en landsby faller. |
| `laser` | 122 | Om laseren til en guardian er på. Skriver du 1, rettes den mot målet til guardianen, eller du får `conflict` så lenge den ikke har noe. |
| `portals` | 123 | Om en wither kan gå gjennom portaler. Det kan den bare hvis du slår det på, og det lagres ikke. |
| `drinking_ticks` | 124 | Hvor mange tick til en heks drikker av drikken sin, 0 til 32767, eller 0 når den ikke drikker. Skriving gir `conflict` så lenge heksen ikke drikker. |
| `laser_ticks` | 125 | Hvor mange tick en guardian har angrepet, fra og med -10, og -10 når den ikke angriper. Laseren slår seg på ved 0 og treffer ved 80, eller ved 60 for en elder guardian. Skriving gir `conflict` så lenge den ikke angriper. |
| `dance_ticks` | 126 | Hvor mange tick til en piglin danser. Skriver du 0, slutter den, og med 2147483647 danser den til du stopper den. |
| `ticks_outside_raid` | 127 | Hvor nær en angriper er å forlate raidet sitt, 0 til 32767. Raidet teller opp mens angriperen er uvirksom utenfor en landsby, og slipper den ved 30. |
| `gone_in_peaceful` | 128 | Skrivebeskyttet. Om vanskelighetsgraden peaceful fjerner en mob av denne typen. |
| `moving` | 129 | Skrivebeskyttet. Om en guardian svømmer et sted. |
| `active` | 130 | Skrivebeskyttet. Om en creaking er aktiv, som den blir når en spiller i nærheten har sett på den. |
| `drinking` | 131 | Skrivebeskyttet. Om en heks drikker en trylledrikk, også i siste tikk når telleren står på null. |

### LiveSlot

Hvor en entitet har en stabel.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `main_hand` | 0 | Hovedhånden. |
| `off_hand` | 1 | Den andre hånden. |
| `feet` | 2 | Føttene. |
| `legs` | 3 | Beina. |
| `chest` | 4 | Brystet. |
| `head` | 5 | Hodet. |
| `body` | 6 | Kroppen, for eksempel rustningen til en hest. |
| `saddle` | 7 | Salen. |
| `item` | 8 | En sluppet gjenstand, gjenstanden i en visning eller ramme, stabelen som plukkes opp fra en pil eller trefork, stabelen til en liten eller stor ildkule eller det første `item`-feltet i en plugintype. Før 1.93 bare den slupne gjenstanden og plugintypen: de andre ga `bad_argument`. |

### LiveActKind

Det `live_act` gjør.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `use_item_on` | 0 | Bruker blokken på posisjonen, og deretter stabelen på den, som et høyreklikk. |
| `use_item` | 1 | Bruker stabelen i luften. |
| `use_entity` | 2 | Bruker entiteten, og deretter stabelen på den. |
| `attack_entity` | 3 | Slår entiteten. |
| `hit_block` | 4 | Begynner å ødelegge blokken, som et venstreklikk, uten å fullføre. |
| `break_block` | 5 | Ødelegger blokken med stabelen, `ServerPlayerGameMode.destroyBlock`. |
| `place_only` | 6 | Bruker stabelen på blokken uten å bruke blokken først. |
| `use_block` | 7 | Bruker blokken med stabelen, `useItemOn` og deretter `useWithoutItem`, og ingenting etter det, enten spilleren sniker eller ikke. |
| `eat` | 8 | Lar spilleren `entity` spise eller drikke ett item fra stabelen med en gang, `finishUsingItem`. Gjør ingenting med mat spilleren ikke kan spise, eller med en stabel som verken er mat eller drikke. Bare `entity` og typen leses, og det som blir igjen uten å få plass i stabelen, får spilleren. |

### LiveMenuInput

Det en spiller gjorde i en av pluginens menyer, `ContainerInput`.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `pickup` | 0 | Klikket på en plass. |
| `quick_move` | 1 | Klikket på en plass med shift. |
| `swap` | 2 | Trykket på en talltast eller tasten for den andre hånden over en plass. |
| `clone` | 3 | Klikket på en plass med midtknappen. |
| `throw` | 4 | Trykket på slipp-tasten over en plass. |
| `quick_craft` | 5 | Dro over plasser. |
| `pickup_all` | 6 | Dobbeltklikket på en plass. |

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

### ProjectilePhase

Hva spilleren skal gjøre med gjenstanden.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `load` | 0 | Lade en armbrøst. |
| `launch` | 1 | Skyte en salve eller sende av gårde ett prosjektil. |

### FishingHookState

Hva fiskekroken gjør.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `flying` | 0 | Kroken er i lufta. |
| `hooked` | 1 | Kroken har festet seg i en entitet. |
| `bobbing` | 2 | Kroken flyter i vannet. |

### LiveRaidStatus

Hvordan det står til med raidet til en angriper.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `none` | 0 | Ikke med i noe raid. |
| `ongoing` | 1 | Pågår fortsatt. |
| `victory` | 2 | Spillerne vant. |
| `loss` | 3 | Angriperne vant. |
| `stopped` | 4 | Avlyst. |

### QuitCause

Hvorfor en spiller forlot serveren.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `disconnected` | 0 | Den andre enden lukket forbindelsen, eller den nøyaktige årsaken er ukjent. |
| `kicked` | 1 | Spilleren ble kastet ut, utestengt eller fjernet fra listen over tillatte spillere. |
| `timed_out` | 2 | Fristen for lesing eller svar på en keep-alive-melding gikk ut. |
| `fault` | 3 | Lesing, behandling eller koding av en pakke mislyktes. |
| `server` | 4 | Serveren avsluttet økten av en annen grunn, for eksempel for mange meldinger. |
| `transferred` | 5 | Porten slapp spilleren videre til en annen server. |
| `replaced` | 6 | Den samme kontoen logget inn igjen, her eller på en annen server i nettverket. |
| `idle` | 7 | Spilleren var inaktiv lenger enn serveren tillater. |

### FishingHookProgress

En endring mens fiskekroken flyter i vannet. Senere versjoner kan legge til flere.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `lured` | 0 | En fisk begynner å nærme seg kroken. |
| `bite` | 1 | En fisk biter på. Spilleren kan sveive den inn. |
| `missed` | 2 | Fisken slapp taket før spilleren sveivet inn. |

### HealSource

Hva som gir helse tilbake i `entity_heal`. Senere versjoner kan legge til flere.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `regeneration` | 0 | Regenereringseffekten gir entiteten helse tilbake. |
| `passive` | 1 | En mob får helse tilbake av seg selv. |
| `wither_spawn` | 2 | En wither får helse tilbake mens den dukker opp. |
| `instant_effect` | 3 | En øyeblikkelig effekt gir helse tilbake. |
| `peaceful` | 4 | Spilleren får helse tilbake fordi vanskelighetsgraden er Fredelig. |
| `food` | 5 | En spiller får helse tilbake fra mat eller metthet. |
| `interaction` | 6 | En spiller mater eller reparerer en mob. |
| `wither_skull` | 7 | En witherskalle dreper en entitet og gir skytteren helse tilbake. |

### LiveExplodeFlag

Det `flags` i `live_explode_with_source` består av. Senere versjoner kan legge til flere.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `include_source` | 1 | Eksplosjonen kan også skade og skyve bort kilden. Vanlige vern gjelder. |
| `require_owner` | 2 | Tilskriv skaden fra antent TNT eller et prosjektil til eieren som er lastet inn i samme verden. Avvis eksplosjonen hvis eieren mangler. |

### PauseHold

De to spesielle verdiene for `ticks` i `server_pause_hold`.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `release` | 0 | Trekker tilbake denne pluginens forespørsel. |
| `until_released` | 4294967295 | Gjelder til pluginen trekker den tilbake. |

### NetPayloadKind

Årsaken til nettverkskallet. Senere versjoner kan legge til flere tilfeller, men inndata som allerede har et av dem, beholder det.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `task_start` | 1 | En konfigurasjonsoppgave starter. Inndataene viser kanalene klienten har meldt fra om, skilt med NUL-byte. |
| `task_reply` | 2 | En konfigurasjonsoppgave mottar kanalen som en protokollstreng etterfulgt av nyttelasten. |
| `login_declined` | 3 | Klienten avslo en forespørsel ved innlogging. Inndataene er tomme. |
| `login_reply` | 4 | Klienten svarte på en forespørsel ved innlogging. Nyttelasten kan være tom. |
| `config_payload` | 5 | En kanal mottok data under konfigurasjon utenfor eierens pågående oppgave. |
| `play_payload` | 6 | En kanal mottok data under spill. |

### SoundFlag

Det `flags` i `SoundOptions` består av. Et sett med bitflagg.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `seed` | 1 | Bruk `seed`, også null. |
| `inline` | 2 | Send hele definisjonen, også for en lyd klienten kjenner med en ID. |
| `range` | 4 | Bruk `range`. Krever `inline`. |

### StatisticEdit

En direkte endring av en spillers statistikk.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `set` | 1 | Sett telleren til en verdi som ikke er negativ. |
| `increase` | 2 | Legg til en positiv verdi. |
| `decrease` | 3 | Trekk fra en positiv verdi. |

### LootAdd

Det `flags` i `loot_table_add` består av. Et sett med bitflagg.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `data_packs` | 1 | Legg til puljene også der en av verdenens datapakker leverer tabellen. |

### LiveMobLink

En annen entitet en mob holder seg til eller er ute etter, for `live_mob_link`.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `tongue_target` | 0 | Det en frosk sikter på med tungen. |
| `caravan_head` | 1 | Lamaen denne lamaen følger. |
| `caravan_tail` | 2 | Skrivebeskyttet. Lamaen som følger denne lamaen. |
| `school_leader` | 3 | Skrivebeskyttet. Fisken denne torsken, laksen eller tropiske fisken følger. |
| `target` | 4 | Skrivebeskyttet. Hvem en mob er ute etter. |
| `wololo_target` | 5 | Sauen en evoker farger rød med trylleformelen sin. |
| `head_target` | 6 | Hvem det midterste hodet på en wither er ute etter. Med KI setter neste tick det tilbake på witherens eget mål. |
| `left_head_target` | 7 | Hvem det venstre hodet på en wither er ute etter. Med KI skyter hodet så lenge målet er synlig innen 30 blokker, og ellers slipper det målet. |
| `right_head_target` | 8 | Det samme for det høyre hodet på en wither. |

### LiveMobSpot

En blokk en mob husker på, for `live_mob_spot`.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `jukebox` | 0 | Platespilleren en allay danser til. |
| `flight` | 1 | Blokken en flaggermus flyr mot. Den velger ofte en annen av seg selv. |
| `treasure` | 2 | Skatten en delfin viser vei til. Når den får mat og legger i vei, leter den etter en ny. |

### LiveRaidCount

Hva `live_raid_set` endrer ved et raid.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `omen` | 0 | Omen-nivået, 0 til 5. Over 1 har det en bonusbølge, og når den har kommet, forblir nivået over 1. |
| `waves` | 1 | Hvor mange bølger det har før bonusbølgen, 1 til 32767, og ikke færre enn det har kommet. En bølge etter den sjuende har få angripere eller ingen, og det gjelder også bonusbølgen etter den. |

### BlockCheck

Hvordan en blokktilstand ville klart seg på en posisjon, som bitene fra `block_check`. Test bitene du trenger, for senere versjoner kan sette flere. Et sett med bitflagg.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `survives` | 1 | Den kan bli stående der, som en fakkel oppå stein. Det teller ikke om noe annet er i veien. |
| `suffocates` | 2 | Den som har hodet inni den, kveles. En shulkerboks må være lukket. |

### RecipeStation

Hvilke oppskrifter `live_station_preview` skal prøve.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `furnace` | 0 | Smelting i en ovn. |
| `blast_furnace` | 1 | Smelting i en masovn. |
| `smoker` | 2 | Røyking i en røykovn. |
| `campfire` | 3 | Matlaging på et bål. |
| `stonecutter` | 4 | Alle oppskrifter som passer i steinkutteren, i samme rekkefølge som i menyen. |
| `smithing` | 5 | Den første oppskriften som passer på smibordet, enten for omforming eller for utsmykking av rustning. |
| `brewing` | 6 | Den første bryggeoppskriften som passer til flasken og ingrediensen. |

### FishingHookTimer

Nedtellingen til en krok som flyter. Bare én går om gangen, og bare mens kroken er i vannet.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `none` | 0 | Ingen nedtelling går. En krok som flyter, får neste ventetid i neste tick i vannet. |
| `wait` | 1 | Til en fisk begynner å nærme seg. |
| `approach` | 2 | Til fisken som nærmer seg, biter. |
| `bite` | 3 | Til fisken slipper taket. I mellomtiden kan fiskeren sveive den inn. |

### PlayerView

Hva klienten til en spiller får vite om en annen spiller eller en entitet, for `player_set_view`. Senere versjoner kan legge til flere.

| Virkning | Verdi | Betydning |
| --- | --- | --- |
| `shown` | 0 | Som uten pluginen. |
| `unlisted` | 1 | En spiller som ikke står i tab-listen, men fortsatt er synlig i verdenen. |
| `hidden` | 2 | Vises ikke i det hele tatt. En spiller er også borte fra tab-listen og lokaliseringslinjen. |
| `hidden_unlisted` | 3 | Skjult og i tillegg fjernet fra tabulatorlisten. Gjelder bare spillere. |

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

### BlockEntityCall

Det en entitet gjorde med en egendefinert blokk, etter callbackens bit på 4 byte. 80 byte, justert til 8 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | Verdenens handle. |
| `x` | `i32` | 8 | X-koordinat. |
| `y` | `i32` | 12 | Y-koordinat. |
| `z` | `i32` | 16 | Z-koordinat. |
| `state` | `u32` | 20 | Blokktilstandens kjøretids-ID. |
| `entity` | `u64` | 24 | Entitetens handle, også entiteten til en spiller. |
| `by` | `u64` | 32 | Handlet til spilleren entiteten er, eller som står bak den, eller 0. |
| `side` | `u32` | 40 | Siden den møtte: 0 ned, 1 opp, 2 nord, 3 sør, 4 vest, 5 øst. |
| `reserved` | `u32` | 44 | Null. |
| `amount` | `f64` | 48 | Hvor mye av det, slik callbacken sier. |
| `at_x` | `f64` | 56 | Hvor entiteten var, eller hvor den traff, X. |
| `at_y` | `f64` | 64 | Hvor entiteten var, eller hvor den traff, Y. |
| `at_z` | `f64` | 72 | Hvor entiteten var, eller hvor den traff, Z. |

### ItemUseCall

Bruken av et egendefinert item, etter callbackens bit på 4 byte. Stabelen som brukes, følger etter, slik live-funksjonene tar en. 32 byte, justert til 8 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | Verdenens handle. |
| `player` | `u64` | 8 | Spillerens handle. |
| `hand` | `u32` | 16 | 0 for hovedhånden, 1 for den andre hånden. |
| `remaining` | `i32` | 20 | Hvor mange tick av bruken som gjenstår. |
| `duration` | `i32` | 24 | Hvor mange tick bruken varer. |
| `reserved` | `u32` | 28 | Null. |

### ItemClickCall

Et klikk i en meny som et egendefinert item spørres om, etter callbackens bit på 4 byte. Det plassen inneholder og deretter det markøren bærer, følger etter, hver som en stabel med lengden foran som en `u32` i little-endian-format. 32 byte, justert til 8 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | Verdenens handle. |
| `player` | `u64` | 8 | Spillerens handle. |
| `slot` | `u32` | 16 | Plassen i menyen som ble klikket på. |
| `button` | `u32` | 20 | 0 for hovedknappen, 1 for den sekundære. |
| `changeable` | `u32` | 24 | 1 når spilleren kan ta det som er i plassen og legge det tilbake, `allowModification`, ellers 0. |
| `reserved` | `u32` | 28 | Null. |

### ItemDispenseCall

En dispenser som skal til å slippe ut et egendefinert item, etter callbackens bit på 4 byte. Hele stabelen i plassen følger etter. 32 byte, justert til 8 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | Verdenens handle. |
| `x` | `i32` | 8 | Dispenserens X. |
| `y` | `i32` | 12 | Dispenserens Y. |
| `z` | `i32` | 16 | Dispenserens Z. |
| `side` | `u32` | 20 | Siden den vender mot, i rekkefølgen til `Direction`. |
| `slot` | `u32` | 24 | Plassen i dispenseren. |
| `reserved` | `u32` | 28 | Null. |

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
| `moved` | `u32` | 28 | Hvordan den kom eller forsvant, i biter: `BlockPlaceFlag`. |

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

En egendefinert entitets `hurt`-callback etter callbackbiten på 4 byte. Kjører etter kampkjeden. 1 godtar treffet, mens 0 eller manglende svar ignorerer det. 48 byte, justert til 8 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | Entitetens handle. |
| `world` | `u64` | 8 | Verdenens handle. |
| `damage_type` | `u64` | 16 | Skadetypens `registry_entry`-handle. |
| `attacker` | `u64` | 24 | Angriperens handle, eller 0 hvis det ikke finnes noen angriper. |
| `amount` | `f32` | 32 | Skaden. |
| `reserved` | `u32` | 36 | Null. |
| `direct` | `u64` | 40 | Handlet til entiteten som gjorde skaden, `getDirectEntity`, for eksempel pilen til angriperen, eller 0 for ingen. |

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

### Aabb

En boks mellom to hjørner. 48 byte, justert til 8 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `min_x` | `f64` | 0 | Laveste X. |
| `min_y` | `f64` | 8 | Laveste Y. |
| `min_z` | `f64` | 16 | Laveste Z. |
| `max_x` | `f64` | 24 | Høyeste X. |
| `max_y` | `f64` | 32 | Høyeste Y. |
| `max_z` | `f64` | 40 | Høyeste Z. |

### LiveWorld

Tiden, været og høyden i en verden. 64 byte, justert til 8 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `game_time` | `i64` | 0 | Hvor mange tick den har kjørt, `getGameTime`. |
| `day_time` | `i64` | 8 | Tiden på klokken, `getOverworldClockTime` i overworld, i tick. |
| `seed` | `i64` | 16 | Seeden. |
| `rain` | `f32` | 24 | Hvor hardt det regner, 0 til 1. |
| `thunder` | `f32` | 28 | Hvor hardt det tordner, 0 til 1. |
| `min_y` | `i32` | 32 | Den laveste blokken. |
| `height` | `i32` | 36 | Hvor mange blokker høy den er. |
| `sea_level` | `i32` | 40 | Havnivået. |
| `sky_darken` | `i32` | 44 | Hvor mye mørkere himmelen er enn midt på dagen, `getSkyDarken`. |
| `difficulty` | `u32` | 48 | Vanskelighetsgraden: 0 fredelig, 1 lett, 2 normal, 3 vanskelig. |
| `flags` | `u32` | 52 | Biter: 1 det regner, 2 det tordner, 4 den har himmel, 8 den har tak, 16 vann fordamper i den, 32 tiden går, 64 tickene til serveren er fryst, og gamerulene 128 `block_drops`, 256 `water_source_conversion`, 512 `lava_source_conversion`, 1024 `entity_drops` og 2048 `mob_griefing`, og 4096 eksperimentet `minecart_improvements`, `useExperimentalMovement`. |
| `tick_rate` | `f32` | 56 | Tick per sekund, 20 er normalt. |
| `max_entity_cramming` | `i32` | 60 | Gamerulen `max_entity_cramming`. |

### LiveMap

Det et kart har. 32 byte, justert til 8 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | Handlet til verdenen det er for, eller 0 når den ikke er åpen. |
| `center_x` | `i32` | 8 | X for midten. |
| `center_z` | `i32` | 12 | Z for midten. |
| `scale` | `u32` | 16 | Målestokken, 0 til 4: hver piksel er 1 forskjøvet så mange biter mot venstre, i blokker. |
| `counted` | `i32` | 20 | Hvor mange av dekorasjonene som teller mot grensen, `trackCount`. Vanilla legger ikke til bannere over 256, `isTrackedCountOverLimit`. |
| `flags` | `u32` | 24 | Biter: 1 det er låst, 2 det viser den som bærer det og rammene det er i, 4 det viser dem uansett hvor langt unna de er. |
| `reserved` | `u32` | 28 | Null. |

### LivePortalExit

Hvor en portal leder. 40 byte, justert til 8 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | Verdenens handle. |
| `x` | `f64` | 8 | X-koordinat. |
| `y` | `f64` | 16 | Y-koordinat. |
| `z` | `f64` | 24 | Z-koordinat. |
| `yaw` | `f32` | 32 | Hvor mye den snur, i grader. |
| `reserved` | `u32` | 36 | Null. |

### LiveHit

Hvor en linje møtte en blokk. 48 byte, justert til 8 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `x` | `f64` | 0 | Hvor den møtte den, X, eller enden av linjen. |
| `y` | `f64` | 8 | Hvor den møtte den, Y, eller enden av linjen. |
| `z` | `f64` | 16 | Hvor den møtte den, Z, eller enden av linjen. |
| `block_x` | `i32` | 24 | Blokkens X. |
| `block_y` | `i32` | 28 | Blokkens Y. |
| `block_z` | `i32` | 32 | Blokkens Z. |
| `side` | `u32` | 36 | Siden den møtte: 0 ned, 1 opp, 2 nord, 3 sør, 4 vest, 5 øst. |
| `hit` | `u32` | 40 | 1 når den møtte en blokk, ellers 0. |
| `inside` | `u32` | 44 | 1 når linjen begynner inne i blokken, ellers 0. |

### LiveEntity

En entitet slik den er nå. 248 byte, justert til 8 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | Entitetens handle. |
| `kind` | `u64` | 8 | Entitetstypens `registry_entry`-handle. |
| `uuid_most` | `u64` | 16 | Den mest signifikante halvdelen av entitetens UUID. |
| `uuid_least` | `u64` | 24 | Den minst signifikante halvdelen av entitetens UUID. |
| `world` | `u64` | 32 | Verdenen den er i. |
| `vehicle` | `u64` | 40 | Det den rir, enderdragen en del hører til, eller 0. |
| `x` | `f64` | 48 | X-koordinat. |
| `y` | `f64` | 56 | Y for føttene. |
| `z` | `f64` | 64 | Z-koordinat. |
| `vx` | `f64` | 72 | Farten langs X, i blokker per tick. For en spiller er det den siste bevegelsen. |
| `vy` | `f64` | 80 | Hastighet langs Y-aksen i blokker per tick. |
| `vz` | `f64` | 88 | Hastighet langs Z-aksen i blokker per tick. |
| `min_x` | `f64` | 96 | Den laveste X-en i boksen. |
| `min_y` | `f64` | 104 | Den laveste Y-en i boksen. |
| `min_z` | `f64` | 112 | Den laveste Z-en i boksen. |
| `max_x` | `f64` | 120 | Den høyeste X-en i boksen. |
| `max_y` | `f64` | 128 | Den høyeste Y-en i boksen. |
| `max_z` | `f64` | 136 | Den høyeste Z-en i boksen. |
| `fall_distance` | `f64` | 144 | Hvor langt den har falt, i blokker. |
| `yaw` | `f32` | 152 | Vannrett synsvinkel i grader. |
| `pitch` | `f32` | 156 | Loddrett synsvinkel i grader. |
| `head_yaw` | `f32` | 160 | Hodets yaw, i grader. |
| `eye_height` | `f32` | 164 | Hvor høyt øynene er over føttene. |
| `health` | `f32` | 168 | Helse, eller 0 for en entitet som ikke er levende. |
| `step_height` | `f32` | 172 | Hvor høyt den går opp, `maxUpStep`. |
| `age` | `i32` | 176 | Hvor mange tick den har levd, eller alderen til en item-entitet. |
| `id` | `i32` | 180 | Nettverks-ID-en. |
| `flags` | `u32` | 184 | Biter: 1 på bakken, 2 sniker, 4 sprinter, 8 brenner, 16 usynlig, 32 gløder, 64 levende, 128 en spiller, 256 død eller borte, 512 en item-entitet, 1024 i vann, 2048 en unge, 4096 uten tyngdekraft, 8192 den har ryttere, 16384 andre kolliderer med den, 32768 andre skyver den, 65536 en tilskuer, 131072 ild skader den ikke, 262144 stempler overser den (`PushReaction.IGNORE_ENTITY`, de skyver alle andre), 524288 den går gjennom blokker (`noPhysics`), 1048576 den glir, 2097152 øynene er i vann, 4194304 den er i lava, 8388608 en del av en enderdrage. En som sniker, demper også sprett. |
| `item` | `u32` | 188 | Itemet til en item-entitet, som kjøretids-ID, ellers 0. |
| `xo` | `f64` | 192 | X da den siste ticken dens begynte. |
| `yo` | `f64` | 200 | Y da den siste ticken dens begynte. |
| `zo` | `f64` | 208 | Z da den siste ticken dens begynte. |
| `leash_holder` | `u64` | 216 | Entiteten som holder båndet dens, eller 0. |
| `xxa` | `f32` | 224 | Hvordan den går mot venstre av seg selv, `xxa`: 0 for en som ikke gjør det, og for spillere, som klientene flytter. |
| `zza` | `f32` | 228 | Hvordan den går framover av seg selv, `zza`, som `xxa`. |
| `step_base` | `f32` | 232 | Grunnverdien for attributtet step height, som `live_entity_set` setter, eller `step_height` for en uten attributter. |
| `air` | `i32` | 236 | Luften den har igjen, i tick. |
| `no_action_time` | `i32` | 240 | Hvor mange tick en mob ikke har gjort noe, `getNoActionTime`. |
| `category` | `u32` | 244 | Mob-kategorien til typen: 0 monster, 1 dyr, 2 omgivelser, 3 axolotler, 4 vannskapning under jorden, 5 vannskapning, 6 omgivelser i vann, 7 diverse. Alle unntatt den første er vennlige. |

### LivePlayer

En spiller slik spilleren er nå. 112 byte, justert til 8 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `player` | `u64` | 0 | Spillerens handle. |
| `entity` | `u64` | 8 | Handlet til entiteten. |
| `connection` | `u64` | 16 | Handlet til tilkoblingen. |
| `world` | `u64` | 24 | Verdenen spilleren er i. |
| `x` | `f64` | 32 | X-koordinat. |
| `y` | `f64` | 40 | Y for føttene. |
| `z` | `f64` | 48 | Z-koordinat. |
| `eye_y` | `f64` | 56 | Y for øynene. |
| `block_reach` | `f64` | 64 | Hvor langt spilleren når blokker. |
| `entity_reach` | `f64` | 72 | Hvor langt spilleren når entiteter. |
| `yaw` | `f32` | 80 | Vannrett synsvinkel i grader. |
| `pitch` | `f32` | 84 | Loddrett synsvinkel i grader. |
| `game_mode` | `u32` | 88 | Spillerens `GameMode`. |
| `selected` | `u32` | 92 | Plassen i hotbaren som er i hånden, 0 til 8. |
| `flags` | `u32` | 96 | Biter: 1 sniker, 2 sprinter, 4 på bakken, 8 flyr, 16 får bygge, 32 bruker ikke opp det som plasseres, 64 kan ikke skades, 128 svømmer, 256 venstrehendt, 512 død, 1024 bruker et item, 2048 i vann. |
| `food` | `i32` | 100 | Mat, 0 til 20. |
| `levels` | `i32` | 104 | Erfaringsnivåer. |
| `using_ticks` | `i32` | 108 | Hvor mange tick til spilleren bruker det hånden holder. |

### LiveAct

Det `live_act` gjør, hvor og av hvem. 104 byte, justert til 8 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `owner_most` | `u64` | 0 | Den mest signifikante halvdelen av UUID-en til spilleren det gjøres for, eller 0. |
| `owner_least` | `u64` | 8 | Den minst signifikante halvdelen av den. |
| `entity` | `u64` | 16 | Entiteten som brukes eller slås, eller 0. |
| `x` | `f64` | 24 | Hvor den som gjør det, står, X. |
| `y` | `f64` | 32 | Hvor den som gjør det, står, Y for føttene. |
| `z` | `f64` | 40 | Hvor den som gjør det, står, Z. |
| `hit_x` | `f64` | 48 | Hvor klikket treffer, X. |
| `hit_y` | `f64` | 56 | Hvor klikket treffer, Y. |
| `hit_z` | `f64` | 64 | Hvor klikket treffer, Z. |
| `yaw` | `f32` | 72 | Hvilken vei den som gjør det, ser, i grader. |
| `pitch` | `f32` | 76 | Hvor langt ned den som gjør det, ser, i grader. |
| `block_x` | `i32` | 80 | Blokkens X. |
| `block_y` | `i32` | 84 | Blokkens Y. |
| `block_z` | `i32` | 88 | Blokkens Z. |
| `kind` | `u32` | 92 | En `LiveActKind`. |
| `side` | `u32` | 96 | Siden av blokken: 0 ned, 1 opp, 2 nord, 3 sør, 4 vest, 5 øst. |
| `flags` | `u32` | 100 | Biter: 1 sniker, 2 som i creative mode. |

### LiveMenuCall

Inndataene til live-kallene `menu_click`, `menu_button` og `menu_close`. 24 byte, justert til 8 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `player` | `u64` | 0 | Spillerens handle. |
| `window` | `u32` | 8 | Vinduets nummer, fra `live_menu_open`. |
| `slot` | `i32` | 12 | Plassen som ble klikket på, eller -999 utenfor. Knappen for `menu_button`. |
| `button` | `i32` | 16 | Museknappen, plassen i hotbaren eller trinnet i en draing, slik klienten sender det. |
| `input` | `u32` | 20 | En `LiveMenuInput`. |

### LiveEntityCall

Begynnelsen på inndataene til live-kallene om én entitet. 32 byte, justert til 8 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | Entitetens handle. |
| `world` | `u64` | 8 | Verdenens handle. |
| `kind` | `u64` | 16 | Entitetstypens `registry_entry`-handle. |
| `source` | `u64` | 24 | Hvem som står bak, for `living_drops`, eller 0. |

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

### WorldState

Tiden, været og innstillingene i en innlastet verden. 48 byte, justert til 8 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `time` | `i64` | 0 | Hvor mange tick klokken har gått, 0 uten klokke. |
| `day` | `i64` | 8 | Antall dager i `time`, 0 der `day_length` er 0. |
| `dimension_type` | `u64` | 16 | `registry_entry`-handlet til dimensjonstypen. |
| `day_length` | `u32` | 24 | Antall tick i en dag på klokken, 24000 for vanillas klokke i Oververdenen, 0 for en klokke uten dager. |
| `moon_phase` | `u32` | 28 | 0 fullmåne, 1 minkende måne, 2 siste kvarter, 3 minkende månesigd, 4 nymåne, 5 voksende månesigd, 6 første kvarter, 7 voksende måne. |
| `difficulty` | `u32` | 32 | 0 fredelig, 1 lett, 2 normal, 3 vanskelig. |
| `flags` | `u32` | 36 | Biter fra `WorldFlag`. |
| `reserved` | `u32[2]` | 40 | Null. |

### BlockInfo

Hvordan en blokktilstand er, likt uansett hvor den plasseres. 96 byte, justert til 8 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `block` | `u64` | 0 | Blokkens `registry_entry`-handle. |
| `block_entity` | `u64` | 8 | `registry_entry`-handlet til typen blokkentitet den har, 0 for en blokk uten. |
| `fluid` | `u64` | 16 | `registry_entry`-handlet til væsken i den, for eksempel vann i en vannfylt blokk, 0 for ingen. |
| `state` | `u32` | 24 | Kjøretids-ID-en til blokktilstanden det ble spurt om. |
| `default_state` | `u32` | 28 | Blokkens standardtilstand. |
| `flags` | `u32` | 32 | `BlockFlag`-biter. |
| `push` | `u32` | 36 | Verdien fra `PushReaction`. |
| `hardness` | `f32` | 40 | Hvor lang tid den tar å ødelegge: 1.5 for stein, 0 for en blokk som går i stykker med en gang, -1 for en som ikke kan ødelegges. |
| `blast_resistance` | `f32` | 44 | Hvor godt den tåler en eksplosjon, 6 for stein. |
| `light` | `u32` | 48 | Lyset den gir, 0 til 15. |
| `opacity` | `u32` | 52 | Lyset den tar fra det som passerer gjennom den, 0 til 15. |
| `fluid_amount` | `u32` | 56 | Hvor mye væske den inneholder: 0 for ingen, 8 for en kilde eller en fallende væske. |
| `ignite_odds` | `u32` | 60 | Hvor lett ild ved siden av sprer seg til den, 0 for aldri. 5 for planker, 60 for kort gress. |
| `burn_odds` | `u32` | 64 | Hvor lett ild ved siden av brenner den opp, 0 for aldri. 20 for planker. |
| `sturdy` | `u32` | 68 | Sidene som holder oppe en blokk som trenger en hel side, for eksempel en spak, en stige eller en veggfakkel, én bit hver: 1 ned, 2 opp, 4 nord, 8 sør, 16 vest, 32 øst. En stående fakkel eller en lykt trenger bare midten av en side, så den kan også stå på et gjerde, som ikke har noen av disse. |
| `item` | `u64` | 72 | `registry_entry`-handlet til gjenstanden som plasserer den, for eksempel en fakkel for en veggfakkel og hvetefrø for hvete, 0 for ingen, som med ild og vann. |
| `slipperiness` | `f32` | 80 | Hvor langt ting glir på den: 0.6 for de fleste blokker, 0.98 for is, 0.989 for blå is. |
| `map_color` | `u32` | 84 | Grunnfargen kart viser den i, 0 for ingen, 1 for gress og 12 for vann. Et kart lagrer dette ganger 4, pluss nyansen fra 0 til 3. |
| `reserved` | `u32[2]` | 88 | Null. |

### TaskInfo

En ventende oppgave fra programtillegget som kaller. 56 byte, justert til 8 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `task` | `u64` | 0 | Oppgavens handle. |
| `delay` | `u32` | 8 | Tikk til kjøring, 0 når tiden er inne. |
| `period` | `u32` | 12 | Tikk mellom kjøringer, 0 for én kjøring. |
| `callback` | `u32` | 16 | Nummeret til tilbakekallet. |
| `owner` | `u32` | 20 | Typen eier, en `TaskOwner`. |
| `uuid_most` | `u64` | 24 | Den mest signifikante halvdelen av UUID-en til spilleren eller entiteten, eller 0 for en annen eier. |
| `uuid_least` | `u64` | 32 | Den minst signifikante halvdelen av UUID-en til spilleren eller entiteten, eller 0 for en annen eier. |
| `world` | `u64` | 40 | Handlet til chunkens verden, eller 0 for en annen eier og for en verden som ikke er lastet. |
| `chunk_x` | `i32` | 48 | Chunkens X-koordinat, eller 0 for en annen eier. |
| `chunk_z` | `i32` | 52 | Chunkens Z-koordinat, eller 0 for en annen eier. |

### DataFolderStat

Det `data_folder_stat` fant. 24 byte, justert til 8 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `size` | `u64` | 0 | Filens størrelse i byte, 0 for en mappe. |
| `modified` | `i64` | 8 | Når den sist ble endret, i millisekunder siden 1970. |
| `kind` | `u32` | 16 | En `DataFolderKind`. |
| `reserved` | `u32` | 20 | Null. |

### GameEventInfo

Hvordan serveren varsler lyttere om en spillhendelse. 8 byte, justert til 4 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `range` | `i32` | 0 | Radiusen i blokker som serveren bruker for å finne seksjoner med lyttere. Hver lytter sjekker også sin egen rekkevidde. |
| `frequency` | `i32` | 4 | Vibrasjonsfrekvensen fra 1 til 15, eller 0 for en hendelse uten vibrasjonsfrekvens. |

### LiveRaider

En angripers deltakelse i raid i sin verden. 32 byte, justert til 8 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | Handlet til verdenen der raidets ID gjelder. |
| `raid` | `i32` | 8 | Raidets ID. Sjekk `raid_status` først, siden null også kan være en ID. |
| `wave` | `i32` | 12 | Bølgen angriperen ble med i, eller null utenfor et raid. |
| `raid_status` | `u32` | 16 | En `LiveRaidStatus`. Er `none` hvis ingen raid regner med denne angriperen. |
| `leader` | `u32` | 20 | 1 hvis angriperen leder denne bølgen. En patruljeleder trenger ikke lede en bølge. |
| `active` | `u32` | 24 | 1 hvis raidet er i gang. Verdien er 1 en stund etter at raidet er over, og 0 mens sentrum av raidet ikke er lastet inn. |
| `can_join` | `u32` | 28 | 1 hvis skapningen kan rekrutteres. Helse, tid uten aktivitet og posisjon spiller også inn. |

### BlockConditions

Tilstand, biom og klima for én innlastet blokk. 24 byte, justert til 8 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `biome` | `u64` | 0 | Handlet til registeroppføringen for biomet som er fastsatt akkurat ved denne blokken. |
| `temperature` | `f32` | 8 | Temperaturen etter biomets justering og høydejusteringen ut fra havnivået i denne verdenen. |
| `downfall` | `f32` | 12 | Nedbørsverdien for samme biom, uavhengig av været nå. |
| `state` | `u32` | 16 | Blokktilstandens ID ved kjøring. |
| `suffocating` | `u32` | 20 | 1 hvis blokken fører til kvelning her, ellers 0. En shulkerboks må ha lukket lokk. |

### LiveRayHit

Ett treff på en blokk eller en væske langs linjen. 48 byte, justert til 8 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `x` | `f64` | 0 | X-koordinaten til treffpunktet. |
| `y` | `f64` | 8 | Y-koordinaten til treffpunktet. |
| `z` | `f64` | 16 | Z-koordinaten til treffpunktet. |
| `block_x` | `i32` | 24 | X-koordinaten til cellen. |
| `block_y` | `i32` | 28 | Y-koordinaten til cellen. |
| `block_z` | `i32` | 32 | Z-koordinaten til cellen. |
| `side` | `u32` | 36 | Siden den møtte (0 ned, 1 opp, 2 nord, 3 sør, 4 vest, 5 øst). |
| `fluid` | `u32` | 40 | 1 for en væske, 0 for en blokk. |
| `inside` | `u32` | 44 | 1 hvis punktet en tusendel langs den opprinnelige linjen ligger inne i formen, ellers 0. Ved 1 er dette punktet treffpunktet som returneres. |

### WorldVoid

Skade fra tomrommet for levende skapninger i en innlastet verden. 16 byte, justert til 8 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `offset` | `f64` | 0 | Høyde i forhold til nedre byggegrense. Negative verdier legger skadeterskelen under denne grensen. Standardverdien er -64. Skaden gjelder bare under terskelen. |
| `amount` | `f32` | 8 | Skade per treff før vanlige skaderegler. Null hopper over treffet. |
| `enabled` | `u32` | 12 | 1 hvis regelen er på, ellers 0. |

### SoundOptions

Valgfrie innstillinger for lydvariant, koding og rekkevidde. Sett ubrukte felt til null. 16 byte, justert til 8 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `seed` | `i64` | 0 | Med bit 1 brukes dette frøet, også null, uten å trekke et tilfeldig tall fra verdenen. |
| `range` | `f32` | 8 | Med bit 4 en endelig, ikke-negativ radius i blokker. Krever bit 2. |
| `flags` | `u32` | 12 | Biter fra `SoundFlag`: 1 for frø, 2 for å sende hele definisjonen selv for en kjent ID og 4 for fast rekkevidde. Andre biter er ugyldige. |

### LiveProjectile

Prosjektilets nåværende tilstand. Ubrukte felt er null. Verdier med fortegn leses slik de er lagret, også uvanlige tellerverdier. 48 byte, justert til 8 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `owner_most` | `u64` | 0 | De øverste 64 bitene i eierens UUID. `flags & 1` viser at det finnes en eier selv om alle bitene i UUID-en er null. |
| `owner_least` | `u64` | 8 | De nederste 64 bitene i eierens UUID. |
| `base_damage` | `f64` | 16 | Grunnskade for vanlige piler og spektralpiler. |
| `grounded_ticks` | `i32` | 24 | Teller for når fastsittende piler og treforker forsvinner. Den kan nullstilles og måler ikke alderen. |
| `glow_ticks` | `i32` | 28 | Hvor mange ticks en spektralpil får målet til å gløde. |
| `family` | `u32` | 32 | 1 pil, 2 spektralpil, 3 trefork, 4 kastet gjenstand (også fiskekroker og raketter), 5 ildkule (også prosjektiler fra shulkere). Senere versjoner kan legge til familier. |
| `flags` | `u32` | 36 | 1 har eier, 2 har forlatt eieren, 4 avfyrt, 8 sitter fast (piler og treforker), 16 kritisk (bare piler). |
| `pickup` | `i32` | 40 | Opphenting av piler og treforker. 0 aldri, 1 tillatt, 2 bare i kreativ modus. |
| `pierce` | `i32` | 44 | Gjennomtrengningsnivå for vanlige piler og spektralpiler. |

### LiveArrowEdit

Valgte endringer på en vanlig pil eller spektralpil. Verdier som ikke er valgt, ignoreres. 32 byte, justert til 8 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `base_damage` | `f64` | 0 | Endelig verdi fra og med 0 til og med 2147483647. |
| `fields` | `u32` | 8 | Kombiner 1 opphenting, 2 kritisk, 4 gjennomtrengning, 8 grunnskade og 16 glødetid. Velg minst ett felt og ingen andre biter. |
| `pickup` | `i32` | 12 | 0 aldri, 1 tillatt, 2 bare i kreativ modus. |
| `critical` | `u32` | 16 | 0 av, 1 på. |
| `pierce` | `i32` | 20 | Gjennomtrengningsnivå fra 0 til 127. |
| `glow_ticks` | `i32` | 24 | Varighet på minst 0 ticks, bare for spektralpiler. |
| `reserved` | `u32` | 28 | Må være null selv når andre felt ignoreres. |

### LiveConversion

Én type omdanning hos en levende skapning. En aktiv nedtelling kan ha null tikk igjen. 32 byte, justert til 8 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `player_most` | `u64` | 0 | Øvre halvdel av UUID-en til spilleren som kurerer landsbyboeren, eller null. |
| `player_least` | `u64` | 8 | Nedre halvdel av UUID-en til spilleren som kurerer landsbyboeren, eller null. |
| `elapsed` | `i32` | 16 | Antall tikk utsatt for vann, puddersnø eller zombifisering. Ved kurering er verdien null. Etter nullstilling kan den være -1. |
| `remaining` | `i32` | 20 | Antall tikk igjen av nedtellingen, eller -1 ved inaktiv nedtelling eller zombifisering. |
| `flags` | `u32` | 24 | Bitene 1 pågår, 2 immun mot zombifisering, 4 KI slått av, 8 spiller registrert for kuren, 16 utsatt. Ved zombifisering betyr pågår at skapningen oppfyller vilkårene her og nå. |
| `reserved` | `u32` | 28 | Null. |

### LiveConversionEdit

Endrer valgte felt for én type omdanning. De øvrige feltene må være null. 24 byte, justert til 8 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `player_most` | `u64` | 0 | Øvre halvdel av UUID-en til spilleren som kurerer landsbyboeren. |
| `player_least` | `u64` | 8 | Nedre halvdel av UUID-en til spilleren som kurerer landsbyboeren. |
| `ticks` | `i32` | 16 | Antall tikk i nedtellingen, -1 for å stoppe den og nullstille eksponeringen, eller 0 til 300 tikk som har gått ved zombifisering. |
| `fields` | `u32` | 20 | Bitene 1 angi tikk, 2 sett eller fjern spilleren for kuren, 4 spiller registrert, 8 angi immunitet, 16 immun, 32 start kuren uten lyd. Spilleren er bare registrert mens kuren telles ned. |

### LiveMobTimer

Én tidtaker for en skapning. Hva tikkene måler, avhenger av typen tidtaker. 8 byte, justert til 4 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `ticks` | `i32` | 0 | Tikk igjen av levetiden til en vex, tikk en endermite har levd eller ventetiden før en allay kan lage en kopi av seg selv. |
| `flags` | `u32` | 4 | Bitene 1 tidtaker finnes, 2 varig lagring kreves, 4 allay kan lage en kopi, 8 KI av. En vex uten tidsgrense oppgir null tikk og har bit 1 av. |

### LiveCreeperFuse

Lunta til en creeper før neste tikk. 24 byte, justert til 4 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `elapsed` | `i32` | 0 | Antall tikk creeperen har blåst seg opp. Et fall kan gi en negativ verdi når lunta er kort. |
| `duration` | `i32` | 4 | Antall tikk som utløser eksplosjonen. |
| `radius` | `i32` | 8 | Grunnradius for eksplosjonen før ladningen dobler den. |
| `direction` | `i32` | 12 | Om creeperen blåser seg opp eller krymper. |
| `flags` | `u32` | 16 | Bitene 1 tent, 2 ladet, 4 KI av. |
| `reserved` | `u32` | 20 | Null. |

### LiveCreeperEdit

Endrer lunta til en creeper på stedet. Utelatte felt må være null. 16 byte, justert til 4 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `elapsed` | `i32` | 0 | Medgåtte tikk fra null til og med den nye varigheten. |
| `duration` | `i32` | 4 | Luntas varighet fra 1 til 32767 tikk. |
| `radius` | `i32` | 8 | Grunnradius fra 0 til 64. |
| `fields` | `u32` | 12 | Bitene 1 angi medgått tid, 2 angi varighet, 4 angi radius, 8 angi tenning, 16 tent, 32 angi ladning, 64 ladet. Når du slukker lunta, begynner creeperen å krympe. |

### LiveBeeTimers

Tellere og flagg for en bie før neste tikk. 24 byte, justert til 4 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `without_nectar` | `i32` | 0 | Tikk uten nektar siden pollinering. |
| `hive_delay` | `i32` | 4 | Tikk til bien får gå inn i en kube. |
| `crops` | `i32` | 8 | Antall planter bien har fått til å vokse siden pollinering. |
| `since_sting` | `i32` | 12 | Tikk siden bien stakk. |
| `anger_ticks` | `i32` | 16 | Tikk igjen av sinnet, høyst 2147483647. |
| `flags` | `u32` | 20 | Bitene 1 har nektar, 2 har stukket, 4 ruller, 8 pollinerer, 16 KI av. |

### LiveBeeEdit

Endrer biens tellere og flagg samlet. Felt som ikke er valgt, må være null. 24 byte, justert til 4 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `without_nectar` | `i32` | 0 | Tikk uten nektar, minst null. Bruk null hvis bien skal ha nektar. |
| `hive_delay` | `i32` | 4 | Ventetid før bien går inn i en kube, minst null. |
| `crops` | `i32` | 8 | Antall planter, minst null. |
| `since_sting` | `i32` | 12 | Tikk siden stikket, fra 0 til 1200. |
| `anger_ticks` | `i32` | 16 | Tikk med sinne, minst null. Null avslutter sinnet, og en bie med KI gir opp målet ved neste tikk. |
| `fields` | `u32` | 20 | Bitene 1 angi tikk uten nektar, 2 angi ventetid ved kuben, 4 angi antall planter, 8 angi tikk siden stikket, 16 angi sinne, 32 angi nektar, 64 har nektar, 128 angi om bien har stukket, 256 har stukket. |

### LiveRaid

Et raid i en verden. 64 byte, justert til 8 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `ticks` | `i64` | 0 | Hvor mange tick det har pågått. |
| `id` | `i32` | 8 | ID-en i verdenen sin. Den kan være null. |
| `raid_status` | `u32` | 12 | En `LiveRaidStatus`. |
| `x` | `i32` | 16 | X for sentrum. |
| `y` | `i32` | 20 | Y for sentrum. |
| `z` | `i32` | 24 | Z for sentrum. |
| `omen` | `i32` | 28 | Omen-nivået, 0 til 5. |
| `waves` | `i32` | 32 | Hvor mange bølger det har før bonusbølgen. |
| `spawned` | `i32` | 36 | Hvor mange bølger som har kommet, bonusbølgen medregnet. |
| `raiders` | `i32` | 40 | Hvor mange angripere som er med. |
| `heroes` | `i32` | 44 | Hvor mange spillere `live_raid_heroes` gir. |
| `health` | `f32` | 48 | Helsen til de innlastede angriperne til sammen. |
| `started` | `u32` | 52 | 1 når det har begynt å sende bølger. |
| `active` | `u32` | 56 | 1 så lenge sentrum er lastet inn. |
| `bonus` | `u32` | 60 | 1 hvis det har en bonusbølge. |

### BlockSignals

Redstone-signalene ved en blokk. Hvert felt har 4 biter per side, 0 til 15: ned i de 4 laveste, deretter opp, nord, sør, vest og øst. 16 byte, justert til 4 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `received` | `u32` | 0 | Hva blokken på hver side gir denne. |
| `direct` | `u32` | 4 | Hva blokken på hver side driver denne direkte med, slik en forsterker gjør med blokken foran seg. |
| `given` | `u32` | 8 | Hva denne blokken gir blokken på hver side. |
| `dust` | `u32` | 12 | Styrken til redstonepulveret på hver side, 0 for alle andre blokker. |

### ServerPlaySettings

Spillinnstillinger på serveren. Bryterne har verdien 1 for på og 0 for av. 88 byte, justert til 4 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `view_distance` | `i32` | 0 | Angitt synsavstand i chunks. |
| `active_view_distance` | `i32` | 4 | Synsavstanden serveren bruker, inkludert en eventuell påtvunget radius. |
| `simulation_distance` | `i32` | 8 | Simuleringsavstand i chunks. |
| `idle_minutes` | `i32` | 12 | Tidsavbrudd ved inaktivitet i minutter. |
| `pause_seconds` | `i32` | 16 | Sekunder før en tom server settes på pause. |
| `spawn_radius` | `i32` | 20 | Radius for beskyttelse av startpunktet i blokker. |
| `max_world_size` | `i32` | 24 | Verdensgrensens absolutte grense i blokker. |
| `max_chained_updates` | `i32` | 28 | Grense for sammenhengende oppdateringer av naboblokker. |
| `entity_range_percent` | `i32` | 32 | Rekkevidde for sending av entiteter i prosent. |
| `game_mode` | `i32` | 36 | Gjeldende standard spillmodus (`GameMode`). |
| `difficulty` | `i32` | 40 | Vanskelighetsgrad fra 0 (fredelig) til 3 (vanskelig). |
| `allow_flight` | `u32` | 44 | Tillat flyging. |
| `force_game_mode` | `u32` | 48 | Tving spillere til å bruke standard spillmodus når de blir med. |
| `hardcore` | `u32` | 52 | Hardcore-modus. |
| `generate_structures` | `u32` | 56 | Generer strukturer. |
| `hide_online_players` | `u32` | 60 | Skjul påloggede spillere i statussvar. |
| `accept_transfers` | `u32` | 64 | Godta overføringer. |
| `use_allowlist` | `u32` | 68 | Bruk listen over tillatte spillere. |
| `enforce_allowlist` | `u32` | 72 | Kontroller spillerne på nytt når listen over tillatte spillere endres. |
| `secure_profiles` | `u32` | 76 | Angitt verdi for `enforce-secure-profile`. |
| `status_replies` | `u32` | 80 | Svar på statusforespørsler. |
| `log_ips` | `u32` | 84 | Loggfør nettverksadresser. |

### LoadedChunkCounts

Samlet oversikt over helt innlastede chunker i én verden. 20 byte, justert til 4 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `chunks` | `u32` | 0 | Antall helt innlastede chunker. |
| `block_entities` | `u32` | 4 | Antall ulike posisjoner med blokkentiteter, også de som venter på innlasting. |
| `pending` | `u32` | 8 | Hvor mange av disse posisjonene som fortsatt venter på innlasting. |
| `tickers` | `u32` | 12 | Hvor mange som har en tilknyttet tickfunksjon. |
| `eligible` | `u32` | 16 | Hvor mange tilknyttede tickfunksjoner som består kontrollene for chunk, verdensgrense og karantene. En tickfunksjon kan fortsatt være i hvilemodus. |

### MiningPreview

Hvordan gjenstanden i hånden bryter en blokk. Sjekker ikke tillatelse, rekkevidde eller bytte. 32 byte, justert til 4 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `state` | `u32` | 0 | Blokktilstanden som ble brukt i beregningen. |
| `base_speed` | `f32` | 4 | Hastigheten fra verktøyreglene før spillerens modifikatorer brukes. |
| `speed` | `f32` | 8 | Hastigheten når det er tatt hensyn til attributter, effekter, om spilleren er i vann og om spilleren står på bakken. |
| `progress` | `f32` | 12 | Hvor mye av blokken som brytes på ett tikk i overlevelsesmodus, fra null til én. Null for blokker som ikke kan knuses. |
| `damage_per_block` | `i32` | 16 | Slitasjen angitt i verktøykomponenten, eller -1 uten komponenten. |
| `needs_tool` | `u32` | 20 | Én hvis blokken krever riktig verktøy for å slippe gjenstander. |
| `correct_for_drops` | `u32` | 24 | Én hvis den første treffende regelen som avgjør om verktøyet er riktig, tillater at blokken slipper gjenstander. |
| `creative` | `u32` | 28 | Én hvis verktøykomponenten tillater at blokker brytes i kreativ modus. |

### LivingRecovery

Piler, brodder og beskyttelse mot gjentatte treff på en levende entitet. Tidene telles ned i entitetens egne tikk. 24 byte, justert til 4 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `arrows` | `i32` | 0 | Antall piler som sitter i kroppen. |
| `arrow_ticks` | `i32` | 4 | Antall tikk til en pil faller ut. Null starter en ny nedtelling hvis det sitter piler i kroppen. |
| `stingers` | `i32` | 8 | Antall biebrodder som sitter i kroppen. |
| `stinger_ticks` | `i32` | 12 | Antall tikk til en brodd faller ut. Null starter en ny nedtelling hvis det sitter brodder i kroppen. |
| `damage_cooldown` | `i32` | 16 | Gjenværende nedkjølingstid for skade i tikk. |
| `last_hurt` | `f32` | 20 | Skadeterskelen ved gjentatte treff. Den kan avvike fra helsen som gikk tapt. |

### RecoveryPatch

Endringer i restitusjonen til en levende entitet. Alle endringene brukes samtidig. La verdier som ikke er valgt, stå på null. 28 byte, justert til 4 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `fields` | `u32` | 0 | Sett bitene 1 for piler, 2 for nedtelling for piler, 4 for brodder, 8 for nedtelling for brodder, 16 for nedkjølingstid for skade og 32 for terskelen ved gjentatte treff. Velg minst ett felt. |
| `arrows` | `i32` | 4 | Nytt antall piler, fra 0 til 30. Endrer du bare antallet, beholdes nedtellingen. |
| `arrow_ticks` | `i32` | 8 | Ny nedtelling for piler i tikk, null eller mer. |
| `stingers` | `i32` | 12 | Nytt antall brodder, fra 0 til 30. Endrer du bare antallet, beholdes nedtellingen. |
| `stinger_ticks` | `i32` | 16 | Ny nedtelling for brodder i tikk, null eller mer. |
| `damage_cooldown` | `i32` | 20 | Ny nedkjølingstid for skade i tikk, null eller mer. |
| `last_hurt` | `f32` | 24 | Den nye terskelen, et endelig tall som ikke er negativt. |

### HitSource

Reglene og posisjonen til skadekilden for treffet som utløste hendelsen. 32 byte, justert til 8 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `x` | `f64` | 0 | X-koordinaten, eller null hvis kildens posisjon ikke er synlig. |
| `y` | `f64` | 8 | Y-koordinaten, eller null hvis kildens posisjon ikke er synlig. |
| `z` | `f64` | 16 | Z-koordinaten, eller null hvis kildens posisjon ikke er synlig. |
| `flags` | `u32` | 24 | De ti laveste bitene følger `DamageSource`. Bit 1024 angir en eksplisitt posisjon. Bit 2048 betyr at entiteten som traff direkte, er en annen enn den som forårsaket skaden. |
| `exhaustion` | `f32` | 28 | Sultutmattelsen for skadetypen før spillerreglene brukes. |

### FishingHook

En fiskekrok slik den er nå. Tellerne er i tick og oppgis slik kroken har dem, så en som ikke går, kan være null eller negativ. 88 byte, justert til 8 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `owner_most` | `u64` | 0 | De høye 64 bitene av fiskerens UUID, som blir værende mens fiskeren er borte. `flags & 1` viser at den finnes, også når den bare er nuller. |
| `owner_least` | `u64` | 8 | De lave 64 bitene av fiskerens UUID. |
| `caught` | `u64` | 16 | Handlet til entiteten på kroken, eller 0. Når `flags & 2` er satt, betyr 0 at den er i en annen region eller borte. Det som er borte, slipper kroken i neste tick. |
| `state` | `u32` | 24 | Hva kroken gjør, en `FishingHookState`. |
| `timer` | `u32` | 28 | Nedtellingen som går, en `FishingHookTimer`. |
| `wait` | `i32` | 32 | Antall tick til en fisk begynner å nærme seg. |
| `approach` | `i32` | 36 | Antall tick til fisken som nærmer seg, biter. |
| `bite` | `i32` | 40 | Antall tick til fisken slipper taket. |
| `out_of_water` | `i32` | 44 | Antall tick den flytende kroken nylig har vært ute av vannet, opptil 10. Hver tick tilbake i vannet trekker fra én. |
| `luck` | `i32` | 48 | Stangas hellbonus da den ble kastet ut. |
| `lure` | `i32` | 52 | Antall tick stanga trekker fra hver ventetid, slik den var da den ble kastet ut. |
| `fish_angle` | `f32` | 56 | Hvor en fisk som nærmer seg, er, i grader som kan passere 360 begge veier. Den er `approach / 10` blokker fra kroken, ganger sinus langs X og cosinus langs Z. |
| `flags` | `u32` | 60 | Bitene 1 fiskerens UUID finnes, 2 en entitet på kroken, 4 et bitt, slik klientene ser det, 8 åpent vann, 16 Agn korter ned ventetider, 32 regn gjør en fisk raskere, 64 et tak gjør den tregere. Spillet sjekker vannet bare mens en fisk nærmer seg eller biter. Når det mislykkes, er bit 8 av til den fisken er borte. |
| `wait_min` | `i32` | 64 | Den korteste mulige neste ventetiden, i tick før `lure` trekkes fra. Spillets egen verdi er 100. |
| `wait_max` | `i32` | 68 | Den lengste mulige neste ventetiden. Spillets egen verdi er 600. |
| `approach_min` | `i32` | 72 | Den korteste mulige neste tilnærmingen, i tick. Spillets egen verdi er 20. |
| `approach_max` | `i32` | 76 | Den lengste mulige neste tilnærmingen. Spillets egen verdi er 80. |
| `angle_min` | `f32` | 80 | Den første vinkelen neste fisk kan starte fra, i grader som i `fish_angle`. Spillets egen verdi er 0. |
| `angle_max` | `f32` | 84 | Den siste vinkelen neste fisk kan starte fra. Spillets egen verdi er 360. |

### LiveHookEdit

Velger hva et kast trekker senere ventetider og tilnærminger fra. Felt som ikke er valgt, må være null. 28 byte, justert til 4 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `wait_min` | `i32` | 0 | Den korteste ventetiden i tick før Agn, minst 1. |
| `wait_max` | `i32` | 4 | Den lengste ventetiden, minst `wait_min`. Hvis Agn korter ned ventetider, må den være mer enn stangas `lure`. |
| `approach_min` | `i32` | 8 | Den korteste tilnærmingen i tick, minst 1. |
| `approach_max` | `i32` | 12 | Den lengste tilnærmingen, fra `approach_min` til 80. |
| `angle_min` | `f32` | 16 | Den første vinkelen en fisk kan starte fra, i grader, minst -360. 0 er sør, og 90 er øst. |
| `angle_max` | `f32` | 20 | Den siste vinkelen en fisk kan starte fra, fra `angle_min` til 360. |
| `fields` | `u32` | 24 | Bitene 1 angi ventetidene, 2 angi tilnærmingene, 4 angi vinklene, 8 angi Agn, 16 Agn korter ned ventetider, 32 angi regn, 64 regn gjør en fisk raskere, 128 angi himmelen, 256 et tak gjør en fisk tregere. |

### PlayerCounters

Det serveren teller for en spiller. 40 byte, justert til 8 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `idle_ms` | `i64` | 0 | Millisekunder siden spilleren sist gjorde noe, slik `player-idle-timeout` teller dem. |
| `attack_ticks` | `i32` | 8 | Ticks siden angrepsstyrken sist begynte på nytt. |
| `attack_period` | `f32` | 12 | Ticks til et fullt angrep med spillerens angrepsfart. Uendelig ved fart 0. |
| `experience_cooldown` | `i32` | 16 | Ticks til spilleren kan ta en ny erfaringskule. En negativ verdi hindrer spilleren i å plukke opp kuler til den endres. Den blir 0 igjen ved respawn, ved pålogging og etter en hot restart. |
| `exhaustion` | `f32` | 20 | Utmattelse fra sult. Over 4 trekker neste tick fra 4 og bruker ett metningspoeng, eller ett matpoeng når metningen er brukt opp. |
| `food_timer` | `i32` | 24 | Ticks talt mot neste gang mat helbreder eller sult skader spilleren. Bare lesing. |
| `warning_level` | `i32` | 28 | Advarsler fra sculkskrikere, fra 0 til 4. |
| `since_warning` | `i32` | 32 | Ticks siden siste advarsel. Ved 12000 går nivået ned med 1, og tellingen begynner på nytt. |
| `warning_cooldown` | `i32` | 36 | Ticks til en sculkskriker kan advare spilleren igjen. |

### PlayerCountersEdit

Endrer flere av spillerens tellere samtidig. Felt som ikke er valgt, må være null. 24 byte, justert til 4 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `experience_cooldown` | `i32` | 0 | Ticks til spilleren kan ta en ny erfaringskule. En negativ verdi hindrer spilleren i å plukke opp kuler til den endres. Den blir 0 igjen ved respawn, ved pålogging og etter en hot restart. |
| `exhaustion` | `f32` | 4 | Utmattelse fra sult, fra 0 til 40. |
| `warning_level` | `i32` | 8 | Advarsler fra sculkskrikere, fra 0 til 4. |
| `since_warning` | `i32` | 12 | Ticks siden siste advarsel, 0 eller mer. |
| `warning_cooldown` | `i32` | 16 | Ticks til en sculkskriker kan advare spilleren igjen, 0 eller mer. |
| `fields` | `u32` | 20 | Bit 1 begynner angrepet på nytt, 2 regner spilleren som aktiv nå, 4 setter ventetiden for erfaring, 8 setter utmattelsen, 16 setter advarselsnivået, 32 setter ticks siden advarselen, 64 setter ventetiden for advarsler, 128 advarer til slutt slik en sculkskriker gjør, unntatt i ventetiden. |

### FoodRates

Hvor ofte mat helbreder en spiller og sult skader spilleren, i ticks. 12 byte, justert til 4 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `saturated_heal_period` | `i32` | 0 | Ticks mellom helbredelser ved 20 mat så lenge det er metning igjen. Minst 1, normalt 10. |
| `heal_period` | `i32` | 4 | Ticks mellom andre helbredelser, som krever 18 mat eller mer. Minst 1, normalt 80. |
| `starve_period` | `i32` | 8 | Ticks mellom skader ved 0 mat. Minst 1, normalt 80. En skade mindre enn 10 ticks etter den forrige gjør ingenting. |

### MobNavigation

Hvordan en mob finner og følger rutene sine. 24 byte, justert til 8 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `flags` | `u32` | 0 | Bitflaggene er 1 kan flyte, 2 kan åpne dører, 4 kan gå gjennom åpne dører og 8 er på en rute. |
| `way` | `u32` | 4 | Hvordan den tar seg fram: 0 går, 1 går og klatrer, 2 går og svømmer, 3 flyr, 4 svømmer. |
| `most_nodes` | `i32` | 8 | Det høyeste antallet noder ett søk besøker. |
| `length` | `f32` | 12 | Hvor langt en rute kan gå, i blokker. |
| `speed` | `f64` | 16 | Fartsfaktoren den sist fulgte en rute med. 1 er vanlig gangfart. |

### MobBehavior

Hvordan en mob oppfører seg på egen hånd. 16 byte, justert til 4 byte.

| Felt | Type | Forskyvning | Betydning |
| --- | --- | --- | --- |
| `flags` | `u32` | 0 | Bitflaggene er 1 handler på egen hånd, med mindre den har `NoAI`, 2 er i dagslys som ville tent på den hvis den kunne brenne, og 4 forsvinner på fredelig. |
| `peaceful` | `u32` | 4 | Hva en plugin har valgt for den på fredelig: 0 ingenting, så typen bestemmer, 1 den forsvinner, 2 den blir. |
| `head_turn` | `f32` | 8 | Hvor mange grader hodet vender seg per tick når den ser på noe. |
| `head_tilt` | `f32` | 12 | Hvor mange grader den ser opp eller ned på det meste. |
