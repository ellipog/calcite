---
title: Typer
description: Alla enum-typer och postlayouter i plugin-API:et, med värden, fält och storlekar.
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
| `map_decoration_type` | 25 | Hur märken på kartor ser ut, för `live_map_mark`. |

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

### BlockMirror

Åt vilket håll ett blockurval speglas innan det vrids.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `none` | 0 | Lämna urvalet som det är. |
| `left_right` | 1 | Vänd Z, så att norr och söder byter plats. |
| `front_back` | 2 | Vänd X, så att öster och väster byter plats. |
| `upside_down` | 4 | Vänd Y, så att varje block som kan vara upp och ner vänds. |
| `upside_down_left_right` | 5 | Vänd Y och Z, som `upside_down` och `left_right` tillsammans. |
| `upside_down_front_back` | 6 | Vänd Y och X, som `upside_down` och `front_back` tillsammans. |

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

### BlockPlaceFlag

Hur ett eget block placerades eller togs bort, i `moved` i `BlockPlaceCall`. En bitmängd.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `piston` | 1 | En kolv flyttade det. |
| `skip_side_effects` | 2 | För `remove`: blocket togs bort med `skip_block_entity_sideeffects` från `BlockUpdate`, som `/setblock`, `/fill`, `/clone` och kolvar gör, så det som dess blockentitet innehåller släpps inte. |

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
| `entries` | 5 | Listar det som finns i en mapp efter namn, ett per rad: storleken i byte, -1 för en mapp, när det senast ändrades i millisekunder sedan 1970, och namnet, med ett mellanslag mellan dem. Länkar utelämnas. Sedan 1.22. |

### PackSource

Vad `resource_pack_publish` gör paketet av.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `file` | 0 | En färdig zip under `plugins/<id>/files/`, som serveras precis som den är. |
| `folder` | 1 | En mapp under `plugins/<id>/files/`, som Calcite zippar. Namn som börjar med en punkt utelämnas. |
| `zip` | 2 | En färdig zips byte, som serveras precis som de är. |
| `entries` | 3 | Filer som Calcite zippar: en namnlös NBT-compound från varje sökväg i paketet, till exempel `assets/minecraft/lang/en_us.json`, till dess innehåll som en bytearray. |
| `bundle` | 4 | En färdig zip i pluginens egen `assets/`-mapp, som serveras precis som den är: i dess `.calcite`-fil, eller i mappen för en plugin som servern bygger. En server före 1.35 svarar `bad_argument`. |

### SocketKind

Typerna av asynkrona socketar.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `tcp` | 0 | En TCP-anslutning. |
| `udp` | 1 | En UDP-socket. |
| `websocket` | 2 | En WebSocket-anslutning. |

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
| `callback` | 11 | Ett återanrop för ett eget block, ett eget föremål eller en egen entitetstyp, ett som dess `callbacks` anger, anropat på pluginen som registrerade typen. Målet är typens registerposthandtag. Indata är återanropets bit, ett `BlockCallback`, `ItemCallback` eller `EntityCallback`, som en little-endian u32, och sedan den layout som återanropet anger. Det körs på ticktråden, i blockets eller entitetens region, på tickbudgeten: `use`, `before_break`, `break` och `interact` när spelaren agerar, en entitets `tick` och sedan `physics` när dess tur slutar, dess `hurt` efter stridskedjan, och ett blocks `neighbor`, `place`, `tick` och `random_tick` när steget som orsakade dem slutar, i den ordning de orsakades. Det kan läsa och sätta blocken i sin region. Svaret är tomt, eller för `use`, `fall_on`, `before_break`, `interact`, `finish` och `release` en byte, 1 när pluginen hanterade det och mallens egen metod inte ska köras, eller för `drops`, `pick`, `stacked_on` och `stacked_on_me` stackar, eller för `hurt` en byte, 1 för att godta träffen, eller för `physics` en `Vec3`, eller för `neighbor`, `tick`, `random_tick` och `place` en fördröjning som en little-endian u32 på 1 till 72 000 tickar, som schemalägger en tick på blockets position när blocket där fortfarande har det tillståndet. Alla andra svar är ett fel, och ett anrop som misslyckas gör inget mer. |
| `dialog` | 12 | Spelarens första giltiga svar på en virtuell dialog, skickat bara till dess ägare på klientbudgeten. Målet är det virtuella objektets handtag. Indata är en NBT-compound med player (ett Long-spelarhandtag), button (en Int, nollbaserad) och fields (en compound av dialogens fält efter namn: en obetrodd String för ett textfält, det valda ID:t som String för ett val, 0 eller 1 som Byte för en kryssruta och en Float för ett skjutreglage). Dess returvärde är en status, inte ett paket. |
| `service_undo` | 13 | Ett tjänsteanrop som valt att delta ångrades. Levereras efter att det yttersta anropet slutat, i anropets omfång, med det ursprungliga tjänstehandtaget och indata. |
| `frame` | 14 | En rå protokollram på en anslutning som den här pluginen gjort anspråk på med `connection_translate`, eller dess besked om stängning eller godkänd inloggning. `target` packar protokolltillståndet (`target & 0xFF`), `FrameDirection` (`(target >> 8) & 0xFF`: 0 till servern, 1 till klienten, 2 stängd, 3 godkänd) och paket-id:t på tråden (`target >> 16`, eller 0 vid `closed` och `accepted`). Indata (`packet_read` eller `invocation_input`) är paketets kropp utan dess längd eller paket-id, tom vid `closed`, eller den färdiga NBT-profilen vid `accepted`. Använd `packet_cancel` för att släppa, `packet_replace` för att behålla samma paket-id med en ny kropp, `frame_replace` för att ändra både paket-id och kropp, och `frame_emit` för att skicka extra ramar i endera riktningen (bara `clientbound` vid `accepted`). Vid `closed` är anropet skrivskyddat. Om ett `frame`-anrop misslyckas eller får en trap stänger Calcite säkert och kopplar från klienten. |
| `live` | 15 | Ett anrop till pluginens liveinstans. Målet är en `LiveCall` och indata är det som anropet anger. |

### LiveCall

