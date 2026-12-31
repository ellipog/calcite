---
title: Omstarter, krascher och hosting
description: Hot restart, återhämtning efter krascher, rescue-journalen och hosting.
---

# Hosta Calcite

Calcite är öppen källkod under [MIT-licensen](../../../../LICENSE). Vem som helst får köra eller erbjuda Calcite, även hostingföretag och kontrollpaneler, utan separat licens eller registrering. Behåll `LICENSE` och `NOTICE` med de kopior du distribuerar, som MIT-licensen kräver.

För pluginkatalogen och publiceringswebbplatsen, se [Drift av butiken](../../../store-operations.md) (på engelska).

## Hot restart {#hot-restarts}

En hot restart ersätter den körande servern med en ny process, ett nytt bygge eller samma, och spelarna förblir anslutna. De ser ingen laddningsskärm och får inte sina chunkar skickade igen, om inte falska malmer (`hide-ores-decoys`) är på. Världen stannar ett ögonblick, ungefär lika länge som en lagspik, och sedan fortsätter spelet.

Sätt att starta en:

- `restart` i konsolen, eller `/restart` för en operatör på nivå 4
- `restart into <path>` i konsolen, som startar programmet på den sökvägen i stället för `restart-binary`. RCON kan bara använda det med `restart-into-from-rcon=true`, och spelare kan inte
- `restart transfer`, som skickar spelarna till den nya processen genom överföring i stället, som när de inte kan föras över (nedan)
- SIGUSR2, som i `kill -USR2 <pid>` eller `docker kill --signal USR2 <container>`.

SIGTERM, SIGINT och SIGHUP stoppar fortfarande servern.

