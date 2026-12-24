---
title: Typer
description: Enum-typerna i calcite_v1 och layouterna för dess bulkposter.
---

# Typer

Genererad av tools/gen_plugin_abi.calx från plugins/api/v1/calcite_v1.toml. Redigera inte.

## Enum-typer {#enums}

Enum-typer går över ABI:t som `u32`. En flagg-enum är en bitmängd av sina värden.

### LogLevel

Hur allvarlig en loggrad är.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `trace` | 0 | Detaljer för att spåra ett problem. |
| `debug` | 1 | Detaljer för felsökning. |
| `info` | 2 | Normal drift. |
| `warn` | 3 | Något som operatören bör titta på. |
| `error` | 4 | Något misslyckades. |

### GameMode

En spelares spelläge.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `survival` | 0 | Överlevnad. |
| `creative` | 1 | Kreativt. |
| `adventure` | 2 | Äventyr. |
| `spectator` | 3 | Åskådare. |

### Registry

Registren som ett id med namnrymd slås upp i eller registreras i.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `block` | 0 | Block. |
| `item` | 1 | Föremål. |
| `entity_type` | 2 | Entitetstyper. |
| `block_entity_type` | 3 | Typer av blockentiteter. |
| `fluid` | 4 | Vätskor. |
| `biome` | 5 | Biomer. |
| `dimension_type` | 6 | Dimensionstyper. |
| `sound_event` | 7 | Ljudhändelser. |
| `particle_type` | 8 | Partikeltyper. |
| `mob_effect` | 9 | Effekter. |
| `enchantment` | 10 | Förtrollningar. |
| `data_component_type` | 11 | Typer av datakomponenter, med deras codecs för tråden och NBT. |
| `menu` | 12 | Menytyper (skärmtyper). |
| `recipe_type` | 13 | Recepttyper. |
| `recipe_serializer` | 14 | Receptserialiserare. |
| `command_argument_type` | 15 | Typer av kommandoargument. |
| `damage_type` | 16 | Skadetyper. |
| `potion` | 17 | Brygder. |
| `attribute` | 18 | Entitetsattribut. |
| `game_event` | 19 | Spelhändelser, som sculkvibrationer. |
| `density_function` | 20 | Densitetsfunktioner för världsgenerering. |
| `structure` | 21 | Strukturer för världsgenerering. |
| `loot_table` | 22 | Loot-tabeller. |
| `dimension` | 23 | Dimensioner (level stems). |
| `villager_profession` | 24 | Bybornas yrken. |

### Heightmap

Vanillas typer av höjdkartor.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `world_surface_wg` | 0 | Det högsta blocket som inte är luft, under genereringen. |
| `world_surface` | 1 | Det högsta blocket som inte är luft. |
| `ocean_floor_wg` | 2 | Det högsta block som blockerar rörelse, under genereringen. |
| `ocean_floor` | 3 | Det högsta block som blockerar rörelse. |
| `motion_blocking` | 4 | Det högsta block som blockerar rörelse eller håller en vätska. |
| `motion_blocking_no_leaves` | 5 | Som `motion_blocking`, utan löv. |

### ChunkLayer

Vad `chunk_layer` läser av en chunk.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `biomes` | 0 | Biomen. |
| `sky_light` | 1 | Ljuset från himlen. |
| `block_light` | 2 | Ljuset från block. |
| `blocks` | 3 | Blocken. |

### BlockMirror

Åt vilket håll ett blockurval speglas innan det vrids.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `none` | 0 | Lämna urvalet som det är. |
| `left_right` | 1 | Vänd Z, så att norr och söder byter plats. |
| `front_back` | 2 | Vänd X, så att öster och väster byter plats. |

### BlockRotation

Vridningen kring Y-axeln, sedd uppifrån.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `none` | 0 | Ingen vridning. |
| `clockwise_90` | 1 | Vrid 90° medurs, från norr till öster. |
| `clockwise_180` | 2 | Vrid 180°. |
| `counterclockwise_90` | 3 | Vrid 90° moturs, från norr till väster. |

### BlockUpdate

Hur en blockändring tillämpas, som vanillas flaggor till `setBlock`. Det vanliga värdet är `neighbors` plus `clients`. En bitmängd.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `neighbors` | 1 | Uppdatera angränsande block. |
| `clients` | 2 | Skicka ändringen till klienterna. |
| `invisible` | 4 | Rita inte om hos klienterna. |
| `immediate` | 8 | Rita om hos klienterna direkt. |
| `known_shape` | 16 | Hoppa över formuppdateringar för grannar. |
| `suppress_drops` | 32 | Släpp ingenting från ett block som ersätts. |
| `move_by_piston` | 64 | Blocket flyttas av en kolv. |
| `skip_shape_update_on_wire` | 128 | Hoppa över redstonetrådens formuppdateringar runt blocket. |
| `skip_block_entity_sideeffects` | 256 | Blockentiteten som tas bort gör ingenting när den försvinner: en behållare släpper inte det den innehåller. |
| `skip_on_place` | 512 | Kör inte det nya blockets `onPlace`. |

### Priority

När en hanterare körs bland andra för samma händelse eller paket. Inom en prioritet körs beroenden först, och sedan pluginer i id-ordning.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `early` | 0 | Först. Kan ändra och avbryta utfallet. |
| `normal` | 1 | Standard. Kan ändra och avbryta utfallet. |
| `late` | 2 | Efter `normal`. Kan ändra och avbryta utfallet. |
| `observe` | 3 | Sist, och ser det slutliga utfallet. Kan inte ändra det. |

### CommandAnswer

Vad ett anrop till en plugins kommando returnerar när det inte misslyckades.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `done` | 0 | Det kördes, vilket varje annat värde från noll och uppåt också säger. |
| `unknown` | 1313820229 | Kommandot finns inte för den som gav det, och servern svarar som för ett okänt kommando. Det är ett tal som ingen returnerar av misstag. |
| `threw` | 1414025815 | Ett undantag kom ut ur det. Den som gav det yttersta kommandot som körs får veta att det misslyckades, med det anropet gav ut som orsak, och det som fortfarande väntar i kön släpps, som när ett av spelets egna kommandon kastar ett undantag. |

### PermissionDefault

Vem som har en behörighetsnod när ingen behörighetsleverantör säger något annat.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `everyone` | 0 | Varje spelare. |
| `op_level_1` | 1 | Operatörer på nivå 1 och uppåt. |
| `op_level_2` | 2 | Operatörer på nivå 2 och uppåt. |
| `op_level_3` | 3 | Operatörer på nivå 3 och uppåt. |
| `op_level_4` | 4 | Operatörer på nivå 4. |
| `nobody` | 5 | Ingen, tills den tilldelas. |
| `not_op` | 6 | Alla spelare som inte är operatörer. |

### DataOwner

Vad en sparad post tillhör och flyttar med (D36).

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `global` | 0 | Pluginens globala instans. Nyckeln är 0. |
| `player` | 1 | En spelare, efter spelarhandtag, sparad efter UUID. |
| `entity` | 2 | En entitet, efter entitetshandtag, sparad efter UUID. En spelares entitet är spelaren. Dess sparade poster tas bort när den dödas, despawnar eller kasseras, och finns kvar när den laddas ur. |
| `chunk` | 3 | En chunk, efter chunkhandtag, som flyttar med genom delningar och sammanslagningar av regioner. |
| `world` | 4 | En värld, efter världshandtag. |

### Lifetime