Det som servern anropar en liveinstans för, utöver anropen som alla pluginer får.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `start` | 1 | Världarna är öppna. Det är instansens första anrop, och det kommer igen efter ett fel eller en omladdning, före allt annat. Efter ett anrop som fick panik eller fick slut på tid eller minne är det en ny instans, eftersom den gamlas minne är frigjort. Efter ett som returnerade en negativ status är det samma instans med minnet kvar, som börjar om: `chunk_load`, `entity_load` och `player_join` kommer igen för allt som finns. Det som ett misslyckat anrop ändrade med `live_*`-funktionerna står kvar, och det som det bad de andra om, även `data_write`, kastas. Ingen indata. |
| `stop` | 2 | Instansens sista anrop, efter `save`: servern stannar, före sin sista sparning, eller pluginen laddas om. Om den nya versionen nekas efter det fortsätter den gamla, och samma instans får `start` igen. Ingen indata. |
| `level_tick` | 3 | En världs blockentiteter har tickat. Indata: världens handtag som en little-endian `u64`. |
| `tick_end` | 4 | Alla världar har tickat. Ingen indata. |
| `chunk_load` | 5 | En chunk med blockentiteter från pluginen är färdigladdad. Indata: världens handtag som en little-endian `u64`, chunkens X och Z som little-endian `i32`, och sedan för var och en av blockentiteterna X, Y och Z som little-endian `i32` och blocktillståndet som en little-endian `u32`. |
| `save` | 6 | Servern är på väg att spara allt, eller `stop` kommer härnäst: skriv det som har ändrats. Ingen indata. |
| `chunk_unload` | 7 | En chunk med blockentiteter från pluginen är inte längre färdigladdad: skriv det som har ändrats i den. Indata är som för `chunk_load`. |
| `use_block` | 8 | En spelare använder ett block, vilket block som helst med vad som helst i handen, innan blocket och det som handen håller gör något. Indata är `BlockUseCall`. Svara med byten 1 om det är hanterat, 2 när blocket ska användas fast spelaren smyger med något i en hand, vilket annars bara använder det som handen håller, eller 0. |
| `item_use_on` | 9 | En spelare använder ett av pluginens föremål på ett block som inte hanterade det. Indata är `BlockUseCall`. Svara med byten 1 om det är hanterat, eller 0. |
| `item_use` | 10 | En spelare använder det som handen håller i luften. Indata är `EntityInteractCall`, utan entitet. Svara med byten 1 om det är hanterat, eller 0. |
| `use_entity` | 11 | En spelare använder en entitet, vilken som helst med vad som helst i handen, innan entiteten gör något. Indata är `EntityInteractCall`. Svara med byten 1 om det är hanterat, eller 0. |
| `attack_block` | 12 | En spelare börjar bryta ett block. Indata är `BlockUseCall`. Svara med byten 1 om det är hanterat och blocket ska stå kvar, eller 0. |
| `attack_entity` | 13 | En spelare attackerar en entitet. Indata är `EntityInteractCall`. Svara med byten 1 om det är hanterat och entiteten inte ska skadas, eller 0. |
| `menu_click` | 14 | En spelare klickade i en meny som `live_menu_open` öppnade. Indata är `LiveMenuCall`. Pluginen flyttar stackarna och skickar menyn igen. |
| `menu_button` | 15 | En spelare tryckte på en knapp i en meny som `live_menu_open` öppnade. Indata är `LiveMenuCall`. |
| `menu_close` | 16 | En spelare stängde en meny som `live_menu_open` öppnade, lämnade, dog eller fick en annan meny öppnad i stället. Indata är `LiveMenuCall`. Det kommer efter att anropet som gjorde det har slutat. |
| `entity_load` | 17 | En entitet av en av pluginens typer kom in i en värld, ny eller med sin chunk, eller fanns där när instansen startade. Eller så skrevs dess data medan den fanns där, av `/data` eller något annat än pluginens egna liveanrop, så läs om det som är sparat med den. Indata är `LiveEntityCall`, sedan en little-endian `u32`: 1 när den redan fanns där och dess data skrevs, annars 0. För en som ett liveanrop skapade kommer det efter det anropet. |
| `entity_unload` | 18 | En entitet av en av pluginens typer lämnade en värld: dess chunk sparades, den tog sig till en annan värld eller den är borta för gott. Indata är `LiveEntityCall`, sedan 1 som en little-endian `u32` när den är borta för gott, annars 0. Då är det för sent att spara något med den. Använd `live_entity_keep` på det som måste finnas kvar, när det ändras. |
| `living_drops` | 19 | En mobb dog, innan det som den släpper finns där. Om ett liveanrop dödade den kommer det efter det anropet. Spelare och rustningsställ frågas det inte om. Indata är `LiveEntityCall`, skadetypens id med längden före som en little-endian `u32`, sedan på samma sätt varje stack. Svara med ingenting för att lämna det som släpps som det är, eller med byten 1 och sedan på samma sätt varje stack som mobben släpper i stället. |
| `reload` | 20 | Datapaketen lästes om: taggar, recept och resten kan skilja sig. Ingen indata. |
| `player_join` | 21 | En spelare anslöt och finns i världen, eller fanns där när instansen startade. Indata: spelarens handtag som en little-endian `u64`. |
| `player_leave` | 22 | En spelare är på väg att lämna och är inte sparad än: spelaren kan fortfarande läsas och ändras. Indata: spelarens handtag som en little-endian `u64`. |
| `payload` | 23 | En spelares klient skickade en egen payload på en kanal vars namnrymd är pluginens id, registrerad eller inte. Indata: spelarens handtag som en little-endian `u64`, kanalen med längden före som en little-endian `u32`, sedan data i payloaden. |
| `block_entity_data` | 24 | Servern lade NBT i en av pluginens blockentiteter: `/data`, `/setblock`, `/fill` och `/clone`, en struktur, eller föremålet den placerades från. Eller så kom den in i världen utan blockets `place`, med eller utan NBT, eftersom `strict` i `/setblock`, `/fill`, `/clone` och `/place template` utelämnar det. Anropet kommer efter blockets `place` när det finns ett, när steget som gjorde det slutar. Det som en struktur lade där har `calcite:placed`, en byte med värdet 1, även i en genererad chunk, tills `live_block_entity_write` lägger något annat där. Det som pluginens egen `live_block_entity_write` lägger där meddelas inte. Det som en annan plugin lägger där meddelas sedan 1.173. Indata: världens handtag som en little-endian `u64`, X, Y och Z som little-endian `i32` och blocktillståndet som en little-endian `u32`, sedan det som den innehåller nu, så som `live_block_entity_read` ger det. |
| `container_read` | 25 | En hopper, hopper-minecart, dropper eller crafter vill lägga en stack i ett av pluginens block vars definition har `container`, eller ta en ur det. Indata: världens handtag som en little-endian `u64`, X, Y och Z som little-endian `i32`, blocktillståndet som en little-endian `u32` och sidan det nås från som en little-endian `u32`. Svara med ingenting när det inte finns någon behållare nu. Annars svarar du med byten 1 och sedan, för varje plats som sidan når, i ordning, dess nummer och stackens längd som little-endian `u32` och stacken. Kommer även när en annan plugins instans når blocket med `live_container` och liknande, vilket kräver `container_shared`; anger den ingen sida är sidan 6, som gäller alla platser. |
| `container_may` | 26 | Om en stack får läggas i en plats som `container_read` gav, `canPlaceItem` och `canPlaceItemThroughFace`, eller tas ur den, `canTakeItem` och `canTakeItemThroughFace`. Indata är som för `container_read`, sedan platsen och 1 för att ta eller 0 för att lägga in som little-endian `u32`, och stacken: den som läggs in, eller hela stacken i platsen. Svara med byten 1 om det är tillåtet, eller 0. En plugin som svarar på `container_fits` får bara den här frågan för en stack som ska tas. |
| `container_set` | 27 | En plats som `container_read` gav innehåller nu en annan stack. Indata är som för `container_read`, sedan platsen som en little-endian `u32` och stacken. |
| `chunk_watch` | 28 | En spelares klient är på väg att få en chunk med blockentiteter från pluginen: använd `live_block_entity_write` på det som har ändrats i dem sedan dess, så får klienten det. Indata: spelarens handtag som en little-endian `u64`, sedan som för `chunk_load`. |
| `block_fit` | 29 | `/setblock` eller `/fill` är på väg att placera ett av pluginens block vars definition har återanropet `shape`, eller en struktur gjorde det nyss, `updateFromNeighbourShapes`. Indata: världens handtag som en little-endian `u64`, X, Y och Z som little-endian `i32` och blocktillståndet som en little-endian `u32`. Svara med tillståndet det får bland blocken omkring sig som en little-endian `u32`, eller ingenting för att lämna det som det är. Egenskaper som kommandot anger behåller sina värden. |
| `projectile_hit` | 30 | En projektil träffade ett block, vilket som helst, när ett av pluginens block har återanropet `projectile`. Det kommer när steget som gjorde det slutar: ett kastat föremål är borta då, och det som blev av det har hänt, fast ingenting blev av det när blockets definition har det i `absorbs`. Indata: världens, projektilens och dess ägares handtag som little-endian `u64`, det sista 0 när det inte är en spelare här, blockets X, Y och Z som little-endian `i32`, dess tillstånd och sidan som little-endian `u32`, var den träffade som tre little-endian `f64`, projektilens typ med längden före som en little-endian `u32`, sedan stacken som ett kastat föremål eller en pil är, om det finns någon. |
| `block_entity_read` | 31 | Servern är på väg att läsa en av pluginens blockentiteter: `/data`, `/clone`, `/loot`, `/execute if`, eller en spelare som sparar ett strukturblock, plockar blocket med dess data eller kopierar det med F3+I. Använd `live_block_entity_write` på det som har ändrats i den. Sedan 1.173 kommer det också före en annan plugins `live_block_entity_read`, som kan ske mitt i ett tick. Ett strukturblock som redstone får att spara hittar det som skrevs senast. Indata är som för `block_fit`. Inget svar. |
| `block_mined` | 32 | En spelare bröt ett block, direkt efter att `mineBlock` slet på det som spelaren håller och innan blocket släpper något. Indata: spelarens och världens handtag som little-endian `u64`, X, Y och Z som little-endian `i32`, tillståndet blocket hade som en little-endian `u32`, 1 som en little-endian `u32` när `mineBlock` anropades eller 0 i kreativt läge, och sedan stacken som nu finns i spelarens huvudhand. Inget svar. |
| `entity_hit` | 33 | En spelares attack träffade en levande entitet, eller ett spjuts stöt gjorde det, precis före vapnets `hurtEnemy`: skadan är gjord, men vapnet är inte slitet än. Handen är den med vapnet. Ett rustningsställ kan inte läsas eller ändras under anropet. Indata är `EntityInteractCall`. Inget svar. |
| `entity_seen` | 40 | En spelare börjar se en entitet vars `live_entity_spawn_data` bad om det. Indata är `LiveEntityCall`, sedan spelarens handtag som en little-endian `u64`. Svara med den payload spelaren får med den, eller ingenting för en som inte ska få mer än paketen för en vanlig entitet. |
| `entity_dismount` | 41 | En ryttare lämnade en entitet av en av pluginens typer: av sig själv, genom pluginen eller när någon av dem togs bort. Indata är `LiveEntityCall` för fordonet, ryttarens handtag som en little-endian `u64`, sedan var servern sätter ryttaren som en `Vec3`. Svara med ingenting, eller med en `Vec3` för att sätta ryttaren där i stället, även en spelare. Svaret används inte om fordonet eller ryttaren är borta då. Orsakades det av ett liveanrop från pluginen kan `live_event` ta det innan det anropet slutar, och annars kommer det efteråt. |
| `entity_save` | 42 | En entitet av en av pluginens typer är på väg att sparas, med sin chunk, världen, spelaren som rider den eller i en struktur, eller att tas till en annan dimension. Eller så är dess data på väg att läsas, av `/data`, `nbt=` i en väljare och liknande, vilket frågar högst en gång per tick. Ett liveanrop kan inte göras inuti ett annat, så det som ett liveanrop läser eller kör får det som sparades senast. Indata är `LiveEntityCall`. Svara med det som ska sparas med den från och med nu, så som `live_entity_keep` tar det, eller ingenting för att lämna det som det är. |
| `entity_tick` | 43 | En entitet av en typ som `live_entity_watch` bad om är på väg att ticka, oavsett om den rider eller inte. Indata är `LiveEntityCall`. Inget svar. |
| `item_come` | 44 | En föremålsentitet med ett av pluginens föremål kom in i en värld, ny eller med sin chunk, där `live_entity_watch` bad om det, och ingen klient har den än. Pluginen kan ta bort den med `live_entity_remove` och sätta en egen entitet där. Indata är `LiveEntityCall`. Inget svar. |
| `craft` | 45 | Det som ett tillverkningsrutnät ger med ett recept av någon av pluginens `recipe_serializer`-typer vars definition har `crafting`, `matches` och `assemble` i `CustomRecipe`: i en arbetsbänk, i en spelares eget rutnät eller i en crafter, före recepten efter det i recepthanterarens ordning. Indata: rutnätets bredd och höjd som little-endian `u32`, beskuret till innehållet som `CraftingInput` är, receptets id med längden före som en little-endian `u32`, sedan på samma sätt varje plats stack, rad för rad, med antalet 1. Svara med stacken det ger, eller ingenting när det inte passar. Svaret behålls för samma rutnät tills recepten läses om eller instansen startar om, så det får inte bero på något annat. |
| `map_mark_check` | 46 | En karta som någon har i handen ritades om där ett av pluginens märken finns, `checkBanners`. Pluginen kan ändra märket med `live_map_mark` eller ta bort det med `live_map_unmark` när det som det stod för inte finns där längre. Det kommer med kolumnen av block som märket sattes på, strax efter att den har ritats, för en karta som inte är låst och i en dimension utan tak. Indata: världens handtag som en little-endian `u64`, kartans id som en little-endian `i32`, märkets nyckel med längden före som en little-endian `u32`, sedan dess data. Inget svar. |
| `container_fits` | 60 | `container_may` för en stack som ska läggas in, frågat en gång för alla platser: vilka av dem som `container_read` ger får stacken läggas i, enligt `canPlaceItem` och `canPlaceItemThroughFace`. Indata är som för `container_read`, sedan stacken. Svara med byten 1 och sedan numren på de platserna som little-endian `u32` i valfri ordning, inga om den inte får läggas någonstans. Utelämna en plats som inte har rum för den nu, eftersom ingenting skulle hamna där ändå. En hopper frågar det här först och läser bara behållaren när det finns en plats. Där blocket inte är en behållare på den sidan svarar du bara med byten 1. En plugin som svarar med ingenting eller 0 får från och med då frågan `container_may` för varje plats i stället, tills instansen startar om. Svara därför för alla pluginens behållare eller för inga. |
| `storage_read` | 61 | En annan plugins instans läser resurslagret i ett av pluginens block vars definition har `storage`, med `live_storage_read`. Indata: världens handtag som `u64`, X, Y och Z som `i32`, blocktillståndet som `u32`, sidan som `u32` (6 när ingen anges) och resurstypen som `u32` (`StorageKind`), alla little-endian. Svara ingenting när blocket inte har ett lager av den typen på den sidan, annars byten 1 och sedan varje vy med sin längd före som `u32`: variantens längd som `u32`, varianten, och mängden och kapaciteten som `i64`. En variant är tom när det inte finns någon resurs, och alltid för energi. Annars är den resursens körtids-ID som `u32`, följt av en namnlös binär NBT-compound om den har komponenter. |
| `storage_move` | 62 | En annan plugins instans lägger in en resurs i, eller tar ut den ur, ett av pluginens block vars definition har `storage`, med `live_storage_move`. Indata som för `storage_read`, sedan det mesta som ska flyttas som `i64`, 1 för att ta ut eller 0 för att lägga in som `u32`, 1 för att bara simulera eller 0 för att flytta som `u32`, och varianten, alla tal little-endian. Bara samma resurs med samma komponenter flyttas. Svara med mängden som flyttades, eller skulle flyttas, som `i64`. Ändra ingenting vid simulering. Kontrollera först och skriv sist: anroparen får `service_failed` när anropet misslyckas, även om resursen redan har flyttats. Jämför komponenter som NBT och inte byte för byte, eftersom nycklarna kan komma i vilken ordning som helst. Utan komponenter finns ingen compound, och en tom compound är ogiltig. Svara 0 när inget flyttas: uteblivet svar på en verklig flytt räknas som ett misslyckande. |
| `storage_slot_move` | 63 | En annan plugins instans lägger in en resurs i, eller tar ut den ur, en enda plats eller tank i ett av pluginens block vars definition har `storage`, med `live_storage_slot_move`. Indata som för `storage_move`, med platsen som `u32` i little-endian före varianten. Platserna räknas från 0 i den ordning som pluginen listar sina vyer i `storage_read` för samma sida, så ta med tomma också: en plats måste behålla sitt nummer. Svara bara byten 0, och flytta ingenting, när lagret inte går att nå plats för plats, annars byten 1 och mängden som flyttades, eller skulle flyttas, som `i64` i little-endian: 0 för en plats som inte finns. Resten är som för `storage_move`. |
| `item_storage_read` | 64 | En annan plugins instans läser med `live_item_storage_read` vad ett av pluginens föremål innehåller, när definitionen har `storage`. Indata: typen som `u32` i little-endian (`StorageKind`), sedan en stack med ett föremål, som i live-anropen. Svara som för `storage_read`: ingenting när föremålet inte innehåller något av den typen, annars byten 1 och vyerna. |
| `item_storage_move` | 65 | En annan plugins instans frågar med `live_item_storage_move` vad ett av pluginens föremål blir till när en resurs läggs i eller tas ut, när definitionen har `storage`. Indata: typen som `u32` (`StorageKind`), det mesta som ska flyttas som `i64`, 1 för att ta ut eller 0 för att lägga in som `u32`, stacken med ett föremål med sin längd före som `u32`, och varianten som för `storage_move`, alla tal little-endian. Svara ingenting när föremålet inte innehåller något av den typen, annars byten 1, mängden som flyttades som `i64` och stacken så som den är då, med ett föremål eller tom. Ändra inget annat: anroparen får kasta svaret, och då har inget hänt. |

### LiveWatch

Det som `live_entity_watch` ber om, bitar att kombinera.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `come` | 1 | `entity_load` och `entity_unload` för dem, som för pluginens egna. |
| `tick` | 2 | `entity_tick` före var och en av deras tickar. |
| `items` | 4 | För `minecraft:item`, och ensam: `item_come` för varje med ett av pluginens föremål. |

### StorageKind

Vad ett lager innehåller, för `live_storage_read` och `live_storage_move`, och för ägarens anrop `storage_read` och `storage_move`.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `item` | 1 | Föremål: en variant är föremålets körtids-ID med valfria komponenter, och mängder är antal. |
| `fluid` | 2 | Vätskor: en variant är vätskans körtids-ID med valfria komponenter, och mängder är droplets, 81000 per hink. |
| `energy` | 3 | Energi: varianter är tomma, och mängder och kapaciteter är energienheter. |

### LiveUpdate

Det som `live_block_update` meddelar.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `neighbors` | 0 | `updateNeighborsAt`: de sex blocken omkring det. |
| `neighbors_except` | 1 | `updateNeighborsAtExceptFromFacing`: blocken omkring det utom det på `side`. |
| `comparators` | 2 | `updateNeighbourForOutputSignal`: komparatorerna som läser det. |
| `one` | 3 | `neighborChanged` för blocket självt. |
| `clients` | 4 | `sendBlockUpdated`: blocket och dess blockentitet skickas igen. |
| `shapes` | 5 | `updateNeighbourShapes`: blocken omkring anpassar sig till tillståndet `source` där. |
| `indirect` | 6 | `updateIndirectNeighbourShapes`: blocken som tillståndet `source` där når längre bort, som redstonestoft gör. |

### LiveSignal

Vilken redstonesignal `live_signal` läser.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `best` | 0 | `getBestNeighborSignal`: den starkaste signalen som blocken omkring ger det. |
| `from` | 1 | `getSignal`: det som blocket på positionen ger ett block på dess andra sida sett från `side`. |
| `direct_from` | 2 | `getDirectSignal`, som `from`. |
| `direct_to` | 3 | `getDirectSignalTo`: den starkaste direkta signalen som blocken omkring ger det. |
| `analog` | 4 | `getAnalogOutputSignal`: det som en komparator på `side` läser av det. |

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
| `neighbor` | 1 | `neighborChanged`: ett block bredvid ändrades. Efter mallens egen metod, medan blocket fortfarande har det tillståndet. Indata är `BlockNeighborCall`, och för en liveinstans följer ändringens `BlockPos` efter den. |
| `tick` | 2 | `tick`: en tick som schemalagts på dess position kördes. Efter mallens egen. Indata `BlockTickCall`. |
| `random_tick` | 4 | `randomTick`: det fick ett slumptick. Dess tillstånd tickar slumpmässigt. Efter mallens egen. Indata `BlockTickCall`. |
| `use` | 8 | `useWithoutItem` och `useItemOn`: en spelare använde det. Före mallens egen. Indata `BlockUseCall`. |
| `break` | 16 | `playerDestroy`: en spelare bröt det. Efter mallens egen. Indata `BlockBreakCall`. |
| `place` | 32 | `onPlace`: det placerades. Efter mallens egen. Indata `BlockPlaceCall`. |
| `remove` | 64 | Blocket ersattes av ett annat block. Indata är `BlockPlaceCall`, där `state` är tillståndet det hade och `old` är det som står där nu. När `moved` har `skip_side_effects` ska det inte släppa något av det som det innehåller. |
| `shape` | 128 | `updateShape`: ett block bredvid ändrade form. Efter mallens egen metod. Indata är `BlockNeighborCall`, där `source` är blocket där och `orientation` är sidan det är på: 0 ned, 1 upp, 2 norr, 3 söder, 4 väster, 5 öster. |
| `inside` | 256 | `entityInside`: en entitets låda var inne i blockets utrymme under rörelserna i en tick, oavsett blockets form. En gång per block och tick, efter att entiteterna i världen har tickat, och för en spelare efter spelarens egen tick. Indata är `BlockEntityCall`. |
| `land` | 512 | En entitet rörde sig och det här är blocket den står på, `getOnPosLegacy`, oavsett om den föll eller inte: varje egen rörelse medan den står där. Efter samma tickar som `inside`. Indata är `BlockEntityCall`. |
| `step_on` | 1024 | `stepOn`: en entitet står på blocket när block verkar på entiteten, varje tick. Efter samma tickar som `inside`. Indata är `BlockEntityCall`. |
| `fall_on` | 2048 | `fallOn`: en entitet landade på blocket efter ett fall. Indata är `BlockEntityCall`, där `amount` är hur långt den föll. Anropet kommer innan fallet skadar, för allt utom en spelare efter samma tickar som `inside`. Svaret 1 stoppar skadan, och för en minecart skadan på dem som åker i den. Annars avgör blockets `fall_damage`, eller det som det räknas som med `counts_as`, vad som är kvar av fallet. Svaret ändrar ingenting för ett fallande block eller en TNT-minecart som exploderar. |
| `projectile` | 4096 | `onProjectileHit`: en projektil träffade blocket. Indata är `BlockEntityCall`, där `side` och `at` säger var, och `by` är spelaren som sköt den. Projektilen kan redan vara borta. |
| `minecart` | 8192 | En minecart körde längs blocket, när det är en räls: varje tick, och på den första rälsen i en tick med `minecart_improvements`. Efter samma tickar som `inside`. Indata är `BlockEntityCall`. |
| `neighbor_changed_entity` | 16384 | Det som en komparator läser av blocket bredvid, i norr, söder, väster eller öster, ändrades, som när stackarna i en behållare gör det. Indata är `BlockNeighborCall`, där `source` är blocket där, och för en liveinstans följer dess `BlockPos`. |
| `before_break` | 32768 | `playerWillDestroy`: en spelare är på väg att bryta blocket, och det och dess blockentitet finns kvar. Indata är `BlockBreakCall`. Svaret 1 gör att blocket står kvar som pluginen lämnade det, utan att något släpps, som när `removeBlock` inte ändrar något. |
| `drops` | 65536 | `getDrops`: blocket är på väg att släppa det som det släpper, i stället för sin loot table, när `block_drops` är på. Indata är `BlockEntityCall`, där `entity` är den som bröt det eller 0 och `amount` är radien på explosionen som gjorde det eller 0. Sedan följer verktyget, en stack som livefunktionerna tar dem, eller ingenting. När en spelare bryter blocket finns det och dess blockentitet kvar. Annars kommer anropet när steget slutar, före blockets eget `remove`. Svara med varje stack som ska släppas, med längden före som en little-endian `u32`. Ett anrop som misslyckas släpper det som loot table säger. Om det tas med `live_event` besvaras det inte: då släpper pluginen stackarna själv. |
| `pick` | 131072 | `getCloneItemStack`: en spelare plockar blocket med mittenknappen. Indata är `BlockEntityCall`, där `entity` är spelaren och `amount` är 1 när dess data också ska med på stacken, annars 0. Svara med stacken med längden före som en little-endian `u32`, eller ingenting för ingen stack. Ett anrop som misslyckas ger tillståndets `picked`-föremål, eller annars blockets eget. |
| `open` | 262144 | `DoorBlock.setOpen`: en mobb eller en wind charge öppnar eller stänger blocket, när definitionen har `door`. Indata är `BlockEntityCall`, där `entity` är mobben eller 0 och `amount` är 1 för att öppna och 0 för att stänga. Pluginen sätter blocket, spelar upp dess ljud och skickar dess spelhändelse. Utan det här återanropet sätts bara `open`. |

