---
title: Konsollen
description: Konsollstiler, dashboard, kommandoer og loggfiler.
---

# Konsollen

Konsollen i Calcite virker som i vanilla, så hostingpaneler og wrappere som leser linjene fra vanilla, leser også Calcites. I en terminal kan den i stedet se ut som Calcite.

## To stiler {#two-styles}

`console-style` i `calcite.properties` velger én av dem:

- **`auto`**, standard: Calcites eget utseende i en terminal, og nøyaktig de samme linjene som vanilla i en fil, i en pipe eller under et hostingpanel (som Pterodactyl eller Pelican, som oppdages via `P_SERVER_UUID`). Hostingpaneler og wrappere som Pterodactyl, Pelican, AMP og Crafty leser linjer som `Done (...)! For help`.
- **`calcite`** eller **`vanilla`**: alltid den stilen.

`logs/latest.log` har alltid linjene fra vanilla.

`Done (...)! For help` kommer når spillere kan bli med. Med plugins er det etter at de har gjort seg klare. Tiden i linjen regnes fra `Preparing level`, så den tar med pluginene.

Calcites utseende starter med kortet når serveren er klar, i stedet for linjene fra vanilla fra `Starting minecraft server version` til `Done`. Etter det består hver linje av klokkeslettet, et tegn for hva som skjedde, og teksten: `→` når en spiller kommer inn, `←` når en går eller blir avvist, `▲` for en advarsel og `×` for en feil. Linjer som ikke forteller den som drifter serveren noe nytt, som `Loading properties`, vises ikke. `NO_COLOR` slår av fargene og beholder oppsettet.

## Dashboardet {#the-dashboard}

`console-dashboard=bottom` eller `top` fester en statuslinje til den kanten av terminalen. Den tegnes på nytt én gang i sekundet mens loggen ruller forbi:

```text
            ›  stop
    calcite    20.0 TPS · 1.4 MSPT · 3.2% CPU · 214 MB / 16 GB RAM · 1/20 spillere · 441 chunker · oppe 12m 4s
```

- **TPS** er tick i sekundet over de siste 100 tickene, og **MSPT** er hvor mange millisekunder de tok i snitt. TPS blir gul under 19,5 og rød under 15. MSPT blir gul over 40 og rød over 50.
- **CPU** er prosessens andel av alle prosessorene det siste sekundet, og **RAM** er hvor mye den bruker av det den har lov til: minnet i maskinen, eller grensen for en container.
- Antall **spillere**, antall **chunker** innenfor synsvidden deres og hvor lenge serveren har vært **oppe**.
- Har du aktive plugins, vises også antallet og hvor mange millisekunder de bruker per tick. Tiden blir gul fra 20 og rød fra 40. Mens `pregen` kjører, ser du hvor langt den har kommet, og hvor mange chunker den genererer i sekundet.

CPU blir gul fra 80 % og rød fra 95 %, og RAM blir gul fra 80 % og rød fra 90 % av det den har lov til å bruke. I en terminal som er for smal for én linje, går statuslinjen over to.

Kommandoer skrives ved siden av statuslinjen, etter `›`, med de samme tastene som i et skall: piltaster, Home og End, Ctrl+venstre og Ctrl+høyre for å hoppe ett ord om gangen, opp og ned for kommandoer du har skrevet før, og Ctrl+A, E, U, K og W. Ctrl+C stopper serveren, og trykker du en gang til, avsluttes den med en gang.

Statuslinjen tegnes bare i en terminal som oppgir størrelsen sin og tar imot rå inndata, aldri i en fil, en pipe eller et hostingpanel. Der får du den vanlige loggen.

## Kommandoer {#commands}

Konsollen tar imot det samme som en vanilla-konsoll, mellom tickene, så `stop` fra et hostingpanel virker. Alle kommandoer som en dedikert vanilla-server har, kjører. De leses fra vanillas eget kommandotre, med de samme argumentene, feilmeldingene, tilbakemeldingene og resultatene som i vanilla, både for konsollen og for spillere etter tillatelsesnivået deres. Det konsollen ikke kjenner, får samme svar som i vanilla.

Her skiller Calcite seg fra vanilla:

- **`locate`** finner nærmeste struktur, biom eller interessepunkt hvor som helst, og i dimensjonen der det finnes, mens vanillas versjon stopper ved det første den kommer til ([locate structure](../../../../../rig/differences/locate-nearest.md), [locate biome](../../../../../rig/differences/locate-biome-nearest.md), [locate poi](../../../../../rig/differences/locate-poi-anywhere.md)). Et langt søk svarer når det er ferdig, uten å holde igjen ticken.
- **`jfr`** gir samme feil som på en JVM uten Flight Recorder, siden Calcite ikke er en JVM ([jfr](../../../../../rig/differences/no-flight-recorder.md)). `perf` og `debug` tar opp det Calcite kan.
- **`test`** kjører funksjonstester og blokkbaserte tester, de to typene vanilla har. En test av en annen type består ikke, og merkes som en test Calcite ikke kjører ennå.
- **`version`** avslutter med en linje om Calcite: hvilken utgivelse det er eller at det er en utviklerversjon, commiten og plattformen.

Calcites egne kommandoer kommer etter vanillas. `gmc` og de andre kortformene, `flyspeed`, `dimension`, `language`, `tps`, `mspt` og `health` krever tillatelsesnivå 2, `profile` nivå 3, og `diag`, `pregen`, `restart`, `update`, `upgrade`, `quarantine`, `agents`, `moment` og `plugin` nivå 4:

