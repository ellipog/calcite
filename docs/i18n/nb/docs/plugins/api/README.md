---
title: Referanse for calcite_v1
description: Slik virker plugin-API-et i Calcite, med kallkonvensjon, versjoner, kapabiliteter og statuser, og en side for hver funksjonsgruppe.
---

# Referanse for calcite_v1

Generert av tools/gen_plugin_abi.calx fra plugins/api/v1/calcite_v1.toml. Ikke rediger filen for hånd.

Versjon 1.193 fra [`plugins/api/v1/calcite_v1.toml`](../../../../../../plugins/api/v1/calcite_v1.toml). Se [`docs/plugins/DESIGN.md`](../../../../../plugins/DESIGN.md) for designet (D2274).

Dette er det stabile, flate ABI-et mellom Calcite og pluginene. Native plugins (som kjører direkte på maskinen) bruker hosttabellen de får gjennom `calcite_v1_bind`. WASM-plugins importerer de samme funksjonene fra modulen `calcite_v1`. Argumentene er enkle C- og WASM-verdier som heltall, flyttall, 64-biters handles, et konteksttoken og par av pekere og lengder som viser til pluginens eget minne.

## Kallkonvensjon {#calling-convention}

- Alle funksjoner tar konteksttokenet først og returnerer en `i32`. Et negativt tall er en [statuskode](#statuses). Når kallet lykkes, får du 0, et antall, en boolsk verdi eller lengden på resultatet i byte, avhengig av funksjonen.
- En `bool` er en `u32` med verdien 0 eller 1. En enum er en `u32`. Handles og konteksttokener er `u64`.
- Argumenter av typen `str`, `bytes` eller en post med fast minneoppsett angis med en peker og en lengde i pluginens eget minne. En `str` er kodet i UTF-8. En post sendes som byte i little-endian-rekkefølge. `layouts:` betyr flere poster etter hverandre.
- Funksjonen skriver skalarverdier til en utpeker du sender inn til slutt. For `str`, `bytes` og poster sender du til slutt inn en buffer med peker og kapasitet. Funksjonen returnerer hele lengden på resultatet. Er det for stort, skriver den ingenting, og hosten beholder bytene til kallet avsluttes. Du kan dermed utvide bufferen og lese resultatet med `take_result` uten å utføre funksjonen på nytt. SDK-et gjør dette for deg.
- Native plugins bruker tabellen `CalciteHostV1` som sendes til `calcite_v1_bind`. Funksjonene ligger i rekkefølge etter funksjons-ID og tar tabellens `host`-peker først. WASM-plugins importerer hver funksjon under eget navn fra modulen `calcite_v1`. I begge tilfeller kaller SDK-modulen `calcite.abi` funksjonene som `calcite_v1_<name>`. Det native mellomlaget definerer dem ved hjelp av tabellen, mens `wasm32` bruker importene direkte.
- Hosten kaller bare en plugin via [eksportene](#exports). Pluginen henter selv inndataene til hvert kall med `invocation_input`. Dermed skriver hosten bare til pluginminnet når pluginen ber om det.
- For både native og WASM-plugins sjekker hosten at tokenet er nøyaktig det den opprettet for et aktivt kall, at konteksten er tillatt og at kallet skjer i innlastingsfasen hvis funksjonen krever det. Hosten sjekker også at funksjonen støttes og at pluginen har den nødvendige rettigheten.

## Versjonering {#versioning}

- En plugin bygget mot hovedversjon N kan lastes på alle hoster med hovedversjon N (D35). Hosten leser `calcite_v1_plugin_abi` først og avviser en annen hovedversjon med en tydelig melding.
- Underversjoner kan bare legge til funksjoner, hendelser, leverandører, enum-verdier, statuskoder, funksjonalitet og rettigheter. Hvert tillegg merkes med versjonen det kom i. Funksjons-ID-er tildeles fortløpende og gjenbrukes aldri.
- Før en plugin bruker funksjonalitet utenfor `core`, sjekker den `has_feature`. En funksjon fra en nyere underversjon returnerer `unsupported` på en eldre host. Det native mellomlaget sjekker tabellens `fn_count`, `struct_size` og at pekerne i tabellen ikke er NULL. Hosten kobler ukjente WASM-importer til en erstatningsfunksjon som returnerer samme status.
- Funksjoner som er bundet til protokollversjonen, leser eller skriver råpakker. Pluginen må oppgi hvilke versjoner den støtter i `protocol` i `plugin.toml`. Er serverens protokoll utenfor intervallet, avviser hosten pluginen, og `/upgrade` stopper som standard. Resten er versjonsuavhengig. ID-er slås opp etter navn ved innlasting og bygges aldri inn i pluginen.

## Sider {#pages}

| Side | Innhold |
| --- | --- |
| [Kjernefunksjoner](core.md) | ABI-versjon, funksjoner, rettigheter, feil, logging og inn- og utdata for det aktive kallet. |
| [Server, tid og tilfeldighet](server.md) | Spilltid, klokkeslett for ticken, spilleroversikt, fellesmeldinger og pluginens egne deterministiske strømmer av tilfeldige tall (D44). |
| [ID-er med navnerom](id.md) | Oppslag av ID-er med navnerom ved innlasting. Kompilerte plugins får handles i stedet for innebygde numeriske vanilla-ID-er og tåler Minecraft-oppdateringer uten å bygges på nytt. |
| [Tekst](text.md) | Tekstkomponenter som sendes over ABI-et i NBT-format, slik protokollen koder dem. |
| [Spillere](player.md) | Spillere via handles, med navn, posisjoner, meldinger, teleportering, spillmoduser og tilkoblinger. |
| [Entiteter](entity.md) | Entiteter via handles og øyeblikksbilder av flere entiteter om gangen. |
| [Verdener](world.md) | Verdener, høydekart, lyder og partikler samt verdener som opprettes mens serveren kjører. |
| [Blokker og chunker](block.md) | Blokktilstander enkeltvis eller i hele områder og chunkseksjoner, samt NBT for blokkentiteter. |
| [Inventarer og items](inventory.md) | Inventarer via handles, virtuelle beholdere og stabler med items i NBT-format. |
| [Hendelsesfunksjoner](event.md) | Abonnement på hendelser, endring og avbryting av den aktive hendelsen og hendelser definert av plugins. |
| [Kommandoer](command.md) | Brigadier-kommandotrær registrert ved innlasting, svar til avsendere og konsollkommandoer. |
| [Tillatelser](permission.md) | Tillatelsesnoder med standardverdier etter op-nivå og kontroll av tillatelser. |
| [Varige data og øktdata](data.md) | NBT-poster som hosten eier per spiller, entitet, chunk, verden eller global instans. De lagres ved siden av verdenen og i rescue-journalen (D36). |
| [Konfigurasjon](config.md) | Pluginens `config.toml`. |
| [Oppgaver](task.md) | Forsinkede og gjentakende oppgaver som følger eieren på tvers av regioner. |
| [Meldinger](message.md) | Meldinger mellom instanser av samme plugin og til andre plugins. De leveres i fast rekkefølge ved barrieren (D16, D50). |
| [Tjenester](service.md) | Typede tjenester som én plugin eksporterer og andre kaller, både native og WASM. |
| [Egendefinerte registre](registry.md) | En plugin registrerer oppføringer når den lastes inn. Nye ID-er legges til sist i de synkroniserte registrene. Se `registry_register` og `recipe_register` for reglene ved ny innlasting. |
| [Leverandørfunksjoner](provider.md) | Overtakelse av spillsystemer for å pakke dem inn eller erstatte dem, og kall til neste leverandør eller vanillas egen. |
| [Verdensgenerering](worldgen.md) | Seksjoner, høydekart, entiteter og blokkentiteter for ett trinn i genereringen av en chunk, i en worldgen-kontekst. |
| [Virtuelle objekter](virtual.md) | Objekter som bare finnes som pakker og vises til utvalgte spillere. |
| [Asynkron I/O](async.md) | I/O utenfor ticken. Resultatene tas opp som inndata til ticken, slik at `--replay` kan gjenskape dem uten kontakt med omverdenen (D21). |
| [Protokoll og tilkoblinger](net.md) | Råpakker, håndtrykk, egendefinerte datakanaler, konfigurasjonsoppgaver, omtilordning av register-ID-er og avgjørelser ved innlogging. Råpakkefunksjoner er bundet til protokollversjonen. |
| [RPC for administrasjon](rpc.md) | Metoder en plugin legger til i administrasjonsserverens JSON-RPC-API, og som klientene kan kalle. |
| [Resource packs](resource_pack.md) | Pakker en plugin publiserer mens serveren kjører, og adressen en spiller laster hver av dem ned fra. |
| [Live-instans](live.md) | Det en plugins live-instans kaller. Hver funksjon virker med en gang og ser det de før den gjorde. Posisjoner er i en hvilken som helst lastet chunk i en hvilken som helst verden. Der en av dem tar eller gir en stabel, er det kjøretids-ID-en til itemet som en `u32` i little-endian-format, antallet som en `i32` i little-endian-format, og deretter, når den har noen, komponentendringene som en binær NBT-compound uten navn, en fjernet komponent som `!` og ID-en. Ingen byte er en tom stabel. En komponent som ikke lar seg kode, utelates fra en stabel som gis, og et item som ikke er registrert, gjør den til en tom stabel. En posisjon mer enn 30 000 000 blokker ut langs x eller z, eller 20 000 000 langs y, og NBT med mer enn 496 nivåer er `bad_argument`. Det en annen plugin verner mot plugins med `world_guards_set`, gir `conflict`, eller false der funksjonen sier om noe ble endret. Pluginens egne entiteter og blokker der kan fortsatt endres, men nye kan ikke settes dit. |
| [Datamappe](data_folder.md) | Én mappe i `plugins/`, lest og skrevet med én gang. Stier er relative til den, med `/` mellom navnene. Der `data_folder` i `plugin.toml` er en liste, begynner en sti med navnet på mappen. Et kall som mislykkes, gir `not_found` når filen eller en mappe på veien ikke finnes, `denied` for en sti utenfor mappen eller en systemet nekter, `budget_exceeded` over grensene for kall og byte, og `io_error` for alt annet. `last_error` sier så hvorfor i klartekst. Tiden disse kallene bruker, teller ikke mot pluginens budsjetter. |
| [Databaser i datamappen](database.md) | SQLite-databaser i pluginens datamappe, styrt ett kall om gangen slik SQLites eget grensesnitt er. Det er for kode som har med sin egen databasedriver, som en plugin konvertert fra Java. `async_sql` er enklere, og holder ikke ticken igjen. SQL når ingen filer utenfor mappen: en `ATTACH` som `database_run` får alene, tar en sti i den, og enhver annen, som `VACUUM INTO`, bare en database i minnet. Hvert kall gir et svar som begynner med 33 byte, little-endian: resultatkoden fra SQLite (`i32`), flagg (`u8`: 1 for en åpen transaksjon, 2 der kallet mislyktes fordi SQLite ville ha ventet på en lås, som en annen av pluginens tilkoblinger kan ha, 4 for et kall som fortsetter utenfor ticken), `changes()`, `total_changes()` og ID-en til raden som sist ble satt inn (`i64` hver), og lengden på det SQLite sier om en feil (`u32`), som står på slutten av svaret. En feil i SQLite er også et slikt svar. Et kall som mislykkes, gir `bad_handle` for en database eller en setning som ikke finnes, `denied` for en sti utenfor mappen, og `budget_exceeded` over datamappens grenser. Tiden disse kallene bruker, teller ikke mot pluginens budsjetter. |
| [Nettsider](web.md) | Stier på serverens egen port der forespørslene går til et program på denne maskinen, og adressen nettleseren til en spiller finner dem på. |
| [Hendelser](events.md) | Alle hendelser med kontekster og felt. |
| [Leverandører](providers.md) | Alle utskiftbare spillsystemer og operasjonene deres. |
| [Typer](types.md) | Enum-typer og minneoppsett for poster som overføres i bolker. |

## Statuskoder {#statuses}

| Status | Kode | Betydning |
| --- | --- | --- |
| `ok` | 0 | Kallet lyktes. |
| `bad_argument` | -1 | Et argument er utenfor gyldig område, en enum-verdi er udefinert eller en peker og lengde går utenfor pluginminnet. |
| `bad_handle` | -2 | Et påkrevd handle er null eller har feil type. |
| `stale_handle` | -3 | Generasjonen til handlet stemmer ikke lenger med plassen det peker på. Spilleren har gått ut, entiteten er fjernet eller oppgaven er avsluttet. |
| `unsupported` | -4 | Hosten mangler funksjonen eller støtten den krever, eller funksjonen kom i en nyere underversjon. Sjekk `has_feature` først. |
| `wrong_scope` | -5 | Funksjonen kan ikke kalles fra konteksten tokenet gjelder for. Du kan for eksempel ikke kalle en regionfunksjon fra en tråd som genererer verdenen. |
| `wrong_phase` | -6 | Funksjonen kan ikke brukes nå. Den kan være begrenset til innlasting av pluginen før verdenen lastes, eller forsøke å endre noe i et skrivebeskyttet kall som `sense` i `mob_ai`. Det samme gjelder hvis du videresender et leverandørkall utenfor selve kallet eller mer enn én gang. |
| `missing_capability` | -7 | Pluginen har ikke fått rettigheten funksjonen krever. |
| `stale_context` | -8 | Konteksttokenet tilhører ikke noe aktivt kall, eller kallet er avsluttet og alle tilhørende visninger er ugyldige. |
| `not_found` | -9 | ID-en, verdenen, spilleren, tjenesten eller den lagrede posten finnes ikke. |
| `denied` | -10 | Hosten avviste forespørselen. En annen plugin kan ha avbrutt teleporteringen, eller spilleren kan mangle en tillatelse. |
| `out_of_region` | -11 | Posisjonen eller entiteten er utenfor chunkene som den kallende regionen eier. Send en melding i stedet. |
| `conflict` | -12 | En annen plugin har allerede tatt navnet, ID-en eller målet for en eksklusiv leverandør. |
| `bad_utf8` | -13 | Et strengargument er ikke gyldig UTF-8. |
| `bad_layout` | -14 | Lengden på bufferen stemmer ikke med minneoppsettet, eller NBT-bytene kan ikke dekodes. |
| `budget_exceeded` | -15 | Pluginen overskred budsjettet for ticken eller verdensgenereringen, og hosten stoppet kallet. Et kall for en annen plugins beholder eller lager gir det også når tiden i tikket for det er brukt opp: Den andre pluginen ble ikke spurt, og kalleren fortsetter. |
| `protocol_mismatch` | -16 | Et protokollbundet kall passer ikke med serverens protokollversjon eller intervallet pluginen har oppgitt i `protocol`. |
| `io_error` | -17 | En asynkron operasjon mislyktes utenfor pluginen, i nettverket, på disken eller i databasen. |
| `pending` | -18 | En asynkron operasjon er ikke ferdig ennå. |
| `internal` | -19 | Hosten fikk en feil pluginen ikke kan rette. Hosten logger detaljene. |
| `service_failed` | -20 | Tjenesten som `service_call` kalte, eller leverandøren som `provider_call_next` kalte, fikk en panikk eller trap, overskred sitt eget budsjett eller svarte med mer enn 1 MiB. Alle endringer forkastes. Også når pluginen som eier beholderen eller lageret det ble spurt om, feilet. Den kan ha endret noe først. |

## Kontekster {#scopes}

| Kontekst | Tokenverdi | SDK-type | Innhold |
| --- | --- | --- | --- |
| `region` | 1 | `RegionCtx` | Ticken i en region omfatter hendelser, spillerkommandoer, oppgaver for spillere, entiteter og chunker samt meldinger til en posisjon. Visninger av objekter i regionen er gyldige til håndtereren returnerer (D16, D50). |
| `global` | 2 | `GlobalCtx` | Den globale fasen kjører på én tråd og håndterer inn- og utlasting, `@every`-tidtakere, meldinger til den globale instansen og konsollkommandoer. Den når bare regioner via meldinger. |
| `worldgen` | 3 | `WorldgenCtx` | En arbeidstråd for chunker utfører et genereringstrinn eller et kall til chunklageret. Kallene er tilstandsløse og får seed basert på verdenens seed, plugin, chunk og trinn. Dermed kan de kjøre parallelt og i vilkårlig rekkefølge. |
| `net` | 4 | `NetCtx` | Nettverkshåndtering for en tilkobling før eller utenfor regionens tick. Dette omfatter statusping, innlogging, konfigurasjon, råpakker og egendefinerte nyttelaster. |
| `storage` | 5 | `StorageCtx` | Lagringstråden til en fast tilordnet leverandørinstans. Handlet til lageret er bare gyldig i det aktuelle kallet. |
| `server` | 6 | `ServerCtx` | Hele serveren, på én tråd mens ingen region ticker: hver hendelse, kommando, oppgave, melding og hvert asynkrone resultat for en plugin som har fått `whole_world`, i stedet for region- eller global-konteksten. Alle påloggede spillere, blokker og entiteter, i alle regioner og verdener, regnes som i denne regionen. Et kalls egne endringer vises når det leser senere, og utføres når det returnerer, hvis det lykkes. Innlasting, avlasting, leverandører og tjenester beholder sine vanlige kontekster. Kom i 1.20. |
| `live` | 7 | `LiveCtx` | Pluginens live-instans, på servertråden, mellom serverens egne steg: en `LiveCall`, eller en av pluginens callbacks. Det den endrer i verdenen, endres med en gang. Krever rettigheten `live`. |

## Konteksttokener {#context-tokens}

Hosten oppretter et konteksttoken av typen `u64` for hvert kall. Bit 0–31 angir plassen til kallet, bit 32–55 serienummeret, bit 56–59 konteksten (1 region, 2 global, 3 worldgen, 4 net, 5 storage, 6 server, 7 live) og bit 60–63 flaggene. Bit 60 markerer innlastingsfasen. Alle funksjoner tar tokenet først. Hvis tokenet ikke er nøyaktig det hosten opprettet for et aktivt kall, får du `stale_context`.

## Handles {#handles}

Et handle er en `u64` med plassindeksen i bit 0–31, generasjonen til plassen i bit 32–55 og typen handle i bit 56–63. Null er nullhandlet. Stemmer ikke generasjonen lenger med plassen, får du `stale_handle`. For et `registry_entry`-handle er indeksen oppføringens numeriske kjøretids-ID i registeret. Buffere med flere poster bruker en `u32` for denne ID-en. Når serveren leter etter pakker, gjelder et unntak. Da har egendefinerte oppføringer i pakkebaserte registre bit 31 satt i indeksen. Handlet er fortsatt gyldig for `id_name`. Slå opp navnet igjen etter innlasting for å få den numeriske ID-en.

| Type | Kode | Kan lagres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | 1 | ja | En pålogget eller kjent spiller. |
| `entity` | 2 | ja | En entitet i en innlastet chunk. |
| `world` | 3 | ja | En innlastet verden (en dimensjon). |
| `chunk` | 4 | ja | En chunkkolonne for chunkdata og oppgaver knyttet til chunken. |
| `inventory` | 5 | nei | Inventaret til en beholder eller spiller, eller en virtuell beholder. |
| `registry_entry` | 6 | ja | En oppføring som er gyldig så lenge serveren kjører. Indeksen er kjøretids-ID-en med mindre bit 31 er satt mens serveren leter etter pakker. Slå opp navnet etter innlasting for å få den endelige ID-en. |
| `task` | 7 | ja | En planlagt oppgave. |
| `scratch` | 8 | nei | En midlertidig buffer som hosten eier og som inneholder et stort resultat. Les det i deler fra en forskyvning med `scratch_read`. Bufferen frigjøres med `scratch_free` eller når kallet avsluttes. |
| `connection` | 9 | nei | En klienttilkobling fra og med håndtrykket. I net-kall viser `0x0900000000000000` (type 9, generasjon og plass 0) til den aktive tilkoblingen. Regionale og globale kall krever et aktivt handle. |
| `config_task` | 10 | ja | En konfigurasjonsoppgave pluginen har registrert. |
| `virtual_object` | 11 | ja | Et objekt som bare finnes som pakker og vises til utvalgte spillere. |
| `async_op` | 12 | ja | En pågående eller fullført asynkron I/O-operasjon. |
| `service` | 13 | ja | En tjeneste en plugin eksporterer til andre. |
| `subscription` | 14 | ja | Et abonnement på hendelser eller pakker. |
| `provider` | 15 | ja | En registrering for et spillsystem. |
| `command` | 16 | ja | En registrert kommando. |
| `rpc_method` | 17 | ja | En metode registrert i administrasjonsserverens JSON-RPC-API. |
| `filter` | 18 | nei | Hvilke entiteter en plugin vil ha, laget når den lastes inn. |

## Funksjonalitet {#features}

| Funksjon | Bit | Siden | Innhold |
| --- | --- | --- | --- |
| `core` | 0 | 1.0 | Logging, tid, ID-er, tekst, spillere, entiteter, verdener, blokker, inventarer, hendelser, kommandoer, tillatelser, data, konfigurasjon, oppgaver og meldinger. Alle hoster støtter dette. |
| `worldgen` | 1 | 1.0 | Leverandører for verdensgenerering og funksjonene som leser og skriver seksjoner i et genereringstrinn for en chunk. |
| `dynamic_worlds` | 2 | 1.0 | Opprette og laste ut verdener mens serveren kjører, med egne generatorer og chunklagre. |
| `custom_registries` | 3 | 1.0 | Registrere egne blokker, blokktilstander, items, datakomponenter, entiteter, blokkentiteter, væsker, menyer, oppskrifter, partikler og lyder før verdenen lastes. |
| `providers` | 4 | 1.0 | Reservere utskiftbare spillsystemer for mob-AI, stifinning, spawning, kamp, fysikk, blokkregler, loot, oppskrifter, handel, chunklagring, autentisering, tillatelser og spillerspesifikke visninger. |
| `virtual` | 5 | 1.0 | Objekter som bare finnes som pakker og vises til utvalgte spillere. Dette omfatter falske blokker og entiteter, hologrammer, bossbarer, poengtavler i sidepanelet, lag, oppføringer i tab-listen, kameraer og individuelle world borders. Andre typer gir `unsupported`. |
| `async_io` | 6 | 1.0 | HTTP, filer i pluginmappen, en egen SQLite-database per plugin og sockets utenfor ticken. Resultatene tas opp som inndata til ticken (D21). |
| `raw_packets` | 7 | 1.0 | Protokollbundet tilgang til råpakker og håndtrykket. Pluginen må angi protokollintervallet sitt i `protocol` i `plugin.toml`. |
| `modded_clients` | 8 | 1.0 | Konfigurasjonsoppgaver, egendefinerte datakanaler og omtilordning av register-ID-er per tilkobling for klientmods som er portert til serveren. |
| `services` | 9 | 1.0 | Tjenester som én plugin eksporterer og andre kaller, på tvers av native plugins og WASM-plugins. |
| `plugin_events` | 10 | 1.0 | Hendelser som én plugin definerer og utløser, og som andre plugins abonnerer på. Dette støttes av native plugins og WebAssembly-plugins. Det støttes ikke i andre kjøremiljøer. |
| `management_rpc` | 11 | 1.0 | Metoder en plugin legger til i administrasjonsserverens JSON-RPC-API. |
| `resource_packs` | 12 | 1.8 | Resource packs en plugin publiserer mens serveren kjører, og som spillerne laster ned fra serverens egen port eller fra adressen driftsansvarlig har satt. |
| `live` | 14 | 1.22 | En live-instans: minne som varer mellom pluginens kall, unntatt dem for worldgen og råpakker, og funksjoner som leser og endrer verdenen med en gang. Bare for native plugins. |
| `feature_types` | 15 | 1.22 | Feature-typer fra pluginen som datapacks kan bruke i verdensgenereringen. Et ferdigbygd native-bibliotek har dette også. |
| `storage_jobs` | 17 | 1.44 | Jobber for en `storage_claim`-leverandør: serveren sier fra om hvilke poster den snart leser, kjører arbeid leverandøren deler ut på andre tråder, og ber om vedlikehold mens ingenting annet spørres om. Veiledningen for lagringsleverandører beskriver operasjonene. |
| `data_folder` | 13 | 1.20 | Én mappe i `plugins/` som en plugin leser og skriver med én gang, for eksempel den den hadde som Java-plugin. |
| `web` | 16 | 1.28 | Nettsider på serverens egen port, eller på en port driftsansvarlig velger, som et program på denne maskinen svarer på. En server med `plugin-web=false` har den ikke. |
| `complete_worldgen` | 18 | 1.132 | Bare --render-generator og --check-generator med én plugin tilbyr dette steget. Det er ikke tilgjengelig på serveren. |

## Rettigheter {#capabilities}

Et programtillegg ber om rettigheter i `plugin.toml`. Som standard får det alle som operatøren ikke har avslått i `plugins/capabilities.toml`, unntatt `ore_settings`, `recovery_read`, `recovery_history`, `recovery_write`, `recovery_compensate` og `pause_hold` som alltid krever uttrykkelig tillatelse der. Med `require-trusted-plugins=true` holder det å be om rettighetene som gis på forespørsel. De andre må operatøren gi der eller, hvis rettigheten tillater det, føre opp tillegget i `trusted-plugins` (D15, D2514).

| Rettighet | Bit | Innvilges på forespørsel | Gir tilgang til |
| --- | --- | --- | --- |
| `events` | 0 | ja | Abonnere på hendelser og endre utfallet. |
| `commands` | 1 | ja | Registrere kommandoer og svare avsenderne. |
| `world_write` | 2 | ja | Endre blokker, blokkentiteter, entiteter og inventarer. |
| `player_admin` | 3 | ja | Kicke og overføre spillere, endre spillmodus eller evner og gi dem tillatelser, også til alle Minecrafts kommandoer, for eksempel `/op`. Med `require-trusted-plugins=true` gjelder en node for en av Minecrafts kommandoer, eller `minecraft.commandblock`, som er satt til true, bare når den kommer fra en plugin som også har `session_op`. |
| `persistence` | 4 | ja | Lagre varige data og øktdata ved siden av verdenen (D36). |
| `messaging` | 5 | ja | Sende meldinger til andre plugins, definere pluginhendelser og eksportere og kalle tjenester. |
| `virtual` | 6 | ja | Vise spillere virtuelle beholdere og objekter som bare finnes som pakker. |
| `files` | 7 | ja | Lese og skrive filer i pluginens egen mappe. |
| `sqlite` | 8 | ja | Bruke pluginens egen SQLite-database. |
| `registries` | 9 | nei | Registrere eget innhold som endrer lagrede verdener og hva klientene må kjenne til, og legge til en datapakke som endrer spillets data så lenge pluginen er lastet. |
| `providers` | 10 | nei | Pakke inn eller erstatte et spillsystem. Med `require-trusted-plugins=true` gjelder et ja fra en tillatelsesleverandør til en av Minecrafts kommandoer bare hvis pluginen også har `session_op`, mens et nei alltid gjelder. |
| `dynamic_worlds` | 11 | nei | Opprette og laste ut verdener. |
| `console` | 12 | nei | Kjøre kommandoer som konsollen, og legge funksjoner, strukturer og verdensgenerering, som kan kjøre kommandoer, i en datapakke pluginen lager. |
| `net_http` | 13 | nei | Sende HTTP- og HTTPS-forespørsler til andre hoster. |
| `sockets` | 14 | nei | Åpne TCP-, UDP- og WebSocket-tilkoblinger. |
| `raw_packets` | 15 | nei | Lese, endre og avbryte råpakker til og fra klienter, sende råpakker og endre håndtrykk. |
| `auth` | 16 | nei | Avgjøre hvem som får logge inn, i rollen som autentiseringsleverandør, eller slippe inn en spiller med et annet navn eller en annen UUID. |
| `modded_clients` | 17 | nei | Registrere egendefinerte datakanaler og konfigurasjonsoppgaver, sende egendefinerte nyttelaster og omtilordne register-ID-er per tilkobling. Registrere items uten `base` som bare moddede klienter viser, blokker som en vanilla-klient ville vist annerledes enn de er på serveren, og entiteter med andre mål enn i vanillas `template`. |
| `session_op` | 18 | nei | Overstyre op-nivået til påloggede spillere til de kobler fra. Trengs også for å gi spillere Minecrafts kommandoer med `player_set_permissions` der `require-trusted-plugins=true`. Med `require-trusted-plugins=true` må rettigheten gis eksplisitt, også til klarerte plugins. Der må også en tillatelsesleverandør ha den for at et ja til en av Minecrafts kommandoer skal gjelde. |
| `management_rpc` | 19 | nei | Registrere metoder i administrasjonsserverens JSON-RPC-API, som klientene kaller med den delte administrasjonshemmeligheten. |
| `moderation` | 20 | nei | Lese, opprette og på visse vilkår oppheve en ban. |
| `mine_as_player` | 21 | nei | Be om mer gruvedrift i survival etter at en spiller har utvunnet en blokk. Med `require-trusted-plugins=true` må rettigheten gis eksplisitt, også til klarerte plugins. |
| `protect_mining` | 22 | nei | Stopp spillerens utvinning før blokken fjernes. Med `require-trusted-plugins=true` må rettigheten gis eksplisitt, også til klarerte plugins. |
| `action_audit` | 23 | nei | Les data om blokkentiteter og inventar i handlingslogger og stans utvinning før simulering. Med `require-trusted-plugins=true` må rettigheten gis eksplisitt, også til klarerte plugins. |
| `udp_listen` | 24 | nei | Motta UDP-datagrammer i sanntid og svare nylige avsendere. Med `require-trusted-plugins=true` må rettigheten gis eksplisitt, også til klarerte plugins. |
| `mine_from_origin` | 25 | nei | Lar `try_break_as_player` nå blokker utenfor vanlig rekkevidde inntil 16 blokker fra den opprinnelige blokken, eller så langt servereieren har satt for pluginen. Krever også `mine_as_player`. Med `require-trusted-plugins=true` må begge rettighetene gis eksplisitt, også til klarerte plugins. |
| `mining_observer` | 26 | nei | Les en avgrenset historikk over utvinning og blokker vist i nærheten. I streng modus må også klarerte plugins ha uttrykkelig tillatelse. |
| `visibility_control` | 27 | nei | Styr midlertidig strengere synlighet for en spiller i regionen. I streng modus må også klarerte plugins ha uttrykkelig tillatelse. |
| `whole_world` | 28 | nei | Nå alle spillere, blokker og entiteter på serveren fra alle kall. Hendelsene, kommandoene, oppgavene, meldingene og de asynkrone resultatene til pluginen kjører i `server`-konteksten, på én tråd mens ingen region ticker. |
| `live` | 31 | nei | Ta vare på minne mellom kall, og endre alle verdener, entiteter og spillere med en gang, på servertråden og uten tick-budsjett. En plugin som får dette og ikke er native, eller er bygd med en SDK fra før 1.22, lastes ikke. |
| `hold_tick` | 30 | nei | Bruke opptil 5 sekunder på en tick, slik kode skrevet for Paper kan, der en annen plugin ville blitt stoppet ved tickbudsjettet sitt. Serveren venter på den, og loggen sier fra når det skjedde. Med `require-trusted-plugins=true` må driftsansvarlig gi rettigheten, eller pluginen må være klarert. |
| `data_folder` | 29 | nei | Lese og skrive mappen `data_folder` navngir i `plugin.toml`, `plugins/<data_folder>/`, med kall som svarer med én gang. Med `require-trusted-plugins=true` må driftsansvarlig gi rettigheten, eller pluginen må være klarert. |
| `world_files` | 61 | nei | Lese filene til alle verdener på serveren med `world_file_open`. Det omfatter alle spilleres inventar, enderkiste og posisjon. Med `require-trusted-plugins=true` må driftsansvarlig gi rettigheten, eller pluginen må være klarert. |
| `server_log` | 62 | nei | Få hver linje serveren skriver i loggen, med hendelsen `log_lines`. Loggen kan inneholde private ting: IP-adressene til spillere, det de sier, og kommandoene de kjører, også passord i dem. Med `require-trusted-plugins=true` må driftsansvarlig gi rettigheten, eller pluginen må være klarert. |
| `tcp_listen` | 60 | nei | Åpne TCP-porter og ta imot tilkoblingene som kommer, på det `listen` i `plugins/capabilities.toml` tillater. Med `require-trusted-plugins=true` må rettigheten gis eksplisitt, også til klarerte plugins. |
| `web` | 32 | nei | Sende nettforespørsler utenfra videre til et program på denne maskinen, som ellers bare kunne nås herfra. |
| `reserved_loot` | 33 | nei | Reserver uåpnede kister og tønner etter hvilken loot-tabell de bruker. I streng modus må også klarerte plugins ha uttrykkelig tillatelse. |
| `ore_settings` | 34 | nei | Endre fire malminnstillinger i `calcite.properties` for neste oppstart. Eieren må alltid gi uttrykkelig tillatelse, selv for klarerte tillegg med `require-trusted-plugins=false`. |
| `pause_hold` | 35 | nei | Lar en tom server fortsette å tikke. Eieren må gi uttrykkelig tillatelse selv for betrodde plugins. Et avslag går foran. |
| `broadcast_filter` | 36 | nei | Les og filtrer systemmeldinger sendt med `server_broadcast`, inkludert rettigheten og mottakerne. I streng modus må også betrodde programtillegg få uttrykkelig tillatelse. |
| `recovery_read` | 37 | nei | Les øyeblikksbilder og resultater fra gjenoppretting. I begge moduser må eieren gi uttrykkelig tillatelse, også til klarerte plugins. Et avslag har forrang. |
| `recovery_history` | 38 | nei | Følg bekreftede endringer i inventaret og dødsfall. I begge moduser må eieren gi uttrykkelig tillatelse, også til klarerte plugins. Et avslag har forrang. |
| `recovery_write` | 39 | nei | Be om gjenoppretting med kontroll av gjeldende tilstand. I begge moduser må eieren gi uttrykkelig tillatelse, også til klarerte plugins. Et avslag har forrang. |
| `recovery_compensate` | 40 | nei | La en plugin med skrivetilgang til gjenoppretting gi kompensasjon. I begge moduser må eieren gi uttrykkelig tillatelse, også til klarerte plugins. Et avslag har forrang. |

### Importer etter rettighet {#imports-by-capability}

Hvis `plugin.wasm` importerer en av disse `calcite_v1`-funksjonene, må pluginen be om den tilhørende rettigheten i `plugin.toml`. Pluginkatalogen sjekker importene i hver opplasting mot tabellen før gjennomgang. Funksjoner som ikke står her, krever ingen rettighet.

| Rettighet | Importer |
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

## Eksporter {#exports}

| Symbol | C-signatur | Returverdi | Virkning |
| --- | --- | --- | --- |
| `calcite_v1_plugin_abi` | `uint32_t calcite_v1_plugin_abi(void)` | ABI-versjonen pluginen ble bygget mot, som `major << 16 \| minor`. | Leses aller først. Hosten avviser en plugin med en annen hovedversjon med en tydelig melding (D35). |
| `calcite_v1_bind` | `uint32_t calcite_v1_bind(const CalciteHostV1* host)` | Pluginens ABI-versjon når kallet lykkes, ellers 0 hvis tabellen er ugyldig eller hovedversjonen er forskjellig. | Gir pluginen hosttabellen som SDK-ets native mellomlag tar vare på og bruker til kall. Hosten kaller funksjonen én gang, etter `calx_init` og før `on_load`. Bare for native plugins. |
| `calcite_v1_on_load` | `int32_t calcite_v1_on_load(uint64_t ctx)` | Minst 0 når kallet lykkes. Negativ status avbryter innlastingen og logges av hosten. | Innlasting av pluginen i en global kontekst i innlastingsfasen. Registrer kommandoer, tillatelser, hendelser, registre, leverandører og tjenester her. |
| `calcite_v1_on_unload` | `int32_t calcite_v1_on_unload(uint64_t ctx)` | Minst 0 når kallet lykkes. | Utlasting av pluginen i en global kontekst før ny innlasting, overlevering ved hot restart eller avslutning. Data som hosten eier, blir hos hosten. |
| `calcite_v1_on_call` | `int32_t calcite_v1_on_call(uint64_t ctx, uint32_t kind, uint64_t target, uint32_t input_len)` | Minst 0 når kallet lykkes. Negativ status teller som en feil som kan føre til automatisk deaktivering (D25). | Alle andre kall fra hosten til pluginen, inkludert hendelser, kommandoer, oppgaver, meldinger, leverandøroperasjoner, tjenester, fullført asynkront arbeid, pakker og konfigurasjonsoppgaver. |