### EntityCallback

En egen entitetstyps återanrop, en bit vardera, som dess definitions `callbacks` anger dem.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `tick` | 1 | Dess tick, efter mallens egen. Indata `EntityTickCall`. |
| `physics` | 2 | Dess rörelse och fysik. Indata `EntityPhysicsCall`. Körs efter `tick`; svara med en `Vec3` för rörelse som tar hänsyn till kollisioner, eller inget för att stå still. |
| `collide` | 4 | Kollision med andra entiteter, även de som rider på den. Indata är `EntityCollideCall`. Rapporterar bara överlappningar, utan knuffar. |
| `interact` | 8 | En spelares interaktion med den, före mallens egen. Indata `EntityInteractCall`. |
| `hurt` | 16 | När den skadas. Indata `EntityHurtCall`. Körs efter stridskedjan; 1 godtar träffen, och 0 eller inget svar ignorerar den. |

### ItemCallback

Ett eget föremåls återanrop, en bit var, så som definitionens `callbacks` anger dem. Vart och ett anropas när en spelare agerar, och `dispense` när en dispensers tick slutar, på tickbudgeten.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `use_tick` | 1 | `onUseTick`: en spelare fortsatte att använda föremålet i en tick, innan den ticken dras från det som återstår. Partiklarna och ljudet från något ätbart kommer först, och en stack med `minecraft:kinetic_weapon` får inte anropet. Indata är `ItemUseCall`. |
| `finish` | 2 | `finishUsingItem`: användningen varade alla sina tickar. Indata är `ItemUseCall`. Svara 1 när pluginen gjorde det som föremålet gör, och då blir det som handen håller efter anropet kvar där. Annars förbrukas det som dess `minecraft:consumable` säger. Nedkylningen och `minecraft:use_remainder` kommer efteråt i båda fallen. |
| `release` | 4 | `releaseUsing`: spelaren släppte föremålet innan användningen var slut, och håller fortfarande samma föremål. Indata är `ItemUseCall`. Svara 1 när det gjorde något, och då följer nedkylningen och `minecraft:use_remainder`. |
| `stacked_on` | 8 | `overrideStackedOnOther`: en spelare klickade på en plats med föremålet på markören. Indata är `ItemClickCall`. Svara med ingenting för klickets egen effekt, eller med det som platsen och sedan markören ska hålla i stället, var och en som en stack med längden före som en little-endian `u32`. En ändring som platsen inte tillåter görs inte, och klicket gör ingenting. |
| `stacked_on_me` | 16 | `overrideOtherStackedOnMe`: en spelare klickade på en plats där föremålet ligger, med en annan stack eller ingenting på markören, och den stacken tog inte klicket. Indata och svar är som för `stacked_on`. |
| `dispense` | 32 | `DispenseBehavior.execute`: en dispenser valde föremålet för att släppa ut det. Indata är `ItemDispenseCall`. Svara 1 när ett föremål i stacken är förbrukat, och då följer en dispensers ljud och rök. Annars händer det som `minecraft:dispense_behavior` säger. |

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

### TeleportRelative

Vilka delar av teleporteringen som är relativa när händelsen börjar. En bitmängd.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `x` | 1 | Flytta i förhållande till spelarens nuvarande X-koordinat. |
| `y` | 2 | Flytta i förhållande till spelarens nuvarande Y-koordinat. |
| `z` | 4 | Flytta i förhållande till spelarens nuvarande Z-koordinat. |
| `yaw` | 8 | Vrid i förhållande till spelarens nuvarande blickvinkel i sidled. |
| `pitch` | 16 | Vrid i förhållande till spelarens nuvarande blickvinkel i höjdled. |
| `velocity_x` | 32 | Behåll hastigheten längs X-axeln. |
| `velocity_y` | 64 | Behåll hastigheten längs Y-axeln. |
| `velocity_z` | 128 | Behåll hastigheten längs Z-axeln. |
| `rotate_velocity` | 256 | Rotera hastighetsvektorn efter ändringen av blickvinkeln i sidled och höjdled innan hastigheten förs över. |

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

### LootAction

Vad insticksprogrammet som reserverade behållaren begär när en spelare öppnar den.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `none` | 0 | Neka öppningen eller dra tillbaka en tidigare begäran. |
| `resume` | 1 | Återuppta en sparad vy utan att slumpa fram nytt byte. |
| `roll` | 2 | Slumpa fram byte ur tabellen åt den här spelaren. |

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
| `natural` | 0 | Naturlig spawning, inklusive patruller, phantoms, belägringar, katter och kringresande handelsmän. |
| `spawner` | 1 | En spawner eller trial spawner. |
| `spawn_egg` | 2 | Ett spawnägg. |
| `breeding` | 3 | Avel, kläckning, eller en shulker eller allay som skapar en till. |
| `command` | 4 | Ett kommando. |
| `plugin` | 5 | En plugin. |
| `chunk_generation` | 6 | Chunkgenerering, inklusive strukturerna i dem. |
| `structure` | 7 | En struktur som placeras i världen, till exempel med `/place`. |
| `conversion` | 8 | En annan entitet som omvandlas, som en zombiebybo som botas. |
| `other` | 9 | Allt annat, som ett släppt föremål, en projektil, ett fallande block, en golem som byggs eller en räd. |

### OrbSource

Belöningen som skapade ett erfarenhetsklot. Senare versioner kan lägga till fler.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `bottle` | 0 | En erfarenhetsflaska gick sönder. |
| `trade` | 1 | En handlare gav en belöning för en affär. |
| `breeding` | 2 | Djur parade sig. |
| `fishing` | 3 | En spelare drog in en fångst. |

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
| `complete` | 9 | Skapar en oberoende chunk från luft med biomer och terrängdetaljer. Calcite beräknar höjdkartor. Verktygen hoppar över den första spawningen av mobbar i vanilla och jämför entiteterna som generatorn ger. Bara i generatorverktygen. |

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

### WorldFlag

Vad som gäller i en värld, som bitarna i `WorldState.flags`. En bitmängd.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `raining` | 1 | Det regnar, så som `weather_change` anger det. Spelarna ser regnet tillta under ungefär fem sekunder. |
| `thundering` | 2 | Åskan är på, så som `weather_change` anger det. Den syns bara medan det också regnar. |
| `has_weather` | 4 | Världen kan ha väder. Utan den här biten varken regnar eller åskar det. |
| `has_clock` | 8 | Världen har en klocka som tiden följer. |
| `fixed_time` | 16 | Världens typ håller himlen vid en och samma tid, som Nethers och Ends gör. Ends klocka går ändå. |
| `time_running` | 32 | Klockan går: den är inte pausad och spelregeln `advance_time` är på. `/tick freeze` räknas inte, även om klockan står stilla då. |
| `hardcore` | 64 | Serverns värld är i hardcoreläge. |
| `pvp` | 128 | Spelare kan skada varandra. |
| `spawning` | 256 | Mobbar dyker upp av sig själva. |

### WorldStateField

Vad en `world_state_change`-händelse gäller, och därmed vad dess `before` och `after` innehåller. Senare versioner kan lägga till fler.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `time` | 0 | `WorldState.time`, flyttad på annat sätt än att tiden går. |
| `weather` | 1 | Bitarna `raining` och `thundering` från `WorldFlag`: 0 klart, 1 regn, 3 åska, 2 åska utan regn, som spelarna ser som klart. |
| `difficulty` | 2 | `WorldState.difficulty`. |
| `pvp` | 3 | Om spelare kan skada varandra, 0 eller 1. |
| `spawning` | 4 | Om mobbar dyker upp av sig själva, 0 eller 1. |
| `time_running` | 5 | Om klockan går, 0 eller 1, vilket `/tick freeze` inte ändrar. |

### StateCause

Vad som ändrade en världs tillstånd eller en spelregel. Senare versioner kan lägga till fler.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `command` | 0 | Ett kommando, oavsett vem som körde det. |
| `sleep` | 1 | Spelare sov genom natten. |
| `cycle` | 2 | Vädrets egen cykel. |
| `plugin` | 3 | Ett `world_set_*`-anrop från en plugin. |
| `client` | 4 | En operatör, från menyerna i sitt spel. |
| `management` | 5 | Hanteringsservern. |
| `test` | 6 | Ett speltests miljö. |

### BlockFlag

Det som gäller för ett blocktillstånd, som bitarna i `BlockInfo.flags`. Testa bitarna du behöver, eftersom senare versioner kan sätta fler. En bitmängd.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `air` | 1 | Luft, grottluft eller tomrumsluft. |
| `solid` | 2 | Solitt enligt spelets egna regler, mest efter hur stor dess kollisionsform är: en platta är det och en matta är det inte. |
| `replaceable` | 4 | Ett block som placeras där tar dess plats, som med kort gräs och vatten. |
| `liquid` | 8 | Vatten, lava eller en bubbelpelare. Ett vattenfyllt block är det inte, även om det har en `fluid`. |
| `fluid_source` | 16 | Vätskan i det är en källa. |
| `full_cube` | 32 | Alla sex kollisionsytorna motsvarar sidorna på ett helt block. |
| `opaque` | 64 | En hel kub som döljer det som finns bakom, som sten gör och glas inte gör. |
| `conductor` | 128 | Redstoneström går genom det. |
| `needs_tool` | 256 | Det släpper ingenting om det inte förstörs med rätt verktyg. |
| `lava_burns` | 512 | Lava i närheten kan sätta eld på det. |
| `random_ticks` | 1024 | Det får slumpmässiga ticks, som grödor får. |
| `collides` | 2048 | Något kan stöta i det: dess kollisionsform är inte tom. |
| `falls` | 4096 | Det faller när inget håller det uppe, som sand, ett städ, byggnadsställningar och hängande spetsig droppsten gör. |
| `held_by_block_entity` | 8192 | Bara dess blockentitet hindrar en kolv från att flytta det, så `BlockInfo.push` är `blocked` fast själva blocket skulle gå att flytta, som en kista. Det som flyttar block med deras data kan ta det med sig. Obsidian eller ett block som säger att det är `immoveable` går inte. |

### PushReaction

Vad en kolv gör med ett block, för `BlockInfo.push`.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `moves` | 0 | Knuffar och drar det. |
| `pushes` | 1 | Knuffar det och drar det aldrig, som med glaserad terrakotta. |
| `breaks` | 2 | Förstör det. |
| `blocked` | 3 | Kan inte flytta det, som med obsidian, berggrund, en utskjuten kolv och de flesta block med en blockentitet. |

### BlockShapeKind

Vilken av ett blocks former som `block_shape` ger.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `collision` | 0 | Det entiteter stöter i. Vatten och lava har ingen. |
| `outline` | 1 | Det en spelare pekar på, ritat runt blocket de tittar på. |

### SoundSource

Vilken volyminställning ett ljud följer.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `master` | 0 | Huvudvolym. |
| `music` | 1 | Musik. |
| `records` | 2 | Jukeboxar och notblock. |
| `weather` | 3 | Väder. |
| `blocks` | 4 | Block. |
| `hostile` | 5 | Fientliga mobbar. |
| `neutral` | 6 | Vänliga mobbar. |
| `players` | 7 | Spelare. |
| `ambient` | 8 | Omgivning. |
| `voice` | 9 | Röst. |
| `ui` | 10 | Gränssnittet. |

### LiveClip

Vilken av ett blocks former en linje möter, `ClipContext.Block`.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `collider` | 0 | Dess kollisionsform. |
| `outline` | 1 | Dess kontur. |
| `visual` | 2 | Dess visuella form. |
| `fall_damage` | 3 | Dess kollisionsform, eller hela blocket där det nollställer fall. |

### LiveClipFluid

Vilka vätskor en linje möter, `ClipContext.Fluid`.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `none` | 0 | Inga. |
| `source` | 1 | Källor. |
| `any` | 2 | Alla. |
| `water` | 3 | Vatten. |

### LiveExplosion

Vad en explosion gör med block, `Level.ExplosionInteraction`.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `none` | 0 | Ingenting. |
| `block` | 1 | Förstör dem, som en säng gör. |
| `mob` | 2 | Förstör dem där mobbar får. |
| `tnt` | 3 | Förstör dem, som TNT gör. |
| `trigger` | 4 | Utlöser dem, som en wind charge gör. |

### LiveLight

Vilket ljus `live_light` läser.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `sky` | 0 | Himlens, inte mindre på natten. |
| `block` | 1 | Det som block ger. |
| `both` | 2 | `getMaxLocalRawBrightness`: det ljusare av de två, med himlens så mörkt som det är nu. |

### LiveEntities

Vilka entiteter `live_entities` ger. En bitmängd.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `players` | 1 | Spelare. |
| `items` | 2 | Föremålsentiteter. |
| `living` | 4 | Andra levande entiteter. |
| `own` | 8 | Entiteter av pluginens typer. |
| `others` | 16 | Resten. |

### LiveRemove

Hur `live_entity_remove` tar bort en entitet.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `discard` | 0 | Den är borta, som med `discard`. |
| `kill` | 1 | Den dör, som med `kill`, och släpper det som den släpper. |

### LivePlace

Hur `live_entity_place` flyttar en entitet.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `set` | 0 | `setPos` och dess rotation: klienter ser den röra sig dit. För en spelare ändras bara serverns sida. |
| `teleport` | 1 | `teleportTo`: klienter ser den där direkt. |

### LiveMover

Det som flyttar en entitet, `MoverType`.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `self` | 0 | Den själv. |
| `player` | 1 | En spelare. |
| `piston` | 2 | En kolv. |
| `shulker_box` | 3 | En shulkerlåda. |
| `shulker` | 4 | En shulker. |

