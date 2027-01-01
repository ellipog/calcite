---
title: Profilering av lagg på servern
description: Se vad som får en Minecraft-server att lagga med Calcites inbyggda profilerare. Vad /tps, /mspt, /health och /profile visar, rapporten i webbläsaren och Linux perf.
---

# Profilering av lagg på servern

Vill du hitta och åtgärda lagg steg för steg börjar du med [Så fixar du lagg på servern](lag.md). Den här sidan har alla kommandon och förklarar vad en rapport innehåller.

Calcite har en inbyggd profilerare, en inspelare av lagspikar som alltid är igång, kommandon för prestanda i realtid och en webbvisare på [calcitemc.com/profile](https://calcitemc.com/sv/profile). Den fungerar på Linux, Windows och macOS utan extra behörigheter eller skalåtkomst.

## Kommandon i realtid {#live-commands}

| Kommando | Nivå | Vad det visar |
| --- | --- | --- |
| `/tps` | 2 (gamemaster) | Löpande TPS (5 s, 10 s, 1 min, 5 min, 15 min), median, p95 och max för MSPT under 10 s, processens CPU och RAM, plus pluginernas tid per tick när några är inlästa |
| `/mspt` | 2 (gamemaster) | Percentiler för tickens längd (snitt, p50, p95, p99, max) över 10 s, 1 min och 5 min, plus de tyngsta tickfaserna, pluginernas andel av ticken, de tre långsammaste pluginerna och anti-xrays andel av ticken när den är på |
| `/health` | 2 (gamemaster) | Fullständig ögonblicksbild av hälsan: TPS, MSPT, CPU, RAM, inlästa och tickande chunkar, entiteter, blockentiteter, arbetarköer, senaste toppar, inlästa och inaktiverade pluginer, deras tid per tick, fel och heap, och, när anti-xray är på, dess lager, dess tid per tick på och utanför ticktråden, och dess minne |
| `/profile ...` | 3 (admin) | Inbyggd djupprofilerare och granskare av toppar |

## Inbyggd profilerare {#built-in-profiler}

Starta en inspelning i chatten eller konsolen:

```text
/profile start 30s
/profile stop
/profile stop --share
/profile stop --local
```

`start` tar en valfri längd, som `30s` eller `2m`, och då stoppar inspelningen av sig själv när tiden är ute. Den tar också `--share` eller `--local`, som `stop` kan åsidosätta. Utan en längd pågår inspelningen till `/profile stop`. `/profile stop --private` laddar upp utan att dela, vad `start` än sa.

Medan den körs mäter Calcite varje tickfas per dimension (mellan tickar, schemalagda uppgifter, funktioner från datapaket, block- och vätsketick, delfaser av chunktick, blockhändelser, entiteter, blockentiteter, nätverk och sparande), varje entitetstyp som tickas, varje typ av tickande blockentitet, heta punkter per chunk, funktioner från datapaket, varje plugins tid per hanterare och anti-xrays tid per del.

Calcite mäter också stegen som fyller resten av en tick, till exempel pluginernas tur och kontrollerna mot Mojangs tjänster, och de längsta stegen inne i faserna, till exempel sparande och sändning av chunkar. På Linux visar rapporten också hur länge ticktråden kördes och hur länge den väntade på en processor i varje tick, och hur ofta servern förbrukade sin CPU-kvot, om den har en. Om en långsam tick mest väntade hade maskinen för lite CPU, eller så hade servern förbrukat sin kvot. Om den varken kördes eller väntade var det en disk eller en annan tråd som höll upp den, eller värden för en virtuell server som tog tiden. Rapporten har det mesta som värden kan ha tagit av en sådan tick. Visaren säger vad det var för varje långsam tick där mätvärdena avgör det, och listar tickens längsta steg. Allt detta lägger till ungefär 0,01 ms per tick medan en profil körs, eller 0,03 ms med en CPU-kvot.

Rapporten visar också vad serverns andra trådar gjorde. För varje grupp av trådar, till exempel de som genererar chunkar eller skriver regionfiler, visar den hur många trådar det var, och för vissa hur mycket arbete gruppen hade i slutet av varje tick. På Linux visar den också hur stor del av tiden de var upptagna och hur stor del de väntade på en processor. Den visar hur många chunkar servern hade begärt som inte var klara än. Den visar dessutom vad ticktråden själv väntade på, till exempel en chunk den behövde direkt eller filer som skrevs till disken, hur ofta och hur länge. Visaren tar med en sådan väntan på en långsam tick när den var minst en tiondel av ticken. På Linux läses trådarna av var 10:e sekund, och det tar ungefär 0,5 ms med 60 trådar. Ingen tick i rapporten blir längre av det. Rapporten räknar också chunkarna som lästes, genererades, ljussattes, sparades och skickades i varje tick, och hur mycket av det arbetet som var kvar när ticken var klar. Visaren visar summorna och vad varje långsam tick gjorde.

Ungefär var 5:e sekund noterar rapporten hur många chunkar, entiteter, tickande blockentiteter och spelare som finns och hur mycket minne servern använder, med det som laddade chunkar, plugins, anti-xray och filer inlagda i minnet håller av det. För ett plugin är det det mesta det har använt sedan det laddades. I en lång profil sker det mer sällan. Den räknar hur ofta regionfiler och räddningsjournalen tvingades till disken och hur lång tid det tog. På Linux har den också vad servern läste från disken och skrev till den, sidfelen och hur ofta trådarna fick lämna ifrån sig en processor. När tiden för entiteter, blockentiteter, chunkar eller nätverket, eller minnet, växte minst en fjärdedel mer än antalet det är till för, står det bland fynden i visaren. Det kräver en profil på ungefär 40 sekunder eller mer.

Den räknar också paketen som skickades och togs emot: hur många det var av varje sort, storleken före komprimering och, för de skickade, även efteråt, och hur mycket spelarna med mest data fick, upp till 100 av dem. Spelare är bara nummer, i den ordning profilen mötte dem, och den som går med igen får ett nytt nummer. Dessutom finns tiden som alla trådar lade på att koda och komprimera paket, och tiden som ticktråden lade på att lämna över dem till nätverket. En spelare med en annan spelversion, som ett plugin släpper in, har paketsorter som servern inte känner till, så de står som okända.

När den stoppas:

- Hela rapporten sparas lokalt under `debug/profiling/calcite-<timestamp>.calcite-profile.json`. Bredvid ligger en fil med samma namn som slutar på `.txt`. Den säger i ren text vad som tog tid, för en AI-agent eller den som hellre läser än öppnar visaren.
- Om inte `--local` anges eller `profile-upload=false` är satt i `calcite.properties` laddar Calcite upp en gzippad kopia i bakgrunden (som aldrig blockerar en tick) till `profile-url` (standard `https://calcitemc.com`) och skriver ut en klickbar länk.
- Som standard är uppladdade profiler **tillfälliga**: vem som helst med den slumpmässiga URL:en kan läsa länken medan den är öppen (upp till 2 timmar), och den första webbläsarfliken som öppnar den äger sessionen och raderar den 15 sekunder efter att fliken stängts. En länk som ingen öppnar raderas efter 15 minuter. Klicka på **Dela i 24 timmar** i visaren (eller kör `/profile stop --share`) för att skapa en länk som alla kan läsa och som gäller i 24 timmar.
- Profiler innehåller aldrig spelarnamn, UUID:n eller IP-adresser. De innehåller koordinater för upptagna chunkar, dimensions-id:n, id:n för funktioner från datapaket, antal för OS, CPU och RAM, och serverns commit.
- De visar också vad servern kördes med: bygget, med commit, gren och om det hade lokala ändringar, processorns namn, om servern upptäckte att den kördes i en container, hur många trådar varje grupp har, och inställningarna och spelreglerna som påverkar hastigheten. Inställningar som innehåller fritext, en sökväg, en adress eller en port är aldrig med, och inte heller världens namn. Datapaketen från vanilla nämns vid namn, medan andra bara räknas.

Andra underkommandon till `/profile`:

| Underkommando | Vad det gör |
| --- | --- |
| `/profile status` | Förfluten tid och antal tickar som spelats in |
| `/profile cancel` | Kastar den pågående inspelningen utan att spara eller ladda upp |
| `/profile spikes` | Listar de senaste lagspikarna som den ständigt påslagna färdskrivaren fångat automatiskt (tickar på eller över `profile-spike-ms`, standard 50 ms) |
| `/profile entities` | Aktuellt antal entiteter och aktiva blockentiteter per typ och dimension |
| `/profile chunks` | De tätaste inlästa chunkarna med klickbara `/tp`-koordinater |
| `/profile plugins` | Varje plugins tid per tick, anrop, genomsnittligt och längsta anrop, budgetöverskridanden, fel, heap och de hanterare som tog mest av dess tid; medan en profil körs, vad var och en gjort sedan den startade |
| `/profile xray` | Anti-xrays tid per del och var varje del körs, vad den räknat och dess minne; medan en profil körs, sedan den startade, annars sedan servern startade |
| `/profile monitor [ms\|stop]` | Strömmar långsamma tickar över `ms` (standard 50) till chatten eller konsolen (högst en gång per sekund) |

När `chunks` är den längsta fasen i en långsam tick visar `/profile spikes` och `/profile monitor` inom parentes vilken del av fasen som tog längst tid. Rapporten från `/diag` och filen `debug/snapshots/stall-<time>.txt` visar också vad den delen heter och hur lång tid den tog. Den tiden ingår redan i summan för `chunks` för alla dimensioner. Till exempel mäter `chunk_unload` hur lång tid det tar att ta bort chunks ur minnet. `tick_and_events` täcker tiden från det att biljetterna uppdateras tills ändringarna skickas ut, inklusive hanteringen av chunk-tickar, släppta föremål och händelser.

Vanillas `/perf start|stop` använder samma profilerare, och skriver fullständiga hierarkiska uppdelningar till `server/profiling.txt` och `server/profile.json` i `debug/profiling/*.zip` (som kan släppas direkt på `calcitemc.com/profile`).

## En fil att lämna över {#a-file-to-hand-over}

När en server laggar, står stilla eller har kraschat skriver `/diag` en enda textfil till den som ska undersöka det. Kommandot kräver behörighetsnivå 4 och fungerar även från konsolen. Det profilerar servern i 10 sekunder, skriver `debug/diag/diag-<time>.txt` i serverns mapp och säger vilken del av tickarna som tog längst tid. Ingenting laddas upp.

Filen innehåller:

- versionen, maskinen, minnet, trådarna, och de inställningar och spelregler som en profil har
- hur lång tid tickarna tog, de senaste laggtopparna, entiteterna och de mest belastade chunkarna med koordinater, och varje plugins tid
- de tre senaste kraschrapporterna från de senaste 30 dagarna
- de tre senaste ögonblicksbilderna av en lång tick från de senaste 30 dagarna
- loggens senaste varningar och fel, högst 500 rader, och de från loggen innan om servern startade för mindre än en halvtimme sedan
- vad profilen säger, i ren text
- profilen, som går att öppna i visaren om du sparar den delen som en egen fil

Om en annan profilering redan pågår skrivs filen direkt, utan profil.

Spelarnas namn, UUID:n och adresser är inte med, och inte heller chatt, kommandon, världens frö eller sökvägar utanför serverns mapp. Från loggen visas bara de rader som Calcite vet går bra att dela. Andra varningar, till exempel från en plugin, står där med klockslaget och `[left out]` i stället för texten, så att du hittar dem i serverns egen logg. Där en rad upprepar en inställning som inte delas, till exempel ett lösenord, står det `[setting]`. Läs filen innan du delar den.

`/diag full` behåller alla rader i loggen, med namnen, adresserna, chatten, kommandona och sökvägarna i dem. Fröet och det som inställningarna innehåller är fortfarande inte med.

## Pluginer {#plugins}

Varje anrop till en plugin tidtas, alltid, oavsett om en profil körs eller inte. En plugins tid är dess egen: när dess hanterare anropar en annan plugins tjänst hamnar tjänstens tid på leverantörens rad, inte anroparens. Det skiljer sig från `plugin-tick-budget-ms`, som debiterar anroparen för de tjänster den väntar på, eftersom anroparen valde att anropa dem. Arbetarsteg, som världsgenerering, körs utanför ticken och räknas separat.

Varje plugin har en rad per hanterare (`on_load`, `command`, `task`, varje händelse och resten) med anrop, tid, längsta anrop, budgetöverskridanden och fel. Dess tid per tick är ett glidande medelvärde över ungefär den senaste minuten.

En plugins heap, som `/health`, `/profile plugins`, en profils rapport och `calcite:plugins` visar, är det mesta minne den har hållit på en gång. En native plugins heap töms när varje anrop returnerar, så den är det mesta som ett enskilt anrop har hållit sedan pluginen lästes in, inklusive de tillfälliga heaparna för dess steg i världsgenereringen. En WASM-plugins heap är det mesta som dess minne har hållit sedan den lästes in, även om en krasch senare har gett den en ny instans. `/health` summerar pluginernas heapar, så dess summa kan vara mer än de någonsin höll samtidigt.

- En lagspik eller en rad från `/profile monitor` nämner den plugin som tog mest av den ticken, och dess långsammaste hanterare, när pluginer tog något av den.
- En profils rapport har en lista `plugins` med varje plugins rader för inspelningen, bland dem tid för dess arbetarsteg, budgetöverskridanden och fel, och varje ticks och topps plugintid. I sammanfattningen är `plugin_ns` plugintid inuti tickarna och `plugin_between_ns` tiden mellan dem, som händelser från spelarnas paket; de två blir tillsammans radernas tid.
- En [omladdning under drift](../plugins/reloading.md) behåller en plugins rader, så dess tid räknas över båda versionerna, och `on_reload` har en egen rad.
- Konsolraden visar hur många pluginer som är aktiverade och deras tid per tick.
- Med `enable-query` listar den fullständiga query-förfrågan de aktiverade pluginerna och deras versioner, som Bukkits gör. `query-plugins=false` i `calcite.properties` listar inga, som vanillas.
- Hanteringsservern svarar på `calcite:plugins` med varje plugins rader, inklusive arbetarsteg, och de RPC-metoder för hantering som den registrerat, som JSON. `rpc.discover` listar den inte, så dess dokument förblir vanillas.

## Anti-xray {#anti-xray}

När anti-xray är på mäts dess tid alltid, oavsett om en profil körs eller inte, i tio delar. Varje del körs på ett av tre ställen, och bara ett av dem kan göra servern seg:

| Var | Delar | Kan det göra tickarna långsammare? |
| --- | --- | --- |
| Ticktråden | `rays` (resultaten från siktlinjen hämtas tillbaka och får veta vad som ändrats), `sight` (dolda block visas när spelare kan se dem), `far` (avlägsna sektioner visas), `keep` (paket som avslöjar block sparas), `block_changes` (siktlinjen får veta om blockändringar), `repair` (dolda block som en ändring blottat skickas, och falska malmer som den gjort slut på) | Ja. Den här tiden ligger inuti ticken, mest i nätverks- och chunkfaserna |
| Stråltrådar | `watch` (siktlinjens strålar), `reach` (dess avlägsna sektioner) | Nej, de körs bredvid ticken |
| Chunkskrivare | `writer` (block som döljs när chunkpaket skrivs), `decoys` (de falska malmerna i dem) | Nej, de körs bredvid ticken, på samma trådar som skriver varje chunkpaket |

- `/mspt` visar anti-xrays andel av ticktrådens arbete över 10 s, 1 min och 5 min, och dess tid per tick på stråltrådarna och chunkskrivarna.
- `/health` visar dess lager, dess tid per tick under den senaste minuten på vart och ett, och minnet den håller nu, med en knapp för `/profile xray`.
- En lagspik eller en rad från `/profile monitor` nämner anti-xray och dess långsammaste del när den tog en tiondel av den ticken eller mer.
- En profils rapport har en sektion `hide_ores`: läge och lager, tid på ticktråden totalt, per tick, som andel av tickarnas arbete och i dess långsammaste tick, tid på stråltrådarna och chunkskrivarna, varje dels tid, tickar och längsta, vad den räknat under inspelningen, och dess minne nu och som mest sedan servern startade. Sammanfattningen har `xray_ns`, `xray_share` och `xray_off_tick_ns`, varje tick sin `xray_ns`, och varje topp sina `xray_ns`, `xray_part` och `xray_part_ns`. Trädet lägger de delar som körs när chunkar skickas under det steget i nätverksfasen, `send_chunks`, som `hide_ores`.
- Vad den räknar: chunkarna som skickats med dolda block, blocken de skickade som ett annat block, och de falska malmer de skickades med; siktlinjens steg, linjerna den provade, stegen som kortades av dess tidsbudget, och genomgångar av dess avlägsna sektioner; blocken den visade och dolde igen, sektionerna den visade på en gång, blockentiteterna den skickade och deras byte; ändringarna den visade en tick för sent; och hur ofta den svarade en klient som frågade efter ett block som var dolt för den, och hur ofta det begränsades.
- Dess minne: siktlinjens bevakningar och avlägsna sektioner, terrängen som dess strålar läser, nivåernas cachar för avslöjanden och de chunkpaket de behåller, med det mesta var och en höll, och hur många block spelarna har visats som deras chunk dolde.
- Med anti-xray av mäts eller visas inget av detta, och en profil har ingen sektion `hide_ores`.
- Ingen rad nämner en spelare. Antalen och tiderna är summor.

## Profilering av uppspelningar och A/B-jämförelser {#replay-profiling-and-ab-diffs}

Calcites deterministiska uppspelningsläge kan köras under den inbyggda profileraren:

```sh
./calcite --replay recordings/2026-12-10-1.inputs --profile before.calcite-profile.json
```

Släpp `before.calcite-profile.json` på `calcitemc.com/profile` och klicka på **Jämför med fil** med `after.calcite-profile.json` för att granska exakta skillnader per fas och per entitet med identiska indata. Innehållet i ren text ligger bredvid, i `before.calcite-profile.txt` och `after.calcite-profile.txt`.

## Varningar om överbelastning {#overload-warnings}

Som vanilla varnar Calcite när tickloopen hamnar mer än `1 s + 20 * step` efter (2 s vid 20 TPS) och minst `10 s + 100 * step` speltid (15 s, eller 300 tickar vid 20 TPS) har gått sedan föregående varning. `logs/latest.log` och `console-style=vanilla` behåller vanillas exakta rad `Can't keep up! Is the server overloaded? Running Xms or Y ticks behind`.

På grund av det fönstret på 300 tickar rapporterar en jämn överbelastning den samlade eftersläpningen över hela fönstret snarare än ett enskilt stopp: med i snitt 85 ms per tick tar 300 tickar ungefär 25,5 s verklig tid medan speltiden går fram 15 s, vilket ger en varning på cirka 10 500 ms (cirka 210 tickar) ungefär var 25:e sekund. Med `console-style=calcite` visar varningen fönstrets längd och den genomsnittliga ticktiden direkt (till exempel `10500 ms behind over the last 25 s (avg 85 ms/tick), skipping 210 ticks`). Använd `/mspt` eller `/profile spikes` för att skilja jämn överbelastning från enstaka stopp.

Varningen säger också vad som tog tiden: den del av ticken som tog mest medan servern hamnade efter och dess andel, den längsta ticken, hur många chunkar som är laddade och hur mycket minne servern använder. Delen och den längsta ticken gäller högst de senaste 600 tickarna. I `logs/latest.log` och med `console-style=vanilla` är det en egen rad direkt efter vanillas, till exempel `Slowest part: entities, 62%. Worst tick: 412 ms. Loaded chunks: 2304. Memory: 3.10 GB`. Med `console-style=calcite` står det i slutet av samma rad. `The delay came between two ticks` betyder att det mesta av fördröjningen kom medan ingen tick kördes, till exempel för att maskinen var pausad.

När en tick tar 5 sekunder eller mer och servern tar sig igenom den skriver Calcite också `debug/snapshots/stall-<time>.txt` och säger till i loggen. Filen har tiden för varje del av den ticken och av de 100 tickarna före den, från inspelaren som alltid är på, så du behöver inte framkalla det igen med en profilering igång. Högst en skrivs i minuten, och de fem nyaste sparas. En tick som servern aldrig tar sig igenom står i stället i vakthundens kraschrapport.

## Native CPU-profilering med Linux `perf` {#native-cpu-profiling-with-linux-perf}

Linux-byggena av nightly behåller varje funktions rampekare (frame pointer), så `perf record -g` följer varje provs hela anropsstack, och de är inte strippade, så den namnger varje funktion. Rampekarna kostar ingen mätbar tid: sex uppspelningar av samma inspelade session tog 8,7 till 10,4 sekunder med dem och 9,2 till 10,6 sekunder utan.

### Servertråden {#the-server-thread}

Tickar körs på processens första tråd, vars id är processens. Det här tar prov på den 499 gånger i sekunden i 15 sekunder:

```sh
perf record -F 499 -g -t "$(pidof calcite)" -o calcite.data -- sleep 15
```

`-p` i stället för `-t` tar prov på varje tråd, även chunkgeneratorns arbetare och nätverkets. Kör `tick query` eller `tps` i konsolen medan den spelar in.

För att läsa resultatet:

| Kommando | Visar |
| --- | --- |
| `perf report -i calcite.data --children --sort symbol -g none` | Andelen prov i varje funktion och det den anropar |
| `perf report -i calcite.data --no-children --sort symbol -g none` | Andelen i varje funktions egen kod |
| `perf report -i calcite.data --no-children --sort symbol -g caller --symbol-filter=NAME` | Stackarna som ledde till `NAME` |

En funktions namn är dess moduls sökväg och dess eget namn, sammanfogade med `__`: `server_level__Level__structure_starts_at` är `Level.structure_starts_at` i `src/server/level.calx`.

### Inte `--call-graph dwarf` {#not---call-graph-dwarf}

`--call-graph dwarf` kopierar högst 64 KB av stacken med varje prov och nystar upp från den kopian. Några av funktionerna som varje tick passerar har mer än så på stacken, `Network.tick_level` 150 KB, så dess stackar slutar en eller två ramar ovanför provet. `-g` följer rampekarna i stället.

### I Docker {#in-docker}

perf i en container kräver att den startats med `--cap-add PERFMON`. perf på värden kan också ta prov på servern, med det process-id som värden ser.

### Ditt eget bygge {#your-own-build}

`CALX_PROFILE=1` behåller rampekarna i ett bygge från källkod:

```sh
CALX_PROFILE=1 calx build --release src/calcite.calx -o calcite
```

Windows-byggen behöver dem inte: profilerare på Windows nystar upp från de tabeller som varje x64-program har.