Hur länge en sparad post finns kvar.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `saved` | 0 | Sparas bredvid världen vid autosparning, vid avstängning och i rescue-journalen. |
| `session` | 1 | Behålls i minnet tills dess spelare lämnar, dess entitet är borta eller laddas ur, dess chunk eller värld laddas ur eller servern stoppas, och förs över genom hot restart. |

### TaskOwner

Vad en schemalagd uppgift följer. Den körs i den region där dess ägare är när den utlöses.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `global` | 0 | Den globala instansen. Nyckeln är 0. |
| `player` | 1 | En spelare, släpps när spelaren loggar ut. |
| `entity` | 2 | En entitet, släpps när den är borta eller laddas ur. En spelares entitet är spelaren. |
| `chunk` | 3 | En chunk, släpps när den laddas ur. En körning som infaller medan chunken inte är helt inläst hoppas över. |

### MessageTarget

Vart ett meddelande går. Meddelanden levereras vid barriären, i stigande avsändar-id och sedan i den ordning de skickades (D50).

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `global` | 0 | Pluginens globala instans. Nyckeln är 0. |
| `player` | 1 | Regionen som håller en spelare. |
| `entity` | 2 | Regionen som håller en entitet. Meddelandet kastas om entiteten är borta eller urladdad då. |
| `chunk` | 3 | Regionen som håller en chunk. Meddelandet kastas om chunken inte är inläst då, om inte flaggorna ber om att läsa in den. |

### ProviderMode

Hur en leverantör gör anspråk på ett spelsystem.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `wrap` | 0 | Körs runt nästa leverantör, som den kan anropa med `provider_call_next`. Omslutningar sätts ihop i prioritetsordning. |
| `replace` | 1 | Ersätter systemet för sitt mål helt. En plugin vinner varje mål, och en konflikt loggas och meddelas operatörerna i chatten. |

### WorldOpenState

Tillståndet för en dynamisk världs öppning vid den senaste tickbarriären.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `pending` | 0 | Inte publicerad ännu. |
| `ready` | 1 | Publicerad och användbar. |
| `failed` | 2 | Världen öppnades inte. |

### AccessList

En lista som säger vem som får gå med, eller vad de får göra.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `operators` | 0 | Operatörerna. |
| `whitelist` | 1 | Vitlistan. |
| `bans` | 2 | De bannlysta spelarna. |
| `ip_bans` | 3 | De bannlysta IP-adresserna. |

### VirtualKind

Typerna av objekt som bara finns i paket.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `fake_block` | 0 | Block som visas i stället för de riktiga. |
| `fake_entity` | 1 | En entitet, även visningsentiteter, som bara finns i paket. |
| `hologram` | 2 | Textrader som svävar på en position. |
| `boss_bar` | 3 | En bossmätare. |
| `scoreboard` | 4 | En sidopanel med konfigurerbara poäng, ett mål i listan eller under namnet, eller ett lag med regler på betraktarens sida, utan att ändra världens poängtavla. |
| `tab_list` | 5 | En syntetisk post, sidhuvud och sidfot, eller en uppsättning spelare som döljs i den här betraktarens tab-lista. |
| `dialog` | 6 | En dialogskärm. |
| `camera` | 7 | En kameraposition som spelaren ser från. |
| `world_border` | 8 | En världsgräns som bara visas för spelaren. |

### FileOp

Vad en asynkron filåtgärd gör, i pluginens egen mapp.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `read` | 0 | Läser hela filen. |
| `write` | 1 | Ersätter filen atomiskt. |
| `append` | 2 | Lägger till i slutet av filen. |
| `delete` | 3 | Tar bort filen. |
| `list` | 4 | Listar en mapps namn, ett per rad. |

### PackSource

Vad `resource_pack_publish` gör paketet av.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `file` | 0 | En färdig zip under `plugins/<id>/files/`, som serveras precis som den är. |
| `folder` | 1 | En mapp under `plugins/<id>/files/`, som Calcite zippar. Namn som börjar med en punkt utelämnas. |
| `zip` | 2 | En färdig zips byte, som serveras precis som de är. |
| `entries` | 3 | Filer som Calcite zippar: en namnlös NBT-compound från varje sökväg i paketet, till exempel `assets/minecraft/lang/en_us.json`, till dess innehåll som en bytearray. |

### SocketKind

Typerna av asynkrona socketar.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `tcp` | 0 | En TCP-anslutning. |
| `udp` | 1 | En UDP-socket. |
| `websocket` | 2 | En WebSocket-anslutning. |
| `tls` | 3 | En TCP-anslutning krypterad med TLS, till en server vars certifikat alltid kontrolleras. Certifikat i PEM efter en radbrytning i adressen används i stället för systemets. |

### ProtocolState

Protokollets anslutningstillstånd.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `handshake` | 0 | Handskakningen. |
| `status` | 1 | Statusping. |
| `login` | 2 | Inloggning. |
| `configuration` | 3 | Konfiguration. |
| `play` | 4 | Spel. |

### Direction

Åt vilket håll ett paket går.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `serverbound` | 0 | Från klienten till servern. |
| `clientbound` | 1 | Från servern till klienten. |

### FrameDirection

Riktningsvärden som packas i `(target >> 8) & 0xFF` för anrop av typen `CallKind.frame`.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `serverbound` | 0 | Från klienten till servern. |
| `clientbound` | 1 | Från servern till klienten. |
| `closed` | 2 | Anslutningen stängdes. Anropet är skrivskyddat; nätanrop som ändrar något returnerar `wrong_phase`. |
| `accepted` | 3 | Godkänd inloggning, före konfiguration eller väntan på bekräftelse. Paket-id är noll. Indata är den färdiga profilen som namnlös NBT med `name`, `uuid` (IntArray) och valfria `properties`. Använd `frame_emit` med `clientbound` för inloggningssvaret; `serverbound` `frame_emit`, `packet_cancel`, `packet_replace`, `frame_replace`, `connection_protocol_set`, `registry_remap_fallback`, `async_http` och `async_sql` returnerar `wrong_phase`. |

### CallKind