### LiveField

Ett talfält för en entitet. Flaggor är 0 eller 1. Avstånd anges i block.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `on_ground` | 0 | Om den är på marken. |
| `fall_distance` | 1 | Hur långt den har fallit, i block. |
| `fire_ticks` | 2 | Hur många tickar den brinner. |
| `no_gravity` | 3 | Om tyngdkraften inte drar i den. |
| `air` | 4 | Dess luft, i tickar. |
| `invulnerable` | 5 | Om den inte kan skadas. |
| `silent` | 6 | Om den inte ger ifrån sig ljud. |
| `glowing` | 7 | Om den glöder. |
| `invisible` | 8 | Om den är osynlig. |
| `head_yaw` | 9 | Huvudets yaw, i grader. En av pluginens egna entiteter har den från att den sätts första gången, och den skickas som en levande entitets. Sparas inte. |
| `body_yaw` | 10 | Kroppens yaw, i grader. Den skickas inte, eftersom klienter räknar ut den själva, och gör ingenting för pluginens egna entiteter. |
| `health` | 11 | Dess hälsa, i halva hjärtan. |
| `item_age` | 12 | En föremålsentitets ålder, i tickar. |
| `pickup_delay` | 13 | Hur många tickar en föremålsentitet inte kan plockas upp. |
| `portal_cooldown` | 14 | Hur många tickar den inte kan använda en portal. |
| `exhaustion` | 15 | Det som läggs till en spelares utmattning, där 4 tar en poäng mättnad eller mat. |
| `no_physics` | 16 | Om den går genom block. |
| `sneaking` | 17 | Om den smyger. |
| `fire_immune` | 18 | Om eld inte skadar en föremålsentitet, en spelare eller en av pluginens egna entiteter. För spelare och pluginens egna entiteter sparas det inte. |
| `gliding` | 64 | Om en levande entitet glider, med eller utan elytra. Servern stoppar en spelare som inte kan glida vid spelarens nästa tick. |
| `closed` | 65 | Om ingenting kan sätta sig på den utom genom `live_entity_ride` med `force` eller `/ride`. Pluginens egna entiteter är alltid så. Sparas inte. |
| `shaken` | 66 | En båt eller en minecart skakar som en som träffas gör, med den här skadan, som sjunker med 1 per tick: den går sönder när nästa träff tar skadan över 40. |
| `sitting` | 67 | Om en varg, katt, papegoja eller nautilus är i sin sittande ställning. Sedan 1.175 även om en räv eller panda sitter. |
| `float_ticks` | 68 | Hur många tickar en spelare har svävat i luften, ensam och på det som spelaren styr: servern kastar ut den som svävar längre än 80. Sätt 0 varje tick för en som hålls uppe. |
| `furnace_fuel` | 69 | En ugn-minecarts bränsle, i tickar. |
| `step_height` | 70 | Grundvärdet för en levande entitets attribut step height, i block. Sparas. |
| `xxa` | 71 | Hur en mobb går åt vänster av sig själv, `xxa`, under 0 åt höger, tills den bestämmer sin nästa rörelse. |
| `zza` | 72 | Hur en mobb går framåt av sig själv, `zza`, under 0 bakåt, tills den bestämmer sin nästa rörelse. |
| `no_action_time` | 73 | Hur många tickar en levande entitet inte har gjort något: en mobb över 100 strövar inte omkring, och för de andra händer inget av det. |
| `breathes` | 74 | Hur en spelare andas: 0 som i vanilla, 1 även under vatten, som med vattenandning, 2 inte alls, som med ögonen under vatten, var spelaren än är. Sparas inte. |
| `unseen` | 75 | Om mobbar bara ser en spelare på högst 2 blocks avstånd, `getVisibilityPercent` 0. De som jagar spelaren eller är arga på spelaren släpper taget vid var sextonde av sina tickar. Sparas inte. |
| `box_width` | 76 | Bredden på en spelares låda, i block, i stället för det som kroppsställningen ger, eller 0 för att återgå till den. Sparas inte. |
| `box_height` | 77 | Höjden på en spelares låda, i block, i stället för det som kroppsställningen ger, eller 0 för att återgå till den. Sparas inte. |
| `box_eyes` | 78 | Hur många block över fötterna en spelares ögon är, i stället för det som kroppsställningen ger, eller 0 för att återgå till den. Sparas inte. |
| `heavy` | 79 | Om en spelare under vatten inte räknas som under det, `isUnderWater`, så att spelaren går där och inte börjar simma. Andningen och grävfarten går inte efter det. Sparas inte. |
| `damage_cooldown` | 80 | Hur många tickar till en levande entitet bara tar den skada som överstiger det som senast skadade den, `damageCooldownTime`: det räknas så länge talet är över 10. |
| `needs_sync` | 81 | Om dess plats och rörelse skickas vid nästa uppdatering, `needsSync`, även om det inte är dags för det än. |
| `fishing_max_distance` | 82 | Hur långt från fiskaren den här fiskekroken får vara, i block, över 0 och upp till 512. Den börjar på 32. Den nya gränsen kontrolleras vid nästa tick eller när linan vevas in. |
| `air_drag` | 83 | Skrivskyddat. Andelen av den lodräta hastigheten som behålls i luften, inklusive den aktuella justeringen av luftmotstånd för levande varelser. |
| `default_gravity` | 84 | Skrivskyddat. Tyngdaccelerationen i block per tick i kvadrat, även när tyngdkraften är avstängd. Aktuella attributmodifierare och det lägre värdet för en gruvvagn i vatten räknas med. |
| `gravity` | 85 | Skrivskyddat. Samma tal, eller 0 så länge tyngdkraften är avstängd. Effekter som långsamt fall räknas inte med. |
| `interested` | 86 | Om en räv eller varg lägger huvudet på sned. En räv med AI och utan ett levande mål slutar vid nästa tick. |
| `crouching` | 87 | Om en räv hukar sig. Med AI och utan ett levande mål slutar den vid nästa tick. |
| `sleeping` | 88 | Om en räv sover. Med AI väcks den av vatten, åskväder eller ett mål. |
| `pouncing` | 89 | Om en räv kastar sig över ett byte. Det ändrar bara dess ställning och får den inte att hoppa. |
| `faceplanted` | 90 | Om en räv sitter fast med huvudet i snön. Med AI kommer den loss efter ungefär 2 sekunder. |
| `defending` | 91 | Om en räv försvarar någon den litar på. Det upphör när den förlorar sitt mål. |
| `rolling` | 92 | Om en panda rullar. Det pågår i 32 tickar och tar sedan slut. |
| `on_back` | 93 | Om en panda ligger på rygg. |
| `sneezing` | 94 | Om en panda är på väg att nysa. Skriver du 0 avbryts det, och `sneeze_ticks` blir 0. |
| `sneeze_ticks` | 95 | Hur många tickar en panda har varit på väg att nysa, 0 till 20. Medan `sneezing` är på nyser den vid ticken efter 20. |
| `eating_ticks` | 96 | Hur många tickar en panda har ätit, 0 till 32767, eller 0 när den inte äter. Om den inte sitter, eller inte håller i något, slutar den vid nästa tick. |
| `unhappy_ticks` | 97 | Hur många tickar till en panda skakar på huvudet, 0 till 32767. |
| `lying` | 98 | Om en katt ligger ner. |
| `head_up` | 99 | Om en katt kopplar av med höjt huvud, som precis innan den lägger sig på en säng. |
| `rearing` | 100 | Om en häst, en åsna, en mula, en odöd häst eller en isbjörn står på bakbenen. En häst står kvar så tills du skriver 0, någon sätter sig på den eller den stegrar sig av sig själv. |
| `dashing` | 101 | Om en kamel eller nautilus rusar framåt. Skriver du 1 börjar väntetiden till nästa rusning, men djuret får ingen knuff framåt. |
| `dancing` | 102 | Om en allay eller piglin dansar. Skriver du 0 slutar den. Skriver du 1 dansar en piglin tills du stoppar den. `live_mob_spot_set` med en jukebox får en allay att börja. |
| `playing_dead` | 103 | Om en axolotl spelar död. Skriver du 1 för en med AI pågår det i 200 tickar, som efter ett slag. |
| `shivering` | 104 | Om en strider huttrar och går långsammare. Med AI kontrollerar den på nytt varje tick vad den står i. |
| `resting` | 105 | Om en fladdermus hänger och vilar. Med AI flyger den iväg när det inte finns ett fast block ovanför den. |
| `sniffer_state` | 106 | Vad en sniffer gör: 0 ingenting, 1 glädjer sig, 2 sniffar, 3 vädrar, 4 söker, 5 gräver, 6 reser sig upp. Det hörs när den övergår till 1, 2, 3 eller 6. När den gräver släpper den ett frö efter 120 tickar. |
| `golem_state` | 107 | Vad en koppargolem gör vid en kista: 0 ingenting, 1 tar ut ett föremål, 2 hittar inget att ta, 3 lägger in ett föremål, 4 har inte plats för det. |
| `wet` | 108 | Skrivskyddat. Om en varg är våt, tills den har skakat sig torr. |
| `max_temper` | 109 | Skrivskyddat. Det högsta temperament som en häst, kamel eller lama av den sorten kan ha. Ju närmare det värdet, desto lättare låter djuret sig tämjas. |
| `going_home` | 110 | Skrivskyddat. Om en sköldpadda är på väg till sin hemstrand. |
| `laying_egg` | 111 | Skrivskyddat. Om en sköldpadda gräver för att lägga sina ägg. |
| `school_size` | 112 | Skrivskyddat. Hur många fiskar det finns i stimmet som den här torsken, laxen eller tropiska fisken leder, den själv medräknad, eller 1. |
| `max_school_size` | 113 | Skrivskyddat. Hur många fiskar av den sorten ett stim kan ha. |
| `shearable` | 114 | Skrivskyddat. Om en sax skulle göra något nu, för ett får, en mooshroom, en bogged, en snögolem, en svavelkub eller en koppargolem. |
| `can_explode` | 115 | Skrivskyddat. Om en svavelkub har ett block som exploderar och inte är antänd än. |
| `aggressive` | 116 | Om en mobb är aggressiv, som när den anfaller: en zombie höjer armarna och ett skelett siktar. Med AI ändrar dess anfall det igen. |
| `screaming` | 117 | Om en enderman gapar och skriker i stället för att ge ifrån sig sina vanliga ljud. Med AI ändras det när den hittar eller förlorar ett mål. |
| `stared_at` | 118 | Om en enderman har märkt att en spelare stirrar på den. Med AI upphör det när den förlorar sitt mål. |
| `charging` | 119 | Om en vex rusar fram, en ghast är på väg att skjuta, eller en piglin eller pillager laddar sitt armborst. När du slår på det ändras bara hur mobben ser ut, och inget anfall startar. |
| `spell` | 120 | Trollformeln som en evoker eller illusioner visar: 0 ingen, 1 frammana vexar, 2 huggtänder, 3 färga ett får rött, 4 försvinna, 5 blända. Ingenting kastas. Med AI sätter slutet på nästa trollformel den till 0. |
| `celebrating` | 121 | Om en häxa, illager eller ravager firar, som angripare gör när en by faller. |
| `laser` | 122 | Om en guardians laser är på. Skriver du 1 riktas den mot guardianens mål, eller så får du `conflict` så länge den inte har något. |
| `portals` | 123 | Om en wither kan gå genom portaler. Det kan den bara om du slår på det, och det sparas inte. |
| `drinking_ticks` | 124 | Hur många tickar till en häxa dricker sin brygd, 0 till 32767, eller 0 när den inte dricker. Skrivning ger `conflict` så länge häxan inte dricker. |
| `laser_ticks` | 125 | Hur många tickar en guardian har anfallit, med början vid -10, och -10 när den inte anfaller. Lasern slås på vid 0 och träffar vid 80, eller vid 60 för en elder guardian. Skrivning ger `conflict` så länge den inte anfaller. |
| `dance_ticks` | 126 | Hur många tickar till en piglin dansar. Skriver du 0 slutar den, och med 2147483647 dansar den tills du stoppar den. |
| `ticks_outside_raid` | 127 | Hur nära en angripare är att lämna sin räd, 0 till 32767. Räden räknar upp medan angriparen är overksam utanför en by, och släpper den vid 30. |
| `gone_in_peaceful` | 128 | Skrivskyddat. Om svårighetsgraden fredlig tar bort en mobb av den här sorten. |
| `moving` | 129 | Skrivskyddat. Om en guardian simmar någonstans. |
| `active` | 130 | Skrivskyddat. Om en creaking är aktiv, som den blir när en spelare i närheten har tittat på den. |
| `drinking` | 131 | Skrivskyddat. Om en häxa dricker en brygd, även under den sista tick då räknaren står på noll. |

### LiveSlot

Var en entitet har en stack.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `main_hand` | 0 | Huvudhanden. |
| `off_hand` | 1 | Andra handen. |
| `feet` | 2 | Fötterna. |
| `legs` | 3 | Benen. |
| `chest` | 4 | Bröstet. |
| `head` | 5 | Huvudet. |
| `body` | 6 | Kroppen, till exempel en hästs rustning. |
| `saddle` | 7 | Sadeln. |
| `item` | 8 | Ett släppt föremål, föremålet i en visning eller ram, stapeln som plockas upp från en pil eller treudd, stapeln för ett litet eller stort eldklot eller det första `item`-fältet i en plugintyp. Före 1.93 bara det släppta föremålet och plugintypen: de andra gav `bad_argument`. |

### LiveActKind

Vad `live_act` gör.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `use_item_on` | 0 | Använder blocket på positionen och sedan stacken på det, som ett högerklick gör. |
| `use_item` | 1 | Använder stacken i luften. |
| `use_entity` | 2 | Använder entiteten och sedan stacken på den. |
| `attack_entity` | 3 | Slår entiteten. |
| `hit_block` | 4 | Börjar bryta blocket, som ett vänsterklick gör, utan att bryta det helt. |
| `break_block` | 5 | Bryter blocket med stacken, `ServerPlayerGameMode.destroyBlock`. |
| `place_only` | 6 | Använder stacken på blocket utan att använda blocket först. |
| `use_block` | 7 | Använder blocket med stacken, `useItemOn` och sedan `useWithoutItem`, och ingenting efter det, oavsett om spelaren smyger eller inte. |
| `eat` | 8 | Låter spelaren `entity` äta eller dricka ett föremål ur stacken direkt, `finishUsingItem`. Gör ingenting med mat som spelaren inte kan äta, eller med en stack som varken är mat eller dryck. Bara `entity` och slaget läses, och det som blir över och inte får plats i stacken får spelaren. |

### LiveMenuInput

Vad en spelare gjorde i en av pluginens menyer, `ContainerInput`.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `pickup` | 0 | Klickade på en plats. |
| `quick_move` | 1 | Klickade på en plats med shift. |
| `swap` | 2 | Tryckte på en siffertangent eller tangenten för andra handen över en plats. |
| `clone` | 3 | Klickade på en plats med mittenknappen. |
| `throw` | 4 | Tryckte på släpptangenten över en plats. |
| `quick_craft` | 5 | Drog över platser. |
| `pickup_all` | 6 | Dubbelklickade på en plats. |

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

