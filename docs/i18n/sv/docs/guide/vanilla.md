---
title: Flytta från vanilla eller Paper
description: Flytta din Minecraft-värld från en vanilla- eller Paper-server och tillbaka, se vad du använder i stället för Papers pluginer och läs hur Calcite kontrolleras mot vanilla.
---

# Flytta från vanilla eller Paper

Calcite läser och skriver vanillas världsformat, med regionfiler, `level.dat`, spelardata och resten. Därför kan en värld flyttas från en vanilla- eller Paper-server till Calcite och tillbaka.

## Flytta en värld {#moving-a-world}

### Till Calcite {#to-calcite}

1. Stoppa den gamla servern och kopiera hela dess mapp till ett säkert ställe.
2. [Installera Calcite](start.md) i en ny mapp, starta den en gång och stoppa den.
3. Radera den nya världen, `world` i Calcites mapp, och kopiera dit den gamla i stället. Har den ett annat namn sätter du `level-name` i `server.properties` till det namnet.
4. Vill du behålla inställningarna och spelarlistorna kopierar du också `server.properties`, `ops.json`, `whitelist.json`, `banned-players.json` och `banned-ips.json`.
5. Starta Calcite.

Om du installerade som root på Linux, eller använder Docker, måste de kopierade filerna tillhöra användaren som servern körs som: `calcite` med installationsprogrammet, uid 1000 i [Docker-avbildningen](docker.md#data).

Från Paper:

- Pluginer för Bukkit, Spigot och Paper körs inte på Calcite, och Calcite läser varken deras data eller Papers egna inställningar. Se [vad du kan använda i stället](#plugins-to-use-instead-of-papers).
- Det pluginer har sparat på spelare, mobbar och andra entiteter, chunkar och block som kistor och skyltar sparas fortfarande med dem: Papers `BukkitValues`, `ChunkBukkitValues` och `PublicBukkitValues`. Pluginer som är [konverterade från Java](configuration.md#plugins-converted-from-java) läser det. Det de ändrar sparas i `plugins-data/bukkit/`, och för block i världen. Går världen tillbaka till Paper hittar pluginerna där det som Paper sparade senast.
- En värld från Paper 26.4.1 öppnas som den är. Paper sparar seeden, spelreglerna, vädret, tiden, den kringvandrande handlaren och de schemalagda funktionerna i varje dimensions mapp, och Calcite använder Overworlds för hela världen. Papers egna filer lämnas som de är.
- En plugin som [konverterats från Java](configuration.md#plugins-converted-from-java) hittar igen det den sparat för varje värld, till exempel hem. Den får varje världs UUID från Papers `data/paper/metadata.dat` i dimensionens mapp, så kopiera den filen också.
- Paper före 26.1 har Nether och End utanför världens mapp. Innan Calcite öppnar världen för första gången kopierar du `world_nether/DIM-1` och `world_the_end/DIM1` till världens mapp, som `DIM-1` och `DIM1`. Utan dem skapar Calcite ett nytt Nether och ett nytt End.
- Om Calcite redan har öppnat en sådan värld, och ingen har varit i dess nya Nether och End, stoppar du servern och kopierar mapparna `region`, `entities` och `poi`, de som finns, från `world_nether/DIM-1` till `world/dimensions/minecraft/the_nether` och från `world_the_end/DIM1` till `world/dimensions/minecraft/the_end`. Tvångsladdade chunkar och världsgränser följer inte med på det sättet.

### Tillbaka till vanilla eller Paper {#back-to-vanilla-or-paper}

1. Stoppa Calcite med `stop`. Om servern har kraschat startar du den igen och stoppar den sedan, eftersom de sista ögonblicken före kraschen läggs tillbaka i världen när den startar.
2. Kopiera hela dess mapp till ett säkert ställe.
3. Kopiera världens mapp till den andra servern, i stället för världen som finns där. Den servern måste köra samma Minecraft-version som Calcite eller en nyare.

Block som Calcites pluginer har lagt till försvinner där.

En värld som kom från Paper 26.4.1 fortsätter där med de spelregler, den tid, det väder och de schemalagda funktioner som Paper sparade senast. Ändringar av dem i Calcite följer inte med.

### Äldre världar {#older-worlds}

Calcite uppgraderar en värld från en äldre version som vanilla uppgraderar den, med vanillas datarättningar från 1.9 och framåt. Som vanilla läser den allt äldre som om det kom från 1.9. En värld som fortfarande är i McRegion-formatet, från före 1.2, öppnas inte. När en värld har uppgraderats kan den inte längre öppnas i den gamla versionen.

## Pluginer att använda i stället för Papers {#plugins-to-use-instead-of-papers}

Pluginer för Bukkit, Spigot och Paper körs inte på Calcite. Pluginerna i tabellen gör samma jobb, eller en del av det. Installera en av dem med `/plugin install` och namnet i tabellen och kör sedan `/restart` ([Installera pluginer](installing-plugins.md)).

| På Paper | På Calcite | Vad den gör |
| --- | --- | --- |
| Chunky | Inbyggt: [`/pregen`](../pregen.md) | Genererar chunkar innan spelarna kommer dit, med Chunkys underkommandon |
| spark | Inbyggt: [`/profile`](profiling.md) | Visar vad som tar tid när servern laggar |
| Papers anti-xray, Orebfuscator | Inbyggt: [`hide-ores`](configuration.md#anti-xray) | Döljer malm och kistor för spelarna tills de kan se dem |
| EssentialsX | [`calcentials`](https://calcitemc.com/sv/plugins/calcentials) | Hem, warps, spawn, `/back`, teleportförfrågningar, post, pengar, kits, fängelser, mutning och AFK |
| LuckPerms | [`luxperms`](https://calcitemc.com/sv/plugins/luxperms) | Ranger, behörigheter, prefix och suffix, i spelet eller i en redigerare i webbläsaren. Kan importera det LuckPerms exporterar. Kräver Calcite 1.2 |
| WorldEdit | [`caledit`](https://calcitemc.com/sv/plugins/caledit) | Markerar, sätter, ersätter, kopierar, klistrar in och ångrar, med penslar och WorldEdits `.schem`-filer. Kommandona har ett snedstreck: `/set`, inte `//set` |
| ViaVersion, ViaBackwards | [`refract`](https://calcitemc.com/sv/plugins/refract) | Låter spelare med Java Edition 1.8 och senare ansluta |
| Geyser, Floodgate | [`bedrock`](https://calcitemc.com/sv/plugins/bedrock), [`bedrock_identity`](https://calcitemc.com/sv/plugins/bedrock_identity) | Låter Bedrock-spelare ansluta. Servern behöver Java 21 för det, på Windows eller Linux med en x86-64-processor. Den är en förhandsversion och kräver `hot-restart=false` i `calcite.properties` |
| dynmap, BlueMap, squaremap | [`atlas`](https://calcitemc.com/sv/plugins/atlas) | En karta över världen med spelarna på, i en webbläsare på serverns egen dator |
| dynmap, BlueMap, squaremap | [`sunstone`](https://calcitemc.com/sv/plugins/sunstone) | En 3D-karta i webbläsaren, på adressen spelarna ansluter till. Kräver Calcite 1.2 |
| AuctionHouse, QuickShop | [`mercato`](https://calcitemc.com/sv/plugins/mercato) | Auktioner, kistbutiker och byten mellan spelare |
| PlaceholderAPI | [`placeholderapi`](https://calcitemc.com/sv/plugins/placeholderapi) | Platshållare som `%player_name%` för Calcites pluginer. Tillägg gjorda för Paper fungerar inte |
| SkinsRestorer | [`calskins`](https://calcitemc.com/sv/plugins/calskins) | Ändrar spelarnas skins |
| Pluginer som lägger en död spelares saker i en grav | [`universal_graves`](https://calcitemc.com/sv/plugins/universal_graves) | Sparar saker och XP i en grav där spelaren dog |
| GriefPrevention | [`chunkclaim`](https://calcitemc.com/sv/plugins/chunkclaim) | Låter spelare göra anspråk på chunkar, så att andra inte kan bygga där. Bara Windows |
| DecentHolograms, FancyHolograms | [`fancyholograms`](https://calcitemc.com/sv/plugins/fancyholograms) | Svävande text, föremål och block. Bara Windows |
| Citizens, FancyNpcs | [`fancynpcs`](https://calcitemc.com/sv/plugins/fancynpcs) | Figurer som står i världen och kör kommandon när någon klickar på dem. Bara Windows |
| InvSee++ | [`invseeplusplus`](https://calcitemc.com/sv/plugins/invseeplusplus) | Öppnar en annan spelares inventarie och enderkista. Bara Windows |
| TAB, MiniMOTD | [`tabmotd`](https://calcitemc.com/sv/plugins/tabmotd) | Text ovanför och under spelarlistan och serverns text i serverlistan. Bara Windows |

Butiken har ingen plugin för skyddade områden (som WorldGuard), en logg över blockändringar som kan rullas tillbaka (CoreProtect) eller fler världar (Multiverse).

[Programvara för Minecraft-servrar](https://calcitemc.com/sv/minecraft-server-software) jämför Calcite med Paper och andra servrar.

## Hur det kontrolleras {#how-its-checked}

Calcite har full vanilla-paritet, bit för bit, överallt där en spelare, en farm eller ett datapaket skulle kunna märka skillnad. Undantagen är de [avsiktliga skillnaderna](#deliberate-differences) nedan, som vanillas buggar och exploits, som Calcite rättar och listar.

En orakelrigg kör samma indata genom vanillas serverkod och genom Calcites och jämför resultaten bit för bit: flyttal som råa bitar, så att det som nästan stämmer räknas som fel. Vanillas resultat spelas in en gång och deras hashar checkas in, och Calcite bedöms mot dem vid varje ändring. Riggen täcker bland annat:

- **Världsgenerering.** Övervärlden, Nether och End klarar testerna för världsgenerering på riggens rutnät av seeds, block för block. Med Terralith och Terratonic har varenda en av 264 utvalda chunkar det som måste stämma med vanilla. De block som skiljer sig är de som avgörs av i vilken ordning chunkarna dekoreras, och den ligger inte fast i vanilla heller.
- **Ljus.** Varje block får samma ljusnivå, från 0 till 15, som i vanilla, i varje test.
- **Simulering och spelupplägg.** Över tusen sessioner med protokollbotar kör överlevnad, redstone, vätskor, mobbar och AI, strid, tillverkning, byteshandel, förtrollning, räder, bossar, framsteg, kommandon och datapaket på både vanilla och Calcite och jämför varje paket, entitetsspår och slumptalsdragning.
- **Protokollet.** Inloggning, konfiguration och spelfasen stämmer med vanilla paket för paket, och Mojangs egen klient ansluter, går, chattar och reser mellan dimensioner.
- **Sparfiler.** En värld som vanilla skapat, och som Calcite läst in och sparat, går att läsa i vanilla igen.
- **Lockstep.** En session som spelats in på många trådar och spelas upp på en ger samma paket och rader.

Hur riggen fungerar, och hur du kör den, står i [dess README](../../../../../rig/README.md).

## Datapaket {#data-packs}

En världs datapaket, i dess mapp `datapacks`, läses in som vanilla läser in dem, med sina overlays och filter, och datapaket för världsgenerering som Terralith och Terratonic genererar som de gör i vanilla. Vanillas egen data kommer från Mojangs klient-jar, läst från ett installerat spel eller nedladdad första gången. Calcite innehåller ingen kod eller några resurser från Mojang.

## Avsiktliga skillnader {#deliberate-differences}

Calcite har full vanilla-paritet. Det som skiljer sig med avsikt finns i listan nedan. Det mesta handlar om säkerhet, krascher, sparande, loggar och systemet som servern körs på, och inget i listan ändrar redstone, strid eller mobbarnas AI. Allt annat som skiljer sig är en bugg, så [rapportera det gärna](https://github.com/ellipog/calcite/issues/new?template=parity.yml).

### Vad som ändras i spelet {#what-changes-in-the-game}

De här kan ändra något i själva spelet:

| Vad | Som standard | Så får du det som i vanilla |
| --- | --- | --- |
| Naturlig spawning av mobbar, slumpmässiga ticks (som att grödor växer), regn och snö körs på flera trådar när spelarna är långt ifrån varandra. Reglerna är vanillas, men slumpen faller ut annorlunda, och varje område räknar mobbgränsen för sig under en tick, så det kan bli fler mobbar än gränsen tillåter. Se [spawning](../../../../../rig/differences/split-natural-spawning.md), [slumpmässiga ticks](../../../../../rig/differences/split-random-ticks.md) och [trånga områden](../../../../../rig/differences/split-hot-regions.md) | På med 3 processorer eller fler | `parallel-regions=false` |
| Chunkar [laddas och skickas snabbare](../../../../../rig/differences/chunk-sending.md), så en chunk kan börja ticka tidigare eller senare | På | `player-chunk-loads=4`, `chunk-send-cap=64`, `chunk-send-boost=1` och `chunk-send-batches=1` |
| `/locate` hittar närmaste [struktur](../../../../../rig/differences/locate-nearest.md), [biom](../../../../../rig/differences/locate-biome-nearest.md) eller [intressepunkt](../../../../../rig/differences/locate-poi-anywhere.md) på vilket avstånd som helst, och i andra dimensioner. Enderögon och delfiner letar som i vanilla | På | Ingen inställning |
| Locket på en kista [blir inte stående åt fel håll](../../../../../rig/differences/container-viewers.md) när en spelare som har den öppen teleporteras bort | På | Ingen inställning |
| En snabb spelare, till exempel med riptide, [skickas inte tillbaka](../../../../../rig/differences/moves-after-hitch.md) när rörelserna kommer samlade efter ett hack, och loggen säger mindre om för snabba rörelser | På | `late-move-ticks=0` kontrollerar rörelser som vanilla |
| En spelare på 1.12.2 eller äldre som ett plugin släpper in [har längre tid på sig att svara](../../../../../rig/differences/resource-pack-load-seconds.md) medan de läser in ett resurspaket, innan servern kopplar från dem | På | `resource-pack-load-seconds=0` |
| Mycket TNT som exploderar samtidigt [kan spridas över flera ticks](../../../../../rig/differences/tnt-max-tick-time.md) | Av | `tnt-max-tick-time=0`, som är standard |
| I högar av gruvvagnar och båtar [kan var och en knuffa färre andra](../../../../../rig/differences/vehicle-crowd-limit.md) | Av | `vehicle-crowd-limit=0`, som är standard |
| Många block som faller samtidigt [kan vänta på varandra](../../../../../rig/differences/falling-block-limit.md) | Av | `falling-block-limit=0`, som är standard |
| Spelare på 1.19.2 och äldre som ett plugin släpper in [kan chatta utan att signera](../../../../../rig/differences/unsigned-chat-for-older-versions.md) även när säker chatt krävs | Av | `unsigned-chat-for-older-versions=false`, som är standard |

Inställningarna finns i `calcite.properties`. Starta om servern när du har ändrat dem. Där träd, malm eller strukturer från angränsande chunkar överlappar [kan blocken också skilja sig](../../../../../rig/differences/chunk-generation-pipeline.md), precis som mellan två vanillaservrar med samma seed.

### Hela listan {#the-whole-list}

Varje ställe där Calcite avsiktligt skiljer sig från vanilla finns listat, med de riggfall det täcker, så att en rättning aldrig döljer ett fel och ett fel aldrig går igenom som en rättning. Var och en är en bugg i vanilla som Calcite rättar (`bug`), en exploit som stängs (`exploit`), något där Calcite gör mer än vanilla (`feature`), Calcite som säger vad det är (`identity`), en genväg som spelare inte kan märka men riggen kan (`performance`), eller vanilla som beror på sin JVM eller sitt system (`platform`).

<!-- differences -->

Listan, med fallen för varje skillnad, finns i [`rig/differences/`](../../../../../rig/differences/README.md).
