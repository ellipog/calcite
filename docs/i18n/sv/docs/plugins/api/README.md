---
title: Referens för calcite_v1
description: Så fungerar plugin-API:et i Calcite, med anropskonvention, versioner, kapabiliteter och statusar, och en sida för varje funktionsgrupp.
---

# Referens för calcite_v1

Genererad av tools/gen_plugin_abi.calx från plugins/api/v1/calcite_v1.toml. Redigera inte.

Version 1.193, från [`plugins/api/v1/calcite_v1.toml`](../../../../../../plugins/api/v1/calcite_v1.toml). Designen finns i [`docs/plugins/DESIGN.md`](../../../../../plugins/DESIGN.md) (D2274).

Det stabila, platta ABI:t mellan Calcite och dess pluginer. Native pluginer når det genom värdtabellen som lämnas till `calcite_v1_bind`; WASM-pluginer importerar samma funktioner från modulen `calcite_v1`. Argument är bara vanliga C- och WASM-värden: heltal, flyttal, 64-bitarshandtag, en kontexttoken och par av pekare och längd in i pluginens eget minne.

## Anropskonvention {#calling-convention}

- Varje funktion tar kontexttoken först och returnerar en `i32`. Ett negativt värde är en [status](#statuses). Noll eller mer är framgång: 0, ett antal, en bool eller längden på ett resultat i byte, som funktionen anger.
- En `bool` är en `u32` 0 eller 1, en enum är en `u32`, och handtag och kontexttokens är `u64`.
- Ett argument av typen `str`, `bytes` eller layout är en pekare och en längd in i pluginens eget minne. En `str` är UTF-8. En layout är dess posts little-endian-byte, och `layouts:` är flera poster efter varandra.
- Ett skalärt resultat skrivs till en utpekare som skickas sist. Ett resultat av typen `str`, `bytes` eller layout skrivs till en buffert som skickas sist som en pekare och en kapacitet: funktionen returnerar resultatets hela längd, och om den är mer än kapaciteten skriver den ingenting och värden behåller bytena för det här anropet (och släpper dem när det slutar), så att anroparen förstorar bufferten och läser dem med `take_result` utan att köra anropet igen. SDK:n gör det själv.
- Native pluginer anropar genom tabellen `CalciteHostV1` som lämnas till `calcite_v1_bind`, vars platser är i ordning efter funktions-id och tar tabellens `host`-pekare först. WASM-pluginer importerar varje funktion från modulen `calcite_v1` under dess namn. SDK:ns modul `calcite.abi` anropar `calcite_v1_<name>` i båda fallen: dess native shim definierar dem över tabellen, och på `wasm32` är de importerna.
- Värden anropar bara en plugin genom dess [exporter](#exports), och pluginen hämtar varje anrops indata med `invocation_input`, så värden skriver aldrig oinbjuden i pluginens minne.
- Varje anrop kontrolleras på samma sätt för native pluginer och WASM-pluginer: att token stämmer exakt med den token som värden skapade för ett pågående anrop, att dess omfång är ett som funktionen tar emot, laddningsfasen om funktionen kräver den, funktionens funktion (feature) och behörigheten den kräver.

## Versionshantering {#versioning}

- En plugin som byggts mot huvudversion N laddas på varje värd med huvudversion N (D35). Värden läser `calcite_v1_plugin_abi` först och avvisar en annan huvudversion med ett tydligt meddelande.
- En minorversion lägger bara till: funktioner, händelser, leverantörer, enum-värden, statusar, features och behörigheter, var och en märkt med versionen som lade till den. Funktions-id:n är täta och återanvänds aldrig.
- En plugin kontrollerar `has_feature` innan den förlitar sig på någon annan funktion än `core`. En funktion från en nyare minorversion returnerar `unsupported` på en äldre värd: den native shimmen kontrollerar tabellens `fn_count`, `struct_size` och att platspekarna inte är NULL, och värden länkar en okänd WASM-import till en stubbe som returnerar det.
- Funktioner som är märkta som protokollbundna läser eller skriver råa paket. En plugin som använder dem anger sitt `protocol`-intervall i `plugin.toml`, och när serverns protokoll ligger utanför det vägrar värden att ladda den och `/upgrade` vägrar som standard att fortsätta. Allt annat är versionståligt: id:n slås upp efter namn vid laddningen, och byggs aldrig in i pluginen.

## Sidor {#pages}

| Sida | Täcker |
| --- | --- |
| [Kärna](core.md) | ABI-versionen, funktioner, behörigheter, fel, loggning, och indata och utdata för det aktuella anropet. |
| [Server, tid och slump](server.md) | Speltid, tickens väggklocka, spelarkatalogen, utskick och pluginens egna deterministiska slumpströmmar (D44). |
| [Id:n med namnrymd](id.md) | Uppslag av id:n med namnrymd till handtag vid körning vid laddningen, så att kompilerade pluginer aldrig bygger in vanillas numeriska id:n och överlever Minecraft-uppdateringar utan att byggas om. |
| [Text](text.md) | Textkomponenter, som går över ABI:t som NBT, den kodning som protokollet använder. |
| [Spelare](player.md) | Spelare efter handtag: namn, platser, meddelanden, teleporteringar, spellägen och anslutningar. |
| [Entiteter](entity.md) | Entiteter efter handtag, och ögonblicksbilder av entiteter i mängd. |
| [Världar](world.md) | Världar, höjdkartor, ljud och partiklar, och världar som skapas under körning. |
| [Block och chunkar](block.md) | Blocktillstånd ett i taget och i stora lådor och chunksektioner, och blockentiteters NBT. |
| [Inventarier och föremål](inventory.md) | Inventarier efter handtag, virtuella behållare, och föremålsstackar som NBT. |
| [Händelsefunktioner](event.md) | Prenumerera på händelser, ändra och avbryta den aktuella, och händelser som pluginer definierar. |
| [Kommandon](command.md) | Brigadier-kommandoträd som registreras vid laddningen, svar till avsändare och konsolkommandon. |
| [Behörigheter](permission.md) | Behörighetsnoder med standardvärden efter operatörsnivå, och kontroll av dem. |
| [Varaktig data och sessionsdata](data.md) | NBT-poster som värden äger per spelare, entitet, chunk, värld eller den globala instansen, sparade bredvid världen och i rescue-journalen (D36). |
| [Konfiguration](config.md) | Pluginens `config.toml`. |
| [Uppgifter](task.md) | Fördröjda och upprepade uppgifter som följer sin ägare mellan regioner. |
| [Meddelanden](message.md) | Meddelanden mellan en plugins instanser och till andra pluginer, levererade vid barriären i en fast ordning (D16, D50). |
| [Tjänster](service.md) | Typade tjänster som en plugin exporterar och andra anropar, native eller WASM. |
| [Egna register](registry.md) | Ett insticksprogram registrerar poster när det läses in. Nya ID:n läggs sist i de synkroniserade registren. Se `registry_register` och `recipe_register` för reglerna vid omladdning. |
| [Leverantörsfunktioner](provider.md) | Anspråk på spelsystem för att omsluta eller ersätta dem, och anrop av nästa leverantör eller vanillas. |
| [Världsgenerering](worldgen.md) | Ett chunkstegs sektioner, höjdkartor, entiteter och blockentiteter, i en kontext för världsgenerering. |
| [Virtuella objekt](virtual.md) | Objekt som bara finns i paket och visas för utvalda spelare. |
| [Asynkron I/O](async.md) | I/O utanför ticken vars slutföranden kommer in i ticken som inspelade indata, så att `--replay` återskapar dem utan omvärlden (D21). |
| [Protokoll och anslutningar](net.md) | Råa paket, handskakningen, egna payload-kanaler, konfigurationsuppgifter, ommappning av register och inloggningsbeslut. Funktionerna för råa paket är protokollbundna. |
| [RPC för hantering](rpc.md) | Metoder som en plugin lägger till i hanteringsserverns JSON-RPC-API, som dess klienter anropar. |
| [Resurspaket](resource_pack.md) | Paket som en plugin publicerar medan servern kör, och adressen en spelare hämtar vart och ett från. |
| [Liveinstans](live.md) | Det som en plugins liveinstans anropar. Varje funktion verkar direkt och ser det som de före den gjorde. Positioner är i vilken laddad chunk som helst i vilken värld som helst. När en av dem tar eller ger en stack är det föremålets id vid körning som en little-endian `u32`, antalet som en little-endian `i32`, sedan, när den har några, dess komponentändringar som ett binärt NBT-compound utan namn, en borttagen som `!` och dess id. Inga byte är en tom stack. En komponent som inte går att koda utelämnas ur en stack som ges, och ett föremål som inte är registrerat gör den till en tom stack. En position mer än 30 000 000 block ut längs x eller z, eller 20 000 000 längs y, och NBT med fler än 496 nivåer är `bad_argument`. Det som en annan plugin skyddar mot plugins med `world_guards_set` ger `conflict`, eller false där funktionen säger om något ändrades. Pluginens egna entiteter och block där kan fortfarande ändras, men nya kan inte sättas dit. |
| [Datamapp](data_folder.md) | En mapp i `plugins/` som läses och skrivs direkt. Sökvägar är relativa till den, med `/` mellan namnen. Där `data_folder` i `plugin.toml` är en lista börjar en sökväg med mappens namn. Ett anrop som misslyckas ger `not_found` när filen eller en mapp på vägen inte finns, `denied` för en sökväg utanför mappen eller en som systemet nekar, `budget_exceeded` över gränserna för anrop och byte, och `io_error` för allt annat. `last_error` säger sedan varför i ord. Tiden i de här anropen räknas inte mot pluginens budgetar. |
| [Databaser i datamappen](database.md) | SQLite-databaser i pluginens datamapp, styrda ett anrop i taget så som SQLites eget gränssnitt är. Det är för kod som har med sig en databasdrivrutin, som en plugin konverterad från Java. `async_sql` är enklare och håller inte upp ticken. SQL når inga filer utanför mappen: en `ATTACH` som `database_run` får ensam tar en sökväg i den, och alla andra, liksom `VACUUM INTO`, bara en databas i minnet. Varje anrop ger ett svar som börjar med 33 byte, little-endian: SQLites resultatkod (`i32`), flaggor (`u8`: 1 för en öppen transaktion, 2 där anropet misslyckades för att SQLite skulle ha väntat på ett lås, som en annan av pluginens anslutningar kan ha, 4 för ett anrop som fortsätter utanför ticken), `changes()`, `total_changes()` och ID:t för den senast infogade raden (`i64` var), och längden på det SQLite säger om ett fel (`u32`), som står i slutet av svaret. Ett fel i SQLite är också ett sådant svar. Ett anrop som misslyckas ger `bad_handle` för en databas eller en sats som inte finns, `denied` för en sökväg utanför mappen, och `budget_exceeded` över datamappens gränser. Tiden i de här anropen räknas inte mot pluginens budgetar. |
| [Webbsidor](web.md) | Sökvägar på serverns egen port vars förfrågningar går till ett program på den här maskinen, och adressen där en spelares webbläsare hittar dem. |
| [Händelser](events.md) | Varje händelse, dess omfång och dess fält. |
| [Leverantörer](providers.md) | Varje utbytbart spelsystem och dess åtgärder. |
| [Typer](types.md) | Enum-typer och layouterna för bulkposter. |

## Statusar {#statuses}

| Status | Kod | Betyder |
| --- | --- | --- |
| `ok` | 0 | Anropet lyckades. |
| `bad_argument` | -1 | Ett argument är utanför intervallet, ett enum-värde är inte definierat, eller en pekare och längd ryms inte i pluginens minne. |
| `bad_handle` | -2 | Ett handtag är null där ett krävs, eller av fel sort. |
| `stale_handle` | -3 | Ett handtags generation matchar inte längre dess plats: spelaren lämnade, entiteten togs bort eller uppgiften avslutades. |
| `unsupported` | -4 | Den här värden tillhandahåller inte funktionen eller dess feature, eller så lade en nyare minorversion till den. Kontrollera `has_feature` först. |
| `wrong_scope` | -5 | Funktionen kan inte anropas från omfånget för den här kontexttoken, som en regionfunktion från en arbetare för världsgenerering. |
| `wrong_phase` | -6 | Funktionen är inte giltig vid den här tidpunkten: den är bara giltig medan pluginen laddas, innan världen gör det, och laddningen är klar; eller den ändrar något och anropet bara läser, som `mob_ai`s `sense` gör; eller den skickar en leverantörs anrop vidare utanför det anropet, eller en andra gång i ett. |
| `missing_capability` | -7 | Pluginen fick inte behörigheten som funktionen behöver. |
| `stale_context` | -8 | Kontexttoken matchar inte ett aktivt anrop, eller hör till ett som har avslutats, så dess vyer är borta. |
| `not_found` | -9 | Det namngivna finns inte: ett id, en värld, en spelare, en tjänst eller en lagrad post. |
| `denied` | -10 | Värden nekade begäran, som en teleport som en annan plugin avbröt eller en behörighet som spelaren saknar. |
| `out_of_region` | -11 | En position eller entitet ligger utanför chunkarna som den anropande regionen äger. Skicka ett meddelande för att nå den i stället. |
| `conflict` | -12 | Namnet, id:t eller den exklusiva leverantörens mål är redan upptaget av en annan plugin. |
| `bad_utf8` | -13 | Ett strängargument är inte giltig UTF-8. |
| `bad_layout` | -14 | En bulkbuffert längd stämmer inte med dess layout, eller NBT-bytes går inte att avkoda. |
| `budget_exceeded` | -15 | Pluginen överskred sin budget för tick eller världsgenerering, och värden stoppade anropet. Ett anrop för en annan plugins behållare eller lager ger det också när tiden i ticken för det är slut: den andra pluginen tillfrågades inte, och anroparen fortsätter. |
| `protocol_mismatch` | -16 | Ett protokollåst anrop matchar inte protokollversionen som den här servern talar, eller pluginens deklarerade `protocol`-intervall. |
| `io_error` | -17 | En asynkron åtgärd misslyckades utanför pluginen: nätverket, disken eller databasen. |
| `pending` | -18 | En asynkron åtgärd har inte slutförts ännu. |
| `internal` | -19 | Värden misslyckades på ett sätt som pluginen inte kan åtgärda. Värden loggar detaljerna. |
| `service_failed` | -20 | Tjänsten som ett `service_call` nådde, eller leverantören som `provider_call_next` nådde, fick panik, kraschade, överskred sin egen budget eller svarade med mer än 1 MiB. Inget den gjorde står kvar. Även när pluginen vars behållare eller lager det frågades efter misslyckades. Den kan ha ändrat något först. |

## Omfång {#scopes}

| Omfång | Tokenvärde | SDK-typ | Täcker |
| --- | --- | --- | --- |
| `region` | 1 | `RegionCtx` | En regions tick: händelser, spelarkommandon, uppgifter på spelare, entiteter och chunkar, och meddelanden till en position. Vyer av allt i regionen är giltiga tills hanteraren returnerar (D16, D50). |
| `global` | 2 | `GlobalCtx` | Den globala fasen på en tråd: laddning och urladdning, `@every`-timers, meddelanden till den globala instansen och konsolkommandon. Den når regioner bara via meddelanden. |
| `worldgen` | 3 | `WorldgenCtx` | En chunkarbetartråd: ett genereringssteg eller ett anrop till chunklagringen. Tillståndslös, och seedad per världsseed, plugin, chunk och steg, så anrop kan köras i vilken ordning som helst och parallellt. |
| `net` | 4 | `NetCtx` | En anslutnings nätverkshantering: statusping, inloggning, konfiguration, råa paket och egna payloads, före eller utanför regionens tick. |
| `storage` | 5 | `StorageCtx` | En låst leverantörsinstans lagringsarbetare. Dess lagringshandtag är inte giltigt i andra anrop. |
| `server` | 6 | `ServerCtx` | Hela servern, på en tråd medan ingen region tickar: varje händelse, kommando, uppgift, meddelande och asynkront resultat för en plugin som har beviljats `whole_world`, i stället för region- eller global-omfånget. Alla spelare som är online, block och entiteter, i alla regioner och världar, räknas som i den här regionen. Ett anrops egna ändringar syns i dess senare läsningar och görs när det returnerar, om det lyckas. Inläsning, urladdning, leverantörer och tjänster behåller sina vanliga omfång. Kom i 1.20. |
| `live` | 7 | `LiveCtx` | Pluginens liveinstans, på servertråden, mellan serverns egna steg: en `LiveCall`, eller ett av pluginens återanrop. Det som den ändrar i världen ändras direkt. Kräver behörigheten `live`. |

## Kontexttokens {#context-tokens}

Kontexttoken är en `u64` som värden skapar för varje anrop: anropsplatsen i bit 0 till 31, dess löpnummer i bit 32 till 55, omfånget (1 region, 2 global, 3 världsgenerering, 4 nät, 5 lagring, 6 server, 7 live) i bit 56 till 59, och flaggor i bit 60 till 63, där bit 60 markerar laddningsfasen. Varje funktion tar den först. En token som inte stämmer exakt med den token som värden skapade för ett pågående anrop ger `stale_context`.

## Handtag {#handles}

Ett handtag är en `u64`: platsens index i bit 0 till 31, platsens generation i bit 32 till 55 och handtagets typ i bit 56 till 63. Noll är nollhandtaget. Ett handtag vars generation inte längre stämmer med dess plats ger `stale_handle`. För ett `registry_entry`-handtag är index postens numeriska id vid körning i dess register, som bulkbuffertar bär som en `u32`, utom under upptäckten av paket. En egen post i ett register som bygger på paket har då bit 31 satt i sitt index. Dess handtag förblir giltigt för `id_name`; slå upp namnet igen efter laddningen för det numeriska id:t.

| Typ | Kod | Kan sparas | Är |
| --- | --- | --- | --- |
| `player` | 1 | ja | En inloggad eller känd spelare. |
| `entity` | 2 | ja | En entitet i en inläst chunk. |
| `world` | 3 | ja | En inläst värld (en dimension). |
| `chunk` | 4 | ja | En chunkkolumn, för chunkdata och chunkuppgifter. |
| `inventory` | 5 | nej | En behållares eller spelares inventarium, eller en virtuell behållare. |
| `registry_entry` | 6 | ja | En post som är giltig för den här körningen av servern. Dess index är id:t vid körning om inte bit 31 är satt under upptäckten av paket. Slå upp namnet efter laddningen för det slutliga id:t. |
| `task` | 7 | ja | En schemalagd uppgift. |
| `scratch` | 8 | nej | En tillfällig buffert som värden äger och som håller ett stort resultat, läst i delar från en offset med `scratch_read` och frigjord med `scratch_free` (eller när anropet slutar). |
| `connection` | 9 | nej | En klientanslutning, från handskakningen och framåt. I ett nätanrop anger `0x0900000000000000` (typ 9, generation och plats noll) den aktuella anslutningen. Region- och globala anrop kräver ett levande handtag. |
| `config_task` | 10 | ja | En konfigurationsuppgift som pluginen registrerat. |
| `virtual_object` | 11 | ja | Ett objekt som bara finns i paket och visas för utvalda spelare. |
| `async_op` | 12 | ja | En asynkron I/O-åtgärd som pågår eller är klar. |
| `service` | 13 | ja | En tjänst som en plugin exporterar åt andra. |
| `subscription` | 14 | ja | En prenumeration på en händelse eller ett paket. |
| `provider` | 15 | ja | Ett anspråk på ett spelsystem. |
| `command` | 16 | ja | Ett registrerat kommando. |
| `rpc_method` | 17 | ja | En metod som registrerats i hanteringsserverns JSON-RPC-API. |
| `filter` | 18 | nej | Vilka entiteter en plugin vill ha, skapat när den laddas. |

## Features {#features}

| Feature | Bit | Sedan | Täcker |
| --- | --- | --- | --- |
| `core` | 0 | 1.0 | Loggning, tid, id:n, text, spelare, entiteter, världar, block, inventarier, händelser, kommandon, behörigheter, data, konfiguration, uppgifter och meddelanden. Varje värd har det. |
| `worldgen` | 1 | 1.0 | Leverantörer av världsgenerering och funktionerna för världsgenerering som läser och skriver sektionerna i ett chunksteg. |
| `dynamic_worlds` | 2 | 1.0 | Skapa och ladda ur världar under körning, med egna generatorer och chunklagring. |
| `custom_registries` | 3 | 1.0 | Registrering av egna block, blocktillstånd, föremål, datakomponenter, entiteter, blockentiteter, vätskor, menyer, recept, partiklar och ljud innan världen läses in. |
| `providers` | 4 | 1.0 | Anspråk på utbytbara spelsystem: mobb-AI, vägsökning, spawning, strid, fysik, blockregler, loot, recept, byteshandel, chunklagring, autentisering, behörigheter och vyer per spelare. |
| `virtual` | 5 | 1.0 | Objekt som bara finns i paket och visas för utvalda spelare: falska block och entiteter, hologram, bossmätare, poängtavlor i sidopanelen, lag, poster i tab-listan, kameror och världsgränser bara för spelaren. Andra typer returnerar `unsupported`. |
| `async_io` | 6 | 1.0 | HTTP utanför ticken, filer i pluginens mapp, en SQLite-databas per plugin och socketar, vars resultat kommer in i ticken som inspelade indata (D21). |
| `raw_packets` | 7 | 1.0 | Protokollbunden åtkomst till råa paket och handskakningen. En plugin som använder det anger sitt `protocol`-intervall i `plugin.toml`. |
| `modded_clients` | 8 | 1.0 | Konfigurationsuppgifter, egna payload-kanaler och ommappning av register per anslutning, för portar av klientmoddar till serversidan. |
| `services` | 9 | 1.0 | Tjänster som en plugin exporterar och andra anropar, över native pluginer och WASM-pluginer. |
| `plugin_events` | 10 | 1.0 | Händelser som en plugin definierar och utlöser, och som andra pluginer prenumererar på. Native pluginer och WebAssembly-pluginer har det; en plugin på en annan körmiljö har det inte. |
| `management_rpc` | 11 | 1.0 | Metoder som en plugin lägger till i hanteringsserverns JSON-RPC-API. |
| `resource_packs` | 12 | 1.8 | Resurspaket som en plugin publicerar medan servern kör, och som spelarna hämtar från serverns egen port eller från adressen som operatören har angett. |
| `live` | 14 | 1.22 | En liveinstans: minne som varar mellan pluginens anrop, utom de för worldgen och råpaket, och funktioner som läser och ändrar världen direkt. Bara native-pluginer. |
| `feature_types` | 15 | 1.22 | Feature-typer från pluginen som datapaket kan använda i världsgenereringen. Ett förbyggt native-bibliotek har det också. |
| `storage_jobs` | 17 | 1.44 | Jobb för en `storage_claim`-leverantör: servern säger vilka poster den snart läser, kör arbete som leverantören delar ut på andra trådar och ber om underhåll medan inget annat efterfrågas. Guiden för lagringsleverantörer beskriver operationerna. |
| `data_folder` | 13 | 1.20 | En mapp i `plugins/` som en plugin läser och skriver direkt, till exempel den den hade som Java-plugin. |
| `web` | 16 | 1.28 | Webbsidor på serverns egen port, eller på en port som operatören anger, som ett program på den här maskinen svarar på. En server med `plugin-web=false` har den inte. |
| `complete_worldgen` | 18 | 1.132 | Bara --render-generator och --check-generator med en enda plugin erbjuder det här steget. Det är inte tillgängligt på servern. |

## Behörigheter {#capabilities}

Ett insticksprogram begär behörigheter i `plugin.toml`. Som standard får det alla som operatören inte nekat i `plugins/capabilities.toml`, utom `ore_settings`, `recovery_read`, `recovery_history`, `recovery_write`, `recovery_compensate` och `pause_hold` som alltid kräver uttryckligt tillstånd där. Med `require-trusted-plugins=true` räcker det att begära de behörigheter som ges på begäran. Övriga måste operatören ge där eller, om behörigheten tillåter det, lista insticksprogrammet i `trusted-plugins` (D15, D2514).

| Behörighet | Bit | Ges på begäran | Tillåter |
| --- | --- | --- | --- |
| `events` | 0 | ja | Prenumerera på händelser och ändra deras utfall. |
| `commands` | 1 | ja | Registrera kommandon och svara deras avsändare. |
| `world_write` | 2 | ja | Ändra block, blockentiteter, entiteter och inventarier. |
| `player_admin` | 3 | ja | Sparka ut och överföra spelare, ändra deras spelläge eller förmågor och ge dem behörigheter, även till alla Minecrafts kommandon, till exempel `/op`. Med `require-trusted-plugins=true` räknas en nod för ett av Minecrafts kommandon, eller `minecraft.commandblock`, som satts till true bara om den kommer från en plugin som också har `session_op`. |
| `persistence` | 4 | ja | Spara sparad data och sessionsdata bredvid världen (D36). |
| `messaging` | 5 | ja | Skicka meddelanden till andra pluginer, definiera pluginhändelser, och exportera och anropa tjänster. |
| `virtual` | 6 | ja | Visa objekt som bara finns i paket och virtuella behållare för spelare. |
| `files` | 7 | ja | Läsa och skriva filer i pluginens egen mapp. |
| `sqlite` | 8 | ja | Använda pluginens egen SQLite-databas. |
| `registries` | 9 | nej | Registrera eget innehåll, vilket ändrar sparade världar och vad klienterna måste känna till, och lägga till ett datapaket som ändrar spelets data så länge pluginen är laddad. |
| `providers` | 10 | nej | Omsluta eller ersätta ett spelsystem. Med `require-trusted-plugins=true` räknas en behörighetsleverantörs ja till ett av Minecrafts kommandon bara om pluginen också har `session_op`, medan ett nej alltid räknas. |
| `dynamic_worlds` | 11 | nej | Skapa och ladda ur världar. |
| `console` | 12 | nej | Köra kommandon som konsolen, och lägga funktioner, strukturer och världsgenerering, som kan köra kommandon, i ett datapaket som pluginen gör. |
| `net_http` | 13 | nej | Göra HTTP- och HTTPS-förfrågningar till andra värdar. |
| `sockets` | 14 | nej | Öppna TCP-, UDP- och WebSocket-anslutningar. |
| `raw_packets` | 15 | nej | Läsa, ändra och avbryta de råa paket som klienter skickar och får, skicka råa paket och ändra handskakningar. |
| `auth` | 16 | nej | Avgöra inloggningar som autentiseringsleverantör, eller släppa in en spelare med ett annat namn eller UUID. |
| `modded_clients` | 17 | nej | Registrera egna payload-kanaler och konfigurationsuppgifter, skicka egna payloads, mappa om register-id:n per anslutning, registrera föremål utan `base`, som bara en moddad klient visar, registrera block som en vanilla-klient skulle visas på ett annat sätt än servern har dem, och registrera entiteter vars mått skiljer sig från deras vanilla-`template`. |
| `session_op` | 18 | nej | Åsidosätta inloggade spelares operatörsnivåer tills de kopplar från. Behövs också för att ge spelare Minecrafts kommandon med `player_set_permissions` där `require-trusted-plugins=true`. Med `require-trusted-plugins=true` krävs en uttrycklig tilldelning, även för betrodda pluginer. Där behöver även en behörighetsleverantör den för att dess ja till ett av Minecrafts kommandon ska räknas. |
| `management_rpc` | 19 | nej | Registrera metoder i hanteringsserverns JSON-RPC-API, som dess klienter anropar med hanteringshemligheten. |
| `moderation` | 20 | nej | Läsa, skapa och villkorligt ta bort bannlysningar av spelare. |
| `mine_as_player` | 21 | nej | Begära ytterligare brytningsåtgärder i överlevnad efter att en spelare brutit ett block. Med `require-trusted-plugins=true` krävs en uttrycklig tilldelning, även för betrodda pluginer. |
| `protect_mining` | 22 | nej | Lägga in veto mot en spelares brytning innan ett block tas bort. Med `require-trusted-plugins=true` krävs en uttrycklig tilldelning, även för betrodda pluginer. |
| `action_audit` | 23 | nej | Granska data om blockentiteter och inventarier i åtgärdsposter och lägga in veto mot brytning före simuleringen. Med `require-trusted-plugins=true` krävs en uttrycklig tilldelning, även för betrodda pluginer. |
| `udp_listen` | 24 | nej | Lyssna efter UDP-datagram i realtid och svara senaste motparter. Med `require-trusted-plugins=true` krävs en uttrycklig tilldelning, även för betrodda pluginer. |
| `mine_from_origin` | 25 | nej | Tillåter `try_break_as_player` utanför vanlig räckvidd inom 16 block från den ursprungliga brytningen, eller så långt serverägaren har angett för pluginen. Kräver också `mine_as_player`. Med `require-trusted-plugins=true` krävs uttryckliga tilldelningar för båda, även för betrodda pluginer. |
| `mining_observer` | 26 | nej | Läs begränsade observationer av brytning och av vilka block som visats i närheten. I strikt läge behöver även betrodda pluginer ett uttryckligt medgivande. |
| `visibility_control` | 27 | nej | Styr tillfälligt striktare synlighet för en spelare. I strikt läge behöver även betrodda pluginer ett uttryckligt medgivande. |
| `whole_world` | 28 | nej | Nå alla spelare, block och entiteter på servern från alla anrop. Pluginens händelser, kommandon, uppgifter, meddelanden och asynkrona resultat körs i omfånget `server`, på en tråd medan ingen region tickar. |
| `live` | 31 | nej | Behåll minne mellan anrop och ändra alla världar, entiteter och spelare direkt, på servertråden och utan tickbudget. En plugin som får detta och inte är native, eller är byggd med ett SDK från före 1.22, laddas inte. |
| `hold_tick` | 30 | nej | Ta upp till 5 sekunder på en tick, som kod skriven för Paper kan, där ett annat plugin skulle stoppas vid sin tickbudget. Servern väntar på det, och loggen säger när det hände. Med `require-trusted-plugins=true` krävs operatörens beviljande eller ett betrott plugin. |
| `data_folder` | 29 | nej | Läsa och skriva mappen som `data_folder` anger i `plugin.toml`, `plugins/<data_folder>/`, med anrop som svarar direkt. Med `require-trusted-plugins=true` måste operatören ge behörigheten, eller så måste pluginen vara betrodd. |
| `world_files` | 61 | nej | Läsa filerna i alla världar på servern med `world_file_open`. Det omfattar alla spelares inventarium, enderkista och position. Med `require-trusted-plugins=true` måste operatören ge behörigheten, eller så måste pluginen vara betrodd. |
| `server_log` | 62 | nej | Få varje rad som servern skriver i loggen, med händelsen `log_lines`. Loggen kan innehålla privata saker: spelares IP-adresser, vad de säger och vilka kommandon de kör, även lösenord i dem. Med `require-trusted-plugins=true` måste operatören ge behörigheten, eller så måste pluginen vara betrodd. |
| `tcp_listen` | 60 | nej | Öppna TCP-portar och ta emot anslutningarna som kommer, på det som `listen` i `plugins/capabilities.toml` tillåter. Med `require-trusted-plugins=true` krävs en uttrycklig tilldelning, även för betrodda pluginer. |
| `web` | 32 | nej | Skicka webbförfrågningar utifrån vidare till ett program på den här maskinen, som annars bara kunde nås härifrån. |
| `reserved_loot` | 33 | nej | Reservera oöppnade kistor och tunnor efter vilken loot-tabell de använder. I strikt läge behöver även betrodda pluginer ett uttryckligt medgivande. |
| `ore_settings` | 34 | nej | Ändra fyra malminställningar i `calcite.properties` för nästa start. Ägaren måste alltid ge uttryckligt tillstånd, även för betrodda insticksprogram med `require-trusted-plugins=false`. |
| `pause_hold` | 35 | nej | Låter en tom server fortsätta ticka. Ägaren måste uttryckligen ge behörigheten även till betrodda pluginer. Ett avslag går före. |
| `broadcast_filter` | 36 | nej | Läs och filtrera systemmeddelanden som skickas med `server_broadcast`, inklusive behörighet och mottagare. Strikt läge kräver uttryckligt tillstånd även för betrodda tillägg. |
| `recovery_read` | 37 | nej | Läs ögonblicksbilder och resultat från återställning. I båda lägena måste ägaren ge uttryckligt tillstånd, även till betrodda insticksprogram. Ett avslag har företräde. |
| `recovery_history` | 38 | nej | Följ bekräftade ändringar i inventariet och dödsfall. I båda lägena måste ägaren ge uttryckligt tillstånd, även till betrodda insticksprogram. Ett avslag har företräde. |
| `recovery_write` | 39 | nej | Begär en återställning som kontrollerar det aktuella tillståndet. I båda lägena måste ägaren ge uttryckligt tillstånd, även till betrodda insticksprogram. Ett avslag har företräde. |
| `recovery_compensate` | 40 | nej | Låt ett insticksprogram med skrivrättighet för återställning ge kompensation. I båda lägena måste ägaren ge uttryckligt tillstånd, även till betrodda insticksprogram. Ett avslag har företräde. |

### Importer efter behörighet {#imports-by-capability}

En `plugin.wasm` som importerar någon av de här `calcite_v1`-funktionerna måste be om dess behörighet i `plugin.toml`. Pluginkatalogen kontrollerar en uppladdnings importer mot den här tabellen före granskningen. Funktioner som inte listas behöver ingen behörighet.

| Behörighet | Importer |
| --- | --- |
| `events` | `event_subscribe`, `event_lookup`, `event_subscribe_filtered`, `event_set_required`, `event_levels` |
| `commands` | `command_register`, `command_add`, `command_remove` |
| `world_write` | `player_teleport`, `entity_spawn`, `entity_remove`, `entity_teleport`, `entity_set_velocity`, `entity_damage`, `entity_heal`, `entity_add_effect`, `entity_nbt_merge`, `block_set`, `blocks_write`, `block_entity_nbt_merge`, `chunk_section_write`, `inventory_set`, `team_create`, `team_remove`, `team_format`, `player_set_team`, `entity_remove_effect`, `player_heal`, `container_set_loot_table`, `player_merchant_reset`, `player_give_experience`, `player_set_food`, `world_set_border_size`, `world_set_border_center`, `world_set_pvp`, `world_set_spawning`, `world_set_difficulty`, `world_set_time`, `world_set_weather`, `terrain_request`, `world_restore`, `player_grant_sequence`, `player_grant_items`, `player_teleport_cost`, `player_equipment_effects`, `world_guards_set`, `world_edit`, `world_edit_read`, `world_edit_end`, `world_copy`, `player_teleport_cost_points`, `player_give_levels`, `player_set_experience`, `block_decay_leaves`, `chunk_load`, `player_move_by`, `crafting_transfer`, `world_guards_read`, `player_merchant_preview`, `player_item_sequence`, `player_item_transaction`, `player_set_enchantment_seed`, `player_set_post_effects`, `player_change_post_effect`, `player_resend_post_effects`, `entity_swing`, `entity_hurt_animation`, `player_spin_attack`, `projectile_hit_entity`, `player_teleport_request`, `entity_nbt_remove`, `player_ally_rules`, `player_set_ally_rule`, `player_remove_ally_rule`, `entity_damage_with`, `world_set_void_damage`, `terrain_request_batch`, `entity_display_update`, `player_drop_slot`, `player_drop_stack`, `world_drop_item`, `world_feature_preview`, `world_set_game_rule`, `world_set_border_effects`, `scoreboard_change`, `player_advancement_change`, `menu_open`, `menu_close`, `menu_set_title`, `menu_set_property`, `player_select_slot`, `player_set_cooldown`, `recipe_add`, `recipe_remove`, `recipe_reset`, `recipe_book_change`, `menu_set_offers`, `entity_act`, `world_act`, `block_act`, `world_change`, `map_change`, `menu_leave`, `block_update`, `chunks_load`, `connection_go_on`, `connection_act`, `advancement_load`, `advancement_remove`, `player_add`, `brew_mix_add`, `brew_mix_remove`, `brew_mix_reset` |
| `player_admin` | `player_set_game_mode`, `player_kick`, `player_transfer`, `player_set_abilities`, `player_reconfigure`, `player_change_server`, `player_run_command`, `player_set_permissions`, `player_run_command_now`, `permission_answers` |
| `persistence` | `data_read`, `data_write`, `data_remove`, `player_data_read`, `player_data_write` |
| `messaging` | `event_define`, `event_fire`, `message_send_plugin`, `service_export`, `service_lookup`, `service_call`, `server_plugins`, `plugin_services`, `plugin_description` |
| `virtual` | `inventory_open_virtual`, `virtual_create`, `virtual_update`, `virtual_show`, `virtual_hide`, `virtual_destroy`, `player_set_prefix`, `player_set_prefix_layer`, `player_open_book`, `inventory_track_virtual`, `inventory_edit_virtual`, `inventory_close_virtual`, `inventory_set_virtual_title`, `player_set_skin`, `player_reset_skin`, `inventory_set_virtual_interactive`, `player_set_suffix`, `pause_dialog_set`, `dialog_show`, `world_set_biome_remap`, `world_clear_biome_remap` |
| `files` | `async_file` |
| `sqlite` | `async_sql` |
| `registries` | `registry_register`, `block_states_register`, `recipe_register`, `data_pack_file`, `loot_table_add`, `data_pack_put`, `data_pack_read` |
| `providers` | `provider_claim`, `permission_invalidate`, `mob_navigate`, `mob_stop`, `mob_look_at`, `mob_set_target`, `mob_attack`, `goal_remove`, `goal_move`, `goal_add`, `path_malus_set`, `path_block_type_set`, `provider_claim_ops`, `worldgen_claim`, `brain_sensor_edit`, `brain_behavior_edit`, `worldgen_generator` |
| `dynamic_worlds` | `world_create`, `world_unload`, `storage_claim`, `world_open_state`, `storage_file_read`, `storage_file_replace`, `storage_file_rename`, `storage_file_remove`, `storage_file_sync`, `world_snapshot`, `world_rollback`, `world_delete`, `storage_file_read_at`, `storage_file_write_at`, `storage_file_size`, `storage_current_handle`, `world_template_list`, `world_regenerate`, `world_open`, `world_close`, `terrain_next`, `terrain_make`, `world_move_out`, `world_remove`, `world_clone` |
| `console` | `command_run_console`, `server_set_setting`, `command_run_now` |
| `net_http` | `async_http`, `player_profile_by_name`, `player_profile_by_uuid` |
| `sockets` | `async_socket`, `async_start_tls` |
| `raw_packets` | `packet_intercept`, `packet_read`, `packet_replace`, `packet_cancel`, `packet_send`, `handshake_read`, `handshake_replace`, `packet_intercept_for`, `connection_translate`, `frame_replace`, `frame_emit`, `connection_protocol_set`, `connection_disconnect`, `connection_set_encryption`, `connection_set_compression`, `connection_login_complete`, `registry_remap_fallback`, `connection_server_steers`, `connection_clicks_by_item`, `connection_use_once`, `connection_resend`, `connection_resend_chunk`, `connection_resend_light`, `frame_next`, `connection_loads_pack` |
| `auth` | `auth_complete` |
| `modded_clients` | `channel_register`, `custom_payload_send`, `config_task_register`, `config_task_finish`, `registry_remap`, `custom_payload_channel`, `pack_registry_send`, `recipe_stream`, `recipe_holders_stream`, `net_payload_kind`, `channel_open`, `channel_close`, `player_send_payload`, `channel_open_quietly` |
| `session_op` | `player_set_op_level`, `player_clear_op_level` |
| `management_rpc` | `rpc_register` |
| `moderation` | `player_ban_create`, `player_ban_read`, `player_ban_pardon`, `access_read`, `access_change` |
| `mine_as_player` | `try_break_as_player`, `break_blocks_as_player`, `break_batch_result` |
| `action_audit` | `world_changes_watch`, `world_changes_read` |
| `udp_listen` | `async_udp_listen` |
| `mining_observer` | `player_mining_views`, `mining_visibility_settings`, `mining_visibility_stats` |
| `visibility_control` | `player_visibility_profile`, `player_set_visibility_profile` |
| `whole_world` | `argument_look` |
| `live` | `live_event`, `live_block_get`, `live_blocks_read`, `live_block_set`, `live_block_break`, `live_block_update`, `live_signal`, `live_signal_set`, `live_tick_schedule`, `live_block_entity_read`, `live_block_entity_write`, `live_chunk_state`, `live_worlds`, `live_world`, `live_clip`, `live_collide`, `live_level_event`, `live_destroy_progress`, `live_sound`, `live_particles`, `live_game_event`, `live_explode`, `live_drops`, `live_loot`, `live_light`, `live_biome`, `live_survives`, `live_entities`, `live_entity`, `live_entity_by_uuid`, `live_entity_spawn`, `live_item_spawn`, `live_entity_remove`, `live_entity_place`, `live_entity_move`, `live_entity_motion`, `live_entity_set`, `live_entity_read`, `live_entity_write`, `live_entity_kept`, `live_entity_keep`, `live_entity_client`, `live_entity_slot`, `live_entity_hurt`, `live_entity_ride`, `live_entity_riders`, `live_entity_stack`, `live_entity_stack_set`, `live_watchers`, `live_chunk_watchers`, `live_player`, `live_player_stack`, `live_player_stack_set`, `live_player_give`, `live_player_cooldown`, `live_player_grant`, `live_player_stat_add`, `live_player_using`, `live_menu_open`, `live_menu_slots`, `live_menu_slot`, `live_menu_number`, `live_menu_close`, `live_container`, `live_container_read`, `live_container_set`, `live_container_side`, `live_container_may`, `live_tag`, `live_resources`, `live_resource`, `live_item`, `live_burn_time`, `live_act`, `live_stack_encode`, `live_stack_decode`, `live_stack_json`, `live_may_build`, `live_craft`, `live_player_stacks`, `live_block_shape`, `live_block_entity_client`, `live_portal_exit`, `live_entity_effect`, `live_fluid_tick`, `live_scores`, `live_objective_add`, `live_score_set`, `live_player_stat_value`, `live_text_resolve`, `live_entity_level`, `live_entity_box`, `live_entity_seat`, `live_entity_held`, `live_entity_spawn_data`, `live_entity_numbered`, `live_entity_extra`, `live_entity_watch`, `live_block_projectile`, `live_entity_attacked`, `live_entity_event`, `live_tree`, `live_entity_through`, `live_dispense`, `live_entity_block_effects`, `live_may_build_as`, `live_block_boxes`, `live_may_use`, `live_entity_swing`, `live_map`, `live_map_mark`, `live_map_unmark`, `live_map_mark_data`, `live_data_fix`, `live_block_placed`, `live_guarded`, `live_chunk_pause`, `live_storage_read`, `live_storage_move`, `live_entity_swing_animation`, `live_entity_get`, `live_entity_hurt_animation`, `live_minecart_explode`, `live_raider`, `live_raider_join`, `live_raider_leave`, `live_player_hook`, `live_hook_pull`, `live_hook_retrieve`, `live_craft_preview`, `live_item_info`, `live_fluid_info`, `live_sign_editor`, `live_sign_editor_set`, `live_explode_with_source`, `live_score_triggerable`, `live_score_set_triggerable`, `live_player_stack_cooldown`, `live_environment`, `live_environment_at`, `live_entity_sounds`, `live_clip_hits`, `live_entity_weapon`, `live_player_stat_edit`, `live_team`, `live_team_of`, `live_team_entry`, `live_team_members`, `live_team_edit`, `live_team_move`, `live_spawner`, `live_cart_spawner`, `live_spawner_edit`, `live_cart_spawner_edit`, `live_spawner_reset`, `live_cart_spawner_reset`, `live_trial_spawner`, `live_entity_active_item`, `live_actor_controls`, `live_projectile_state`, `live_arrow_edit`, `live_projectile_can_hit`, `live_objective`, `live_objective_edit`, `live_score`, `live_score_edit`, `live_score_reset`, `live_equipment_apply`, `live_conversion_state`, `live_conversion_edit`, `live_mob_timer`, `live_mob_timer_set`, `live_creeper_fuse`, `live_creeper_fuse_edit`, `live_bee_timers`, `live_bee_timers_edit`, `live_explode_at`, `live_storage_slot_move`, `live_player_revoke`, `live_scoreboard_names`, `live_display_slot`, `live_objective_remove`, `live_team_page`, `live_entry_reset`, `live_item_storage_read`, `live_item_storage_move`, `live_mob_link`, `live_mob_link_set`, `live_mob_spot`, `live_mob_spot_set`, `live_raids`, `live_raid_heroes`, `live_raid_set` |
| `hold_tick` | `async_wait` |
| `data_folder` | `data_folder_read`, `data_folder_write`, `data_folder_append`, `data_folder_stat`, `data_folder_list`, `data_folder_make`, `data_folder_remove`, `data_folder_rename`, `database_open`, `database_close`, `database_run`, `database_prepare`, `database_step`, `database_reset`, `database_set`, `database_columns`, `database_copy`, `database_result`, `data_folder_space`, `data_folder_set_modified`, `world_folder_stat`, `world_folder_list`, `data_folder_read_part` |
| `world_files` | `world_file_open`, `world_file_read`, `world_file_close` |
| `tcp_listen` | `async_tcp_listen` |
| `web` | `web_route`, `web_url` |
| `ore_settings` | `ore_setting` |
| `pause_hold` | `server_pause_hold` |
| `recovery_read` | `recovery_query`, `recovery_result` |
| `recovery_history` | `recovery_watch` |
| `recovery_write` | `recovery_apply` |

## Exporter {#exports}

| Symbol | C-signatur | Returnerar | Gör |
| --- | --- | --- | --- |
| `calcite_v1_plugin_abi` | `uint32_t calcite_v1_plugin_abi(void)` | ABI-versionen som pluginen byggdes mot, som `major << 16 \| minor`. | Läses före allt annat. En plugin vars huvudversion skiljer sig från värdens avvisas med ett tydligt meddelande (D35). |
| `calcite_v1_bind` | `uint32_t calcite_v1_bind(const CalciteHostV1* host)` | Pluginens ABI-version vid framgång, eller 0 om tabellen är ogiltig eller dess huvudversion skiljer sig. | Bara för native pluginer. Ger pluginen värdtabellen, som SDK:ns native shim behåller och anropar genom. Värden anropar den en gång, efter `calx_init` och före `on_load`. Bara för native pluginer. |
| `calcite_v1_on_load` | `int32_t calcite_v1_on_load(uint64_t ctx)` | Noll eller mer vid framgång; en negativ status får laddningen att misslyckas, och värden loggar det. | Pluginens laddning, i en global kontext i laddningsfasen: registrera kommandon, behörigheter, händelser, register, leverantörer och tjänster här. |
| `calcite_v1_on_unload` | `int32_t calcite_v1_on_unload(uint64_t ctx)` | Noll eller mer vid framgång. | Pluginens urladdning, i en global kontext, före en omladdning, en hot restarts överlämning eller avstängning. Data som värden äger stannar hos värden. |
| `calcite_v1_on_call` | `int32_t calcite_v1_on_call(uint64_t ctx, uint32_t kind, uint64_t target, uint32_t input_len)` | Noll eller mer vid framgång; en negativ status räknas som ett fel mot automatisk inaktivering (D25). | Varje annat anrop från värden till pluginen: händelser, kommandon, uppgifter, meddelanden, leverantörsåtgärder, tjänster, slutförda asynkrona åtgärder, paket och konfigurationsuppgifter. |