### ProjectilePhase

Vad spelaren ska göra med föremålet.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `load` | 0 | Ladda ett armborst. |
| `launch` | 1 | Avfyra en salva eller skicka i väg en enskild projektil. |

### FishingHookState

Vad fiskekroken gör.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `flying` | 0 | Kroken är i luften. |
| `hooked` | 1 | Kroken har fastnat i en entitet. |
| `bobbing` | 2 | Kroken guppar i vattnet. |

### LiveRaidStatus

Hur det står till med en angripares räd.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `none` | 0 | Inte med i någon räd. |
| `ongoing` | 1 | Pågår fortfarande. |
| `victory` | 2 | Spelarna vann. |
| `loss` | 3 | Angriparna vann. |
| `stopped` | 4 | Avbruten. |

### QuitCause

Varför en spelare lämnade servern.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `disconnected` | 0 | Den andra änden stängde anslutningen eller den exakta orsaken är okänd. |
| `kicked` | 1 | Spelaren blev utsparkad, avstängd eller borttagen från listan över tillåtna spelare. |
| `timed_out` | 2 | Tidsgränsen för läsning eller svar på ett keep-alive-meddelande gick ut. |
| `fault` | 3 | Det gick inte att läsa, hantera eller koda ett paket. |
| `server` | 4 | Servern avslutade sessionen av något annat skäl, till exempel för många meddelanden. |
| `transferred` | 5 | Porten släppte vidare spelaren till en annan server. |
| `replaced` | 6 | Samma konto loggade in igen, här eller på en annan server i nätverket. |
| `idle` | 7 | Spelaren var inaktiv längre än servern tillåter. |

### FishingHookProgress

En förändring medan fiskekroken flyter i vattnet. Senare versioner kan lägga till fler.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `lured` | 0 | En fisk börjar närma sig kroken. |
| `bite` | 1 | En fisk nappar. Spelaren kan veva in den. |
| `missed` | 2 | Fisken släppte taget innan spelaren vevade in den. |

### HealSource

Vad som återställer hälsan i `entity_heal`. Senare versioner kan lägga till fler.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `regeneration` | 0 | Regenereringseffekten ger entiteten hälsa tillbaka. |
| `passive` | 1 | En mobb återfår hälsa på egen hand. |
| `wither_spawn` | 2 | En wither återfår hälsa när den dyker upp. |
| `instant_effect` | 3 | En omedelbar effekt återställer hälsan. |
| `peaceful` | 4 | En spelare återfår hälsa för att svårighetsgraden är inställd på Fridfull. |
| `food` | 5 | En spelare återfår hälsa genom mat eller mättnad. |
| `interaction` | 6 | En spelare matar eller reparerar en mobb. |
| `wither_skull` | 7 | En witherskalle dödar en entitet och ger skytten hälsa tillbaka. |

### LiveExplodeFlag

Det som `flags` i `live_explode_with_source` består av. Senare versioner kan lägga till fler.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `include_source` | 1 | Explosionen kan också skada och knuffa undan källan. Vanliga skyddsregler gäller. |
| `require_owner` | 2 | Skadan från antänd TNT eller en projektil tillskrivs ägaren som är inläst i samma värld. Om ägaren saknas nekas explosionen. |

### PauseHold

De två särskilda värdena för `ticks` i `server_pause_hold`.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `release` | 0 | Återkallar den här pluginens begäran. |
| `until_released` | 4294967295 | Gäller tills pluginen återkallar den. |

### NetPayloadKind

Orsaken till nätverksanropet. Senare versioner kan lägga till fler fall, men indata som redan har ett av dem behåller det.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `task_start` | 1 | En konfigurationsuppgift börjar. Indata listar de kanaler som klienten har anmält, åtskilda av NUL-byte. |
| `task_reply` | 2 | En konfigurationsuppgift tar emot kanalen som en protokollsträng följd av nyttolasten. |
| `login_declined` | 3 | Klienten avböjde en fråga vid inloggning. Indata är tomma. |
| `login_reply` | 4 | Klienten besvarade en fråga vid inloggning. Nyttolasten kan vara tom. |
| `config_payload` | 5 | En kanal tog emot data under konfigurationen utanför ägarens pågående uppgift. |
| `play_payload` | 6 | En kanal tog emot data under spel. |

### SoundFlag

Det som `flags` i `SoundOptions` består av. En bitmängd.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `seed` | 1 | Använd `seed`, även noll. |
| `inline` | 2 | Skicka hela definitionen, även för ett ljud som klienten känner till med ett ID. |
| `range` | 4 | Använd `range`. Kräver `inline`. |

### StatisticEdit

En direkt ändring av en spelares statistik.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `set` | 1 | Ersätt räknarens värde med ett icke-negativt tal. |
| `increase` | 2 | Lägg till ett positivt belopp. |
| `decrease` | 3 | Dra av ett positivt belopp. |

### LootAdd

Vad `flags` i `loot_table_add` består av. En bitmängd.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `data_packs` | 1 | Lägg till poolerna även där ett av världens datapaket har tabellen. |

### LiveMobLink

En annan entitet som en mobb håller sig till eller är ute efter, för `live_mob_link`.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `tongue_target` | 0 | Det en groda siktar på med tungan. |
| `caravan_head` | 1 | Laman som den här laman följer. |
| `caravan_tail` | 2 | Skrivskyddat. Laman som följer den här laman. |
| `school_leader` | 3 | Skrivskyddat. Fisken som den här torsken, laxen eller tropiska fisken följer. |
| `target` | 4 | Skrivskyddat. Vem en mobb är ute efter. |
| `wololo_target` | 5 | Fåret som en evoker färgar rött med sin trollformel. |
| `head_target` | 6 | Vem det mittersta huvudet på en wither är ute efter. Med AI sätter nästa tick tillbaka det på witherns eget mål. |
| `left_head_target` | 7 | Vem det vänstra huvudet på en wither är ute efter. Med AI skjuter huvudet så länge målet syns inom 30 block, och släpper det annars. |
| `right_head_target` | 8 | Detsamma för det högra huvudet på en wither. |

### LiveMobSpot

Ett block som en mobb har i minnet, för `live_mob_spot`.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `jukebox` | 0 | Jukeboxen som en allay dansar till. |
| `flight` | 1 | Blocket som en fladdermus flyger mot. Den väljer ofta ett annat av sig själv. |
| `treasure` | 2 | Skatten som en delfin visar vägen till. När den får mat och ger sig av letar den efter en ny. |

### LiveRaidCount

Vad `live_raid_set` ändrar hos en räd.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `omen` | 0 | Dess omennivå, 0 till 5. Över 1 har den en bonusvåg, och när den har kommit förblir nivån över 1. |
| `waves` | 1 | Hur många vågor den har före bonusvågen, 1 till 32767, och inte färre än som har kommit. En våg efter den sjunde har få angripare eller inga, och det gäller även bonusvågen efter den. |

### BlockCheck

Hur ett blocktillstånd skulle klara sig på en position, som bitarna från `block_check`. Testa de bitar du behöver, för senare versioner kan sätta fler. En bitmängd.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `survives` | 1 | Det kan stå kvar där, som en fackla ovanpå sten. Att något annat är i vägen räknas inte. |
| `suffocates` | 2 | Den som har huvudet i det kvävs. En shulkerlåda måste vara stängd. |

### RecipeStation

Vilka recept som ska prövas med `live_station_preview`.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `furnace` | 0 | Smältning i en ugn. |
| `blast_furnace` | 1 | Smältning i en masugn. |
| `smoker` | 2 | Rökning i en rökugn. |
| `campfire` | 3 | Matlagning över en lägereld. |
| `stonecutter` | 4 | Alla matchande recept för stenskäraren, i samma ordning som i menyn. |
| `smithing` | 5 | Det första matchande receptet för omvandling eller rustningsdekoration vid smidesbordet. |
| `brewing` | 6 | Det första bryggreceptet som matchar flaskan och ingrediensen. |

### FishingHookTimer

Nedräkningen för en krok som flyter. Bara en pågår åt gången, och bara medan kroken är i vattnet.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `none` | 0 | Ingen nedräkning pågår. En krok som flyter får nästa väntetid vid sin nästa tick i vattnet. |
| `wait` | 1 | Tills en fisk börjar närma sig. |
| `approach` | 2 | Tills fisken som närmar sig nappar. |
| `bite` | 3 | Tills fisken släpper taget. Under tiden kan fiskaren veva in den. |

### PlayerView

Vad en spelares klient får veta om en annan spelare eller en entitet, för `player_set_view`. Senare versioner kan lägga till fler.

| Värde | Nummer | Betydelse |
| --- | --- | --- |
| `shown` | 0 | Som utan pluginen. |
| `unlisted` | 1 | En spelare som inte står i tab-listan men fortfarande syns i världen. |
| `hidden` | 2 | Visas inte alls. En spelare är också borta från tab-listan och lokaliseringsfältet. |
| `hidden_unlisted` | 3 | Dold och dessutom borttagen från spelarlistan. Gäller bara spelare. |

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

### BlockEntityCall

Det som en entitet gjorde med ett eget block, efter återanropets bit på 4 byte. 80 byte, justerat till 8.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | Världens handtag. |
| `x` | `i32` | 8 | X. |
| `y` | `i32` | 12 | Y. |
| `z` | `i32` | 16 | Z. |
| `state` | `u32` | 20 | Blockets blocktillstånds-id vid körning. |
| `entity` | `u64` | 24 | Entitetens handtag, även en spelares entitet. |
| `by` | `u64` | 32 | Handtaget för spelaren som entiteten är, eller som ligger bakom den, eller 0. |
| `side` | `u32` | 40 | Sidan den mötte: 0 ned, 1 upp, 2 norr, 3 söder, 4 väster, 5 öster. |
| `reserved` | `u32` | 44 | Noll. |
| `amount` | `f64` | 48 | Hur mycket av det, så som återanropet säger. |
| `at_x` | `f64` | 56 | Var entiteten var, eller var den träffade, X. |
| `at_y` | `f64` | 64 | Var entiteten var, eller var den träffade, Y. |
| `at_z` | `f64` | 72 | Var entiteten var, eller var den träffade, Z. |

### ItemUseCall

Användningen av ett eget föremål, efter återanropets bit på 4 byte. Stacken som används följer efter, så som livefunktionerna tar en. 32 byte, justerat till 8.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | Världens handtag. |
| `player` | `u64` | 8 | Spelarens handtag. |
| `hand` | `u32` | 16 | 0 för huvudhanden, 1 för den andra handen. |
| `remaining` | `i32` | 20 | Hur många tickar av användningen som återstår. |
| `duration` | `i32` | 24 | Hur många tickar användningen varar. |
| `reserved` | `u32` | 28 | Noll. |

### ItemClickCall

Ett klick i en meny som ett eget föremål tillfrågas om, efter återanropets bit på 4 byte. Det som platsen innehåller och sedan det som markören bär följer efter, var och en som en stack med längden före som en little-endian `u32`. 32 byte, justerat till 8.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | Världens handtag. |
| `player` | `u64` | 8 | Spelarens handtag. |
| `slot` | `u32` | 16 | Menyns plats som klickades. |
| `button` | `u32` | 20 | 0 för huvudknappen, 1 för den sekundära. |
| `changeable` | `u32` | 24 | 1 när spelaren kan ta det som finns i platsen och lägga tillbaka det, `allowModification`, annars 0. |
| `reserved` | `u32` | 28 | Noll. |

### ItemDispenseCall

En dispenser som är på väg att släppa ut ett eget föremål, efter återanropets bit på 4 byte. Hela stacken i dess plats följer efter. 32 byte, justerat till 8.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | Världens handtag. |
| `x` | `i32` | 8 | Dispenserns X. |
| `y` | `i32` | 12 | Dispenserns Y. |
| `z` | `i32` | 16 | Dispenserns Z. |
| `side` | `u32` | 20 | Sidan den är vänd mot, i ordningen i `Direction`. |
| `slot` | `u32` | 24 | Dispenserns plats. |
| `reserved` | `u32` | 28 | Noll. |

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
| `moved` | `u32` | 28 | Hur det kom eller försvann, i bitar: `BlockPlaceFlag`. |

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

En egen entitets `hurt`-återanrop, efter återanropets bit på 4 byte. Körs efter stridskedjan; 1 godtar träffen, och 0 eller inget svar ignorerar den. 48 byte, justerat till 8.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | Entitetens handtag. |
| `world` | `u64` | 8 | Världens handtag. |
| `damage_type` | `u64` | 16 | Skadetypens `registry_entry`-handtag. |
| `attacker` | `u64` | 24 | Anfallarens handtag, eller 0 för ingen. |
| `amount` | `f32` | 32 | Skadan. |
| `reserved` | `u32` | 36 | Noll. |
| `direct` | `u64` | 40 | Handtaget för entiteten som gjorde skadan, `getDirectEntity`, till exempel anfallarens pil, eller 0 för ingen. |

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

### Aabb

En låda mellan två hörn. 48 byte, justerat till 8.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `min_x` | `f64` | 0 | Lägsta X. |
| `min_y` | `f64` | 8 | Lägsta Y. |
| `min_z` | `f64` | 16 | Lägsta Z. |
| `max_x` | `f64` | 24 | Högsta X. |
| `max_y` | `f64` | 32 | Högsta Y. |
| `max_z` | `f64` | 40 | Högsta Z. |

### LiveWorld

En världs tid, väder och höjd. 64 byte, justerat till 8.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `game_time` | `i64` | 0 | Hur många tickar den har kört, `getGameTime`. |
| `day_time` | `i64` | 8 | Tiden på dess klocka, `getOverworldClockTime` i Övervärlden, i tickar. |
| `seed` | `i64` | 16 | Dess seed. |
| `rain` | `f32` | 24 | Hur hårt det regnar, 0 till 1. |
| `thunder` | `f32` | 28 | Hur hårt det åskar, 0 till 1. |
| `min_y` | `i32` | 32 | Dess lägsta block. |
| `height` | `i32` | 36 | Hur många block hög den är. |
| `sea_level` | `i32` | 40 | Dess havsnivå. |
| `sky_darken` | `i32` | 44 | Hur mycket mörkare dess himmel är än mitt på dagen, `getSkyDarken`. |
| `difficulty` | `u32` | 48 | Dess svårighetsgrad: 0 fridfull, 1 lätt, 2 normal, 3 svår. |
| `flags` | `u32` | 52 | Bitar: 1 det regnar, 2 det åskar, 4 den har himmel, 8 den har tak, 16 vatten avdunstar i den, 32 dess tid går, 64 serverns tickar är frysta, och spelreglerna 128 `block_drops`, 256 `water_source_conversion`, 512 `lava_source_conversion`, 1024 `entity_drops` och 2048 `mob_griefing`, och 4096 experimentet `minecart_improvements`, `useExperimentalMovement`. |
| `tick_rate` | `f32` | 56 | Tickar per sekund, 20 är normalt. |
| `max_entity_cramming` | `i32` | 60 | Spelregeln `max_entity_cramming`. |

### LiveMap

