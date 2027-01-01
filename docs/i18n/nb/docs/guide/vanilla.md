---
title: Flytt fra vanilla eller Paper
description: Flytt Minecraft-verdenen din fra en vanilla- eller Paper-server og tilbake, se hva du bruker i stedet for Paper-plugins, og les hvordan Calcite sjekkes mot vanilla.
---

# Flytt fra vanilla eller Paper

Calcite leser og skriver verdensformatet til vanilla, med regionfiler, `level.dat`, spillerdata og resten. Derfor kan en verden flyttes fra en vanilla- eller Paper-server til Calcite og tilbake.

## Flytt en verden {#moving-a-world}

### Til Calcite {#to-calcite}

1. Stopp den gamle serveren, og kopier hele mappen dens til et trygt sted.
2. [Installer Calcite](start.md) i en ny mappe, start den én gang, og stopp den.
3. Slett den nye verdenen, `world` i Calcite-mappen, og kopier den gamle dit i stedet. Har den et annet navn, setter du `level-name` i `server.properties` til det navnet.
4. Vil du beholde innstillingene og spillerlistene, kopierer du også `server.properties`, `ops.json`, `whitelist.json`, `banned-players.json` og `banned-ips.json`.
5. Start Calcite.

Hvis du installerte som root på Linux, eller bruker Docker, må de kopierte filene tilhøre brukeren serveren kjører som. Det er `calcite` med installasjonsprogrammet og uid 1000 i [Docker-imaget](docker.md#data).

Fra Paper:

- Plugins for Bukkit, Spigot og Paper kjører ikke på Calcite, og Calcite leser verken dataene deres eller Papers egne innstillinger. Se [hva du kan bruke i stedet](#plugins-to-use-instead-of-papers).
- Det plugins har lagret på spillere, mobber og andre entiteter, chunker og blokker som kister og skilt, blir fortsatt lagret sammen med dem: Papers `BukkitValues`, `ChunkBukkitValues` og `PublicBukkitValues`. Plugins som er [konvertert fra Java](configuration.md#plugins-converted-from-java), leser det. Det de endrer, lagres i `plugins-data/bukkit/`, og for blokker i verdenen. Går verdenen tilbake til Paper, finner pluginene der det Paper lagret sist.
- En verden fra Paper 26.4.1 åpnes som den er. Paper lagrer seeden, spillreglene, været, tiden, den omreisende handelsmannen og de planlagte funksjonene i mappen til hver dimensjon, og Calcite bruker Overworlds for hele verdenen. Filene til Paper forblir som de er.
- En plugin som er [konvertert fra Java](configuration.md#plugins-converted-from-java), finner igjen det den lagret for hver verden, for eksempel hjem. Den får UUID-en til hver verden fra Papers `data/paper/metadata.dat` i dimensjonens mappe, så kopier den filen også.
- Paper før 26.1 har Nether og Enden utenfor verdensmappen. Før Calcite åpner verdenen for første gang, kopierer du `world_nether/DIM-1` og `world_the_end/DIM1` inn i verdensmappen, som `DIM-1` og `DIM1`. Uten dem lager Calcite et nytt Nether og en ny End.
- Hvis Calcite allerede har åpnet en slik verden, og ingen har vært i det nye Nether eller den nye Enden, stopper du serveren og kopierer mappene `region`, `entities` og `poi`, de som finnes, fra `world_nether/DIM-1` til `world/dimensions/minecraft/the_nether` og fra `world_the_end/DIM1` til `world/dimensions/minecraft/the_end`. Tvangslastede chunker og verdensgrenser blir ikke med på den måten.

### Tilbake til vanilla eller Paper {#back-to-vanilla-or-paper}

1. Stopp Calcite med `stop`. Har serveren krasjet, starter du den igjen og stopper den etterpå. De siste øyeblikkene før krasjet legges tilbake i verdenen når den starter.
2. Kopier hele mappen dens til et trygt sted.
3. Kopier verdensmappen til den andre serveren, i stedet for verdenen som ligger der. Den serveren må kjøre samme Minecraft-versjon som Calcite eller en nyere.

Blokker som Calcite-plugins har lagt til, blir borte der.

En verden som kom fra Paper 26.4.1, fortsetter der med spillreglene, tiden, været og de planlagte funksjonene Paper lagret sist. Endringer du har gjort i dem i Calcite, blir ikke med.

### Eldre verdener {#older-worlds}

Calcite oppgraderer en verden fra en eldre versjon på samme måte som vanilla gjør, med vanillas datafikser fra 1.9 og oppover. Alt som er eldre, leser den som om det var fra 1.9, akkurat som vanilla. En verden som fortsatt er i McRegion-formatet, fra før 1.2, åpnes ikke. Når en verden er oppgradert, kan den ikke lenger åpnes i den gamle versjonen.

## Plugins du kan bruke i stedet for Paper-plugins {#plugins-to-use-instead-of-papers}

Plugins for Bukkit, Spigot og Paper kjører ikke på Calcite. Pluginene i tabellen gjør den samme jobben, eller deler av den. Installer en av dem med `/plugin install` og navnet i tabellen, og kjør så `/restart` ([Installere plugins](installing-plugins.md)).

| På Paper | På Calcite | Hva den gjør |
| --- | --- | --- |
| Chunky | Innebygd: [`/pregen`](../pregen.md) | Genererer chunker før spillerne kommer dit, med underkommandoene fra Chunky |
| spark | Innebygd: [`/profile`](profiling.md) | Viser hva som tar tid når serveren lagger |
| Anti-xray i Paper, Orebfuscator | Innebygd: [`hide-ores`](configuration.md#anti-xray) | Skjuler malm og kister for spillerne til de kan se dem |
| EssentialsX | [`calcentials`](https://calcitemc.com/nb/plugins/calcentials) | Hjem, warps, spawn, `/back`, teleportforespørsler, post, penger, kits, fengsler, muting og AFK |
| LuckPerms | [`luxperms`](https://calcitemc.com/nb/plugins/luxperms) | Ranger, tillatelser, prefikser og suffikser, i spillet eller i et redigeringsverktøy i nettleseren. Kan importere det LuckPerms eksporterer. Krever Calcite 1.2 |
| WorldEdit | [`caledit`](https://calcitemc.com/nb/plugins/caledit) | Markerer, setter, erstatter, kopierer, limer inn og angrer, med pensler og `.schem`-filer fra WorldEdit. Kommandoene har én skråstrek: `/set`, ikke `//set` |
| ViaVersion, ViaBackwards | [`refract`](https://calcitemc.com/nb/plugins/refract) | Lar spillere med Java Edition 1.8 og nyere koble til |
| Geyser, Floodgate | [`bedrock`](https://calcitemc.com/nb/plugins/bedrock), [`bedrock_identity`](https://calcitemc.com/nb/plugins/bedrock_identity) | Lar Bedrock-spillere koble til. Serveren må ha Java 21 og kjøre på Windows eller Linux med en x86-64-prosessor. Den er en forhåndsversjon og krever `hot-restart=false` i `calcite.properties` |
| dynmap, BlueMap, squaremap | [`atlas`](https://calcitemc.com/nb/plugins/atlas) | Et kart over verdenen med spillerne på, i en nettleser på maskinen serveren kjører på |
| dynmap, BlueMap, squaremap | [`sunstone`](https://calcitemc.com/nb/plugins/sunstone) | Et 3D-kart i nettleseren, på adressen spillerne kobler til med. Krever Calcite 1.2 |
| AuctionHouse, QuickShop | [`mercato`](https://calcitemc.com/nb/plugins/mercato) | Auksjoner, kistebutikker og bytte mellom spillere |
| PlaceholderAPI | [`placeholderapi`](https://calcitemc.com/nb/plugins/placeholderapi) | Plassholdere som `%player_name%` for Calcite-plugins. Utvidelser laget for Paper virker ikke |
| SkinsRestorer | [`calskins`](https://calcitemc.com/nb/plugins/calskins) | Endrer skinene til spillerne |
| Plugins som legger tingene til en død spiller i en grav | [`universal_graves`](https://calcitemc.com/nb/plugins/universal_graves) | Tar vare på ting og XP i en grav der spilleren døde |
| GriefPrevention | [`chunkclaim`](https://calcitemc.com/nb/plugins/chunkclaim) | Lar spillere gjøre krav på chunker, så andre ikke kan bygge der. Bare på Windows |
| DecentHolograms, FancyHolograms | [`fancyholograms`](https://calcitemc.com/nb/plugins/fancyholograms) | Svevende tekst, gjenstander og blokker. Bare på Windows |
| Citizens, FancyNpcs | [`fancynpcs`](https://calcitemc.com/nb/plugins/fancynpcs) | Figurer som står i verdenen og kjører kommandoer når noen klikker på dem. Bare på Windows |
| InvSee++ | [`invseeplusplus`](https://calcitemc.com/nb/plugins/invseeplusplus) | Åpner inventaret og enderkisten til en annen spiller. Bare på Windows |
| TAB, MiniMOTD | [`tabmotd`](https://calcitemc.com/nb/plugins/tabmotd) | Tekst over og under spillerlisten og teksten til serveren i serverlisten. Bare på Windows |

Butikken har ingen plugin for beskyttede områder (som WorldGuard), logg over blokkendringer som kan rulles tilbake (CoreProtect), eller flere verdener (Multiverse).

[Programvare for Minecraft-servere](https://calcitemc.com/nb/minecraft-server-software) sammenligner Calcite med Paper og andre servere.

## Slik blir det sjekket {#how-its-checked}

Calcite har full vanilla-paritet, helt ned på bitnivå, overalt der en spiller, en farm eller en datapack kan merke forskjell. Unntakene er de [bevisste forskjellene](#deliberate-differences) nedenfor, som bugs og exploits i vanilla, som Calcite retter og lister opp.

Orakelriggen kjører de samme inndataene gjennom serverkoden til vanilla og gjennom Calcite, og sammenligner resultatene bit for bit. Flyttall sammenlignes som rå bits, så selv det minste avvik regnes som feil. Resultatene fra vanilla tas opp én gang, og hashene av dem blir committet. Deretter blir Calcite målt mot dem ved hver endring. Riggen dekker blant annet dette:

- **Verdensgenerering.** Oververdenen, Nether og Enden består testene for verdensgenerering på riggens rutenett av seeds, blokk for blokk. Med Terralith og Terratonic har hver eneste av 264 utvalgte chunker det som må være likt vanilla. Blokkene som er ulike, er de som avhenger av rekkefølgen chunkene blir dekorert i, og den ligger ikke fast i vanilla heller.
- **Lys.** Hver blokk får samme lysnivå som i vanilla, fra 0 til 15, i alle testscenarioene.
- **Simulering og spilling.** Over tusen økter med protokollboter kjører survival, redstone, væsker, mobs og AI, kamp, crafting, handel, enchanting, raids, bosser, advancements, kommandoer og datapacks på både vanilla og Calcite, og sammenligner hver pakke, hvert entitetsspor og hvert tilfeldig trekk.
- **Protokollen.** Innlogging, konfigurasjon og spillfasen er like vanilla pakke for pakke, og Mojangs egen klient kommer inn, går rundt, chatter og reiser mellom dimensjoner.
- **Lagring.** En verden som vanilla har laget, og som Calcite har lastet inn og lagret, kan leses inn igjen i vanilla.
- **Lockstep.** En økt som er tatt opp på mange tråder og spilt av på én, gir de samme pakkene og linjene.

Hvordan riggen virker, og hvordan du kjører den, står i [README-filen dens](../../../../../rig/README.md).

## Datapacks {#data-packs}

Datapackene til en verden, i `datapacks`-mappen dens, lastes inn slik vanilla laster dem, med overlays og filtre. Datapacks for verdensgenerering, som Terralith og Terratonic, genererer det samme som i vanilla. Dataene til vanilla selv kommer fra Mojangs klient-jar, som leses fra et installert spill eller lastes ned første gang. Calcite inneholder ingen kode eller ressurser fra Mojang.

## Bevisste forskjeller {#deliberate-differences}

Calcite har full vanilla-paritet. Det som er annerledes med vilje, står på listen nedenfor. Det meste handler om sikkerhet, krasj, lagring, logger og systemet serveren kjører på, og ingenting på listen endrer redstone, kamp eller mob-AI. Alt annet som er annerledes, er en feil, så [si gjerne fra](https://github.com/ellipog/calcite/issues/new?template=parity.yml).

### Hva som endres i spillet {#what-changes-in-the-game}

Disse kan endre noe i selve spillet:

| Hva | Som standard | Slik får du det som i vanilla |
| --- | --- | --- |
| Naturlig spawning av mobs, tilfeldige ticks (som at avlinger vokser), regn og snø kjører på flere tråder når spillerne er langt fra hverandre. Reglene er de samme som i vanilla, men tilfeldighetene slår ut annerledes, og hvert område teller mob-grensen for seg selv i løpet av et tick, så det kan bli flere mobs enn grensen tillater. Se [spawning](../../../../../rig/differences/split-natural-spawning.md), [tilfeldige ticks](../../../../../rig/differences/split-random-ticks.md) og [folksomme områder](../../../../../rig/differences/split-hot-regions.md) | På med 3 prosessorer eller flere | `parallel-regions=false` |
| Chunker [lastes og sendes raskere](../../../../../rig/differences/chunk-sending.md), så en chunk kan begynne å ticke tidligere eller senere | På | `player-chunk-loads=4`, `chunk-send-cap=64`, `chunk-send-boost=1` og `chunk-send-batches=1` |
| `/locate` finner nærmeste [struktur](../../../../../rig/differences/locate-nearest.md), [biom](../../../../../rig/differences/locate-biome-nearest.md) eller [interessepunkt](../../../../../rig/differences/locate-poi-anywhere.md) uansett avstand, og i andre dimensjoner. Enderøyne og delfiner leter som i vanilla | På | Ingen innstilling |
| Lokket på en kiste [blir ikke stående feil vei](../../../../../rig/differences/container-viewers.md) når en spiller som har den åpen, blir teleportert bort | På | Ingen innstilling |
| En rask spiller, for eksempel med riptide, [blir ikke sendt tilbake](../../../../../rig/differences/moves-after-hitch.md) når bevegelsene kommer samlet etter et hakk, og loggen sier mindre om for raske bevegelser | På | `late-move-ticks=0` sjekker bevegelser som vanilla |
| En spiller på 1.12.2 eller eldre som en plugin slipper inn, [har lengre tid på å svare](../../../../../rig/differences/resource-pack-load-seconds.md) mens de laster en ressurspakke, før serveren kobler dem fra | På | `resource-pack-load-seconds=0` |
| Mye TNT som eksploderer samtidig, [kan fordeles over flere ticks](../../../../../rig/differences/tnt-max-tick-time.md) | Av | `tnt-max-tick-time=0`, som er standard |
| I hauger av gruvevogner og båter [kan hver av dem dytte færre andre](../../../../../rig/differences/vehicle-crowd-limit.md) | Av | `vehicle-crowd-limit=0`, som er standard |
| Mange blokker som faller samtidig, [kan vente på hverandre](../../../../../rig/differences/falling-block-limit.md) | Av | `falling-block-limit=0`, som er standard |
| Spillere på 1.19.2 og eldre som en plugin slipper inn, [kan chatte uten å signere](../../../../../rig/differences/unsigned-chat-for-older-versions.md) selv om sikker chat kreves | Av | `unsigned-chat-for-older-versions=false`, som er standard |

Innstillingene står i `calcite.properties`. Start serveren på nytt etter at du har endret dem. Der trær, malm eller strukturer fra nabochunker overlapper, [kan blokkene også bli annerledes](../../../../../rig/differences/chunk-generation-pipeline.md), slik de kan mellom to vanilla-servere med samme seed.

### Hele listen {#the-whole-list}

Hvert sted der Calcite med vilje gjør noe annet enn vanilla, står på listen, sammen med testene i riggen det gjelder. Slik skjuler en rettelse aldri en feil, og en feil blir aldri godkjent som en rettelse. Hver forskjell er en `bug` i vanilla som Calcite retter, en `exploit` som Calcite tetter, en `feature` der Calcite gjør mer enn vanilla, at Calcite sier hva det er (`identity`), en snarvei som spillerne ikke kan merke, men som riggen kan (`performance`), eller at vanilla avhenger av JVM-en eller systemet sitt (`platform`).

<!-- differences -->

Listen, med testene for hver forskjell, ligger i [`rig/differences/`](../../../../../rig/differences/README.md).