Varför värden anropar en plugins `calcite_v1_on_call`. Eventuell indata läses med `invocation_input`.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `event` | 0 | En händelse. Målet är händelsens id. Bara när den här pluginen prenumererar på samma händelse med flera prioriteter håller de höga 32 bitarna prioriteten plus ett. Indata är en NBT-compound av händelsens fält. |
| `command` | 1 | Ett kommando. Målet är kommandohandtaget och indata dess argument som en NBT-compound. |
| `task` | 2 | En uppgift utlöstes. Målet är återanropets nummer som gavs till `task_schedule` och indata dess fångster. |
| `message` | 3 | Ett meddelande kom fram. Målet är dess kanal och indata dess payload. |
| `provider` | 4 | En leverantörsåtgärd. Målet är leverantörens handtag, eller för `mob_ai`s åtgärd `goal` det handtag som `goal_add` gav; åtgärden och indata är som leverantörens åtgärd anger. |
| `service` | 5 | En annan plugin anropade en exporterad tjänst. Målet är tjänstens handtag. Indata är funktionsindex som en little-endian u32, den anropande pluginens id som en längdbyte och så många byte, och sedan anroparens indata. En tjänst kontrollerar anroparens id innan den agerar för den. |
| `async` | 6 | En asynkron åtgärd blev klar. Målet är återanropets nummer; läs resultatet med `async_result`. |
| `packet` | 7 | Ett uppfångat paket. Målet är prenumerationens handtag; läs det med `packet_read`. |
| `config_task` | 8 | Ett steg i en konfigurationsuppgift. Målet är uppgiftshandtaget. Vid start är indata klientens NUL-separerade kanallista (eventuellt tom). Vid svar är det kanalen som en protokollsträng följd av payloaden. |
| `reload` | 9 | Pluginen laddades om under drift, efter att dess nya versions `calcite_v1_on_load` lyckats och den tagit över. Målet är 0 och indata versionen den ersatte, som UTF-8. |
| `rpc` | 10 | En klient till hanteringsservern anropade en metod som registrerats med `rpc_register`. Målet är metodens handtag och indata förfrågans `params` som JSON-text, tom när den inte har några. Resultatet, som sätts med `invocation_output`, är JSON-text, och inget resultat svarar `null`. En negativ status svarar fel -32603, med utdatatexten, högst 1 KiB, som dess `data`, och är inget fel för pluginen, liksom en tjänsts misslyckande inte är det; en panik eller ett budgetstopp svarar utan `data`. |
| `callback` | 11 | Ett eget blocks eller en egen entitetstyps återanrop, ett som dess `callbacks` anger, anropat på den plugin som registrerade typen. Målet är typens registerposthandtag. Indata är återanropets bit, ett `BlockCallback` eller `EntityCallback`, som en little-endian u32, och sedan den layout som återanropet anger. Det körs på ticktråden, i blockets eller entitetens region, på tickbudgeten: `use`, `break` och `interact` när spelaren agerar, en entitets `tick` och sedan dess `physics` när dess tur slutar, dess `hurt` efter stridskedjan, och ett blocks `neighbor`, `place`, `tick` och `random_tick` när steget som orsakade dem slutar, i den ordning de orsakades. Det kan läsa och sätta blocken i sin region. Svaret är tomt, eller för `use` och `interact` en byte, 1 när pluginen hanterade det och mallens egen inte körs, eller för `hurt` en byte, 1 för att godta träffen, eller för `physics` en `Vec3`, eller för `neighbor`, `tick`, `random_tick` och `place` en little-endian u32-fördröjning på 1 till 72000 tickar, som schemalägger en tick på blockets position när blocket där fortfarande har det tillståndet. Alla andra svar är ett misslyckande, och ett anrop som misslyckas gör inget mer. |
| `dialog` | 12 | Spelarens första giltiga svar på en virtuell dialog, skickat bara till dess ägare på klientbudgeten. Målet är det virtuella objektets handtag. Indata är en NBT-compound med player (ett Long-spelarhandtag), button (en Int, nollbaserad) och fields (en compound av dialogens fält efter namn: en obetrodd String för ett textfält, det valda ID:t som String för ett val, 0 eller 1 som Byte för en kryssruta och en Float för ett skjutreglage). Dess returvärde är en status, inte ett paket. |
| `service_undo` | 13 | Ett tjänsteanrop som valt att delta ångrades. Levereras efter att det yttersta anropet slutat, i anropets omfång, med det ursprungliga tjänstehandtaget och indata. |
| `frame` | 14 | En rå protokollram på en anslutning som den här pluginen gjort anspråk på med `connection_translate`, eller dess besked om stängning eller godkänd inloggning. `target` packar protokolltillståndet (`target & 0xFF`), `FrameDirection` (`(target >> 8) & 0xFF`: 0 till servern, 1 till klienten, 2 stängd, 3 godkänd) och paket-id:t på tråden (`target >> 16`, eller 0 vid `closed` och `accepted`). Indata (`packet_read` eller `invocation_input`) är paketets kropp utan dess längd eller paket-id, tom vid `closed`, eller den färdiga NBT-profilen vid `accepted`. Använd `packet_cancel` för att släppa, `packet_replace` för att behålla samma paket-id med en ny kropp, `frame_replace` för att ändra både paket-id och kropp, och `frame_emit` för att skicka extra ramar i endera riktningen (bara `clientbound` vid `accepted`). Vid `closed` är anropet skrivskyddat. Om ett `frame`-anrop misslyckas eller får en trap stänger Calcite säkert och kopplar från klienten. |

### TranslateFlag

Flaggor som skickas till `connection_translate` vid anspråk på en anslutning för översättning av råa ramar. En bitmängd.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `own_login` | 1 | Pluginen äger inloggningsutbytet på tråden i stället för Calcites X25519-flöde för 26.4.1. Calcite skickar vidare alla inkommande inloggningsramar till `frame`-anrop och väntar på `connection_login_complete` eller `connection_disconnect`. |
| `connection_heap` | 2 | Bara för native Calx SDK. Kör ramanrop i en privat heap per anslutning som det gjorts anspråk på, med en gräns på 256 aktiva anslutningsheapar över hela servern. Använd `calcite.abi.connection_frame` för beständigt tillstånd. Pluginens heapgräns gäller för varje anslutning. Stängning, fel eller urladdning frigör den. Andra körmiljöer returnerar `unsupported`. |
| `notify_accepted` | 4 | Kräver `own_login`. Begär en `accepted`-ram efter alla åtkomstkontroller och eventuell väntan på dubbel inloggning. Inget besked vid nekande. |
| `legacy_login` | 8 | Låt Calcite autentisera översatta utgåvor från 1.8 till och med 26.3 med deras protokolls nyckelutbyte. Kan inte kombineras med `own_login`. |
| `resume` | 16 | Pluginen kan ta över anslutningen igen i play efter en varm omstart, så att spelaren förblir ansluten. Den nya processen visar klientens handskakning för pluginerna på nytt. Den som gör anspråk på anslutningen med den här flaggan får ramar till klienten i `play` som tar bort bossmätarna och spelarlistan, och sedan `start_configuration`, konfiguration och `login` som för en ny spelare. `connection_state_read` ger den det som pluginen med samma ID senast sparade i den gamla processen. Utan flaggan måste spelaren ansluta igen. |

### EventFlag

Vad `event_flags` säger om den aktuella händelsen. En bitmängd.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `cancellable` | 1 | Hanteraren kan avbryta den. Utan den här biten returnerar `event_cancel` `denied`. Ett veto i `player_break_check` eller `block_break_check` kan ändå inte hävas. |
| `writable` | 2 | Hanteraren kan ändra minst ett av dess fält. `event_set_field` kan ändå neka ett annat, som en `block_break`s `drops` när en del har spawnat. |
| `cancelled` | 4 | Den är hittills avbruten, som `event_cancelled` säger. |

### ParticleFlag

Hur `particle_show` visar en partikel. En bitmängd.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `force` | 1 | Som `/particle` med `force`: upp till 512 block bort, även för spelare som har dragit ner på partiklar. Utan den här biten visar en klient inga som är över 32 block bort. |

### BlockCallback

Ett eget blocks återanrop, en bit vardera, som dess definitions `callbacks` anger dem: vilka av vanillas blockmetoder som dess plugin hanterar åt det.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `neighbor` | 1 | `neighborChanged`: ett block bredvid det ändrades. Efter mallens egen, medan blocket fortfarande har det tillståndet. Indata `BlockNeighborCall`. |
| `tick` | 2 | `tick`: en tick som schemalagts på dess position kördes. Efter mallens egen. Indata `BlockTickCall`. |
| `random_tick` | 4 | `randomTick`: det fick ett slumptick. Dess tillstånd tickar slumpmässigt. Efter mallens egen. Indata `BlockTickCall`. |
| `use` | 8 | `useWithoutItem` och `useItemOn`: en spelare använde det. Före mallens egen. Indata `BlockUseCall`. |
| `break` | 16 | `playerDestroy`: en spelare bröt det. Efter mallens egen. Indata `BlockBreakCall`. |
| `place` | 32 | `onPlace`: det placerades. Efter mallens egen. Indata `BlockPlaceCall`. |

### EntityCallback