Det som en karta har. 32 byte, justerat till 8.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | Handtaget för världen den visar, eller 0 när den inte är öppen. |
| `center_x` | `i32` | 8 | X för dess mitt. |
| `center_z` | `i32` | 12 | Z för dess mitt. |
| `scale` | `u32` | 16 | Dess skala, 0 till 4: varje pixel är 1 skiftat så många bitar åt vänster, i block. |
| `counted` | `i32` | 20 | Hur många av dess dekorationer som räknas mot gränsen, `trackCount`. Vanilla lägger inte till någon fana över 256, `isTrackedCountOverLimit`. |
| `flags` | `u32` | 24 | Bitar: 1 den är låst, 2 den visar vem som bär den och dess ramar, 4 den visar dem hur långt bort de än är. |
| `reserved` | `u32` | 28 | Noll. |

### LivePortalExit

Vart en portal leder. 40 byte, justerat till 8.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | Världens handtag. |
| `x` | `f64` | 8 | X. |
| `y` | `f64` | 16 | Y. |
| `z` | `f64` | 24 | Z. |
| `yaw` | `f32` | 32 | Hur mycket den vrider, i grader. |
| `reserved` | `u32` | 36 | Noll. |

### LiveHit

Var en linje mötte ett block. 48 byte, justerat till 8.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `x` | `f64` | 0 | Var den mötte det, X, eller linjens slut. |
| `y` | `f64` | 8 | Var den mötte det, Y, eller linjens slut. |
| `z` | `f64` | 16 | Var den mötte det, Z, eller linjens slut. |
| `block_x` | `i32` | 24 | Blockets X. |
| `block_y` | `i32` | 28 | Blockets Y. |
| `block_z` | `i32` | 32 | Blockets Z. |
| `side` | `u32` | 36 | Sidan den mötte: 0 ned, 1 upp, 2 norr, 3 söder, 4 väster, 5 öster. |
| `hit` | `u32` | 40 | 1 när den mötte ett block, annars 0. |
| `inside` | `u32` | 44 | 1 när linjen börjar inuti blocket, annars 0. |

### LiveEntity

En entitet som den är nu. 248 byte, justerat till 8.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | Entitetens handtag. |
| `kind` | `u64` | 8 | Entitetstypens `registry_entry`-handtag. |
| `uuid_most` | `u64` | 16 | Den mest signifikanta halvan av dess UUID. |
| `uuid_least` | `u64` | 24 | Den minst signifikanta halvan av dess UUID. |
| `world` | `u64` | 32 | Världen den är i. |
| `vehicle` | `u64` | 40 | Det som den rider, enderdraken som en del hör till, eller 0. |
| `x` | `f64` | 48 | X. |
| `y` | `f64` | 56 | Y, för fötterna. |
| `z` | `f64` | 64 | Z. |
| `vx` | `f64` | 72 | Hastighet längs X, i block per tick. En spelares är den senaste rörelsen. |
| `vy` | `f64` | 80 | Hastighet längs Y, i block per tick. |
| `vz` | `f64` | 88 | Hastighet längs Z, i block per tick. |
| `min_x` | `f64` | 96 | Dess lådas lägsta X. |
| `min_y` | `f64` | 104 | Dess lådas lägsta Y. |
| `min_z` | `f64` | 112 | Dess lådas lägsta Z. |
| `max_x` | `f64` | 120 | Dess lådas högsta X. |
| `max_y` | `f64` | 128 | Dess lådas högsta Y. |
| `max_z` | `f64` | 136 | Dess lådas högsta Z. |
| `fall_distance` | `f64` | 144 | Hur långt den har fallit, i block. |
| `yaw` | `f32` | 152 | Yaw, i grader. |
| `pitch` | `f32` | 156 | Pitch, i grader. |
| `head_yaw` | `f32` | 160 | Dess huvuds yaw, i grader. |
| `eye_height` | `f32` | 164 | Hur högt dess ögon är över fötterna. |
| `health` | `f32` | 168 | Hälsa, eller 0 för en entitet som inte är levande. |
| `step_height` | `f32` | 172 | Hur högt den kliver, `maxUpStep`. |
| `age` | `i32` | 176 | Hur många tickar den har levt, eller en föremålsentitets ålder. |
| `id` | `i32` | 180 | Dess nätverks-id. |
| `flags` | `u32` | 184 | Bitar: 1 på marken, 2 smyger, 4 sprintar, 8 brinner, 16 osynlig, 32 glöder, 64 levande, 128 en spelare, 256 död eller borta, 512 en föremålsentitet, 1024 i vatten, 2048 en unge, 4096 utan tyngdkraft, 8192 den har ryttare, 16384 andra kolliderar med den, 32768 andra knuffar den, 65536 en åskådare, 131072 eld skadar den inte, 262144 kolvar bortser från den (`PushReaction.IGNORE_ENTITY`, de knuffar alla andra), 524288 den går genom block (`noPhysics`), 1048576 den glider, 2097152 dess ögon är i vatten, 4194304 den är i lava, 8388608 en del av en enderdrake. En som smyger dämpar också studsar. |
| `item` | `u32` | 188 | En föremålsentitets föremål, dess id vid körning, annars 0. |
| `xo` | `f64` | 192 | X när dess senaste tick började. |
| `yo` | `f64` | 200 | Y när dess senaste tick började. |
| `zo` | `f64` | 208 | Z när dess senaste tick började. |
| `leash_holder` | `u64` | 216 | Entiteten som håller dess koppel, eller 0. |
| `xxa` | `f32` | 224 | Hur den går åt vänster av sig själv, `xxa`: 0 för en som inte gör det, och för spelare, vars klienter flyttar dem. |
| `zza` | `f32` | 228 | Hur den går framåt av sig själv, `zza`, som `xxa`. |
| `step_base` | `f32` | 232 | Grundvärdet för dess attribut step height, som `live_entity_set` sätter, eller `step_height` för en utan attribut. |
| `air` | `i32` | 236 | Dess luft, i tickar. |
| `no_action_time` | `i32` | 240 | Hur många tickar en mobb inte har gjort något, `getNoActionTime`. |
| `category` | `u32` | 244 | Dess typs mobbkategori: 0 monster, 1 djur, 2 omgivning, 3 axolotlar, 4 underjordisk vattenvarelse, 5 vattenvarelse, 6 omgivning i vatten, 7 övrigt. Alla utom den första är vänliga. |

### LivePlayer

En spelare som den är nu. 112 byte, justerat till 8.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `player` | `u64` | 0 | Spelarens handtag. |
| `entity` | `u64` | 8 | Handtaget för spelarens entitet. |
| `connection` | `u64` | 16 | Handtaget för spelarens anslutning. |
| `world` | `u64` | 24 | Världen de är i. |
| `x` | `f64` | 32 | X. |
| `y` | `f64` | 40 | Y, för fötterna. |
| `z` | `f64` | 48 | Z. |
| `eye_y` | `f64` | 56 | Y, för ögonen. |
| `block_reach` | `f64` | 64 | Hur långt spelaren når block. |
| `entity_reach` | `f64` | 72 | Hur långt spelaren når entiteter. |
| `yaw` | `f32` | 80 | Yaw, i grader. |
| `pitch` | `f32` | 84 | Pitch, i grader. |
| `game_mode` | `u32` | 88 | Deras `GameMode`. |
| `selected` | `u32` | 92 | Platsen i snabbfältet som är i handen, 0 till 8. |
| `flags` | `u32` | 96 | Bitar: 1 smyger, 2 sprintar, 4 på marken, 8 flyger, 16 får bygga, 32 förbrukar inte det som placeras, 64 kan inte skadas, 128 simmar, 256 vänsterhänt, 512 död, 1024 använder ett föremål, 2048 i vatten. |
| `food` | `i32` | 100 | Mat, 0 till 20. |
| `levels` | `i32` | 104 | Erfarenhetsnivåer. |
| `using_ticks` | `i32` | 108 | Hur många tickar till spelaren använder det som handen håller. |

### LiveAct

Vad `live_act` gör, var och av vem. 104 byte, justerat till 8.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `owner_most` | `u64` | 0 | Den mest signifikanta halvan av UUID för spelaren som det görs för, eller 0. |
| `owner_least` | `u64` | 8 | Den minst signifikanta halvan av det. |
| `entity` | `u64` | 16 | Entiteten som används eller slås, eller 0. |
| `x` | `f64` | 24 | Var den som gör det står, X. |
| `y` | `f64` | 32 | Var den som gör det står, Y för fötterna. |
| `z` | `f64` | 40 | Var den som gör det står, Z. |
| `hit_x` | `f64` | 48 | Var klicket träffar, X. |
| `hit_y` | `f64` | 56 | Var klicket träffar, Y. |
| `hit_z` | `f64` | 64 | Var klicket träffar, Z. |
| `yaw` | `f32` | 72 | Åt vilket håll den som gör det tittar, i grader. |
| `pitch` | `f32` | 76 | Hur långt ned den som gör det tittar, i grader. |
| `block_x` | `i32` | 80 | Blockets X. |
| `block_y` | `i32` | 84 | Blockets Y. |
| `block_z` | `i32` | 88 | Blockets Z. |
| `kind` | `u32` | 92 | En `LiveActKind`. |
| `side` | `u32` | 96 | Blockets sida: 0 ned, 1 upp, 2 norr, 3 söder, 4 väster, 5 öster. |
| `flags` | `u32` | 100 | Bitar: 1 smyger, 2 som i kreativt läge. |

### LiveMenuCall

Indata för liveanropen `menu_click`, `menu_button` och `menu_close`. 24 byte, justerat till 8.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `player` | `u64` | 0 | Spelarens handtag. |
| `window` | `u32` | 8 | Fönstrets nummer, från `live_menu_open`. |
| `slot` | `i32` | 12 | Platsen som klickades, eller -999 utanför. Knappen för `menu_button`. |
| `button` | `i32` | 16 | Musknappen, platsen i snabbfältet eller steget i en dragning, som klienten skickar det. |
| `input` | `u32` | 20 | En `LiveMenuInput`. |

### LiveEntityCall

Början på indata för liveanropen om en entitet. 32 byte, justerat till 8.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | Entitetens handtag. |
| `world` | `u64` | 8 | Världens handtag. |
| `kind` | `u64` | 16 | Entitetstypens `registry_entry`-handtag. |
| `source` | `u64` | 24 | Vem som ligger bakom, för `living_drops`, eller 0. |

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

### WorldState

Tiden, vädret och inställningarna i en inläst värld. 48 byte, justerat till 8.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `time` | `i64` | 0 | Hur många tick klockan har gått, 0 utan klocka. |
| `day` | `i64` | 8 | Antalet dagar i `time`, 0 där `day_length` är 0. |
| `dimension_type` | `u64` | 16 | `registry_entry`-handtaget för dess dimensionstyp. |
| `day_length` | `u32` | 24 | Antalet tick på en dag på dess klocka, 24000 för vanillas klocka i Övervärlden, 0 för en klocka utan dagar. |
| `moon_phase` | `u32` | 28 | 0 fullmåne, 1 avtagande måne, 2 sista kvarteret, 3 avtagande månskära, 4 nymåne, 5 tilltagande månskära, 6 första kvarteret, 7 tilltagande måne. |
| `difficulty` | `u32` | 32 | 0 fredligt, 1 lätt, 2 normalt, 3 svårt. |
| `flags` | `u32` | 36 | Bitar från `WorldFlag`. |
| `reserved` | `u32[2]` | 40 | Noll. |

### BlockInfo

Hur ett blocktillstånd är, likadant var det än placeras. 96 byte, justerat till 8.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `block` | `u64` | 0 | Blockets handtag `registry_entry`. |
| `block_entity` | `u64` | 8 | Handtaget `registry_entry` för dess blockentitets typ, 0 för ett block utan. |
| `fluid` | `u64` | 16 | Handtaget `registry_entry` för vätskan i det, som vatten i ett vattenfyllt block, 0 för ingen. |
| `state` | `u32` | 24 | Id vid körning för blocktillståndet som frågan gällde. |
| `default_state` | `u32` | 28 | Blockets standardtillstånd. |
| `flags` | `u32` | 32 | `BlockFlag`-bitar. |
| `push` | `u32` | 36 | Värdet i `PushReaction`. |
| `hardness` | `f32` | 40 | Hur lång tid det tar att ha sönder: 1.5 för sten, 0 för ett block som går sönder direkt, -1 för ett som inte kan förstöras. |
| `blast_resistance` | `f32` | 44 | Hur väl det står emot en explosion, 6 för sten. |
| `light` | `u32` | 48 | Ljuset det ger, 0 till 15. |
| `opacity` | `u32` | 52 | Ljuset det tar från det som passerar genom det, 0 till 15. |
| `fluid_amount` | `u32` | 56 | Hur mycket vätska som finns i det: 0 för ingen, 8 för en källa eller en fallande vätska. |
| `ignite_odds` | `u32` | 60 | Hur lätt eld bredvid sprider sig till det, 0 för aldrig. 5 för plankor, 60 för kort gräs. |
| `burn_odds` | `u32` | 64 | Hur lätt eld bredvid bränner upp det, 0 för aldrig. 20 för plankor. |
| `sturdy` | `u32` | 68 | Sidorna som håller uppe ett block som behöver en hel sida, som en spak, en stege eller en väggfackla, en bit var: 1 ner, 2 upp, 4 norr, 8 söder, 16 väster, 32 öster. En stående fackla eller en lykta behöver bara mitten av en sida, så den kan också stå på ett staket, som inte har någon av de här. |
| `item` | `u64` | 72 | Handtaget `registry_entry` för föremålet som placerar det, som en fackla för en väggfackla och vetefrön för vete, 0 för inget, som med eld och vatten. |
| `slipperiness` | `f32` | 80 | Hur långt saker glider på det: 0.6 för de flesta block, 0.98 för is, 0.989 för blå is. |
| `map_color` | `u32` | 84 | Grundfärgen kartor visar det i, 0 för ingen, 1 för gräs och 12 för vatten. En karta sparar det här talet gånger 4, plus nyansen från 0 till 3. |
| `reserved` | `u32[2]` | 88 | Noll. |

### TaskInfo

En väntande uppgift för det anropande insticksprogrammet. 56 byte, justerat till 8.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `task` | `u64` | 0 | Uppgiftens handtag. |
| `delay` | `u32` | 8 | Tick till körning, 0 om tiden redan är inne. |
| `period` | `u32` | 12 | Tick mellan körningar, 0 för en engångsuppgift. |
| `callback` | `u32` | 16 | Numret på återanropet. |
| `owner` | `u32` | 20 | Typen av ägare, en `TaskOwner`. |
| `uuid_most` | `u64` | 24 | Den mest signifikanta halvan av spelarens eller entitetens UUID, eller 0 för en annan ägare. |
| `uuid_least` | `u64` | 32 | Den minst signifikanta halvan av spelarens eller entitetens UUID, eller 0 för en annan ägare. |
| `world` | `u64` | 40 | Handtaget för chunkens värld, eller 0 för en annan ägare och för en värld som inte är laddad. |
| `chunk_x` | `i32` | 48 | Chunkens X, eller 0 för en annan ägare. |
| `chunk_z` | `i32` | 52 | Chunkens Z, eller 0 för en annan ägare. |