| Kommando | Hva den gjør |
| --- | --- |
| `gmc`, `gms`, `gma`, `gmsp` `[<player>]` | Kortform for `gamemode creative`, `survival`, `adventure` og `spectator` |
| `tps` | TPS akkurat nå (5 s, 10 s, 1 min, 5 min og 15 min), MSPT over 10 s, CPU og RAM |
| `mspt` | Persentiler for tick-tid (snitt, p50, p95, p99 og maks) over 10 s, 1 min og 5 min, pluss tick-fasene som tar mest tid |
| `health` | Øyeblikksbilde av helsen til serveren: TPS, MSPT, CPU, RAM, antall per dimensjon, arbeidskøer og lag spikes |
| `profile ...` | Innebygd profiler: `start`, `stop`, `status`, `cancel`, `spikes`, `entities`, `chunks`, `plugins`, `xray`, `monitor` ([Profilering av lag på serveren](profiling.md)) |
| `diag [full]` | Skriver én fil med det som trengs for å undersøke et problem: versjonen, maskinen, innstillingene, tickene, de siste krasjrapportene, slutten av loggen og en profilering ([En fil å gi videre](profiling.md#a-file-to-hand-over)) |
| `pregen ...` | Genererer et område på forhånd ([Slik forhåndsgenererer du chunker](../pregen.md)) |
| `restart`, `restart transfer`, `restart into <path>` | Starter serveren på nytt og holder spillerne tilkoblet der det går. `restart into` kan bare brukes fra konsollen, og fra RCON med `restart-into-from-rcon=true` ([Hot restart](../hosting.md#hot-restarts)) |
| `update [check\|rollback\|<tag>] [--plugins] [--force]` | Installerer den nyeste versjonen for samme Minecraft-versjon, sier om det finnes en, eller går tilbake til den forrige versjonen ([Oppdateringer og oppgraderinger](configuration.md#updates-and-upgrades)) |
| `update channel [release\|nightly]` | Sier om serveren følger nightlyer eller stabile utgivelser, eller bytter |
| `upgrade [check\|<version>] [--no-backup] [--no-plugins] [--force]` | Går over til en nyere Minecraft-versjon, eller lister opp de nyere versjonene ([Oppdateringer og oppgraderinger](configuration.md#updates-and-upgrades)) |
| `quarantine list`, `quarantine release <id>` | Lister opp det som krasjet serveren og holdes utenfor verdenen, eller slipper én ting inn igjen ([Karantene](../hosting.md#the-crash-report-and-the-quarantine)) |
| `agents [list]`, `agents add <name> <level>`, `agents remove <name>` | Lister opp KI-agentene som kan bruke serveren, gir en av dem en nøkkel eller tar den tilbake ([KI-agenter](configuration.md#ai-agents)) |
| `moment [list]`, `moment save <name>`, `moment back <name> [run]`, `moment delete <name>` | Lister opp de lagrede øyeblikkene av serveren, lagrer et, går tilbake til et eller sletter et ([Øyeblikk](configuration.md#moments)) |
| `plugin ...` | Finner, installerer, oppdaterer, fjerner og laster inn plugins på nytt ([Installere plugins](installing-plugins.md)) |
| `flyspeed [<speed>]` | Flyhastigheten til en spiller som et multiplum av vanillas, opptil 1 000, for testing. Mens spilleren flyr, øker grensen for hvor langt et steg kan gå før det regnes som for raskt, så rask flyging ikke blir sendt tilbake |
| `dimension <dimension> [<player>]` | Tar en spiller til en annen dimensjon, for testing |
| `language [auto\|en\|zh\|ja\|es\|pt\|nb\|sv\|de\|pl]` | Viser eller bytter språket for Calcite-kommandoer, meldinger i spillet og (fra konsollen) Calcites konsollgrensesnitt og serverlogger |

En plugin laget for Paper kan ta navnet til en av disse, som `/health`, slik den ville gjort der. Loggen sier fra én gang når den starter. Calcites egen heter da `/calcite:health`. Det navnet virker alltid, så bruk det i skript.

## I chatten {#in-chat}

Når en spiller kjører en av Calcites kommandoer, står svaret ved siden av en farget kant, så det er lett å se hvor det begynner og slutter. Fargen sier hvordan det gikk:

| Kant | Betydning | Eksempel |
| --- | --- | --- |
| Blå | Et svar, en innstilling du endret, eller noe som har begynt | `tps`, `flyspeed` eller en side i pluginbutikken |
| Grønn | Det er gjort, eller det var ingenting igjen å gjøre | En sikkerhetskopi er lagret, eller du har allerede den nyeste versjonen |
| Gul | Den venter på deg, eller det gikk annerledes enn du ba om | En ny versjon eller en plugin som venter på en omstart |
| Rød | Det ble ikke gjort, og hvorfor | En nedlasting som feilet |

Mens serveren sjekker eller laster ned noe, står det over hotbaren. Når den begynner å laste ned en ny versjon eller ta en sikkerhetskopi, står det i chatten også. Hold pekeren over navnet på en plugin eller en forkortet tekst for å se resten, og klikk på ordene i klammer, som `[Installer]`, for å gå videre. Konsollen, RCON og kommandoblokker får de samme svarene som ren tekst.

## Logger {#logs}

Hver linje går til konsollen og til `logs/latest.log`, i Mojangs format, `[12:04:31] [Server thread/INFO]: ...`. Filen roteres slik som i vanilla: ved oppstart og ved første linje hver dag, til `logs/<day>-<N>.log.gz`, høyst sju per dag. Filen skrives, roteres og komprimeres utenfor servertråden, så en treg disk holder aldri igjen en tick.
