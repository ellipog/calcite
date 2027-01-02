---
title: Konfigurasjon
description: server.properties, calcite.properties, serverikon og tilgangslister.
---

# Konfigurasjon

Mappen til en Calcite-server ser ut som mappen til en vanilla-server, og Calcite leser vanillas filer slik vanilla leser dem. Du kan altså flytte over mappen til en server uten å endre noe. Calcites egne innstillinger ligger i en egen fil, `calcite.properties`.

## server.properties {#serverproperties}

Vanillas fil, lest slik vanilla leser den: UTF-8, eller ISO-8859-1 hvis den ikke er det, med Javas regler for escape-tegn, fortsatte linjer og kommentarer. En innstilling som mangler eller ikke kan tolkes, får standardverdien.

Når serveren starter, skriver den filen tilbake slik vanilla gjør. En ny server får dermed en fil med alle innstillingene vanilla har, med vanillas standardverdier. Det eneste unntaket er `white-list`, som er `true` i vanilla og `false` i Calcite ([hvorfor](../../../../../rig/differences/properties-whitelist-default.md)). Nøkler som vanilla ikke leser, blir stående som de er.

[Generatoren for server.properties](https://calcitemc.com/nb/server-properties-generator) lager filen til en ny server, og [MOTD-editoren](https://calcitemc.com/nb/minecraft-motd-editor) lager `motd`-linjen og ikonet.

Dette gjør hver innstilling:

| Innstilling | Hva den gjør |
| --- | --- |
| `server-ip`, `server-port` | Hvor serveren lytter. La `server-ip` stå tom for alle IPv4- og IPv6-adresser. Porten er 25565 som standard |
| `online-mode` | Sjekker spillernes kontoer hos Mojang. På som standard |
| `motd`, `max-players`, `enable-status`, `hide-online-players` | Det serverlisten viser |
| `enable-legacy-status`, `status-contact-details` | Om serveren svarer på ping fra serverlisten i klienter fra før 1.7 (på som standard), og kontaktinformasjon som sendes med statusen |
| `white-list` | Slipper bare inn spillerne i `whitelist.json` og operatører. Av som standard |
| `enforce-whitelist` | Kicker også spillere som allerede er på serveren uten å stå på hvitelisten, når hvitelisten slås på eller leses inn på nytt, eller når noen fjernes fra den. Av som standard |
| `level-name`, `level-seed`, `level-type`, `generate-structures` | Mappen til verdenen, og hvordan en ny verden lages |
| `generator-settings` | Lagene og biomet i en ny flat verden, som JSON, med `level-type=minecraft:flat` |
| `initial-enabled-packs`, `initial-disabled-packs` | Datapackene en ny verden starter med og uten, som ID-er skilt med komma |
| `max-world-size` | Hvor langt fra 0, 0 world border kan gå, i blokker. 29 999 984 som standard, som også er det høyeste du kan velge |
| `gamemode`, `difficulty`, `hardcore` | Et navn, for eksempel `creative`, eller vanillas tall |
| `force-gamemode` | Setter spillerne i modusen fra `gamemode` hver gang de kommer inn. Av som standard |
| `spawn-protection` | Hvor langt fra spawn bare operatører kan bygge, i blokker, så lenge serveren har operatører. 16 som standard, 0 er av |
| `allow-flight` | Lar være å kicke spillere som flyr i survival. Av som standard |
| `player-idle-timeout` | Kicker spillere som ikke har gjort noe på så mange minutter. Med 0, som er standard, skjer det aldri |
| `op-permission-level`, `function-permission-level` | Tillatelsesnivået til nye operatører, 4 som standard, og til funksjoner i datapacks, 2 som standard |
| `broadcast-console-to-ops`, `broadcast-rcon-to-ops` | Forteller operatørene hva kommandoer fra konsollen og RCON gjorde. På som standard |
| `pause-when-empty-seconds` | Setter verdenen på pause når ingen har vært pålogget på så mange sekunder. 60 som standard. Med 0 eller lavere skjer det aldri. [Dvale](../hosting.md#deep-sleep) slår av serveren i stedet |
| `max-chained-neighbor-updates` | Hvor mange blokkoppdateringer én endring kan utløse. 1 000 000 som standard. Under 0 er det ingen grense |
| `view-distance`, `simulation-distance` | Hvor langt spillerne ser, og hvor langt unna verdenen kjører, i chunker |
| `network-compression-threshold`, `rate-limit` | Pakker som er større enn dette, komprimeres. En spiller som sender flere pakker i sekundet enn `rate-limit`, blir kicket |
| `enforce-secure-profile`, `prevent-proxy-connections`, `accepts-transfers` | Signert chat, proxy-sjekker og overføringer, som i vanilla |
| `chat-spam-threshold-seconds`, `command-spam-threshold-seconds` | Hvor mange chatmeldinger og kommandoer en spiller kan sende på kort tid |
| `log-ips` | `false` logger `IP hidden` i stedet for hver adresse |
| `resource-pack`, `resource-pack-sha1`, `resource-pack-id`, `require-resource-pack`, `resource-pack-prompt` | Resource packen spillerne får tilbud om |
| `enable-code-of-conduct` | Viser `.txt`-filene i `codeofconduct/` til hver spiller på spillerens eget språk. Spilleren må godta dem for å komme inn |
| `bug-report-link` | Lenken som pausemenyen i spillet viser for å rapportere en feil |
| `region-file-compression`, `sync-chunk-writes` | Hvordan regionfiler skrives |
| `entity-broadcast-range-percentage` | Hvor langt unna spillere ser entiteter, i prosent av rekkevidden for hver type |
| `max-tick-time` | En tick som tar så mange millisekunder for lang tid, stopper serveren og skriver en krasjrapport til `crash-reports/`. En server som bare ligger etter, fortsetter. 60 000 som standard, `-1` slår det av |
| `enable-rcon`, `rcon.port`, `rcon.password` | Fjernkonsoll. Av som standard, og av så lenge passordet er tomt. Port 25575 |
| `enable-query`, `query.port` | Svarer på GameSpy 4-spørringer over UDP. Av som standard. Port 25565. `query-plugins` i `calcite.properties` bestemmer om svaret viser plugins |
| `management-server-enabled`, `management-server-host`, `management-server-port`, `management-server-secret`, `management-server-allowed-origins`, `status-heartbeat-interval` | Administrasjonsserveren: adressen (`localhost` som standard), porten (0 velger en ledig), de 40 bokstavene og sifrene en klient logger inn med (lages første gang filen skrives), nettstedene (origins) som slipper inn, og antall sekunder mellom statusmeldingene den sender (0 sender ingen). Av som standard |
| `management-server-tls-enabled`, `management-server-tls-keystore`, `management-server-tls-keystore-password` | TLS for administrasjonsserveren, på som standard, med en keystore i PKCS #12-format. Passordet kan i stedet ligge i miljøvariabelen `MINECRAFT_MANAGEMENT_TLS_KEYSTORE_PASSWORD`. Bare TLS 1.3 ([hvorfor](../../../../../rig/differences/management-server-tls.md)) |
| `text-filtering-config`, `text-filtering-version` | En tjeneste som filtrerer tekst i chat, skilt og bøker. Versjon 0, som er standard, virker. Versjon 1, Player Safety Service, kan ikke logge inn ennå |
| `allowed-connection-ids` | Slipper bare inn tilkoblinger der adressen har en av disse `_id`-verdiene, skilt med komma. Tom slipper inn alle |
| `key-rotation-period-seconds` | Hvor mange sekunder det går mellom hver gang nøkkelen som krypterer innlogginger, byttes ut. 60 som standard. Med 0 byttes den ved hver innlogging |
| `use-native-transport`, `enable-jmx-monitoring` | Ingenting i Calcite: De stiller inn JVM-en til vanilla |

Som vern mot en flom av tilkoblinger har Calcite høyst `max-players` + 256 spilltilkoblinger, 32 RCON-tilkoblinger og 32 administrasjonsklienter samtidig, og lukker dem som kommer i tillegg.

## calcite.properties {#calciteproperties}

Calcites egne innstillinger, i samme format og lest på samme måte. En server som ikke har filen, skriver en selv, med hver innstilling på standardverdien og en kommentar om hva den gjør:

<!-- calcite.properties -->

En innstilling som stopper serveren, for eksempel videresending uten hemmelig nøkkel, logges som `Failed to start the minecraft server: ...`.

## Serverikonet {#the-server-icon}

`server-icon.png`, ved siden av `server.properties`, er bildet i serverlisten. Det må være en PNG på 64 × 64 piksler, slik vanilla krever.

## Hvem som kan komme inn {#who-may-join}

Calcite leser vanillas lister når serveren starter, i det formatet vanilla skriver dem, og lager en tom liste der det ikke finnes noen:

| Fil | Hva den inneholder |
| --- | --- |
| `whitelist.json` | Spillerne som `white-list=true` slipper inn, med UUID og navn |
| `ops.json` | Operatører, med `level` og om de kan komme inn på en full server, `bypassesPlayerLimit` |
| `banned-players.json` | Bannede spillere, med grunnen og når bannet slutter, hvis det gjør det |
| `banned-ips.json` | Bannede adresser |

Spillerne får de samme beskjedene som i vanilla: at de er bannet, hvorfor og til når, at de ikke står på hvitelisten, eller at serveren er full. `ban`, `pardon`, `whitelist`, `op` og `deop` endrer listene og lagrer dem, slik vanillas kommandoer gjør. En liste du har endret for hånd, leses inn på nytt når serveren starter, og hvitelisten også med `whitelist reload`.

## Innloggingsforsøk {#tries-to-log-in}

Vanilla lar en adresse prøve å logge inn så ofte den vil. På en offentlig server avviser `login-throttle=4000` i `calcite.properties` et forsøk fra en adresse som prøvde for mindre enn 4 sekunder siden, og ber spilleren vente litt.

En adresse kan også ha høyst 32 åpne tilkoblinger der spilleren ikke har blitt med ennå, også forespørsler fra serverlisten. Flere enn det lukkes med en gang, og loggen sier fra høyst én gang i minuttet for hver adresse. En IPv6-adresse telles sammen med resten av sitt /48-nett. Spillere som har blitt med, telles ikke, så så mange som helst kan spille fra samme adresse. `pending-connections-per-address` setter grensen, og `0` betyr ingen grense, som i vanilla.

`127.0.0.1` og adressene i private nettverk, også Tailscales `100.64.0.0/10`, har ingen grense, siden en proxy eller tunnel du selv kjører, kan gi alle spillere en slik adresse. Med `velocity-forwarding` på har ingen adresser noen grense. Hvis en proxy eller tunnel et annet sted gir alle spillere én offentlig adresse, bør du øke grensen.

## Trege ressurspakker {#slow-resource-packs}

Et spill til og med 1.12.2, som en plugin som [Refract](older-versions.md#calcite) slipper inn, står stille mens det laster en ressurspakke, og svarer ikke før det er ferdig. På en treg datamaskin kan det ta lengre tid enn de 15 til 30 sekundene vanilla venter på svar. Derfor venter Calcite lenger på en spiller på en av disse versjonene som har blitt tilbudt en pakke.

| Innstilling | Standard | Hva den styrer |
| --- | --- | --- |
| `resource-pack-load-seconds` | `120` | Hvor mange sekunder Minecraft 1.12.2 og eldre, når en plugin slipper dem inn, kan la være å svare mens de laster en ressurspakke, fra 0 til 600. Alle andre har samme tid som i vanilla, og med `0` har de det også |

Hvis forbindelsen blir brutt imens, kan spilleren se ut til å være pålogget så lenge. Fra 1.13 svarer spillene mens de laster, så de får ingen ekstra tid.

## Forsinkede bevegelser {#late-moves}

Når serveren eller tilkoblingen til en spiller hakker et øyeblikk, kommer flere av spillerens bevegelser på en gang. Vanilla sender da tilbake den som er rask, for eksempel med en trefork med virvelstrøm eller elytra. Calcite godtar bevegelsene hvis de ikke er flere enn spilleren hadde tid til, og ingen er lengre enn en enkelt bevegelse får være.

| Innstilling | Standard | Hva den styrer |
| --- | --- | --- |
| `late-move-ticks` | `10` | Hvor mange ticks med forsinkede bevegelser som godtas på en gang, fra 0 til 20. Et høyere tall gjør det lettere for spillere med dårlig tilkobling, men lar modifiserte klienter flytte seg lenger på en gang. `0` sjekker bevegelser akkurat som vanilla |

## Usignert chat {#unsigned-chat}

Med `enforce-secure-profile=true` må alle chatmeldinger være signert av spillet til den som skriver. Spillere på 1.19.2 og eldre, som en plugin som [Refract](older-versions.md#calcite) slipper inn, kan ikke signere på en måte som kan sjekkes, så meldingene deres blir avvist.

| Innstilling | Standard | Hva den styrer |
| --- | --- | --- |
| `unsigned-chat-for-older-versions` | `false` | Lar spillere på 1.19.2 og eldre chatte uten å signere. Alle andre må fortsatt signere |

Dette gir du avkall på:

- Alle spillere kan få dette ved å koble til med en eldre versjon, eller med et endret spill som sier at det er en. Med dette på er det opp til hver spiller om de vil signere.
- Meldingene deres kan ikke rapporteres til Mojang, og spillere kan ikke skjule dem under «Samspill» i spillet. De vises også for spillere som har valgt «Vis kun sikker nettprat», eller som har en konto som bare tillater chat med venner. Utestengelser, `/msg` og chatplugins virker som for alle andre.
- Bare serverens egen innlogging viser hvem som skrev dem. Loggen merker chatten deres og `/me` med `[Not Secure]`. Hviskemeldinger og lagmeldinger logges ikke.

Med `enforce-secure-profile=false` eller `online-mode=false` trenger ingen å signere, og innstillingen gjør ingenting.

## Anti-xray {#anti-xray}

En klient med x-ray tegner verdenen uten stein. Da ser spilleren all malm og alle nedgravde kister som serveren sender. Med anti-xray lar Calcite være å sende det ingen kan se. Funksjonen er av som standard. Du slår på hvert lag for seg i `calcite.properties`. De andre lagene krever `hide-ores=true`.

- `hide-ores=true` skjuler verdifulle blokker som malm, kister, andre beholdere og spawnere når de er omgitt av hele, ugjennomsiktige blokker på alle seks sider. Klienten får se dimensjonens egen stein i stedet: vanlig stein for malm i granitt, og dypskifer for malm under y 0 i Oververdenen. Alt som ikke er helt innelukket, sendes som det er. Hvis en naboblokk knuses, brenner opp, sprenges eller skyves unna, sender serveren den virkelige blokken i samme tick. Dermed ser spilleren alltid riktig blokk. Serveren holder også tilbake blokkentiteten til en skjult kiste, og paletten for seksjonen røper aldri en skjult blokktype.
- `hide-ores-decoys=veins` legger inn små årer med falsk malm her og der dypt inne i steinen. Malmtypen passer til høyden. Med `full` vises alle steinblokker som ligger dypt nok, som malm. Den ekte malmen er blandet inn, så en klient med x-ray ser en vegg av malm. Serveren legger aldri falsk malm innenfor fem blokker fra luft, væske eller en gjennomsiktig blokk. Når du graver, sender serveren de virkelige blokkene før du når fram til dem. Du ser derfor aldri falsk malm mens du graver.
- `hide-ores-raycast=true` skjuler de samme blokktypene på hulevegger der dagslyset ikke når fram. Innenfor tre seksjoner (48 blokker) fra spillerens seksjon sender serveren bare blokker spilleren har fri sikt til fra øyehøyde. Lenger unna, helt ut til spillerens render distance, sender den blokker i huler som er forbundet med spillerens hule. Dette er det mest krevende laget. Det kjører på to bakgrunnstråder for hver spiller i hver tick.
- I `hide-ores-extra-blocks` kan du angi flere blokk-ID-er som skal skjules. Skill dem med komma.

Hvilke blokker en chunk skjuler, avhenger bare av blokkene i den. Derfor kan trådene som koder pakker, lage chunkpakken én gang og dele den med alle spillerne som skal ha den. Når anti-xray er av, er hver pakke byte for byte lik det den var før.

| Innstilling | Standardverdi | Hva den gjør |
| --- | --- | --- |
| `hide-ores` | `false` | Viser innelukket malm, kister, spawnere og lignende som steinen rundt |
| `hide-ores-decoys` | `false` | Styrer falsk malm dypt inne i steinen. Velg `false`, `veins` eller `full`. `true` tolkes som `veins` |
| `hide-ores-raycast` | `false` | Skjuler også blokker på mørke hulevegger fram til en spiller kan se dem |
| `hide-ores-extra-blocks` | Tom | Flere blokk-ID-er som skal skjules, skilt med komma, for eksempel `vault,trial_spawner` |

Endringene trer i kraft neste gang serveren starter. Da viser den også hvilke lag som er på. Når anti-xray er på, har `/mspt` en egen linje for tidsbruken.

En plugin kan bare endre disse fire innstillingene i `calcite.properties`. Den må be om `ore_settings` i `plugin.toml`, og du må gi den rettigheten i `plugins/capabilities.toml`, også med `require-trusted-plugins=false` eller en betrodd plugin. Bytt ut `oretools` med ID-en til pluginen.

```toml
[plugins.oretools]
grant = ["ore_settings"]
```

Står rettigheten også under `deny`, blir den avslått. Start serveren på nytt for å ta i bruk rettigheten. Sjekk loggen for pluginens ID og gamle og nye verdier eller en skrivefeil. Lagrede endringer trer i kraft ved neste start. Bruk en eksisterende, skrivbar `calcite.properties` i UTF-8 på opptil 256 KiB. Definer hver nøkkel du skal endre, bare én gang og på én linje.

## Beskyttelse av seedet {#seed-cracking}

Seedet til en verden bestemmer hvor du finner malm, strukturer og loot. Den som kjenner seedet eller finner det ut fra det klienten ser, kan kartlegge hele verdenen uten å være koblet til og gå rett til diamanter, festninger og eldgamle byer. Calcite har åpen kildekode, så alle kan se hvordan serveren lager en verden fra et seed.

Med `seed-protection=true` i `calcite.properties` bruker Calcite en hemmelig nøkkel til å plassere malm, også de store jern- og kobberårene, andre features i verdenen, strukturer og rommene og skattene i dem. Nøkkelen styrer også loot som trekkes uten eget seed, for eksempel belønninger fra hvelv, fiskefangst og drops. Terreng, biomer og huler følger fortsatt seedet. Verdenen ser lik ut og spillerne merker ingen forskjell. Selv om noen finner seedet, får de bare vite hvor åsene er, ikke hvor verdiene ligger. Dette stopper ikke x-ray.

- Nøkkelen opprettes første gang serveren starter med innstillingen på. Den lagres straks i `data/calcite/worldgen_secret.dat` i verdensmappen. Serveren sender den aldri til spillere, skriver den aldri i loggen og viser den aldri. Ta sikkerhetskopi av nøkkelen sammen med verdenen, men utelat den fra kopier du deler med andre. Alle som har nøkkelen, kan beregne plasseringene igjen.
- Bare chunker som genereres mens funksjonen er på, bruker nøkkelen. I en eksisterende verden blir alt som allerede er generert, stående. Ved grensen mellom nye og gamle chunker kan en malmåre eller et tre bli kuttet av, akkurat som ved et bytte av seed. `/locate` og enderøyne finner bare strukturer plassert med nøkkelen. De finner derfor ikke lenger en landsby som ble generert før du slo på funksjonen.
- Slår du av funksjonen, følger nye chunker seedet igjen. Slår du den på igjen, brukes den samme nøkkelen.
- Hvis nøkkelfilen forsvinner, lager serveren en ny nøkkel neste gang den starter med funksjonen på. Da får nye chunker andre plasseringer enn de gamle. Finnes filen uten at serveren kan lese den, stopper oppstarten med beskjed om å gjenopprette filen fra en kopi eller fjerne den.
- Du kan fortsatt åpne verdenen i vanilla. Vanilla ignorerer nøkkelfilen og genererer nye chunker fra seedet.
- Operatører kan fortsatt se seedet med `/seed`.
- Funksjonen bruker noen få mikrosekunder per chunk, og bare når den genereres.

## Store TNT-eksplosjoner {#big-tnt-explosions}

Når tusenvis av TNT går av samtidig, regner vanilla ut hver eksplosjon i den ticken den skal skje i, og serveren står stille til alt er ferdig. `tnt-max-tick-time=20` i `calcite.properties` holder den i gang: når en tick har tatt 20 millisekunder, venter TNT som ikke har hatt sin tur, til neste tick.

- All TNT går av til slutt, og eksplosjoner dytter fortsatt TNT som venter. Det tar lengre tid før den siste går av, og spillerne ser TNT som venter, henge i lufta.
- Hver TNT venter like mange tick som de andre, og TNT får alltid minst 5 millisekunder av en tick.
- Resten av ticken kommer etter TNT-en, så tickene tar lengre tid enn innstillingen sier. Derfor passer 20 for de fleste servere, ikke 50.
- Så lenge all TNT får plass i tiden den har, går alt av i samme tick som i vanilla. Når den ikke gjør det, kan en TNT-kanon bomme. La innstillingen være av der det betyr mer enn lagg.

Den er av som standard, og gjør ingenting mens serveren tar opp det den mottar.

## Laggmaskiner {#lag-machines}

Noen maskiner bygges for å gjøre en server treg, og noen farmer gjør det ved et uhell. To innstillinger i `calcite.properties` begrenser det vanilla ikke har noen grense for. Begge er av som standard.

| Innstilling | Standard | Hva den gjør |
| --- | --- | --- |
| `vehicle-crowd-limit` | `0` | Hvor mange andre gruvevogner og båter hver av dem dytter i løpet av en tick. I vanilla dytter alle i en haug alle de andre, så dobbelt så mange tar fire ganger så lang tid. `24` passer for de fleste servere. `0` betyr ingen grense |
| `falling-block-limit` | `0` | Hvor mange blokker, som sand, grus og ambolter, som kan falle samtidig i en dimensjon. Flere blir der de er til andre har landet. `5000` passer for de fleste servere. `0` betyr ingen grense |

- Med `vehicle-crowd-limit` går gruvevogner og båter over grensen gjennom hverandre i den ticken. Færre på ett sted oppfører seg som i vanilla.
- Med `falling-block-limit` faller all sanden fortsatt, bare senere. Fram til grensen faller blokker som i vanilla. En stalaktitt som faller mens grensen er nådd, kan gå i biter, og hver bit slipper en gjenstand.

## Flere tråder {#multithreading}

Chunker genereres, lyssettes, lastes og lagres på egne tråder, og det samme gjelder koding og komprimering av pakker. Med minst tre prosessorer fordeler serveren også en del av hver tick på flere tråder i dimensjoner der spillerne er langt fra hverandre, omtrent 30 chunker eller mer. Det gjelder naturlig spawning, tilfeldige tick som avlinger som vokser, regn og snø. Entitetene kjører uansett på én tråd, så ingenting endrer seg så lenge alle er på samme sted.

Da spawner mobs og vokser avlinger etter vanillas regler og like ofte som i vanilla, men ikke på nøyaktig de stedene vanilla ville valgt.

Vil du slå det av, setter du `parallel-regions=false` i `calcite.properties` og starter serveren på nytt. Standardverdien `auto` går etter hvor mange prosessorer serveren får bruke, og `true` slår det på også med én eller to. Når serveren starter, logger den `Parallelle regioner: på` eller `Parallelle regioner: av`.

## Språk {#language}

Calcites egne kommandoer, varsler i spillet (meldinger om omstart og krasj over hotbaren, beskjeden spillere får når de må koble til på nytt eller ved en oppgradering, fremdrift for forhåndsgenerering) og Calcites egen konsollvisning og serverlogger finnes på engelsk (`en`), forenklet kinesisk (`zh`), japansk (`ja`), spansk (`es`), brasiliansk portugisisk (`pt`), norsk bokmål (`nb`), svensk (`sv`), tysk (`de`) og polsk (`pl`).

Som standard står `language=auto` i `calcite.properties`:

- Hver spiller i spillet ser Calcite-meldingene på språket til Minecraft-klienten sin, og på engelsk hvis Calcite ikke har det språket ennå. En klient på nynorsk (`nn_no`) får norsk bokmål.
- Interaktive terminaler finner språket til systemet (`LC_ALL`, `LC_MESSAGES`, `LANG`). Pipes, hostingpaneler og `logs/latest.log` forblir kompatible med vanilla.
- Du kan velge språk for serveren ved å sette `language` til `zh`, `ja`, `es`, `pt`, `nb`, `sv`, `de`, `pl` eller `en`. Du kan også bruke språkkoder som `zh-CN`, `pt-BR`, `nb-NO` og `sv-SE`.
- Operatører og konsollen kan bytte språk mens serveren kjører, med `/language [auto|en|zh|ja|es|pt|nb|sv|de|pl]`.
- Egne meldinger om omstart eller krasj som du har skrevet i `calcite.properties`, vises ordrett og blir ikke oversatt.

## Heartbeat {#heartbeat}

For å telle aktive Calcite-servere uten å samle inn måledata sender en server én liten HTTPS POST til `https://calcitemc.com/api/heartbeat` 3 minutter etter oppstart, og deretter én gang i timen. Forespørselen inneholder bare en tilfeldig UUID per installasjon, som lagres i `cache/heartbeat-id`:

```json
{"id":"123e4567-e89b-42d3-a456-426614174000"}
```

Ingenting annet sendes: ingen informasjon om operativsystem eller maskinvare, verken antall spillere eller navnene deres, ikke verdensnavnet, ikke MOTD og verken port eller adresse. Mottakeren slår av logging av HTTP-tilgang, fjerner videresendte IP-headere og lagrer bare `(id, last_seen)` for å telle unike servere som har vært aktive i løpet av et vindu på 90 minutter. Den lagrer også det høyeste antallet for hver dag. [Forsiden](https://calcitemc.com/nb) viser begge tallene.

Heartbeat-en kjører på en bakgrunnstråd med korte tidsavbrudd, gir ingen feilmelding når serveren er offline, og kjører aldri under `--replay` eller økter i testriggen. Vil du slå den av, setter du `heartbeat=false` i `calcite.properties`.

## Oppdateringer og oppgraderinger {#updates-and-upgrades}

Calcite skiller mellom oppdateringer innenfor samme Minecraft-versjon og oppgraderinger til en ny Minecraft-versjon:

- `update` henter den nyeste nightlyen for Minecraft-versjonen din, eller den nyeste stabile utgivelsen hvis serveren følger dem, og sjekker SHA-256 direkte mot `https://github.com/ellipog/calcite/releases/download/<tag>/SHA256SUMS`. Programmet og Wasmtime-biblioteket lagres som `calcite.prev` og `libwasmtime.so.prev` (på Windows `wasmtime.dll.prev` og `calcite.pdb.prev`, på macOS `libwasmtime.dylib.prev`). Begge filene byttes ut samtidig. På Linux og macOS skjer det med hot restart uten at spillerne kobles fra. Windows gir den aktive `.exe`-filen nytt navn og starter serveren på nytt på vanlig måte. Utgaver uten Wasmtime, som 26.3, lar det gamle biblioteket ligge. Med `update check` kan du sjekke uten å installere. Bruk `update <tag>` for å velge en bestemt utgave, for eksempel `update 1.0.0`, og `update rollback` for å få tilbake forrige program og bibliotek. Ble en oppdatering avbrutt og angret, kjører du allerede forrige versjon. Da sier `update rollback` at det ikke er noe å angre og lar filene være. Hvis siste endring omfattet plugins, gjenoppretter `update rollback` også `plugins/` og `plugins-data/` ved omstart. Gjaldt den bare plugins, lar den programfilen være (se [Plugins ved oppgradering og rollback](../hosting.md#plugins-across-upgrades-and-rollbacks)). `update --plugins` oppdaterer også de installerte pluginene. Den sjekker først [pluginkatalogen](#the-plugin-directory) valgt i `calcite.properties` og avbryter hvis sjekken mislykkes.
- `update channel` sier om serveren følger nightlyer eller stabile utgivelser, og `update channel release` og `update channel nightly` bytter. Det de endrer, er `update-channel` i `calcite.properties`, som er `auto` som standard: nightlyer på en nightly og stabile utgivelser på en stabil utgivelse. Byttet installerer ingenting i seg selv. Kjører serveren en nightly med endringer som den nyeste stabile utgivelsen ikke har, sier `update` fra og installerer ingenting, hvis du ikke legger til `--force` ([Nightlyer og stabile utgivelser](start.md#nightlies-and-stable-releases)).
- `upgrade` eller `upgrade <version>` oppgraderer til en nyere Minecraft-versjon. Du kan ikke nedgradere. Før serveren tar sikkerhetskopi eller laster ned noe, sjekker den hovedversjonen av plugin-API-et i `api_version` og eventuelle låste verdier for `mc_version` og `protocol` for hver plugin i `plugins/`. Den lister opp hvilke plugins som ikke passer og hvorfor, og viser på egne linjer hvilke den ikke kan sjekke fordi API-versjonen eller protokollen er ukjent. Deretter stopper den. Utgaver fra før `releases.json` fikk protokollnummer, mangler dette nummeret. Da stopper en plugin med låst `protocol` alltid oppgraderingen. `upgrade <version> --force` fortsetter likevel. `--no-plugins` hopper ikke over sjekken. Kjører noen av pluginene som WASM, laster serveren deretter ned utgivelsen og sjekker at hver av dem fortsatt lar seg kompilere med Wasmtime-biblioteket i den. Hvis en av dem ikke gjør det, stopper oppgraderingen, og `--force` hopper ikke over dette. Som standard kopieres så verdensmappen til `backups/pre-upgrade-<from>-<timestamp>/`. Har du plugins, kopieres `plugins/` og `plugins-data/` til `backups/pre-upgrade-<from>-<timestamp>-plugins/`. `--no-backup` hopper over begge kopiene. Spillerne kobles fra med beskjed om ny versjon, og det nye programmet starter. Plugins oppdateres foreløpig ikke ved oppgradering. `upgrade check` viser nyere Minecraft-versjoner.

En Legacy-utgave for x86-64-v2 (se [Last ned en nightly](start.md#download-a-nightly)) kan bare oppdateres eller oppgraderes til andre Legacy-utgaver. Hvis utgivelsen mangler et Legacy-arkiv, stopper både `update` og `upgrade` med en melding før de tar sikkerhetskopi eller laster ned noe. De installerer aldri standardutgaven for x86-64-v3, som krever AVX2.

For å finne nye utgivelser leser Calcite `https://calcitemc.com/api/releases.json`, slik at servere på delte hosting-IP-er slipper unna grensen for kall til GitHubs API. Alle arkiver og sjekksummer lastes likevel ned direkte fra GitHub Releases.

Bare `upgrade` går over til en nyere Minecraft-versjon. `update` kan kjøre av seg selv, med to innstillinger i `calcite.properties`:

- `auto-update` er `check` som standard. Da sier konsollen fra når det finnes en nyere versjon. `apply` installerer den, og `off` gjør ingen av delene. Serveren sjekker 15 sekunder etter oppstart og deretter hver 6. time. Er miljøvariabelen `CI` eller `GITHUB_ACTIONS` satt, er det slått av.
- `auto-update-when` er `anytime` som standard. Med `empty` venter `apply` til ingen er pålogget.

Fra RCON krever både `update` og `upgrade` at `restart-into-from-rcon=true` er satt. Det gjør ikke `update check`, `upgrade check` og `update channel` alene.

## Plugins {#plugins}

Plugins kan vise virtuelle HUD-elementer til utvalgte spillere uten å endre poengtavlen i verdenen.

Med standardinnstillingen `plugin-reload-registry-policy=refuse` krever endringer i synkroniserte registre `/restart`. Velg `reconfigure` for å tillate nye oppføringer og [kompatible endringer i items](../plugins/registries.md#items-on-vanilla-clients) uten å koble fra spillere. Eksisterende ID-er, intervaller for blokktilstander og handles forblir uendret. En plugin kan også erstatte, deaktivere eller gjenopprette egne items som bygger på vanilla-items. Andre endringer i eksisterende oppføringer, med unntak av pluginens egne oppskrifter, og endringer i nettverkskroker krever fortsatt `/restart`. Serveren avviser bytter under opptak og avspilling.

Med `reconfigure` kan en plugin legge til, endre eller fjerne egne [oppskrifter](../plugins/registries.md#recipes) ved `/plugin reload`. Hvis bare oppskriftene endres, kan spillerne fortsette uten at klienten konfigureres på nytt.

Hvis pluginen tilbyr tjenester, sjekker serveren ved [ny innlasting mens serveren kjører](../plugins/reloading.md#services) også om den nye versjonen kan beholde handlene som andre plugins bruker.

`/plugin install <id>` installerer en plugin fra butikken: se [Installere plugins](installing-plugins.md). Vil du legge inn en selv, legger du den i `plugins/`, ved siden av `server.properties`:

| Hva | Lastes som |
| --- | --- |
| `name.calcite` | En zip med `plugin.toml` og ett eller flere bygg: `plugin.wasm`, native biblioteker (som kjører direkte på maskinen) under `native/` eller kildekode under `src/`. `data/` og `assets/` er valgfrie |
| `name.wasm` | En løs WASM-modul, med et valgfritt `name.toml`-manifest ved siden av |
| `name.so`, `name.dll`, `name.dylib` | Et native bibliotek, med sin `plugin.toml` som `name.toml` ved siden av, hvis den har en |
| En mappe med `plugin.toml` og `calx.toml` | Klarert kildekode, som bygges når `compile-source-plugins` er på eller serveren kjører med `--dev`, og mellomlagres i `cache/plugins/` |

Installer en WASM-plugin **på bare én måte**: Legg `plugins/hello.calcite` med bare `plugin.toml` og `plugin.wasm` i roten av zip-filen, eller legg `plugins/hello.wasm` og `plugins/hello.toml` side om side.

For plugins som ikke står i `trusted-plugins`, bruker serveren som standard `plugin.wasm` hvis filen finnes, ellers en passende native-utgave. For plugins på listen foretrekker den en native-utgave som passer til operativsystemet og prosessoren, for eksempel `native/linux-x64.so`. Finnes ingen slik utgave, bruker den `plugin.wasm` hvis den finnes.

Sett `require-trusted-plugins=true` for streng modus. Da avviser serveren ferdigbygde native-biblioteker fra plugins utenfor listen, krever eksplisitte rettigheter i `plugins/capabilities.toml` for utvidede rettigheter og laster bare medfølgende `data/`-pakker fra klarerte native-plugins. I denne modusen avvises en pakke utenfor listen hvis den har en passende native-utgave, selv om den også inneholder `plugin.wasm`. Unntaket er når `wasm-plugins` velger WASM.

Vil du kjøre `plugin.wasm` i stedet, legger du til plugin-ID-en i `wasm-plugins`. Skill flere ID-er med komma. Da brukes WASM selv om pluginen har en native-utgave eller mangler i `trusted-plugins`. Har du oppgitt ID-en og `plugin.wasm` mangler, lastes ikke pluginen inn. `wasm-plugins=*` velger WASM for alle plugins med `plugin.wasm`. Andre plugins lastes som før, og konsollen varsler én gang hvis de kjører native. Du kan kombinere `*` og ID-er. Plugins du har navngitt, må fortsatt ha `plugin.wasm`.

En plugin som tvinges til å bruke WASM, beholder rettighetene sine. Med `require-trusted-plugins=true` får en klarert plugin fortsatt alle rettigheter den ber om unntatt `session_op`, `action_audit`, `udp_listen`, `tcp_listen`, `mine_from_origin`, `mining_observer`, `visibility_control`, `reserved_loot`, `ore_settings`, `pause_hold`, `mine_as_player` og `protect_mining`, akkurat som når den kjører native. Alle virker i WASM. Datapacken i `data/` lastes bare for native-plugins og blir derfor utelatt. Det er også noen forskjeller i hvordan koden kjører:

- `usize` og `isize` er 32 bit i stedet for 64.
- `plugin-heap-mb` begrenser minnet til hver instans i stedet for minnet til ett kall. Minnet beholdes mellom kall og krymper aldri. Alle kall deler én instans. En terrengplugin har i tillegg opptil 16 instanser for trinnene i verdensgenereringen.
- Et kall som går over tidsbudsjettet, avbrytes der det er, omtrent 1 ms etter grensen (16 ms på Windows). Et native-kall avbrytes bare hvis det går tomt for drivstoff og er bygd med drivstoffmåling. Returnerer det for sent, regnes det som en feil.
- Etter en panic, en felle eller et kall som stoppes fordi det overskrider budsjettet, kjører neste kall til pluginen i en ny instans. Da er alt pluginen hadde i sitt eget minne, borte. Det serveren tar vare på for den, for eksempel data og oppgaver, beholdes. En plugin som ber om `hold_tick`, slik de som er konvertert fra Java gjør, startes på nytt fra begynnelsen når ticket er over, og mister det den ikke hadde lagret.

Ved avspilling brukes pluginene i `plugins/` og dagens `calcite.properties`, uansett hva som ble brukt under opptaket. Med en annen verdi for `wasm-plugins` får du bare samme resultat hvis begge utgavene oppfører seg likt.

Wasmtime er et delt bibliotek, atskilt fra pluginmanifestet. Når den første WASM-pluginen lastes, sjekker serveren filen som `CALCITE_WASMTIME` peker på, og ser deretter etter `libwasmtime.so`, `wasmtime.dll` eller `libwasmtime.dylib` ved siden av programfilen til serveren. Den laster ikke ned Wasmtime automatisk.

Pluginpakker må ha unike navn på oppføringene og holde seg innenfor 512 MiB både på disk og utpakket. Hver utpakket oppføring kan være på høyst 128 MiB, men 256 MiB for `plugin.wasm` og 1 MiB for `plugin.toml`. En native plugin kan logge opptil 128 linjer og 64 KiB per kall, medregnet linjeskift inne i meldingene.

Pluginene leses parallelt når serveren starter, og lastes i den rekkefølgen avhengighetene krever. Konsollen viser hvor lang tid hver av dem brukte. Et kall til en plugin som får panic eller går over `plugin-tick-budget-ms`, stoppes uten at serveren stopper, og etterlater en rapport i `crash-reports/plugin-<time>-<id>.txt`. Etter `plugin-fault-limit` slike feil innenfor `plugin-fault-window-seconds` blir pluginen slått av, og operatørene får beskjed i chatten. Med `plugin-fault-limit=0` slås ingen av, og `fault-limit` i `plugins/capabilities.toml` setter grensen for én enkelt plugin ([Feil](../plugins/capabilities-and-budgets.md#faults)). Hvis pluginen som styrer tillatelsene, slås av, beholder bare operatører på nivå 4 de tilgjengelige plugintillatelsene til den lastes inn igjen eller en annen plugin tar over. Med `plugin-permission-fallback=true` gjelder standardverdien for hver tillatelse. Da kan spillere få tillatelser de tidligere ble nektet. Det samme gjelder hvis `permissions` i `plugins/overrides.toml` angir en gyldig plugin-ID, men ingen plugin tar ansvar for tillatelsene. Hvis dette skjer ved oppstart, skriver Calcite en advarsel i loggen. Start serveren på nytt etter at du har rettet valget. Calcite sjekker valget ved oppstart og når en plugin overtar, beholder eller gir fra seg ansvaret ved ny innlasting.

Budsjettene måler CPU-tiden kallene bruker på tråden sin. Tid maskinen bruker på annet arbeid, for eksempel ved overbelastning eller veksling til disk, belastes ikke pluginen. Tar kallet mer enn fire ganger budsjettet i faktisk tid og minst ventetidsgrensen, regnes budsjettet likevel som overskredet. Ventetidsgrensen er `plugin-call-wait-ms` i `calcite.properties` (1000 ms som standard, 50 til 10000), og `wait-ms` under `[plugins.<id>]` i `plugins/capabilities.toml` setter den for én plugin. Plugins som kan holde ticken igjen, og live-instanser, beholder sin lengre grense. Slik fanges også plugins som sover eller venter på en lås eller I/O. På Linux og Windows regnes ikke tiden maskinen holder tråden igjen, med i den faktiske tiden, for eksempel når alle prosessorene er opptatt eller CPU-grensen til en container er brukt opp. På Windows regnes den med hvis tråden også sov eller ventet på noe omtrent samtidig, og på macOS regnes den alltid med, fordi de ikke oppgir hvor lenge det varte. Hvis serveren stopper et kall for å holde sin egen tick-frist før budsjettet til pluginen er brukt opp, forkastes virkningene av kallet, men det regnes ikke som en feil. `plugin-worldgen-budget-ms` (500 som standard) er budsjettet for hvert trinn når en plugin genererer en chunk.

`plugin-terrain-tickets` begrenser det samlede antallet ventende og aktive [terrengforespørsler](../plugins/api/world.md#terrain_request) for alle plugins. Standardverdien er 16, og minsteverdien er 1. Hver tillatelse venter i opptil 100 tick på at chunken skal bli ferdig lastet. Når chunken er ferdig lastet, styrer `plugin-terrain-ready-ticks` (standard 100, minst 1) hvor lenge tillatelsen holdes aktiv: verdier på 100 eller lavere begrenser den gjenværende tiden uten å forlenge den, mens verdier over 100 holder den ferdig lastede chunken i så mange tick. Kort varighet passer for bakgrunnsgenerering, men serveren kan laste ut chunken før pluginen får lest den. Høyere verdier lar serveren generere eller holde flere chunker lastet samtidig, og kan øke minnebruken og størrelsen på verdenen.

Som standard (`require-trusted-plugins=false`) gir Calcite de kjente rettighetene i `plugin.toml`, bortsett fra `ore_settings`, `pause_hold` og dem som står under `deny`. Calcite logger tildelte utvidede rettigheter ved oppstart. Med `require-trusted-plugins=true` gis utvidede rettigheter i `plugins/capabilities.toml`. Filen kan også trekke tilbake rettigheter eller gi en plugin egne budsjetter. Hvis filen finnes, men ikke kan leses eller tolkes, lastes ingen plugins før den er rettet:

```toml
[plugins.homes]
grant = ["console"]
deny = ["files"]
tick-budget-ms = 20
heap-mb = 512
```

Alle plugins kan kalle tjenestene en annen plugin tilbyr. Tjenesten kjører som en del av kallet. Grensen per tjenestekall er den laveste av tjenestens eget tick-budsjett og tiden den som kaller har igjen, minus 1 ms. Den som kaller, belastes høyst denne grensen. Bruker tjenesten mer enn 2 ms CPU-tid utover grensen (18 ms for WebAssembly på Windows), føres feilen på tjenesten. Det samme gjelder hvis den bruker mer enn fire ganger grensen i faktisk tid og minst ventetidsgrensen. Her regnes også tiden i underliggende tjenester med. Grensen for faktisk tid begrenses av det den som kaller har igjen av sin egen grense for faktisk tid (fire ganger tick-budsjettet eller ventetidsgrensen, det største), etter tidligere tjenestekall, men ligger aldri mindre enn 2 ms over grensen per kall. Har den som kaller brukt opp tiden, avvises tjenestekallet. Ticken venter til tjenesten stopper. En WebAssembly-tjeneste stoppes omtrent 1 ms etter grensen, eller 16 ms på Windows, der klokka går i trinn på 15,6 ms. En native-tjeneste stopper når den går tom for drivstoff. Jo lengre tid den bruker per enhet drivstoff, desto senere stopper den. En tjeneste som overskrider grensen kraftig, for eksempel fordi den sover, forsinker ticken ved hvert kall til feilene deaktiverer den. Standardgrensen er fem feil på ett minutt.

Når et ferdigbygd native-bibliotek åpnes, kan det kjøre kode før Calcite rekker å undersøke det. Native-kode kjører direkte i serverprosessen uten sandbox, også for plugins som ikke står på listen. Calcite varsler når det laster inn et slikt bibliotek, og logger utvidede rettigheter som gis automatisk når `require-trusted-plugins=false`. Legg bare til en ID i `trusted-plugins` hvis du stoler på programfilen. I streng modus (`require-trusted-plugins=true`) får plugins utenfor listen bare de 9 grunnleggende rettighetene eller det som gis eksplisitt i `plugins/capabilities.toml`, mens plugins på listen får alle rettigheter de ber om unntatt `session_op`, `action_audit`, `udp_listen`, `tcp_listen`, `mine_from_origin`, `mining_observer`, `visibility_control`, `reserved_loot`, `ore_settings`, `pause_hold`, `mine_as_player` og `protect_mining`. Disse må du gi eksplisitt i `plugins/capabilities.toml`.

Under utvikling legger du bare til ID-er med kildekode du stoler på, i `trusted-source-plugins` (kommaseparert). Det tillater bygg med `--safe-only` uten å gi ekstra rettigheter fra hosten eller tillate ferdigbygde biblioteker. Det er ingen sandbox: Selv en hjelpemodul kan skrive filer eller stoppe serveren. Kildekode som bruker `unsafe`, `extern`, C (`[c]`) eller ekstra avhengigheter, krever `trusted-plugins` i stedet.

Verken `--dev` eller `compile-source-plugins` gjør en plugin klarert. Calcite sjekker klareringen for mapper, kildekode i pakker og mellomlagrede bygg, og kontrollerer mellomlagrede biblioteker mot byggeregisteret. Sørg for at `plugins/` og `cache/plugins/` er under serverens kontroll. `cache/plugins/compiled/` inneholder den kompilerte koden til WebAssembly-plugins, så de ikke kompileres på nytt ved hver oppstart. Mappen tar opptil tre ganger så mye plass som `.wasm`-filene deres, og du kan slette den mens serveren er stoppet. En plugin som krasjer serveren, blir værende i karantene til du kjører `quarantine release <id>`.

[Kameraer og grenser](../plugins/virtual-objects.md#camera-and-border) gjelder per spiller. [Lyder og partikler](../plugins/worlds-and-blocks.md) kan sendes til én spiller eller til spillere i nærheten.

### Resource packs for plugins {#plugin-resource-packs}

Plugins kan gi spillerne resource packs på to måter. Spillerne laster ned begge fra porten spillet bruker, så du trenger ikke å sette opp noe.

**Pakken laget av `assets/`-mappene til plugins** tilbys alle spillere som kobler til, separat fra serverens `resource-pack`. Spilleren kan takke nei. Calcite slår sammen `assets/` fra pakkene eller kildemappene til aktive plugins. Hvis to plugins har samme filsti, bruker Calcite filen fra den som lastes inn sist, og logger konflikten. Når en plugin er lastet inn på nytt, og etter en hot restart, får spillerne som er inne, en ny pakke bare hvis innholdet har endret seg. Kommandoen `/reload` fra vanilla bygger den ikke på nytt. Vil du ikke ha pakken, setter du `plugin-resource-pack-assets` til `false`.

**Pakker en plugin publiserer** mens serveren kjører, går til spillerne pluginen gir adressen til. Lager du plugins, se [Resource packs](../plugins/resource-packs.md).

Calcite har en kopi av hver pakke som deles fra porten til spillet, i `cache/plugins/packs/`, og sletter den når pakken erstattes eller trekkes tilbake, pluginen slutter å kjøre eller serveren stopper. Fjerner du en plugin, blir ingen kopier liggende. Disse innstillingene i `calcite.properties` gjelder for pakkene:

| Innstilling | Standard | Hva den styrer |
| --- | --- | --- |
| `plugin-resource-pack-assets` | `true` | Om spillerne tilbys pakken laget av `assets/`-mappene til plugins |
| `plugin-resource-pack-url` | tom | Starten på adressen til alle pakker. Bruk den når spillerne ikke kan laste ned fra adressen de kobler til med. Porten til spillet svarer på forespørsler under den, eller adressen i `plugin-resource-pack-bind` hvis den er satt |
| `plugin-resource-pack-bind` | tom | En egen adresse og port for pakkene, for eksempel `127.0.0.1:8660`, for en webserver eller omvendt proxy som sender forespørslene videre dit. Sett også `plugin-resource-pack-url` til adressen spillerne når. Proxyen må sende stien i URL-en videre uendret |
| `plugin-resource-pack-downloads-per-address` | `16` | Hvor mange pakker én IP-adresse kan laste ned samtidig fra porten til spillet. `0` betyr ingen grense |

- **Velocity:** Klientene kobler til proxyen, som ikke kan dele ut pakker. Før du setter `plugin-resource-pack-url`, tilbys ikke spillerne pakken laget av `assets/`-mappene, og plugins får ingen adresse til sine. Bruk en adresse som går rett til denne serveren, for eksempel `http://203.0.113.5:25566/`, eller en webserver som sender forespørslene videre til den.
- **Tunneler og andre TCP-proxyer:** Du trenger ikke å sette opp noe hvis de sender tilkoblingene videre uendret. Ser det ut som om alle spillerne kommer fra samme IP-adresse, øker du `plugin-resource-pack-downloads-per-address` eller setter den til `0`. Slipper de bare gjennom Minecraft-trafikk, mislykkes nedlastingene, og du trenger `plugin-resource-pack-url`.
- **Båndbredde:** Nedlastingene deler serverens tilkobling med spillet. Til sammen får de høyst 80 MiB i sekundet, og høyst 256 kan pågå samtidig. Det er denne grensen som beskytter serveren. Grensen per adresse hindrer bare at én klient tar alle plassene.
- **Omstart:** Når `crash-keep-players` er på, fortsetter en nedlasting gjennom en hot restart. Ellers blir den brutt, og spilleren må starte den på nytt.
- **Tilgang:** Porten til spillet sender pakkene over HTTP uten kryptering, og alle som har adressen til en pakke, kan laste den ned.

### Plugins konvertert fra Java {#plugins-converted-from-java}

En plugin laget av en Java-plugin for Paper har `follows = "paper"` i sin `plugin.toml`, og det er konvertereren som skriver det. Mens en slik plugin kjører, gjør serveren dette som Paper:

| Hva | I spillet | Som på Paper |
| --- | --- | --- |
| Det de andre får beskjed om når en spiller blir kastet ut | Navnet kan klikkes på | Navnet er vanlig tekst |
| Navnet på den som skriver i chatten | Navnet kan klikkes på | Navnet er vanlig tekst |
| Når en spiller først kom inn og sist logget inn | Lagres ikke | Lagres i spillerens fil, i `bukkit` og `Paper` |
| Ruten på hurtiglinjen en spiller har valgt etter å ha dødd og kommet tilbake | Den første | Den de hadde valgt |
| Hvor langt en spiller har gått siden forrige fottrinn, etter å ha dødd og kommet tilbake | Telles fra null | Telles videre |
| Det spillerens klient får sammen med inventaret når spilleren kommer tilbake eller bytter verden | Ingen attributter | Spillerens attributter også |
| Det en spiller beholdt da de døde, med `keepInventory`, for fremskritt om ting i inventaret | Regnes som nytt når spilleren kommer tilbake | Regnes ikke som nytt |
| Selektorer, poeng og data i en bok når den åpnes eller legges på en lesepult | De byttes ut med verdiene sine, og boken merkes som ferdig | Boken forblir som den er |
| Det `/time` og søvn endrer i en verden som en plugin har gitt en egen tid | Tiden i den verdenen og den som alle de andre verdenene deler | Bare tiden i den verdenen |
| Å ri på en spiller | Ingenting kan det | En plugin kan la en spiller eller en entitet gjøre det |
| Et monster som en slik plugin lager på vanskelighetsgraden Fredelig | Det kan ikke lages | Det lages, og er borte et tick senere |
| Hvor en spiller havner når de går av det de rir på | Plugins får ikke vite om det | Plugins får vite om det som en teleportering, og kan avslå den eller velge et annet sted |
| Det en spiller får vite om en kommando som ikke kan leses | To meldinger | Én melding med begge linjene |
| Forslag til en kommando når det ikke finnes noen | Et tomt svar | Ikke noe svar |
| En spiller som er død og ikke har kommet tilbake ennå | Kan chatte og kjøre kommandoer | Kan ikke |
| Det som kommer først inn i verdenen når en mob dør | Gjenstandene | Erfaringen |
| Det som kommer først når en spiller dør | Meldingen, og så gjenstandene | Gjenstandene, og så meldingen |
| En meny som er åpen når spilleren dør | Er åpen til kroppen forsvinner, et sekund senere | Lukkes med en gang, og det som er på pekeren eller i et arbeidsrutenett, blir kastet |
| Skaden fra en kastet trefork som har lagret en egen `damage` | 8, før fortryllelser | Det som er lagret, før fortryllelser |
| Hvem som får rettighetene når `/op` nevner noen som ikke har vært inne ennå, på en server som ikke sjekker kontoer | Den som har navnet med små bokstaver | Den som har navnet slik det er skrevet |
| Hvor andre hører at en blokk plasseres | Ved den nye blokken | Ved blokken som ble klikket på |
| UUID-en til en ny verden som en slik plugin lager | Alltid den samme for en verden med det navnet | En tilfeldig, som lagres i verdenens mappe |
| En kopi av mappen til en åpen verden som fortsatt har den verdenens UUID | En plugin kan åpne den | Den åpnes ikke, og konsollen sier hvorfor |
| Det en plugin legger i en spillers hånd, eller tar ut av den, når en blokk er i ferd med å bli ødelagt | Endres etter at blokken er ødelagt | Endres først: Blokken slipper det den skal etter det som er i hånden da, og det slites |
| Det en plugin legger i en spillers inventar når en av gjenstandene slites eller repareres | Den kan ikke legge noe der da | Det ligger der før gjenstanden slites eller repareres |
| Hva et kastet item, en ildkule, en shulkerkule eller en rakett gjør ved en blokk når en slik plugin avbryter treffet | Forsvinner uten virkning, og en rakett flyr videre | Virker som alltid, og bare blokken forblir som den er |
| Tidene til en ovn eller et bryggestativ som en plugin setter gjennom menyen en spiller har åpen | Vises bare, til blokken sender sine egne en tick senere | Settes i blokken, som fortsetter derfra |
| Hva andre får tilsendt om en shulkerboks, en kiste, en bunt eller en ladd armbrøst som noen holder eller har på seg, eller som ligger på bakken eller henger i en ramme | Alt som er i den | En tom boks, en bunt med papir etter hvor full den er, og en armbrøst med en vanlig pil eller rakett. Den som har gjenstanden i inventaret, ser alt |
| Hva klienten til en spiller får vite når rustningen eller den andre hånden endres mens en meny er åpen | Ingenting før menyen lukkes | Hver endring, en tick senere |
| Navnet en spiller vises med | Navnet spilleren kom inn med | En plugin kan endre det til spilleren går. Rettigheter og lagrede data hører fortsatt til spillerens egen konto |

Alt annet er som i spillet, og på en server uten en slik plugin er dette det også. Sett `follow-paper=false` i `calcite.properties` for å beholde også dette som i spillet. Standard er `true`. En konvertert plugin som regner med noe av dette, kan da oppføre seg annerledes enn på Paper.

Noen plugins trenger hverandre. Noen bruker klassene til en annen plugin, og noen spør andre plugins før de gjør enkelte ting selv. En som feller hele trær, spør om hver blokk, slik at en plugin som beskytter områder, kan si nei. På Calcite virker begge deler bare innenfor én pakke, så hvis de konverteres hver for seg, ødelegger den første blokker i beskyttede områder. For å konvertere alle pluginene på en server legger du jar-filene deres i en mappe og kjører `calx tools/jar2calcite.calx MAPPE --each plugins`. Plugins som trenger hverandre, havner da i samme pakke, og hver av de andre får sin egen. Konvertereren sier hvilke som havner sammen og hvorfor, og hvilke plugins som fortsatt ikke blir spurt om noe. Serverens logg nevner dem også.

Når du skal oppdatere en plugin som er i pakke med andre, bytter du ut den gamle jar-filen med den nye og kjører samme kommando igjen, for alle plugins i en pakke må konverteres sammen. Et kall som tar for lang tid, avsluttes med en feil i loggen, og pluginene kjører videre. Normalt skjer det etter 12,5 sekunder, halvparten av `crash-hang-seconds`. På en treg maskin med tunge plugins setter du `crash-hang-seconds=60` i `calcite.properties`, og et kall kan ta 30 sekunder. Spillere som klienten ikke hører noe for på 30 sekunder, mister fortsatt forbindelsen. Hvis én av dem krasjer, eller kallet ikke tar slutt da heller, stopper alle i pakken til du laster den på nytt. En pakke har plass til høyst 256 MiB kode. Får ikke alle plugins som spør hverandre plass, holdes først de som spør om blokker, sammen, og så de som spør om skade og teleportering. Legger du til `--apart`, deler bare plugins som trenger hverandres klasser, pakke. For å legge alle plugins i én pakke kjører du `calx tools/jar2calcite.calx MAPPE plugins/converted.calcite`. Den bruker mer minne og lengre tid på å laste.

Første start med en ny eller oppdatert plugin kompilerer den, og det tar lengre tid og krever mer minne enn senere starter. Seks plugins brukte rundt 30 sekunder på en i9-13900K med 8 tråder, og høyst 0,8 GiB med hver sin pakke. I én pakke brukte de rundt 40 sekunder og 2 GiB. Senere starter tok under et sekund og høyst 0,4 GiB. Loggen advarer før serveren kompilerer en plugin som trenger mer minne enn det som er ledig.

Sier loggen at en plugin ble konvertert med en eldre konverterer, må du konvertere jar-filen på nytt.

### Nettsider fra plugins {#plugin-web-pages}

Plugins med rettigheten `web` kan ha nettsider, for eksempel et kart, på adressen spillerne kobler til: `http://play.example.com:25565`. Sidene er på porten til spillet, så du trenger ikke å åpne noen annen port. Lager du plugins, se [Nettsider](../plugins/web-pages.md).

| Innstilling | Standard | Hva den styrer |
| --- | --- | --- |
| `plugin-web` | `true` | Om plugins kan ha nettsider |
| `plugin-web-url` | tom | Hvor nettlesere finner sidene. Bruk den når de ikke kan bruke adressen spillerne kobler til med. Lenkene plugins gir, starter med den. Har den en sti, må det som sender forespørslene videre, ta bort stien |
| `plugin-web-bind` | tom | En egen adresse og port for sidene, for eksempel `0.0.0.0:8100`. Er den tom, er sidene på porten til spillet. Når bare denne maskinen adressen, må du sette `plugin-web-url` også |
| `plugin-web-connections-per-address` | `32` | Hvor mange tilkoblinger én offentlig IP-adresse kan ha til sidene samtidig. `0` betyr ingen grense |

- **HTTPS:** Sidene sendes over HTTP uten kryptering, så alle på veien kan lese dem, innlogginger også. Vil du ha HTTPS, setter du en webserver som Caddy eller nginx foran. La den sende forespørslene videre til porten til spillet eller til `plugin-web-bind`, med `Host`-headeren uendret, og sett `plugin-web-url` til `https://`-adressen dens. Da ser det ut som om alle besøkende kommer fra webserveren.
- **Velocity:** Nettlesere kan ikke nå sidene gjennom proxyen. Sett `plugin-web-url` til en adresse som går rett til denne serveren, eller til en webserver som sender forespørslene videre til den.
- **Sikkerhet:** En plugin med `web` velger et program på denne maskinen som besøkende da kan nå. Med `require-trusted-plugins=true` får bare plugins i `trusted-plugins`, og de du gir rettigheten til, lov til det.
- **Belastning:** Sidene har sin egen tråd, så besøkende gjør ikke spillet tregere, men de deler båndbredden til serveren. Alle sidene har til sammen høyst 1000 tilkoblinger og 64 MiB minne til det som venter på å bli sendt. På Linux og macOS bruker hver tilkobling to fildeskriptorer. Calcite hever sin egen grense for dem, men det er plass til færre tilkoblinger der `ulimit -Hn` er under 2512.
- **Omstart:** Når `crash-keep-players` er på, holder sidene seg oppe gjennom et krasj og en hot restart på Linux og macOS. Ellers blir åpne sider brutt, og nettleserne må koble til på nytt.
- **Windows:** Sider på porten til spillet kan måtte vente på en tick som tar lang tid. Med `plugin-web-bind` slipper de det.

### KI-agenter {#ai-agents}

Med `agent-tools=true` kan KI-agenter som Claude Code og Codex bruke serveren over MCP, hver med sin egen nøkkel. Det er av som standard.

1. Sett `agent-tools=true` og start på nytt. Loggen sier hvor agentene kobler til: `http://localhost:25585/mcp`, eller på `management-server-port` hvis du har satt en.
2. Skriv `agents add <name> <level>` i konsollen. Nøkkelen skrives til `agents/<name>.key`.
3. Gi agenten adressen, og nøkkelen som bearer-token: `Authorization: Bearer <key>`.

Nivået er `look`, `play` eller `full`. Hvert nivå har også verktøyene til nivåene før.

- **`look`** viser hvordan det går med serveren og hvem som er på, ticktider, minne og hva hver plugin koster, loggen og innstillingene, og blokkene, entitetene og et kart over et område. Det endrer ingenting.
- **`play`** har også sin egen spiller, som heter `AI-<name>`, og som blir med, ser seg rundt, går, chatter, bryter og setter ut blokker, bruker gjenstander, slåss, åpner beholdere og lager ting. Den trenger ingen Minecraft-konto og sjekkes ikke mot hvitelisten, men du kan sparke den ut og utestenge den. Den tar ingen spillers plass, og ingen må vente på at den sover. Høyst 8 spiller samtidig. Hver agent har én spiller, så legg til en agent til hvis du trenger to. Den drar når agenten ikke har brukt den på 10 minutter, og når serveren starter på nytt eller går tilbake til et øyeblikk. Spilleren ser ikke gjennom vegger, men verktøyene i `look` gjør det.
- **`full`** kjører kommandoer slik konsollen gjør, endrer innstillinger og kjører ticks. Gi det bare til en agent du ville latt bruke konsollen. Operatører får vite hva kommandoene gjør. Agenten kan ikke bruke `/agents`. Som over RCON kan den bare oppdatere Calcite og endre plugins med `restart-into-from-rcon=true`. Den kan også [lagre et øyeblikk](#moments) av serveren og gå tilbake til det.
- **Plugins:** Med `full` kan en agent også skrive plugins i Calx, bygge dem og legge dem på serveren. Da må [Calx](https://calxlang.com) være installert på maskinen serveren kjører på. En plugin kan endre alt i spillet, så gi `full` bare til en agent du ville stolt på med hele serveren. Agentenes plugins kjører som WebAssembly i en sandkasse, og kildekoden ligger i `agents/plugins/`. En ny plugin starter ved neste omstart. Disse verktøyene rører ikke de andre pluginene dine. Dette krever ikke `restart-into-from-rcon`.

- **Hvem som kan koble til:** Bare programmer på denne maskinen. Skal andre slippe til, setter du `management-server-host` til en adresse de når, og `management-server-tls-keystore` til sertifikatet ditt. Uten TLS kan ikke agenter koble til der.
- **Når administrasjonsserveren er på:** Agentene bruker adressen og porten dens. Sett `management-server-port`, for 0 velger en ny ved hver oppstart.
- **Logg:** Det hver agent gjør, står i `logs/agents/<name>.log`.
- **Hemmeligheter:** Agenter ser aldri passord eller nøkler. Tekst som spillere har skrevet, er merket som deres, så en agent kan skille den fra din. Resten av loggen og innstillingene ser de, for eksempel IP-adressene til spillerne og seeden til verdenen.
- **Fjerne en:** `agents remove <name>`. Nøkkelen slutter å virke med en gang.

### Øyeblikk {#moments}

`/moment save <name>` lagrer hele serveren slik den er nå: alle dimensjoner, spillerne og det plugins lagrer. `/moment back <name>` setter serveren tilbake dit mens spillerne fortsatt er koblet til. De ser en lasteskjerm. Det er for å prøve noe og angre det, og krever tillatelsesnivå 4 eller konsollen.

- **Etterpå:** Spillet er fryst til `/tick unfreeze`. Bruk `/moment back <name> run` for å la det gå med en gang.
- **Dette blir som det er nå:** Calcite, plugins og deres `config.toml`, innstillingene, operatører, hvitelisten, utestengelser og agenter.
- **Angre:** Serveren slik den var før, beholdes som øyeblikket `before-going-back`. Neste gang du går tilbake, erstattes det.
- **Dette kan ikke angres:** Det en plugin gjorde over nettet, og filer en native plugin har for seg selv. `save_moment` og `list_moments` forteller en agent hvilke plugins som kan ha gjort det.
- **Dette begynner på nytt:** Hva en mob var ute etter, en åpen kiste eller en halvt ødelagt blokk, som etter en omstart.
- **Plass:** Øyeblikkene ligger i mappen `moments`, høyst 10, og `before-going-back` i tillegg. Filer som ikke er endret, deles mellom dem der disken kan det. 1 GB må være ledig etterpå.
- **Når det blir avslått:** En lagringsplugin har serverens verden, inndata tas opp, disken er for full, eller en mappe som må flyttes, har en lenke i seg eller er en egen disk. Å gå tilbake blir også avslått hvis øyeblikket er fra en annen verden eller Minecraft-versjon, eller hvis en plugin som laget terrenget, mangler.
- **På Windows, og med `hot-restart=false`:** Serveren stopper og starter igjen for å gå tilbake, så spillerne må koble til på nytt. Med `crash-guard=false` kan den ikke det.

Øyeblikk er ikke sikkerhetskopier, siden de ligger på samme disk som verdenen.

### Pluginkatalogen {#the-plugin-directory}

`update --plugins` henter en signert nøkkelliste og en indeks fra en pluginkatalog. Den oppdaterer installerte `.calcite`-pakker som finnes i indeksen til nyere godkjente utgaver, selv om serverprogrammet er oppdatert. Før installasjonen kontrollerer den at ID, versjon og SHA-256 stemmer nøyaktig med det som er godkjent. `--force` omgår ikke kravet om godkjenning. Hvis katalogen har trukket tilbake en installert utgave, får du beskjed, men utgaven blir liggende. En plugin som kjører, lastes inn på nytt med en gang hvis den kan det. Ellers kjører den gamle versjonen til neste omstart. Serveren starter bare på nytt av seg selv når Calcite også er oppdatert. Planlagte oppdateringer installerer aldri plugins. [`/plugin`](installing-plugins.md) installerer bare fra den offisielle katalogen.

Tre innstillinger i `calcite.properties` bestemmer hvilken katalog som brukes.

| Innstilling | Standardverdi | Hva den gjør |
| --- | --- | --- |
| `plugin-directory-url` | `https://plugins.calcitemc.com/` | Adressen der `keys.json`, `index.json` og `blobs/` hentes. Den skal begynne med `https://` og slutte med `/`. Bare adresser på denne maskinen kan bruke `http://`. |
| `plugin-directory-id` | `official` | ID-en som er oppgitt i katalogens signaturer |
| `plugin-directory-root-keys` | Tom | Rotnøkler for en annen katalog enn den offisielle. Angi nøkkel-ID, mellomrom og offentlig nøkkel som 64 små heksadesimale sifre. Skill oppføringene med komma. |

For den offisielle katalogen, `official`, godtar Calcite bare innebygde rotnøkler. Du kan ikke legge til flere i innstillingene. Angir du egne rotnøkler for denne katalogen, stopper `update --plugins`. Med en annen adresse behandles katalogen som et speil og sjekkes med de samme nøklene.

En egen katalog trenger egen ID, adresse og minst én rotnøkkel. `calx src/directory/keys.calx public ROOT.pem` skriver ut den offentlige delen av en rotnøkkel. Du kan ikke bruke en variant av `official` med andre store og små bokstaver, for eksempel `Official`.

Ugyldige innstillinger stopper ikke serveren. Den logger feilen ved oppstart. Inntil du retter feilen, stopper `update --plugins` med samme begrunnelse uten å oppdatere Calcite. Serveren lagrer det den har sett av hver katalog, under katalogens ID i `plugin-directory/` ved siden av verdensmappen.

#### Signer en statisk katalog {#signing-a-static-directory}

Du kan publisere din egen katalog som vanlige filer på en statisk nettserver. Bruk `keys.calx sign-index` til å signere en katalog basert på en mappe med `.calcite`-pakker.

1. Opprett nøklene. `calx src/directory/keys.calx dev --dir DIR` lager midlertidige testnøkler i `DIR` (en rotnøkkel, en nettnøkkel og en nøkkelliste). Kommandoen skriver ut katalog-ID-en `dev` og rotnøkkelen som skal stå i `plugin-directory-root-keys`. For en katalog som skal tas i bruk, lager du begge nøklene med `keys.calx new`, oppbevarer rotnøkkelen frakoblet og signerer nøkkellisten med `keys.calx sign-keys`. Alternativene står øverst i `src/directory/keys.calx`.
2. Signer indeksen:

   ```sh
   calx src/directory/keys.calx sign-index --online ONLINE.pem --online-id ID --keys keys.json \
       --directory ID --bundles BUNDLES --state STATE --out OUT
   ```

   Hver ny pakke i `BUNDLES` kontrolleres på samme måte som ved opplasting til den offisielle katalogen og legges til i indeksen. I `OUT` finner du `keys.json`, `index.json` og `blobs/`.
3. Last opp `OUT` uten å endre innholdet. Sett `plugin-directory-url` til adressen, `plugin-directory-id` til ID-en og `plugin-directory-root-keys` til rotnøkkelen.

Ta vare på `STATE` og hold den utenfor nettserveren. Hver indeks nummereres fra den forrige som ble signert. Calcite avviser eldre indekser og andre indekser med samme nummer. Mister du `STATE`, bruker du rotnøkkelen til å signere en nøkkelliste med `--index-floor` høyere enn nummeret på siste indeks. En indeks er gyldig i sju dager, eller kortere med `--days`, og aldri lenger enn nettnøkkelen i nøkkellisten. Signer på nytt før den utløper. Nye pakker listes i filnavnrekkefølge. Calcite regner siste oppføring for hver plugin som nyeste utgave. Selv om du fjerner en pakke fra `BUNDLES`, blir utgaven stående til du trekker den tilbake permanent med `--withdraw SHA256`. Med `--reason TEXT` lagres begrunnelsen i `STATE` for hver tilbaketrukne utgave. `sign-index` skriver ingenting til `OUT` hvis en pakke avvises eller er trukket tilbake i indeksen der, hvis nøkkellisten er eldre enn den som ligger der, hvis indeksnummeret ikke øker, eller hvis `OUT` inneholder andre filer enn katalogens egne.

### Flytte pluginfiler {#migrating-plugin-files}

Oppdaterer du fra en versjon der fil-API-et for plugins brukte `plugins/<id>/` direkte, flytter ikke Calcite eksisterende filer for deg.

1. Stopp serveren og ta sikkerhetskopi av `plugins/`.
2. Flytt bare datafiler som pluginen bruker gjennom fil-API-et, til `plugins/<id>/files/`. La manifester (`plugin.toml`), programfiler, konfigurasjon (`config.toml`) og SQLite-databaser (`plugin.sqlite`) ligge der de er.
3. Behold hver relative sti. Lag for eksempel `plugins/maps/files/tiles/` om nødvendig, og flytt `plugins/maps/tiles/spawn.json` til `plugins/maps/files/tiles/spawn.json`. Finnes målfilen fra før, må du ikke overskrive den. Sammenlign de to kopiene og løs eventuelle forskjeller før du starter serveren på nytt.