Hot restart kräver Linux eller macOS och testas på Linux. På Windows, och när servern spelar in sina indata (`record-inputs`), stoppar `restart` servern och startar den sedan igen ([Omstarter som stoppar servern först](#restarts-that-stop-first)). Spelare som är anslutna genom en plugin som översätter deras protokollversion förblir också anslutna om pluginen kan ta över anslutningen igen. Annars ombeds de ansluta igen.

### Vad som händer {#what-happens}

1. Vid en hot restart på plats startar den gamla servern direkt det nya programmet som sitt barn med `--prewarm`, medan den gamla servern fortsätter att ticka. Barnet ärver den lyssnande socketen, varje inloggad spelares socket, hållarens kanal och en privat kontrollkanal. Innan den startar barnet tar den gamla servern en ögonblicksbild av de filer som barnet läser och som den körande servern kan skriva (`server.properties`, `calcite.properties`, `ops.json`, `whitelist.json`, `banned-players.json`, `banned-ips.json` och `usercache.json`). Barnet öppnar världsmappen utan att ta dess lås, lämnar `server.properties` orörd och håller inne sina loggrader. Det startar så långt som det som inte ändras medan den gamla servern körs (datapaket, register, världsgeneratorer, fakta om block och mobbar, föremålskodekar och loottabeller), säger sedan att det är varmt på kontrollkanalen och väntar. Under tiden sparar den gamla servern de chunkar som ändrats sedan de senast sparades, i upp till 15 sekunder, så att det finns mindre att spara när den fryser. Ett `stop` medan det värms upp avbryter uppvärmningen och stoppar barnet, och ett nytt `restart` väntar.
2. När barnet har sagt att det är varmt och det sparandet är klart fryser den gamla servern. Med `restart-messages` på får spelarna veta det i snabbfältet: ”Startar om … tillbaka om en stund”. Som standard får de inte veta något om en hot restart. Servern slutar ticka och slutar läsa det spelarna skickar, som väntar oläst i systemets buffertar. Det den redan läst men inte hanterat hanteras först, som nästa tick skulle ha gjort, och blocken som ändrats sedan förra ticken skickas. Den slutar också ta emot anslutningar, så nya väntar i systemets kö på den process som fortsätter. Varje spelares öppna skärm stängs, så det som låg på muspekaren eller i tillverkningsrutnätet går tillbaka till inventariet. Anslutningar som fortfarande loggar in eller konfigureras får veta att de ska ansluta igen om en stund.
3. Världen sparas som `stop` sparar den, men ingenting laddas ur: spelare, chunkar, entiteter, intressepunkter, världens data och `level.dat`. Servern väntar tills allt ligger på disken (upp till 30 sekunder), och berättar tiden för klienterna var 10:e sekund under tiden, så att ett långsamt sparande inte gör att de får timeout. Sedan berättar den tiden en gång till. Från och med nu varken skriver eller läser den gamla servern världens filer, inte heller i sin världsgenerering, förrän omstarten misslyckas och den fortsätter, då den läser dem på nytt. Dess rescue-journal tas bort först, som ett rent stopp tar bort den, och den nya processen startar sin egen; en gammal server som fortsätter startar sin journal igen. Den gamla servern släpper sedan världens lås.
4. Innan den lämnar över något till det varma barnet kontrollerar den gamla servern att varje spelare som nu är i världen redan lämnades över till barnet när det började värmas upp, och att ingen av filerna i ögonblicksbilden har ändrats sedan dess. Om en spelare lämnade under uppvärmningen nämner den gamla servern först spelarens socket så att barnet stänger den. Över kontrollkanalen skickar den sedan varje spelares anslutningstillstånd: krypteringstillståndet i båda riktningarna, mitt i strömmen, komprimeringsgränsen, paket som kommit fram men inte lästs, byte som redan skickats till spelarens anslutning men som systemet inte tagit emot än, som barnet skickar först, keep-alive, spelarens entitets-id, de chunkar som spelarens klient har, väntande bekräftelser av teleporteringar och blockändringar, blocket spelaren håller på att bryta, behållar-id:n, chattsessionen och signeringskedjan, chattsignaturerna som spelarens klient behåller, och föremåls nedkylningar.
5. När barnet tar emot överlämningen stänger det socketarna för spelare som lämnat, skriver ut loggraderna det höll inne, skriver `server.properties`, tar världens lås och läser `level.dat` igen som frysningen lämnade den. Om världens aktiverade eller inaktiverade datapaket, aktiverade funktioner eller generatorinställningar har ändrats sedan det började värmas upp säger det varför och stoppar, så att den gamla servern fortsätter. Först då läser det sparad data (spelregler, resultattavla, räder och resten) och spelarna, så att inget som sparades under frysningen läses inaktuellt. Det gör varje spelares chunkar och framsteg redo och säger att det är redo. Om det inte kan fortsätta, till exempel för att hanteringsserverns inställningar är fel eller för att det skulle behöva uppgradera världens filer, säger det varför i stället, innan det skriver till världens filer. Tills det får besked att köra läser eller skriver ingenting till en spelares socket utom den gamla servern.
6. Den gamla servern stoppar RCON, query-lyssnaren och hanteringsservern, så att barnet kan lyssna på deras portar, och ger barnet klartecken. Barnet tar över socketarna och ansluter varje spelare som spelarens klient redan har dem, utan att skicka något de redan har. Klienten får färska kopior av entiteterna runt den, sina boss bars, kommandoträdet och sitt inventarium, och det som ändrats sedan spelaren anslöt (nedan). Det varje spelare skickat läses när chunkarna runt spelaren är inlästa, så att inget spelaren gör hamnar i en chunk som servern inte har än. Med `restart-messages` på ser spelarna ”Tillbaka! (omstarten tog 312 ms)”.
7. Barnet säger att det kör när det har kört i 3 sekunder. Fram till dess väntar den gamla servern, utan att ticka, och fortsätter läsa konsolen och skickar vidare det som skrivs för barnet att köra, även kommandon som skrevs under sparandet. Barnet läser själv konsolen när den gamla servern är borta, så de läser den aldrig båda. En omstart som begärs under de sekunderna väntar tills den gamla servern är borta. Ett stopp stoppar barnet, och den gamla servern släpper taget.

När den förvärmda processen inte kan användas:

- Om det uppvärmande barnet inte säger att det är varmt inom `restart-timeout` sekunder avbryter den gamla servern och dödar det, loggar varför på en rad som börjar med `**** RESTART FAILED` och fortsätter med sina spelare utan att någonsin frysa. Med `restart-messages` på ser spelarna ”Omstarten misslyckades, så servern fortsätter att köras”.
- Om det uppvärmande barnet avslutas i förtid eller säger något annat än varmt (till exempel ett äldre bygge utan `--prewarm`), eller om en spelare ansluter under uppvärmningen (även på ett socketnummer som en spelare som lämnat hade använt), avbryter den gamla servern och dödar det, och kör sedan omstarten utan förvärmning: den fryser, sparar och startar det nya programmet från början efter frysningen.
- Om det nya programmet inte alls kan startas för att värmas upp loggar den gamla servern en varning med systemets orsak och kör omstarten utan förvärmning, som försöker starta det igen efter frysningen.
- Om en spelare ansluter under frysningen, eller någon av filerna i ögonblicksbilden (`server.properties`, `calcite.properties`, `ops.json`, `whitelist.json`, `banned-players.json`, `banned-ips.json` eller `usercache.json`) ändrades under uppvärmningen eller frysningen, avbryter den gamla servern och dödar det varma barnet, startar det nya programmet på nytt och lämnar över den redan frysta servern till det.

Om barnet efter frysningen säger att det inte kan fortsätta, inte säger att det är redo i tid, avslutas först eller inte kan startas (eller om sparandet inte blir klart inom 30 sekunder), dödar den gamla servern det, tar tillbaka världens lås och fortsätter med alla spelare fortfarande anslutna. Konsolen säger varför på en rad som börjar med `**** RESTART FAILED`, och med `restart-messages` på ser spelarna ”Omstarten misslyckades, så servern fortsätter att köras”. I tid betyder inom `restart-timeout` sekunder från att överlämningen skickades efter att sparandet blev klart, och aldrig mer än 27 sekunder efter att klienterna senast fick veta tiden, så att de inte får timeout.

Ett program som laddats upp utan sin körbit får tillbaka den innan omstarten startar det. När systemet ändå inte vill starta det nya programmet anger raden `**** RESTART FAILED` systemets fel och vad du ska göra:

| Fel | Vanlig orsak |
|---|---|
| `EACCES` | Filen saknar en körbit som servern kunde ge den, en mapp på dess sökväg kan inte öppnas av serverns användare, eller dess enhet är monterad med `noexec` |
| `ENOEXEC` | Det är inte ett program som det här systemet kör: ett bygge för ett annat system eller en annan processor, ett skript utan `#!`-rad, eller en uppladdning som inte blev klar |
| `ENOENT` | Filen finns, men något den behöver för att köras finns inte: tolken på ett skripts `#!`-rad, eller laddaren eller C-biblioteket som ett bygge för ett annat system behöver |
| `EPERM` | En säkerhetspolicy som SELinux, AppArmor eller en containers seccomp-profil, eller filens attribut, förbjuder att den körs |
| `ETXTBSY` | Filen är fortfarande öppen för skrivning, som under en uppladdning |

Om barnet avslutas, eller inte säger att det kör inom 60 sekunder, efter att det fått klartecken, tar den gamla servern tillbaka servern: den dödar barnet, tar tillbaka världens lås, lyssnar igen och startar RCON och query-lyssnaren igen. Hanteringsservern förblir av till nästa omstart. Spelarnas anslutningar hade redan gått vidare i barnet, och den gamla servern kan inte fortsätta därifrån, så de stängs och spelarna kan ansluta igen direkt. När supervisorn håller anslutningarna ([Spelare genom en krasch](#players-through-a-crash)) stängs de inte: den håller spelarna som genom en krasch, och den gamla servern konfigurerar dem igen och loggar in dem. Bara anslutningarna för spelare vars protokollversion en plugin översätter stängs. Konsolen säger varför på en rad som börjar med `**** RESTART FAILED after the new process took over`.

När den gamla servern släppt taget avslutas den antingen eller, om den är den process som det som startade Calcite väntar på, blir en hållare (nedan). Den nya processen fortsätter skriva samma `logs/latest.log`. Ett nytt bygge som kraschar efter att det sagt att det kör är en krasch som vilken annan som helst: se [Spelare genom en krasch](#players-through-a-crash).

### Hur lång tid det tar {#how-long-it-takes}

Den nya processen startar medan den gamla servern fortfarande körs, och den gamla fryser först när den nya säger att den är varm ([D2268](../../../decisions.md)). Spelarna väntar alltså på sparandet och överlämningen, inte på att en server ska starta.

Mätt med `src/rig/hot_restart.calx` på release-bygget, på Linux i Docker under WSL 2 med 16 trådar och datorn i övrigt sysslolös: 2 spelare, online, krypterade och komprimerade, i en ny platt värld med renderingsavstånd 4. ”Frysning till överlämning” är från när den gamla servern slutade ticka till när den nya processen hade spelarna, som servern loggar det, medianen av 6 körningar.

| Spelare | Läge | Frysning till överlämning |
| --- | --- | --- |
| 2 | `restart` | 142 ms |
| 2 | SIGUSR2 genom hållaren | 140 ms |
| 2 | en spelare som inte läser | 147 ms |
| 2 | efter att `view-distance`, `simulation-distance` och `difficulty` ändrats, tillämpat i spelet | 143 ms |
| 2 | efter att inställningar ändrats som de redan anslutna spelarna behåller som de var | 146 ms |
| 2 | efter att ett datapaket ändrat registren, båda spelarna konfigurerade igen | 140 ms |
| 2 | till ett annat bygge | 143 ms |

Före D2268 startade den nya processen först efter frysningen, och samma sju tog 386 till 871 ms. Ett långsamt sparande gör fortfarande frysningen så lång som det tar: med sparandet gjort att ta 25 s, mätt före D2268, var frysningen 25,3 s, och klienterna fick veta tiden var 10:e sekund under tiden. En klient ger upp en server som den inte hört något från på 30 sekunder, så väntan på den nya processen räknas från när klienterna senast fick veta tiden, efter sparandet.

Medan den nya processen läser in världen håller den gamla fortfarande sin, så under de sekunderna behöver datorn minne för två servrar. I en container med minnesgräns, lämna plats för båda, annars kan kärnans OOM killer avsluta en av dem. Om den avslutar den nya processen fortsätter den gamla med sina spelare. Om den avslutar den gamla först kopplas dess spelare bort.

### Inställningar för hot restart {#hot-restart-settings}

I calcite.properties:

| Inställning | Standard | Vad den gör |
| --- | --- | --- |
| `hot-restart` | `true` | `false` gör att `restart` skickar spelarna till den nya processen genom överföring i stället |
| `restart-binary` | tom | Programmet som en omstart startar. Det läses igen vid varje omstart. Tom betyder programmet som servern startades som, på samma sökväg |
| `restart-into-from-rcon` | `false` | Låter RCON använda `restart into <path>`, `update` och `upgrade`. Det läses när servern startar |
| `restart-messages` | `false` | Berättar för spelarna i snabbfältet att servern startar om, att den är tillbaka och hur lång tid det tog, och att en omstart misslyckades, med texterna nedan |
| `restart-message-start` | `Restarting… back in a moment` | Visas när servern fryser. Tom visar ingenting |
| `restart-message-back` | `Back! (restart took {ms} ms)` | Visas när den nya processen har spelarna. `{ms}` är hur lång tid omstarten tog. Tom visar ingenting |
| `restart-message-failed` | `Restart failed, the server runs on` | Visas när en omstart misslyckas och servern fortsätter. Tom visar ingenting |
| `restart-message-missing` | `Restart failed: the new build isn't there` | Visas när programmet att starta om till inte finns. Tom visar ingenting |
| `restart-rejoin-message` | `The server is restarting. Join again in a moment.` | Varför en spelare kopplas bort när en omstart inte kan hålla spelaren ansluten och spelaren måste ansluta igen. Den visas alltid; tom betyder standardtexten |
| `restart-timeout` | 15 | Sekunder att vänta på att den nya processen ska bli redo innan spelarna tas tillbaka, från 1 till 25 |

Kommandot `restart`s eget svar, ”Restarting the server”, är återkoppling från kommandot, som `stop`s ”Stopping the server”. Spelaren som körde det ser det där spelregeln `send_command_feedback` tillåter, och andra operatörer ser ”[Name: Restarting the server]” som vanilla visar dem varje operatörs kommando, eller konsolens där `broadcast-console-to-ops` är på.

### Uppgradera {#upgrading}

Lägg det nya bygget på sökvägen som servern startades från, eller där `restart-binary` anger, och kör sedan `restart`. Linux låter dig inte skriva över ett program som körs (”Text file busy”), så kopiera det nya bygget bredvid och byt namn på det till rätt plats: `cp calcite-new /srv/mc/calcite.tmp && mv /srv/mc/calcite.tmp /srv/mc/calcite`. Om den nya filen saknar körbit, som efter en uppladdning över SFTP eller genom en panels filhanterare, ger omstarten dess ägare en. Den körande processen håller den gamla filen öppen, och omstarten startar den nya. En omstart startar själva sökvägen, inte filen som en länk pekade på när servern startade, så att flytta en länk till det nya bygget fungerar också. För att prova ett bygge utan att ersätta något, använd `restart into /path/to/calcite`. Om det inte går att starta fortsätter den gamla servern.

Ett bygge som skulle behöva uppgradera världens filer på disken kan inte ta över medan den gamla servern har dem öppna, så den gamla servern fortsätter och säger det: stoppa servern och starta det nya bygget i stället.

### Det som ändrats sedan spelarna anslöt {#what-changed-since-the-players-joined}

En inställning som ändrats före omstarten, eller ett nytt bygge, kan betyda att den nya processen skulle berätta något annat för klienterna än de fick höra när de anslöt. Den säger vad som ändrats på en rad som börjar med `Changed since the clients joined`, och tillämpar varje ändring på ett av tre sätt. Inget av dem kopplar bort någon.

**I spelet.** Den nya processen skickar de paket som vanilla skickar när samma sak ändras på en körande server:

| Vad som ändrats | Vad spelarna får |
| --- | --- |
| `view-distance`, `force-view-distance` | Den nya radien, sedan de chunkar som ett bredare synfält behöver; ett smalare släpper de bortom det |
| `simulation-distance` | Det nya simuleringsavståndet |
| `difficulty` | Den nya svårighetsgraden |
| `op-permission-level`, operatörer | Sin behörighetsnivå och kommandoträdet |
| Spelreglerna `reduced_debug_info`, `immediate_respawn` och `limited_crafting` | Sin entitetshändelse och sina spelhändelser |
| `motd`, `server-icon.png` | Serverns data |
| `bug-report-link` | Serverns länkar |
| `resource-pack`, `resource-pack-sha1`, `resource-pack-id`, `resource-pack-prompt`, `require-resource-pack` | Det gamla paketet tas bort och det nya erbjuds. Att tacka nej till ett obligatoriskt paket kopplar bort spelaren, som vid inloggning |
| Paketet som görs av pluginernas `assets/`-mappar, `plugin-resource-pack-assets` | Har innehållet ändrats tas det gamla paketet bort och det nya erbjuds. Annars behåller spelarna det de har |
| `max-world-size`, världsgränsen | Världsgränsen |
| `hide-ores`, `hide-ores-decoys`, `hide-ores-raycast`, `hide-ores-extra-blocks` | Sina chunkar igen, de närmaste först, lika mycket data som när de ansluter. Med `hide-ores-decoys` på händer det vid varje hot restart, eftersom varje process lägger ut sina egna falska malmer |
| Taggar, recept och framsteg, från datapaket eller ett nytt bygge | Taggarna, recepten, receptboken och framstegen |
| Kanalerna som pluginer registrerar | Den nya listan |
| Allt annat i spelet | Spelarlistan, tid, väder, spawnpunkt, tickhastighet, hälsa, erfarenhet, effekter, attribut, boss bars, kommandon och inventarium skickas igen |

De här berättar ingenting för klienterna och gäller från den nya processens start: `allow-flight`, `allowed-connection-ids`, `broadcast-console-to-ops`, `broadcast-rcon-to-ops`, `chat-spam-threshold-seconds`, `command-spam-threshold-seconds`, `enable-legacy-status`, `enable-status`, `entity-broadcast-range-percentage`, `function-permission-level`, `hide-online-players`, `key-rotation-period-seconds`, `log-ips`, `max-chained-neighbor-updates`, `max-tick-time`, `pause-when-empty-seconds`, `player-idle-timeout`, `rate-limit`, `region-file-compression`, `spawn-protection`, `status-contact-details`, `sync-chunk-writes`, `text-filtering-config`, `text-filtering-version`; lyssnarna, `enable-query`, `query.port`, `enable-rcon`, `rcon.port`, `rcon.password`, `management-server-*`, `status-heartbeat-interval`; och varje inställning i calcite.properties som de andra tabellerna i det här avsnittet inte nämner. `crash-guard` och `crash-keep-players` läses bara när processen du startade startar, så en omstart ändrar dem inte.

**Behålls för de spelare som redan är anslutna.** Varje anslutning behåller det den fick när den loggade in, och det nya värdet gäller för senare inloggningar:

| Vad som ändrats | För de spelare som redan är anslutna |
| --- | --- |
| `network-compression-threshold` | Var och en behåller den gräns den fick |
| `enforce-secure-profile` | Var och en behåller det dess inloggning sa, och dess chatt kontrolleras efter det |
| `online-mode`, `prevent-proxy-connections`, `velocity-forwarding`, `velocity-secret`, `login-throttle`, `pending-connections-per-address`, `accepts-transfers` | Ingenting: de är förbi sin inloggning |
| `max-players` | Ingen ansluten skickas bort |
| `white-list`, `enforce-whitelist` | Ingen ansluten skickas bort |
| `gamemode`, `force-gamemode` | Ingenting: de gäller när spelare ansluter |
| `enable-code-of-conduct` och dess texter | Ingenting: de gäller när spelare ansluter |
| `server-ip`, `server-port` | De stannar; nya anslutningar går till den nya adressen och porten |
| Serverns nyckelpar, som skapas vid varje start | Var och en behåller krypteringen den satte upp |
| Varumärket, som namnger bygget | Det syns på felsökningsskärmen för spelare som ansluter senare, eller som konfigureras igen |

**Konfigureras igen.** Det som bara konfigurationen och en ny inloggning berättar för en klient. Varje spelare ombeds gå tillbaka till konfigurationen, går igenom den igen på samma anslutning med det som den nya processen berättar för klienterna, och loggar sedan in igen: en laddningsskärm ett ögonblick, ingen frånkoppling, och ingen får höra att spelaren lämnade eller anslöt. Spelarna kommer tillbaka på samma plats, med samma inventarium och på samma fordon, utifrån det som den gamla servern sparade när den frös. Deras öppna skärm stängdes, som vid varje hot restart.

| Vad som ändrats |
| --- |
| `hardcore` |
| Dimensionerna, som ett datapaket som lägger till eller tar bort en |
| Registren, som ett datapaket som ändrar en målningsvariant, ett biom eller en dimensionstyp, eller ett nytt bygge med andra register |
| De aktiverade funktionerna, som ett funktionspaket |
| Blocken, föremålen, entiteterna och annat som pluginer registrerar, som när en plugin läggs till, tas bort eller uppdateras |
| Ett register från ett datapaket som en plugin skickar till klienter med sin mod |
| `level-name`, en annan värld |
| Något som det gamla bygget berättade för klienterna som det här bygget inte känner till |

`level-seed`, `level-type`, `generator-settings`, `generate-structures`, `initial-enabled-packs` och `initial-disabled-packs` används bara när en värld skapas, så de ändrar ingenting för en värld som finns. `use-native-transport` och `enable-jmx-monitoring` gör ingenting i Calcite.

Spelarna skickas bort bara när den nya processen inte alls kan föra över deras anslutningar: klienterna talar ett protokoll som den inte talar (en ny spelversion), den kan inte läsa överlämningens format, `restart transfer` bad om det, en värld som en lagringsplugin håller har fortfarande en återställning som väntar, något av det servern sparade finns kanske inte på disken, världen sparas utan rescue-journalen, servern körs på Windows, eller den spelar in sina indata (`record-inputs`). Konsolen säger vilket på omstartens rader, och spelarna skickas tillbaka genom överföring, eller ombeds ansluta igen där `accepts-transfers` är av (nedan). Ett äldre bygge kan ofta inte läsa det ett nyare lämnar över, så en omstart tillbaka till ett äldre bygge skickar oftast bort spelarna.

### Omstarter som stoppar servern först {#restarts-that-stop-first}

Ibland kan ingen ny process ta över från en server som fortfarande körs. Då stoppar `restart` servern som `stop` gör, och startar den igen när den har släppt sin värld. En uppdatering gör samma sak. Det gäller:

- på Windows
- när servern spelar in sina indata (`record-inputs`)
- när en lagringsplugin har serverns egen värld
- när återställningen av en värld som en plugin har skapat fortfarande väntar
- med `sync-chunk-writes=false`, efter att disken inte kunde ta emot en regionfil
- medan världen sparas utan rescue-journalen, eftersom den inte kunde skrivas

Spelarna skickas tillbaka genom överföring eller ombeds ansluta igen, som i [Omstart genom överföring](#restarting-by-transfer).

Processen du startar finns kvar tills den sista servern har stoppats. En container, en tjänst, en hostingpanel eller en terminal ser därför aldrig att den avslutas, och startar ingen andra server. Om servern ombeds stoppa under tiden, med `stop`, Ctrl+C eller en signal, förblir den stoppad. På Linux och macOS är det supervisorn som startar servern igen, och med `crash-guard=false` tar det nya programmet det gamlas plats med samma process-id.

På Windows kör processen du startar servern som en egen `calcite.exe` och väntar på den, så Aktivitetshanteraren visar två. Den första använder ungefär 5 MB, lämnar konsolen åt servern och avslutas med serverns status, och `--pidFile` får dess process-id. Om du avslutar någon av dem i Aktivitetshanteraren avslutas servern utan att spara. Med `crash-guard=false` finns det bara en process. Då stoppar `restart` servern utan att starta den igen, och en uppdatering startar den nya servern som en egen process.

### Hållaren {#the-holder}

Med `crash-guard` på, vilket är standard på Linux och macOS, är supervisorn (se [Starta igen efter en krasch](#starting-again-after-a-crash)) hållaren från början: den skickar vidare signalerna, tar hand om avslutade processer och avslutas med den sista servern, så inget av det följande behövs.

Med `crash-guard=false` kan den första hot restartens gamla server inte bara avslutas om något väntar på dess process: PID 1 i en container, en systemd-tjänst eller ett skal som kör den i en terminal. Därför ersätter den sig själv med en liten process under samma PID, som:

- skickar vidare SIGTERM, SIGINT, SIGHUP och SIGUSR2 till den nuvarande servern, så att `docker stop`, `systemctl stop` och Ctrl+C stoppar den som förut, och SIGUSR2 startar om den
- skickar vidare en stoppsignal som kommer medan en omstart lämnar över, också: en som den gamla servern fick först går till den nya med överlämningen, och en som kommer när hållaren tar dess plats väntar på den
- tar hand om processer som avslutas, som PID 1 måste
- avslutas när den sista servern gör det, med den status som servern avslutades med.

Den använder ungefär 6 MB, öppnar ingen logg och skriver ingenting. Senare omstarter återanvänder den, så det finns aldrig mer än en. Om hållaren dödas ser servern att dess kanal stängs och stoppar rent.

### Docker {#docker}

Inget extra behövs för en container där Calcite är PID 1, med `restart: unless-stopped`:

- hållaren håller PID 1 vid liv genom omstarter, och `docker stop` når servern genom den
- en omstart skriver inget som en vanlig start inte skriver, och inget utanför serverns mapp, så ett skrivskyddat rotfilsystem fungerar
- med bygget på en volym, till exempel `restart-binary=/data/calcite`, kopiera det nya bygget dit och kör `docker kill --signal USR2 calcite`
- ge `docker stop` tid att spara, som förut: `--stop-timeout 60`.

### Säkerhet {#security}

Kontrollkanalen är ett socketpar, inte en fil eller en namngiven socket, så ingen annan process kan ansluta till den. Överlämningen, inklusive anslutningsnycklar, rör aldrig disken, och ingen nyckel, inget chiffertillstånd och ingen chattnyckel loggas någonsin. Klienternas socketar är bara öppna i den gamla servern och den nya processen. Hållaren behåller bara sin egen kanal. `restart into` kör programmet på den sökvägen som serverns användare, vilket är därför bara konsolen kan använda det, och RCON bara med `restart-into-from-rcon=true`. Sökvägar görs absoluta utifrån serverns mapp innan de kontrolleras, så filen som kontrolleras är den som startas.

### Det som en hot restart inte för över {#what-a-hot-restart-doesnt-carry-over}

- Öppna behållare stängs, som vid varje frånkoppling. Deras innehåll sparas.
- Saker som vanilla inte sparar nollställs som vid ett stopp och en start: ett föremål som används, som en båge som spänns eller mat som äts, `/tick freeze`. Klienterna får veta den nya processens tickhastighet och att den inte är fryst.
- Andra entiteter än spelarna får nya id:n, eftersom världen läses in på nytt, så klienterna får dem skickade igen. De kan hoppa tillbaka till sin exakta position.
- Anslutningar som fortfarande loggar in eller konfigureras ombeds ansluta igen.
- En spelare som är ansluten genom en plugin som översätter protokollversionen ser världen laddas igen ett ögonblick. Det pluginen visste om anslutningen finns i den gamla processen, så den nya skickar klienten genom konfigurationen igen och släpper in spelaren där hen var. Spelaren loggar in igen, så en ändring av `unsigned-chat-for-older-versions` gäller direkt.
- Det kräver en plugin som kan börja mitt i en anslutning. Med en som inte kan det ombeds spelarna ansluta igen. De lämnar när servern fryser, sparade som vid varje frånkoppling, och om omstarten sedan misslyckas måste de ändå ansluta igen.

## Omstart genom överföring {#restarting-by-transfer}

När en omstart inte kan lämna över spelarnas anslutningar till den nya processen skickar Calcite varje spelare tillbaka till servern med vanillas överföringspaket (transfer) i stället för att koppla bort dem. Det händer när en hot restarts nya bygge inte kan läsa det gamlas tillstånd eller tala klienternas protokoll, med `restart transfer`, på Windows, och under inspelning av indata. Allt annat som ändrats tillämpas på de spelare som förs över (ovan). En ny process som misslyckas eller inte kan starta leder inte till en överföring: den gamla servern tar tillbaka sina spelare och fortsätter. Vid en hot restart skickar den gamla servern vidare sina spelare först när den nya processen har kört i 3 sekunder; om den misslyckas innan dess har den gamla servern dem fortfarande. Spelarna ser skärmen ”Ansluter till servern” ett ögonblick och kommer tillbaka där de var. De ser inte ”anslöt till spelet” eller ”lämnade spelet”, och det gör ingen annan heller.

Vad som händer:

1. Varje spelares öppna skärm stängs som om spelaren hade stängt den, så det som låg på muspekaren eller i tillverkningsrutnätet går tillbaka till inventariet. Sovande spelare väcks.
2. Världen sparas: av hot restarten innan den startar den nya processen, eller av själva omstarten när det inte finns någon ny process.
3. Varje spelare i världen, eller som fortfarande konfigureras, får en kaka `calcite:restart` och sedan en överföring till den värd och port spelaren anslöt till, eller till `restart-transfer-address` om den är satt. Servern håller varje anslutning öppen tills klienten har läst överföringen och stängt den, i upp till 5 sekunder, och läser och kastar det klienten skickar under tiden. En anslutning som stängs med oläst indata skulle återställas, vilket kan göra att överföringen försvinner innan klienten läser den.
4. Spelarna ansluter igen och autentiseras som vanligt. Inloggningen ber sedan om kakan. Med en giltig kaka ansluter spelaren tyst, på samma plats och med samma blickriktning, tillbaka på det spelaren red på.

Vad det kräver:

- `accepts-transfers=true` i server.properties. Om den är av skulle servern avvisa spelare som kommer tillbaka genom överföring, så varje spelare ombeds ansluta igen i stället, med texten i `restart-rejoin-message`.
- Något måste redan ta emot anslutningar på den adressen när överföringen skickas. En vanilla-klient ansluter en gång, direkt, och visar ”Det gick inte att ansluta till servern” om inget svarar. En hot restarts nya process håller redan den lyssnande socketen då. En omstart som [stoppar servern först](#restarts-that-stop-first) överför bara spelare när `restart-transfer-address` anger en server som svarar. Annars får de meddelandet ovan.

Vem som får meddelandet i stället för en överföring:

- spelare som fortfarande loggar in, eftersom inloggningsprotokollet inte har något överföringspaket
- spelare med en äldre version än 1.20.5, anslutna genom en plugin som översätter den, eftersom de versionerna inte har något överföringspaket
- spelare som är anslutna genom en plugin som översätter deras protokollversion och inte kan ta över anslutningen igen, när en ny process tar över, eftersom de lämnar när servern fryser, innan någon överföring skickas
- alla, när `accepts-transfers` är av
- alla, bakom en Velocity-proxy (`velocity-forwarding=true`), eftersom en överföring skulle ta dem förbi proxyn.

### restart-transfer-address {#restart-transfer-address}

`restart-transfer-address` i calcite.properties är dit spelarna skickas i stället för adressen de anslöt till, som `host` eller `host:port`. Porten är 25565 som standard, och en IPv6-adress skrivs inom hakparenteser: `[2001:db8::1]:25565`. Ställ in den när spelarna ska till en annan server medan den här startar om, till exempel en lobby, eller när adressen som spelarna skriver inte är en som servern kan skicka dem tillbaka till. Innan den skickar någon dit slutar en omstart som [stoppar servern först](#restarts-that-stop-first) att lyssna och kontrollerar sedan att adressen tar emot en anslutning, så att en adress som pekar tillbaka på den här servern misslyckas med kontrollen i stället för att svara för en server som håller på att stoppas. Servern startar igen här oavsett om spelarna skickades dit. Använd `stop` för att flytta en server för gott.

Servern på den adressen behöver samma `calcite-restart.secret` för att släppa in spelarna tyst. Utan den ansluter de som vem som helst. Håll de två datorernas klockor inom några sekunder från varandra.

### Kakan och hemligheten {#the-cookie-and-the-secret}

Kakan innehåller en token med:

- spelarens UUID
- när den skapades, och när den går ut (60 sekunder senare)
- en slumpmässig nonce
- var spelaren var: dimension, position, blickriktning och UUID för det spelaren satt på.

Den signeras med HMAC-SHA256 under en hemlighet på 32 byte i `calcite-restart.secret` i serverns mapp. Filen skapas första gången en omstart behöver den, läsbar bara för serverns användare (läge 0600), och behålls sedan. Calcite använder inte en hemlighetsfil som andra användare kan läsa. Den säger det i loggen, och om du tar bort filen skapar nästa omstart en ny. Varken hemligheten eller en token skrivs någonsin till loggen. Med `record-inputs` på innehåller inspelningen av indata de token som skickats, som den redan innehåller serverns privata nyckel, så håll den lika privat som hemligheten.

En inloggning ber om kakan bara när spelaren kom genom överföring och servern har en hemlighet. En kaka avvisas om:

- dess signatur inte stämmer
- den har gått ut, eller säger att den skapades mer än 5 sekunder i framtiden
- den skapades för en annan spelare
- den har använts förut (varje token fungerar en gång, och en hot restart för över de använda)
- den inte alls är en token.

När en kaka avvisas säger loggen varför och spelaren ansluter som vem som helst. Kakan ersätter aldrig autentiseringen: i onlineläge kontrolleras varje spelare fortfarande mot Mojangs sessionsserver, och kakans UUID måste stämma med den autentiserade profilen. Den avgör bara om anslutningen är tyst, och var en spelare vars sparade data saknar plats hamnar. Spelarens inventarium och allt annat kommer från spelarens sparade data.

## Pluginer vid uppgraderingar och återställningar {#plugins-across-upgrades-and-rollbacks}

Om en uppdatering eller återställning av den körbara filen avbröts, ersätt inte den körbara filen för hand med ett äldre bygge. Det kanske inte förstår bytesjournalen och kan vägra starta. Låt ett bygge som förstår journalen slutföra återhämtningen innan du nedgraderar; ta inte bort journalen, eftersom den körbara filen och Wasmtime-biblioteket kanske inte passar ihop.

`upgrade` kopierar `plugins/` och `plugins-data/` till `backups/pre-upgrade-<from>-<timestamp>-plugins/` efter säkerhetskopian av världen och innan den ändrar programmet. Där pluginer körs som WASM har den nya versionen redan laddats ner då, för att kontrollera dem mot dess Wasmtime-bibliotek. Varje fil läses tillbaka och kontrolleras mot sin SHA-256 när den skrivits, och `plugin-set.txt` i mappen listar varje fil med dess SHA-256 och storlek. Kopian tas medan servern körs, som säkerhetskopian av världen. Varje plugins egen databas, `plugins/<id>/plugin.sqlite`, och varje SQLite-databas som en plugin har öppen i sin datamapp kopieras hela, med allt som pluginen hade sparat dittills. Andra filer som en plugin skriver just då kan fångas halvvägs. Om kopieringen misslyckas stoppar uppgraderingen och ingenting som används har ändrats.

Ingenting lägger tillbaka en uppgraderings säkerhetskopior åt dig. För att gå tillbaka, stoppa servern och lägg tillbaka säkerhetskopian av världen och säkerhetskopian av pluginerna för hand, tillsammans, som en enhet: världsmappen från `backups/pre-upgrade-<from>-<timestamp>/`, och `plugins` och `plugins-data` från `backups/pre-upgrade-<from>-<timestamp>-plugins/` i stället för `plugins/` och `plugins-data/` (flytta de nuvarande någon annanstans först). Att lägga tillbaka den ena utan den andra lämnar plugindata som inte stämmer med världen. `upgrade` anger båda mapparna när den sparar dem.

Varje installation, uppdatering och borttagning med `plugin` (se [Installera pluginer](guide/installing-plugins.md)) och varje pluginuppdatering med `update --plugins` lämnar en återställningspunkt i `backups/`, i stället för den förra. `plugin rollback confirm`, och `update rollback` om Calcite inte har uppdaterats separat sedan dess, lägger tillbaka `plugins/` och `plugins-data/` som en enhet vid omstarten, innan någon plugin läses in. Den kontrollerar först säkerhetskopian mot `plugin-set.txt` och avvisar en skadad. Vid omstarten kopierar den det som finns där nu till `backups/plugins-replaced-<time>/`, kontrollerar kopian och byter sedan in båda mapparna. Om den gamla processen fortfarande håller en fil i någon av mapparna väntar den upp till 20 sekunder på att den ska släppa. Om en start stoppar med en mapp undanflyttad för det anger loggen var den är, och ingen plugin läses in förrän den är tillbaka. En återställning skriver aldrig över en äldre mapp `plugins-replaced`. Pluginernas tillstånd från den gamla processen förs inte över till den nya. Om något misslyckas innan båda mapparna är på plats lägger den tillbaka det den flyttat, loggar varför, och servern startar med de pluginer den hade. Om den då inte kan ta bort sin post om återställningen läses ingen plugin in vid den starten, och nästa fullständiga start försöker igen. Om den inte kan lägga tillbaka dem loggar den var kopian är, ingen plugin läses in vid den starten eller efter en hot restart förrän en fullständig start, och nästa fullständiga start slutför eller ångrar den. Bygget som startar efter återställningen måste vara ett med den här återställningen; ett äldre lämnar den till nästa start av ett bygge som har den.

Med en pluginåterställning markerad är omstarten en fullständig omstart på alla system: spelarna kopplas bort och servern startar igen. Under en hot restart skulle den gamla processen kunna ta tillbaka servern och fortsätta med mapparna utbytta under sig, så en hot restart som startar före den fullständiga låter återställningen vänta och säger det. En pluginändring registrerar sin återställningspunkt innan den ändrar någon pluginfil, så om servern dödas mitt i en ändring går `plugin rollback` ändå tillbaka till uppsättningen från före den. Uppgraderingens säkerhetskopia ovan läggs tillbaka för hand.

Plugindata som skrivits efter säkerhetskopian slås inte ihop med den återställda uppsättningen: den stannar i mappen `plugins-replaced`. För att få tillbaka en del av den, stoppa servern, kopiera filerna du behöver från `backups/plugins-replaced-<time>/plugins-data/<plugin>/` till `plugins-data/<plugin>/` och starta servern. Kopiera bara filer som den återställda versionen av pluginen kan läsa, eftersom en plugin kan spara sin data på olika sätt från en version till nästa.

## Efter en krasch {#after-a-crash}

### Vad en krasch kostar en spelare {#what-a-crash-costs-a-player}

Med inställningarna som de levereras, på Linux eller macOS, gäller följande för en spelare som är i världen när servern kraschar:

1. Spelaren ser spelets skärm ”Reconfiguring”. Anslutningen förblir öppen, eftersom [supervisorn](#the-supervisor-holds-the-connections) håller den, och chatten behålls.
2. Spelaren är tillbaka i världen ungefär en sekund senare, där servern hade spelaren ett ögonblick före kraschen.
3. Spelaren har förlorat högst ungefär en kvarts sekund av det spelaren gjorde, och inget föremål kommer tillbaka två gånger eller försvinner.

Ingen behöver ansluta igen, starta servern igen eller reparera världen. Kraschrapporten ligger i `crash-reports/`, och det som kraschade servern hålls borta från världen tills en operatör släpper tillbaka det.

Det tar längre tid när spelare nyss har varit över mycket nytt land, eftersom varje chunk i journalen först skrivs in i världen och kontrolleras. Spelarna är anslutna och ser ”Reconfiguring” så länge. I ett test tog det 18 till 27 sekunder att återställa 26 592 chunkar och 45 598 entitetschunkar. I ett annat tog 25 355 chunkar och 50 128 entitetschunkar 19 till 37 sekunder. Båda kördes på fyra kärnor i en Core i9-13900K med btrfs. När det finns 500 eller fler att återställa säger konsolen hur många de är och därefter ungefär var 5:e sekund hur långt den har kommit. Låt den bli klar: om den dödas gör nästa start om det.

Mätt med `src/rig/crash_guard.calx --shipped`: tre spelare som placerar block, går, fyller en kista, döper om ett husdjur och släpper föremål, konsolen som sätter en poäng och tiden, och servern kraschad efter 22 till 31 sekunder, 10 gånger på varje sätt. Den sista kolumnen är en kill -9 med supervisorn och journalen av, som sparar som vanilla, 20 körningar med det senaste sparandet 20 till 35 sekunder före dödandet. Vanilla sparar automatiskt var 5:e minut, så den kan förlora upp till så mycket. Median / värsta, i sekunder:

| | Panik på servertråden | Panik i en mobbs tick | kill -9 av servern | kill -9, som vanilla |
| --- | --- | --- | --- | --- |
| Tillbaka i spelet | 0,93 / 1,54 | 1,02 / 1,76 | 0,64 / 0,93 | Frånkopplad |
| Servern igång igen | 0,55 / 0,95 | 0,63 / 1,12 | 0,26 / 0,45 | När något startar den |
| Längst utan paket | 0,41 / 0,61 | 0,55 / 0,81 | 0,45 / 0,75 | |
| **Återställt** | | | | |
| Placerade block | 0,0 / 0,2 | 0,1 / 0,2 | 0,0 / 0,1 | 7,5 / 9,4 |
| En kista som en spelare fyller | 0,0 / 0,2 | 0,0 / 0,2 | 0,0 / 0,0 | 6,5 / 9,7 |
| En spelares plats | 0,1 / 0,2 | 0,2 / 0,2 | 0,2 / 0,3 | 28,2 / 34,6 |
| En spelares inventarium | 0,0 / 0,2 | 0,0 / 0,2 | 0,0 / 0,0 | 27,7 / 34,2 |
| Ett husdjurs namn | 0,0 / 0,0 | 0,0 / 0,1 | 0,0 / 0,0 | 27,5 / 34,0 |
| Släppta föremål | 0,0 / 0,0 | 0,0 / 0,0 | 0,0 / 0,0 | 27,3 / 33,8 |
| En poäng | 0,0 / 0,0 | 0,0 / 0,0 | 0,0 / 0,1 | 28,1 / 34,6 |
| Tiden | 0,0 / 0,0 | 0,0 / 0,0 | 0,0 / 0,0 | 25,7 / 32,2 |
| Duplicerade eller förlorade föremål | Inga | Inga | Inga | 15 till 25 av 36 duplicerade |

En återställning räknas från när spelaren såg handlingen ta effekt (blocket dyka upp, kistplatsen fyllas, husdjurets namn ändras, konsolen svara) till kraschen. En handling som fortfarande var på väg till servern när den kraschade syntes aldrig, så den räknas inte. I varje körning förblev alla tre spelarna anslutna, `calcite --check-world` hittade inget fel och en kraschrapport skrevs. I mobbens körningar tog journalen tillbaka mobben och den nya servern tog bort den när den lästes in.

Vad varje del gör, och hur du stänger av den, i calcite.properties:

| Del | Vad den gör | Avstängd |
| --- | --- | --- |
| [Supervisor](#starting-again-after-a-crash) | Startar servern igen efter en krasch, och skriver rapporten för ett dödande eller ett häng | `crash-guard=false`: en krasch avslutar processen, som vanillas gör, och delarna nedan som behöver den försvinner också |
| [Hålla spelarna](#players-through-a-crash) | Behåller varje spelares anslutning genom kraschen | `crash-keep-players=false`: alla kopplas bort och ansluter igen när servern är tillbaka |
| [Rescue-journal](#the-rescue-journal) | Behåller den sista kvarts sekunden av spelet | `rescue-journal=false`: en krasch förlorar det som vanillas gör |
| [Hängskydd](#hangs) | Dödar en server som slutat ticka och startar den igen | `crash-hang-seconds=0` |
| [Skydd mot kraschloopar](#crash-loops) | Lämnar servern stoppad efter 3 krascher på 10 minuter | Kan inte stängas av. `crash-loop-limit=100` kommer närmast |
| [Karantän](#the-crash-report-and-the-quarantine) | Håller det som kraschade servern borta från världen | Ingen inställning. `quarantine release <id>` släpper tillbaka en sak |
| Meddelanden | Berättar för hållna spelare att de hålls och varför de är tillbaka | Av som standard. `crash-messages=true` slår på dem |

Till skillnad från vanilla:

| | Vanilla | Calcite |
| --- | --- | --- |
| Efter en krasch | Processen avslutas. Något annat måste starta den igen | Supervisorn startar den igen, på ungefär en sekund |
| Spelare | Frånkopplade. De ansluter igen när servern är tillbaka | Hållna, och tillbaka i spelet på ungefär en sekund |
| Förlorat vid kill -9 eller OOM killer | Block ungefär 10 sekunder, allt annat sedan senaste automatiska sparandet, upp till 5 minuter | Ungefär en kvarts sekund |
| Förlorat vid ett undantag på servertråden | Ingenting: den sparar världen efter undantaget, i det tillstånd undantaget lämnade den | Ungefär en kvarts sekund. Ingenting sparas från den värld som den kraschade tråden höll på att ändra |
| Föremål som flyttats till en kista före en kill -9 | Kommer tillbaka på båda ställena | Där de var, en gång |
| Det som kraschade den | Läses in igen vid nästa start och kraschar den ofta igen | I karantän |

### Rescue-journalen {#the-rescue-journal}

Calcite har en rescue-journal, så att en krasch förlorar en bråkdel av en sekund av spelet i stället för allt sedan det senaste automatiska sparandet, och föremål kommer aldrig tillbaka på två ställen eller på inget. Det här är en avsiktlig förbättring jämfört med vanilla.

Varje kvarts sekund, i slutet av en tick, skriver servern det som ändrats till `rescue/<level-name>/` i serverns mapp, bredvid världen i stället för inuti den. Där `level-name` är en sökväg, slutar med en `.` eller ett mellanslag, eller innehåller ett tecken som Windows inte tillåter i ett namn, som `:`, är mappen i stället `rescue-paths/<SHA-256 of level-name>/`. Läs `rescue/<level-name>/` nedan som den mappen för en sådan värld. Allt som skrivs är som just den ticken lämnade det:

- spelare: plats, inventarium, enderkista, XP, effekter och det de rider på, med deras framsteg och statistik var 30:e sekund
- `level.dat`, och den sparade data som ändrats: poäng, kartor, kommandolagring, räder, gränsen, tiden och resten
- varje chunk som ändrats under spelet: block som placerats eller brutits, kistor och andra blockentiteter som ändrats
- entiteterna runt varje spelare, de som flyttat från en chunk till en annan, och varje inläst entitet var 10:e sekund.

Varje skrivning är en omgång med en kontrollsumma, synkad till disken. Eftersom en spelare och kistan eller de släppta föremål som spelaren lämnat föremål till ligger i samma omgång, tar en krasch tillbaka dem tillsammans. På en hårt belastad server eller en långsam disk kan en skrivning komma några sekunder senare, eftersom den väntar tills allt den behöver kan gå i en och samma omgång. Varje vanligt sparande av en spelare eller världens data går in i journalen innan det når sin fil, och varje dimensions sparande av entiteter loggas först till en egen journal, så journalen är aldrig äldre än världen. Själva världsmappen skrivs exakt som vanilla skriver den. Ett rent stopp tar bort journalen, och det gör också en hot restart när dess sparande ligger på disken. Om något inte kunde sparas behåller stoppet journalen och säger till i loggen, och nästa start återställer från den. Med `sync-chunk-writes=false` ligger en chunk kvar i journalen tills regionfilen den sparades i är på disken. Om disken inte kan ta emot filen säger loggen till, och journalen ligger kvar. En hot restart som upptäcker det först när servern är fryst misslyckas. Annars gäller att en omstart [stoppar servern först](#restarts-that-stop-first), och när den startar läggs det som finns i journalen tillbaka. Kontrollera disken innan du startar om.

Nästa start, innan världen läses, lägger tillbaka journalen i världen om varje omgång i den går att läsa felfritt: kontrollsummorna, varje fil och chunk som går att tolka, varje spelares fil som är spelarens egen, varje chunk som ligger där den säger, den här serverns dataversion, och att världens `level.dat` är en som journalen har sett, så att en värld som återställts från en säkerhetskopia inte skrivs över. En sista omgång som kraschen klippte av utelämnas. Om en fil inte går att läsa eller skriva, som när disken är full, ett annat program har den öppen i Windows eller servern saknar behörighet, lägger servern tillbaka det den hade ändrat och försöker igen i fem sekunder. Om ett annat program har filen öppen i Windows försöker den i en minut, och loggen säger genast vilken fil den väntar på: det räcker att stänga det programmet. Sedan stannar den, och journalen ligger kvar. Loggen säger vilken fil det gäller och varför, och ungefär hur många MB som saknas om disken är full. Du har två val. Frigör utrymme, eller åtgärda det som är i vägen, och starta servern igen: allt kommer tillbaka. Eller, om loggen säger att världen är som den senast sparades, flytta `rescue/<level-name>/` någon annanstans och starta utan journalen: det som hänt sedan den senaste fullständiga sparningen går då förlorat. En fil med ett namn som är för långt för disken kunde aldrig sparas i världen heller, så den utelämnas och nämns i loggen, och allt annat kommer tillbaka. Detsamma gäller en chunk med mer än 128 MiB data, för servern kan inte läsa en så stor chunk: den läggs tillbaka som en äldre post i journalen har den, eller blir som den senast sparades om det inte finns någon sådan post eller sparningen är nyare. Entiteter kommer alltid tillbaka från posten, för det som sparats av dem säger inte när det sparades. Loggen säger vilket det blev. Om `level.dat` aldrig går att läsa igen lägger du en äldre kopia på dess plats, till exempel från en säkerhetskopia. Journalen är oftast nyare än kopian. Då flyttas den undan enligt nedan, och det som hänt sedan den senaste sparningen går förlorat. Om något är fel med själva journalen, eller något inte går att läsa tillbaka som det skrevs, och ingen tidigare start hade börjat använda journalen (nedan), flyttas hela journalen till `rescue/<level-name>/refused-<time>/`, ett fel loggas, och servern startar från världen som den senast sparades. Det som redan hade ändrats läggs först tillbaka. Går något inte att lägga tillbaka, som när disken är full, eller om starten avbryts halvvägs, som av en ny krasch, ligger journalen kvar och nästa start fortsätter med den. Servern startar inte förrän hela journalen har använts, så om disken är full: frigör plats och starta servern igen. Låt rescue-mappen ligga i så fall: utan den kan världen vara ofullständig. Om världsmappen är tom flyttas journalen också till `refused-<time>/` och servern skapar en ny värld. Om mappens disk bara inte var monterad finns den gamla världen kvar på den. Stoppa servern och montera disken. Om det ligger `.bin`-filer direkt i `rescue/<level-name>/` hör de till den nya världen: flytta dem någon annanstans först. Flytta sedan tillbaka filerna i `refused-<time>/` till `rescue/<level-name>/` och starta servern igen. Filer och regionfiler som journalen ersätter kopieras först till `replaced/` i `rescue/<level-name>/recovering-<id>/`, som blir `rescue/<level-name>/applied-<time>/` när återställningen är klar, och de 3 senast använda journalerna behålls. Chunkar kommer tillbaka utan sitt ljus, som räknas ut igen när de läses in. Loggen säger vad som kom tillbaka:

```
Återställde med rescue-journalen efter att servern inte stoppades ordentligt: 3 spelare, level.dat, 7 filer med sparad data, 3 filer med framsteg och statistik, 9 chunkar och 105 entitetschunkar, som de var vid tick 800. Det de ersatte finns i ./rescue/world/applied-2026-12-05_16-19-52/replaced
```

En chunk som sparats efter den sista omgången återställs till den omgången, så att den stämmer med spelarna. När [supervisorn](#starting-again-after-a-crash) startar servern igen anger raden kraschrapporten.

Där en plugin håller världens chunkar eller entiteter i en egen lagring skrivs journalen tillbaka genom den lagringen i steg som en senare start kan slutföra. Före den första ändringen skriver servern `rescue/<level-name>/recovering-<id>/attempt.bin`, som anger nivån, världen, om varje regionmapp går genom pluginens lagring, och varje journal som används med dess storlek och SHA-256, och det varje ändring ersätter kopieras först till `replaced/` bredvid. Om lagringen inte kan öppnas, eller en skrivning, en tömning eller en tillbakaläsning misslyckas, läggs ingenting tillbaka: journalen och kopiorna stannar, loggen säger att journalen inte kunde användas fullt ut och varför, och servern startar inte, med avsikt, så att världen aldrig spelas halvvägs mellan sitt senaste sparande och journalens. Kontrollera att pluginen är installerad och läses in och att dess lagring går att nå, och starta sedan servern igen: nästa start använder journalen igen. Den fortsätter bara genom samma lagring, så en start utan den pluginen ändrar ingenting och startar inte heller. En chunk- eller entitetspost som lagringen inte kan läsa skrivs över med journalens, som en som går att läsa, utan att någon kopia behålls, och loggen anger den. När allt går att läsa tillbaka blir `recovering-<id>/` till `applied-<time>/`.

Redigera inte posterna i en sådan lagring medan servern körs, eller efter att den stoppat och lämnat kvar en journal. Om något annat än servern ändrar en post, som när någon redigerar den för hand i en databas, skriver servern inte över den. Serverns egna ändringar av posten ligger kvar i journalen, loggen anger världen och posten, och servern kan inte starta igen så länge de finns där. Loggen från en start som avbryts av detta anger också posten. Det finns två lösningar. För att spara serverns ändringar återställer du posten som den var, även dess revision. En server som körs försöker igen inom ungefär 30 sekunder, och en som är stoppad när den startar. För att behålla den andra ändringen stoppar du servern och flyttar `rescue/<level-name>/` till en annan plats. Efter ett vanligt stopp förlorar du då bara det som lagringen inte hade tagit emot. Efter en krasch förlorar du allt sedan det senaste sparandet.

Om en sådan lagring går att nå men vägrar spara en post vid varje start, startar servern inte, och ingenting går förlorat. Loggen anger posten, varför den inte tas emot och en fil. Få pluginen att ta emot posten om du kan, och starta servern igen. Om det inte går skapar du en tom fil `leave-out-refused` i `rescue/<level-name>/` och startar servern. Då fortsätter den utan de poster som pluginen vägrar ta emot, använder allt annat och nämner varje utelämnad post i loggen. Det som journalen har av dem sparas i `rescue/<level-name>/left-out-<time>/`, men ingenting lägger tillbaka det senare. I världen blir chunken, entiteterna eller intressepunkterna i en sådan post kvar som lagringen senast hade dem, så nyare ändringar saknas. Om lagringen aldrig har haft dem börjar de om från början: chunken genereras igen, utan något av det som byggts i den. En chunk kan då vara äldre än spelarna och entiteterna runt den, och föremål kan finnas dubbelt eller vara borta. Filen gäller för en start: servern tar bort den när återställningen är klar, också om ingenting utelämnades. Servern startar fortfarande inte, utelämnar ingenting och behåller filen om pluginen vägrar ta emot fler än 64 poster, kraschar eller inte svarar, om något annat har ändrat en sådan post, eller om mappen `left-out-<time>/` inte går att skriva.

Om en start före den här började använda journalen, så att den kan ha ändrat världen, och journalen inte kan användas nu, eftersom en av dess journaler är borta eller ändrad, världens `level.dat` inte är en som journalen har sett, eller serverns dataversion har ändrats, flyttas eller läggs ingenting undan heller, och loggen säger vad som är fel. För att starta servern, lägg tillbaka journalerna som den starten använde, oförändrade, eller återställ världsmappen, pluginens lagring och `rescue/<level-name>/` tillsammans från en och samma säkerhetskopia. Låt `recovering-<id>/` ligga kvar där den är: det är så nästa start vet att världen kan vara halvvägs mot journalens. Bara om säkerhetskopian saknar `rescue/<level-name>/`, och du återställer hela världen och pluginens lagring från den, ska du flytta undan den mappen. Då är inget i världen halvvägs.

Vilken journal som helst i en uppsättning kan innehålla någon chunks nyaste post, så journalerna släpps tillsammans. Innan den flyttar den första skriver servern `rescue/<level-name>/retiring.bin`, som anger varje journal med dess storlek och SHA-256 och vart de ska, och den tar bort filen när den sista är flyttad. En start som hittar den slutför flytten av de journalerna före allt annat och loggar att den gjorde det; en journal som ändrats sedan dess behålls och återställs som vilken annan som helst. En journal som inte kan flyttas tas bort, och loggen säger det. Om `retiring.bin` inte går att läsa eller tillhör en annan värld startar servern inte och flyttar ingenting. Om en journal som den anger inte går att läsa, eller varken kan flyttas eller tas bort, startar servern inte: de journaler som redan flyttats förblir flyttade, `retiring.bin` stannar, och nästa start slutför resten. I båda fallen säger loggen vad du ska göra.

För varje värld, med eller utan en sådan plugin, startar servern inte och ändrar ingenting medan `rescue/<level-name>/` finns men inte går att läsa, så en journal i den tas aldrig för att vara borta: gör den till en mapp som servern kan läsa och starta den sedan igen. Den startar inte heller medan den mappen innehåller en `recovering-<id>/` som påbörjats för en annan värld, som när mappen kopierats från en annan server: starta den världen först så att dess återställning blir klar, eller återställ den här världens mapp, med dess lagring, och `rescue/<level-name>/` tillsammans från en och samma säkerhetskopia.

Leta efter ”Det gick inte att återställa allt från rescue-journalen i …” (på engelska ”The rescue journal in … couldn't be applied in full”) i startloggen. Innan du försöker igen, kontrollera att `level-name` och serverversionen stämmer med dem som skrev journalen. Står det i stället att allt som kan återställas från journalen är tillbaka i världen men att det sista steget misslyckades, starta servern igen.

Om den ursprungliga lagringen är borta för gott, återställ en matchande säkerhetskopia om du har en. Som en sista utväg, med servern stoppad, säkerhetskopiera världen och eventuell kvarvarande plugin-lagring, och flytta sedan undan hela den räddningsmapp som loggen anger (oftast `rescue/<level-name>/`). Det hoppar över återställningen; det får inte en saknad leverantör att läsas in. Om världen kan öppnas utan journalen kan den starta någonstans mellan det senaste sparandet och det journalen behöll. Att börja spela i det tillståndet går inte att ångra genom att lägga tillbaka mappen.

| Inställning (calcite.properties) | Standard | Vad den gör |
| --- | --- | --- |
| `rescue-journal` | `true` | `false` stänger av journalen, och en krasch förlorar det som vanillas gör |
| `rescue-interval-ticks` | 5 | Tickar mellan journalens skrivningar, från 1 till 1200. 5 är en kvarts sekund |
| `rescue-journal-max-mb` | 256 | Storlek i MiB som gör att journalen komprimeras till varje fils och chunks senaste kopia, från 16 till 65536. Tills det är klart kan den ta ungefär dubbelt så mycket plats på disken, och mer om det misslyckas |

Om disken inte kan ta emot journalen ett tag, till exempel för att den är full, fortsätter servern och säger till i loggen, med orsaken. Det som saknas hålls i minnet och försöks igen, först efter en sekund och till slut var 30:e sekund, och loggen säger till när det är skrivet. Till dess skrivs inte heller chunkar och spelarfiler till världen, så en krasch förlorar det som hänt sedan dess och `save-all` säger att den inte kunde spara. En spelarfil som inte kan skrivas försöks igen på samma sätt och håller inte upp något annat.

Om du stoppar servern under tiden sparar den världen utan journalen. Först lägger den en tom fil i världsmappen, `rescue-past-…`, som talar om för nästa start att journalen är äldre än världen. Låt den ligga: nästa start tar bort den.

När journalen inte har kunnat skrivas på 5 minuter medan ändringar väntar på den, eller när 256 MiB väntar, slutar servern vänta och sparar världen utan den, som med `rescue-journal=false`. En krasch förlorar då det som inte har sparats än. Samma tomma fil läggs i världsmappen, och den gamla journalen ligger kvar tills hela världen är sparad. Sedan startar en ny journal av sig själv, och loggen säger till om vart och ett av stegen. Om världen inte heller kan sparas, till exempel för att disken är full, väntar chunkarna och entiteterna i minnet och försöks igen. Över 512 MiB totalt går de äldsta förlorade, och loggen nämner var och en, så gör plats innan dess. Om chunkar gick förlorade utan att sparas igen startar en ny journal först när du har stoppat och startat servern. Tills en ny journal startar kommer en omstart att [stoppa servern först](#restarts-that-stop-first).

Vad det kostar, mätt med 20 bottar som går och några chunkar som ändras varje sekund: med standardvärdet en kvarts sekund ungefär 110 KiB/s skrivet och 3,5 synkningar per sekund; med en sekund (`rescue-interval-ticks=20`) ungefär 45 KiB/s och 1 synkning. Varje skrivning tar ungefär en millisekund av serverns tick med standardvärdet och 20 spelare, och ungefär 5 med en sekund, där den håller mer. Med 100 spelare på 8 platser blir det ungefär 2,8 MiB/s och 4 synkningar per sekund med standardvärdet, och varje skrivning tar ungefär 3 millisekunder av en tick. Chunkar sparas till världen när vanilla sparar dem, och var och en skrivs till disken när journalens nästa skrivning gör det, oftast inom en kvarts sekund, så världen ligger aldrig före journalen.

### Vad en krasch förlorar {#what-a-crash-loses}

| Vad | Förlorat i en krasch, högst |
| --- | --- |
| Spelare: plats, inventarium, enderkista, XP, effekter | ungefär en kvarts sekund |
| Framsteg och statistik | 30 sekunder |
| `level.dat` och sparad data | ungefär en kvarts sekund |
| Block och blockentiteter som ändrats under spelet, bland dem kistors innehåll | ungefär en kvarts sekund |
| Entiteter nära en spelare, eller som flyttat mellan chunkar: husdjur, släppta föremål, föremålsramar, gruvvagnar | ungefär en kvarts sekund |
| Andra entiteters plats och tillstånd, som en mobb som vandrar inom sin chunk | 10 sekunder |

En skrivning kommer senare när fler chunkar har ändrats än en tick hinner kopiera, eller när de två förra inte är på disken än. Med 100 spelare kom 99 av 100 skrivningar inom 6 tick (0,3 sekunder) efter den förra, och inom 8 (0,4 sekunder) medan alla höll på att ansluta. De längsta mellanrummen beror på disken: på en dator som var upptagen med annat tog en skrivning 3 sekunder. En automatisk sparning gör dem knappt längre, eftersom journalen skriver vidare medan dess filer sparas. Med en tredjedel av tiden till att kopiera, som på en långsammare dator, kom 99 av 100 inom 7 tick, och inom 10 medan alla anslöt, och det längsta mellanrummet var 17.

Med `rescue-journal=false` förlorar en krasch det som vanillas gör: block ungefär 10 sekunder, allt annat tiden sedan det senaste automatiska sparandet (upp till 5 minuter), och föremål som flyttats till en kista under de senaste minuterna kommer tillbaka på båda ställena. De uppmätta siffrorna, med och utan den, finns i [Vad en krasch kostar en spelare](#what-a-crash-costs-a-player).

### Kraschrapporten och karantänen {#the-crash-report-and-the-quarantine}

När servern får panik, eller kraschar på en signal som SIGSEGV eller SIGABRT, körs en egen tråd innan den avslutas:

1. Den skriver `crash-reports/crash-<time>-server.txt` i vanillas format och loggar `This crash report has been saved to: <path>`. Beskrivningen och kategorin säger vad servern gjorde: ”Ticking entity” med entitetens UUID och plats, ”Ticking block entity” med dess plats, ”Executing command block”, ett block-, vätske- eller slumptick, en funktion, eller ett kommando och vem som körde det, med nivån. Undantaget är panikens meddelande och Calx-stackspåret som Javas `at`-rader.
2. Den låter spartrådarna slutföra det som servern redan lämnat till dem (spelare, `level.dat`, sparad data, chunkar, entiteter, intressepunkter), i upp till 7 sekunder. Ingenting sparas från den värld som den kraschade tråden höll på att ändra, eftersom den kan vara halvt ändrad. Vanilla sparar hela världen efter en krasch; Calcite gör det inte, med avsikt.
3. Den sätter det som rapporten anger i karantän, och servern avslutas med status 101.

Vanilla läser in det som kraschade den igen vid nästa start och kraschar igen. Calcite håller det borta:

| Vad som kraschade | Vid nästa start |
| --- | --- |
| En entitet | Läses inte in. Dess data sparas i `debug/quarantine/entity-<uuid>.nbt` och borttagningen loggas |
| En blockentitet | Läses in, men tickar inte |
| Ett block-, vätske- eller slumptick | Släpps på den platsen |
| Ett kommandoblock | Körs inte |
| En funktion | Körs inte |

Listan är `calcite-quarantine.json`, bredvid `server.properties`. Den finns kvar genom omstarter och nya byggen tills en post släpps:

- `quarantine list` listar den, varje post med sitt nummer.
- `quarantine release <id>` tar bort en post. En släppt entitet läggs tillbaka från sin sparade data när dess chunk läses in (`forceload add`, eller en spelare i närheten).

Båda kräver behörighetsnivå 4, som `stop`. Ett kommando som en spelare eller konsolen skrev sätts inte i karantän; rapporten säger vem som körde det.

En kill -9, OOM killer eller en krasch innan världen börjar läsas in kör inte den tråden. En server som startas med `--after-crash <report>`, som en supervisor startar den, sätter det som rapportens `while:`-rader anger i karantän.

### Kontrollera världens filer {#checking-the-worlds-files}

```
calcite --check-world <folder>
```

läser varje fil i världen i `<folder>`, mappen som innehåller `level.dat`, och skriver ut en rad för varje fil som inte går att läsa, och sedan en sammanfattning. Den avslutas med status 1 om någon fil inte gick att läsa, och 0 om alla gick. Den kontrollerar:

- region-, entitets- och POI-filer: huvudet, var varje chunk ligger, att inga två chunkar delar utrymme, och att varje chunk går att läsa och är den chunk som dess plats säger
- `level.dat`, spelardata och sparad data, inklusive kopior med `.dat_old`
- filer för framsteg och statistik.

Den ändrar ingenting och låser inte världen. Kör den med servern stoppad: en fil som servern skriver just då kan se ut att saknas. Tillfälliga filer som ett sparande lämnat kvar (`*.tmp`) räknas men är inga problem.

### Reparera världens regionfiler {#repairing-the-worlds-region-files}

```
calcite --repair-world <folder>
```

reparerar region-, entitets- och POI-filerna i världen i `<folder>`, mappen som innehåller `level.dat` eller `level.dat_old`. Kör det med servern stoppad, som användaren som kör servern: ändrade filer tillhör den som kör kommandot.

**Vad det gör.** Det tar världens `session.lock` medan det kör och stannar om en annan server håller den. Det avvisar en mapp utan `level.dat` eller `level.dat_old`, och en värld som ett lagringsplugin håller, och säger vilket plugin. Det hoppar över `datapacks/`, `storage/`, `dimensions/<namespace>/<name>/storage/anvil/` (där en lagringskonvertering behåller de gamla filerna), sin egen mapp `repair-backups/`, som `--check-world` också hoppar över, samt länkade filer och mappar, och skriver en rad för varje länk det hoppar över. Behållna chunks behåller sin sparade tid och skrivs på nytt från första sektorn efter huvudet, vilket kompakterar delade sektorer och oanvänt utrymme. En chunk vars byte ligger i sin `c.X.Z.mcc`-fil behåller den filen och dess stubbe skrivs på nytt; en `c.X.Z.mcc`-fil i regionen som ingen behållen chunk använder tas bort.

**Vad det slänger.** Det slänger en chunk vars huvudpost pekar in i huvudet, förbi filen eller på inga sektorer, vars ström är avkortad eller inte packas upp, vars komprimering är okänd eller som inte läses som NBT av sin typ. En chunk som säger sig höra någon annanstans slängs bara när chunken den påstår sig vara också finns i filen med samma data; om data skiljer sig behålls den med en varning.

**Vad det behåller.** En läsbar chunk med fel eller saknad sparad position behålls med en varning. En chunk över 128 MiB behålls med en varning.

**Var säkerhetskopian finns.** Före en omskrivning som slänger en chunk eller tar bort en extern fil kopieras den ursprungliga regionfilen och varje borttagen `.mcc`-fil, synkas och sparas i en daterad mapp under `repair-backups/`, och kommandot skriver ut mappens sökväg. Ändrade regionfiler ersätts i ett steg och behåller sitt filläge.

**Så här lägger du tillbaka en säkerhetskopia.** Stoppa servern. Kopiera regionfilen från `<folder>/repair-backups/<date>/` tillbaka till dess gamla sökväg i `<folder>` (till exempel `dimensions/minecraft/overworld/region/r.0.0.mca`), och kopiera tillbaka eventuella `.mcc`-filer från samma mapp. Att lägga tillbaka en regionfil ångrar också allt som byggts i den regionen sedan reparationen. Starta servern igen.

Kommandot skriver en rad för varje slängd eller med varning behållen chunk, borttagen fil, överhoppad länk, säkerhetskopieringsmapp, reparerad eller kompakterad fil och fel, och sedan en sammanfattning som räknar reparerade och kompakterade filer var för sig. Det avslutas med status 1 om en fil inte kunde läsas, listas eller skrivas, inte heter `r.X.Z.mca`, mappen inte är en värld eller är låst, eller ett lagringsplugin håller världen, annars 0.

## Starta igen efter en krasch {#starting-again-after-a-crash}

Vanilla avslutas när den kraschar, och det som startade den måste starta den igen. Calcite startar sig själv igen. Med `crash-guard=true`, standard på Linux och macOS, är processen du startar en supervisor: den kör servern som en egen process och startar den igen efter en krasch. Den behåller sitt process-id hela tiden, så PID 1 i en container, en systemd-tjänst eller en terminal fortsätter att vänta på den, och den är [hållaren](#the-holder) för hot restart.

På Windows finns ingen supervisor. En krasch avslutar processen du startade, och det som startade den måste starta den igen. Där gör `crash-guard=true` bara att servern startar igen [efter en omstart](#restarts-that-stop-first).

- **Signaler** går genom den: SIGTERM, SIGINT och SIGHUP stoppar servern, SIGUSR2 startar om den, och supervisorn avslutas med den status som servern stoppade med.
- **Konsolen** är serverns, som förut. Supervisorn skriver serverns standardfel vidare till sitt eget och behåller de senaste 256 KB av det.
- **`--pidFile`** får supervisorns process-id, eftersom det är det som består.
- **Fullständiga omstarter** som `upgrade`, `update --plugins` och `plugin rollback` gör går också genom den: den behåller porten, väntar på att den gamla servern avslutas och startar den nya, och spelarna ansluter igen.

### När servern kraschar {#when-the-server-crashes}

En krasch är när servern avslutas utan `stop` eller en stoppsignal: en panik, ett avbrott (abort), en kill -9, OOM killer eller [hängskyddet](#hangs). Supervisorn gör då följande:

1. Den skriver en kraschrapport i vanillas format till `crash-reports/crash-<time>-server.txt` och loggar `This crash report has been saved to: <path>`. För en panik har rapporten panikens meddelande och Calx-stackspåret som Javas `at`-rader, i undantaget och i delen `-- Head --`. För en signal säger den vilken, med de senaste 20 raderna som servern skrev till standardfel. Båda har de uppgifter som servern senast skickade, var 5:e sekund: antal spelare, datapaketen, funktionsflaggorna och seeden. En rapport som servern skrev själv används som den är: dess kraschvakt skriver en för en panik eller en krasch på en signal den fångar ([Kraschrapporten och karantänen](#the-crash-report-and-the-quarantine)), och dess vakthund en för `max-tick-time`.
2. Den loggar `**** The server crashed (<how>). The crash report is at <path>`, med hur många krascher det blir.
3. Den startar servern igen. Den nya servern loggar att den startades efter en krasch, och var rapporten finns.

Spelarna förblir anslutna genom den: se [Spelare genom en krasch](#players-through-a-crash). Med `crash-keep-players=false` kopplas de bort och kan ansluta igen så fort servern är tillbaka, och med `crash-messages=true` får varje spelare som ansluter under de 2 minuterna efter omstarten `crash-message-back` i chatten. En krasch medan servern stoppas följs inte av en start. Supervisorn skriver rapporten och avslutas med status 1. Detsamma gäller en krasch eller ett häng efter att `stop` eller `/stop` skrivits i konsolen och innan servern körde det, som när en hostingpanel skriver `stop` medan servern hänger sig. Efter ett skrivet `stop` bevakar hängskyddet servern även utan spelare i spelet. En server som fortfarande startar bevakas från när `stop` skrevs eller dess start senast kom ett steg längre, vilket som är senast, så en långsam start som fortsätter blir klar och kör sedan stoppet. Nästa start återställer världen från rescue-journalen, som efter varje krasch.

Den nya servern lägger tillbaka det som [rescue-journalen](#the-rescue-journal) behöll innan den läser världen, så en bråkdel av en sekund av spelet går förlorad.

### Panik som inte kraschar den {#panics-that-dont-crash-it}

Viss panik får bara den sak den inträffade i att misslyckas, och servern fortsätter. Det gäller där koden som fick panik inte kan ha ändrat något annat:

| Var | Vad som händer |
| --- | --- |
| Läsning av en chunk från dess regionfil | Chunkens byte kopieras till `debug/quarantine/<dimension>/<x>.<z>.chunk` och behålls i regionfilen: den genereras i deras ställe men sparas aldrig över dem medan servern körs. Vanilla sparar den genererade chunken över en chunk den inte kan läsa. |
| Kodning av en chunk för att spara den | Den sparas inte den här gången, och sparas igen vid nästa sparande |
| Generering av en chunk | Små jobb provas en gång till. Annars är jobbets chunkar luft och sparas inte, så nästa start genererar dem igen |
| Läsning av en spelares paket | Den spelaren kopplas bort med `Internal Exception` |
| Kodning av paket till en spelare | Den spelarens anslutning stängs |
| Tolkning av ett kommando | Avsändaren får ”Ett oväntat fel inträffade när kommandot skulle köras” |
| Belysning av chunkar | Dimensionens ljus börjar om och belyser varje inläst chunk på nytt; fram till dess behåller chunkarna det ljus de hade. Chunkar som sparas under tiden sparas obelysta, och belyses igen när de läses in nästa gång. |
| Fråga pluginer om en träff eller en läkning under en plugins [liveanrop](plugins/live-instance.md) | Träffen eller läkningen fortsätter som om ingen plugin hade tillfrågats |
| Att styra en AI-agents spelare | Spelaren lämnar spelet och agenten får veta det. Efter 20 gånger kan agenters spelare inte gå med förrän servern startar om |

Var och en skriver en rapport till `crash-reports/contained-<time>-<where>.txt`, eller för en chunk till `debug/`, och loggar var den är. Fler än 20 av dem på en minut på ett ställe är en krasch, eller fler än 3 i ljuset. En panik någon annanstans är en krasch.

### Supervisorn håller anslutningarna {#the-supervisor-holds-the-connections}

Med `crash-keep-players=true`, standardvärdet, håller supervisorn också serverns port och varje spelares anslutning. Den tar emot varje anslutning och lämnar den till servern över en privat lokal socket, och skickar serverns byte tillbaka. Servern sköter fortfarande krypteringen och komprimeringen. Supervisorn läser en kopia av det varje klient skickar, vilket är lite, så att den vet var varje paket slutar och var båda riktningarnas kryptering är. Den dekrypterar aldrig det som servern skickar. RCON, query-porten och hanteringsservern förblir serverns egna.

Det kostar lite. Med 8 spelare som gick med renderingsavstånd 10 använde supervisorn ungefär 0,12 % av en kärna per spelare, och en ping från serverlistan tog 13 till 17 µs längre.

Hot restart går också genom supervisorn: den gamla servern lämnar sina lokala anslutningar till den nya, som den lämnade socketar förut. En klient som slutar läsa under en hot restart får det som servern skickar att vänta i supervisorn i stället för i servern. Om den nya processen avvisar överlämningen skickas spelarna tillbaka genom supervisorns port genom överföring, eller ombeds ansluta igen.

`crash-keep-players=false` får servern att själv lyssna på porten, och en krasch kopplar bort alla. Det är också av medan servern spelar in sina indata (`record-inputs`), och överallt där `crash-guard` är av.

### Spelare genom en krasch {#players-through-a-crash}

Eftersom supervisorn håller anslutningarna tar en krasch ingens anslutning med sig. Vanilla kan inte det: en krasch kopplar bort alla. När servern kraschar gör supervisorn följande:

1. Den ber varje spelare i spelet att gå tillbaka till konfigurationen, som en server gör för att skicka nya register. Klienten visar sin skärm ”Reconfiguring”, tömmer sin värld och behåller sin chatt. En server som skriver en kärndump får sina spelare hållna så fort dumpen börjar, inte efteråt.
2. Den håller de klienterna vid liv med keep-alive medan den skriver rapporten och startar servern igen, så länge det tar.
3. När den nya servern har tickat lämnar den över var och en till den. Den nya servern konfigurerar dem igen och loggar in dem från deras sparade data, utan meddelanden om att någon anslutit eller lämnat.

Spelarna ser en laddningsskärm ungefär så länge som servern tar att starta, och sedan är de tillbaka i världen där servern senast sparade dem. Med `crash-messages=true` ser de också `crash-message-held` i snabbfältet när de hålls, och `crash-message-back` i chatten när de är tillbaka. Mätt med två spelare i en platt värld var de tillbaka i spelet 0,8 sekunder efter en kill -9, 1,3 sekunder efter en panik och 2,2 sekunder efter ett avbrott. Ett häng tar längre tid, eftersom hängskyddets SIGQUIT får systemet att skriva en kärndump först: 23 till 53 sekunder här, på en upptagen dator, med en keep-alive var 10:e sekund under tiden.

Vissa anslutningar kan inte hållas, eftersom klienten är mitt i något som inte kan startas om:

| Anslutning | Vad som händer |
| --- | --- |
| I spelet | Hålls, och loggas sedan in igen |
| Loggar in eller konfigureras, servern har inte svarat än | Lämnas till den nya servern som en ny anslutning |
| Loggar in eller konfigureras, servern har svarat | Får `crash-message-rejoin` och stängs. Spelaren kan ansluta igen direkt |
| Genom en plugin som översätter klientens protokollversion, servern har svarat | Stängs utan meddelande, eftersom supervisorn inte känner till den versionens paket. Spelaren kan ansluta igen direkt |
| Ping från serverlistan | Besvaras med den senaste status som servern skickade medan ingen server är igång |
| Ansluter medan ingen server är igång | Väntar, på klientens inloggningsskärm, tills servern är igång |

Om servern kraschar `crash-loop-limit` gånger och lämnas stoppad får alla som hålls `crash-loop-message` och kopplas bort. En spelare som hållits genom 3 krascher utan att komma tillbaka in i spelet släpps.

Ett häng räknas också som en krasch. Hängskyddet dödar en server som hänger sig efter `crash-hang-seconds`, 25 som standard. Klienterna har inte hört något från servern på så lång tid, och ger upp efter 30 sekunder, så håll det under 28. Bara en långsam maskin med tunga pluginer konverterade från Paper kan behöva 60, så att en lång sparning inte avbryts av omstarten, men spelare kan tappa anslutningen under tiden.

Om en hot restarts nya process dör efter att den tagit över spelarna håller supervisorn dem på samma sätt, och den gamla servern, som tar tillbaka servern, konfigurerar dem igen och loggar in dem. Spelare vars protokollversion en plugin översätter kopplas från även här.

### Kraschloopar {#crash-loops}

Om servern kraschar `crash-loop-limit` gånger inom `crash-loop-minutes`, 3 på 10 som standard, slutar supervisorn starta den. Den fortsätter köra i stället för att avslutas, så att en container eller en tjänsthanterare inte startar om den i en loop. Den:

- skriver `crash-reports/crash-loop-<time>.txt`, som listar rapporterna
- lyssnar på serverns port, där serverlistan visar `crash-loop-message` och varje inloggning avvisas med det. Som standard är det ”The server crashed 3 times in 10 minutes and has stopped. The crash reports are in crash-reports/.” Det kan inte stängas av, eftersom ingen kan ansluta, men orden kan ändras
- startar servern igen vid SIGUSR2 (`kill -USR2 <pid>`, `docker kill --signal USR2 <container>`), med räkningen nollställd
- avslutas med status 1 vid SIGTERM, SIGINT eller SIGHUP.

### Häng {#hangs}

En server som inte har tickat på `crash-hang-seconds`, 25 som standard, medan spelare är i spelet, dödas: först SIGQUIT, så att systemet kan behålla en kärndump, och sedan SIGKILL 2 sekunder senare, eller upp till en minut senare medan systemet skriver dumpen. Dess rapport är ”Watching Server”, som vakthundens, och den startas igen som vid varje krasch. En sekund före SIGQUIT frågar supervisorn servern vad den håller på med, och svaret kommer med i rapporten. Om SIGQUIT redan är aktuell när supervisorn börjar bevaka, som när `stop` skrivs till en server som hänger sig utan spelare i spelet, frågar den då, och SIGQUIT väntar upp till en sekund på svaret. Klienter ger upp en server efter 30 sekunders tystnad. En hot restart berättar för supervisorn att den kan ta upp till 150 sekunder, så att ett långsamt sparande inte tas för ett häng. Det gör också `save-all flush` och sparandet av en plugins värld innan den laddas ur eller en ögonblicksbild tas av den, men en tick som sparar stoppas fortfarande efter `max-tick-time`, 60 sekunder som standard. Utan spelare i spelet, eller med `crash-hang-seconds=0`, lämnas häng till `max-tick-time`, som i vanilla. Efter att `stop` eller `/stop` skrivits i konsolen avslutar ett häng i stället supervisorn, även utan spelare i spelet: se [När servern kraschar](#when-the-server-crashes).

Rapporten säger var servern fastnade, och det gör även den som `max-tick-time` skriver:

- Efter felet kommer anropen som serverns tråd var i, det innersta först, vart och ett med fil och rad. Anrop i en plugin är också med.
- ”Server thread” säger vad den arbetade med, till exempel en entitet, ett kommando eller en plugin, och hur mycket processortid den använde medan den undersöktes. Nästan ingen alls betyder att den väntade.
- ”Chunk generator” och ”Light and entities” säger vad varje dimensions trådar hade kvar att göra och vad dess läsningar och sparanden av chunkar väntade på.
- ”Calcite” har version och bygge, minne, trådar, inställningarna som påverkar hastigheten, avstånd, ändrade chunkar, vilka som spelade var, och plugins.
- ”Thread Dump” har alla trådars anrop.

Du kan lägga ut rapporten offentligt. Calcite skriver inga spelares adresser i den, inga sökvägar utanför serverns mapp och bara namnet på kommandon som någon skrivit. Däremot har den spelarnas namn och var de var, världens seed, som rapporterna i vanilla har, och i den från supervisorn de sista raderna som servern eller en plugin skrev till standard error. Om anropens namn inte hinner komma inom den sekunden står det i stället var i Calcites filer anropen i serverns tråd finns, tillsammans med bygg-ID:t som behövs för att slå upp dem.

### Inställningar för krascher {#crash-settings}

I calcite.properties, lästa när servern startar och igen före varje start efter en krasch:

| Inställning | Standard | Vad den gör |
| --- | --- | --- |
| `crash-guard` | `true` | `false` kör servern i processen du startar, som vanilla, utan omstart efter en krasch. På Windows stoppar `restart` då servern utan att starta den igen. Läses bara när processen startar |
| `crash-loop-limit` | 3 | Hur många krascher inom `crash-loop-minutes` som gör att servern inte startas igen, från 1 till 100 |
| `crash-loop-minutes` | 10 | Antal minuter som de krascherna räknas över, från 1 till 1440 |
| `crash-hang-seconds` | 25 | Hur länge servern får gå utan en tick medan spelare spelar innan den dödas och startas igen, från 3 till 600. 0 är av |
| `crash-messages` | `false` | Berättar för varje spelare som ansluter under de 2 minuterna efter en omstart efter en krasch, eller ett häng, att servern startade om efter en krasch |
| `crash-message-back` | `The server restarted after a crash.` | Det som `crash-messages` berättar för dem |
| `crash-loop-message` | `The server crashed {count} times in {minutes} minutes and has stopped. The crash reports are in crash-reports/.` | Det som serverlistan och inloggningar säger medan servern lämnas stoppad. `{count}` och `{minutes}` fylls i |
| `crash-keep-players` | `true` | Supervisorn håller porten och spelarnas anslutningar, och behåller spelarna genom en krasch ([ovan](#players-through-a-crash)). Läses bara när processen startar |
| `crash-message-held` | `Back in a moment` | Med `crash-messages`, det spelarna ser i snabbfältet när de hålls genom en krasch |
| `crash-message-rejoin` | `The server restarted. Join again.` | Det som en spelare som fortfarande höll på att ansluta när servern kraschade får höra. Visas alltid |

### Docker och systemd {#docker-and-systemd}

Behåll `restart: unless-stopped` eller `Restart=on-failure`. Supervisorn hanterar krascher själv. Den avslutas bara när servern stoppas, med serverns status, eller med status 1 när den ombeds stoppa medan den har lämnat servern stoppad. Ge `docker stop` tid att spara, som förut: `--stop-timeout 60`.

Precis som Java höjer Calcite sin gräns för öppna filer så långt systemet tillåter. Är den ändå under 4096 varnar loggen när servern startar. Höj den med `LimitNOFILE=` i systemd-enheten eller med `docker run --ulimit nofile=`.

## Flera servrar bakom en port {#several-servers-behind-one-port}

Med en `network.toml` bredvid kör processen du startar flera servrar bakom en port ([Så fungerar ett nätverk av servrar](../../../network-design.md), på engelska). Den håller porten och startar en supervisor för varje server, så det som sidan säger gäller var och en av dem för sig. Det här skiljer sig:

- **SIGUSR2** till processen du startade gör samma sak som `restart` i dess konsol: alla servrar som kör startar om, i tur och ordning. Signalen startar också de som avslutades av sig själva, till exempel en som kraschade för ofta. En du har stoppat förblir stoppad, och en som sover fortsätter sova. SIGUSR1 gör ingenting.
- **SIGTERM, SIGINT och SIGHUP** stoppar alla servrar. Processen avslutas när de har stoppat.
- **En server som kraschar för ofta** avslutas, och de andra fortsätter. `start SERVER`, `restart` eller SIGUSR2 startar den igen. Om det är `entry`-servern får de som ansluter under tiden veta att servern är stängd.
- **En server som måste [stoppas först](#restarts-that-stop-first)** för att starta om startas igen av sin supervisor. Spelarna på den går till `entry`-servern. Är det `entry`-servern själv får de veta att de ska ansluta igen, och de som ansluter under tiden väntar tills den är igång.
- **`update`** installerar det nya bygget för alla servrar, eftersom de delar ett program. Skrivet i nätverkets konsol går det till ingången, eller till den första servern som är uppe om ingången inte är det. Skrivet till en server eller i spelet går det till den. Den servern startar om först, och när den kör det nya bygget startar de andra också om, i tur och ordning. Om det nya bygget inte startar är de kvar på det de har. Processen du startade, som håller porten, går över till det nya bygget sist. Den är fortfarande samma process, och ingen kopplas från. Om det nya bygget inte kan ta över från den står det i loggen, och den är kvar på det gamla tills du stoppar nätverket och startar det igen.
- **`upgrade`** byter också programmet för alla servrar, men kontrollerar pluginerna och säkerhetskopierar världen bara för servern du skrev det till. Säkerhetskopiera de andra först. Stoppa sedan nätverket och starta det igen, så att alla går över till den nya Minecraft-versionen.
- **`auto-update=apply`** nekas i ett nätverk, eftersom en server skulle byta programmet för de andra.
- **Loggen.** Det som nätverket självt säger, till exempel om en krasch eller en omstart, finns i `logs/latest.log` bredvid `network.toml`. Varje server har sin egen logg i sin mapp.
- **Avslutningsstatusen** är 0 efter ett stopp. Om servrarna avslutades av sig själva är den statusen från den sista som gjorde det, och om ingen kunde startas är den 1.

## Låta en lagringsplugin ha världen {#keeping-the-world-in-a-storage-plugin}

Chunkar, entiteter och intressepunkter ligger i vanillas regionfiler, om inte en lagringsplugin har dem. Lägg pluginen i `plugins/` och ge den `providers` och `dynamic_worlds` i `plugins/capabilities.toml`. Starta sedan en ny värld med den, eller flytta den du har.

| Inställning (calcite.properties) | Standard | Vad den gör |
| --- | --- | --- |
| `world-storage` | `anvil` | Vad som lagrar en värld som skapas vid den här starten: `anvil` för vanillas regionfiler, eller en lagringsplugins ID. En värld som redan finns stannar där den är, och servern varnar om det är någon annanstans |

För att flytta en värld stoppar du servern, gör en säkerhetskopia och startar den en gång med `--convert-storage <plugin ID>`. `--convert-storage anvil` flyttar tillbaka den. Servern kopierar alla poster, läser alla igen och jämför dem, och först då använder den de nya. Stannar den innan dess är världen som den var, och nästa start med flaggan börjar om. Loggen säger hur långt den har kommit och vad resultatet blev.

- Du behöver plats för världen två gånger. De gamla filerna ligger kvar i mappen `storage/` i varje dimension, Anvils i `storage/anvil/`. Ta bort dem när du är nöjd med världen.
- Världar som plugins har skapat stannar där de är.
- Den här versionen måste ha öppnat världen förut, och `rescue-journal` måste vara på även i fortsättningen.
- Loggen visar vilka skadade poster servern hoppar över och hur många de är. Konverteringen avbryts om en läsning misslyckas eller om en regionfil inte går att öppna.
- Medan en plugin har världen är en omstart alltid fullständig: spelarna kopplas från, och pluginen måste finnas där för att servern ska starta. Vanilla och verktyg som läser regionfiler ser inte chunkarna förrän du flyttar tillbaka dem.
- Innan du går tillbaka till en äldre Calcite stoppar du servern som vanligt och kontrollerar att loggen inte säger att det finns sparningar kvar i räddningsjournalen. Om det gör det kan en version före 1.2 stanna under starten och rapportera `truncated section value`. Då är ingenting skadat. Behåll mappen `rescue/` och starta den nyare versionen igen.

## Viloläge {#deep-sleep}

Med `deep-sleep=true` i `calcite.properties` stängs servern av när ingen är inloggad och startar igen när någon ansluter. Det är av som standard. Det är gjort för maskiner som kör många servrar: i en ny värld använde en server som bara var pausad (`pause-when-empty-seconds`) 120 MB minne, medan en i viloläge på Linux använde under 0,1 MB. På Linux använder en server i viloläge ingen processortid alls förrän någon ansluter. Om `execveat` inte är tillgängligt försöker Calcite starta om via `/proc/self/exe`. På macOS, eller om systemet blockerar omstarten eller användningen av `memfd_create`, ligger hela supervisorn kvar i minnet, vilket tar omkring 11 MB på Linux.

När ingen har varit inloggad på `deep-sleep-after-seconds` sekunder sparar servern och stoppas, precis som med `stop`. [Supervisorn](#when-the-server-crashes) fortsätter köra med samma process-ID, så en hostingpanel eller en container ser fortfarande servern som igång. Medan servern är i viloläge gör supervisorn detta:

- svarar serverlistan med serverns senaste status, så att den visas som online utan spelare
- startar servern när en spelare ansluter. Spelaren väntar på inloggningsskärmen tills den är uppe: under en sekund i en liten platt värld, och lika länge som servern brukar ta på sig att starta i en större
- startar servern när något skrivs i konsolen, som sedan körs, och vid SIGUSR2
- avslutas med status 0 vid SIGTERM, SIGINT eller SIGHUP

Att se servern i serverlistan väcker den inte, och det gör inte heller en hälsokontroll som bara ansluter. Alla inloggningar väcker den, även från en bot eller en spelare som inte står på vitlistan.

Innan du slår på det:

- **Världen står still.** Inget växer eller rör sig, precis som när servern är pausad.
- **Plugins stoppas också.** De laddas ur när servern går i viloläge och laddas in igen när den vaknar. Däremellan gör de ingenting, och servern letar inte efter uppdateringar. Om en plugin ändrar det serverlistan visar, visas det senaste svaret den gav medan ingen var inloggad.
- **RCON, query, hanteringsservern och `agent-tools` måste vara av**, eftersom inget skulle svara dem. Är någon av dem på håller servern sig vaken och säger till i loggen. Det gör den också när ett plugin har en öppen TCP-port, för en webbkarta eller för röster.
- **Ingen plugin får ha [webbsidor](plugins/web-pages.md)**, eftersom inget skulle svara för dem. Så länge en plugin har det håller servern sig vaken och säger till i loggen. `plugin-web=false` stänger av dem.
- **Supervisorn måste hålla anslutningarna**: Linux eller macOS, med `crash-guard` och `crash-keep-players` på och `record-inputs` av. Annars håller servern sig vaken och säger till i loggen.
- Ett kommando som skrivs medan servern sparar för att gå i viloläge går förlorat. Det gör inte `stop`.
- Servern går inte in i viloläge medan den letar efter eller laddar ner en uppdatering. Om den fortfarande håller på att stoppa 10 minuter efter att den började avslutar supervisorn den och startar den igen, som efter en [krasch](#when-the-server-crashes). `crash-hang-seconds=0` stänger av den gränsen.

Båda inställningarna finns i calcite.properties och läses när servern startar:

| Inställning | Standard | Vad den gör |
| --- | --- | --- |
| `deep-sleep` | `false` | `true` stänger av servern när ingen är inloggad och startar den igen när någon ansluter |
| `deep-sleep-after-seconds` | 60 | Hur många sekunder ingen ska ha varit inloggad innan servern går i viloläge, minst 1 |
