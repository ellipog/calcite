---
title: Rettigheter og budsjetter
description: Hvilke rettigheter pluginen ber om, hvor mye tid og minne hvert kall får, og hva som skjer når et kall gir feil.
---

# Rettigheter og budsjetter

En plugin ber om rettigheter i `plugin.toml`. Hvert kall til pluginen har et tidsbudsjett og en minnegrense. Panikk og overskridelser av budsjettet teller som feil. En plugin med for mange feil slås av til serveren starter på nytt.

## Rettigheter {#capabilities}

En rettighet gir pluginen lov til å gjøre noe, for eksempel `files` eller `net_http`. Pluginen lister opp det den trenger i `plugin.toml`.

```toml
id = "notes"
version = "0.1.0"
api_version = "1.0"
capabilities = ["files", "net_http"]
```

Som standard (`require-trusted-plugins=false`) gir Calcite de kjente rettighetene i `plugin.toml`, bortsett fra [`ore_settings`](data-and-config.md#server-ore-settings), `pause_hold`, `recovery_read`, `recovery_history`, `recovery_write`, `recovery_compensate` og dem som står under `deny` i `plugins/capabilities.toml`. Eieren må gi alle seks rettighetene uttrykkelig, også til klarerte plugins. For disse rettighetene går `deny` foran `grant`. Når en plugin automatisk får utvidede rettigheter (utenfor de 9 grunnleggende, og uten eksplisitt godkjenning), skriver Calcite dem til oppstartsloggen.

Sett `require-trusted-plugins=true` i `calcite.properties` for streng modus. I streng modus gis 9 av 41 rettigheter på forespørsel, mens de andre 32 må gis av operatøren i `plugins/capabilities.toml`. Der kan `deny` ta bort en rettighet.

```toml
[plugins.notes]
grant = ["net_http"]
deny = ["files"]
```

I streng modus får en plugin med ID i `trusted-plugins` alle rettighetene den ber om, unntatt `session_op`, `action_audit`, `udp_listen`, `mine_from_origin`, `mining_observer`, `visibility_control`, `reserved_loot`, `broadcast_filter`, `ore_settings`, `pause_hold`, `recovery_read`, `recovery_history`, `recovery_write`, `recovery_compensate`, `mine_as_player` og `protect_mining`, som fortsatt krever `grant`. Rettigheter fungerer ikke som en sandbox for native kode. [Referansen](api/README.md#capabilities) viser hvilke rettigheter som gis på forespørsel. Med `require-trusted-plugins=true` gjelder et ja fra en tillatelsesleverandør til en av Minecrafts kommandoer bare hvis pluginen også har `session_op`, mens et nei alltid gjelder.

En plugin lastes inn selv om den ikke får alle rettighetene den ber om. Konsollen viser hvilke som mangler. `has_capability` returnerer false for dem, og funksjoner som trenger dem, returnerer `missing_capability`. Ved [omlasting](reloading.md) avvises en ny versjon hvis den ville fått andre rettigheter. Slike endringer krever omstart. Når en gyldig konfigurasjon trekker tilbake rettigheter til gjenoppretting, mister pluginen dem ved neste omlasting, selv om den nye versjonen ikke kan lastes inn.

For å [lese øyeblikksbilder av inventaret](inventories.md#inventory-recovery) ber du om `recovery_read` i `plugin.toml`. Eieren kan gi pluginen `records` denne rettigheten i `plugins/capabilities.toml`.

```toml
[plugins.records]
grant = ["recovery_read"]
```

Hvis en feil deaktiverer en plugin, gjelder fortsatt reglene for `reserved_loot`. Hvis pluginen mangler, ikke kan lastes eller mangler tillatelse, står beholderne ubeskyttet.

### Hold serveren i gang uten spillere {#keeping-an-empty-server-ticking}

Be om `pause_hold` og be eieren gi tilgang i `plugins/capabilities.toml`. Skal en jobb fortsette når alle har gått, kaller du `server_pause_hold(PAUSE_HOLD_UNTIL_RELEASED)` i `on_load`, en global kommando eller en global oppgave. Kall `server_pause_hold(PAUSE_HOLD_RELEASE)` når jobben er ferdig. Gjentatte forespørsler teller bare én gang. Er serveren allerede satt på pause, fortsetter verdenene fra neste tikk. Når den siste forespørselen trekkes tilbake og ingen spiller, starter nedtellingen i `pause-when-empty-seconds` på nytt.

I stedet for `PAUSE_HOLD_UNTIL_RELEASED` kan du oppgi et antall servertikk. Da tar forespørselen slutt av seg selv. En plugin har bare én forespørsel, så hvert kall erstatter det som er igjen av den forrige. Serveren logger når den starter og slutter. Alt dette krever API 1.123.

En verden uten spillere følger fortsatt spillets egen regel. Etter 300 tikk står entitetene og blokkentitetene stille, og den får ingen `level_tick`. Trenger jobben dem, holder du en chunk i den verdenen lastet med `/forceload`.

`server_paused()` viser siste avgjørelse om pause på tom server. Avlesning endrer ikke nedtellingen. En forespørsel gjelder fra neste avgjørelse. Verdien er uavhengig av `/tick freeze`.

```toml
[plugins.nightwatch]
grant = ["pause_hold"]
```

Når en plugin deaktiveres, fjernes forespørselen. Etter en vellykket omlasting eller en omstart må pluginen spørre på nytt. Hvis omlastingen mislykkes, beholdes den gamle versjonen. Start serveren på nytt for å endre rettigheter. Forespørselen opphever ikke `/tick freeze` og hindrer ikke avslutning. Så lenge den gjelder, går ikke serveren i [dvale](../hosting.md#deep-sleep).

## Budsjetter {#budgets}

| Kall | Budsjett |
|---|---|
| De fleste kall i en tick, som hendelser, kommandoer og oppgaver | Pluginens kall deler tick-budsjettet på normalt 10 ms. Hvert kall får det som er igjen i ticken. |
| De samme kallene for en plugin med [`hold_tick`](#plugins-that-may-be-slow), og kall for det en klient har sendt | 5 s, eller en femdel av `crash-hang-seconds` eller `max-tick-time` hvis det er mindre |
| Kall utløst av noe en klient har sendt, som en håndterer for `"player_move"`, eller når en administrasjonsklient kaller en [RPC-metode](services.md#management-rpc-methods) i en plugin | Hvert kall får et tick-budsjett. I tillegg må kallene fra hver klient holde seg innenfor sin andel av ett ekstra tick-budsjett (se [store mengder kall](events.md#floods)). |
| Et trinn i verdensgenereringen | Hvert trinn for hver chunk får budsjettet for verdensgenerering, normalt 500 ms. |
| Et kall til en lagringsplugin om verdenen den har | Hvert kall får budsjettet for verdensgenerering, og minst 10 s i faktisk tid (se [hva budsjettet måler](#what-a-budget-measures)). |
| En nettverkskrok for en råpakke serveren sender | Pluginens kall for utgående pakker i samme tick deler et eget tick-budsjett uavhengig av andre kall (se [råpakker](raw-packets.md#budget)). |
| En annen plugin kaller en av [tjenestene](services.md#time), eller pluginen håndterer en [hendelse fra en annen plugin](events.md#a-plugins-own-events) | Hvert kall får et eget tick-budsjett uavhengig av pluginens egne kall i ticken, men høyst tiden som gjenstår for den som kaller, minus 1 ms. |
| Et `"mob_ai"`-[lag](providers.md#wraps) som får et kall videresendt fra forrige lag | Det som er igjen av pluginens tick-budsjett som for andre kall i ticken, men høyst tiden som gjenstår for den som kaller, minus 1 ms. Tiden belastes ikke den som kaller. |
| Alle kall til en plugin med en [live-instans](live-instance.md#limits), unntatt kallene i de to radene over, verdensgenerering, rå pakkerammer, `on_load` og `on_unload` | 5 s for hvert kall, eller en femtedel av `crash-hang-seconds` eller `max-tick-time` hvis det er mindre, utenom tick-budsjettet. Dobbelt så lenge for instansens `start`. |
| `on_load`, `on_unload`, `on_reload` og håndtererne for `"server_started"` og `"server_stopping"` | 5 s |

Når en plugin har brukt opp tick-budsjettet, hoppes resten av kallene i samme tick over uten at det teller som en feil. Meldinger, oppgaver som bare kjører én gang, og resultatene av [asynkrone operasjoner](async-io.md) går ikke tapt. De [venter til neste tick](tasks-and-messages.md#messages).

Serverens tick-frist er uavhengig av pluginens budsjett. Den gjelder ikke for en kommando gitt i konsollen eller over RCON, som kjører selv i en forsinket tick. Hvis fristen stanser et kall før pluginen har brukt opp budsjettet, forkaster verten virkningene som kallet ennå ikke har tatt i bruk. En melding eller en oppgave som bare kjører én gang, får da [ett forsøk til](tasks-and-messages.md#messages) i neste tick. Stansen teller ikke som en feil og deaktiverer ikke pluginen. Ved avspilling stoppes kallet på det registrerte stedet. Loggen navngir pluginen og håndtereren, høyst én gang i minuttet for hver. En plugin som trenger lengre tid, kan be om `hold_tick`. På en server som ikke henger med, har plugins fortsatt den første tidelen av hver tick, 5 ms ved 20 ticks i sekundet. Fristen gjelder ikke for en håndterer av en hendelse den kan avbryte. Den kalles også i en forsinket tick, men det gjør ikke en `Observe`-håndterer. Pluginens eget budsjett teller fortsatt: Når det er brukt opp, hoppes håndtererne over, og det de kunne ha avbrutt, skjer, med mindre en pakke fra en spiller forårsaket det.

Operatøren setter standardverdiene med `plugin-tick-budget-ms` (1 til 1 000), `plugin-call-wait-ms` (50 til 10 000) og `plugin-worldgen-budget-ms` (1 til 60 000) i `calcite.properties`. For hver plugin kan du overstyre dem i `plugins/capabilities.toml`, der `tick-budget-ms` kan være opptil 60 000, `wait-ms` fra 50 til 10 000 og `worldgen-budget-ms` opptil 600 000.

```toml
[plugins.notes]
tick-budget-ms = 20
wait-ms = 250
worldgen-budget-ms = 1000
heap-mb = 512
```

For en protokolloversetter setter `frame-budget-ms` en egen grense for hver innkommende og utgående ramme og for varselet om lukking (1 til 60000 ms). En ny installasjon gir 20 ms per ramme og 10 ms til vanlig arbeid per tick. Uten `frame-budget-ms` gjelder først en eksplisitt `tick-budget-ms` for pluginen, deretter en eventuell endret tickgrense for serveren. Innkommende rammer teller fortsatt mot avsenderens andel. Ved feil i oversetteren kobles klienten fra.

### Plugins som kan være trege {#plugins-that-may-be-slow}

Kode skrevet for Paper holder serveren igjen mens den jobber, og ingenting stopper den. En plugin som er konvertert fra Java, ber derfor om `hold_tick`. Serveren venter da opptil 5 sekunder på kallene dens i en tick, i stedet for å stoppe et kall etter 10 ms, og tickfristen stopper dem heller ikke. En `tick-budget-ms` du gir pluginen ved navn, gjelder i stedet for de 5 sekundene. Alle andre plugins beholder budsjettet de hadde.

Når en slik plugin holder serveren igjen i 50 ms eller mer i én tick, sier loggen hvor lenge og i hvilken håndterer, høyst én gang per 10 sekunder. Et kall som aldri blir ferdig, stoppes etter de 5 sekundene, lenge før `crash-hang-seconds` starter serveren på nytt. Når disse pluginene har holdt en tick igjen i ett sekund til sammen, hoppes de senere kallene deres i den ticken over, som når et budsjett er brukt opp.

Med `require-trusted-plugins=true` må du gi `hold_tick`, eller pluginen må være klarert. Uten den lastes pluginen likevel inn, med de vanlige 10 ms, og konsollen advarer om at den kan slutte å virke.

### Hva budsjettet måler {#what-a-budget-measures}

Budsjettet teller CPU-tiden plugintråden bruker på kallet, inkludert funksjoner den kaller hos hosten. Ventetid før tråden får kjøre, for eksempel ved overbelastning eller veksling til disk, teller ikke. Tar kallet mer enn fire ganger budsjettet i faktisk tid og minst ventetidsgrensen, regnes det likevel som en overskridelse uansett CPU-tid. Kall som sover eller venter på en lås eller I/O, kan derfor holde igjen ticken til ventetidsgrensen, men ikke lenger. Ventetidsgrensen er ett sekund som standard: `plugin-call-wait-ms` (50 til 10000 ms) i `calcite.properties` og `wait-ms` under `[plugins.<id>]` i `plugins/capabilities.toml` setter den. Ventetidsgrensen kan være lengre enn `crash-hang-seconds` eller `max-tick-time`; hang-restarten stopper likevel serveren først. Plugins som kan holde ticken igjen, og live-instanser, beholder den lengre grensen på halvannen gang budsjettet. På Linux og Windows regnes ikke tiden maskinen holder tråden igjen, med i den faktiske tiden, for eksempel når alle prosessorene er opptatt eller CPU-grensen til en container er brukt opp. På Windows regnes den med hvis tråden også sov eller ventet på noe omtrent samtidig, og på macOS regnes den alltid med, fordi de ikke oppgir hvor lenge det varte. En ramme i en protokolloversetter har minst 1 sekund i faktisk tid, fordi hver ramme over budsjettet kobler fra en spiller. Tid brukt i kallene til [datamappen](data-and-config.md#the-data-folder) teller ikke mot noen av grensene.

Et kall til en lagringsplugin om verdenen den har, får minst 10 sekunder i faktisk tid, siden det venter på disken. De første `plugin-fault-window-seconds` sekundene etter en feil i pluginen er grensen fire ganger budsjettet igjen, så en plugin som henger hver gang, ikke holder igjen `save-all flush` lenge.

### Slik stoppes et kall {#how-a-call-is-stopped}

- **Native.** Kode bygd med `--plugin` teller ned en kvote ved hvert hopp tilbake i en løkke og hver gang en funksjon starter. Kvoten er 1 000 000 per millisekund i budsjettet. Når kvoten er brukt opp, stopper kallet med en gang. Bruker det for lang tid uten å tømme kvoten, for eksempel hos hosten eller i dvale, stopper det ved neste host-funksjon det kaller, eller kjører ferdig hvis det ikke kaller noen. Begge deler regnes som feil.
- **WebAssembly.** Kvoten teller instruksjoner, 2 000 000 per millisekund i budsjettet. Dermed stopper en løkke som løper løpsk, ved samme instruksjon på alle maskiner. Motoren sjekker også tiden hvert millisekund og stopper kallet omtrent 1 ms etter at hele budsjettet eller grensen for faktisk tid er overskredet (16 ms på Windows). Bruker kallet mer enn det som var igjen i ticken, gir det feil når det returnerer.

## Minne {#memory}

`plugin-heap-mb` i `calcite.properties` (normalt 256 MiB, fra 1 til 1 024) eller pluginens egen `heap-mb` setter minnegrensen. Så lenge `plugin-heap-mb` er 256, har en plugin med `hold_tick` og uten egen `heap-mb` 512.

- **Native.** Hvert kall kjører med en egen heap for pluginen. Den rommer opptil minnegrensen og nullstilles når kallet returnerer. Fylles den opp, får kallet panikk. Det teller som en feil. Mellom kall lagrer pluginen det den trenger hos hosten, som [data og konfigurasjon](data-and-config.md), og i registreringshandlene den setter i `on_load`. En plugin med rettigheten `live` har også en [live-instans](live-instance.md), og minnet til den nullstilles ikke.
- **WebAssembly.** Grensen gjelder det lineære minnet til hver instans. Minnet beholdes mellom kall og krymper aldri. Pluginens kall deler én instans. En terrengplugin har opptil 16 til for trinnene i verdensgenereringen. Modulen kan ikke utvide minnet utover grensen. En Calx-plugin får da panikk, som teller som en feil.

En native plugin skrevet i et annet språk, som C eller Rust, har ingen av disse grensene. Kallene kjører i serverens eget minne: Ingen kvote telles ned, det finnes ingen minnegrense, og det et kall reserverer, frigis ikke når det returnerer eller feiler. Et kall som går over budsjettet, stopper fortsatt ved neste host-funksjon det kaller, men det lar alt det hadde åpnet eller låst, bli stående slik. Kaller det ingen, kjører det ferdig, så en løkke som aldri tar slutt, holder serveren igjen til `crash-hang-seconds` starter den på nytt. Installer en slik plugin bare hvis du stoler på den som har laget den, eller bygg den for WebAssembly, der grensene gjelder i alle språk.

## Feil {#faults}

Et kall gir feil i disse tilfellene.

- Kallet får panikk, eller et WebAssembly-kall utløser en felle.
- Kallet bruker opp kvoten eller overskrider budsjettet.
- `on_call` returnerer negativ status. Unntaket er tjenester og håndterere for hendelser fra andre plugins. Der går statusen tilbake til den som kalte.

Alle feil unntatt negativ status gir en rapport i `crash-reports/plugin-<time>-<id>.txt` med samme oppsett som krasjrapportene i vanilla.

En feil koster pluginen bare det ene kallet, og neste kall kjører som vanlig. Etter panikk, en felle eller et kall som er stoppet fordi det gikk over budsjettet, får en WebAssembly-plugin en ny instans til neste kall:

- Det hosten tar vare på, beholdes: postene, oppgavene, håndtererne, kommandoene, registreringene, tjenestene og handlene til pluginen, og alt den venter på, for eksempel en fil.
- Det modulen hadde i sitt eget minne mellom kall, er borte. En Calx-plugin har noe der bare hvis den bruker `Global` fra `std.memory`, som da er tom. I en C- eller Rust-plugin går alle statiske variabler tilbake til startverdien, og `on_load` kjører ikke på nytt for å sette dem. Lagre det som må vare, i en [post](data-and-config.md), og la kode som trenger en mellomlagret verdi, lese den på nytt når den mangler. `on_unload` kjører også i den nye instansen. Hvis den lagrer statiske variabler, må den først sjekke at de er lest inn. Ellers overskriver den posten med startverdiene.

En plugin som ber om [`hold_tick`](#plugins-that-may-be-slow), startes i stedet på nytt fra begynnelsen. En som er konvertert fra Java, har alt den vet i det minnet, så i en ny instans ville den ikke gjort noe og heller ikke meldt om feil. Den blir ikke kalt resten av ticket. Deretter [lastes den inn på nytt](reloading.md) fra koden som kjører, med `on_load`, men uten `on_unload`, så det den ikke hadde lagret, er tapt. Feilen teller mot grensen som alle andre, og en plugin som ikke kan startes på nytt, slås av. Dette skjer ikke mens serveren tar opp inndataene sine, og heller ikke for en plugin med `reloadable = false`, en som genererer terreng, eller en som legger filer i datapakken sin. De neste kallene til disse feiler til du starter serveren på nytt eller feilgrensen slår dem av.

En plugin som [lagrer verdener](../../../../../docs/plugins/STORAGE.md), gjør det i en egen instans, atskilt fra de andre kallene sine. En feil i et lagringskall lukker den instansen, enten den er native eller WebAssembly, og serveren åpner en ny.

En [live-instans](live-instance.md#faults) som stoppes, mister minnet og starter på nytt.

Når en protokolloversetter feiler på en ramme, sier linjen i loggen og rapporten også hva den holdt på med: pakken, spilleren og størrelsen på innholdet i pakken, for eksempel `in play/minecraft:container_set_content to Steve, 214312 bytes`. En pakke fra en eldre klient oppgis med nummeret den har i den klientens protokoll.

Etter `plugin-fault-limit` feil (normalt 5) innen `plugin-fault-window-seconds` sekunder (normalt 60) slås pluginen av. Den får ingen flere kall, heapen frigjøres og det gis beskjed i terminalen, i loggen og til operatørene i chatten. Pluginen forblir avslått til serveren starter på nytt, siden `/plugin reload` bare godtar plugins som kjører. Pågår det verdensgenerering i pluginen, slås den av når arbeidet er ferdig. Hvis pluginen som styrer tillatelsene, slås av, beholder bare operatører på nivå 4 de tilgjengelige plugintillatelsene til serveren starter på nytt eller en annen plugin tar over. Med `plugin-permission-fallback=true` gjelder standardverdien for hver tillatelse. Da kan spillere få tillatelser de tidligere ble nektet. Det samme gjelder hvis `permissions` i `plugins/overrides.toml` angir en gyldig plugin-ID, men ingen plugin tar ansvar for tillatelsene. Hvis dette skjer ved oppstart, skriver Calcite en advarsel i loggen. Start serveren på nytt etter at du har rettet valget. Calcite sjekker valget ved oppstart og når en plugin overtar, beholder eller gir fra seg ansvaret ved ny innlasting.

En protokolloversetter som gir hver tilkobling en egen heap (`TRANSLATE_FLAG_CONNECTION_HEAP`), kan få panikk eller returnere en feil i et kall for én klient. Da kobles den klienten fra, og feilen teller ikke mot grensen. De andre spillerne på en eldre versjon blir altså værende. I hvert tidsrom får bare de 5 første slike feilene en linje i loggen og en krasjrapport. Deretter sier én linje hvor mange flere det var. Et kall som overskrider budsjettet, teller derimot, siden det holder igjen serveren for alle.

Sett `plugin-fault-limit=0` for aldri å slå av en plugin på grunn av feil, for eksempel en oversetter som alle spillere på en eldre versjon er avhengige av. For én enkelt plugin setter du `fault-limit` (0 til 1 000) under `[plugins.<id>]` i `plugins/capabilities.toml`. Den gjelder da i stedet for serverens grense.

Med grensen 0 blir et kall som gir feil, fortsatt stoppet, og en klient kobles fortsatt fra når oversetteren får feil på en av rammene. I hvert tidsrom får bare de 5 første feilene en linje i loggen og en krasjrapport. Deretter sier én linje hvor mange flere det var.

## Karantene {#quarantine}

Isolasjonen kan ikke fange opp alt en klarert native plugin gjør. Et krasj i `unsafe`-koden, for eksempel en segmenteringsfeil, avslutter serveren. Hvert kall kjører med konteksten `plugin:<id>:<handler>`. Derfor står pluginens navn i krasjrapporten, og serveren setter den i [karantene](../hosting.md#the-crash-report-and-the-quarantine). Den lastes ikke ved neste oppstart før en operatør fjerner oppføringen med `quarantine release` og nummeret fra `quarantine list`.
