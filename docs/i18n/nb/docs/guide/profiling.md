---
title: Profilering av lag på serveren
description: Se hva som får en Minecraft-server til å lagge, med den innebygde profileren i Calcite. Hva /tps, /mspt, /health og /profile viser, rapporten i nettleseren og perf på Linux.
---

# Profilering av lag på serveren

Vil du finne og fikse lag steg for steg, begynner du med [Slik fikser du lag på serveren](lag.md). Denne siden har alle kommandoene og forklarer hva en rapport inneholder.

Calcite har en innebygd profiler, en opptaker for lag spikes som alltid står på, kommandoer som viser ytelsen live, og en nettvisning på [calcitemc.com/profile](https://calcitemc.com/nb/profile). Den virker på Linux, Windows og macOS uten ekstra rettigheter eller tilgang til et skall.

## Live-kommandoer {#live-commands}

| Kommando | Nivå | Hva den viser |
| --- | --- | --- |
| `/tps` | 2 (gamemaster) | Glidende TPS (5 s, 10 s, 1 min, 5 min og 15 min), median, p95 og maks for MSPT over 10 s, CPU- og minnebruk for prosessen og tidsbruk per tick for eventuelle plugins |
| `/mspt` | 2 (gamemaster) | Tick-tid (snitt, p50, p95, p99 og maks) over 10 s, 1 min og 5 min, de tyngste fasene, hvor mye av ticken pluginene bruker, de tre tregeste pluginene og andelen som går til anti-xray hvis det er på |
| `/health` | 2 (gamemaster) | Full status med TPS, MSPT, CPU, RAM, innlastede og aktive chunker, entiteter, blokkentiteter, arbeidskøer, nylige topper, innlastede og deaktiverte plugins, tid per tick, feil og heap. Når anti-xray er på, ser du også aktive lag, tidsbruk per tick på og utenfor tick-tråden og minnebruk |
| `/profile ...` | 3 (admin) | Innebygd profiler for dypere analyse, og visning av lag spikes |

## Innebygd profiler {#built-in-profiler}

Start et opptak i chatten eller i konsollen:

```text
/profile start 30s
/profile stop
/profile stop --share
/profile stop --local
```

Du kan gi `start` en lengde, for eksempel `30s` eller `2m`, og da stopper opptaket av seg selv når tiden er ute. `start` tar også `--share` eller `--local`, som `stop` kan overstyre. Uten lengde går opptaket til du kjører `/profile stop`. `/profile stop --private` laster opp uten å dele, uansett hva du valgte med `start`.

Mens profileringen kjører, måler Calcite alle fasene i en tick per dimensjon (tiden mellom tick, planlagte oppgaver, datapack-funksjoner, tick for blokker og væsker, delfaser i chunkbehandlingen, blokkhendelser, entiteter, blokkentiteter, nettverk og lagring). Calcite måler også hver type entitet og blokkentitet som oppdateres, hvilke chunker som krever mest tid, datapack-funksjoner, tiden hver plugin bruker per behandler og tiden hver del av anti-xray bruker.

Calcite måler også stegene som fyller resten av en tick, for eksempel pluginenes tur og sjekkene mot Mojangs tjenester, og de lengste stegene inne i fasene, for eksempel lagring og sending av chunker. På Linux viser rapporten også hvor lenge tick-tråden kjørte og hvor lenge den ventet på en prosessor i hver tick, og hvor ofte serveren brukte opp CPU-kvoten sin, hvis den har en. Hvis en treg tick for det meste ventet, hadde maskinen for lite CPU, eller serveren hadde brukt opp kvoten sin. Hvis den verken kjørte eller ventet, var det en disk eller en annen tråd som holdt den igjen, eller verten til en virtuell server som tok tiden. Rapporten har det meste verten kan ha tatt av en slik tick. Visningen sier hva det var for hver treg tick der målingene avgjør det, og viser de lengste stegene i ticken. Alt dette legger til omtrent 0,01 ms per tick mens en profilering kjører, eller 0,03 ms med en CPU-kvote.

Rapporten viser også hva de andre trådene i serveren gjorde. For hver gruppe tråder, for eksempel de som genererer chunker eller skriver regionfiler, viser den hvor mange tråder det var, og for noen hvor mye arbeid gruppen hadde på slutten av hver tick. På Linux viser den også hvor stor del av tiden de var opptatt, og hvor stor del de ventet på en prosessor. Den viser hvor mange chunker serveren hadde bedt om som ikke var klare ennå. Den viser dessuten hva tick-tråden selv ventet på, for eksempel en chunk den trengte med en gang eller filer som ble skrevet til disken, hvor ofte og hvor lenge. Visningen tar med en slik ventetid på en treg tick når den var minst en tidel av ticken. På Linux leses trådene av hvert 10. sekund, og det tar omtrent 0,5 ms med 60 tråder. Ingen tick i rapporten blir lengre av det. Rapporten teller også chunkene som ble lest, generert, lyssatt, lagret og sendt i hver tick, og hvor mye av det arbeidet som gjensto da ticken var ferdig. Visningen viser summene og hva hver treg tick gjorde.

Omtrent hvert 5. sekund noterer rapporten hvor mange chunker, entiteter, tickende blokkentiteter og spillere det er, og hvor mye minne serveren bruker, med det lastede chunker, plugins, anti-xray og filer lagt inn i minnet holder av det. For en plugin er det det meste den har brukt siden den ble lastet. I en lang profil skjer det sjeldnere. Den teller hvor ofte regionfiler og redningsjournalen ble tvunget til disken, og hvor lang tid det tok. På Linux har den også hva serveren leste fra disken og skrev til den, sidefeilene og hvor ofte trådene måtte gi fra seg en prosessor. Når tiden til entiteter, blokkentiteter, chunker eller nettverket, eller minnet, vokste minst en fjerdedel mer enn antallet det er til for, står det blant funnene i visningen. Det krever en profil på omtrent 40 sekunder eller mer.

Den teller også pakkene som ble sendt og mottatt: hvor mange det var av hver type, størrelsen før komprimering og, for de sendte, også etterpå, og hvor mye spillerne med mest data fikk, opptil 100 av dem. Spillere er bare numre, i den rekkefølgen profilen møtte dem, og den som blir med på nytt, får et nytt nummer. I tillegg står tiden alle trådene brukte på å kode og komprimere pakker, og tiden ticktråden brukte på å levere dem til nettverket. En spiller med en annen spillversjon, som en plugin slipper inn, har pakketyper serveren ikke kjenner, så de står som ukjent.

Når du stopper den:

- Hele rapporten blir lagret lokalt i `debug/profiling/calcite-<timestamp>.calcite-profile.json`. Ved siden av ligger en fil med samme navn som slutter på `.txt`. Den sier i ren tekst hva som tok tid, for en AI-agent eller andre som heller vil lese enn åpne visningen.
- Med mindre du bruker `--local` eller har satt `profile-upload=false` i `calcite.properties`, laster Calcite opp en gzip-komprimert kopi i bakgrunnen (uten at det noen gang holder igjen en tick) til `profile-url` (standard er `https://calcitemc.com`), og skriver ut en lenke du kan klikke på.
- Som standard er profileringer som lastes opp, **midlertidige**. Alle som har den tilfeldige URL-en, kan lese den mens lenken er åpen (opptil 2 timer). Den første nettleserfanen som åpner den, eier økten og sletter den 15 sekunder etter at fanen lukkes. En lenke som ingen åpner, slettes etter 15 minutter. Klikk **Del i 24 timer** i visningen (eller kjør `/profile stop --share`) for å lage en lenke som alle kan lese, og som varer i 24 timer.
- Profileringene inneholder aldri spillernavn, UUID-er eller IP-adresser. De inneholder koordinatene til travle chunker, ID-er for dimensjoner og datapack-funksjoner, OS, antall CPU-kjerner og mengde RAM, og hvilken commit serveren er bygd fra.
- De viser også hva serveren kjørte med: bygget, med commit, gren og om det hadde lokale endringer, navnet på prosessoren, om serveren oppdaget at den kjørte i en container, hvor mange tråder hver gruppe har, og innstillingene og gamerulene som påvirker farten. Innstillinger som inneholder fritekst, en filbane, en adresse eller en port, er aldri med, og heller ikke navnet på verdenen. Datapackene fra vanilla står med navn, mens andre bare telles.

Andre underkommandoer til `/profile`:

| Underkommando | Hva den gjør |
| --- | --- |
| `/profile status` | Hvor lang tid som har gått, og hvor mange tick som er tatt opp |
| `/profile cancel` | Forkaster opptaket som kjører, uten å lagre eller laste opp |
| `/profile spikes` | Viser de siste lag spikes som opptakeren som alltid står på, har fanget opp automatisk (tick på `profile-spike-ms` eller mer, standard 50 ms) |
| `/profile entities` | Antall entiteter og aktive blokkentiteter akkurat nå, etter type og dimensjon |
| `/profile chunks` | De tetteste chunkene som er lastet inn, med `/tp`-koordinater du kan klikke på |
| `/profile plugins` | Tid per tick for hver plugin, antall kall, gjennomsnittlig og lengste kall, hvor ofte budsjettet ble nådd, feil, heap og hvilke behandlere som brukte mest tid. Under profilering gjelder tallene tiden siden opptaket startet. |
| `/profile xray` | Tidsbruk for hver del av anti-xray, hvor den kjører, hva den har telt og hvor mye minne den bruker. Tallene gjelder fra starten av det aktive opptaket, ellers fra serverstart. |
| `/profile monitor [ms\|stop]` | Sender trege tick over `ms` (standard 50) til chatten eller konsollen (høyst én gang i sekundet) |

Når `chunks` er den lengste fasen i et tregt tick, viser `/profile spikes` og `/profile monitor` i parentes hvilken del av fasen som tok mest tid. Rapporten fra `/diag` og filen `debug/snapshots/stall-<time>.txt` viser også navnet på denne delen og hvor lang tid den tok. Denne tiden er allerede med i summen for `chunks` på tvers av alle dimensjoner. For eksempel måler `chunk_unload` tiden det tar å laste ut chunks. `tick_and_events` dekker tiden fra oppdateringen av billetter til endringene sendes ut, inkludert behandlingen av chunk-tick, gjenstander som slippes og hendelser.

`/perf start|stop` fra vanilla bruker den samme profileren og skriver fullstendige, hierarkiske oversikter til `server/profiling.txt` og `server/profile.json` inne i `debug/profiling/*.zip` (som kan slippes rett på `calcitemc.com/profile`).

## En fil å gi videre {#a-file-to-hand-over}

Når en server lagger, står stille eller har krasjet, skriver `/diag` én tekstfil til den som skal finne ut av det. Kommandoen krever tillatelsesnivå 4 og virker også fra konsollen. Den profilerer serveren i 10 sekunder, skriver `debug/diag/diag-<time>.txt` i serverens mappe og sier hvilken del av tickene som tok lengst tid. Ingenting blir lastet opp.

Filen inneholder:

- versjonen, maskinen, minnet, trådene, og de innstillingene og spillreglene som er med i en profilering
- hvor lang tid tickene tok, de siste lag-toppene, entitetene og de travleste chunkene med koordinater, og tiden til hver plugin
- de tre siste krasjrapportene fra de siste 30 dagene
- de tre siste øyeblikksbildene av en lang tick fra de siste 30 dagene
- de siste advarslene og feilene i loggen, opptil 500 linjer, og dem fra loggen før hvis serveren startet for under en halvtime siden
- hva profileringen sier, i ren tekst
- profileringen, som kan åpnes i visningen hvis du lagrer den delen som en egen fil

Kjører det allerede en annen profilering, blir filen skrevet med en gang, uten profilering.

Navnene, UUID-ene og adressene til spillerne er ikke med, og heller ikke chat, kommandoer, seedet til verdenen eller stier utenfor serverens mappe. Fra loggen vises bare de linjene Calcite vet at det går fint å dele. Andre advarsler, for eksempel fra en plugin, står der med klokkeslettet og `[left out]` i stedet for teksten, så du finner dem igjen i serverens egen logg. Der en linje gjentar en innstilling som ikke deles, for eksempel et passord, står det `[setting]`. Les filen før du deler den.

`/diag full` beholder alle linjene i loggen, med navnene, adressene, chatten, kommandoene og stiene i dem. Seedet og det innstillingene inneholder, er fortsatt ikke med.

## Plugins {#plugins}

Calcite tar tiden på alle kall til plugins, også når du ikke profilerer. Hver plugin får registrert sin egen tid. Når en behandler kaller en tjeneste i en annen plugin, føres tiden på raden til den som tilbyr tjenesten. `plugin-tick-budget-ms` fungerer annerledes. Der belastes den som valgte å kalle tjenesten, for tiden den må vente. Arbeid på egne tråder, for eksempel verdensgenerering, skjer utenfor ticken og telles separat.

Hver plugin har en rad per behandler (`on_load`, `command`, `task`, hver hendelse og så videre). Raden viser antall kall, tidsbruk, lengste kall, hvor ofte budsjettet ble nådd og antall feil. Tiden per tick er et glidende gjennomsnitt for omtrent det siste minuttet.

Heap-størrelsen som `/health`, `/profile plugins`, profilrapporten og `calcite:plugins` viser for en plugin, er det meste minnet den har brukt samtidig. For en native-plugin tømmes heapen etter hvert kall. Tallet viser derfor det største minneforbruket i ett kall siden innlasting, inkludert arbeidsminnet til trinnene i verdensgenereringen. For en WASM-plugin er tallet det meste minnet dens har brukt siden innlasting, også når en feil senere har gitt den en ny instans. `/health` summerer toppverdiene for alle pluginene. Summen kan derfor være større enn det pluginene noen gang har brukt samtidig.

- Hvis plugins brukte tid i en tick, viser både meldinger om lag spikes og linjer fra `/profile monitor` hvilken plugin som brukte mest tid i den ticken, og hvilken behandler i den som var tregest.
- Profilrapporten har en `plugins`-liste med radene for hver plugin under opptaket. Den viser blant annet tidsbruk på arbeidstråder, overskridelser og feil, i tillegg til tid brukt på plugins i hver tick og hver topp. I sammendraget viser `plugin_ns` tiden i tickene og `plugin_between_ns` tiden mellom dem, for eksempel hendelser fra pakker spillerne sender. Summen av de to tilsvarer tiden i radene.
- Når du [laster inn en plugin på nytt](../plugins/reloading.md) mens serveren kjører, beholdes radene. Tiden for begge versjonene telles dermed sammen. `on_reload` har en egen rad.
- Statuslinjen i konsollen viser antall aktive plugins og tiden de bruker per tick.
- Med `enable-query` viser en full spørring aktive plugins og versjonene deres, som i Bukkit. Med `query-plugins=false` i `calcite.properties` vises ingen, som i vanilla.
- Administrasjonsserveren svarer på `calcite:plugins` med radene for hver plugin, inkludert arbeidet på egne tråder og RPC-metodene pluginen har registrert for administrasjon, i JSON-format. `rpc.discover` utelater denne metoden, slik at dokumentet er likt det i vanilla.

## Anti-xray {#anti-xray}

Når anti-xray er på, måler Calcite alltid tidsbruken for ti ulike deler, også når du ikke profilerer. Arbeidet fordeler seg på tre typer tråder. Bare én av dem kan forsinke tickene.

| Hvor | Deler | Kan det forsinke tickene? |
| --- | --- | --- |
| Tick-tråden | `rays` (henter resultatene fra siktberegningen og melder fra om endringer), `sight` (viser skjulte blokker når de blir synlige), `far` (viser fjerne seksjoner), `keep` (tar vare på pakker som viser skjulte blokker), `block_changes` (melder fra om blokkendringer til siktberegningen), `repair` (sender blokker som ble synlige etter en endring, og erstatter falsk malm som ikke lenger skal vises) | Ja. Dette skjer i ticken, mest i nettverks- og chunkfasene |
| Tråder for siktberegning | `watch` (siktstråler), `reach` (fjerne seksjoner) | Nei, de kjører parallelt med ticken |
| Tråder som skriver chunker | `writer` (skjuler blokker når chunkpakkene skrives), `decoys` (falsk malm i pakkene) | Nei, de kjører parallelt med ticken på de samme trådene som skriver alle chunkpakkene |

- `/mspt` viser hvor stor andel av arbeidet på tick-tråden som går til anti-xray over 10 s, 1 min og 5 min. Du ser også tiden per tick på trådene som beregner sikt og skriver chunker.
- `/health` viser lagene, tiden per tick for hvert av dem det siste minuttet og minnet de bruker nå. Her finner du også en knapp for `/profile xray`.
- Hvis anti-xray brukte minst en tidel av ticken, viser meldinger om lag spikes og linjer fra `/profile monitor` både anti-xray og den tregeste delen.
- I profilrapporten viser `hide_ores` modus og lag, samlet tid på tick-tråden, tid per tick, andel av arbeidet i tickene, tid i den tregeste ticken og tidsbruk på trådene som beregner sikt og skriver chunker. Du ser tidsbruk, antall tick og lengste tid per del, tellinger fra opptaket, minnebruk nå og høyeste minnebruk siden serveren startet. Sammendraget har `xray_ns`, `xray_share` og `xray_off_tick_ns`. Hver tick har `xray_ns`, og hver topp har `xray_ns`, `xray_part` og `xray_part_ns`. I treet ligger delene som kjører mens chunker sendes, som `hide_ores` under det steget i nettverksfasen, `send_chunks`.
- Tellerne viser antall sendte chunker med skjulte blokker, hvor mange blokker som så ut som en annen type og hvor mye falsk malm pakkene inneholdt. For siktberegning telles trinn, siktlinjer som ble prøvd, trinn som ble avbrutt av tidsbudsjettet og gjennomganger av fjerne seksjoner. Andre tellere viser blokker som ble vist og skjult igjen, hele seksjoner som ble vist på én gang, sendte blokkentiteter og størrelsen i byte, endringer som ble vist én tick for sent, hvor ofte klienter fikk svar om skjulte blokker, og hvor ofte svargrensen ble nådd.
- Minneoversikten viser hva siktberegningen følger med på, fjerne seksjoner, terrenget som leses av siktstrålene, mellomlagrene for synliggjøring i hver verden og chunkpakkene de beholder. Du ser også toppverdien for hver av dem og antall blokker som ble vist til spillere selv om de var skjult i chunken.
- Når anti-xray er av, måles og vises ingenting av dette. Profilrapporten har da ingen `hide_ores`-del.
- Ingen av radene inneholder spillernavn. Tallene og tidene er summer for alle spillere.

## Profilering av avspillinger og A/B-sammenligning {#replay-profiling-and-ab-diffs}

Den deterministiske avspillingsmodusen i Calcite kan kjøre med den innebygde profileren:

```sh
./calcite --replay recordings/2026-12-10-1.inputs --profile before.calcite-profile.json
```

Slipp `before.calcite-profile.json` på `calcitemc.com/profile`, klikk **Sammenlign med fil** og velg `after.calcite-profile.json` for å se nøyaktig hvor mye hver fase og hver entitet har endret seg med helt like inndata. Innholdet i ren tekst ligger ved siden av, i `before.calcite-profile.txt` og `after.calcite-profile.txt`.

## Varsler om overbelastning {#overload-warnings}

Akkurat som vanilla varsler Calcite når tick-løkken ligger mer enn `1 s + 20 * step` på etterskudd (2 s ved 20 TPS), og det har gått minst `10 s + 100 * step` spilltid (15 s, eller 300 tick ved 20 TPS) siden forrige varsel. `logs/latest.log` og `console-style=vanilla` beholder den nøyaktige linjen fra vanilla: `Can't keep up! Is the server overloaded? Running Xms or Y ticks behind`.

På grunn av dette vinduet på 300 tick viser en jevn overbelastning hvor mye som har hopet seg opp i hele vinduet, ikke én enkelt frys. Med et snitt på 85 ms/tick tar 300 tick omtrent 25,5 s i virkeligheten, mens spilltiden går 15 s fram. Det gir et varsel på ca. 10 500 ms (ca. 210 tick) omtrent hvert 25. sekund. Med `console-style=calcite` viser varselet lengden på vinduet og gjennomsnittlig tick-tid direkte (for eksempel `10500 ms på etterskudd de siste 25 s (snitt 85 ms/tick), hopper over 210 tick`). Bruk `/mspt` eller `/profile spikes` for å skille jevn overbelastning fra enkeltstående stopp.

Varselet sier også hva som tok tiden: den delen av ticken som tok mest mens serveren kom på etterskudd, og andelen dens, den lengste ticken, hvor mange chunker som er lastet, og hvor mye minne serveren bruker. Delen og den lengste ticken gjelder høyst de siste 600 tickene. I `logs/latest.log` og med `console-style=vanilla` er det en egen linje rett etter den fra vanilla, for eksempel `Slowest part: entities, 62%. Worst tick: 412 ms. Loaded chunks: 2304. Memory: 3.10 GB`. Med `console-style=calcite` står det på slutten av samme linje. `The delay came between two ticks` betyr at det meste av forsinkelsen kom mens ingen tick kjørte, for eksempel fordi maskinen var satt på pause.

Når én tick tar 5 sekunder eller mer og serveren kommer seg gjennom den, skriver Calcite også `debug/snapshots/stall-<time>.txt` og sier fra i loggen. Filen har tiden til hver del av den ticken og av de 100 tickene før den, fra opptakeren som alltid er på, så du trenger ikke å framkalle det på nytt med en profilering i gang. Det skrives høyst én i minuttet, og de fem nyeste blir tatt vare på. En tick serveren aldri kommer seg gjennom, står i krasjrapporten fra vakthunden i stedet.

## Native CPU-profilering med Linux `perf` {#native-cpu-profiling-with-linux-perf}

Nightly-versjonene for Linux beholder frame pointeren til hver funksjon, så `perf record -g` følger hele kallstakken for hver måling. De er heller ikke strippet, så perf kan gi hver funksjon navn. Frame pointerne koster ingen målbar tid: seks avspillinger av det samme opptaket tok 8,7 til 10,4 sekunder med dem og 9,2 til 10,6 sekunder uten.

### Servertråden {#the-server-thread}

Tickene kjører på den første tråden i prosessen, og den har samme ID som prosessen. Denne kommandoen tar 499 målinger av den i sekundet i 15 sekunder:

```sh
perf record -F 499 -g -t "$(pidof calcite)" -o calcite.data -- sleep 15
```

Med `-p` i stedet for `-t` måles alle trådene, også arbeidertrådene til chunkgeneratoren og nettverket. Kjør `tick query` eller `tps` i konsollen mens den tar opp.

Slik leser du resultatet:

| Kommando | Viser |
| --- | --- |
| `perf report -i calcite.data --children --sort symbol -g none` | Andelen av målingene i hver funksjon og det den kaller |
| `perf report -i calcite.data --no-children --sort symbol -g none` | Andelen i hver funksjons egen kode |
| `perf report -i calcite.data --no-children --sort symbol -g caller --symbol-filter=NAME` | Stakkene som førte til `NAME` |

Navnet på en funksjon er stien til modulen og funksjonens eget navn, satt sammen med `__`: `server_level__Level__structure_starts_at` er `Level.structure_starts_at` i `src/server/level.calx`.

### Ikke `--call-graph dwarf` {#not---call-graph-dwarf}

`--call-graph dwarf` kopierer høyst 64 KB av stakken for hver måling, og nøster opp kallene fra den kopien. Noen av funksjonene som hver tick går gjennom, legger mer enn det på stakken. `Network.tick_level` bruker 150 KB, så stakkene der stopper en ramme eller to over målingen. `-g` følger frame pointerne i stedet.

### I Docker {#in-docker}

For å bruke perf i en container må containeren startes med `--cap-add PERFMON`. perf på vertsmaskinen kan også måle serveren, ut fra prosess-ID-en som vertsmaskinen ser.

### Ditt eget bygg {#your-own-build}

`CALX_PROFILE=1` beholder frame pointerne når du bygger fra kildekode:

```sh
CALX_PROFILE=1 calx build --release src/calcite.calx -o calcite
```

Bygg for Windows trenger dem ikke. Profilere på Windows nøster opp kallene fra tabellene som alle x64-programmer har.