En egen entitetstyps återanrop, en bit vardera, som dess definitions `callbacks` anger dem.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `tick` | 1 | Dess tick, efter mallens egen. Indata `EntityTickCall`. |
| `physics` | 2 | Dess rörelse och fysik. Indata `EntityPhysicsCall`. Körs efter `tick`; svara med en `Vec3` för rörelse som tar hänsyn till kollisioner, eller inget för att stå still. |
| `collide` | 4 | Dess kollision med andra entiteter. Indata `EntityCollideCall`. Rapporterar bara överlappningar, utan knuffar. |
| `interact` | 8 | En spelares interaktion med den, före mallens egen. Indata `EntityInteractCall`. |
| `hurt` | 16 | När den skadas. Indata `EntityHurtCall`. Körs efter stridskedjan; 1 godtar träffen, och 0 eller inget svar ignorerar den. |

### GoalSelector

Vilken av en mobbs målväljare en ändring av mål gäller.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `goals` | 0 | Dess mål, `goalSelector`. |
| `targets` | 1 | Dess målmål, `targetSelector`. |

### GoalPhase

Vad en mobbs målväljare frågar ett pluginmål i `mob_ai`s åtgärd `goal`.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `can_use` | 0 | Om det kan starta, `canUse`. |
| `can_continue` | 1 | Om det kan fortsätta köras, `canContinueToUse`. |
| `start` | 2 | Det startar, `start`. |
| `stop` | 3 | Det stoppar, `stop`. |
| `tick` | 4 | Det körs den här ticken, `tick`. |

### MoveCause

Varför en spelare rörde sig. `player_move_block` rapporterar bara `walk` i dag.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `walk` | 0 | Spelarens egen rörelse. |
| `teleport` | 1 | En teleportering. |
| `vehicle` | 2 | Ett fordon som spelaren åker i. |
| `pushed` | 3 | Knuffad av en entitet, en kolv eller vatten. |

### TeleportCause

Varför en spelare teleporteras utanför återuppståndelse.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `command` | 0 | Ett serverkommando. |
| `plugin` | 1 | En plugins anrop för att teleportera spelaren. |
| `portal` | 2 | Resa genom en portal. |
| `ender_pearl` | 3 | En enderpärla som landar. |
| `chorus_fruit` | 4 | Äter en chorusfrukt. |

### Adoption

Hur en hot restart förde över en spelare.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `kept` | 0 | Behölls i spelet på samma anslutning. |
| `reconfigured` | 1 | Behölls på samma anslutning, skickad genom konfigurationen igen. |
| `transferred` | 2 | Skickades bort genom en överföring och tillbaka på en ny anslutning. |

### Hand

Vilken hand en interaktion använder.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `main` | 0 | Huvudhanden. |
| `off` | 1 | Den andra handen. |

### ResourcePackAction

Vad en klient rapporterade om ett resurspaket.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `successfully_loaded` | 0 | Paketet lästes in. |
| `declined` | 1 | Klienten tackade nej till paketet. |
| `failed_download` | 2 | Nedladdningen misslyckades. |
| `accepted` | 3 | Klienten godtog erbjudandet. |
| `downloaded` | 4 | Nedladdningen blev klar. |
| `invalid_url` | 5 | URL:en var ogiltig. |
| `failed_reload` | 6 | Det gick inte att läsa in det nedladdade paketet. |
| `discarded` | 7 | Klienten kastade paketet. |

### VirtualInteractAction

Vad spelaren försökte göra med en falsk entitet.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `attack` | 0 | En attack. |
| `interact` | 1 | En användning med endera handen. |

### Face

En blocksida.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `down` | 0 | -Y. |
| `up` | 1 | +Y. |
| `north` | 2 | -Z. |
| `south` | 3 | +Z. |
| `west` | 4 | -X. |
| `east` | 5 | +X. |

### ClickAction

Vad ett klick i ett inventarium gör, som vanillas klicktyper.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `pickup` | 0 | Plocka upp eller lägga ner. |
| `quick_move` | 1 | Shift-klick. |
| `swap` | 2 | Byta med en plats i snabbfältet eller den andra handen. |
| `clone` | 3 | Mittenklick för att klona, i kreativt läge. |
| `throw` | 4 | Släppa. |
| `quick_craft` | 5 | Dra över platser. |
| `pickup_all` | 6 | Dubbelklick för att samla ihop. |

### SpawnReason

Varför en entitet spawnade.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `natural` | 0 | Naturlig spawning. |
| `spawner` | 1 | En spawner eller trial spawner. |
| `spawn_egg` | 2 | Ett spawnägg. |
| `breeding` | 3 | Avel. |
| `command` | 4 | Ett kommando. |
| `plugin` | 5 | En plugin. |
| `chunk_generation` | 6 | Chunkgenerering. |
| `structure` | 7 | En struktur. |
| `conversion` | 8 | En annan entitet som omvandlas, som en zombiebybo som botas. |
| `other` | 9 | Allt annat. |

### WorldgenStage

Stegen i chunkgenereringen som en leverantör av världsgenerering kan ersätta eller omsluta.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `structure_starts` | 0 | Placerar strukturstarter. |
| `biomes` | 1 | Fyller biombuffertarna. |
| `terrain` | 2 | Fyller buffertarna för blocktillstånd med grundterrängen. |
| `surface_and_carvers` | 3 | Tillämpar de sammanslagna ytreglerna och huggar ut grottor och raviner. Värde 4 är inte ett separat steg. |
| `features` | 5 | Placerar features och strukturdelar. |
| `initial_mobs` | 6 | Spawnar chunkens första mobbar. En omslutning kan behålla eller undertrycka vanillas spawning och lägga till entiteter, men kan inte granska eller skriva om vanillas mobbar. |

### PathType

Vad vägsökningen gör av ett block, vanillas `PathType`, i dess ordning. Varje värdes standardstraff anges inom parentes.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `blocked` | 0 | `BLOCKED`, ett block som en mobb inte kan passera (-1). |
| `open` | 1 | `OPEN`, luft eller ett block som den kan passera genom (0). |
| `walkable` | 2 | `WALKABLE`, ett öppet block som den kan stå i, över ett fast block (0). |
| `walkable_door` | 3 | `WALKABLE_DOOR` (0). |
| `drop_down` | 4 | `DROP_DOWN`, en fallucka, en näckrosblad eller ett stort droppblad (0). |
| `powder_snow` | 5 | `POWDER_SNOW` (-1). |
| `on_top_of_powder_snow` | 6 | `ON_TOP_OF_POWDER_SNOW`, ett öppet block över pudersnö (0). |
| `fence` | 7 | `FENCE`, ett staket, en mur eller en stängd grind (-1). |
| `lava` | 8 | `LAVA` (-1). |
| `water` | 9 | `WATER` (8). |
| `water_border` | 10 | `WATER_BORDER`, ett öppet block bredvid vatten (8). |
| `rail` | 11 | `RAIL` (0). |
| `unpassable_rail` | 12 | `UNPASSABLE_RAIL` (-1). |
| `fire_in_neighbor` | 13 | `FIRE_IN_NEIGHBOR`, ett öppet block bredvid eld eller lava (8). |
| `fire` | 14 | `FIRE`, eld, lava, ett magmablock, en kittel med lava eller en tänd lägereld (16). |
| `damaging_in_neighbor` | 15 | `DAMAGING_IN_NEIGHBOR`, ett öppet block bredvid ett skadande (8). |
| `damaging` | 16 | `DAMAGING`, en kaktus eller en söt bärbuske (-1). |
| `door_open` | 17 | `DOOR_OPEN` (0). |
| `door_wood_closed` | 18 | `DOOR_WOOD_CLOSED`, en stängd dörr som öppnas för hand (-1). |
| `door_iron_closed` | 19 | `DOOR_IRON_CLOSED`, en stängd dörr som inte öppnas för hand (-1). |
| `breach` | 20 | `BREACH`, luft över vatten som en delfin kan hoppa genom (4). |
| `leaves` | 21 | `LEAVES` (-1). |
| `sticky` | 22 | `STICKY`, ett honungsblock (8). |
| `avoid_in_air` | 23 | `AVOID_IN_AIR`, kakao (0). |
| `damage_cautious` | 24 | `DAMAGE_CAUTIOUS`, en witherros eller spetsig droppsten (0). |
| `on_top_of_drop_down` | 25 | `ON_TOP_OF_DROP_DOWN`, ett öppet block över ett drop-down-block (0). |
| `big_mobs_close_to_danger` | 26 | `BIG_MOBS_CLOSE_TO_DANGER` (4). |