### DataFolderStat

Det `data_folder_stat` hittade. 24 byte, justerat till 8.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `size` | `u64` | 0 | Filens storlek i byte, 0 för en mapp. |
| `modified` | `i64` | 8 | När den senast ändrades, i millisekunder sedan 1970. |
| `kind` | `u32` | 16 | En `DataFolderKind`. |
| `reserved` | `u32` | 20 | Noll. |

### GameEventInfo

Hur servern meddelar lyssnare om en spelhändelse. 8 byte, justerat till 4.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `range` | `i32` | 0 | Radien i block som används för att hitta sektioner med lyssnare. Varje lyssnare kontrollerar också sin egen räckvidd. |
| `frequency` | `i32` | 4 | Vibrationsfrekvensen från 1 till 15, eller 0 för en händelse utan vibrationsfrekvens. |

### LiveRaider

En angripares deltagande i räder i dess värld. 32 byte, justerat till 8.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | Handtaget till den värld där rädens id gäller. |
| `raid` | `i32` | 8 | Rädens id. Kontrollera `raid_status` först eftersom noll kan vara ett id. |
| `wave` | `i32` | 12 | Vågen som angriparen anslöt sig till, eller noll utanför en räd. |
| `raid_status` | `u32` | 16 | En `LiveRaidStatus`. Är `none` om ingen räd räknar med angriparen. |
| `leader` | `u32` | 20 | 1 om angriparen leder den här vågen. En patrulledare behöver inte leda en våg. |
| `active` | `u32` | 24 | 1 om räden är i gång. Värdet är 1 en stund efter att räden är över, och 0 medan rädens mitt inte är inläst. |
| `can_join` | `u32` | 28 | 1 om varelsen får rekryteras. Hälsa, inaktiv tid och position spelar också roll. |

### BlockConditions

Tillstånd, biom och klimat för ett inläst block. 24 byte, justerat till 8.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `biome` | `u64` | 0 | Handtaget till registerposten för det biom som har fastställts vid just det här blocket. |
| `temperature` | `f32` | 8 | Temperaturen efter biomets justering och höjdjusteringen utifrån havsnivån i den här världen. |
| `downfall` | `f32` | 12 | Nederbördsvärdet för samma biom, oberoende av det aktuella vädret. |
| `state` | `u32` | 16 | Blocktillståndets ID vid körning. |
| `suffocating` | `u32` | 20 | 1 om blocket orsakar kvävning här, annars 0. En shulkerlåda måste ha stängt lock. |

### LiveRayHit

En träff på ett block eller en vätska längs linjen. 48 byte, justerat till 8.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `x` | `f64` | 0 | Träffpunktens X-koordinat. |
| `y` | `f64` | 8 | Träffpunktens Y-koordinat. |
| `z` | `f64` | 16 | Träffpunktens Z-koordinat. |
| `block_x` | `i32` | 24 | Cellens X-koordinat. |
| `block_y` | `i32` | 28 | Cellens Y-koordinat. |
| `block_z` | `i32` | 32 | Cellens Z-koordinat. |
| `side` | `u32` | 36 | Sidan den mötte (0 ned, 1 upp, 2 norr, 3 söder, 4 väster, 5 öster). |
| `fluid` | `u32` | 40 | 1 för en vätska, 0 för ett block. |
| `inside` | `u32` | 44 | 1 om punkten en tusendel längs den ursprungliga linjen ligger i formen, annars 0. Vid 1 är det den punkten som returneras som träffpunkt. |

### WorldVoid

Skada från tomrummet för levande varelser i en inläst värld. 16 byte, justerat till 8.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `offset` | `f64` | 0 | Höjd i förhållande till den nedre bygggränsen. Negativa värden placerar skadegränsen under bygggränsen. Standardvärdet är -64. Skada uppstår först under skadegränsen. |
| `amount` | `f32` | 8 | Skada per träff före vanliga skaderegler. Noll hoppar över träffen. |
| `enabled` | `u32` | 12 | 1 om regeln är aktiv, annars 0. |

### SoundOptions

Valfria inställningar för ljudvariant, kodning och räckvidd. Sätt oanvända fält till noll. 16 byte, justerat till 8.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `seed` | `i64` | 0 | Med bit 1 används detta frö, även noll, utan att förbruka ett slumptal från världen. |
| `range` | `f32` | 8 | Med bit 4 en ändlig, icke-negativ radie i block. Kräver bit 2. |
| `flags` | `u32` | 12 | Bitar från `SoundFlag`: 1 för frö, 2 för att skicka hela definitionen även för ett känt ID och 4 för fast räckvidd. Övriga bitar är ogiltiga. |

### LiveProjectile

Projektilens aktuella tillstånd. Oanvända fält är noll. Värden med tecken läses som de är lagrade, även ovanliga räknarvärden. 48 byte, justerat till 8.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `owner_most` | `u64` | 0 | De högsta 64 bitarna i ägarens UUID. `flags & 1` anger att ägaren finns även om alla bitar i UUID-värdet är noll. |
| `owner_least` | `u64` | 8 | De lägsta 64 bitarna i ägarens UUID. |
| `base_damage` | `f64` | 16 | Grundskada för vanliga pilar och spektralpilar. |
| `grounded_ticks` | `i32` | 24 | Räknare för när fastsittande pilar och treuddar försvinner. Den kan nollställas och mäter inte åldern. |
| `glow_ticks` | `i32` | 28 | Hur många tick en spektralpil får målet att glöda. |
| `family` | `u32` | 32 | 1 pil, 2 spektralpil, 3 treudd, 4 kastat föremål (även fiskekrokar och raketer), 5 eldklot (även shulkerkulor). Senare versioner kan lägga till familjer. |
| `flags` | `u32` | 36 | 1 har ägare, 2 har lämnat ägaren, 4 avfyrad, 8 sitter fast (pilar och treuddar), 16 kritisk (bara pilar). |
| `pickup` | `i32` | 40 | Upplockning av pilar och treuddar. 0 aldrig, 1 tillåten, 2 bara i kreativt läge. |
| `pierce` | `i32` | 44 | Genomträngningsnivå för vanliga pilar och spektralpilar. |

### LiveArrowEdit

Valda ändringar av en vanlig pil eller spektralpil. Värden som inte valts ignoreras. 32 byte, justerat till 8.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `base_damage` | `f64` | 0 | Ändligt värde från och med 0 till och med 2147483647. |
| `fields` | `u32` | 8 | Kombinera 1 upplockning, 2 kritisk, 4 genomträngning, 8 grundskada och 16 glödtid. Välj minst ett fält och inga andra bitar. |
| `pickup` | `i32` | 12 | 0 aldrig, 1 tillåten, 2 bara i kreativt läge. |
| `critical` | `u32` | 16 | 0 av, 1 på. |
| `pierce` | `i32` | 20 | Genomträngningsnivå från 0 till 127. |
| `glow_ticks` | `i32` | 24 | Minst 0 tick, bara för spektralpilar. |
| `reserved` | `u32` | 28 | Måste vara noll även när andra fält ignoreras. |

### LiveConversion

En typ av omvandling hos en levande varelse. En aktiv nedräkning kan ha noll tick kvar. 32 byte, justerat till 8.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `player_most` | `u64` | 0 | Övre halvan av UUID:t för spelaren som botar bybon, eller noll. |
| `player_least` | `u64` | 8 | Nedre halvan av UUID:t för spelaren som botar bybon, eller noll. |
| `elapsed` | `i32` | 16 | Antal tick av exponering för vatten, pudersnö eller zombifiering. När en bybo botas är värdet noll. Efter återställning kan det vara -1. |
| `remaining` | `i32` | 20 | Antal tick kvar av nedräkningen, eller -1 vid inaktiv nedräkning eller zombifiering. |
| `flags` | `u32` | 24 | Bitarna 1 pågår, 2 immun mot zombifiering, 4 AI avstängd, 8 spelare angiven för botandet, 16 exponerad. Vid zombifiering betyder pågår att varelsen uppfyller villkoren här och nu. |
| `reserved` | `u32` | 28 | Noll. |

### LiveConversionEdit

Ändrar valda fält för en typ av omvandling. Övriga fält måste vara noll. 24 byte, justerat till 8.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `player_most` | `u64` | 0 | Övre halvan av UUID:t för spelaren som botar bybon. |
| `player_least` | `u64` | 8 | Nedre halvan av UUID:t för spelaren som botar bybon. |
| `ticks` | `i32` | 16 | Antal tick i nedräkningen, -1 för att stoppa den och nollställa exponeringen, eller 0 till 300 förflutna tick vid zombifiering. |
| `fields` | `u32` | 20 | Bitarna 1 ange tick, 2 ange eller ta bort spelaren som botar bybon, 4 spelare angiven, 8 ange immunitet, 16 immun, 32 börja bota utan ljud. Spelaren kan bara vara angiven medan nedräkningen för botandet är aktiv. |

### LiveMobTimer

En tidtagare för en varelse. Vad tickvärdet mäter beror på typen av tidtagare. 8 byte, justerat till 4.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `ticks` | `i32` | 0 | Återstående livstid för en vex, antalet tick en endermite har levt eller väntetiden tills en allay kan skapa en kopia av sig själv. |
| `flags` | `u32` | 4 | Bitarna 1 tidtagare finns, 2 beständighet krävs, 4 allay redo att skapa en kopia, 8 AI avstängd. En vex utan tidsgräns anger noll tick och har bit 1 av. |

### LiveCreeperFuse

Stubinen på en creeper före nästa tick. 24 byte, justerat till 4.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `elapsed` | `i32` | 0 | Antal tick som creepern har svällt. Ett fall kan ge ett negativt värde om stubinen är kort. |
| `duration` | `i32` | 4 | Antal tick som utlöser explosionen. |
| `radius` | `i32` | 8 | Explosionens grundradie innan laddningen fördubblar den. |
| `direction` | `i32` | 12 | Om creepern sväller eller krymper. |
| `flags` | `u32` | 16 | Bitarna 1 tänd, 2 laddad, 4 AI avstängd. |
| `reserved` | `u32` | 20 | Noll. |

### LiveCreeperEdit

Ändrar stubinen på en creeper direkt. Utelämnade fält måste vara noll. 16 byte, justerat till 4.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `elapsed` | `i32` | 0 | Förflutna tick från noll till och med den nya brinntiden. |
| `duration` | `i32` | 4 | Brinntid från 1 till 32767 tick. |
| `radius` | `i32` | 8 | Grundradie från 0 till 64. |
| `fields` | `u32` | 12 | Bitarna 1 ange förfluten tid, 2 ange brinntid, 4 ange radie, 8 ange tändning, 16 tänd, 32 ange laddning, 64 laddad. När du släcker stubinen börjar creepern krympa. |

### LiveBeeTimers

Räknare och flaggor för ett bi före nästa tick. 24 byte, justerat till 4.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `without_nectar` | `i32` | 0 | Tick utan nektar sedan pollineringen. |
| `hive_delay` | `i32` | 4 | Tick tills biet får gå in i en kupa. |
| `crops` | `i32` | 8 | Antal grödor som biet har fått att växa sedan pollineringen. |
| `since_sting` | `i32` | 12 | Tick sedan biet stack. |
| `anger_ticks` | `i32` | 16 | Återstående ilska i tick, högst 2147483647. |
| `flags` | `u32` | 20 | Bitarna 1 har nektar, 2 har stuckit, 4 rullar, 8 pollinerar, 16 AI avstängd. |

### LiveBeeEdit

Ändrar biets räknare och flaggor samtidigt. Fält som inte valts måste vara noll. 24 byte, justerat till 4.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `without_nectar` | `i32` | 0 | Tick utan nektar, minst noll. Använd noll om biet ska ha nektar. |
| `hive_delay` | `i32` | 4 | Väntetid innan biet får gå in i en kupa, minst noll. |
| `crops` | `i32` | 8 | Antal grödor, minst noll. |
| `since_sting` | `i32` | 12 | Tick sedan sticket, från 0 till 1200. |
| `anger_ticks` | `i32` | 16 | Tick av ilska, minst noll. Noll avslutar ilskan, och ett bi med AI släpper sitt mål vid nästa tick. |
| `fields` | `u32` | 20 | Bitarna 1 ange tick utan nektar, 2 ange väntetid vid kupan, 4 ange antal grödor, 8 ange tick sedan sticket, 16 ange ilska, 32 ange nektar, 64 har nektar, 128 ange om biet har stuckit, 256 har stuckit. |

### LiveRaid

En räd i en värld. 64 byte, justerat till 8.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `ticks` | `i64` | 0 | Hur många tickar den har pågått. |
| `id` | `i32` | 8 | Dess id i sin värld. Det kan vara noll. |
| `raid_status` | `u32` | 12 | En `LiveRaidStatus`. |
| `x` | `i32` | 16 | X för dess mitt. |
| `y` | `i32` | 20 | Y för dess mitt. |
| `z` | `i32` | 24 | Z för dess mitt. |
| `omen` | `i32` | 28 | Dess omennivå, 0 till 5. |
| `waves` | `i32` | 32 | Hur många vågor den har före bonusvågen. |
| `spawned` | `i32` | 36 | Hur många vågor som har kommit, bonusvågen inräknad. |
| `raiders` | `i32` | 40 | Hur många angripare som är med. |
| `heroes` | `i32` | 44 | Hur många spelare `live_raid_heroes` ger. |
| `health` | `f32` | 48 | Hälsan hos dess inlästa angripare sammanlagt. |
| `started` | `u32` | 52 | 1 när den har börjat skicka vågor. |
| `active` | `u32` | 56 | 1 så länge dess mitt är inläst. |
| `bonus` | `u32` | 60 | 1 om den har en bonusvåg. |

### BlockSignals

Redstonesignalerna vid ett block. Varje fält har 4 bitar per sida, 0 till 15: ner i de 4 lägsta, sedan upp, norr, söder, väster och öster. 16 byte, justerat till 4.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `received` | `u32` | 0 | Vad blocket på varje sida ger det här. |
| `direct` | `u32` | 4 | Vad blocket på varje sida driver det här direkt med, som en repeterare gör med blocket framför sig. |
| `given` | `u32` | 8 | Vad det här blocket ger blocket på varje sida. |
| `dust` | `u32` | 12 | Styrkan hos redstonedammet på varje sida, 0 för alla andra block. |

### ServerPlaySettings

