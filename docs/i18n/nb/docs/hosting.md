---
title: Omstarter, krasj og hosting
description: Hot restart, gjenoppretting etter krasj, rescue-journalen og hosting.
---

# Hosting av Calcite

Calcite er åpen kildekode under [MIT-lisensen](../../../../LICENSE). Hvem som helst kan kjøre eller tilby Calcite, også hostingselskaper og kontrollpaneler, uten egen lisens eller registrering. Ta med `LICENSE` og `NOTICE` i kopier du distribuerer, slik MIT-lisensen krever.

Se [Drift av butikken](../../../store-operations.md) for informasjon om pluginkatalogen og nettstedet for publisering.

## Hot restart {#hot-restarts}

Ved en hot restart tar en ny prosess over for serveren som kjører – med en ny versjon eller den samme – og spillerne blir værende pålogget. De ser ingen lasteskjerm og får ikke tilsendt chunkene sine på nytt, med mindre falsk malm (`hide-ores-decoys`) er slått på. Verdenen står stille et øyeblikk, omtrent like lenge som en lag spike, og så fortsetter spillet.

Slik starter du en:

- `restart` i konsollen, eller `/restart` for en operatør på nivå 4;
- `restart into <path>` i konsollen, som starter programmet på den stien i stedet for `restart-binary`. RCON kan bare bruke den med `restart-into-from-rcon=true`, og spillere kan ikke bruke den i det hele tatt;
- `restart transfer`, som i stedet sender spillerne over til den nye prosessen med overføring, slik det skjer når de ikke kan tas med over (se under);
- SIGUSR2, som i `kill -USR2 <pid>` eller `docker kill --signal USR2 <container>`.

SIGTERM, SIGINT og SIGHUP stopper fortsatt serveren.