### HitCooldown

Vad en träff gör mot offrets skadenedkylning, svaret från `combat`s åtgärd `invulnerability`.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `ignore` | 0 | Ingenting: träffen släpps. |
| `excess` | 1 | Bara skadan utöver träffen som startade nedkylningen, utan knuff, skadeanimation eller ny nedkylning. |
| `full` | 2 | All skada, med knuff och skadeanimationen, och en ny nedkylning startar. |

### KnockbackKind

Vad som knuffar ett offer, i `combat`s åtgärd `knockback`.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `hurt` | 0 | En skadas egen knuff, 0,4 bakåt från där skadan kom ifrån eller längs en projektils bana, som även ett spjuts stöt ger. |
| `attack` | 1 | En närstridsattacks extra knuff, från anfallarens `attack_knockback`, dess vapen eller dess sprint, eller en gets stångning eller en nautilus anfall. |
| `sweep` | 2 | En svepattacks knuff av varje entitet den sveper. |
| `shield` | 3 | Knuffen en spelare får från en träff som spelarens sköld blockerar en del av. |
| `projectile` | 4 | En pils eller treuddens knuff från dess vapen. |
| `explosion` | 5 | En explosions knuff. |

### BlockRuleAction

Vad ett block gör i stället för sin egen kod, `action` i ett `BlockRuleAnswer`.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `vanilla` | 0 | Dess egen kod körs, som utan anspråk. |
| `keep` | 1 | Ingenting körs, och blocket förblir som det är. |
| `set` | 2 | Blocket får svarets tillstånd, och inget annat körs. |

### VirtualMenuPhase

Vad som hände med en virtuell meny som följs.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `opened` | 0 | Menyn öppnades. |
| `click` | 1 | Den aktuella menyn fick ett klick som inte avbröts. |
| `closed` | 2 | Vyn stängdes och är inte längre giltig. |
| `rejected` | 3 | Den begärda menyn öppnades inte. |

### VisibilityProfile

Hur mycket `hide-ores-raycast` visar en spelare, för `player_set_visibility_profile`. En profil visar alltid mindre än operatörens inställningar, aldrig mer. Senare versioner kan lägga till fler.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `ordinary` | 0 | Operatörens inställningar. |
| `strict_rays` | 1 | Linjerna dras från där spelarens ögon är, inte från där de snart kommer att vara. |

### DataFolderKind

Vad en sökväg i pluginens datamapp är.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `file` | 0 | En fil. |
| `folder` | 1 | En mapp. |

### SoundCategory

Volymreglaget en klient spelar ett ljud under.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `master` | 0 | Bara huvudvolymen. |
| `music` | 1 | Musik. |
| `record` | 2 | Jukeboxar och notblock. |
| `weather` | 3 | Väder. |
| `block` | 4 | Block. |
| `hostile` | 5 | Fientliga varelser. |
| `neutral` | 6 | Vänliga varelser. |
| `player` | 7 | Spelare. |
| `ambient` | 8 | Omgivningen. |
| `voice` | 9 | Röster och tal. |
| `ui` | 10 | Gränssnittet. |

### AsyncWaitEnd

Vad som avslutade en `async_wait`.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `result` | 0 | En av pluginens åtgärder har ett resultat, eller en socket ett meddelande. |
| `time_up` | 1 | Inget kom under tiden som begärdes. |
| `limit` | 2 | Inget kom under tiden som servern har för det. |
| `nothing` | 3 | Ingen av pluginens åtgärder pågår, så inget kan komma. |

## Layouter {#layouts}

Layouter är fasta little-endian-poster, likadana i C, Calx och WASM. Förskjutningar och storlekar anges i byte.

### Uuid

Ett UUID som sina två halvor, som Javas `UUID` håller det. 16 byte, justerat till 8.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `most` | `u64` | 0 | De mest signifikanta 64 bitarna. |
| `least` | `u64` | 8 | De minst signifikanta 64 bitarna. |

### BlockPos

En blockposition. 12 byte, justerat till 4.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `x` | `i32` | 0 | X. |
| `y` | `i32` | 4 | Y. |
| `z` | `i32` | 8 | Z. |

### Vec3

En position eller vektor. 24 byte, justerat till 8.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `x` | `f64` | 0 | X. |
| `y` | `f64` | 8 | Y. |
| `z` | `f64` | 16 | Z. |

### Location

En värld, en position och en rotation. 40 byte, justerat till 8.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | Världens handtag. |
| `x` | `f64` | 8 | X. |
| `y` | `f64` | 16 | Y. |
| `z` | `f64` | 24 | Z. |
| `yaw` | `f32` | 32 | Yaw, i grader. |
| `pitch` | `f32` | 36 | Pitch, i grader. |

### BlockBox

En låda med block, båda hörnen inräknade. Massbuffertar för block håller ett `u32`-tillstånd per block, i ordningen Y, sedan Z, sedan X. 24 byte, justerat till 4.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `min_x` | `i32` | 0 | Lägsta X. |
| `min_y` | `i32` | 4 | Lägsta Y. |
| `min_z` | `i32` | 8 | Lägsta Z. |
| `max_x` | `i32` | 12 | Högsta X. |
| `max_y` | `i32` | 16 | Högsta Y. |
| `max_z` | `i32` | 20 | Högsta Z. |

### EntitySnapshot

En entitet som den var när anropet gjordes. 96 byte, justerat till 8.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | Entitetens handtag. |
| `kind` | `u64` | 8 | Entitetstypens `registry_entry`-handtag. |
| `uuid_most` | `u64` | 16 | Den mest signifikanta halvan av dess UUID. |
| `uuid_least` | `u64` | 24 | Den minst signifikanta halvan av dess UUID. |
| `x` | `f64` | 32 | X. |
| `y` | `f64` | 40 | Y. |
| `z` | `f64` | 48 | Z. |
| `vx` | `f64` | 56 | Hastighet längs X, i block per tick. |
| `vy` | `f64` | 64 | Hastighet längs Y, i block per tick. |
| `vz` | `f64` | 72 | Hastighet längs Z, i block per tick. |
| `yaw` | `f32` | 80 | Yaw, i grader. |
| `pitch` | `f32` | 84 | Pitch, i grader. |
| `health` | `f32` | 88 | Hälsa, eller 0 för en entitet som inte är levande. |
| `flags` | `u32` | 92 | Bitar: 1 på marken, 2 smyger, 4 springer, 8 brinner, 16 osynlig, 32 glöder, 64 levande, 128 en spelare. |

### PlayerInfo

