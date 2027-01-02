---
title: Behörigheter och budgetar
description: Behörigheterna som en plugin ber om, tiden och minnet som vart och ett av dess anrop får, och vad som händer när ett anrop kraschar.
---

# Behörigheter och budgetar

En plugin ber om behörigheter i sin `plugin.toml`. Varje anrop in i pluginen körs med en tidsbudget och inom ett minnestak. Ett anrop som får panik eller överskrider sin budget kraschar, och en plugin som kraschar för ofta inaktiveras tills du laddar om den eller servern startas om.

## Behörigheter {#capabilities}

En behörighet är något som pluginen får göra, som `files` eller `net_http`. Pluginen listar de som den behöver i `plugin.toml`:

```toml
id = "notes"
version = "0.1.0"
api_version = "1.0"
capabilities = ["files", "net_http"]
```

Som standard (`require-trusted-plugins=false`) beviljar Calcite de kända behörigheterna i `plugin.toml` utom [`ore_settings`](data-and-config.md#server-ore-settings), `pause_hold`, `recovery_read`, `recovery_history`, `recovery_write`, `recovery_compensate` och de som står under `deny` i `plugins/capabilities.toml`. Ägaren måste uttryckligen bevilja alla sex behörigheterna även för betrodda pluginer. För dem går `deny` före `grant`. När en plugin automatiskt får utökade behörigheter (utöver de 9 grundläggande och inte redan beviljade av operatören) loggar Calcite dem vid start.

Sätt `require-trusted-plugins=true` i `calcite.properties` för strikt läge. I strikt läge beviljas 9 av de 44 behörigheterna på begäran, och de övriga 35 kräver att operatören beviljar dem i `plugins/capabilities.toml`, där `deny` återkallar en behörighet:

```toml
[plugins.notes]
grant = ["net_http"]
deny = ["files"]
```

I strikt läge får en plugin vars id står i `trusted-plugins` varje behörighet den ber om utom `session_op`, `action_audit`, `udp_listen`, `tcp_listen`, `mine_from_origin`, `mining_observer`, `visibility_control`, `reserved_loot`, `broadcast_filter`, `ore_settings`, `pause_hold`, `recovery_read`, `recovery_history`, `recovery_write`, `recovery_compensate`, `mine_as_player` och `protect_mining`, som fortfarande kräver uttryckliga tilldelningar. Behörighetstilldelningar är ingen sandlåda för native kod. [Referensen](api/README.md#capabilities) listar vilka behörigheter som beviljas på begäran. Med `require-trusted-plugins=true` räknas en behörighetsleverantörs ja till ett av Minecrafts kommandon bara om pluginen också har `session_op`, medan ett nej alltid räknas.

En plugin som ber om en behörighet den inte får laddas ändå. Konsolen namnger vad den inte fick, `has_capability` returnerar false för den, och varje funktion som behöver den returnerar `missing_capability`. En [omladdning](reloading.md) vars nya version skulle få andra behörigheter nekas, så ändringen kräver en omstart. När en giltig konfiguration återkallar behörigheter för återställning förlorar pluginen dem vid nästa omladdning, även om det inte går att läsa in den nya versionen.

För att [läsa ögonblicksbilder av inventariet](inventories.md#inventory-recovery) begär du `recovery_read` i `plugin.toml`. Ägaren kan ge pluginen `records` den behörigheten i `plugins/capabilities.toml`.

```toml
[plugins.records]
grant = ["recovery_read"]
```

Om ett fel inaktiverar en plugin gäller dess regler för `reserved_loot` även i fortsättningen. Om pluginen saknas, inte går att läsa in eller saknar behörighet är behållarna oskyddade.

### Håll servern igång utan spelare {#keeping-an-empty-server-ticking}

Begär `pause_hold` och be ägaren ge behörigheten i `plugins/capabilities.toml`. Om ett jobb ska fortsätta när alla spelare har lämnat anropar du `server_pause_hold(PAUSE_HOLD_UNTIL_RELEASED)` i `on_load`, ett globalt kommando eller en global uppgift. Anropa `server_pause_hold(PAUSE_HOLD_RELEASE)` när jobbet är klart. Upprepade anrop räknas bara en gång. Om servern redan har pausats fortsätter världarna vid nästa tick. När den sista begäran återkallas och ingen spelar börjar nedräkningen i `pause-when-empty-seconds` om.

I stället för `PAUSE_HOLD_UNTIL_RELEASED` kan du ange ett antal servertick. Begäran upphör då av sig själv. En plugin har bara en begäran, så varje anrop ersätter det som är kvar av den förra. Servern loggar när den börjar och slutar. Allt detta kräver API 1.123.

En värld utan spelare följer fortfarande spelets egen regel. Efter 300 tick står dess entiteter och blockentiteter stilla och den får ingen `level_tick`. Behöver jobbet dem håller du en chunk i den världen inläst med `/forceload`.

`server_paused()` visar det senaste beslutet om paus för en tom server. Avläsningen påverkar inte nedräkningen. En begäran gäller från nästa beslut. Värdet är oberoende av `/tick freeze`.

```toml
[plugins.nightwatch]
grant = ["pause_hold"]
```

När en plugin inaktiveras försvinner dess begäran. Efter en lyckad omladdning eller en omstart måste pluginen be om samma sak igen. Om omladdningen misslyckas fortsätter den gamla versionen att gälla. Starta om servern för att ändra behörigheter. Begäran upphäver inte `/tick freeze` och hindrar inte avstängning. Så länge den gäller går servern inte in i [viloläge](../hosting.md#deep-sleep).

### Vilka portar en plugin får öppna {#which-ports-a-plugin-may-open}

En plugin med `tcp_listen` kan öppna TCP-portar från 1024 och uppåt, för en egen webbsida eller ett eget API. Konsolen namnger varje port den öppnar, på vilken adress, och om andra maskiner kan nå den. Med `listen` i `plugins/capabilities.toml` får pluginen bara öppna de portar du anger:

```toml
[plugins.map]
grant = ["tcp_listen"]
listen = ["127.0.0.1:8100"]
```

Varje post är en adress och en port. `127.0.0.1:8100` låter bara program på samma maskin ansluta. `*:8100` öppnar porten på alla adresser, och då kan andra maskiner nå den om inte en brandvägg stoppar dem. `listen = []` tillåter ingen port alls. En port under 1024 måste alltid stå i listan.

`listen` ger inte själva behörigheten: med `require-trusted-plugins=true` behöver pluginen också `tcp_listen` under `grant`. När en plugin ber om en port den inte får öppna misslyckas anropet med `denied`, och konsolen säger vad du lägger till för att tillåta den.

### En server vars certifikat ingen har signerat {#a-server-whose-certificate-nobody-signed}

Calcite kontrollerar certifikatet hos varje server som en plugin ansluter till med TLS. En databas skapar ofta sitt eget certifikat när den installeras, och det har ingen betrodd signerat. På samma maskin eller i ett privat nätverk kan en plugin klara sig utan kontrollen. För en server någon annanstans tillåter `certificates` ett certifikat genom dess SHA-256-summa:

```toml
[plugins.homes]
certificates = ["db.example.net:3306 9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08"]
```

Du kan låta Calcite ta fram SHA-256-summan. Skriv bara värden, så som pluginen har den i sina inställningar, och porten: `certificates = ["db.example.net:3306"]`. Då misslyckas anslutningen, och felet innehåller hela raden att kopiera. Kontrollera först att certifikatet är din servers. `openssl x509 -in server-cert.pem -noout -fingerprint -sha256` visar SHA-256-summan på själva servern.

Därefter godtar pluginen det här certifikatet från den värden och porten, och inget annat. Visar servern ett annat certifikat en dag misslyckas anslutningen, och felet säger att det har ändrats. Det kan vara ett angrepp. Tillåt det nya först när du har sett på själva servern att SHA-256-summan stämmer. En plugin kan inte ändra något av detta själv.

## Budgetar {#budgets}

| Anrop | Budget |
|---|---|
| De flesta anrop i en tick: händelser, kommandon, uppgifter | Tickbudgeten, 10 ms som standard, delad av pluginens anrop i ticken. Varje anrop får det som återstår av den i ticken. |
| Samma anrop för ett plugin med [`hold_tick`](#plugins-that-may-be-slow), och anrop för det en klient har skickat | 5 s, eller en femtedel av `crash-hang-seconds` eller `max-tick-time` om det är mindre. Ett plugin gjort för Paper har hälften av det lägre av de två: 12,5 s som standard |
| Ett anrop för något som en klient skickade, som en `"player_move"`-hanterare, eller en hanteringsklients anrop av en plugins [RPC-metod](services.md#management-rpc-methods) | Tickbudgeten för varje anrop, där varje klients anrop hålls till en andel av ytterligare en tickbudget ([flöden](events.md#floods)) |
| Ett steg i världsgenereringen | Världsgenereringsbudgeten, 500 ms som standard, för varje chunksteg |
| Ett anrop till en lagringsplugin om världen den har | Världsgenereringsbudgeten för varje anrop, och minst 10 s i verklig tid ([vad en budget mäter](#what-a-budget-measures)) |
| En rå nätverkskroks anrop för ett paket som servern skickar | Tickbudgeten, delad av pluginens anrop för paket som servern skickar i ticken, skild från dess andra anrop ([råa paket](raw-packets.md#budget)) |
| En annan plugins anrop av en av dess [tjänster](services.md#time), eller dess hanterare av en [annan plugins händelse](events.md#a-plugins-own-events) | Tickbudgeten för varje anrop, skild från dess egna anrop i ticken, och inte mer än vad dess anropare har kvar minus 1 ms |
| Ett `"mob_ai"`-[lager](providers.md#wraps) som lagret före det skickar ett anrop vidare till | Det som återstår av pluginens tickbudget, som för dess andra anrop i ticken, och inte mer än vad dess anropare har kvar minus 1 ms. Dess tid debiteras inte anroparen. |
| Varje anrop av en plugin med en [liveinstans](live-instance.md#limits), utom för anropen i de två raderna ovan, världsgenerering, råa paketramar, `on_load` och `on_unload` | 5 s för varje anrop, eller en femtedel av `crash-hang-seconds` eller `max-tick-time` om det är mindre, vid sidan av tickbudgeten. Dubbelt så länge för instansens `start`. |
| `on_load`, `on_unload`, `on_reload` och hanterarna för `"server_started"`, `"server_stopping"` och `"restart_handoff"` | 5 s, eller pluginets `load-budget-ms` |
| Samma anrop för ett plugin med [`hold_tick`](#plugins-that-may-be-slow) | 60 s när servern startar och stoppar, för varje Java-plugin i filen, och högst 5 minuter. Vid en omladdning delar de på 15 s, eller mindre, medan spelare är inne. |

När en plugins anrop i en tick har förbrukat dess tickbudget hoppas dess senare anrop i den ticken över, utan krasch. Meddelanden, uppgifter som körs en gång och resultaten av [asynkrona operationer](async-io.md) går inte förlorade: de [väntar till nästa tick](tasks-and-messages.md#messages).

Serverns tickdeadline är skild från en plugins budget. Den gäller inte ett kommando som ges i konsolen eller över RCON, som körs även i en sen tick. Om den stoppar ett anrop innan pluginen får slut på budget kastar värden anropets väntande effekter. Ett meddelande eller en uppgift som körs en gång får då [ett försök till](tasks-and-messages.md#messages) i nästa tick. Stoppet räknas inte som en krasch och inaktiverar inte pluginen, och uppspelning stoppar anropet vid den inspelade punkten. Loggen namnger pluginen och hanteraren, högst en gång i minuten för var och en. En plugin som behöver längre tid kan begära `hold_tick`. På en server som inte hinner med har plugins ändå den första tiondelen av varje tick, 5 ms vid 20 ticks i sekunden. Deadlinen gäller inte en hanterare av en händelse som den kan avbryta. Den anropas även i en sen tick, men det gör inte en `Observe`-hanterare. Pluginens egen budget räknas fortfarande: när den är slut hoppas hanterarna över, och det de kunde ha avbrutit händer, om inte ett paket från en spelare orsakade det.

Operatören sätter standardvärdena med `plugin-tick-budget-ms` (1 till 1000), `plugin-call-wait-ms` (50 till 10000) och `plugin-worldgen-budget-ms` (1 till 60000) i `calcite.properties`, och en plugins egna i `plugins/capabilities.toml`, där `tick-budget-ms` går upp till 60000, `wait-ms` från 50 till 10000 och `worldgen-budget-ms` och `load-budget-ms` upp till 600000:

```toml
[plugins.notes]
tick-budget-ms = 20
wait-ms = 250
worldgen-budget-ms = 1000
load-budget-ms = 20000
heap-mb = 512
```

För en protokollöversättare sätter `frame-budget-ms` en separat gräns för varje inkommande eller utgående ram och stängningsbeskedet (1 till 60000 ms). En ny installation tillåter 20 ms per översättarram och 10 ms för vanligt tickarbete. Om `frame-budget-ms` saknas gäller fortfarande en uttrycklig `tick-budget-ms` för den här pluginen, följt av en servergräns för tick som inte är standard. Inkommande ramar räknas fortfarande mot den sändande klientens andel. Ett översättarfel kopplar fortfarande från klienten.

### Plugins som kan vara långsamma {#plugins-that-may-be-slow}

Kod skriven för Paper håller upp servern medan den arbetar, och inget stoppar den. Ett plugin som är konverterat från Java begär därför `hold_tick`. Servern väntar då på vart och ett av dess anrop i stället för att stoppa ett efter 10 ms, och tickens tidsgräns stoppar dem inte heller. Ett anrop kan ta hälften av `crash-hang-seconds`, eller av `max-tick-time` om det är lägre: 12,5 sekunder som standard. Ett plugin med `hold_tick` som inte är gjort för Paper har 5 sekunder. En `tick-budget-ms` som du ger pluginet vid namn gäller i stället för detta. Är den under 5 sekunder delar alla pluginets anrop under en tick på den. Alla andra plugins behåller den budget de hade.

När ett sådant plugin håller upp servern i 50 ms eller mer under en tick säger loggen hur länge och i vilken hanterare, högst en gång per 10 sekunder. När ett anrop till ett plugin gjort för Paper har tagit 5 sekunder säger loggen vilket plugin och vilken hanterare servern väntar på. Ett anrop till ett konverterat plugin som tar för lång tid får ett Java-fel, som loggen visar, och pluginet fortsätter. Tar anropet inte slut då heller stoppas pluginet för gott. Alla anrop tillsammans tar slut innan `crash-hang-seconds` startar om servern, så ett som startar sent under en långsam tick har mindre tid. När dessa plugins har hållit upp en tick i sammanlagt en sekund väntar några av deras anrop på nästa: `player_move`, `mob_move`, `vehicle_tick`, `tab_complete`, `tick_start`, `tick_end`, meddelanden och uppgifter som körs en gång. De kommer igen av sig själva eller går inte förlorade. Alla andra anrop startar fortfarande, som på Paper, tills plugins har arbetat och väntat i 15 sekunder under den ticken. Anropen efter det hoppas över, och det som en hanterare kunde ha avbrutit nekas. Loggen säger då vilket anrop som var det första och hur många fler det var, högst en gång i minuten per plugin.

Ett sådant plugin har en minut på sig att läsas in när servern startar, och en minut på sig att spara när den stoppar. En fil med flera Java-plugins har en minut för vart och ett av dem, men högst 5 minuter. Efter 5 sekunder säger loggen vilket plugin servern väntar på, och sedan var 15:e sekund. Laddar du om ett medan spelare är inne står alla stilla. Därför delar `on_unload`, `on_load` och `on_reload` på 15 sekunder, eller tre femtedelar av `crash-hang-seconds` eller `max-tick-time` om det är mindre. Är ingen inne delar de på en minut, eller tre femtedelar av `max-tick-time`. En `load-budget-ms` som du ger pluginet gäller i stället för minuten, men ger inte en omladdning mer än tiden den delar.

Plugins stoppas innan världarna sparas. Om din container eller panel dödar servern en stund efter att den ombetts stoppa, som Docker gör efter `--stop-timeout`, måste du sätta den tiden högre än vad ditt långsammaste plugin behöver. Vid en [hot restart](../hosting.md) måste den nya processens plugins läsas in inom `restart-timeout`, annars kör den gamla servern vidare.

Ett sådant plugin kan också vänta på webben, en databas eller en annan server mitt i ett anrop, med [`async_wait`](async-io.md#the-calls), som Papers huvudtråd gör. Hela servern står stilla under tiden. Den tiden dras inte från pluginets budget. Under en tick kan varje plugin vänta 5 sekunder, och alla plugins tillsammans 15 sekunder med filerna och chunkarna de väntar på, mindre när `crash-hang-seconds` eller `max-tick-time` är under 25 sekunder. Det de har arbetat under ticken utöver dess första sekund dras från de 15. Medan servern startar, före den första ticken, har varje plugin en minut.

Med `require-trusted-plugins=true` krävs att du beviljar `hold_tick`, eller att pluginet är betrott. Utan den läses pluginet ändå in, med de vanliga 10 ms, och konsolen varnar för att det kan sluta fungera.

### Vad en budget mäter {#what-a-budget-measures}

En budget räknar processortiden som pluginens tråd lägger på anropet, värdfunktionerna den anropar inräknade. Tid som tråden väntar på att få köra, som när maskinen är överbelastad eller swappar, räknas inte. Ett anrop som tar mer än fyra gånger sin budget i verklig tid, och minst väntetidsgränsen, är över budget oavsett processortid. Ett anrop som sover eller väntar på ett lås eller I/O kan därför hålla upp ticken upp till väntetidsgränsen, men inte längre. Väntetidsgränsen är en sekund som standard: `plugin-call-wait-ms` (50 till 10000 ms) i `calcite.properties` och `wait-ms` under `[plugins.<id>]` i `plugins/capabilities.toml` ställer in den. Väntetidsgränsen kan vara längre än `crash-hang-seconds` eller `max-tick-time`; omstarten vid hängning stoppar ändå servern först. Pluginer som får hålla upp ticken och live-instanser behåller sin längre gräns på en och en halv gång budgeten. På Linux och Windows räknas inte den tid som maskinen höll tillbaka tråden in i den verkliga tiden, som när alla processorer är upptagna eller en containers CPU-gräns är förbrukad. På Windows räknas den in om tråden också sov eller väntade på något ungefär samtidigt, och på macOS räknas den alltid in, eftersom de inte säger hur länge det var. En översättarram har minst 1 sekund i verklig tid, eftersom varje ram över budget kopplar från en spelare. Tid i [datamappens](data-and-config.md#the-data-folder) anrop räknas inte mot någon av gränserna.

Ett anrop till en lagringsplugin om världen den har får minst 10 sekunder i verklig tid, eftersom det väntar på disken. De första `plugin-fault-window-seconds` sekunderna efter en krasch i pluginen är gränsen fyra gånger budgeten igen, så en plugin som hänger varje gång håller inte upp `save-all flush` länge.

### Hur ett anrop stoppas {#how-a-call-is-stopped}

- **Native.** Kod som byggts med `--plugin` räknar bränsle vid loopars bakåthopp och funktioners ingångar, 1 000 000 för varje millisekund budget, och ett anrop som får slut stoppas där det är. Ett anrop som överskrider sin budget utan att få slut, som ett som lägger sin tid i värden eller sover, stoppas vid nästa värdfunktion det anropar, eller körs till sitt slut om det inte anropar någon, och räknas som ett fel i båda fallen.
- **WebAssembly.** Bränslet räknar instruktioner, 2 000 000 för varje millisekund budget, så en skenande loop stoppas vid samma instruktion på varje maskin. Motorn kontrollerar också tiden varje millisekund och stoppar ett anrop ungefär 1 ms efter att det passerat hela sin budget eller sin gräns i verklig tid (16 ms på Windows). Ett anrop som slutar över det som dess tick hade kvar kraschar när det returnerar. Ett plugin med [`hold_tick`](#plugins-that-may-be-slow) räknar inget bränsle, eftersom räkningen tar mellan en tredjedel och hälften av dess tid. Då är det bara tiden som stoppar det, och dess `sense`-anrop i `mob_ai` körs när det är deras tur, inte i förväg på en arbetare. Det räknar ändå bränsle när servern spelar in sina indata (`record-inputs`) eller spelar upp en logg.

En plugin som består av flera, till exempel ett paket med konverterade plugins, kan med `part_running(name)` säga vilken av dem som körs från den punkten i anropet. Om anropet stoppas eller misslyckas anger loggen och rapporten den delen, och den som tog mest av anropets tid om det är en annan.

En plugin som kontrollerar vilka som får spela, till exempel en som ber spelarna om ett lösenord, säger till om det med `guards_logins(name, on)`. Om den går av, på grund av sina fel eller för att den säger det själv, får loggen och operatörerna veta att ingens inloggning kontrolleras, eller vilken annan plugin som fortfarande gör det. Utan en proxy som vidarebefordrar spelare släpper en server i offlineläge då in vem som helst under vilket namn som helst, och det säger raden också.

## Minne {#memory}

`plugin-heap-mb` i `calcite.properties` (256 MiB som standard, 1 till 1024) eller en plugins egen `heap-mb`, upp till 2048, begränsar dess minne. Så länge `plugin-heap-mb` är 256 har en plugin med `hold_tick` och utan egen `heap-mb` 512. En fil med flera Java-plugins har 256 mer för varje plugin efter den första, upp till 2048. När ett konverterat plugin fortfarande använder fyra femtedelar av sitt minne efter att ha städat säger loggen till.

- **Native.** Varje anrop körs i en egen heap för pluginen som rymmer upp till taket och nollställs när anropet returnerar. Ett anrop som fyller den får panik, vilket är en krasch. Det som en plugin behåller mellan anrop finns i värden, som dess [data och konfiguration](data-and-config.md), och i registreringshandtagen som den sätter i `on_load`. En plugin med behörigheten `live` har också en [liveinstans](live-instance.md), vars minne inte nollställs.
- **WebAssembly.** Taket gäller varje instans linjära minne, som finns kvar mellan anrop och aldrig krymper. Pluginens anrop delar en instans, och en terrängplugin har upp till 16 till för sina världsgenereringssteg. Modulen kan inte växa sitt minne förbi taket: en Calx-plugin får panik, vilket är en krasch.

En native plugin skriven i ett annat språk, som C eller Rust, har ingen av de här gränserna. Dess anrop körs i serverns eget minne: inget bränsle räknas, det finns inget minnestak och det som ett anrop allokerar frigörs inte när det returnerar eller misslyckas. Ett anrop som överskrider sin budget stoppas fortfarande vid nästa värdfunktion det anropar, men lämnar det som det hade öppnat eller låst som det var. Om det inte anropar någon körs det till sitt slut, så en loop som aldrig tar slut håller upp servern tills `crash-hang-seconds` startar om den. Installera en sådan plugin bara om du litar på den som gjort den, eller bygg den för WebAssembly, där gränserna gäller i alla språk.

## Krascher {#faults}

Ett anrop kraschar när:

- det får panik, eller ett WebAssembly-anrop fångas (trap),
- det får slut på bränsle eller överskrider sin budget,
- dess `on_call` returnerar en negativ status, utom en tjänsts eller en hanterares för en annan plugins händelse, vars status går tillbaka till dess anropare.

Alla utom en negativ status skriver `crash-reports/plugin-<time>-<id>.txt`, uppställd som vanillas kraschrapporter.

En krasch kostar pluginen bara det anropet, och nästa anrop körs som vanligt. Efter en panik, en trap eller ett anrop som stoppats över sin budget får en WebAssembly-plugin en ny instans för nästa anrop:

- Det som värden förvarar finns kvar: pluginens poster, uppgifter, hanterare, kommandon, anspråk, tjänster och handtag, och allt som den väntar på, till exempel en fil.
- Det som modulen hade i sitt eget minne mellan anrop är borta. En Calx-plugin har något där bara om den använder `Global` från `std.memory`, som då är tom. I en C- eller Rust-plugin går alla statiska variabler tillbaka till sitt startvärde, och `on_load` körs inte igen för att sätta dem. Det som måste finnas kvar lägger du i en [post](data-and-config.md). Låt kod som behöver ett cachat värde läsa det igen när det saknas. `on_unload` körs också i den nya instansen, så om den sparar statiska variabler måste den först kontrollera att de har lästs in. Annars skriver den över posten med startvärdena.

En plugin som begär [`hold_tick`](#plugins-that-may-be-slow) startas i stället om från början. En som är konverterad från Java har allt den vet i det minnet, så i en ny instans skulle den inte göra något och inte heller rapportera någon krasch. Den anropas inte under resten av ticken. Sedan [laddas den om](reloading.md) från koden som körs, med `on_load` men utan `on_unload`, så det den inte hade sparat går förlorat. Kraschen räknas mot gränsen som alla andra, och en plugin som inte kan startas om stängs av. Det sker inte medan servern spelar in sina indata, och inte heller för en plugin med `reloadable = false`, en som genererar terräng eller en som lägger filer i sitt datapaket. Deras följande anrop kraschar tills du startar om servern eller kraschgränsen stänger av dem.

En plugin som [lagrar världar](../../../../../docs/plugins/STORAGE.md) (på engelska) gör det i en egen instans, skild från pluginens andra anrop. En krasch i ett lagringsanrop stänger den instansen, vare sig den är native eller WebAssembly, och servern öppnar en ny.

En [liveinstans](live-instance.md#faults) som stoppas förlorar sitt minne och börjar om.

När en protokollöversättare kraschar på en ram säger raden i loggen och rapporten också vad den höll på med: paketet, spelaren och storleken på paketets innehåll, till exempel `in play/minecraft:container_set_content to Steve, 214312 bytes`. Ett paket från en äldre klient anges med numret det har i den klientens protokoll.

Efter `plugin-fault-limit` krascher (5 som standard) inom `plugin-fault-window-seconds` (60 som standard) inaktiveras pluginen: den anropas inte längre, dess heap frigörs, och terminalen, loggen och operatörerna i chatten får veta det. Om den hade nekat något för att skydda det står det i loggen att det är öppet nu. `/plugin reload <id>` [startar den igen](reloading.md), lika fräsch som efter en omstart. En plugin med pågående världsgenerering inaktiveras när den har lagt sig. Om pluginen som styr behörigheterna inaktiveras behåller bara operatörer på nivå 4 de tillgängliga pluginbehörigheterna tills den laddas igen eller en annan plugin tar över. Med `plugin-permission-fallback=true` gäller standardvärdet för varje behörighet. Spelare kan då få behörigheter som de tidigare nekats. Samma regel gäller om `permissions` i `plugins/overrides.toml` anger ett giltigt plugin-id men ingen plugin tar hand om behörigheterna. Om det händer vid start skriver Calcite en varning i loggen. Starta om servern när du har rättat valet. Calcite kontrollerar valet vid start och när en plugin tar över, behåller eller lämnar ifrån sig ansvaret vid omladdning.

En protokollöversättare som ger varje anslutning en egen heap (`TRANSLATE_FLAG_CONNECTION_HEAP`) kan få panik eller returnera ett fel i ett anrop för en klient. Då kopplas den klienten från, och kraschen räknas inte mot gränsen. De andra spelarna på en äldre version blir alltså kvar. I varje tidsfönster får bara de 5 första sådana krascherna en rad i loggen och en kraschrapport. Därefter säger en rad hur många fler det var. Ett anrop som överskrider sin budget räknas däremot, eftersom det håller upp servern för alla.

Sätt `plugin-fault-limit=0` för att aldrig inaktivera en plugin för dess krascher, till exempel en översättare som alla spelare på en äldre version är beroende av. För en enda plugin sätter du `fault-limit` (0 till 1000) under `[plugins.<id>]` i `plugins/capabilities.toml`. Den gäller då i stället för serverns gräns.

Med gränsen 0 stoppas ett anrop som kraschar fortfarande, och en klient kopplas fortfarande från när översättaren kraschar på en av dess ramar. I varje tidsfönster får bara de 5 första krascherna en rad i loggen och en kraschrapport. Därefter säger en rad hur många fler det var.

## Karantän {#quarantine}

Isolering kan inte begränsa allt som en betrodd native plugin gör: en krasch i dess `unsafe`-kod, som ett segmenteringsfel, avslutar servern. Varje anrop körs under kontexten `plugin:<id>:<handler>`, så kraschrapporten namnger pluginen, och servern [sätter den i karantän](../hosting.md#the-crash-report-and-the-quarantine). Den laddas inte vid nästa start förrän en operatör tar bort dess post med `quarantine release`, med numret som `quarantine list` ger den.