Spelinställningar på servern. För varje omkopplare betyder 1 på och 0 av. 88 byte, justerat till 4.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `view_distance` | `i32` | 0 | Angivet synavstånd i chunkar. |
| `active_view_distance` | `i32` | 4 | Synavstånd som servern använder, inklusive en eventuell tvingad radie. |
| `simulation_distance` | `i32` | 8 | Simuleringsavstånd i chunkar. |
| `idle_minutes` | `i32` | 12 | Tidsgräns vid inaktivitet i minuter. |
| `pause_seconds` | `i32` | 16 | Sekunder innan en tom server pausas. |
| `spawn_radius` | `i32` | 20 | Skyddsradie kring startpunkten i block. |
| `max_world_size` | `i32` | 24 | Absolut gräns för världsgränsen i block. |
| `max_chained_updates` | `i32` | 28 | Gräns för kedjor av uppdateringar av intilliggande block. |
| `entity_range_percent` | `i32` | 32 | Räckvidd för överföring av entiteter i procent. |
| `game_mode` | `i32` | 36 | Aktuellt standardspelläge (`GameMode`). |
| `difficulty` | `i32` | 40 | Svårighetsgrad från 0 (fredlig) till 3 (svår). |
| `allow_flight` | `u32` | 44 | Tillåt flygning. |
| `force_game_mode` | `u32` | 48 | Tvinga spelare att använda standardspelläget när de ansluter. |
| `hardcore` | `u32` | 52 | Hardcore-läge. |
| `generate_structures` | `u32` | 56 | Generera strukturer. |
| `hide_online_players` | `u32` | 60 | Dölj anslutna spelare i statussvar. |
| `accept_transfers` | `u32` | 64 | Tillåt överföringar. |
| `use_allowlist` | `u32` | 68 | Använd listan över tillåtna spelare. |
| `enforce_allowlist` | `u32` | 72 | Kontrollera spelarna igen när listan över tillåtna spelare ändras. |
| `secure_profiles` | `u32` | 76 | Inställt värde för `enforce-secure-profile`. |
| `status_replies` | `u32` | 80 | Svara på statusförfrågningar. |
| `log_ips` | `u32` | 84 | Logga nätverksadresser. |

### LoadedChunkCounts

Statistik över helt inlästa chunkar i en värld. 20 byte, justerat till 4.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `chunks` | `u32` | 0 | Antal helt inlästa chunkar. |
| `block_entities` | `u32` | 4 | Antal unika positioner för blockentiteter, även de som väntar på inläsning. |
| `pending` | `u32` | 8 | Hur många av dessa positioner som fortfarande väntar på inläsning. |
| `tickers` | `u32` | 12 | Hur många som har en kopplad tickfunktion. |
| `eligible` | `u32` | 16 | Hur många kopplade tickfunktioner som klarar kontrollerna för chunk, världsgräns och karantän. En tickfunktion kan fortfarande vila. |

### MiningPreview

Hur föremålet i handen bryter ett block. Kontrollerar inte behörighet, räckvidd eller byte. 32 byte, justerat till 4.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `state` | `u32` | 0 | Blocktillståndet som användes i beräkningen. |
| `base_speed` | `f32` | 4 | Hastigheten enligt verktygets regler innan spelarens modifierare tillämpas. |
| `speed` | `f32` | 8 | Hastigheten med hänsyn till attribut, effekter, om spelaren är i vatten och om spelaren har markkontakt. |
| `progress` | `f32` | 12 | Hur stor del av blocket som bryts under ett tick i överlevnadsläge, från noll till ett. Noll för block som inte kan förstöras. |
| `damage_per_block` | `i32` | 16 | Slitaget enligt verktygskomponenten, eller -1 om komponenten saknas. |
| `needs_tool` | `u32` | 20 | Ett om blocket kräver rätt verktyg för att släppa föremål. |
| `correct_for_drops` | `u32` | 24 | Ett om den första matchande regeln som anger om verktyget är rätt tillåter att blocket släpper föremål. |
| `creative` | `u32` | 28 | Ett om verktygskomponenten tillåter att block bryts i kreativt läge. |

### LivingRecovery

Pilar, gaddar och skydd mot upprepade träffar på en levande entitet. Tiderna räknas ned i entitetens egna tick. 24 byte, justerat till 4.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `arrows` | `i32` | 0 | Antalet pilar som sitter i kroppen. |
| `arrow_ticks` | `i32` | 4 | Antal tick tills en pil lossnar. Noll startar en ny nedräkning om det finns pilar kvar. |
| `stingers` | `i32` | 8 | Antalet bigaddar som sitter i kroppen. |
| `stinger_ticks` | `i32` | 12 | Antal tick tills en gadd lossnar. Noll startar en ny nedräkning om det finns gaddar kvar. |
| `damage_cooldown` | `i32` | 16 | Återstående nedkylningstid för skada i tick. |
| `last_hurt` | `f32` | 20 | Skadetröskeln vid en upprepad träff. Den kan skilja sig från den hälsa som gick förlorad. |

### RecoveryPatch

Ändringar i en levande entitets återhämtning som tillämpas tillsammans. Låt värden som inte har valts stå kvar på noll. 28 byte, justerat till 4.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `fields` | `u32` | 0 | Sätt bitarna 1 för pilar, 2 för pilarnas nedräkning, 4 för gaddar, 8 för gaddarnas nedräkning, 16 för nedkylningstiden för skada och 32 för tröskeln vid upprepade träffar. Välj minst ett fält. |
| `arrows` | `i32` | 4 | Det nya antalet pilar, från 0 till 30. Om bara antalet ändras behålls nedräkningen. |
| `arrow_ticks` | `i32` | 8 | Den nya nedräkningen för pilar i tick, noll eller mer. |
| `stingers` | `i32` | 12 | Det nya antalet gaddar, från 0 till 30. Om bara antalet ändras behålls nedräkningen. |
| `stinger_ticks` | `i32` | 16 | Den nya nedräkningen för gaddar i tick, noll eller mer. |
| `damage_cooldown` | `i32` | 20 | Den nya nedkylningstiden för skada i tick, noll eller mer. |
| `last_hurt` | `f32` | 24 | Det nya tröskelvärdet, ett ändligt tal som inte är negativt. |

### HitSource

Skadekällans regler och position för träffen som utlöste händelsen. 32 byte, justerat till 8.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `x` | `f64` | 0 | X-koordinaten, eller noll om källans position inte är synlig. |
| `y` | `f64` | 8 | Y-koordinaten, eller noll om källans position inte är synlig. |
| `z` | `f64` | 16 | Z-koordinaten, eller noll om källans position inte är synlig. |
| `flags` | `u32` | 24 | De tio lägsta bitarna följer `DamageSource`. Bit 1024 anger en uttrycklig position. Bit 2048 betyder att den entitet som träffade direkt är en annan än den som orsakade skadan. |
| `exhaustion` | `f32` | 28 | Skadetypens hungerutmattning innan spelarens regler tillämpas. |

### FishingHook

En fiskekrok som den är nu. Räknarna är i tick och anges som kroken har dem, så en som inte pågår kan vara noll eller negativ. 88 byte, justerat till 8.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `owner_most` | `u64` | 0 | De höga 64 bitarna av fiskarens UUID, som finns kvar medan fiskaren är borta. `flags & 1` visar att det finns, även om det bara är nollor. |
| `owner_least` | `u64` | 8 | De låga 64 bitarna av fiskarens UUID. |
| `caught` | `u64` | 16 | Handtaget för entiteten på kroken, eller 0. När `flags & 2` är satt betyder 0 att den är i en annan region eller borta. Det som är borta släpper kroken vid nästa tick. |
| `state` | `u32` | 24 | Vad kroken gör, en `FishingHookState`. |
| `timer` | `u32` | 28 | Nedräkningen som pågår, en `FishingHookTimer`. |
| `wait` | `i32` | 32 | Antal tick tills en fisk börjar närma sig. |
| `approach` | `i32` | 36 | Antal tick tills fisken som närmar sig nappar. |
| `bite` | `i32` | 40 | Antal tick tills fisken släpper taget. |
| `out_of_water` | `i32` | 44 | Antal tick som den flytande kroken nyligen har varit ur vattnet, högst 10. Varje tick tillbaka i vattnet drar av en. |
| `luck` | `i32` | 48 | Spöets turbonus vid kastet. |
| `lure` | `i32` | 52 | Antal tick som spöet drar av från varje väntetid, som det var vid kastet. |
| `fish_angle` | `f32` | 56 | Var en fisk som närmar sig är, i grader som kan passera 360 åt båda hållen. Den är `approach / 10` block från kroken, gånger sinus längs X och cosinus längs Z. |
| `flags` | `u32` | 60 | Bitarna 1 fiskarens UUID finns, 2 en entitet på kroken, 4 ett napp, så som klienterna ser det, 8 öppet vatten, 16 Bete kortar väntetider, 32 regn gör en fisk snabbare, 64 ett tak gör den långsammare. Spelet testar vattnet bara medan en fisk närmar sig eller nappar. Misslyckas det är bit 8 av tills den fisken är borta. |
| `wait_min` | `i32` | 64 | Den kortaste möjliga nästa väntetiden, i tick innan `lure` dras av. Spelets eget värde är 100. |
| `wait_max` | `i32` | 68 | Den längsta möjliga nästa väntetiden. Spelets eget värde är 600. |
| `approach_min` | `i32` | 72 | Det kortaste möjliga nästa närmandet, i tick. Spelets eget värde är 20. |
| `approach_max` | `i32` | 76 | Det längsta möjliga nästa närmandet. Spelets eget värde är 80. |
| `angle_min` | `f32` | 80 | Den första vinkeln som nästa fisk kan börja från, i grader som i `fish_angle`. Spelets eget värde är 0. |
| `angle_max` | `f32` | 84 | Den sista vinkeln som nästa fisk kan börja från. Spelets eget värde är 360. |

### LiveHookEdit

Väljer vad ett kast drar senare väntetider och närmanden ur. Fält som inte är valda måste vara noll. 28 byte, justerat till 4.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `wait_min` | `i32` | 0 | Den kortaste väntetiden i tick före Bete, minst 1. |
| `wait_max` | `i32` | 4 | Den längsta väntetiden, minst `wait_min`. Om Bete kortar väntetider måste den vara mer än spöets `lure`. |
| `approach_min` | `i32` | 8 | Det kortaste närmandet i tick, minst 1. |
| `approach_max` | `i32` | 12 | Det längsta närmandet, från `approach_min` till 80. |
| `angle_min` | `f32` | 16 | Den första vinkeln som en fisk kan börja från, i grader, minst -360. 0 är söder och 90 är öster. |
| `angle_max` | `f32` | 20 | Den sista vinkeln som en fisk kan börja från, från `angle_min` till 360. |
| `fields` | `u32` | 24 | Bitarna 1 ange väntetiderna, 2 ange närmandena, 4 ange vinklarna, 8 ange Bete, 16 Bete kortar väntetider, 32 ange regn, 64 regn gör en fisk snabbare, 128 ange himlen, 256 ett tak gör en fisk långsammare. |

### PlayerCounters

Det som servern räknar för en spelare. 40 byte, justerat till 8.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `idle_ms` | `i64` | 0 | Millisekunder sedan spelaren senast gjorde något, så som `player-idle-timeout` räknar dem. |
| `attack_ticks` | `i32` | 8 | Ticks sedan attackstyrkan senast började om. |
| `attack_period` | `f32` | 12 | Ticks till en full attack med spelarens attackhastighet. Oändligt vid hastighet 0. |
| `experience_cooldown` | `i32` | 16 | Ticks tills spelaren kan ta ett nytt erfarenhetsklot. Ett negativt värde hindrar spelaren från att plocka upp klot tills det ändras. Det blir 0 igen när spelaren återuppstår, vid anslutning och efter en hot restart. |
| `exhaustion` | `f32` | 20 | Utmattning från hunger. Över 4 drar nästa tick av 4 och förbrukar en mättnadspoäng, eller en matpoäng när mättnaden är slut. |
| `food_timer` | `i32` | 24 | Ticks räknade mot nästa gång mat läker eller hunger skadar spelaren. Endast läsning. |
| `warning_level` | `i32` | 28 | Varningar från sculkskrikare, från 0 till 4. |
| `since_warning` | `i32` | 32 | Ticks sedan den senaste varningen. Vid 12000 sjunker nivån med 1 och räkningen börjar om. |
| `warning_cooldown` | `i32` | 36 | Ticks tills en sculkskrikare kan varna spelaren igen. |

### PlayerCountersEdit

Ändrar flera av spelarens räknare samtidigt. Fält som inte valts måste vara noll. 24 byte, justerat till 4.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `experience_cooldown` | `i32` | 0 | Ticks tills spelaren kan ta ett nytt erfarenhetsklot. Ett negativt värde hindrar spelaren från att plocka upp klot tills det ändras. Det blir 0 igen när spelaren återuppstår, vid anslutning och efter en hot restart. |
| `exhaustion` | `f32` | 4 | Utmattning från hunger, från 0 till 40. |
| `warning_level` | `i32` | 8 | Varningar från sculkskrikare, från 0 till 4. |
| `since_warning` | `i32` | 12 | Ticks sedan den senaste varningen, 0 eller mer. |
| `warning_cooldown` | `i32` | 16 | Ticks tills en sculkskrikare kan varna spelaren igen, 0 eller mer. |
| `fields` | `u32` | 20 | Bit 1 börjar om attacken, 2 räknar spelaren som aktiv nu, 4 sätter väntetiden för erfarenhet, 8 sätter utmattningen, 16 sätter varningsnivån, 32 sätter ticks sedan varningen, 64 sätter väntetiden för varningar, 128 varnar sist som en sculkskrikare gör, utom under väntetiden. |

### FoodRates

Hur ofta mat läker en spelare och hunger skadar spelaren, i ticks. 12 byte, justerat till 4.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `saturated_heal_period` | `i32` | 0 | Ticks mellan läkningar vid 20 mat så länge det finns mättnad kvar. Minst 1, normalt 10. |
| `heal_period` | `i32` | 4 | Ticks mellan andra läkningar, som kräver 18 mat eller mer. Minst 1, normalt 80. |
| `starve_period` | `i32` | 8 | Ticks mellan skador vid 0 mat. Minst 1, normalt 80. En skada mindre än 10 ticks efter den förra gör ingenting. |

### MobNavigation

Hur en mobb hittar och följer sina rutter. 24 byte, justerat till 8.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `flags` | `u32` | 0 | Bitar: 1 får flyta, 2 får öppna dörrar, 4 får gå genom öppna dörrar, 8 är på en rutt. |
| `way` | `u32` | 4 | Hur den tar sig fram: 0 går, 1 går och klättrar, 2 går och simmar, 3 flyger, 4 simmar. |
| `most_nodes` | `i32` | 8 | Det högsta antalet noder som en sökning besöker. |
| `length` | `f32` | 12 | Hur långt en rutt kan gå, i block. |
| `speed` | `f64` | 16 | Hastighetsmodifieraren som den senast följde en rutt med. 1 är dess vanliga gånghastighet. |

### MobBehavior

Hur en mobb beter sig på egen hand. 16 byte, justerat till 4.

| Fält | Typ | Förskjutning | Betydelse |
| --- | --- | --- | --- |
| `flags` | `u32` | 0 | Bitar: 1 agerar på egen hand, om den inte har `NoAI`, 2 är i dagsljus som skulle tända eld på den om den kunde brinna, 4 försvinner på fredlig. |
| `peaceful` | `u32` | 4 | Vad en plugin valde för den på fredlig: 0 inget, så dess typ avgör, 1 den försvinner, 2 den stannar. |
| `head_turn` | `f32` | 8 | Hur många grader huvudet vrids per tick när den tittar på något. |
| `head_tilt` | `f32` | 12 | Hur många grader den tittar upp eller ned som mest. |