En spelare i katalogen, som vid tickens start. 88 byte, justerat till 8.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `player` | `u64` | 0 | Spelarens handtag. |
| `world` | `u64` | 8 | Världen de är i. |
| `uuid_most` | `u64` | 16 | Den mest signifikanta halvan av deras UUID. |
| `uuid_least` | `u64` | 24 | Den minst signifikanta halvan av deras UUID. |
| `x` | `f64` | 32 | X. |
| `y` | `f64` | 40 | Y. |
| `z` | `f64` | 48 | Z. |
| `game_mode` | `u32` | 56 | Deras `GameMode`. |
| `ping_ms` | `u32` | 60 | Deras latens, i millisekunder. |
| `name_len` | `u32` | 64 | Hur många byte av `name` som används. |
| `name` | `u8[16]` | 68 | Tomt om namnet inte ryms i 16 ASCII-byte. Använd `player_name` för hela namnet. |
| `reserved` | `u32` | 84 | Noll. |

### ChunkSection

En chunksektion på 16x16x16 i mängd: blocktillstånds-id:n vid körning och biomindex, som de går över ABI:t en gång per sektion. 16648 byte, justerat till 4.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `states` | `u32[4096]` | 0 | Blocktillstånds-id:n, på index `(y * 16 + z) * 16 + x`. |
| `biomes` | `u32[64]` | 16384 | Biomernas id:n vid körning per cell på 4x4x4, på index `(y * 4 + z) * 4 + x`. |
| `non_air` | `u32` | 16640 | Hur många tillstånd som inte är luft. Värden räknar om det vid skrivning. |
| `reserved` | `u32` | 16644 | Noll. |

### BlockLook

Hur ett block är där det står, förutom sitt tillstånd. 48 byte, justerat till 8.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `biome` | `u64` | 0 | Dess biom, en registerpost. |
| `light` | `i32` | 8 | Det starkaste av ljuset från himlen och från block, 0 till 15, på natten som på dagen. |
| `sky_light` | `i32` | 12 | Ljuset från himlen. |
| `block_light` | `i32` | 16 | Ljuset från block. |
| `power` | `u32` | 20 | Redstonesignalen blocket ger mot varje sida, fyra bitar var: ner, upp, norr, söder, väster och öster. |
| `around` | `u32` | 24 | Signalen blocket vid varje sida ger mot det här, på samma sätt. |
| `direct_power` | `i32` | 28 | Den starkaste signalen som blocken runt om ger det direkt. |
| `temperature` | `f32` | 32 | Hur varmt det är där. Det blir kallare med höjden. |
| `downfall` | `f32` | 36 | Hur vått biomet är. |
| `stands` | `u32` | 40 | 1 om tillståndet det frågades om kan stå där, annars 0. |
| `working` | `u32` | 44 | För en behållare med lock, hur många spelare som har den öppen, och 65536 till medan ett plugin håller den öppen. För en flödare, 1 medan den är aktiv. För en klocka, två tal på 16 bitar: i den nedre halvan hur många tick den har skakat plus 1, i den övre hur många tick den har gett genklang plus 1, vart och ett 0 medan den inte gör det. 0 för alla andra block. |

### StageInfo

Chunksteget som ett anrop till världsgenereringen arbetar med. 40 byte, justerat till 8.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | Världens handtag. |
| `dimension` | `u64` | 8 | Dimensionstypens `registry_entry`-handtag. |
| `chunk_x` | `i32` | 16 | Chunkens X. |
| `chunk_z` | `i32` | 20 | Chunkens Z. |
| `min_y` | `i32` | 24 | Världens lägsta block-Y. |
| `height` | `i32` | 28 | Världens höjd i block. |
| `stage` | `u32` | 32 | `WorldgenStage`. |
| `reserved` | `u32` | 36 | Noll. |

### Abilities

En spelares förmågor, som vanilla behåller dem och skickar dem i sitt paket för spelarens förmågor. 12 byte, justerat till 4.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `flags` | `u32` | 0 | Bitar: 1 osårbar, 2 flyger, 4 får flyga, 8 bygger direkt (kreativt). |
| `fly_speed` | `f32` | 4 | Flyghastighet; vanillas standard är 0,05. |
| `walk_speed` | `f32` | 8 | Gånghastighet; vanillas standard är 0,1. |

### BlockTickCall

Payloaden för ett eget blocks återanrop `tick` eller `random_tick` efter återanropets bit på 4 byte, eller leverantörens indata för `random_tick` efter åtgärdens id. 24 byte, justerat till 8.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | Världens handtag. |
| `x` | `i32` | 8 | X. |
| `y` | `i32` | 12 | Y. |
| `z` | `i32` | 16 | Z. |
| `state` | `u32` | 20 | Blockets blocktillstånds-id vid körning. |

### BlockNeighborCall

Ett eget blocks `neighbor`-återanrop, efter återanropets bit på 4 byte. 40 byte, justerat till 8.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | Världens handtag. |
| `x` | `i32` | 8 | X. |
| `y` | `i32` | 12 | Y. |
| `z` | `i32` | 16 | Z. |
| `state` | `u32` | 20 | Blockets blocktillstånds-id vid körning. |
| `source` | `u64` | 24 | `registry_entry`-handtaget för blocket vars ändring det här är, som vanillas `neighborChanged` får det. |
| `moved` | `u32` | 32 | 1 där en kolv flyttade det, annars 0. |
| `orientation` | `u32` | 36 | Index för den vanilla-`Orientation` som uppdateringen kom med, `getIndex`, från 0 till 47, där världen har `redstone_experiments`; annars 4294967295, största `u32`. |

### BlockUseCall

Ett eget blocks `use`-återanrop, efter återanropets bit på 4 byte. 72 byte, justerat till 8.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | Världens handtag. |
| `x` | `i32` | 8 | X. |
| `y` | `i32` | 12 | Y. |
| `z` | `i32` | 16 | Z. |
| `state` | `u32` | 20 | Blockets blocktillstånds-id vid körning. |
| `player` | `u64` | 24 | Spelarens handtag. |
| `hand` | `u32` | 32 | 0 för huvudhanden, 1 för den andra handen. |
| `face` | `u32` | 36 | Sidan som klickades: 0 ned, 1 upp, 2 norr, 3 söder, 4 väster, 5 öster. |
| `flags` | `u32` | 40 | Bitar: 1 smyger, 2 ett föremål i den handen. |
| `reserved` | `u32` | 44 | Noll. |
| `hit_x` | `f64` | 48 | Var klicket träffade, X. |
| `hit_y` | `f64` | 56 | Var klicket träffade, Y. |
| `hit_z` | `f64` | 64 | Var klicket träffade, Z. |

### BlockBreakCall

Ett eget blocks `break`-återanrop, efter återanropets bit på 4 byte. 32 byte, justerat till 8.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | Världens handtag. |
| `x` | `i32` | 8 | X. |
| `y` | `i32` | 12 | Y. |
| `z` | `i32` | 16 | Z. |
| `state` | `u32` | 20 | Blocktillståndets id vid körning som det hade. |
| `player` | `u64` | 24 | Spelarens handtag. |

### BlockPlaceCall

Ett eget blocks `place`-återanrop, efter återanropets bit på 4 byte. 32 byte, justerat till 8.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | Världens handtag. |
| `x` | `i32` | 8 | X. |
| `y` | `i32` | 12 | Y. |
| `z` | `i32` | 16 | Z. |
| `state` | `u32` | 20 | Blockets blocktillstånds-id vid körning. |
| `old` | `u32` | 24 | Blocktillståndets id vid körning som det ersatte. |
| `moved` | `u32` | 28 | 1 där en kolv flyttade det, annars 0. |

### EntityTickCall

