---
title: Inställningar
description: server.properties, calcite.properties, serverikonen och åtkomstlistor.
---

# Inställningar

En Calcite-servers mapp ser ut som en vanilla-servers, och Calcite läser vanillas filer som vanilla läser dem, så en servers mapp kan flyttas över oförändrad. Calcites egna inställningar ligger i en egen fil, `calcite.properties`.

## server.properties {#serverproperties}

Vanillas fil, läst som vanilla läser den: UTF-8, eller ISO-8859-1 om den inte är det, med Javas regler för escape-tecken, fortsatta rader och kommentarer. En inställning som saknas eller inte går att tolka får sitt standardvärde.

När servern startar skriver den tillbaka filen som vanilla gör, så en ny server får en fil med alla inställningar som vanilla har, med vanillas standardvärden. Det enda undantaget är `white-list`, som är `true` i vanillas och `false` i Calcites ([varför](../../../../../rig/differences/properties-whitelist-default.md)). Nycklar som vanilla inte läser behålls som de är.

[Generatorn för server.properties](https://calcitemc.com/sv/server-properties-generator) gör filen till en ny server, och [MOTD-redigeraren](https://calcitemc.com/sv/minecraft-motd-editor) gör raden `motd` och ikonen.

Vad varje inställning gör:

| Inställning | Vad den gör |
| --- | --- |
| `server-ip`, `server-port` | Var servern lyssnar. Lämna `server-ip` tomt för alla IPv4- och IPv6-adresser. Porten är 25565 som standard |
| `online-mode` | Kontrollerar spelarnas konton hos Mojang. På som standard |
| `motd`, `max-players`, `enable-status`, `hide-online-players` | Vad serverlistan visar |
| `enable-legacy-status`, `status-contact-details` | Om servern svarar serverlistan i klienter från före 1.7, på som standard, och kontaktuppgifter som skickas med statusen |
| `white-list` | Släpper bara in spelarna i `whitelist.json` och operatörer. Av som standard |
| `enforce-whitelist` | Sparkar också ut spelare som redan är på servern men inte står på vitlistan, när vitlistan slås på eller läses in igen, eller när någon tas bort från den. Av som standard |
| `level-name`, `level-seed`, `level-type`, `generate-structures` | Världens mapp, och hur en ny värld skapas |
| `generator-settings` | Lagren och biomet i en ny platt värld, som JSON, med `level-type=minecraft:flat` |
| `initial-enabled-packs`, `initial-disabled-packs` | Datapaketen som en ny värld startar med och utan, efter id, åtskilda med kommatecken |
| `max-world-size` | Hur långt från 0, 0 världsgränsen kan nå, i block. 29999984 som standard, vilket är det högsta |
| `gamemode`, `difficulty`, `hardcore` | Ett namn, som `creative`, eller vanillas nummer |
| `force-gamemode` | Sätter spelarna i `gamemode` varje gång de ansluter. Av som standard |
| `spawn-protection` | Hur långt från spawnpunkten bara operatörer kan bygga, i block, så länge det finns några operatörer. 16 som standard, 0 är av |
| `allow-flight` | Sparkar inte ut spelare för att de flyger i överlevnad. Av som standard |
| `player-idle-timeout` | Sparkar ut spelare som inte gör något på så här många minuter. 0, standardvärdet, gör det aldrig |
| `op-permission-level`, `function-permission-level` | Behörighetsnivån för nya operatörer, 4 som standard, och för funktioner från datapaket, 2 som standard |
| `broadcast-console-to-ops`, `broadcast-rcon-to-ops` | Berättar för operatörerna vad kommandon från konsolen och RCON gjorde. På som standard |
| `pause-when-empty-seconds` | Pausar världen efter så här många sekunder utan någon inloggad. 60 som standard, 0 eller lägre gör det aldrig. [Viloläge](../hosting.md#deep-sleep) stänger av servern i stället |
| `max-chained-neighbor-updates` | Hur många blockuppdateringar en ändring får sätta igång. 1000000 som standard, under 0 är ingen gräns |
| `view-distance`, `simulation-distance` | Hur långt spelarna ser, och hur långt världen körs, i chunkar |
| `network-compression-threshold`, `rate-limit` | Paket som är större än detta komprimeras. En spelare som skickar fler paket per sekund än `rate-limit` sparkas ut |
| `enforce-secure-profile`, `prevent-proxy-connections`, `accepts-transfers` | Signerad chatt, proxykontroller och överföringar, som i vanilla |
| `chat-spam-threshold-seconds`, `command-spam-threshold-seconds` | Hur mycket chatt och hur många kommandon en spelare får skicka i en följd |
| `log-ips` | `false` loggar `IP hidden` för varje adress |
| `resource-pack`, `resource-pack-sha1`, `resource-pack-id`, `require-resource-pack`, `resource-pack-prompt` | Resurspaketet som spelarna erbjuds |
| `enable-code-of-conduct` | Visar `.txt`-filerna i `codeofconduct/` för varje spelare på spelarens språk, att godkänna innan spelaren ansluter |
| `bug-report-link` | Länken som spelets pausmeny erbjuder för att rapportera en bugg |
| `region-file-compression`, `sync-chunk-writes` | Hur regionfiler skrivs |
| `entity-broadcast-range-percentage` | Hur långt bort spelare ser entiteter, i procent av varje sorts räckvidd |
| `max-tick-time` | En tick som tar så här många millisekunder för lång tid stoppar servern och skriver en kraschrapport i `crash-reports/`. En server som bara ligger efter fortsätter. 60000 som standard, `-1` stänger av det |
| `enable-rcon`, `rcon.port`, `rcon.password` | Fjärrkonsol. Av som standard, och av så länge lösenordet är tomt. Port 25575 |
| `enable-query`, `query.port` | Svarar på GameSpy 4-förfrågningar, över UDP. Av som standard. Port 25565. `query-plugins` i `calcite.properties` anger om den listar pluginer |
| `management-server-enabled`, `management-server-host`, `management-server-port`, `management-server-secret`, `management-server-allowed-origins`, `status-heartbeat-interval` | Hanteringsservern: dess adress, `localhost` som standard, dess port, där 0 väljer en ledig, de 40 bokstäver och siffror som en klient loggar in med, skapade när filen skrivs första gången, de webbursprung (origins) som släpps in, och sekunderna mellan de statusmeddelanden den skickar, 0 för inga. Av som standard |
| `management-server-tls-enabled`, `management-server-tls-keystore`, `management-server-tls-keystore-password` | TLS för hanteringsservern, på som standard, med ett nyckellager (keystore) i PKCS #12-format. Lösenordet kan ligga i miljövariabeln `MINECRAFT_MANAGEMENT_TLS_KEYSTORE_PASSWORD` i stället. Bara TLS 1.3 ([varför](../../../../../rig/differences/management-server-tls.md)) |
| `text-filtering-config`, `text-filtering-version` | En textfiltertjänst för chatt, skyltar och böcker. Version 0, standardvärdet, fungerar. Version 1, Player Safety Service, kan inte logga in ännu |
| `allowed-connection-ids` | Släpper bara in anslutningar vars adress har något av de här `_id`-värdena, åtskilda med kommatecken. Tom släpper in alla |
| `key-rotation-period-seconds` | Hur ofta nyckeln som inloggningar krypteras med byts ut. 60 som standard, 0 är vid varje inloggning |
| `use-native-transport`, `enable-jmx-monitoring` | Ingenting i Calcite: de ställer in vanillas JVM |

Som skydd mot flooding håller Calcite högst `max-players` + 256 spelanslutningar, 32 RCON-anslutningar och 32 hanteringsklienter samtidigt, och stänger alla utöver det.

## calcite.properties {#calciteproperties}

Calcites egna inställningar, i samma format, lästa på samma sätt. En server som saknar filen skriver en, med varje inställning på sitt standardvärde och en kommentar om vad den gör:

<!-- calcite.properties -->

En inställning som stoppar servern, som vidarebefordran utan hemlighet, loggas som `Failed to start the minecraft server: ...`.

## Serverikonen {#the-server-icon}

`server-icon.png`, bredvid `server.properties`, är bilden i serverlistan. Den måste vara en PNG på 64 × 64, som vanilla kontrollerar.

## Vem som får ansluta {#who-may-join}

Calcite läser vanillas listor när servern startar, som vanilla skriver dem, och skriver en tom lista där det inte finns någon:

| Fil | Vad den innehåller |
| --- | --- |
| `whitelist.json` | Spelarna som `white-list=true` släpper in, efter UUID och namn |
| `ops.json` | Operatörer, med deras `level` och om de får ansluta till en full server, `bypassesPlayerLimit` |
| `banned-players.json` | Bannlysta spelare, med orsaken och när bannlysningen upphör, om den gör det |
| `banned-ips.json` | Bannlysta adresser |

Spelarna får veta det vanilla berättar för dem: att de är bannlysta, varför och till när, att de inte står på vitlistan, eller att servern är full. `ban`, `pardon`, `whitelist`, `op` och `deop` ändrar listorna och sparar dem, som vanillas kommandon. En lista som ändrats för hand läses in igen när servern startar, eller för vitlistan vid `whitelist reload`.

## Inloggningsförsök {#tries-to-log-in}

Vanilla låter en adress försöka logga in hur ofta den vill. På en offentlig server avvisar `login-throttle=4000` i `calcite.properties` ett försök från en adress som försökte för mindre än 4 sekunder sedan, och ber spelaren vänta en stund.

En adress kan också ha högst 32 öppna anslutningar där spelaren inte har gått med än, även förfrågningar från serverlistan. Fler än så stängs direkt, och loggen nämner det högst en gång i minuten för varje adress. En IPv6-adress räknas ihop med resten av sitt /48-nät. Spelare som har gått med räknas inte, så hur många som helst kan spela från samma adress. `pending-connections-per-address` sätter gränsen, och `0` betyder ingen gräns, som i vanilla.

`127.0.0.1` och adresserna i privata nätverk, även Tailscales `100.64.0.0/10`, har ingen gräns, eftersom en proxy eller tunnel som du själv kör kan ge alla spelare en sådan adress. Med `velocity-forwarding` på har ingen adress någon gräns. Om en proxy eller tunnel någon annanstans ger alla spelare en och samma publika adress bör du höja gränsen.

## Långsamma resurspaket {#slow-resource-packs}

Ett spel till och med 1.12.2, som ett plugin som [Refract](older-versions.md#calcite) släpper in, står stilla medan det läser in ett resurspaket och svarar inte förrän det är klart. På en långsam dator kan det ta längre tid än de 15 till 30 sekunder som vanilla väntar på svar. Därför väntar Calcite längre på en spelare på någon av de versionerna som har erbjudits ett paket.

| Inställning | Standard | Vad den styr |
| --- | --- | --- |
| `resource-pack-load-seconds` | `120` | Hur många sekunder Minecraft 1.12.2 och äldre, när ett plugin släpper in dem, får låta bli att svara medan de läser in ett resurspaket, från 0 till 600. Alla andra har samma tid som i vanilla, och med `0` har de det också |

Om anslutningen bryts under tiden kan spelaren se ut att vara online så länge. Från 1.13 svarar spelen medan de läser in, så de får ingen extra tid.

## Försenade rörelser {#late-moves}

När servern eller en spelares anslutning hackar till kommer flera av spelarens rörelser på en gång. Vanilla skickar då tillbaka den som är snabb, till exempel med en treudd med Virvelström eller elytra. Calcite godtar rörelserna om de inte är fler än spelaren hann med och ingen är längre än en enda rörelse får vara.

| Inställning | Standard | Vad den styr |
| --- | --- | --- |
| `late-move-ticks` | `10` | Hur många ticks av försenade rörelser som godtas på en gång, från 0 till 20. Ett högre tal gör det lättare för spelare med dålig anslutning, men låter modifierade klienter flytta sig längre på en gång. `0` kontrollerar rörelser precis som vanilla |

## Osignerad chatt {#unsigned-chat}

Med `enforce-secure-profile=true` måste varje chattmeddelande vara signerat av spelet hos den som skriver. Spelare på 1.19.2 och äldre, som ett plugin som [Refract](older-versions.md#calcite) släpper in, kan inte signera på ett sätt som går att kontrollera, så deras meddelanden avvisas.

| Inställning | Standard | Vad den styr |
| --- | --- | --- |
| `unsigned-chat-for-older-versions` | `false` | Låter spelare på 1.19.2 och äldre chatta utan att signera. Alla andra måste fortfarande signera |

Det här ger du upp:

- Vilken spelare som helst kan få det här genom att ansluta med en äldre version, eller med ett ändrat spel som säger att det är en. Med det här på väljer varje spelare själv om meddelandena ska signeras.
- Deras meddelanden kan inte anmälas till Mojang, och spelare kan inte dölja dem under ”Sociala interaktioner” i spelet. De når också spelare som har valt ”Visa endast säker chatt” eller har ett konto som bara tillåter chatt med vänner. Avstängningar, `/msg` och chattplugin fungerar som för alla andra.
- Bara serverns egen inloggning visar vem som skrev dem. Loggen märker deras chatt och `/me` med `[Not Secure]`. Viskningar och lagmeddelanden loggas inte.

Med `enforce-secure-profile=false` eller `online-mode=false` behöver ingen signera, och inställningen gör ingenting.

## Anti-xray {#anti-xray}

En x-ray-klient ritar världen utan sten, så den visar varje malm och nedgrävd kista som servern skickar. Calcites anti-xray slutar skicka det som ingen spelare kan se. Det är av som standard och finns i lager, som var och ett slås på i `calcite.properties`. De övriga kräver `hide-ores=true`.

- `hide-ores=true` skickar varje block som är värt att hitta, en malm, en kista eller annan behållare, en spawner och liknande, som är inmurat på alla sex sidor av hela, ogenomskinliga block, som dimensionens egen sten: en malm i granit som sten, en under y 0 i Övervärlden som djupskiffer. Det som inte är inmurat skickas som det är. När ett block bredvid ett dolt block bryts, bränns, sprängs eller knuffas bort, skickas det dolda blocket som det är i samma tick, så spelarna ser aldrig något fel. En dold kistas blockentitet skickas inte heller, och en sektions palett nämner aldrig en dold sort.
- `hide-ores-decoys=veins` lägger till små ådror av falsk malm här och där djupt i berget, av de sorter som genereras på den höjden; `full` skickar varje block av tillräckligt djupt berg som malm, de riktiga bland dem, så en x-ray-klient ser en vägg av malm. Ingenting inom 5 block från luft, en vätska eller ett block som en spelare kan se igenom är någonsin falskt, och de falska malmer som en grävning närmar sig skickas som det de är innan spelaren når dem, så gruvdrift visar aldrig någon.
- `hide-ores-raycast=true` döljer samma sorters block på grottväggar också, där inget dagsljus når dem. Varje spelare får de block som ligger inom 3 sektioner (48 block) från spelarens egen bara medan en linje från spelarens ögon når dem, och bortom det, ut till renderingsavståndet, de i grottorna som hänger ihop med spelarens. Det körs för varje spelare varje tick, på två bakgrundstrådar, så det är det dyra lagret.
- `hide-ores-extra-blocks` anger fler block att dölja, efter id, åtskilda med kommatecken.

Vad en chunk döljer beror bara på dess block, aldrig på vem som tittar, så dess paket räknas ut en gång, på trådarna som kodar paket, och delas av alla spelare det skickas till. Med anti-xray av är varje paket byte för byte det det var innan.

| Inställning | Standard | Vad den styr |
| --- | --- | --- |
| `hide-ores` | `false` | Skickar inmurade malmer, kistor, spawners och liknande som stenen runt dem |
| `hide-ores-decoys` | `false` | `false`, `veins` eller `full`: falska malmer djupt i berget. `true` läses som `veins` |
| `hide-ores-raycast` | `false` | Döljer dem på mörka grottväggar också, tills en spelare kan se dem |
| `hide-ores-extra-blocks` | tom | Fler block att dölja, efter id, åtskilda med kommatecken, som `vault,trial_spawner` |

En ändring börjar gälla vid nästa start, och servern säger vad som är på när den startar. Medan anti-xray är på har `/mspt` en rad med dess tid.

En plugin kan bara ändra de här fyra inställningarna i `calcite.properties`. Den måste begära `ore_settings` i `plugin.toml` och du måste bevilja behörigheten i `plugins/capabilities.toml`, även med `require-trusted-plugins=false` eller en betrodd plugin. Byt ut `oretools` mot pluginens id.

```toml
[plugins.oretools]
grant = ["ore_settings"]
```

Om behörigheten också står under `deny` nekas den. Starta om servern så att behörigheten börjar gälla. Kontrollera loggen för pluginens id och gamla och nya värden eller ett skrivfel. Sparade ändringar börjar gälla vid nästa start. Använd en befintlig, skrivbar `calcite.properties` i UTF-8 på högst 256 KiB. Definiera varje nyckel som ska ändras en enda gång och på en rad.

## Seed cracking {#seed-cracking}

En världs seed avgör var dess malmer, strukturer och loot finns. Den som känner till seeden, eller räknar ut den från det spelklienten ser, kan kartlägga hela världen offline och gå direkt till diamanterna, fästningarna och de forntida städerna. Calcite är öppen källkod, så hur den gör en värld av en seed är ingen hemlighet heller.

Med `seed-protection=true` i `calcite.properties` placerar Calcite malmer (även de stora järn- och kopparådrorna), andra features, strukturer, rummen och skatterna i dem, och loot som slumpas utan en egen seed, som belöningar från valv, fiske och drops, utifrån en hemlig nyckel i stället för seeden. Terräng, biomer och grottor följer fortfarande seeden, så världen ser ut och spelas likadant och spelarna märker ingenting. En känd eller knäckt seed säger då var kullarna är, men inte var något värdefullt finns. Det stoppar inte x-ray.

- Nyckeln skapas första gången servern startar med inställningen på, och sparas direkt i världsmappen som `data/calcite/worldgen_secret.dat`. Den skickas aldrig till spelare, loggas aldrig och visas aldrig. Säkerhetskopiera den med världen, och utelämna den från kopior av världen som du delar: med den kan vem som helst räkna ut placeringen igen.
- Bara chunkar som genereras medan den är på placeras på det här sättet. Om den slås på i en värld som har spelats förblir det som redan är genererat som det är. Nya chunkar bredvid gamla kan klippa en malmåder eller ett träd vid gränsen, som varje byte av seed skulle göra. `/locate` och enderögon hittar bara strukturer som placerats med nyckeln, så en by som genererats tidigare, i land som redan utforskats, hittas inte längre av dem.
- Om den stängs av igen följer nya chunkar seeden igen. Om den slås på igen fortsätter samma nyckel.
- Om nyckelfilen går förlorad skapar nästa start med inställningen på en ny nyckel, och nya chunkar placeras oberoende av de gamla. Om filen finns men inte går att läsa startar inte servern, och säger att du ska lägga tillbaka en kopia eller ta bort den.
- Världen förblir en vanlig värld: vanilla öppnar den, ignorerar nyckelfilen och genererar nya chunkar utifrån seeden.
- `/seed` visar fortfarande seeden för operatörer.
- Det kostar några mikrosekunder per chunk, och bara när chunkar genereras.

## Stora TNT-explosioner {#big-tnt-explosions}

När tusentals TNT exploderar samtidigt räknar vanilla ut varje explosion i den tick den ska ske i, och servern står still tills allt är klart. `tnt-max-tick-time=20` i `calcite.properties` håller den igång: när en tick har tagit 20 millisekunder väntar TNT som inte har haft sin tur till nästa tick.

- All TNT exploderar till slut, och explosioner knuffar fortfarande TNT som väntar. Det tar längre tid innan den sista exploderar, och spelarna ser TNT som väntar hänga i luften.
- Varje TNT väntar lika många tick som de andra, och TNT får alltid minst 5 millisekunder av en tick.
- Resten av ticken kommer efter TNT:n, så tickarna tar längre tid än inställningen säger. Därför passar 20 de flesta servrar, inte 50.
- Så länge all TNT får plats i den tid den har exploderar allt i samma tick som i vanilla. När den inte gör det kan en TNT-kanon missa. Låt inställningen vara av där det betyder mer än lagg.

Den är av som standard och gör ingenting medan servern spelar in det den tar emot.

## Laggmaskiner {#lag-machines}

Vissa maskiner byggs för att göra en server långsam, och vissa farmar gör det av misstag. Två inställningar i `calcite.properties` begränsar det som vanilla inte har någon gräns för. Båda är av som standard.

| Inställning | Standard | Vad den gör |
| --- | --- | --- |
| `vehicle-crowd-limit` | `0` | Hur många andra gruvvagnar och båtar var och en knuffar under en tick. I vanilla knuffar alla i en hög alla de andra, så dubbelt så många tar fyra gånger så lång tid. `24` passar de flesta servrar. `0` betyder ingen gräns |
| `falling-block-limit` | `0` | Hur många block, som sand, grus och städ, som kan falla samtidigt i en dimension. Fler stannar där de är tills andra har landat. `5000` passar de flesta servrar. `0` betyder ingen gräns |

- Med `vehicle-crowd-limit` går gruvvagnar och båtar över gränsen igenom varandra under den ticken. Färre på ett ställe beter sig som i vanilla.
- Med `falling-block-limit` faller all sand fortfarande, bara senare. Fram till gränsen faller block som i vanilla. En stalaktit som faller medan gränsen är nådd kan gå i bitar, och varje bit släpper ett föremål.

## Flera trådar {#multithreading}

Chunkar genereras, ljussätts, laddas och sparas på egna trådar, och det gäller även kodning och komprimering av paket. Med minst tre processorer fördelar servern också en del av varje tick på flera trådar i dimensioner där spelarna är långt ifrån varandra, ungefär 30 chunkar eller mer. Det gäller naturlig spawning, slumpmässiga tick som grödor som växer, regn och snö. Entiteterna körs alltid på en tråd, så inget ändras så länge alla är på samma ställe.

Då spawnar mobs och växer grödor enligt vanillas regler och lika ofta som i vanilla, men inte på exakt de platser vanilla skulle ha valt.

Vill du stänga av det sätter du `parallel-regions=false` i `calcite.properties` och startar om servern. Standardvärdet `auto` går efter hur många processorer servern får använda, och `true` slår på det även med en eller två. När servern startar loggar den `Parallella regioner: på` eller `Parallella regioner: av`.

## Språk {#language}

Calcites egna kommandon, meddelanden i spelet (meddelanden i snabbfältet om omstart och krasch, orsaker till återanslutning och uppgradering, besked om förgenerering), och Calcites konsolgränssnitt och serverloggar finns på engelska (`en`), förenklad kinesiska (`zh`), japanska (`ja`), spanska (`es`), brasiliansk portugisiska (`pt`), norskt bokmål (`nb`), svenska (`sv`), tyska (`de`) och polska (`pl`).

Som standard är `language=auto` i `calcite.properties`:

- Varje spelare i spelet ser Calcites meddelanden på sin Minecraft-klients språk, och på engelska om Calcite inte har det språket ännu.
- Interaktiva terminaler känner av systemets språk (`LC_ALL`, `LC_MESSAGES`, `LANG`); pipes, hostingpaneler och `logs/latest.log` förblir kompatibla med vanilla.
- `language=zh`, `ja`, `es`, `pt`, `nb`, `sv`, `de`, `pl` eller `en` (eller taggar som `zh-CN`, `pt-BR`, `nb-NO` och `sv-SE`) anger serverns språk uttryckligen.
- Operatörer och konsolen kan byta språk direkt med `/language [auto|en|zh|ja|es|pt|nb|sv|de|pl]`.
- Ett eget meddelande för omstart eller krasch som ändrats i `calcite.properties` behålls ordagrant i stället för att översättas.

## Heartbeat {#heartbeat}

För att räkna aktiva Calcite-servrar utan att samla in mätvärden skickar en server en liten HTTPS POST till `https://calcitemc.com/api/heartbeat` 3 minuter efter starten och sedan en gång i timmen. Förfrågan innehåller bara ett slumpmässigt UUID per installation, sparat i `cache/heartbeat-id`:

```json
{"id":"123e4567-e89b-42d3-a456-426614174000"}
```

Inget annat skickas: ingen information om operativsystem eller hårdvara, inget antal spelare eller namn, inget världsnamn, ingen MOTD, och ingen port eller adress. Mottagaren stänger av HTTP-åtkomstloggning, tar bort vidarebefordrade IP-huvuden och sparar bara `(id, last_seen)` för att räkna unika servrar som varit aktiva inom ett fönster på 90 minuter. Den sparar också det högsta antalet för varje dag. [Startsidan](https://calcitemc.com/sv) visar båda siffrorna.

Heartbeat körs på en bakgrundstråd med korta tidsgränser, misslyckas tyst utan nätverk och körs aldrig under `--replay` eller sessioner i testriggen. För att stänga av den, sätt `heartbeat=false` i `calcite.properties`.

## Uppdateringar och uppgraderingar {#updates-and-upgrades}

Calcite skiljer uppdateringar inom samma version från uppgraderingar till en annan Minecraft-version:

- `update` laddar ner den senaste nightlyn för din nuvarande Minecraft-version, eller den senaste stabila versionen om servern följer dem, kontrollerar dess SHA-256-kontrollsumma direkt mot `https://github.com/ellipog/calcite/releases/download/<tag>/SHA256SUMS`, sparar den nuvarande körbara filen och Wasmtime-biblioteket bredvid den som `calcite.prev` och `libwasmtime.so.prev` (på Windows `wasmtime.dll.prev` och `calcite.pdb.prev`, på macOS `libwasmtime.dylib.prev`), byter in de nya tillsammans och gör en hot restart utan att sparka ut spelare (på Linux och macOS; Windows byter namn på den körande `.exe`-filen och startar om rent). En version utan Wasmtime-bibliotek, som 26.3-versionerna, lämnar biblioteket bredvid servern som det är. Använd `update check` för en provkörning, `update <tag>` för en viss version, till exempel `update 1.0.0`, och `update rollback` för att lägga tillbaka den tidigare körbara filen och biblioteket. Efter en uppdatering som avbröts och ångrades är den körbara fil och det bibliotek som körs redan de från före uppdateringen, så `update rollback` säger att det inte finns någon uppdatering att återställa och låter dem vara. Om den senaste ändringen omfattade pluginer lägger `update rollback` också tillbaka `plugins/` och `plugins-data/` vid omstarten, och om den bara gällde pluginer låter den den körbara filen vara (se [Pluginer vid uppgraderingar och återställningar](../hosting.md#plugins-across-upgrades-and-rollbacks)). `update --plugins` uppdaterar också de installerade pluginerna. Den kontrollerar först den pluginkatalog som `calcite.properties` väljer (se [Pluginkatalogen](#the-plugin-directory)) och stoppar uppdateringen om den kontrollen misslyckas.
- `update channel` säger om servern följer nightlyer eller stabila versioner, och `update channel release` och `update channel nightly` byter. Det de ändrar är `update-channel` i `calcite.properties`, som är `auto` som standard: nightlyer på en nightly och stabila versioner på en stabil version. Bytet installerar ingenting i sig. Om servern kör en nightly med ändringar som den senaste stabila versionen inte har säger `update` det och installerar ingenting, om du inte lägger till `--force` ([Nightlyer och stabila versioner](start.md#nightlies-and-stable-releases)).
- `upgrade` (eller `upgrade <version>`) uppgraderar till en nyare Minecraft-version (nedgraderingar avvisas). Innan den säkerhetskopierar eller laddar ner något kontrollerar den varje plugin i `plugins/` mot målet: plugin-API:ts huvudversion i `api_version`, en fastlåst `mc_version` och fastlåsta `protocol`-nummer. Den listar varje plugin som inte passar och varför, och, på en egen rad, varje plugin den inte kan kontrollera eftersom målets plugin-API-version eller protokoll inte är känt, och stoppar sedan. Versioner från innan `releases.json` angav protokollet har inget, så mot en av dem stoppar en plugin som låser `protocol` den alltid. `upgrade <version> --force` fortsätter ändå; `--no-plugins` hoppar inte över kontrollen. Där pluginer körs som WASM laddar den sedan ner den nya versionen och kontrollerar att var och en fortfarande går att kompilera med den versionens Wasmtime-bibliotek. Om det inte går för någon av dem stoppar uppgraderingen, och `--force` hoppar inte över det. Som standard tar den sedan en ögonblicksbild av världsmappen till `backups/pre-upgrade-<from>-<timestamp>/` och, där det finns pluginer, av `plugins/` och `plugins-data/` till `backups/pre-upgrade-<from>-<timestamp>-plugins/` (`--no-backup` hoppar över båda), kopplar bort spelarna med meddelandet om den nya versionen och startar den uppgraderade körbara filen. Pluginuppdateringar är inte en del av en uppgradering ännu. Använd `upgrade check` för att lista nyare Minecraft-versioner.

En Legacy-version för x86-64-v2 (se [Ladda ner en nightly](start.md#download-a-nightly)) uppdaterar och uppgraderar bara till Legacy-versioner. När versionen den skulle installera saknar Legacy-arkiv stoppar `update` och `upgrade` med ett meddelande innan de säkerhetskopierar eller laddar ner något, och installerar aldrig standardversionen för x86-64-v3, som kräver AVX2.

Sökningen efter versioner läser `https://calcitemc.com/api/releases.json`, så att servrar på delade IP-adresser hos hostingföretag undviker GitHubs gräns för API-anrop, medan alla arkiv och kontrollsummor laddas ner direkt från GitHub Releases.

Bara `upgrade` går över till en nyare Minecraft-version. `update` kan köras av sig självt, med två inställningar i `calcite.properties`:

- `auto-update` är `check` som standard, vilket säger till i konsolen när det finns en nyare version. `apply` installerar den, och `off` gör ingetdera. Den söker 15 sekunder efter starten och sedan var 6:e timme. Där miljövariabeln `CI` eller `GITHUB_ACTIONS` är satt är den av.
- `auto-update-when` är `anytime` som standard. Med `empty` väntar `apply` tills ingen är inloggad.

Från RCON kräver `update` och `upgrade` `restart-into-from-rcon=true`, men inte `update check`, `upgrade check` och `update channel` utan något efter.

## Pluginer {#plugins}

Pluginer kan visa virtuella HUD-element för utvalda spelare utan att ändra världens resultattavla.

Standardvärdet `plugin-reload-registry-policy=refuse` kräver `/restart` för ändringar i synkade register. Sätt `reconfigure` för att tillåta nya poster och [kompatibla ändringar av föremål](../plugins/registries.md#items-on-vanilla-clients) utan att koppla bort spelare. Befintliga id:n, intervall för blocktillstånd och handtag förblir desamma. Pluginen kan också ersätta, inaktivera eller återställa egna föremål som bygger på vanilla-föremål. Övriga ändringar i befintliga poster, med undantag för pluginens egna recept, och ändringar av nätverkskrokar kräver fortfarande `/restart`. Omladdningar nekas under inspelning eller uppspelning.

Med `reconfigure` kan en plugin lägga till, ändra eller ta bort egna [recept](../plugins/registries.md#recipes) vid `/plugin reload`. Om bara recepten ändras kan spelarna fortsätta utan att klienten konfigureras om.

För en plugin som exporterar tjänster kontrollerar en [omladdning under drift](../plugins/reloading.md#services) också om den nya versionen kan behålla de handtag som dess anropare använder.

`/plugin install <id>` installerar en plugin från butiken: se [Installera pluginer](installing-plugins.md). Vill du lägga in en själv lägger du den i `plugins/`, bredvid `server.properties`:

| Vad | Läses in som |
| --- | --- |
| `name.calcite` | En zip med `plugin.toml` och en eller flera byggen: `plugin.wasm`, native bibliotek under `native/` eller källkod under `src/`. `data/` och `assets/` är valfria |
| `name.wasm` | En lös WASM-modul med ett valfritt manifest `name.toml` bredvid |
| `name.so`, `name.dll`, `name.dylib` | Ett native bibliotek, med sin `plugin.toml` som `name.toml` bredvid, där den har en |
| En mapp med `plugin.toml` och `calx.toml` | Betrodd källkod, byggd när `compile-source-plugins` är på eller servern körs med `--dev`, och cachad i `cache/plugins/` |

Installera en WASM-plugin **på ett enda sätt**: lägg `plugins/hello.calcite` med bara `plugin.toml` och `plugin.wasm` i roten av zip-filen, eller lägg `plugins/hello.wasm` och `plugins/hello.toml` bredvid varandra.

Som standard kör en plugin som inte står i `trusted-plugins` sin `plugin.wasm` om den finns, och annars sitt matchande native bygge. En listad plugin föredrar det native bygge som matchar serverns operativsystem och processor (till exempel `native/linux-x64.so`). Utan en native matchning använder den `plugin.wasm` om den finns.

Sätt `require-trusted-plugins=true` för strikt läge: avvisa förbyggda native bibliotek som inte är listade, kräv uttryckliga tilldelningar i `plugins/capabilities.toml` för utökade behörigheter, och läs bara in paketerade `data/`-paket från betrodda native pluginer. I det läget avvisas ett olistat paket med ett matchande native bygge, även om det innehåller `plugin.wasm`, om inte `wasm-plugins` väljer WASM.

För att köra en plugins `plugin.wasm` i stället, lägg till dess id i `wasm-plugins` (kommaseparerat). Den körs då på WASM även där den har ett native bygge eller inte står i `trusted-plugins`, och en listad plugin utan `plugin.wasm` läses inte in. `wasm-plugins=*` gör samma sak för varje plugin med en `plugin.wasm`. En plugin utan en läses in som den skulle utan inställningen, och konsolen varnar en gång om den körs native. `*` och id:n kan kombineras: ett listat id utan `plugin.wasm` avvisas fortfarande.

En plugin som tvingas till WASM behåller sina behörigheter: under `require-trusted-plugins=true` får en betrodd plugin fortfarande alla behörigheter den ber om utom `session_op`, `action_audit`, `udp_listen`, `tcp_listen`, `mine_from_origin`, `mining_observer`, `visibility_control`, `reserved_loot`, `ore_settings`, `pause_hold`, `mine_as_player` och `protect_mining`, som native, och var och en av dem fungerar på WASM. Dess `data/`-paket läses inte in, eftersom bara native pluginer läser in ett paketerat `data/`-paket. Den körs också annorlunda:

- `usize` och `isize` är 32 bitar, inte 64.
- `plugin-heap-mb` begränsar minnet för var och en av dess instanser i stället för vad ett anrop håller, och det minnet finns kvar mellan anropen och krymper aldrig. Dess anrop delar en instans, och en terrängplugin har upp till 16 till för sina steg i världsgenereringen.
- Ett anrop som går över sin tidsbudget stoppas där det är, ungefär 1 ms efter (16 ms på Windows). Ett native anrop stoppas bara när dess bränsle tar slut, där det byggts med bränsle, och ett som returnerar för sent räknas som ett fel.
- Efter en panik, en trap eller ett anrop som stoppats över sin budget körs pluginens nästa anrop i en ny instans, så allt den hade i sitt eget minne är borta. Det som servern förvarar åt den, som dess data och uppgifter, finns kvar. En plugin som begär `hold_tick`, som de som är konverterade från Java, startas om från början när ticken är slut och förlorar det den inte hade sparat.

En uppspelning kör pluginerna i `plugins/` med nuvarande `calcite.properties`, oavsett vad inspelningen körde. En uppspelning av en inspelning med en annan `wasm-plugins` stämmer bara där båda byggena beter sig likadant.

Wasmtime är ett delat bibliotek, skilt från pluginmanifestet. När den första WASM-pluginen läses in kontrollerar servern filen som `CALCITE_WASMTIME` anger, och letar sedan bredvid serverns körbara fil efter `libwasmtime.so`, `wasmtime.dll` eller `libwasmtime.dylib`. Den laddar inte ner Wasmtime automatiskt.

Paket måste ha unika namn på posterna och rymmas inom 512 MiB både på disk och uppackade. Varje uppackad post får vara högst 128 MiB, men 256 MiB för `plugin.wasm` och 1 MiB för `plugin.toml`. En native plugin kan logga upp till 128 rader och 64 KiB per anrop, inklusive radbrytningar inuti meddelanden.

De läses parallellt när servern startar och läses in i den ordning deras beroenden kräver, och konsolen säger hur lång tid var och en tog. Ett pluginanrop som får panik eller går över `plugin-tick-budget-ms` stoppas utan att servern stoppas, och lämnar en rapport i `crash-reports/plugin-<time>-<id>.txt`. Efter `plugin-fault-limit` sådana fel inom `plugin-fault-window-seconds` inaktiveras pluginen, och operatörerna får veta det i chatten. Med `plugin-fault-limit=0` inaktiveras ingen, och `fault-limit` i `plugins/capabilities.toml` sätter gränsen för en enda plugin ([Krascher](../plugins/capabilities-and-budgets.md#faults)). Om pluginen som styr behörigheterna inaktiveras behåller bara operatörer på nivå 4 de tillgängliga pluginbehörigheterna tills den laddas igen eller en annan plugin tar över. Med `plugin-permission-fallback=true` gäller standardvärdet för varje behörighet. Spelare kan då få behörigheter som de tidigare nekats. Samma regel gäller om `permissions` i `plugins/overrides.toml` anger ett giltigt plugin-id men ingen plugin tar hand om behörigheterna. Om det händer vid start skriver Calcite en varning i loggen. Starta om servern när du har rättat valet. Calcite kontrollerar valet vid start och när en plugin tar över, behåller eller lämnar ifrån sig ansvaret vid omladdning.

Budgetar räknar den CPU-tid som en plugins anrop tar på sin tråd, så tid som datorn lägger på annat arbete, som när den är överbelastad eller swappar, räknas inte mot pluginen. Vid fyra gånger budgeten i verklig tid, och aldrig mindre än väntetidsgränsen, har en plugin gått över den oavsett CPU-tid, vilket fångar en som sover eller väntar på ett lås eller I/O. Väntetidsgränsen är `plugin-call-wait-ms` i `calcite.properties` (1000 ms som standard, 50 till 10000), och `wait-ms` under `[plugins.<id>]` i `plugins/capabilities.toml` ställer in den för en plugin. Pluginer som får hålla upp ticken och live-instanser behåller sin längre gräns. På Linux och Windows räknas inte den tid som maskinen höll tillbaka tråden in i den verkliga tiden, som när alla processorer är upptagna eller en containers CPU-gräns är förbrukad. På Windows räknas den in om tråden också sov eller väntade på något ungefär samtidigt, och på macOS räknas den alltid in, eftersom de inte säger hur länge det var. Ett anrop som servern stoppar för att hålla sin egen tidsgräns för ticken, innan pluginens budget är slut, får sina effekter kastade men räknas inte som ett fel. `plugin-worldgen-budget-ms` (500 som standard) är budgeten för varje steg av en chunk som en plugin genererar.

`plugin-terrain-tickets` begränsar det totala antalet väntande och aktiva [terrängbegäranden](../plugins/api/world.md#terrain_request) för alla pluginer. Standardvärdet är 16 och minimivärdet är 1. Varje biljett väntar i upp till 100 tickar på att dess chunk ska bli färdiginläst. När chunken är färdiginläst styr `plugin-terrain-ready-ticks` (standard 100, minst 1) hur länge biljetten förblir aktiv: värden på 100 eller lägre begränsar den återstående livstiden utan att förlänga den, medan värden över 100 håller den färdiga chunken inläst i så många tickar. Korta livstider passar bakgrundsgenerering men kan ladda ur en chunk innan en plugin hinner läsa den. Att höja någon av inställningarna låter fler chunkar förbli inlästa eller genereras samtidigt och kan öka minnesanvändningen och världens storlek.

Som standard (`require-trusted-plugins=false`) beviljar Calcite de kända behörigheterna i `plugin.toml` utom `ore_settings`, `pause_hold` och de som står under `deny`. Calcite loggar beviljade utökade behörigheter vid start. Med `require-trusted-plugins=true` ges utökade behörigheter i `plugins/capabilities.toml`, som också kan återkalla behörigheter eller ge en plugin egna budgetar (om filen finns men inte går att läsa eller tolka läses inga pluginer in förrän den är rättad):

```toml
[plugins.homes]
grant = ["console"]
deny = ["files"]
tick-budget-ms = 20
heap-mb = 512
```

En plugin som exporterar tjänster körs i andra pluginers anrop, och vilken plugin som helst kan anropa den. Varje anrop till en tjänst stoppas vid sitt tak, det minsta av tjänstens tickbudget och det anroparen har kvar minus 1 ms, och anroparen debiteras högst det. En tjänst vars CPU-tid slutar mer än 2 ms efter taket är den som har felat, inte anroparen (18 ms för en WebAssembly-tjänst på Windows), och detsamma gäller en som tar mer än fyra gånger sitt tak i verklig tid, och minst väntetidsgränsen. Den gränsen för verklig tid räknar också verklig tid för tjänstens egna tjänster, och är aldrig mer än vad anroparen har kvar av sin egen gräns för verklig tid (fyra gånger tickbudgeten eller väntetidsgränsen, det största), som verklig tid för anroparens tidigare tjänster räknas mot, och aldrig mindre än 2 ms efter taket. En anropare som inte har något kvar av den får sina tjänsteanrop avvisade. Ticken väntar dock på att tjänsten stoppas: en WebAssembly-tjänst stoppas inom ungefär 1 ms efter sitt tak, eller 16 ms på Windows, där systemets timer går i steg om 15,6 ms, och en native tjänst när dess bränsle tar slut, senare ju långsammare dess kod körs för sitt bränsle. En tjänst som felar genom att gå längre över sitt tak, som en native tjänst som sover, håller upp ticken längre varje gång, tills dess fel inaktiverar den: med standardvärdena efter 5 på en minut.

Att öppna ett förbyggt native bibliotek kan köra kod innan Calcite kan granska det. Native kod körs i serverprocessen utan sandlåda, även om pluginen inte är listad. Calcite varnar när den läser in ett olistat native bibliotek och loggar eventuella utökade behörigheter som beviljas automatiskt när `require-trusted-plugins=false`. Lägg bara till ett id i `trusted-plugins` om du litar på dess binärfil. I strikt läge (`require-trusted-plugins=true`) får olistade pluginer bara de 9 behörigheter som ges på begäran eller uttryckliga poster i `plugins/capabilities.toml`, medan listade pluginer får alla behörigheter de ber om utom `session_op`, `action_audit`, `udp_listen`, `tcp_listen`, `mine_from_origin`, `mining_observer`, `visibility_control`, `reserved_loot`, `ore_settings`, `pause_hold`, `mine_as_player` och `protect_mining`, som kräver uttryckliga tilldelningar i `plugins/capabilities.toml`.

För utveckling, lägg bara till id:n vars källkod du litar på i `trusted-source-plugins` (kommaseparerat). Det tillåter byggen med `--safe-only` utan att ge extra värdbehörigheter eller tillåta förbyggda bibliotek. Det är ingen sandlåda: även en hjälpmodul kan skriva filer eller stoppa servern. Källkod som använder `unsafe`, `extern`, C (`[c]`) eller extra beroenden kräver `trusted-plugins` i stället.

Varken `--dev` eller `compile-source-plugins` ger förtroende. Calcite kontrollerar förtroende för mappar, paketerad källkod och cachade byggen, och kontrollerar cachade bibliotek mot byggposten. Håll `plugins/` och `cache/plugins/` under serverns kontroll. `cache/plugins/compiled/` innehåller den kompilerade koden för WebAssembly-plugins, så att de inte kompileras om vid varje start. Mappen tar upp till tre gånger så mycket plats som deras `.wasm`-filer och kan tas bort när servern är stoppad. En plugin som kraschar servern stannar i karantän tills `quarantine release <id>`.

[Kameror och gränser](../plugins/virtual-objects.md#camera-and-border) gäller per spelare. [Ljud och partiklar](../plugins/worlds-and-blocks.md) kan riktas mot en spelare eller spelare i närheten.

### Resurspaket för pluginer {#plugin-resource-packs}

Pluginer kan ge spelarna resurspaket på två sätt. Spelarna laddar ner båda från spelets egen port, så du behöver inte ställa in något.

**Paketet som görs av pluginernas `assets/`-mappar** erbjuds varje spelare som ansluter, separat från serverns `resource-pack`. Spelaren kan tacka nej. Calcite slår ihop `assets/` från aktiverade pluginers paket eller källmappar. Om två pluginer har samma sökväg vinner den som lästes in sist, och Calcite loggar konflikten. När en plugin har lästs in på nytt, och efter en hot restart, får de spelare som är inne ett nytt paket bara om innehållet har ändrats. Vanillas `/reload` bygger inte om det. Vill du inte ha paketet sätter du `plugin-resource-pack-assets` till `false`.

**Paket som en plugin publicerar** medan servern körs går till de spelare som pluginen ger adressen till. Skriver du pluginer, se [Resurspaket](../plugins/resource-packs.md).

Calcite har en kopia av varje paket som delas från spelets port, i `cache/plugins/packs/`, och tar bort den när paketet ersätts eller dras tillbaka, pluginen slutar köras eller servern stoppas. Tar du bort en plugin blir inga kopior kvar. De här inställningarna i `calcite.properties` gäller för paketen:

| Inställning | Standard | Vad den styr |
| --- | --- | --- |
| `plugin-resource-pack-assets` | `true` | Om spelarna erbjuds paketet som görs av pluginernas `assets/`-mappar |
| `plugin-resource-pack-url` | tom | Början på adressen till alla paket. Använd den när spelarna inte kan ladda ner från adressen de ansluter med. Spelets port svarar på förfrågningar under den, eller adressen i `plugin-resource-pack-bind` om den är satt |
| `plugin-resource-pack-bind` | tom | En egen adress och port för paketen, till exempel `127.0.0.1:8660`, för en webbserver eller omvänd proxy som skickar förfrågningarna vidare dit. Sätt också `plugin-resource-pack-url` till adressen som spelarna når. Proxyn måste skicka URL:ens sökväg vidare oförändrad |
| `plugin-resource-pack-downloads-per-address` | `16` | Hur många paket en IP-adress kan ladda ner samtidigt från spelets port. `0` betyder ingen gräns |

- **Velocity:** Klienterna ansluter till proxyn, som inte kan dela ut paket. Innan du sätter `plugin-resource-pack-url` erbjuds spelarna inte paketet som görs av `assets/`-mapparna, och pluginer får ingen adress till sina. Ange en adress som går direkt till den här servern, till exempel `http://203.0.113.5:25566/`, eller en webbserver som skickar förfrågningarna vidare till den.
- **Tunnlar och andra TCP-proxyer:** Du behöver inte ställa in något om de skickar anslutningarna vidare oförändrade. Om alla spelare ser ut att komma från samma IP-adress höjer du `plugin-resource-pack-downloads-per-address` eller sätter den till `0`. Om de bara släpper igenom Minecraft-trafik misslyckas nedladdningarna, och då behöver du `plugin-resource-pack-url`.
- **Bandbredd:** Nedladdningarna delar serverns anslutning med spelet. Tillsammans får de högst 80 MiB per sekund, och högst 256 kan pågå samtidigt. Det är den gränsen som skyddar servern. Gränsen per adress hindrar bara en enskild klient från att ta alla platser.
- **Omstarter:** När `crash-keep-players` är på fortsätter en nedladdning genom en hot restart. Annars bryts den, och spelaren måste börja om.
- **Åtkomst:** Spelets port skickar paketen över HTTP utan kryptering, och alla som har adressen till ett paket kan ladda ner det.

### Pluginer som konverterats från Java {#plugins-converted-from-java}

En plugin som gjorts av en Java-plugin för Paper har `follows = "paper"` i sin `plugin.toml`, och det är konverteraren som skriver det. Medan en sådan plugin körs gör servern det här som Paper:

| Vad | I spelet | Som på Paper |
| --- | --- | --- |
| Vad de andra får veta när en spelare sparkas ut | Namnet går att klicka på | Namnet är vanlig text |
| Namnet på den som skriver i chatten | Namnet går att klicka på | Namnet är vanlig text |
| När en spelare först kom in och senast loggade in | Sparas inte | Sparas i spelarens fil, i `bukkit` och `Paper` |
| Rutan i snabbfältet som en spelare har vald efter att ha dött och återuppstått | Den första | Den de hade vald |
| Hur långt en spelare har gått sedan sitt senaste fotsteg, efter att ha dött och återuppstått | Räknas från noll | Räknas vidare |
| Vad spelarens klient får tillsammans med inventariet när spelaren återuppstår eller byter värld | Inga attribut | Spelarens attribut också |
| Det en spelare behöll när de dog, med `keepInventory`, för framsteg om föremål i inventariet | Räknas som nytt när spelaren återuppstår | Räknas inte som nytt |
| Selektorer, poäng och data i en bok när den öppnas eller läggs på en läspulpet | De byts ut mot sina värden och boken märks som klar | Boken förblir som den är |
| Vad `/time` och sömn ändrar i en värld som ett plugin har gett en egen tid | Tiden i den världen och den som alla andra världar delar | Bara tiden i den världen |
| Rida på en spelare | Inget kan det | En plugin kan låta en spelare eller en entitet göra det |
| Ett monster som ett sådant plugin skapar på svårighetsgraden Fridfull | Det kan inte skapas | Det skapas och är borta en tick senare |
| Var en spelare hamnar när de kliver av det de rider på | Plugins får inte veta det | Plugins får veta det som en teleportering och kan neka den eller välja en annan plats |
| Vad en spelare får veta om ett kommando som inte går att läsa | Två meddelanden | Ett meddelande med båda raderna |
| Förslag till ett kommando när det inte finns några | Ett tomt svar | Inget svar |
| En spelare som är död och inte har återuppstått | Kan chatta och köra kommandon | Kan inte |
| Det som först kommer ut i världen när en mobb dör | Dess föremål | Dess erfarenhet |
| Det som kommer först när en spelare dör | Meddelandet, sedan föremålen | Föremålen, sedan meddelandet |
| En meny som är öppen när spelaren dör | Är öppen tills kroppen försvinner, en sekund senare | Stängs genast, och det som är på markören eller i ett tillverkningsrutnät kastas |
| Skadan från en kastad treudd som har en egen `damage` sparad | 8, före förtrollningar | Det som är sparat, före förtrollningar |
| Vem som får rättigheterna när `/op` nämner någon som inte har varit inne än, på en server som inte kontrollerar konton | Den som har namnet med små bokstäver | Den som har namnet precis som det skrivs |
| Var andra hör att ett block placeras | Vid det nya blocket | Vid blocket som klickades |
| UUID:t för en ny värld som ett sådant plugin skapar | Alltid detsamma för en värld med det namnet | Ett slumpat, som sparas i världens mapp |
| En kopia av en öppen världs mapp som fortfarande har den världens UUID | Ett plugin kan öppna den | Den öppnas inte, och konsolen säger varför |
| Det ett plugin lägger i en spelares hand, eller tar ur den, när ett block är på väg att gå sönder | Ändras när blocket har gått sönder | Ändras först: blocket släpper efter det som finns i handen då, och det slits |
| Det ett plugin lägger i en spelares inventarium när ett av föremålen slits eller repareras | Det kan inte lägga något där då | Det ligger där innan föremålet slits eller repareras |
| Vad ett kastat föremål, ett eldklot, ett shulkerskott eller en raket gör vid ett block när ett sådant plugin avbryter träffen | Försvinner utan verkan, och en raket flyger vidare | Verkar som alltid, och bara blocket lämnas som det är |
| Tiderna för en ugn eller ett brygdställ som ett plugin sätter genom menyn en spelare har öppen | Visas bara, tills blocket skickar sina egna en tick senare | Sätts i blocket, som fortsätter därifrån |
| Vad andra får om en shulkerlåda, en kista, en bunt eller ett laddat armborst som någon håller eller bär, eller som ligger på marken eller hänger i en ram | Allt som finns i den | En tom låda, en bunt med papper efter hur full den är och ett armborst med en vanlig pil eller raket. Den som har föremålet i inventariet ser allt |
| Vad en spelares klient får veta när rustningen eller den andra handen ändras medan en meny är öppen | Ingenting förrän menyn stängs | Varje ändring, en tick senare |
| Namnet en spelare visas med | Det som spelaren kom in med | Ett plugin kan ändra det tills spelaren går. Rättigheter och sparade data hör fortfarande till spelarens eget konto |

Allt annat är som i spelet, och på en server utan en sådan plugin är det här det också. Sätt `follow-paper=false` i `calcite.properties` för att behålla även det här som i spelet. Standard är `true`. En konverterad plugin som räknar med något av det kan då bete sig annorlunda än på Paper.

Vissa pluginer behöver varandra. Några använder en annan plugins klasser, och några frågar andra pluginer innan de gör vissa saker själva. En som fäller hela träd frågar om varje block, så att en plugin som skyddar mark kan säga nej. På Calcite fungerar båda delarna bara inom ett paket, så om de konverteras var för sig har den första sönder block på skyddad mark. För att konvertera alla pluginer på en server lägger du deras jar-filer i en mapp och kör `calx tools/jar2calcite.calx MAPP --each plugins`. Pluginer som behöver varandra hamnar då i samma paket, och var och en av de andra får sitt eget. Konverteraren säger vilka som hamnar tillsammans och varför, och vilka pluginer som fortfarande inte tillfrågas om något. Serverns logg nämner dem också.

När du ska uppdatera en plugin som ligger i ett paket med andra byter du ut den gamla jar-filen mot den nya och kör samma kommando igen, eftersom alla pluginer i ett paket måste konverteras tillsammans. Ett anrop som tar för lång tid avslutas med ett fel i loggen, och pluginerna fortsätter. Som standard sker det efter 12,5 sekunder, hälften av `crash-hang-seconds`. På en långsam maskin med tunga pluginer sätter du `crash-hang-seconds=60` i `calcite.properties`, och ett anrop kan ta 30 sekunder. Spelare vars klient inte hör något på 30 sekunder tappar fortfarande anslutningen. Om en av dem kraschar, eller om anropet inte tar slut då heller, stannar alla i paketet tills du laddar om det. Ett paket rymmer högst 256 MiB kod. Om alla pluginer som frågar varandra inte får plats hålls först de som frågar om block ihop, sedan de som frågar om skada och teleportering. Med tillägget `--apart` delar bara pluginer som behöver varandras klasser paket. För att lägga alla pluginer i ett paket kör du `calx tools/jar2calcite.calx MAPP plugins/converted.calcite`. Det tar mer minne och längre tid att läsa in.

Första starten med en ny eller uppdaterad plugin kompilerar den, och det tar längre tid och kräver mer minne än senare starter. Sex pluginer tog ungefär 30 sekunder på en i9-13900K med 8 trådar, och som mest 0,8 GiB med var sitt paket. I ett enda paket tog de ungefär 40 sekunder och 2 GiB. Senare starter tog under en sekund och som mest 0,4 GiB. Loggen varnar innan servern kompilerar en plugin som behöver mer minne än vad som är ledigt.

Om loggen säger att en plugin konverterades med en äldre konverterare ska du konvertera dess jar igen.

### Webbsidor från pluginer {#plugin-web-pages}

Pluginer med behörigheten `web` kan ha webbsidor, till exempel en karta, på adressen som spelarna ansluter till: `http://play.example.com:25565`. Sidorna finns på spelets egen port, så du behöver inte öppna någon annan. Gör du pluginer, se [Webbsidor](../plugins/web-pages.md).

| Inställning | Standard | Vad den styr |
| --- | --- | --- |
| `plugin-web` | `true` | Om pluginer får ha webbsidor |
| `plugin-web-url` | tom | Var webbläsare hittar sidorna. Använd den när de inte kan använda adressen som spelarna ansluter till. Länkarna som pluginer ger börjar med den. Har den en sökväg måste det som skickar vidare förfrågningarna ta bort sökvägen |
| `plugin-web-bind` | tom | En egen adress och port för sidorna, till exempel `0.0.0.0:8100`. Är den tom finns sidorna på spelets port. Om bara den här maskinen når adressen måste du också sätta `plugin-web-url` |
| `plugin-web-connections-per-address` | `32` | Hur många anslutningar en offentlig IP-adress får ha till sidorna samtidigt. `0` betyder ingen gräns |

- **HTTPS:** Sidorna skickas över HTTP utan kryptering, så alla på vägen kan läsa dem, även inloggningar. Vill du ha HTTPS ställer du en webbserver som Caddy eller nginx framför. Låt den skicka vidare förfrågningarna till spelets port eller till `plugin-web-bind`, med `Host`-headern oförändrad, och sätt `plugin-web-url` till dess `https://`-adress. Då ser alla besökare ut att komma från webbservern.
- **Velocity:** Webbläsare når inte sidorna genom proxyn. Sätt `plugin-web-url` till en adress som går direkt till den här servern, eller till en webbserver som skickar vidare förfrågningarna till den.
- **Säkerhet:** En plugin med `web` väljer ett program på den här maskinen som besökare då kan nå. Med `require-trusted-plugins=true` får bara pluginer i `trusted-plugins`, och de som du ger behörigheten, göra det.
- **Belastning:** Sidorna har en egen tråd, så besökare gör inte spelet långsammare, men de delar serverns bandbredd. Alla sidor har tillsammans högst 1000 anslutningar och 64 MiB minne för det som väntar på att skickas. På Linux och macOS använder varje anslutning två filbeskrivare. Calcite höjer sin egen gräns för dem, men det får plats färre anslutningar där `ulimit -Hn` är under 2512.
- **Omstart:** När `crash-keep-players` är på är sidorna uppe genom en krasch och en hot restart på Linux och macOS. Annars bryts öppna sidor, och webbläsarna måste ansluta igen.
- **Windows:** Sidor på spelets port kan få vänta på ett tick som tar lång tid. Med `plugin-web-bind` slipper de det.

### AI-agenter {#ai-agents}

Med `agent-tools=true` kan AI-agenter som Claude Code och Codex använda servern över MCP, var och en med sin egen nyckel. Det är av som standard.

1. Sätt `agent-tools=true` och starta om. Loggen säger var agenterna ansluter: `http://localhost:25585/mcp`, eller på `management-server-port` om du har satt en.
2. Skriv `agents add <name> <level>` i konsolen. Nyckeln skrivs till `agents/<name>.key`.
3. Ge agenten adressen, och nyckeln som bearer-token: `Authorization: Bearer <key>`.

Nivån är `look`, `play` eller `full`. Varje nivå har också verktygen från nivåerna före.

- **`look`** visar hur det går för servern och vilka som är inne, ticktider, minne och vad varje plugin kostar, loggen och inställningarna, och blocken, entiteterna och en karta över ett område. Den ändrar ingenting.
- **`play`** har också en egen spelare, som heter `AI-<name>`, och som går med, ser sig omkring, går, chattar, bryter och placerar block, använder föremål, slåss, öppnar behållare och tillverkar saker. Den behöver inget Minecraft-konto och kontrolleras inte mot vitlistan, men du kan sparka ut den och stänga av den. Den tar ingen spelares plats, och ingen behöver vänta på att den sover. Högst 8 spelar samtidigt. Varje agent har en spelare, så lägg till en agent till om du behöver två. Den lämnar när agenten inte har använt den på 10 minuter, och när servern startar om eller går tillbaka till ett ögonblick. Spelaren ser inte genom väggar, men verktygen i `look` gör det.
- **`full`** kör kommandon som konsolen gör, ändrar inställningar och kör ticks. Ge den bara till en agent som du skulle låta använda konsolen. Operatörer får veta vad kommandona gör. Agenten kan inte använda `/agents`. Som över RCON kan den bara uppdatera Calcite och ändra plugins med `restart-into-from-rcon=true`. Den kan också [spara ett ögonblick](#moments) av servern och gå tillbaka till det.
- **Plugins:** Med `full` kan en agent också skriva plugins i Calx, bygga dem och lägga dem på servern. Då måste [Calx](https://calxlang.com) finnas på datorn som servern körs på. En plugin kan ändra allt i spelet, så ge `full` bara till en agent som du skulle lita på med hela servern. Agenternas plugins körs som WebAssembly i en sandlåda, och källkoden ligger i `agents/plugins/`. En ny plugin startar vid nästa omstart. De här verktygen rör inte dina andra plugins. Det här kräver inte `restart-into-from-rcon`.

- **Vilka som kan ansluta:** Bara program på den här datorn. För andra sätter du `management-server-host` till en adress de når och `management-server-tls-keystore` till ditt certifikat. Utan TLS kan agenter inte ansluta där.
- **Med hanteringsservern på:** Agenterna använder dess adress och port. Sätt `management-server-port`, eftersom 0 väljer en ny vid varje start.
- **Logg:** Det varje agent gör står i `logs/agents/<name>.log`.
- **Hemligheter:** Agenter ser aldrig lösenord eller nycklar. Text som spelare har skrivit är märkt som deras, så att en agent kan skilja den från din. Resten av loggen och inställningarna ser de, till exempel spelarnas IP-adresser och världens seed.
- **Ta bort en:** `agents remove <name>`. Nyckeln slutar fungera direkt.

### Ögonblick {#moments}

`/moment save <name>` sparar hela servern som den är nu: alla dimensioner, spelarna och det plugins sparar. `/moment back <name>` sätter tillbaka servern dit medan spelarna fortfarande är anslutna. De ser en laddningsskärm. Det är för att prova något och ångra det, och kräver behörighetsnivå 4 eller konsolen.

- **Efteråt:** Spelet är fryst tills `/tick unfreeze`. Använd `/moment back <name> run` för att låta det gå direkt.
- **Det här förblir som det är nu:** Calcite, plugins och deras `config.toml`, inställningarna, operatörer, vitlistan, avstängningar och agenter.
- **Ångra:** Servern som den var innan behålls som ögonblicket `before-going-back`. Nästa gång du går tillbaka ersätts det.
- **Det här kan inte ångras:** Det ett plugin gjorde över nätet och filer som ett native plugin har för sig själv. `save_moment` och `list_moments` talar om för en agent vilka plugins som kan ha gjort det.
- **Det här börjar om:** Vad en mob var ute efter, en öppen kista eller ett halvt förstört block, som efter en omstart.
- **Utrymme:** Ögonblicken ligger i mappen `moments`, högst 10, och `before-going-back` därutöver. Filer som inte ändrats delas mellan dem där disken klarar det. 1 GB måste vara ledigt efteråt.
- **När det nekas:** Ett lagringsplugin har serverns värld, indata spelas in, disken är för full, eller en mapp som måste flyttas har en länk i sig eller är en egen disk. Att gå tillbaka nekas också om ögonblicket är från en annan värld eller Minecraft-version, eller om ett plugin som gjorde terrängen saknas.
- **På Windows, och med `hot-restart=false`:** Servern stannar och startar igen för att gå tillbaka, så spelarna måste ansluta på nytt. Med `crash-guard=false` kan den inte det.

Ögonblick är inte säkerhetskopior, eftersom de ligger på samma disk som världen.

### Pluginkatalogen {#the-plugin-directory}

`update --plugins` hämtar en signerad nyckellista och ett index från en pluginkatalog. Den uppdaterar installerade `.calcite`-paket som indexet känner till till nyare godkända versioner, även om serverns körbara fil är aktuell. Den kontrollerar exakt godkänt id, version och SHA-256 innan den installerar. `--force` går inte förbi godkännandet. En installerad version som katalogen har dragit tillbaka sedan dess rapporteras och lämnas kvar. En plugin som körs läses in på nytt direkt där det går, annars körs den gamla versionen till nästa omstart. Servern startar bara om av sig själv när Calcite också uppdateras. Schemalagda uppdateringar installerar aldrig pluginer. [`/plugin`](installing-plugins.md) installerar bara från den officiella katalogen.

Tre inställningar i `calcite.properties` väljer katalogen:

| Inställning | Standard | Vad den styr |
| --- | --- | --- |
| `plugin-directory-url` | `https://plugins.calcitemc.com/` | Varifrån `keys.json`, `index.json` och `blobs/` hämtas: `https://` och slutar med `/`, eller `http://` bara på den här datorn |
| `plugin-directory-id` | `official` | Id:t som katalogens signaturer anger |
| `plugin-directory-root-keys` | tom | Rotnycklarna för en annan katalog än den officiella: var och en ett nyckel-id, ett mellanslag och den publika nyckeln som 64 hexsiffror med små bokstäver, åtskilda med kommatecken |

Den officiella katalogen, `official`, är betrodd bara genom de rotnycklar som är inbyggda i Calcite. Ingen inställning lägger till någon: rotnycklar som anges bredvid den stoppar `update --plugins`. Med en annan adress är den en spegel, kontrollerad mot samma nycklar.

En egen katalog behöver ett eget id, sin adress och minst en rotnyckel. `calx src/directory/keys.calx public ROOT.pem` skriver ut en rotnyckels publika nyckel. Ett id som är `official` med andra versaler, som `Official`, avvisas.

Inställningar som inte går att använda stoppar inte servern: den loggar vad som är fel när den startar, och `update --plugins` stoppar med den orsaken, utan att uppdatera Calcite, tills de är rättade. Det som setts av varje katalog sparas i `plugin-directory/` bredvid världen, efter dess id.

#### Signera en statisk katalog {#signing-a-static-directory}

En egen katalog kan vara vanliga filer på en statisk värd, signerade från en mapp med `.calcite`-paket med `keys.calx sign-index`:

1. Skapa nycklarna. `calx src/directory/keys.calx dev --dir DIR` skapar engångsnycklar för tester i `DIR` (en rotnyckel, en onlinenyckel och en nyckellista) och skriver ut katalogens id, `dev`, och rotnyckeln för `plugin-directory-root-keys`. För en riktig katalog, skapa båda nycklarna med `keys.calx new`, förvara rotnyckeln offline och signera nyckellistan med `keys.calx sign-keys`. Deras flaggor står överst i `src/directory/keys.calx`.
2. Signera indexet:

   ```sh
   calx src/directory/keys.calx sign-index --online ONLINE.pem --online-id ID --keys keys.json \
       --directory ID --bundles BUNDLES --state STATE --out OUT
   ```

   Varje nytt paket i `BUNDLES` kontrolleras som den officiella katalogen kontrollerar en uppladdning, och listas. `OUT` får `keys.json`, `index.json` och `blobs/`.
3. Ladda upp `OUT` som den är, och sätt `plugin-directory-url` till dess adress, `plugin-directory-id` till id:t och `plugin-directory-root-keys` till rotnyckeln.

Behåll `STATE` och servera den inte: varje index numreras från det senaste den signerade, och Calcite avvisar ett äldre index, eller ett annat med samma nummer. Om `STATE` går förlorad, låt roten signera en nyckellista med `--index-floor` över det senaste indexet. Ett index gäller i 7 dagar, eller färre med `--days`, och aldrig efter onlinenyckelns slut i nyckellistan, så signera igen innan det går ut. Nya paket listas i filnamnsordning, och Calcite tar det sista som listats för en plugin som dess senaste version. En version förblir listad efter att dess paket lämnat `BUNDLES`, tills `--withdraw SHA256` drar tillbaka den för gott. `--reason TEXT` sparar orsaken i `STATE` med varje version den drar tillbaka. `sign-index` skriver ingenting till `OUT` när ett paket avvisas eller indexet där drog tillbaka det, nyckellistan är äldre än den där, indexet skulle numreras på eller under det som finns där, eller `OUT` innehåller något annat än katalogens filer.

### Flytta pluginfiler {#migrating-plugin-files}

Om du uppgraderar från en version där pluginernas fil-API använde `plugins/<id>/` direkt flyttar Calcite inte befintliga filer åt dig.

1. Stoppa servern och säkerhetskopiera `plugins/`.
2. Flytta bara datafiler som pluginen når genom fil-API:t till `plugins/<id>/files/`. Låt manifest (`plugin.toml`), binärfiler, konfiguration (`config.toml`) och SQLite-databaser (`plugin.sqlite`) ligga kvar.
3. Behåll varje relativ sökväg. Skapa till exempel `plugins/maps/files/tiles/` om det behövs och flytta `plugins/maps/tiles/spawn.json` till `plugins/maps/files/tiles/spawn.json`. Om målet finns, skriv inte över det. Jämför båda kopiorna och lös eventuella skillnader innan du startar om.