Hot restart krever Linux eller macOS, og er testet på Linux. På Windows, og når serveren tar opp inndataene sine (`record-inputs`), stopper `restart` serveren og starter den deretter igjen ([Omstarter som stopper serveren først](#restarts-that-stop-first)). Spillere som er koblet til gjennom en plugin som oversetter protokollversjonen til klienten, forblir også tilkoblet hvis pluginen kan ta over tilkoblingen igjen. Ellers får de beskjed om å koble til igjen.

### Hva som skjer {#what-happens}

1. Når prosessen byttes ut direkte, starter den gamle serveren det nye programmet med en gang som sin egen barneprosess med `--prewarm`, mens den selv fortsetter å kjøre tick. Barneprosessen arver lyttesocketen, socketen til hver spiller i verdenen, holderens kanal og en privat kontrollkanal. Før den gamle serveren starter barneprosessen, tar den et øyeblikksbilde av filene som barneprosessen leser, og som serveren som kjører, kan skrive til (`server.properties`, `calcite.properties`, `ops.json`, `whitelist.json`, `banned-players.json`, `banned-ips.json` og `usercache.json`). Barneprosessen åpner verdensmappen uten å ta låsen på den, lar `server.properties` være i fred og holder tilbake logglinjene sine. Den gjør ferdig alt i oppstarten som ikke endres mens den gamle serveren kjører (datapacks, registre, verdensgeneratorer, fakta om blokker og mobs, item-kodeker og loot tables), melder så på kontrollkanalen at den er varm, og venter. I mellomtiden lagrer den gamle serveren chunkene som er endret siden de sist ble lagret, i opptil 15 sekunder, så det er mindre å lagre når den fryser. En `stop` mens den varmes opp, avbryter oppvarmingen og stopper barneprosessen, og en ny `restart` må vente.
2. Så snart barneprosessen har meldt at den er varm, og lagringen av chunkene er ferdig, fryser den gamle serveren. Med `restart-messages` på får spillerne beskjed over hotbaren: «Starter på nytt … tilbake om et øyeblikk». Som standard får de ingen beskjed om en hot restart. Serveren slutter å kjøre tick og slutter å lese det spillerne sender, som blir liggende ulest i systemets buffere. Det den allerede har lest, men ikke behandlet, behandles først, slik neste tick ville ha gjort, og blokkene som er endret siden forrige tick, sendes ut. Den slutter også å ta imot tilkoblinger, så nye tilkoblinger venter i systemets kø på den prosessen som fortsetter. Skjermen hver spiller har åpen, lukkes, så det som lå på musepekeren eller i crafting-rutenettet, går tilbake til inventaret. Tilkoblinger som fortsatt holder på å logge inn eller konfigureres, får beskjed om å koble til igjen om et øyeblikk.
3. Verdenen lagres slik `stop` lagrer den, men ingenting lastes ut: spillere, chunker, entiteter, interessepunkter, verdensdataene og `level.dat`. Serveren venter til alt ligger på disken (i opptil 30 sekunder), og sender i mellomtiden tiden til klientene hvert 10. sekund, så en treg lagring ikke gir dem tidsavbrudd. Så sender den tiden én gang til. Herfra verken skriver eller leser den gamle serveren verdensfilene, heller ikke til verdensgenerering, inntil omstarten eventuelt mislykkes og den kjører videre. Da leser den dem inn på nytt. Rescue-journalen dens fjernes først, slik et rent stopp fjerner den, og den nye prosessen starter sin egen. En gammel server som kjører videre, starter journalen sin på nytt. Deretter slipper den gamle serveren låsen på verdenen.
4. Før den gamle serveren gir noe videre til den varme barneprosessen, sjekker den at hver spiller som nå er i verdenen, allerede var gitt til barneprosessen da oppvarmingen startet, og at ingen av filene i øyeblikksbildet er endret siden. Hvis en spiller forlot spillet under oppvarmingen, oppgir den gamle serveren først socketen til spilleren, så barneprosessen lukker den. Over kontrollkanalen sender den så tilkoblingstilstanden til hver spiller: krypteringstilstanden i begge retninger midt i strømmen, komprimeringsterskelen, pakker som har kommet inn og ikke er lest, byte som allerede er sendt til spillerens tilkobling, men som systemet ikke hadde tatt imot ennå (dem sender barneprosessen først), keep-alive, spillerens entitets-ID, chunkene klienten har, bekreftelser på teleportering og blokkendringer som fortsatt venter, blokken spilleren holder på å knuse, container-ID-er, chat-økten og signeringskjeden, chat-signaturene klienten tar vare på, og cooldowns på items.
5. Når barneprosessen får overleveringen, lukker den socketene til spillere som har forlatt spillet, skriver ut logglinjene den holdt tilbake, skriver `server.properties`, tar verdenslåsen og leser `level.dat` på nytt slik frysingen etterlot den. Hvis datapackene som er slått på eller av i verdenen, feature flags som er slått på, eller generatorinnstillingene er endret siden den begynte å varme opp, sier den hvorfor og stopper, så den gamle serveren kjører videre. Først da leser den de lagrede dataene (gamerules, scoreboard, raids og resten) og spillerne, så ingenting som ble lagret under frysingen, leses i utdatert form. Den gjør klar chunkene og advancementene til hver spiller og melder at den er klar. Hvis den ikke kan ta over, for eksempel fordi innstillingene for administrasjonsserveren er feil, eller fordi den måtte ha oppgradert verdensfilene, sier den hvorfor i stedet, før den skriver noe til verdensfilene. Inntil den får klarsignal, er det bare den gamle serveren som leser fra eller skriver til socketen til en spiller.
6. Den gamle serveren stopper RCON, query-lytteren og administrasjonsserveren, så barneprosessen kan lytte på portene deres, og gir barneprosessen klarsignal. Barneprosessen tar over socketene og setter hver spiller inn i spillet slik klienten allerede har det, uten å sende noe klienten allerede har. Klienten får ferske kopier av entitetene rundt seg, boss bars, kommandotreet og inventaret, og av det som er endret siden spilleren kom inn (se under). Det hver spiller har sendt, leses når chunkene rundt spilleren er lastet inn, så ingenting spilleren gjør, havner i en chunk serveren ikke har ennå. Med `restart-messages` på ser spillerne «Tilbake! (omstarten tok 312 ms)».
7. Barneprosessen melder at den kjører, når den har kjørt i 3 sekunder. Fram til da venter den gamle serveren uten å kjøre tick, og fortsetter å lese konsollen. Det som skrives der, sender den videre så barneprosessen kjører det, også kommandoer som ble skrevet under lagringen. Barneprosessen leser konsollen selv når den gamle serveren er borte, så de leser den aldri samtidig. En omstart som blir bedt om i disse sekundene, venter til den gamle serveren er borte. Et stopp stopper barneprosessen, og den gamle serveren slipper taket.

Når den forvarmede prosessen ikke kan brukes:

- Hvis barneprosessen som varmes opp, ikke melder at den er varm innen `restart-timeout` sekunder, avbryter den gamle serveren og dreper den, logger hvorfor på en linje som begynner med `**** RESTART FAILED`, og kjører videre med spillerne sine uten å ha frosset i det hele tatt. Med `restart-messages` på ser spillerne «Klarte ikke å starte på nytt, så serveren kjører videre».
- Hvis barneprosessen som varmes opp, avslutter for tidlig eller melder noe annet enn at den er varm (for eksempel en eldre versjon uten `--prewarm`), eller hvis en spiller kommer inn under oppvarmingen (selv på et socketnummer som en spiller som forlot spillet, hadde brukt), avbryter den gamle serveren og dreper den. Så gjør den omstarten uten forvarming: den fryser, lagrer og starter det nye programmet fra bunnen av etter frysingen.
- Hvis det nye programmet ikke kan starte for å forberede omstarten, logger den gamle serveren en advarsel med årsaken fra operativsystemet. Deretter fortsetter den uten forberedelsen og prøver å starte programmet igjen etter at serveren er satt på pause.
- Hvis en spiller kommer inn under frysingen, eller noen av filene i øyeblikksbildet (`server.properties`, `calcite.properties`, `ops.json`, `whitelist.json`, `banned-players.json`, `banned-ips.json` eller `usercache.json`) endres under oppvarmingen eller frysingen, avbryter den gamle serveren og dreper den varme barneprosessen. Så starter den det nye programmet på nytt og gir det den allerede frosne serveren.

Hvis barneprosessen etter frysingen sier at den ikke kan ta over, ikke melder at den er klar i tide, avslutter først eller ikke kan startes (eller hvis lagringen ikke blir ferdig på 30 sekunder), dreper den gamle serveren den, tar tilbake verdenslåsen og kjører videre med alle spillerne fortsatt tilkoblet. Konsollen sier hvorfor på en linje som begynner med `**** RESTART FAILED`, og med `restart-messages` på ser spillerne «Klarte ikke å starte på nytt, så serveren kjører videre». «I tide» betyr innen `restart-timeout` sekunder etter at overleveringen er sendt når lagringen er ferdig, og aldri mer enn 27 sekunder etter at klientene sist fikk tilsendt tiden, så de ikke får tidsavbrudd.

Hvis du har lastet opp en programfil uten kjørerettighet, får den rettigheten tilbake før oppstart. Hvis systemet fortsatt ikke kan starte det nye programmet, viser linjen `**** RESTART FAILED` systemfeilen og hva du kan gjøre.

| Feil | Vanlig årsak |
|---|---|
| `EACCES` | Serveren klarte ikke å gi filen kjørerettighet, brukeren som kjører serveren får ikke åpnet en mappe i stien, eller disken er montert med `noexec`. |
| `ENOEXEC` | Systemet kan ikke kjøre filen. Det kan være en versjon for et annet operativsystem eller en annen prosessor, et skript uten `#!`-linje eller en ufullstendig opplasting. |
| `ENOENT` | Filen finnes, men noe den trenger for å kjøre, mangler. Det kan være tolken på `#!`-linjen i et skript, eller programlasteren eller C-biblioteket som en utgave for et annet system trenger. |
| `EPERM` | En sikkerhetsregel i for eksempel SELinux, AppArmor eller seccomp-profilen til en container, eller attributtene på filen, hindrer kjøring. |
| `ETXTBSY` | Filen er fortsatt åpen for skriving, for eksempel under opplasting. |

Hvis barneprosessen avslutter, eller ikke melder at den kjører innen 60 sekunder, etter at den har fått klarsignal, tar den gamle serveren over igjen: den dreper barneprosessen, tar tilbake verdenslåsen, lytter igjen og starter RCON og query-lytteren på nytt. Administrasjonsserveren forblir av til neste omstart. Spillernes tilkoblinger var allerede gått videre i barneprosessen, og den gamle serveren kan ikke fortsette derfra, så de lukkes, og spillerne kan koble til igjen med en gang. Når supervisoren holder tilkoblingene ([Spillere gjennom et krasj](#players-through-a-crash)), lukkes de ikke: den holder spillerne som ved et krasj, og den gamle serveren konfigurerer dem på nytt og logger dem inn. Bare tilkoblingene til spillere som får protokollversjonen oversatt av en plugin, lukkes. Konsollen sier hvorfor på en linje som begynner med `**** RESTART FAILED after the new process took over`.

Når den gamle serveren har sluppet taket, avslutter den enten, eller blir en holder (se under) hvis det som startet Calcite, venter på akkurat denne prosessen. Den nye prosessen fortsetter å skrive til den samme `logs/latest.log`. En ny versjon som krasjer etter at den har meldt at den kjører, er et krasj som alle andre: se [Spillere gjennom et krasj](#players-through-a-crash).

### Hvor lang tid det tar {#how-long-it-takes}

Den nye prosessen starter mens den gamle serveren fortsatt kjører, og den gamle fryser først når den nye melder at den er varm ([D2268](../../../decisions.md)). Spillerne venter altså på lagringen og overleveringen, ikke på at en server skal starte.

Målt med `src/rig/hot_restart.calx` på release-bygget, på Linux i Docker under WSL 2 med 16 tråder og maskinen ellers i ro: 2 spillere, online, kryptert og komprimert, i en ny superflat-verden med render distance 4. «Fra frysing til overlevering» er tiden fra den gamle serveren sluttet å kjøre tick, til den nye prosessen hadde spillerne, slik serveren logger det, som median av 6 kjøringer.

| Spillere | Modus | Fra frysing til overlevering |
| --- | --- | --- |
| 2 | `restart` | 142 ms |
| 2 | SIGUSR2 gjennom holderen | 140 ms |
| 2 | én spiller som ikke leser | 147 ms |
| 2 | etter at `view-distance`, `simulation-distance` og `difficulty` er endret, tatt i bruk i spillet | 143 ms |
| 2 | etter endrede innstillinger som spillerne som allerede er pålogget, beholder som før | 146 ms |
| 2 | etter at en datapack har endret registrene, begge spillerne konfigurert på nytt | 140 ms |
| 2 | til en annen versjon | 143 ms |

Før D2268 startet den nye prosessen først etter frysingen, og de samme sju tilfellene tok 386 til 871 ms. En treg lagring gjør fortsatt frysingen like lang som lagringen tar: med lagringen tvunget til å ta 25 s, målt før D2268, varte frysingen i 25,3 s, og klientene fikk tilsendt tiden hvert 10. sekund i mellomtiden. En klient gir opp en server den ikke har hørt noe fra på 30 sekunder, så ventetiden på den nye prosessen regnes fra da klientene sist fikk tilsendt tiden, etter lagringen.

Mens den nye prosessen laster inn verdenen, holder den gamle fortsatt på sin egen, så i de sekundene trenger maskinen minne til to servere. I en container med minnegrense må du sette av plass til begge, ellers kan OOM-killeren i kjernen avslutte en av dem. Hvis den avslutter den nye prosessen, kjører den gamle videre med spillerne sine. Hvis den avslutter den gamle først, blir spillerne på den koblet fra.

### Innstillinger for hot restart {#hot-restart-settings}

I calcite.properties:

| Innstilling | Standard | Hva den gjør |
| --- | --- | --- |
| `hot-restart` | `true` | `false` får `restart` til å sende spillerne til den nye prosessen med overføring i stedet |
| `restart-binary` | tom | Programmet en omstart starter. Det leses på nytt ved hver omstart. Tom betyr programmet serveren ble startet som, på samme sti |
| `restart-into-from-rcon` | `false` | Lar RCON bruke `restart into <path>`, `update` og `upgrade`. Det leses når serveren starter |
| `restart-messages` | `false` | Forteller spillerne over hotbaren at serveren starter på nytt, at den er tilbake og hvor lang tid det tok, og at en omstart mislyktes, med tekstene under |
| `restart-message-start` | `Restarting… back in a moment` | Vises når serveren fryser. Tom viser ingenting |
| `restart-message-back` | `Back! (restart took {ms} ms)` | Vises når den nye prosessen har spillerne. `{ms}` er hvor lang tid omstarten tok. Tom viser ingenting |
| `restart-message-failed` | `Restart failed, the server runs on` | Vises når en omstart mislykkes og serveren kjører videre. Tom viser ingenting |
| `restart-message-missing` | `Restart failed: the new build isn't there` | Vises når programmet serveren skal startes på nytt med, ikke finnes. Tom viser ingenting |
| `restart-rejoin-message` | `The server is restarting. Join again in a moment.` | Grunnen som vises når en spiller blir koblet fra fordi omstarten ikke kan holde spilleren tilkoblet, så spilleren må koble til igjen. Den vises alltid, og tom betyr standardteksten |
| `restart-timeout` | 15 | Hvor mange sekunder serveren venter på at den nye prosessen skal bli klar, før den tar spillerne tilbake, fra 1 til 25 |

Svaret fra selve `restart`-kommandoen, «Starter serveren på nytt», er kommandotilbakemelding, slik «Stopping the server» fra `stop` er det. Spilleren som kjørte kommandoen, ser det der gamerulen `send_command_feedback` tillater det, og andre operatører ser «[Name: Starter serveren på nytt]», slik vanilla viser dem kommandoene til enhver operatør, eller konsollens kommandoer der `broadcast-console-to-ops` er på.

### Oppdatering {#upgrading}

Legg den nye versjonen der du startet serveren fra, eller der `restart-binary` peker, og kjør `restart`. Linux lar deg ikke overskrive et program som kjører («Text file busy»). Kopier derfor den nye filen til samme mappe og gi den riktig navn med `cp calcite-new /srv/mc/calcite.tmp && mv /srv/mc/calcite.tmp /srv/mc/calcite`. Hvis filen mangler kjørerettighet etter opplasting via SFTP eller filbehandleren i et panel, får eieren kjørerettighet ved omstart. Den aktive prosessen holder den gamle filen åpen, og omstarten starter den nye. Serveren bruker stien på nytt ved omstart, så du kan også endre en symbolsk lenke til å peke på den nye versjonen. Vil du prøve en versjon uten å erstatte noe, bruker du `restart into /path/to/calcite`. Hvis den ikke starter, fortsetter den gamle serveren å kjøre.

En versjon som måtte ha oppgradert verdensfilene på disken, kan ikke ta over mens den gamle serveren har dem åpne. Da kjører den gamle serveren videre og sier fra. Stopp serveren og start den nye versjonen i stedet.

### Hva som er endret siden spillerne kom inn {#what-changed-since-the-players-joined}

En innstilling som er endret før omstarten, eller en ny versjon, kan bety at den nye prosessen ville fortalt klientene noe annet enn det de fikk høre da de kom inn. Den sier hva som er endret, på en linje som begynner med `Endret siden klientene koblet til`, og tar i bruk hver endring på én av tre måter. Ingen av dem kobler fra noen.

**I spillet.** Den nye prosessen sender de samme pakkene som vanilla sender når det samme endres på en server som kjører:

| Hva som er endret | Hva spillerne får |
| --- | --- |
| `view-distance`, `force-view-distance` | Den nye radiusen, og deretter chunkene en større synsvidde trenger. Ved en mindre synsvidde forsvinner chunkene utenfor |
| `simulation-distance` | Den nye simulation distance |
| `difficulty` | Den nye vanskelighetsgraden |
| `op-permission-level`, operatører | Tillatelsesnivået deres og kommandotreet |
| Gamerulene `reduced_debug_info`, `immediate_respawn` og `limited_crafting` | Entitetshendelsen og spillhendelsene som hører til |
| `motd`, `server-icon.png` | Serverdataene |
| `bug-report-link` | Serverlenkene |
| `resource-pack`, `resource-pack-sha1`, `resource-pack-id`, `resource-pack-prompt`, `require-resource-pack` | Den gamle resource packen fjernes, og den nye tilbys. Avslår spilleren en påkrevd pakke, blir spilleren koblet fra, slik som ved innlogging |
| Pakken laget av `assets/`-mappene til plugins, `plugin-resource-pack-assets` | Er innholdet endret, fjernes den gamle pakken, og den nye tilbys. Ellers beholder spillerne den de har |
| `max-world-size`, world borderen | World borderen |
| `hide-ores`, `hide-ores-decoys`, `hide-ores-raycast`, `hide-ores-extra-blocks` | Chunkene sine på nytt, de nærmeste først, like mye data som når de kommer inn. Med `hide-ores-decoys` på skjer dette ved hver hot restart, fordi hver prosess legger ut sin egen falske malm |
| Tagger, oppskrifter og advancements, fra datapacks eller en ny versjon | Taggene, oppskriftene, oppskriftsboken og advancementene |
| Kanalene plugins registrerer | Den nye listen |
| Alt annet i spillet | Tab-listen, tiden, været, spawnpunktet, tick-raten, helsen, erfaringen, effektene, attributtene, boss bars, kommandoene og inventaret sendes på nytt |

Disse innstillingene sendes ikke til klientene og gjelder fra den nye prosessen starter: `allow-flight`, `allowed-connection-ids`, `broadcast-console-to-ops`, `broadcast-rcon-to-ops`, `chat-spam-threshold-seconds`, `command-spam-threshold-seconds`, `enable-legacy-status`, `enable-status`, `entity-broadcast-range-percentage`, `function-permission-level`, `hide-online-players`, `key-rotation-period-seconds`, `log-ips`, `max-chained-neighbor-updates`, `max-tick-time`, `pause-when-empty-seconds`, `player-idle-timeout`, `rate-limit`, `region-file-compression`, `spawn-protection`, `status-contact-details`, `sync-chunk-writes`, `text-filtering-config`, `text-filtering-version`. Det samme gjelder lytterne `enable-query`, `query.port`, `enable-rcon`, `rcon.port`, `rcon.password`, `management-server-*` og `status-heartbeat-interval`, og alle innstillinger i calcite.properties som de andre tabellene i denne delen ikke nevner. `crash-guard` og `crash-keep-players` leses bare når du selv starter prosessen, så en omstart endrer dem ikke.

**Beholdt for spillerne som allerede er pålogget.** Hver tilkobling beholder det den fikk da den logget inn, og den nye verdien gjelder for senere innlogginger:

| Hva som er endret | For spillerne som allerede er pålogget |
| --- | --- |
| `network-compression-threshold` | Hver tilkobling beholder terskelen den fikk |
| `enforce-secure-profile` | Hver tilkobling beholder det innloggingen sa, og chatten sjekkes ut fra det |
| `online-mode`, `prevent-proxy-connections`, `velocity-forwarding`, `velocity-secret`, `login-throttle`, `pending-connections-per-address`, `accepts-transfers` | Ingenting: de er forbi innloggingen |
| `max-players` | Ingen som er pålogget, blir sendt bort |
| `white-list`, `enforce-whitelist` | Ingen som er pålogget, blir sendt bort |
| `gamemode`, `force-gamemode` | Ingenting: de gjelder når spillere kommer inn |
| `enable-code-of-conduct` og tekstene til den | Ingenting: de gjelder når spillere kommer inn |
| `server-ip`, `server-port` | De blir værende. Nye tilkoblinger går til den nye adressen og porten |
| Serverens nøkkelpar, som lages ved hver oppstart | Hver tilkobling beholder krypteringen den satte opp |
| Brand-navnet, som navngir versjonen | Det vises på debug-skjermen til spillere som kommer inn senere, eller som konfigureres på nytt |

**Konfigurert på nytt.** Det bare konfigurasjonen og en ny innlogging forteller en klient. Hver spiller blir bedt tilbake til konfigurasjonen, går gjennom den på nytt på samme tilkobling med det den nye prosessen forteller klientene, og logger så inn igjen: en kort lasteskjerm, ingen frakobling, og ingen får beskjed om at noen forlot spillet eller kom inn. Spillerne kommer tilbake på samme sted, med samme inventar og på samme kjøretøy, ut fra det den gamle serveren lagret da den frøs. Skjermen de hadde åpen, ble lukket, som ved enhver hot restart.

| Hva som er endret |
| --- |
| `hardcore` |
| Dimensjonene, for eksempel med en datapack som legger til eller fjerner en |
| Registrene, for eksempel med en datapack som endrer en malerivariant, et biom eller en dimensjonstype, eller en ny versjon med andre registre |
| Feature flags som er slått på, for eksempel med en feature pack |
| Blokkene, itemene, entitetene og annet som plugins registrerer, for eksempel når en plugin legges til, fjernes eller oppdateres |
| Et register fra en datapack som en plugin sender til klienter med moden sin |
| `level-name`, en annen verden |
| Noe den gamle versjonen fortalte klientene, som denne versjonen ikke kjenner til |

`level-seed`, `level-type`, `generator-settings`, `generate-structures`, `initial-enabled-packs` og `initial-disabled-packs` brukes bare når en verden lages, så de endrer ingenting for en verden som allerede finnes. `use-native-transport` og `enable-jmx-monitoring` gjør ingenting i Calcite.

Spillere blir bare sendt bort når den nye prosessen ikke kan ta over tilkoblingene deres i det hele tatt: klientene bruker en protokoll den ikke kan (en ny spillversjon), den kan ikke lese formatet på overleveringen, `restart transfer` ba om det, en verden som lagres av en plugin, har fortsatt en gjenoppretting som venter, noe av det serveren lagret, er kanskje ikke på disken, verdenen lagres uten rescue-journalen, serveren kjører på Windows, eller den tar opp inndataene sine (`record-inputs`). Konsollen sier hvilken av grunnene det er, i linjene om omstarten, og spillerne sendes tilbake med overføring, eller får beskjed om å koble til igjen der `accepts-transfers` er av (se under). Et eldre bygg kan ofte ikke lese det et nyere overleverer, så en omstart tilbake til et eldre bygg sender vanligvis spillerne bort.

### Omstarter som stopper serveren først {#restarts-that-stop-first}

Noen ganger kan ingen ny prosess ta over for en server som fortsatt kjører. Da stopper `restart` serveren slik `stop` gjør, og starter den igjen når den har gitt slipp på verdenen. En oppdatering gjør det samme. Det gjelder:

- på Windows
- når serveren tar opp inndataene sine (`record-inputs`)
- når en lagringsplugin har serverens egen verden
- når gjenopprettingen av en verden som en plugin har laget, fortsatt venter
- med `sync-chunk-writes=false`, etter at disken ikke kunne ta imot en regionfil
- mens verdenen lagres uten rescue-journalen, fordi den ikke kunne skrives

Spillerne sendes tilbake med overføring eller får beskjed om å koble til igjen, som beskrevet i [Omstart med overføring](#restarting-by-transfer).

Prosessen du starter, blir værende til den siste serveren har stoppet. En container, en tjeneste, et hostingpanel eller en terminal ser derfor aldri at den avslutter, og starter ingen server nummer to. Hvis serveren blir bedt om å stoppe i mellomtiden, med `stop`, Ctrl+C eller et signal, forblir den stoppet. På Linux og macOS er det supervisoren som starter serveren igjen, og med `crash-guard=false` tar det nye programmet plassen til det gamle med samme prosess-ID.

På Windows kjører prosessen du starter, serveren som en egen `calcite.exe` og venter på den, så Oppgavebehandling viser to. Den første bruker rundt 5 MB, overlater konsollen til serveren og avslutter med serverens status, og `--pidFile` får prosess-ID-en dens. Avslutter du en av dem i Oppgavebehandling, avslutter serveren uten å lagre. Med `crash-guard=false` er det bare én prosess. Da stopper `restart` serveren uten å starte den igjen, og en oppdatering starter den nye serveren som en egen prosess.

### Holderen {#the-holder}

Med `crash-guard` på, som er standard på Linux og macOS, er supervisoren (se [Ny oppstart etter et krasj](#starting-again-after-a-crash)) holderen fra starten av: den sender signalene videre, rydder opp etter prosesser som avslutter, og avslutter sammen med den siste serveren, så ingenting av det som følger, trengs.

Med `crash-guard=false` kan ikke den gamle serveren ved den første hot restarten bare avslutte hvis noe venter på prosessen dens: PID 1 i en container, en systemd-tjeneste eller et skall som kjører den i en terminal. Derfor erstatter den seg selv med en liten prosess med samme PID, som:

- sender SIGTERM, SIGINT, SIGHUP og SIGUSR2 videre til den gjeldende serveren, så `docker stop`, `systemctl stop` og Ctrl+C stopper den som før, og SIGUSR2 starter den på nytt;
- også sender videre et stoppsignal som kommer mens en omstart holder på med overleveringen: et signal den gamle serveren fikk først, går til den nye sammen med overleveringen, og et som kommer idet holderen tar over plassen, venter på holderen;
- rydder opp etter prosesser som avslutter, slik PID 1 må;
- avslutter når den siste serveren gjør det, med samme status som den serveren avsluttet med.

Den bruker rundt 6 MB, åpner ingen logg og skriver ingenting. Senere omstarter gjenbruker den, så det finnes aldri mer enn én. Hvis holderen blir drept, ser serveren at kanalen dens lukkes, og stopper på en ryddig måte.

### Docker {#docker}

Det trengs ikke noe ekstra for en container der Calcite er PID 1, med `restart: unless-stopped`:

- holderen holder PID 1 i live gjennom omstartene, og `docker stop` når serveren gjennom den;
- en omstart skriver ingenting som en vanlig oppstart ikke skriver, og ingenting utenfor servermappen, så et skrivebeskyttet rotfilsystem fungerer;
- med programfilen på et volum, for eksempel `restart-binary=/data/calcite`, kopierer du den nye versjonen dit og kjører `docker kill --signal USR2 calcite`;
- gi `docker stop` tid til å lagre, som før: `--stop-timeout 60`.

### Sikkerhet {#security}

Kontrollkanalen er et socketpar, ikke en fil eller en navngitt socket, så ingen annen prosess kan koble seg til den. Overleveringen, med tilkoblingsnøklene, havner aldri på disken, og ingen nøkkel, chiffertilstand eller chatnøkkel blir noen gang logget. Klientsocketene er bare åpne i den gamle serveren og den nye prosessen. Holderen beholder bare sin egen kanal. `restart into` kjører programmet på den stien som serverens bruker, og derfor kan bare konsollen bruke den, og RCON bare med `restart-into-from-rcon=true`. Stier gjøres absolutte ut fra servermappen før de sjekkes, så filen som sjekkes, er den samme som startes.

### Hva en hot restart ikke tar med seg {#what-a-hot-restart-doesnt-carry-over}

- Åpne beholdere lukkes, som ved enhver frakobling. Innholdet lagres.
- Ting vanilla ikke lagrer, tilbakestilles slik de ville blitt ved stopp og start: et item som er i bruk, for eksempel en bue som spennes eller mat som spises, og `/tick freeze`. Klientene får vite tick-raten til den nye prosessen, og at den ikke er frosset.
- Andre entiteter enn spillerne får nye ID-er, siden verdenen lastes inn på nytt, så de sendes til klientene igjen. De kan hoppe tilbake til den nøyaktige posisjonen sin.
- Tilkoblinger som fortsatt holder på å logge inn eller konfigureres, får beskjed om å koble til igjen.
- En spiller som er koblet til gjennom en plugin som oversetter protokollversjonen til klienten, ser verdenen lastes på nytt et øyeblikk. Det pluginen visste om tilkoblingen, ligger i den gamle prosessen, så den nye sender klienten gjennom konfigurasjonen igjen og slipper spilleren inn der hen var. Spilleren logger inn på nytt, så en endring av `unsigned-chat-for-older-versions` gjelder med en gang.
- Det krever en plugin som kan begynne midt i en tilkobling. Med en som ikke kan det, får spillerne beskjed om å koble til igjen. De går ut når serveren fryser, lagret som ved enhver frakobling, og mislykkes omstarten etter det, må de likevel koble til igjen.

## Omstart med overføring {#restarting-by-transfer}

Når en omstart ikke kan gi spillernes tilkoblinger videre til den nye prosessen, sender Calcite hver spiller tilbake til serveren med overføringspakken fra vanilla i stedet for å koble dem fra. Det skjer når den nye versjonen ved en hot restart ikke kan lese tilstanden til den gamle eller snakke protokollen til klientene, med `restart transfer`, på Windows og mens inndata tas opp. Alt annet som er endret, tas i bruk for spillerne som blir med videre (se over). En ny prosess som mislykkes eller ikke kan starte, fører ikke til overføring: den gamle serveren tar tilbake spillerne sine og kjører videre. Ved en hot restart sender den gamle serveren spillerne videre først når den nye prosessen har kjørt i 3 sekunder. Mislykkes den før det, har den gamle serveren dem fortsatt. Spillerne ser skjermen «Connecting to the server» et øyeblikk og kommer tilbake der de var. De ser ikke «joined the game» eller «left the game», og det gjør ingen andre heller.

Hva som skjer:

1. Skjermen hver spiller har åpen, lukkes som om spilleren hadde lukket den selv, så det som lå på musepekeren eller i crafting-rutenettet, går tilbake til inventaret. Spillere som sover, blir vekket.
2. Verdenen lagres: av hot restarten før den starter den nye prosessen, eller av selve omstarten når det ikke er noen ny prosess.
3. Hver spiller i verdenen, eller som fortsatt konfigureres, får en `calcite:restart`-cookie og deretter en overføring til verten og porten spilleren koblet til, eller til `restart-transfer-address` hvis den er satt. Serveren holder hver tilkobling åpen til klienten har lest overføringen og lukket den, i opptil 5 sekunder, og leser og kaster det klienten sender i mellomtiden. En tilkobling som lukkes med uleste inndata, ville blitt nullstilt, og da kan overføringen gå tapt før klienten leser den.
4. Spillerne kobler til igjen og blir autentisert som vanlig. Innloggingen ber så om cookien. Med en gyldig cookie kommer spilleren stille inn, på samme sted og med samme blikkretning som før, tilbake på det spilleren red på.

Hva det krever:

- `accepts-transfers=true` i server.properties. Er den av, ville serveren avvist spillere som kommer tilbake med overføring, så hver spiller får i stedet beskjed om å koble til igjen, med teksten fra `restart-rejoin-message`.
- Noe må allerede ta imot tilkoblinger på den adressen når overføringen sendes. En vanilla-klient kobler til én gang, umiddelbart, og viser «Failed to connect to the server» hvis ingenting svarer. Ved en hot restart har den nye prosessen allerede lyttesocketen da. En omstart som [stopper serveren først](#restarts-that-stop-first), overfører bare spillere når `restart-transfer-address` peker på en server som svarer. Ellers får de meldingen over.

Hvem som får meldingen i stedet for en overføring:

- spillere som fortsatt holder på å logge inn, fordi innloggingsprotokollen ikke har noen overføringspakke;
- spillere med en eldre versjon enn 1.20.5, koblet til gjennom en plugin som oversetter den, fordi de versjonene ikke har noen overføringspakke;
- spillere som er koblet til gjennom en plugin som oversetter protokollversjonen til klienten og ikke kan ta over tilkoblingen igjen, når en ny prosess tar over, fordi de går ut når serveren fryser, før noen overføring sendes;
- alle, når `accepts-transfers` er av;
- alle, bak en Velocity-proxy (`velocity-forwarding=true`), fordi en overføring ville ført dem utenom proxyen.

### restart-transfer-address {#restart-transfer-address}

`restart-transfer-address` i calcite.properties er dit spillerne sendes i stedet for adressen de koblet til, som `host` eller `host:port`. Porten er 25565 som standard, og en IPv6-adresse skrives i hakeparenteser: `[2001:db8::1]:25565`. Sett den når spillerne skal til en annen server mens denne starter på nytt, for eksempel en lobby, eller når adressen spillerne skriver inn, ikke er en serveren kan sende dem tilbake til. Før en omstart som [stopper serveren først](#restarts-that-stop-first), sender noen dit, slutter den å lytte og sjekker så at adressen tar imot en tilkobling. En adresse som peker tilbake på denne serveren, stryker dermed på sjekken i stedet for å svare for en server som holder på å stoppe. Serveren starter igjen her enten spillerne ble sendt dit eller ikke. Skal du flytte en server for godt, bruker du `stop`.

Serveren på den adressen trenger den samme `calcite-restart.secret` for å slippe spillerne stille inn. Uten den kommer de inn som alle andre. Hold klokkene på de to maskinene innenfor noen få sekunder av hverandre.

### Cookien og hemmeligheten {#the-cookie-and-the-secret}

Cookien inneholder et token med:

- spillerens UUID;
- når det ble laget, og når det utløper (60 sekunder senere);
- en tilfeldig nonce;
- hvor spilleren var: dimensjon, posisjon, blikkretning og UUID-en til det spilleren satt på.

Det signeres med HMAC-SHA256 med en hemmelighet på 32 byte i `calcite-restart.secret` i servermappen. Filen lages første gang en omstart trenger den, kan bare leses av serverens bruker (modus 0600), og beholdes fra da av. Calcite bruker ikke en hemmelighetsfil som andre brukere kan lese, og sier fra om det i loggen. Sletter du filen, lager neste omstart en ny. Verken hemmeligheten eller noe token skrives noen gang til loggen. Med `record-inputs` på inneholder inndataopptaket tokenene som ble sendt, slik det allerede inneholder serverens private nøkkel, så hold det like privat som hemmeligheten.

En innlogging ber bare om cookien når spilleren kom med overføring og serveren har en hemmelighet. En cookie avvises hvis:

- signaturen ikke stemmer;
- den har utløpt, eller sier at den ble laget mer enn 5 sekunder fram i tid;
- den ble laget for en annen spiller;
- den er brukt før (hvert token virker én gang, og en hot restart tar med seg de brukte);
- den ikke er et token i det hele tatt.

Når en cookie avvises, sier loggen hvorfor, og spilleren kommer inn som alle andre. Cookien erstatter aldri autentisering: i online-modus blir hver spiller fortsatt sjekket mot sesjonsserveren til Mojang, og UUID-en i cookien må stemme med den autentiserte profilen. Den avgjør bare om spilleren kommer stille inn, og hvor en spiller havner hvis de lagrede dataene ikke har noe sted. Inventaret og alt annet kommer fra de lagrede dataene til spilleren.

## Plugins ved oppgradering og rollback {#plugins-across-upgrades-and-rollbacks}

Hvis en oppdatering eller tilbakeføring av serverprogrammet ble avbrutt, må du vente med å bytte programfilen manuelt til en eldre versjon. Den eldre utgaven kan mangle støtte for byttejournalen og nekte å starte. La en utgave som forstår journalen, fullføre gjenopprettingen før du nedgraderer. Behold journalen, siden programfilen og Wasmtime-biblioteket kan tilhøre ulike versjoner.

Etter at `upgrade` har sikkerhetskopiert verdenen, men før den bytter ut programmet, kopierer den `plugins/` og `plugins-data/` til `backups/pre-upgrade-<from>-<timestamp>-plugins/`. Kjører noen av pluginene som WASM, er utgivelsen allerede lastet ned da, fordi de må sjekkes mot Wasmtime-biblioteket i den. Hver fil leses tilbake etter skriving og sjekkes mot SHA-256. I mappen finner du `plugin-set.txt` med størrelse og SHA-256 for hver fil. Akkurat som for verdenen tas kopien mens serveren kjører. Databasen til hver plugin, `plugins/<id>/plugin.sqlite`, og hver SQLite-database en plugin har åpen i datamappen sin, kopieres hele, med alt pluginen hadde lagret til da. Andre filer som en plugin skriver til akkurat da, kan bli med bare delvis. Hvis kopieringen mislykkes, stopper oppgraderingen før noe er endret på serveren.

Du må selv gjenopprette sikkerhetskopiene etter en oppgradering. Stopp serveren og flytt først dagens mapper et annet sted. Gjenopprett verdensmappen fra `backups/pre-upgrade-<from>-<timestamp>/` og legg `plugins` og `plugins-data` fra `backups/pre-upgrade-<from>-<timestamp>-plugins/` tilbake som `plugins/` og `plugins-data/`. Bruk alltid de to kopiene fra samme oppgradering. Gjenoppretter du bare den ene, stemmer ikke plugindataene med verdenen. `upgrade` oppgir begge mappenavnene når den lagrer kopiene.

Hver gang du installerer, oppdaterer eller fjerner noe med `plugin` (se [Installere plugins](guide/installing-plugins.md)), eller oppdaterer plugins med `update --plugins`, lager serveren et gjenopprettingspunkt i `backups/` som erstatter det forrige. `plugin rollback confirm` gjenoppretter både `plugins/` og `plugins-data/` ved omstart før noen plugins lastes inn. Det gjør også `update rollback` hvis Calcite ikke er oppdatert separat etterpå. Serveren sjekker først sikkerhetskopien mot `plugin-set.txt` og avviser skadde kopier. Ved omstart kopierer den dagens innhold til `backups/plugins-replaced-<time>/`, sjekker kopien og bytter så begge mappene. Hvis den gamle prosessen holder en fil åpen i en av dem, venter serveren opptil 20 sekunder på at filen lukkes. Stopper oppstarten etter at en mappe er flyttet til side, viser loggen hvor den ligger. Ingen plugins lastes inn før mappen er tilbake. Eldre `plugins-replaced`-mapper blir aldri overskrevet. Tilstand fra plugins i den gamle prosessen overføres ikke til den nye. Hvis noe går galt før begge mappene er på plass, flytter serveren det den kan tilbake, logger årsaken og starter med de opprinnelige pluginene. Hvis den da ikke får fjernet oppføringen om tilbakeføringen, lastes ingen plugins inn ved denne oppstarten. Ved neste fulle oppstart prøver serveren igjen. Får den ikke flyttet mappene tilbake, logger den hvor kopien ligger. Da lastes ingen plugins inn ved denne oppstarten eller ved hot restart før neste fulle oppstart, som fullfører eller angrer tilbakeføringen. Versjonen som starter etter tilbakeføringen, må støtte dette. En eldre utgave lar jobben vente til neste oppstart med en versjon som har støtte.

Når en tilbakeføring av plugins er planlagt, blir det en full omstart på alle systemer. Spillerne kobles fra og serveren starter på nytt. Ved hot restart kunne den gamle prosessen ha tatt over igjen etter at mappene var byttet ut. En hot restart som kommer før den fulle omstarten, gir derfor beskjed og lar tilbakeføringen vente. En pluginendring registrerer gjenopprettingspunktet før den endrer noen pluginfiler. Selv om prosessen blir avsluttet midt i en endring, kan `plugin rollback` dermed gå tilbake til filene fra før den. Sikkerhetskopiene fra oppgraderingen beskrevet ovenfor må gjenopprettes manuelt.

Plugindata skrevet etter sikkerhetskopieringen blir liggende i `plugins-replaced`. Vil du hente noe tilbake, stopper du serveren, kopierer filene du trenger fra `backups/plugins-replaced-<time>/plugins-data/<plugin>/` til `plugins-data/<plugin>/` og starter serveren på nytt. Kopier bare filer den gjenopprettede pluginversjonen kan lese. Lagringsformatet kan ha endret seg mellom versjonene.

## Etter et krasj {#after-a-crash}

### Hva et krasj koster en spiller {#what-a-crash-costs-a-player}

Med innstillingene slik Calcite leveres, på Linux eller macOS, skjer dette med en spiller som er i verdenen når serveren krasjer:

1. Spilleren ser «Reconfiguring»-skjermen i spillet. Tilkoblingen forblir åpen fordi [supervisoren](#the-supervisor-holds-the-connections) holder på den, og chatten blir værende.
2. Omtrent ett sekund senere er spilleren tilbake i verdenen, der serveren hadde vedkommende et øyeblikk før krasjet.
3. Høyst et kvart sekund av det spilleren gjorde, går tapt, og ingen items kommer tilbake to ganger eller forsvinner.

Ingen trenger å koble til på nytt, starte serveren igjen eller reparere verdenen. Krasjrapporten ligger i `crash-reports/`, og det som krasjet serveren, holdes utenfor verdenen til en operatør slipper det inn igjen.

Det tar lengre tid når spillere nettopp har vært over mye nytt land, fordi hver chunk i journalen først skrives inn i verdenen og kontrolleres. Spillerne er tilkoblet og ser «Reconfiguring» så lenge. I én test tok det 18 til 27 sekunder å gjenopprette 26 592 chunker og 45 598 entitetschunker. I en annen tok 25 355 chunker og 50 128 entitetschunker 19 til 37 sekunder. Begge ble kjørt på fire kjerner i en Core i9-13900K med btrfs. Når 500 eller flere skal gjenopprettes, sier konsollen hvor mange det er, og deretter omtrent hvert 5. sekund hvor langt den er kommet. La den bli ferdig: Hvis den drepes, gjør neste oppstart det på nytt.

Målt med `src/rig/crash_guard.calx --shipped`: Tre spillere plasserer blokker, går rundt, fyller en kiste, gir et kjæledyr nytt navn og kaster items, og konsollen setter en poengsum og tiden. Serveren krasjer etter 22 til 31 sekunder, 10 ganger på hver måte. Den siste kolonnen er en kill -9 med supervisoren og journalen slått av, så serveren lagrer slik vanilla gjør. Det er 20 kjøringer, der siste lagring skjedde 20 til 35 sekunder før kill -9. Vanilla autolagrer hvert 5. minutt, så den kan miste opptil så mye. Median / verste, i sekunder:

| | Panic i servertråden | Panic i ticken til en mob | kill -9 av serveren | kill -9, som i vanilla |
| --- | --- | --- | --- | --- |
| Tilbake i spillet | 0,93 / 1,54 | 1,02 / 1,76 | 0,64 / 0,93 | Frakoblet |
| Serveren kjører igjen | 0,55 / 0,95 | 0,63 / 1,12 | 0,26 / 0,45 | Når noe starter den |
| Lengst uten en pakke | 0,41 / 0,61 | 0,55 / 0,81 | 0,45 / 0,75 | |
| **Rullet tilbake** | | | | |
| Plasserte blokker | 0,0 / 0,2 | 0,1 / 0,2 | 0,0 / 0,1 | 7,5 / 9,4 |
| En kiste en spiller fyller | 0,0 / 0,2 | 0,0 / 0,2 | 0,0 / 0,0 | 6,5 / 9,7 |
| En spillers posisjon | 0,1 / 0,2 | 0,2 / 0,2 | 0,2 / 0,3 | 28,2 / 34,6 |
| En spillers inventar | 0,0 / 0,2 | 0,0 / 0,2 | 0,0 / 0,0 | 27,7 / 34,2 |
| Navnet på et kjæledyr | 0,0 / 0,0 | 0,0 / 0,1 | 0,0 / 0,0 | 27,5 / 34,0 |
| Kastede items | 0,0 / 0,0 | 0,0 / 0,0 | 0,0 / 0,0 | 27,3 / 33,8 |
| En poengsum | 0,0 / 0,0 | 0,0 / 0,0 | 0,0 / 0,1 | 28,1 / 34,6 |
| Tiden | 0,0 / 0,0 | 0,0 / 0,0 | 0,0 / 0,0 | 25,7 / 32,2 |
| Items duplisert eller tapt | Ingen | Ingen | Ingen | 15 til 25 av 36 duplisert |

En rollback regnes fra da spilleren så at handlingen virket (blokken dukket opp, plassen i kisten ble fylt, kjæledyret fikk nytt navn, konsollen svarte) og fram til krasjet. En handling som fortsatt var på vei til serveren da den krasjet, ble aldri vist, så den telles ikke. I alle kjøringene holdt alle tre spillerne seg tilkoblet, `calcite --check-world` fant ingen feil, og det ble skrevet en krasjrapport. I kjøringene med moben hentet journalen moben tilbake, og den nye serveren fjernet den da den lastet inn.

Hva hver del gjør, og hvordan du slår den av i calcite.properties:

| Del | Hva den gjør | Slått av |
| --- | --- | --- |
| [Supervisor](#starting-again-after-a-crash) | Starter serveren på nytt etter et krasj, og skriver rapporten ved en kill eller et heng | `crash-guard=false`: Et krasj avslutter prosessen, slik det gjør i vanilla, og delene nedenfor som trenger supervisoren, forsvinner også |
| [Holde på spillerne](#players-through-a-crash) | Holder på tilkoblingen til hver spiller gjennom krasjet | `crash-keep-players=false`: Alle kobles fra og kobler til igjen når serveren er oppe |
| [Rescue-journal](#the-rescue-journal) | Tar vare på det siste kvarte sekundet med spilling | `rescue-journal=false`: Et krasj mister like mye som i vanilla |
| [Hengvakt](#hangs) | Dreper en server som har sluttet å ticke, og starter den på nytt | `crash-hang-seconds=0` |
| [Krasjløkkevakt](#crash-loops) | Lar serveren stå stoppet etter 3 krasj på 10 minutter | Kan ikke slås av. `crash-loop-limit=100` er det nærmeste du kommer |
| [Karantene](#the-crash-report-and-the-quarantine) | Holder det som krasjet serveren, utenfor verdenen | Ingen innstilling. `quarantine release <id>` slipper én ting inn igjen |
| Meldinger | Forteller spillerne at de står på vent, og hvorfor de er tilbake | Av som standard. `crash-messages=true` slår dem på |

Forskjellen fra vanilla:

| | Vanilla | Calcite |
| --- | --- | --- |
| Etter et krasj | Prosessen avsluttes. Noe annet må starte den igjen | Supervisoren starter den igjen på omtrent ett sekund |
| Spillere | Frakoblet. De kobler til igjen når serveren er oppe | Holdt på vent, og tilbake i spillet etter omtrent ett sekund |
| Tapt ved kill -9 eller når OOM-killeren (out-of-memory killer) slår til | Blokker: omtrent 10 sekunder. Alt annet siden siste autolagring, opptil 5 minutter | Omtrent et kvart sekund |
| Tapt ved et unntak i servertråden | Ingenting: Vanilla lagrer verdenen etter unntaket, i den tilstanden unntaket etterlot den i | Omtrent et kvart sekund. Ingenting lagres fra verdenen som den krasjede tråden holdt på å endre |
| Items flyttet inn i en kiste før en kill -9 | Kommer tilbake begge steder | Der de var, én gang |
| Det som krasjet den | Lastes inn igjen ved neste oppstart og krasjer den ofte på nytt | Satt i karantene |

### Rescue-journalen {#the-rescue-journal}

Calcite fører en rescue-journal, så et krasj bare koster en brøkdel av et sekund med spilling i stedet for alt siden siste autolagring, og items kommer aldri tilbake to steder eller forsvinner helt. Dette er en bevisst forbedring i forhold til vanilla.

Hvert kvarte sekund, på slutten av en tick, skriver serveren det som er endret, til `rescue/<level-name>/` i servermappen, ved siden av verdenen og ikke inni den. Hvis `level-name` er en sti, slutter på `.` eller mellomrom, eller inneholder et tegn som Windows ikke tillater i navn, for eksempel `:`, er mappen `rescue-paths/<SHA-256 of level-name>/` i stedet. For en slik verden er det den mappen som menes der det står `rescue/<level-name>/` nedenfor. Alt skrives slik akkurat den ene ticken etterlot det:

- spillere: posisjon, inventar, enderkiste, XP, effekter og det de rir på, med advancements og statistikk hvert 30. sekund.
- `level.dat` og de lagrede dataene som er endret: poeng, kart, kommandolagring, raid, world border, tiden og resten.
- hver chunk som er endret under spillingen: blokker som er plassert eller ødelagt, og kister og andre blokkentiteter som er endret.
- entitetene rundt hver spiller, de som har flyttet fra én chunk til en annen, og alle innlastede entiteter hvert 10. sekund.

Hver skriving er én batch med sjekksum, synkronisert til disken. Siden en spiller og kisten spilleren la items i, eller itemene spilleren kastet, ligger i samme batch, kommer de tilbake sammen etter et krasj. På en travel server eller en treg disk kan en skriving komme noen sekunder senere, fordi den venter til alt den trenger, kan gå i én batch. Hver vanlig lagring av en spiller eller av verdensdataene går inn i journalen før den når filen sin, og entitetslagringene for hver dimensjon logges først i en egen journal, så journalen er aldri eldre enn verdenen. Selve verdensmappen skrives nøyaktig slik vanilla skriver den. Et rent stopp fjerner journalen, og det gjør også en hot restart når lagringen dens er på disken. Hvis noe ikke kunne lagres, beholder stoppet journalen og sier fra i loggen, og neste start gjenoppretter fra den. Med `sync-chunk-writes=false` blir en chunk i journalen til regionfilen den ble lagret i, er på disken. Hvis disken ikke kan ta imot filen, sier loggen fra, og journalen blir liggende. En hot restart som først oppdager dette etter at serveren har frosset, mislykkes. Ellers er det slik at en omstart [stopper serveren først](#restarts-that-stop-first), og når den starter, legges det som er i journalen, tilbake. Sjekk disken før du starter på nytt.

Ved neste oppstart, før verdenen leses inn, bruker serveren journalen til å gjenopprette verdenen hvis alle batchene kan leses og kontrolleres. Den sjekker sjekksummene, at alle filer og chunker lar seg tolke, at spillerfilene tilhører riktig spiller og at hver chunk er på riktig sted. Den sjekker også dataversjonen og at verdensfilen `level.dat` er en journalen kjenner igjen. Dermed overskriver den ikke en verden du har gjenopprettet fra en sikkerhetskopi. Hvis krasjet avbrøt siste batch, utelates den. Hvis en fil ikke kan leses eller skrives, for eksempel fordi disken er full, et annet program har den åpen i Windows eller serveren mangler tilgang, setter serveren tilbake det den har endret, og prøver på nytt i fem sekunder. Hvis et annet program har filen åpen i Windows, prøver den i ett minutt, og loggen sier med en gang hvilken fil den venter på: Det holder å lukke det programmet. Deretter stopper den, og journalen blir liggende. Loggen sier hvilken fil det gjelder og hvorfor, og omtrent hvor mange MB som mangler hvis disken er full. Du har to valg. Frigjør plass, eller ordne det som er i veien, og start serveren på nytt: Alt kommer tilbake. Eller, hvis loggen sier at verdenen er som den sist ble lagret, flytt `rescue/<level-name>/` et annet sted, og start uten journalen: Det som har skjedd siden siste fulle lagring, går da tapt. En fil med et navn som er for langt for disken, kunne aldri lagres i verdenen heller. Den utelates og nevnes i loggen, og alt annet kommer tilbake. Det samme gjelder en chunk med mer enn 128 MiB data, for serveren kan ikke lese en så stor chunk: Den legges tilbake slik en eldre oppføring i journalen har den, eller blir som den sist ble lagret hvis det ikke finnes en slik oppføring eller lagringen er nyere. Entiteter kommer alltid tilbake fra oppføringen, for lagringen av dem sier ikke når den ble gjort. Loggen sier hvilken av delene det ble. Hvis `level.dat` aldri kan leses igjen, legger du en eldre kopi på plassen dens, for eksempel fra en sikkerhetskopi. Journalen er som regel nyere enn kopien. Da flyttes den unna som beskrevet under, og det som har skjedd siden sist lagring, går tapt. Hvis noe er galt med selve journalen, eller noe ikke kan leses tilbake slik det ble skrevet, og ingen tidligere oppstart har begynt gjenopprettingen (se nedenfor), flyttes hele journalen til `rescue/<level-name>/refused-<time>/`. Serveren logger en feil og starter med verdenen slik den var ved siste lagring. Det som allerede er endret, settes først tilbake. Hvis noe ikke kan settes tilbake, for eksempel fordi disken er full, eller hvis oppstarten blir avbrutt underveis, for eksempel av et nytt krasj, blir journalen liggende, og neste oppstart fortsetter med den. Serveren starter ikke før hele journalen er brukt. Er disken full, må du frigjøre plass og starte på nytt. La rescue-mappen ligge i så fall: Uten den kan verdenen være ufullstendig. Hvis verdensmappen er tom, flyttes journalen også til `refused-<time>/`, og serveren lager en ny verden. Hvis disken til mappen bare ikke var montert, ligger den gamle verdenen fortsatt der. Stopp serveren og monter disken. Hvis det ligger `.bin`-filer rett i `rescue/<level-name>/`, hører de til den nye verdenen: Flytt dem et annet sted først. Flytt så filene i `refused-<time>/` tilbake til `rescue/<level-name>/` og start serveren igjen. Filer og regionfiler som skal erstattes, kopieres først til `replaced/` i `rescue/<level-name>/recovering-<id>/`. Mappen skifter navn til `rescue/<level-name>/applied-<time>/` når gjenopprettingen er ferdig. De tre siste journalene som ble brukt, beholdes. Chunker gjenopprettes uten lys. Lyset beregnes på nytt ved innlasting. Loggen viser hva som ble gjenopprettet:

```
Gjenopprettet med rescue-journalen etter at serveren ikke stoppet ordentlig: 3 spillere, level.dat, 7 filer med lagrede data, 3 filer med advancements og statistikk, 9 chunker og 105 entitetschunker, slik de var ved tick 800. Det de erstattet, ligger i ./rescue/world/applied-2026-12-05_16-19-52/replaced
```

En chunk som ble lagret etter den siste batchen, settes tilbake til den batchen, så den stemmer med spillerne. Når [supervisoren](#starting-again-after-a-crash) starter serveren på nytt, nevner linjen også krasjrapporten.

Hvis en plugin lagrer chunker eller entiteter i sitt eget lager, skriver serveren journalen tilbake gjennom det samme lageret i trinn som kan fullføres ved neste oppstart. Før første endring oppretter serveren `rescue/<level-name>/recovering-<id>/attempt.bin`. Filen inneholder nivå, verden, om hver regionmappe bruker pluginens lager, og størrelse og SHA-256 for hver journal som skal brukes. Før hver endring kopieres det som skal erstattes, til `replaced/` ved siden av filen. Hvis lageret ikke kan åpnes, eller en skriving, tømming av buffere eller kontrollesing mislykkes, rulles ikke endringene tilbake. Journalen og kopiene blir liggende. Loggen viser hvorfor journalen ikke kunne brukes fullt ut. Serveren stanser med vilje, slik at ingen spiller i en verden som bare er delvis gjenopprettet. Sjekk at pluginen er installert og lastes inn, og at lageret er tilgjengelig. Start så serveren på nytt. Den prøver igjen med samme lager. Uten pluginen endrer den ingenting og nekter å starte. Hvis lageret ikke kan lese en chunk- eller entitetsoppføring, overskrives den med oppføringen fra journalen, akkurat som en lesbar oppføring, men uten at det tas en kopi. Loggen viser hvilken oppføring det gjelder. Når alt kan leses tilbake, skifter `recovering-<id>/` navn til `applied-<time>/`.

Ikke rediger oppføringene i et slikt lager mens serveren kjører, eller etter at den stoppet og lot en journal ligge igjen. Hvis noe annet enn serveren endrer en oppføring, for eksempel når noen redigerer den for hånd i en database, overskriver ikke serveren den. Serverens egne endringer i oppføringen blir liggende i journalen, loggen viser hvilken verden og oppføring det gjelder, og serveren kan ikke starte igjen så lenge de ligger der. Loggen fra en oppstart som stanser på grunn av dette, viser også oppføringen. Det finnes to løsninger. For å lagre serverens endringer setter du oppføringen tilbake slik den var, også revisjonen. En server som kjører, prøver igjen innen omtrent 30 sekunder, og en som er stoppet, prøver igjen ved oppstart. For å beholde den andre endringen stopper du serveren og flytter `rescue/<level-name>/` til et annet sted. Etter en vanlig stopp mister du da bare det lageret ikke hadde godtatt. Etter et krasj mister du alt siden siste lagring.

Hvis et slikt lager er tilgjengelig, men nekter å lagre en oppføring ved hver oppstart, starter ikke serveren, og ingenting går tapt. Loggen sier hvilken oppføring det gjelder, hvorfor den ikke tas imot, og oppgir en fil. Få pluginen til å ta imot oppføringen hvis du kan, og start serveren på nytt. Hvis det ikke går, lager du en tom fil `leave-out-refused` i `rescue/<level-name>/` og starter serveren. Da fortsetter den uten oppføringene pluginen nekter å ta imot, bruker alt det andre og nevner hver utelatt oppføring i loggen. Det journalen har av dem, blir tatt vare på i `rescue/<level-name>/left-out-<time>/`, men ingenting legger det tilbake senere. I verdenen blir chunken, entitetene eller interessepunktene i en slik oppføring værende slik lageret sist hadde dem, så nyere endringer mangler. Hvis lageret aldri har hatt dem, starter de på nytt: Chunken genereres igjen, uten noe av det som er bygget i den. En chunk kan da være eldre enn spillerne og entitetene rundt den, og gjenstander kan finnes dobbelt eller være borte. Filen gjelder for én oppstart: Serveren fjerner den når gjenopprettingen er ferdig, også hvis ingenting ble utelatt. Serveren starter fortsatt ikke, utelater ingenting og beholder filen hvis pluginen nekter å ta imot mer enn 64 oppføringer, krasjer eller ikke svarer, hvis noe annet har endret en slik oppføring, eller hvis mappen `left-out-<time>/` ikke kan skrives.

En tidligere oppstart kan allerede ha endret verdenen ved å begynne å bruke journalen. Hvis en av journalfilene nå mangler eller er endret, `level.dat` er ukjent for journalen eller dataversjonen har endret seg, flyttes ingenting. Loggen forklarer hva som er galt. Legg tilbake nøyaktig de journalene som var i bruk, eller gjenopprett verdensmappen, pluginens lager og `rescue/<level-name>/` samlet fra samme sikkerhetskopi. La `recovering-<id>/` ligge. Den forteller serveren ved neste oppstart at verdenen kan være delvis gjenopprettet. Bare hvis sikkerhetskopien ikke har `rescue/<level-name>/`, og du gjenoppretter hele verdenen og pluginens lager fra den, flytter du mappen til side. Da er ingenting i verdenen halvveis.

Den nyeste oppføringen for en chunk kan ligge i hvilken som helst av journalene i et sett. Derfor tas alle ut av bruk samlet. Før serveren flytter den første, skriver den `rescue/<level-name>/retiring.bin` med navn, størrelse, SHA-256 og målmappe for hver journal. Filen fjernes når den siste er flyttet. Finner serveren filen ved oppstart, fullfører den flyttingen først og logger det. En journal som er endret i mellomtiden, beholdes og brukes til gjenoppretting som vanlig. En journal som ikke kan flyttes, slettes. Det står i så fall i loggen. Hvis `retiring.bin` er uleselig eller tilhører en annen verden, starter ikke serveren og ingenting flyttes. Hvis en journal i listen ikke kan leses eller verken kan flyttes eller slettes, stopper oppstarten. Journalene som allerede er flyttet, blir liggende på det nye stedet. `retiring.bin` blir igjen og neste oppstart fullfører resten. I begge tilfeller viser loggen hva du må gjøre.

Hvis `rescue/<level-name>/` finnes, men ikke kan leses, nekter serveren å starte og endrer ingenting. Det gjelder alle verdener, med eller uten en slik plugin. Dermed regnes ikke en utilgjengelig journal som borte. Sørg for at stien peker på en mappe serveren kan lese, og start på nytt. Serveren starter heller ikke hvis mappen inneholder en `recovering-<id>/` fra en annen verden. Det kan skje hvis mappen er kopiert fra en annen server. Start den andre verdenen først så gjenopprettingen fullføres, eller gjenopprett mappen til denne verdenen med lageret og `rescue/<level-name>/` fra samme sikkerhetskopi.

Se etter «Klarte ikke å gjenopprette alt fra rescue-journalen i …» i oppstartsloggen. Før du prøver igjen, må du sjekke at `level-name` og serverversjonen er de samme som da journalen ble skrevet. Står det i stedet at alt som kan gjenopprettes fra journalen, er tilbake i verdenen, men at det siste steget feilet, starter du serveren på nytt.

Hvis det opprinnelige lageret er tapt, gjenoppretter du en tilhørende sikkerhetskopi hvis du har en. Som siste utvei kan du stoppe serveren, ta en sikkerhetskopi av verdenen og gjenværende pluginlagre og flytte hele mappen som er oppgitt i loggen (vanligvis `rescue/<level-name>/`), til side. Da hopper serveren over gjenopprettingen. Det løser ikke problemet med en manglende leverandør. Hvis verdenen kan åpnes uten journalen, kan den være i en tilstand mellom siste lagring og det journalen tok vare på. Begynner dere å spille da, kan det ikke angres ved å legge mappen tilbake.

| Innstilling (calcite.properties) | Standard | Hva den gjør |
| --- | --- | --- |
| `rescue-journal` | `true` | `false` slår av journalen, og et krasj mister like mye som i vanilla |
| `rescue-interval-ticks` | 5 | Antall tick mellom hver gang journalen skriver, fra 1 til 1 200. 5 er et kvart sekund |
| `rescue-journal-max-mb` | 256 | Hvor stor journalen kan bli i MiB før den pakkes sammen til siste kopi av hver fil og chunk, fra 16 til 65 536. Til det er gjort, kan den ta omtrent dobbelt så mye plass på disken, og mer hvis det mislykkes |

Hvis disken ikke kan ta imot journalen en stund, for eksempel fordi den er full, fortsetter serveren og sier fra i loggen, med årsaken. Det som mangler, holdes i minnet og prøves på nytt, først etter ett sekund og til slutt hvert 30. sekund, og loggen sier fra når det er skrevet. Inntil da skrives heller ikke chunker og spillerfiler til verdenen, så et krasj mister det som har skjedd siden, og `save-all` sier at den ikke kunne lagre. En spillerfil som ikke kan skrives, prøves på nytt på samme måte og holder ikke igjen noe annet.

Hvis du stopper serveren imens, lagrer den verdenen uten journalen. Først legger den en tom fil i verdensmappen, `rescue-past-…`, som forteller neste oppstart at journalen er eldre enn verdenen. La den ligge: Neste oppstart fjerner den.

Når journalen ikke har kunnet skrives på 5 minutter mens endringer venter på den, eller når 256 MiB venter, slutter serveren å vente og lagrer verdenen uten den, som med `rescue-journal=false`. Et krasj mister da det som ikke er lagret ennå. Den samme tomme filen legges i verdensmappen, og den gamle journalen blir liggende til hele verdenen er lagret. Deretter starter en ny journal av seg selv, og loggen sier fra om hvert av disse stegene. Kan heller ikke verdenen lagres, for eksempel fordi disken er full, venter chunkene og entitetene i minnet og prøves på nytt. Over 512 MiB til sammen går de eldste tapt, og loggen nevner hver av dem, så lag plass før det. Gikk chunker tapt uten å bli lagret igjen, starter en ny journal først etter at du har stoppet og startet serveren. Til en ny journal starter, vil en omstart [stoppe serveren først](#restarts-that-stop-first).

Hva det koster, målt med 20 boter som går rundt og noen chunker som endres hvert sekund: Med standardverdien på et kvart sekund skrives omtrent 110 KiB/s, med 3,5 synkroniseringer i sekundet. Med ett sekund (`rescue-interval-ticks=20`) blir det omtrent 45 KiB/s og 1 synkronisering. Hver skriving tar omtrent ett millisekund av serverens tick med standardverdien og 20 spillere, og omtrent 5 med ett sekund, siden den da har mer å skrive. Med 100 spillere på 8 steder blir det omtrent 2,8 MiB/s og 4 synkroniseringer i sekundet med standardverdien, og hver skriving tar omtrent 3 millisekunder av en tick. Chunker lagres i verdenen når vanilla lagrer dem, og hver av dem skrives til disken først når journalens neste skriving er det, som oftest innen et kvart sekund, så verdenen er aldri foran journalen.

### Hva som går tapt i et krasj {#what-a-crash-loses}

| Hva | Tapt i et krasj, høyst |
| --- | --- |
| Spillere: posisjon, inventar, enderkiste, XP, effekter | omtrent et kvart sekund |
| Advancements og statistikk | 30 sekunder |
| `level.dat` og lagrede data | omtrent et kvart sekund |
| Blokker og blokkentiteter som er endret under spillingen, også innholdet i kister | omtrent et kvart sekund |
| Entiteter nær en spiller, eller som har flyttet mellom chunker: kjæledyr, kastede items, item frames, gruvevogner | omtrent et kvart sekund |
| Posisjon og tilstand for andre entiteter, for eksempel en mob som vandrer rundt inni chunken sin | 10 sekunder |

En skriving kommer senere når flere chunker er endret enn en tick rekker å kopiere, eller når de to forrige ikke er på disken ennå. Med 100 spillere kom 99 av 100 skrivinger innen 6 tick (0,3 sekunder) etter den forrige, og innen 8 (0,4 sekunder) mens alle holdt på å logge inn. De lengste mellomrommene kommer av disken: på en maskin som var opptatt med annet, tok én skriving 3 sekunder. En autolagring gjør dem knapt lengre, siden journalen skriver videre mens filene dens lagres. Med en tredel av tiden til å kopiere, som på en tregere maskin, kom 99 av 100 innen 7 tick, og innen 10 under innloggingen, og det lengste mellomrommet var 17.

Med `rescue-journal=false` mister et krasj like mye som i vanilla: omtrent 10 sekunder med blokker, og alt annet siden siste autolagring (opptil 5 minutter). Items som er flyttet inn i en kiste de siste minuttene, kommer tilbake begge steder. De målte tallene, med og uten journalen, står i [Hva et krasj koster en spiller](#what-a-crash-costs-a-player).

### Krasjrapporten og karantenen {#the-crash-report-and-the-quarantine}

Når serveren får en panic, eller krasjer på et signal som SIGSEGV eller SIGABRT, kjører en egen tråd før serveren avslutter:

1. Tråden skriver `crash-reports/crash-<time>-server.txt` i vanillas format og logger `This crash report has been saved to: <path>`. Beskrivelsen og kategorien sier hva serveren holdt på med: «Ticking entity» med entitetens UUID og posisjon, «Ticking block entity» med posisjonen, «Executing command block», en blokk-tick, væske-tick eller random tick, en funksjon, eller en kommando og hvem som kjørte den, sammen med hvilken dimensjon det gjaldt. Unntaket er meldingen fra panicen og Calx-stack-tracen som Javas `at`-linjer.
2. Tråden lar lagringstrådene gjøre ferdig det serveren allerede har gitt dem (spillere, `level.dat`, lagrede data, chunker, entiteter, interessepunkter), i opptil 7 sekunder. Ingenting lagres fra verdenen som den krasjede tråden holdt på å endre, siden den kan være halvveis endret. Vanilla lagrer hele verdenen etter et krasj. Det gjør ikke Calcite, med vilje.
3. Tråden setter det rapporten peker ut, i karantene, og serveren avslutter med status 101.

Vanilla laster inn igjen det som krasjet den, ved neste oppstart, og krasjer på nytt. Calcite holder det ute:

| Hva som krasjet | Ved neste oppstart |
| --- | --- |
| En entitet | Lastes ikke inn. Dataene lagres i `debug/quarantine/entity-<uuid>.nbt`, og fjerningen logges |
| En blokkentitet | Lastes inn, men tickes ikke |
| En blokk-tick, væske-tick eller random tick | Forkastes på det stedet |
| En kommandoblokk | Kjører ikke |
| En funksjon | Kjører ikke |

Listen er `calcite-quarantine.json`, ved siden av `server.properties`. Den beholdes gjennom omstarter og nye versjoner til en oppføring blir sluppet fri:

- `quarantine list` viser listen, med nummeret til hver oppføring.
- `quarantine release <id>` fjerner en oppføring. En entitet som slippes fri, settes tilbake fra de lagrede dataene sine når chunken den er i, er lastet inn (`forceload add`, eller en spiller i nærheten).

Begge krever tillatelsesnivå 4, akkurat som `stop`. En kommando som en spiller eller konsollen skrev inn, settes ikke i karantene. Rapporten sier hvem som kjørte den.

En kill -9, OOM-killeren eller et krasj før verdenen begynner å laste inn, kjører ikke denne tråden. En server som startes med `--after-crash <report>`, slik en supervisor starter den, setter det som `while:`-linjene i rapporten peker ut, i karantene.

### Sjekk verdensfilene {#checking-the-worlds-files}

```
calcite --check-world <folder>
```

leser hver fil i verdenen i `<folder>`, mappen som inneholder `level.dat`, og skriver ut en linje for hver fil som ikke kan leses, og til slutt et sammendrag. Kommandoen avslutter med status 1 hvis en fil ikke kunne leses, og 0 hvis alle kunne det. Den sjekker:

- region-, entitets- og POI-filer: filhodet, hvor hver chunk ligger, at ikke to chunker deler plass, og at hver chunk kan leses og er den chunken plasseringen sier.
- `level.dat`, spillerdata og lagrede data, også `.dat_old`-kopier.
- filer med advancements og statistikk.

Den endrer ingenting og låser ikke verdenen. Kjør den mens serveren er stoppet: En fil som serveren skriver akkurat da, kan se ut som den mangler. Midlertidige filer som en lagring har latt ligge igjen (`*.tmp`), telles, men regnes ikke som problemer.

### Reparere verdens regionfiler {#repairing-the-worlds-region-files}

```
calcite --repair-world <folder>
```

reparerer region-, entitets- og POI-filene i verdenen i `<folder>`, mappen som inneholder `level.dat` eller `level.dat_old`. Kjør den mens serveren er stoppet, som brukeren som kjører serveren: endrede filer tilhører den som kjører kommandoen.

**Hva den gjør.** Den tar verdenens `session.lock` mens den kjører og stopper hvis en annen server holder den. Den avviser en mappe uten `level.dat` eller `level.dat_old`, og en verden som et lagringsplugin holder, og sier hvilket plugin. Den hopper over `datapacks/`, `storage/`, `dimensions/<namespace>/<name>/storage/anvil/` (der en lagringskonvertering beholder de gamle filene), sin egen mappe `repair-backups/`, som `--check-world` også hopper over, samt lenkede filer og mapper, og skriver en linje for hver lenke den hopper over. Beholdte chunks beholder lagringstidspunktet sitt og skrives på nytt fra første sektor etter filhodet, noe som kompakterer delte sektorer og ubrukt plass. En chunk hvis byte ligger i filen `c.X.Z.mcc`, beholder den filen og stubben skrives på nytt; en `c.X.Z.mcc`-fil i regionen som ingen beholdt chunk bruker, blir fjernet.

**Hva den forkaster.** Den forkaster en chunk hvis filhodeoppføring peker inn i filhodet, forbi filen eller på ingen sektorer, hvis strømmen er avkortet eller ikke pakkes ut, hvis komprimeringen er ukjent, eller som ikke leses som NBT av sin type. En chunk som sier den hører til et annet sted, forkastes bare når chunken den hevder å være også finnes i filen med samme data; hvis dataene er forskjellige, beholdes den med en advarsel.

**Hva den beholder.** En lesbar chunk med feil eller manglende lagret posisjon beholdes med en advarsel. En chunk over 128 MiB beholdes med en advarsel.

**Hvor sikkerhetskopien er.** Før en omskriving som forkaster en chunk eller fjerner en ekstern fil, kopieres den opprinnelige regionfilen og hver fjernede `.mcc`-fil, synkroniseres og lagres i en datert mappe under `repair-backups/`, og kommandoen skriver ut banen til mappen. Endrede regionfiler erstattes i ett steg og beholder filmodusen.

**Slik legger du tilbake en sikkerhetskopi.** Stopp serveren. Kopier regionfilen fra `<folder>/repair-backups/<date>/` tilbake til den gamle banen i `<folder>` (for eksempel `dimensions/minecraft/overworld/region/r.0.0.mca`), og kopier tilbake eventuelle `.mcc`-filer fra samme mappe. Å legge tilbake en regionfil angrer også alt som er bygget i den regionen siden reparasjonen. Start serveren igjen.

Kommandoen skriver ut en linje for hver forkastede eller med advarsel beholdte chunk, fjernede fil, overhoppede lenke, sikkerhetskopimappe, reparerte eller kompakterte fil og feil, og deretter et sammendrag som teller reparerte og kompakterte filer hver for seg. Den avslutter med status 1 hvis en fil ikke kunne leses, listes eller skrives, ikke heter `r.X.Z.mca`, mappen ikke er en verden eller er låst, eller et lagringsplugin holder verdenen, og 0 ellers.

## Ny oppstart etter et krasj {#starting-again-after-a-crash}

Vanilla avslutter når den krasjer, og det som startet den, må starte den igjen. Calcite starter seg selv på nytt. Med `crash-guard=true`, som er standard på Linux og macOS, er prosessen du starter, en supervisor: Den kjører serveren som en egen prosess og starter den på nytt etter et krasj. Supervisoren beholder prosess-ID-en sin hele tiden, så PID 1 i en container, en systemd-tjeneste eller en terminal fortsetter å vente på den, og den er [holderen](#the-holder) ved hot restart.

På Windows er det ingen supervisor. Et krasj avslutter prosessen du startet, og det som startet den, må starte den igjen. Der gjør `crash-guard=true` bare at serveren starter igjen [etter en omstart](#restarts-that-stop-first).

- **Signaler** går gjennom den: SIGTERM, SIGINT og SIGHUP stopper serveren, SIGUSR2 starter den på nytt, og supervisoren avslutter med samme status som serveren stoppet med.
- **Konsollen** er serverens, som før. Supervisoren sender serverens standard error videre til sin egen og tar vare på de siste 256 KB av den.
- **`--pidFile`** får supervisorens prosess-ID, siden det er den som blir værende.
- **Fulle omstarter** fra `upgrade`, `update --plugins` og `plugin rollback` går også gjennom den: Den beholder porten, venter til den gamle serveren har avsluttet, og starter den nye. Spillerne må koble til igjen.

### Når serveren krasjer {#when-the-server-crashes}

Et krasj er når serveren avslutter uten `stop` eller et stoppsignal: en panic, en abort, en kill -9, OOM-killeren eller [hengvakten](#hangs). Supervisoren gjør da dette:

1. Den skriver en krasjrapport i vanillas format til `crash-reports/crash-<time>-server.txt` og logger `This crash report has been saved to: <path>`. Ved en panic inneholder rapporten meldingen fra panicen og Calx-stack-tracen som Javas `at`-linjer, både i unntaket og i `-- Head --`-delen. Ved et signal står det hvilket, sammen med de siste 20 linjene serveren skrev til standard error. Begge har detaljene serveren sist sendte, hvert 5. sekund: antall spillere, datapacks, feature flags og seed. En rapport som serveren skrev selv, brukes som den er: Serverens egen krasjhåndterer skriver en ved en panic eller et krasj på et signal den fanger opp ([Krasjrapporten og karantenen](#the-crash-report-and-the-quarantine)), og watchdogen skriver en for `max-tick-time`.
2. Den logger `**** Serveren krasjet (<how>). Krasjrapporten ligger i <path>`, med hvor mange krasj det nå er blitt.
3. Den starter serveren på nytt. Den nye serveren logger at den ble startet etter et krasj, og hvor rapporten ligger.

Spillerne forblir tilkoblet. Se [Spillere gjennom et krasj](#players-through-a-crash). Med `crash-keep-players=false` kobles de fra og kan logge på igjen så snart serveren er tilbake. Med `crash-messages=true` får alle som logger på de første to minuttene etter omstarten, `crash-message-back` i chatten. Hvis serveren krasjer mens den stopper, starter den ikke på nytt. Supervisoren skriver rapporten og avslutter med status 1. Det samme gjelder hvis serveren krasjer eller henger etter at noen har skrevet `stop` eller `/stop` i konsollen, men før kommandoen er kjørt. Det kan skje når et serverpanel sender `stop` mens serveren henger. Etter `stop` overvåkes serveren selv om ingen spiller. Under oppstart regnes tiden fra `stop` ble skrevet eller fra siste framgang i oppstarten, avhengig av hva som kom sist. En treg oppstart som fortsatt går framover, får dermed fullføre før serveren stopper. Ved neste oppstart gjenopprettes verdenen fra rescue-journalen som etter et vanlig krasj.

Den nye serveren legger tilbake det [rescue-journalen](#the-rescue-journal) tok vare på, før den leser verdenen, så bare en brøkdel av et sekund med spilling går tapt.

### Panics som ikke krasjer serveren {#panics-that-dont-crash-it}

Noen panics stopper bare den ene tingen de skjedde i, og serveren fortsetter. Det gjelder der koden som fikk panic, ikke kan ha endret noe annet:

| Hvor | Hva som skjer |
| --- | --- |
| Lesing av en chunk fra regionfilen | Chunkens bytes kopieres til `debug/quarantine/<dimension>/<x>.<z>.chunk` og blir liggende i regionfilen. Det genereres en ny chunk i stedet, men den lagres aldri over den gamle mens serveren kjører. Vanilla lagrer den genererte chunken over en chunk den ikke kan lese. |
| Koding av en chunk før lagring | Den lagres ikke denne gangen, men ved neste lagring |
| Generering av en chunk | Små jobber prøves én gang til. Ellers blir chunkene jobben hadde, til luft og lagres ikke, så neste oppstart genererer dem på nytt |
| Lesing av en pakke fra en spiller | Spilleren kobles fra med `Internal Exception` |
| Koding av pakker til en spiller | Tilkoblingen til spilleren lukkes |
| Tolking av en kommando | Avsenderen får «An unexpected error occurred while trying to execute that command» |
| Lysberegning for chunker | Lysberegningen for dimensjonen starter på nytt og lyser opp alle innlastede chunker på nytt. Fram til da beholder chunkene lyset de hadde. Chunker som lagres i mellomtiden, lagres uten lys og får lys igjen neste gang de lastes inn. |
| Spørre plugins om et treff eller en helbredelse under en plugins [live-kall](plugins/live-instance.md) | Treffet eller helbredelsen fortsetter som om ingen plugin var spurt |
| Å styre spilleren til en KI-agent | Spilleren forlater spillet, og agenten får beskjed. Etter 20 ganger kan ikke agenters spillere bli med før serveren starter på nytt |

Hver av dem skriver en rapport til `crash-reports/contained-<time>-<where>.txt`, eller til `debug/` for en chunk, og logger hvor den ligger. Mer enn 20 av dem på ett minutt på samme sted regnes som et krasj, eller mer enn 3 i lysberegningen. En panic noe annet sted er et krasj.

### Supervisoren holder tilkoblingene {#the-supervisor-holds-the-connections}

Med `crash-keep-players=true`, som er standard, holder supervisoren også serverens port og tilkoblingen til hver spiller. Den tar imot hver tilkobling og sender den videre til serveren over en privat, lokal socket, og sender serverens bytes tilbake. Serveren står fortsatt for kryptering og komprimering. Supervisoren leser en kopi av det hver klient sender, som er lite, så den vet hvor hver pakke slutter og hvor langt krypteringen har kommet i begge retninger. Den dekrypterer aldri det serveren sender. RCON, query-porten og administrasjonsserveren hører fortsatt til serveren selv.

Det koster lite. Med 8 spillere som gikk rundt med render distance 10, brukte supervisoren omtrent 0,12 % av en kjerne per spiller, og en ping fra serverlisten tok 13 til 17 µs lenger.

Hot restart går også gjennom supervisoren: Den gamle serveren gir den nye de lokale tilkoblingene sine, slik den tidligere ga fra seg sockets. Hvis en klient slutter å lese under en hot restart, venter det serveren sender til den, i supervisoren i stedet for i serveren. Hvis den nye prosessen ikke tar imot overleveringen, sendes spillerne tilbake gjennom supervisorens port med overføring, eller de får beskjed om å koble til igjen.

`crash-keep-players=false` lar serveren lytte på porten selv, og et krasj kobler fra alle. Innstillingen er også slått av mens serveren tar opp inndataene sine (`record-inputs`), og overalt der `crash-guard` er slått av.

### Spillere gjennom et krasj {#players-through-a-crash}

Siden supervisoren holder tilkoblingene, tar ikke et krasj med seg tilkoblingen til noen. Dette klarer ikke vanilla. Der kobler et krasj fra alle. Når serveren krasjer, gjør supervisoren dette:

1. Den ber hver spiller som er i spillet, gå tilbake til konfigurasjon, slik en server gjør for å sende nye registre. Klienten viser «Reconfiguring»-skjermen, tømmer verdenen sin og beholder chatten. Hvis serveren skriver en core dump, settes spillerne på vent så snart dumpen starter, ikke etterpå.
2. Den holder disse klientene i live med keep-alives mens den skriver rapporten og starter serveren på nytt, så lenge det tar.
3. Når den nye serveren har ticket, gir supervisoren hver spiller over til den. Den nye serveren konfigurerer dem på nytt og logger dem inn fra de lagrede dataene deres, uten meldinger om at noen kom inn eller forlot spillet.

Spillerne ser en lasteskjerm omtrent så lenge serveren bruker på å starte, og så er de tilbake i verdenen der serveren sist lagret dem. Med `crash-messages=true` ser de også `crash-message-held` over hotbaren mens de står på vent, og `crash-message-back` i chatten når de er tilbake. Målt med to spillere i en superflat-verden var de tilbake i spillet 0,8 sekunder etter en kill -9, 1,3 sekunder etter en panic og 2,2 sekunder etter en abort. Et heng tar lengre tid, fordi SIGQUIT fra hengvakten får systemet til å skrive en core dump først: 23 til 53 sekunder her, på en travel maskin, med en keep-alive hvert 10. sekund i mellomtiden.

Noen tilkoblinger kan ikke holdes, fordi klienten er midt i noe som ikke kan startes på nytt:

| Tilkobling | Hva som skjer |
| --- | --- |
| I spillet | Holdt på vent, deretter logget inn igjen |
| Logger inn eller konfigurerer, serveren har ikke svart ennå | Gis til den nye serveren som en ny tilkobling |
| Logger inn eller konfigurerer, serveren har svart | Får `crash-message-rejoin` og lukkes. Spilleren kan koble til igjen med en gang |
| Gjennom en plugin som oversetter protokollversjonen til klienten, serveren har svart | Lukkes uten melding, fordi supervisoren ikke kjenner pakkene i den versjonen. Spilleren kan koble til igjen med en gang |
| Ping fra serverlisten | Besvares med den siste statusen serveren sendte, så lenge ingen server er oppe |
| Kobler til mens ingen server er oppe | Venter på innloggingsskjermen i klienten til serveren er oppe |

Hvis serveren krasjer `crash-loop-limit` ganger og blir stående stoppet, får alle som står på vent, `crash-loop-message` og kobles fra. Står en spiller på vent gjennom 3 krasj uten å komme tilbake i spillet, slipper supervisoren taket i spilleren.

Et heng teller også som et krasj. Hengvakten dreper en server som henger, etter `crash-hang-seconds`, 25 som standard. Klientene har ikke hørt noe fra serveren på så lang tid, og de gir opp etter 30 sekunder, så hold verdien under 28. Bare en treg maskin med tunge plugins konvertert fra Paper kan trenge 60, slik at en lang lagring ikke avbrytes av omstarten, men spillere kan miste forbindelsen imens.

Hvis den nye prosessen i en hot restart dør etter at den har tatt over spillerne, holder supervisoren dem på samme måte, og den gamle serveren, som tar over igjen, konfigurerer dem på nytt og logger dem inn. Spillere som får protokollversjonen oversatt av en plugin, kobles fra her også.

### Krasjløkker {#crash-loops}

Hvis serveren krasjer `crash-loop-limit` ganger innenfor `crash-loop-minutes`, 3 ganger på 10 minutter som standard, slutter supervisoren å starte den. Den fortsetter å kjøre i stedet for å avslutte, så en container eller en tjenestebehandler ikke starter den på nytt i en løkke. Supervisoren gjør da dette:

- skriver `crash-reports/crash-loop-<time>.txt`, som lister opp rapportene.
- lytter på serverens port, der serverlisten viser `crash-loop-message` og hver innlogging avvises med den meldingen. Som standard er det «Serveren krasjet 3 ganger på 10 minutter og har stoppet. Krasjrapportene ligger i crash-reports/.» Dette kan ikke slås av, siden ingen kan koble til, men teksten kan endres.
- starter serveren på nytt ved SIGUSR2 (`kill -USR2 <pid>`, `docker kill --signal USR2 <container>`), og nullstiller tellingen.
- avslutter med status 1 ved SIGTERM, SIGINT eller SIGHUP.

### Heng {#hangs}

Hvis det er spillere i spillet og serveren ikke har kjørt en tick på `crash-hang-seconds` sekunder (standard 25), avsluttes den. Først sendes SIGQUIT slik at systemet kan lagre en core dump, deretter SIGKILL to sekunder senere, eller opptil ett minutt senere hvis systemet fortsatt skriver dumpen. Rapporten heter «Watching Server», som den fra watchdog, og serveren starter på nytt som etter et krasj. Ett sekund før SIGQUIT spør supervisoren serveren hva den holder på med, og svaret kommer med i rapporten. Hvis fristen for SIGQUIT allerede er passert når overvåkingen starter, for eksempel når noen skriver `stop` mens en tom server henger, sendes spørsmålet straks. SIGQUIT venter da inntil ett sekund på svar. Klienter gir opp etter 30 sekunder uten svar. Ved hot restart får supervisoren beskjed om at det kan ta opptil 150 sekunder, slik at en treg lagring ikke tolkes som at serveren henger. Det samme gjelder `save-all flush` og lagringen av verdenen til en plugin før den lastes ut eller det tas et øyeblikksbilde av den, men en tick som lagrer, stoppes fortsatt etter `max-tick-time`, som er 60 sekunder som standard. Uten spillere, eller med `crash-hang-seconds=0`, er det `max-tick-time` som gjelder, som i vanilla. Hvis `stop` eller `/stop` er skrevet i konsollen, avsluttes supervisoren i stedet når serveren henger, også uten spillere. Se [Når serveren krasjer](#when-the-server-crashes).

Rapporten sier hvor serveren hang, og det gjør også den som `max-tick-time` skriver:

- Etter feilen kommer kallene servertråden var i, det innerste først, hvert med fil og linje. Kall i en plugin er også med.
- «Server thread» sier hva den jobbet med, for eksempel en entitet, en kommando eller en plugin, og hvor mye prosessortid den brukte mens den ble undersøkt. Nesten ingenting betyr at den ventet.
- «Chunk generator» og «Light and entities» sier hva trådene i hver dimensjon hadde igjen å gjøre, og hva lesingen og lagringen av chunker ventet på.
- «Calcite» har versjon og bygg, minne, tråder, innstillingene som påvirker farten, avstander, endrede chunker, hvem som spilte hvor, og plugins.
- «Thread Dump» har kallene i alle trådene.

Du kan legge ut rapporten offentlig. Calcite skriver ingen spilleradresser i den, ingen stier utenfor servermappen og bare navnet på kommandoer noen har skrevet. Den har derimot navnene på spillerne og hvor de var, seedet til verdenen, som rapportene i vanilla har, og i den fra supervisoren de siste linjene serveren eller en plugin skrev til standard error. Hvis navnene på kallene ikke rekker å komme innen det sekundet, står det i stedet hvor i Calcites filer kallene til servertråden er, sammen med bygg-ID-en som trengs for å slå dem opp.

### Innstillinger ved krasj {#crash-settings}

Disse står i calcite.properties og leses når serveren starter, og på nytt før hver oppstart etter et krasj:

| Innstilling | Standard | Hva den gjør |
| --- | --- | --- |
| `crash-guard` | `true` | `false` kjører serveren i prosessen du starter, slik vanilla gjør, uten omstart etter et krasj. På Windows stopper `restart` da serveren uten å starte den igjen. Leses bare når prosessen starter |
| `crash-loop-limit` | 3 | Hvor mange krasj innenfor `crash-loop-minutes` som gjør at serveren ikke lenger startes på nytt, fra 1 til 100 |
| `crash-loop-minutes` | 10 | Antall minutter krasjene telles over, fra 1 til 1 440 |
| `crash-hang-seconds` | 25 | Hvor lenge serveren kan gå uten en tick mens spillere spiller, før den drepes og startes på nytt, fra 3 til 600. 0 slår det av |
| `crash-messages` | `false` | Forteller hver spiller som kommer inn i løpet av de 2 første minuttene etter en omstart etter krasj eller heng, at serveren startet på nytt etter et krasj |
| `crash-message-back` | `The server restarted after a crash.` | Det `crash-messages` forteller dem |
| `crash-loop-message` | `The server crashed {count} times in {minutes} minutes and has stopped. The crash reports are in crash-reports/.` | Det serverlisten og innloggingen sier mens serveren står stoppet. `{count}` og `{minutes}` fylles inn |
| `crash-keep-players` | `true` | Supervisoren holder porten og tilkoblingene til spillerne, og holder på spillerne gjennom et krasj ([se over](#players-through-a-crash)). Leses bare når prosessen starter |
| `crash-message-held` | `Back in a moment` | Med `crash-messages`: det spillerne ser over hotbaren mens de står på vent gjennom et krasj |
| `crash-message-rejoin` | `The server restarted. Join again.` | Det en spiller som fortsatt holdt på å koble til da serveren krasjet, får beskjed om. Vises alltid |

### Docker og systemd {#docker-and-systemd}

Behold `restart: unless-stopped` eller `Restart=on-failure`. Supervisoren håndterer krasj selv. Den avslutter bare når serveren stopper, med serverens status, eller med status 1 når den blir bedt om å stoppe mens den lar serveren stå stoppet. Gi `docker stop` tid til å lagre, som før: `--stop-timeout 60`.

Som Java hever Calcite grensen for åpne filer så langt systemet tillater. Er den fortsatt under 4096, står det en advarsel i loggen når serveren starter. Øk den med `LimitNOFILE=` i systemd-enheten eller med `docker run --ulimit nofile=`.

## Flere servere bak én port {#several-servers-behind-one-port}

Med en `network.toml` ved siden av kjører prosessen du starter, flere servere bak én port ([Slik virker et nettverk av servere](../../../network-design.md), på engelsk). Den holder porten og starter en supervisor for hver server, så det denne siden sier, gjelder hver av dem for seg. Dette er annerledes:

- **SIGUSR2** til prosessen du startet, gjør det samme som `restart` i konsollen dens: Alle servere som kjører, starter på nytt etter tur. Signalet starter også servere som avsluttet av seg selv, for eksempel en som krasjet for ofte. En du har stoppet, forblir stoppet, og en som sover, sover videre. SIGUSR1 gjør ingenting.
- **SIGTERM, SIGINT og SIGHUP** stopper alle serverne. Prosessen avslutter når de har stoppet.
- **En server som krasjer for ofte,** avslutter, og de andre fortsetter. `start SERVER`, `restart` eller SIGUSR2 starter den igjen. Er det `entry`-serveren, får de som kobler til i mellomtiden, beskjed om at serveren er stengt.
- **En server som må [stoppe først](#restarts-that-stop-first)** for å starte på nytt, startes igjen av supervisoren sin. Spillerne på den går til `entry`-serveren. Er det `entry`-serveren selv, får de beskjed om å koble til igjen, og de som kobler til i mellomtiden, venter til den er oppe.
- **`update`** installerer det nye bygget for alle serverne, siden de deler ett program. Skrevet i nettverkets konsoll går det til inngangen, eller til den første serveren som er oppe hvis inngangen ikke er det. Skrevet til en server eller i spillet går det til den. Den serveren starter på nytt først, og når den kjører det nye bygget, starter de andre også på nytt, etter tur. Hvis det nye bygget ikke starter, blir de på det de har. Prosessen du startet, som holder porten, går over til det nye bygget til slutt. Den er fortsatt samme prosess, og ingen blir koblet fra. Hvis det nye bygget ikke kan ta over fra den, står det i loggen, og den blir på det gamle til du stopper nettverket og starter det igjen.
- **`upgrade`** bytter også programmet for alle serverne, men kontrollerer pluginene og sikkerhetskopierer verdenen bare til serveren du skrev det til. Ta sikkerhetskopi av de andre først. Stopp deretter nettverket og start det igjen, så alle går over til den nye Minecraft-versjonen.
- **`auto-update=apply`** avvises i et nettverk, siden én server ville bytte programmet til de andre.
- **Loggen.** Det nettverket selv melder, for eksempel et krasj eller en omstart, står i `logs/latest.log` ved siden av `network.toml`. Hver server har sin egen logg i mappen sin.
- **Avslutningsstatusen** er 0 etter en stopp. Avsluttet serverne av seg selv, er den statusen til den siste som gjorde det, og kunne ingen startes, er den 1.

## La en lagringsplugin ha verdenen {#keeping-the-world-in-a-storage-plugin}

Chunker, entiteter og interessepunkter ligger i regionfilene fra vanilla, med mindre en lagringsplugin har dem. Legg pluginen i `plugins/` og gi den `providers` og `dynamic_worlds` i `plugins/capabilities.toml`. Start så en ny verden med den, eller flytt den du har.

| Innstilling (calcite.properties) | Standard | Hva den gjør |
| --- | --- | --- |
| `world-storage` | `anvil` | Hva som lagrer en verden som lages ved denne oppstarten: `anvil` for regionfilene fra vanilla, eller ID-en til en lagringsplugin. En verden som finnes fra før, blir der den er, og serveren advarer hvis det er et annet sted |

For å flytte en verden stopper du serveren, tar en sikkerhetskopi og starter den én gang med `--convert-storage <plugin ID>`. `--convert-storage anvil` flytter den tilbake. Serveren kopierer alle postene, leser alle på nytt og sammenligner dem, og først da bruker den de nye. Stopper den før det, er verdenen som den var, og neste oppstart med flagget begynner på nytt. Loggen sier hvor langt den er kommet og hva resultatet ble.

- Du trenger plass til verdenen to ganger. De gamle filene blir liggende i mappen `storage/` i hver dimensjon, de fra Anvil i `storage/anvil/`. Slett dem når du er fornøyd med verdenen.
- Verdener som plugins har laget, blir der de er.
- Denne versjonen må ha åpnet verdenen før, og `rescue-journal` må fortsatt være på.
- Loggen viser hvilke skadede oppføringer serveren hopper over, og hvor mange det er. Konverteringen stopper hvis lesingen mislykkes eller en regionfil ikke kan åpnes.
- Mens en plugin har verdenen, er en omstart alltid full: Spillerne kobles fra, og pluginen må være der for at serveren skal starte. Vanilla og verktøy som leser regionfiler, ser ikke chunkene før du flytter dem tilbake.
- Før du går tilbake til en eldre Calcite, stopper du serveren på vanlig måte og sjekker at loggen ikke sier at det fortsatt er lagringer i redningsjournalen. Hvis det er det, kan en versjon før 1.2 stoppe under oppstart og melde `truncated section value`. Da er ingenting skadet. Behold mappen `rescue/` og start den nyere versjonen igjen.

## Dvale {#deep-sleep}

Med `deep-sleep=true` i `calcite.properties` slår serveren seg av når ingen er pålogget, og starter igjen når noen logger på. Det er av som standard. Det er laget for maskiner som kjører mange servere: I en ny verden brukte en server som bare sto på pause (`pause-when-empty-seconds`), 120 MB minne, mens en i dvale på Linux brukte under 0,1 MB. På Linux bruker en server i dvale ingen prosessortid før noen kobler til. Hvis `execveat` ikke er tilgjengelig, prøver Calcite å starte på nytt via `/proc/self/exe`. På macOS, eller hvis systemet hindrer omstart eller bruk av `memfd_create`, blir hele supervisoren værende i minnet, og det tar omtrent 11 MB på Linux.

Når ingen har vært pålogget på `deep-sleep-after-seconds` sekunder, lagrer serveren og stopper, akkurat som med `stop`. [Supervisoren](#when-the-server-crashes) kjører videre med samme prosess-ID, så et hostingpanel eller en container ser fortsatt serveren som i gang. Mens serveren er i dvale, gjør supervisoren dette:

- svarer serverlisten med den siste statusen fra serveren, så den vises som online uten spillere
- starter serveren når en spiller logger på. Spilleren venter på innloggingsskjermen til den er oppe: under ett sekund i en liten flat verden, og like lenge som serveren vanligvis bruker på å starte i en større
- starter serveren når noe skrives i konsollen, som så blir kjørt, og ved SIGUSR2
- avslutter med status 0 ved SIGTERM, SIGINT eller SIGHUP

Å se serveren i serverlisten vekker den ikke, og det gjør heller ikke en helsesjekk som bare kobler til. Alle innlogginger vekker den, også fra en bot eller en spiller som ikke står på hvitelisten.

Før du slår det på:

- **Verdenen står stille.** Ingenting vokser eller beveger seg, akkurat som når serveren står på pause.
- **Plugins stopper også.** De lastes ut når serveren går i dvale, og lastes inn igjen når den våkner. I mellomtiden gjør de ingenting, og serveren ser ikke etter oppdateringer. Hvis en plugin endrer det serverlisten viser, vises det siste svaret den ga mens ingen var pålogget.
- **RCON, query, administrasjonsserveren og `agent-tools` må være av**, for ingenting ville svart dem. Er en av dem på, holder serveren seg våken og sier fra i loggen. Det gjør den også når en plugin har en åpen TCP-port, til et nettkart eller til stemmer.
- **Ingen plugin kan ha [nettsider](plugins/web-pages.md)**, for ingenting ville svart for dem. Så lenge en plugin har det, holder serveren seg våken og sier fra i loggen. `plugin-web=false` slår dem av.
- **Supervisoren må holde tilkoblingene**: Linux eller macOS, med `crash-guard` og `crash-keep-players` på og `record-inputs` av. Ellers holder serveren seg våken og sier fra i loggen.
- En kommando som skrives mens serveren lagrer for å gå i dvale, går tapt. Det gjør ikke `stop`.
- Serveren går ikke i dvale mens den ser etter eller laster ned en oppdatering. Hvis den fortsatt holder på å stoppe 10 minutter etter at den begynte, avslutter supervisoren den og starter den på nytt, som etter et [krasj](#when-the-server-crashes). `crash-hang-seconds=0` slår av den grensen.

Begge innstillingene står i calcite.properties og leses når serveren starter:

| Innstilling | Standard | Hva den gjør |
| --- | --- | --- |
| `deep-sleep` | `false` | `true` slår av serveren når ingen er pålogget, og starter den igjen når noen logger på |
| `deep-sleep-after-seconds` | 60 | Hvor mange sekunder ingen skal ha vært pålogget før serveren går i dvale, minst 1 |