En egen entitets `tick`-återanrop, efter återanropets bit på 4 byte. 48 byte, justerat till 8.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | Entitetens handtag. |
| `world` | `u64` | 8 | Världens handtag. |
| `x` | `f64` | 16 | X. |
| `y` | `f64` | 24 | Y. |
| `z` | `f64` | 32 | Z. |
| `ticks` | `u32` | 40 | Hur många tickar den har levt, den här inräknad. |
| `reserved` | `u32` | 44 | Noll. |

### EntityInteractCall

En egen entitets `interact`-återanrop, efter återanropets bit på 4 byte. 56 byte, justerat till 8.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | Entitetens handtag. |
| `world` | `u64` | 8 | Världens handtag. |
| `player` | `u64` | 16 | Spelarens handtag. |
| `hand` | `u32` | 24 | 0 för huvudhanden, 1 för den andra handen. |
| `flags` | `u32` | 28 | Bitar: 1 punkten nedan är satt, 2 smyger. |
| `x` | `f64` | 32 | Var spelaren klickade på den, från dess position, X. |
| `y` | `f64` | 40 | Var spelaren klickade på den, från dess position, Y. |
| `z` | `f64` | 48 | Var spelaren klickade på den, från dess position, Z. |

### EntityPhysicsCall

En egen entitets `physics`-återanrop, efter återanropets bit på 4 byte. Körs efter `tick`; svara med en `Vec3` för rörelse som tar hänsyn till kollisioner, eller inget för att stå still. 72 byte, justerat till 8.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | Entitetens handtag. |
| `world` | `u64` | 8 | Världens handtag. |
| `x` | `f64` | 16 | X. |
| `y` | `f64` | 24 | Y. |
| `z` | `f64` | 32 | Z. |
| `vx` | `f64` | 40 | Rörelse längs X, i block per tick. |
| `vy` | `f64` | 48 | Rörelse längs Y, i block per tick. |
| `vz` | `f64` | 56 | Rörelse längs Z, i block per tick. |
| `flags` | `u32` | 64 | Bitar: 1 på marken. |
| `reserved` | `u32` | 68 | Noll. |

### EntityCollideCall

En egen entitets `collide`-återanrop, efter återanropets bit på 4 byte. Rapporterar bara överlappningar, utan knuffar. 32 byte, justerat till 8.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | Entitetens handtag. |
| `world` | `u64` | 8 | Världens handtag. |
| `other` | `u64` | 16 | Den andra entitetens handtag. |
| `other_kind` | `u64` | 24 | Den andra entitetens typ, dess `registry_entry`-handtag. |

### EntityHurtCall

En egen entitets `hurt`-återanrop, efter återanropets bit på 4 byte. Körs efter stridskedjan; 1 godtar träffen, och 0 eller inget svar ignorerar den. 40 byte, justerat till 8.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | Entitetens handtag. |
| `world` | `u64` | 8 | Världens handtag. |
| `damage_type` | `u64` | 16 | Skadetypens `registry_entry`-handtag. |
| `attacker` | `u64` | 24 | Anfallarens handtag, eller 0 för ingen. |
| `amount` | `f32` | 32 | Skadan. |
| `reserved` | `u32` | 36 | Noll. |

### WorldBorderState

En laddad världs verkliga gräns. 40 byte, justerat till 8.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `center_x` | `f64` | 0 | Mittens X i block. |
| `center_z` | `f64` | 8 | Mittens Z i block. |
| `diameter` | `f64` | 16 | Nuvarande diameter i block. |
| `target` | `f64` | 24 | Måldiameter i block. |
| `remaining_ticks` | `i64` | 32 | Tickar som återstår av den pågående övergången, eller noll. |

### DamageSource

Vad en träffs skada kom från, som `combat`-åtgärder får det. 56 byte, justerat till 8.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `damage_type` | `u64` | 0 | Skadetypens `registry_entry`-handtag. |
| `attacker` | `u64` | 8 | Entiteten den krediteras, `getEntity`, som ett entitetshandtag; 0 för ingen. |
| `direct` | `u64` | 16 | Entiteten som tilldelade den, `getDirectEntity`, som en pil, som ett entitetshandtag; 0 för ingen. |
| `x` | `f64` | 24 | X för var den kom ifrån, `getSourcePosition`, där `flags` har 512. |
| `y` | `f64` | 32 | Y för var den kom ifrån. |
| `z` | `f64` | 40 | Z för var den kom ifrån. |
| `flags` | `u32` | 48 | Bitar, från skadetypens taggar: 1 går förbi rustning, 2 går förbi effekter, 4 går förbi motstånd, 8 går förbi förtrollningar, 16 går förbi skadenedkylningen, 32 en projektil, 64 en explosion, 128 ingen knuff, 256 skalas med svårighetsgraden; och 512 den har en källposition. |
| `reserved` | `u32` | 52 | Noll. |

### DamageIn

Det som `combat`s åtgärd `damage` utgår från: vanillas indata till dess minskningar för rustning, Motstånd, skydd och häxor, med det som vanilla slumpar för dem redan slumpat. 28 byte, justerat till 4.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `amount` | `f32` | 0 | Skadan som når rustningen, efter skadans egna ändringar och skadenedkylningen. |
| `armor` | `f32` | 4 | Offrets rustning efter träffens slitage, dess attribut `armor` avrundat nedåt, även där skadan går förbi rustningen. |
| `toughness` | `f32` | 8 | Dess attribut `armor_toughness` efter träffens slitage. |
| `armor_share` | `f32` | 12 | Där `flags` har 1, den andel av skadan som rustningen tar efter vapnets effekter för `armor_effectiveness`, från 0 till 1, som slumpat; annars gäller vanillas formel för rustning. |
| `protection` | `f32` | 16 | Skyddet som dess förtrollade utrustning ger mot skadan, som slumpat; 0 där vanilla inte slumpar något, som där Motstånd tog all skada. |
| `resistance` | `i32` | 20 | Förstärkningen av dess effekt Motstånd, -1 för ingen. |
| `flags` | `u32` | 24 | Bitar: 1 `armor_share` håller vapnets rustningseffektivitet, 2 offret är en häxa, 4 det skadade sig självt, 8 skadetypen finns i `#witch_resistant_to`. |

### CooldownIn

Det som `combat`s åtgärd `invulnerability` utgår från: en träff och offrets skadenedkylning. 12 byte, justerat till 4.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `amount` | `f32` | 0 | Träffens skada, efter skadans egna ändringar. |
| `last_hurt` | `f32` | 4 | Skadan från träffen som startade nedkylningen, `lastHurt`. |
| `cooldown` | `i32` | 8 | Tickarna av nedkylning som återstår, `invulnerableTime`. |

### CooldownOut

Vad `combat`s åtgärd `invulnerability` svarar. 8 byte, justerat till 4.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `outcome` | `u32` | 0 | `HitCooldown`. |
| `cooldown` | `i32` | 4 | För `full`, nedkylningen som ska starta, från 0 till 1200 tickar; vanillas är 20. Ignoreras annars. |

### KnockbackIn

Det som `combat`s åtgärd `knockback` utgår från: vanillas indata till dess knuff, med riktningen som vanilla slumpar för den redan slumpad. 48 byte, justerat till 8.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `strength` | `f64` | 0 | Hur hårt vanilla knuffar före offrets motstånd: 0,4 för `hurt` och `sweep`, attackens för `attack`, 0,5 för `shield`, sex tiondelar av vapnets knuff för `projectile`, och för `explosion`, hur nära dess mitt offret är, gånger hur mycket av offret den ser, gånger dess knuffmultiplikator, som en vindladdning sätter den. |
| `resistance` | `f64` | 8 | Vad offret motstår av den: dess attribut `knockback_resistance`, eller för `explosion` dess `explosion_knockback_resistance` som explosionens skada lämnade det. |
| `x` | `f64` | 16 | X för riktningen. För `hurt`, `attack`, `sweep` och `shield`, riktningen i sidled som den knuffas bort från, som vanillas `knockback` tar den, inte en enhet lång; för `projectile`, pilens rörelse i sidled; för `explosion`, en enhet lång bort från mitten, eller noll. |
| `y` | `f64` | 24 | Y för riktningen: för `explosion`, annars 0. |
| `z` | `f64` | 32 | Z för riktningen. |
| `kind` | `u32` | 40 | `KnockbackKind`. |
| `flags` | `u32` | 44 | Bitar: 1 vanilla slumpade riktningen ur offrets slump, som den gör där riktningen den fick har `x * x + z * z` under 1.0E-5 och motståndet lämnar en knuff. |

### BlockPowerCall

Ett blocks indata för `redstone_power`, efter åtgärdens id på 4 byte. 32 byte, justerat till 8.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | Världens handtag. |
| `x` | `i32` | 8 | X. |
| `y` | `i32` | 12 | Y. |
| `z` | `i32` | 16 | Z. |
| `state` | `u32` | 20 | Blockets blocktillstånds-id vid körning. |
| `face` | `u32` | 24 | Vanillas Direction-index, från läsaren mot blocket: ned, upp, norr, söder, väster, öster. |
| `direct` | `u32` | 28 | 0 för svag ström (`getSignal`), 1 för direkt ström (`getDirectSignal`). |

### BlockRuleAnswer

Vad åtgärderna `neighbor_changed` och `random_tick` i `block_rules` svarar. 8 byte, justerat till 4.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `action` | `u32` | 0 | `BlockRuleAction`. |
| `state` | `u32` | 4 | För `set`, blocktillståndets id vid körning som blocket blir. Ignoreras annars. |

### FluidTickCall

En aktiv, matchande schemalagd vätsketick. 40 byte, justerat till 8.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | Världens handtag. |
| `x` | `i32` | 8 | Blockets X. |
| `y` | `i32` | 12 | Blockets Y. |
| `z` | `i32` | 16 | Blockets Z. |
| `state` | `u32` | 20 | Blocktillstånds-id vid körning. |
| `fluid` | `u32` | 24 | Vätskans register-id. |
| `amount` | `i32` | 28 | Mängd vätska, 1 till 8. |
| `flags` | `u32` | 32 | Bit 0: källa. En icke-källa med mängden 8 faller. |
| `reserved` | `u32` | 36 | Noll. |

### FluidSpreadCall

Ett mål som valts för spridning under en schemalagd vätsketick. 56 byte, justerat till 8.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | Världens handtag. |
| `x` | `i32` | 8 | Ursprungets X. |
| `y` | `i32` | 12 | Ursprungets Y. |
| `z` | `i32` | 16 | Ursprungets Z. |
| `to_x` | `i32` | 20 | Målets X. |
| `to_y` | `i32` | 24 | Målets Y. |
| `to_z` | `i32` | 28 | Målets Z. |
| `state` | `u32` | 32 | Ursprungets blocktillstånds-id vid körning. |
| `to_state` | `u32` | 36 | Målets blocktillstånds-id vid körning. |
| `fluid` | `u32` | 40 | Föreslaget register-id för vätskan. |
| `amount` | `i32` | 44 | Föreslagen mängd vätska. |
| `flags` | `u32` | 48 | Bit 0: föreslagen källa. |
| `direction` | `u32` | 52 | Riktning: 0 ned, 2 norr, 3 söder, 4 väster, 5 öster. |

### FluidTickAnswer

Beslutet för en schemalagd vätsketick. 20 byte, justerat till 4.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `action` | `u32` | 0 | 0 vanilla, 1 behåll, 2 åsidosätt. Andra fält ignoreras om inte åsidosättning sker. |
| `drop_off` | `i32` | 4 | Mängd som förloras per block, 1 till 8. |
| `slope` | `i32` | 8 | Största sökavstånd för lutning, 1 till 4. |
| `delay` | `i32` | 12 | Grundfördröjning, 1 till 1200 tickar. Vanillas multiplikator för lava gäller fortfarande. |
| `converts` | `u32` | 16 | 0 eller 1: om två angränsande källor kan skapa en källa. |

### Merchant

Handlaren vars handelsmeny en spelare har öppen, som den var när anropet gjordes. 24 byte, justerat till 8.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | Handlarens entitetshandtag. |
| `xp` | `i32` | 8 | En bybos handelserfarenhet, 0 för en vandrande handlare. |
| `level` | `i32` | 12 | En bybos nivå, 1 till 5, 0 för en vandrande handlare. |
| `flags` | `u32` | 16 | Bitar: 1 en bybo, inte en vandrande handlare; 2 den har en arbetsplats. |
| `reserved` | `u32` | 20 | Noll. |

### FoodStatus

En spelares matnivå och mättnad. 8 byte, justerat till 4.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `food` | `i32` | 0 | Matnivå från 0 till 20. |
| `saturation` | `f32` | 4 | Mättnad från 0 upp till matnivån. |

### ExperienceStatus

En spelares erfarenhet i början av återanropet. 12 byte, justerat till 4.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `level` | `i32` | 0 | Nuvarande nivå. |
| `progress` | `f32` | 4 | Andelen av mätaren som är fylld mot nästa nivå. |
| `total` | `i32` | 8 | Den lagrade räknaren `XpTotal`, oberoende av nivån och framsteget. |

### WorldInfo

En inläst värld och dess bygghöjd. 16 byte, justerat till 8.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | Världens handtag. |
| `min_y` | `i32` | 8 | Lägsta Y för ett block. |
| `height` | `i32` | 12 | Hur många block hög den är: högsta Y för ett block är `min_y + height - 1`. |

### PluginLimits

Vad ett plugins kod får använda på den här servern. 16 byte, justerat till 8.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `memory_bytes` | `u64` | 0 | Hur mycket minne det får ha, i byte. Behöver det mer stoppas det. |
| `stack_bytes` | `u64` | 8 | Hur mycket av stacken ett anrop får använda, i byte, 0 för ett native plugin, vars anrop använder serverns egen. Ett anrop som går djupare stoppas. |

### DataFolderStat

Det `data_folder_stat` hittade. 24 byte, justerat till 8.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `size` | `u64` | 0 | Filens storlek i byte, 0 för en mapp. |
| `modified` | `i64` | 8 | När den senast ändrades, i millisekunder sedan 1970. |
| `kind` | `u32` | 16 | En `DataFolderKind`. |
| `reserved` | `u32` | 20 | Noll. |

### AsyncWait

Vad `async_wait` ledde till. 16 byte, justerat till 8.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `op` | `u64` | 0 | Åtgärden, för `async_result`, eller 0 när inget kom. |
| `waited_ms` | `u32` | 8 | Hur länge servern hölls upp, i millisekunder, som det spelats in i indataloggen. `server_now_millis` förblir vad den var. |
| `end` | `u32` | 12 | En `AsyncWaitEnd`. |

### DataFolderSpace

Det `data_folder_space` hittade, allt i byte. 24 byte, justerat till 8.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `total` | `u64` | 0 | Hur stor disken är. |
| `free` | `u64` | 8 | Hur mycket av den som är ledigt, inräknat det systemet håller undan för sig självt. |
| `usable` | `u64` | 16 | Hur mycket av den servern kan fylla. |
