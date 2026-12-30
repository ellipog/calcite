---
title: Konsolen
description: Konsolens stilar, panelen, kommandon och loggfiler.
---

# Konsolen

Calcites konsol fungerar som vanillas, så hostingpaneler och wrappers som läser vanillas rader läser Calcites också. I en terminal kan den se ut som Calcite i stället.

## Två stilar {#two-styles}

`console-style` i `calcite.properties` väljer en:

- **`auto`**, standardvärdet: Calcites eget utseende i en terminal, och vanillas exakta rader i en fil, i en pipe eller under en hostingpanel (som Pterodactyl eller Pelican, som känns igen via `P_SERVER_UUID`). Hostingpaneler och wrappers som Pterodactyl, Pelican, AMP och Crafty läser rader som `Done (...)! For help`.
- **`calcite`** eller **`vanilla`**: alltid den.

`logs/latest.log` har alltid vanillas rader.

`Done (...)! For help` kommer när spelare kan ansluta. Med plugins är det efter att de har gjort sig klara. Tiden på raden räknas från `Preparing level`, så den tar med pluginerna.

Calcites utseende börjar med kortet när servern är redo, i stället för vanillas rader från `Starting minecraft server version` till `Done`. Efter det är varje rad tiden, ett tecken för vad som hände och orden: `→` för en spelare som kommer in, `←` för en som går eller avvisas, `▲` för en varning och `×` för ett fel. Rader som inte säger den som kör servern något nytt, som `Loading properties`, visas inte. `NO_COLOR` stänger av färgerna och behåller layouten.

## Panelen {#the-dashboard}

`console-dashboard=bottom` eller `top` fäster en rad vid den kanten av terminalen, som ritas om en gång i sekunden medan loggen rullar förbi:

```text
            ›  stop
    calcite    20.0 TPS · 1.4 MSPT · 3.2% CPU · 214 MB / 16 GB RAM · 1/20 players · 441 chunks · up 12m 4s
```

- **TPS** är tick per sekund under de senaste 100 tickarna, och **MSPT** hur många millisekunder de tog i snitt. TPS blir bärnstensgul under 19,5 och röd under 15, MSPT bärnstensgul över 40 och röd över 50.
- **CPU** är processens andel av alla processorer under den senaste sekunden, och **RAM** hur mycket den håller av vad den får: datorns minne, eller en containers gräns.
- **Spelare**, **chunkarna** i deras synfält, och hur länge servern har varit **igång**.
- Med pluginer aktiverade: hur många de är och hur många millisekunder de tar per tick, bärnstensgult från 20 och rött från 40. Medan `pregen` körs: hur mycket som är klart och hur många chunkar per sekund det blir.

CPU blir bärnstensgul från 80 % och röd från 95 %, och RAM från 80 % och 90 % av vad servern får använda. I en terminal som är för smal för en enda rad tar panelen två.

Kommandon skrivs bredvid raden, efter `›`, med ett skals tangenter: piltangenterna, Home och End, Ctrl+vänster och höger ord för ord, upp och ned för tidigare kommandon, och Ctrl+A, E, U, K och W som i ett skal. Ctrl+C stoppar servern, och en andra gång avslutar den direkt.

Raden ritas bara i en terminal som anger sin storlek och tar emot rå indata, aldrig i en fil, en pipe eller en hostingpanel, som får den vanliga loggen.

## Kommandon {#commands}

Konsolen tar emot det som en vanilla-konsol gör, mellan tickarna, så en hostingpanels `stop` fungerar. Varje kommando som en dedikerad vanilla-server har fungerar, läst från vanillas eget kommandoträd, med vanillas argument, fel, återkoppling och resultat, för konsolen och för spelare efter deras behörighetsnivå. Det den inte känner till får vanillas svar.

Där Calcite skiljer sig:

- **`locate`** hittar närmaste struktur, biom eller intressepunkt var som helst, och i den dimension där den finns, medan vanillas stannar vid den första den hittar ([locate structure](../../../../../rig/differences/locate-nearest.md), [locate biome](../../../../../rig/differences/locate-biome-nearest.md), [locate poi](../../../../../rig/differences/locate-poi-anywhere.md)). En lång sökning svarar när den är klar utan att hålla upp ticken.
- **`jfr`** misslyckas som på en JVM utan Flight Recorder, eftersom Calcite inte är en JVM ([jfr](../../../../../rig/differences/no-flight-recorder.md)). `perf` och `debug` spelar in det Calcite kan.
- **`test`** kör funktionstester och blockbaserade tester, vanillas två sorter. Ett test av någon annan sort misslyckas som ett som Calcite inte kör ännu.
- **`version`** avslutas med en rad om Calcite: vilken utgåva det är eller att det är en utvecklarversion, dess commit och plattformen.

Calcites egna kommandon kommer efter vanillas. `gmc` och liknande, `flyspeed`, `dimension`, `language`, `tps`, `mspt` och `health` kräver behörighetsnivå 2, `profile` nivå 3, och `diag`, `pregen`, `restart`, `update`, `upgrade`, `quarantine`, `agents`, `moment` och `plugin` nivå 4:

| Kommando | Vad det gör |
| --- | --- |
| `gmc`, `gms`, `gma`, `gmsp` `[<player>]` | Kort för `gamemode creative`, `survival`, `adventure` och `spectator` |
| `tps` | Aktuell TPS (5 s, 10 s, 1 min, 5 min, 15 min), MSPT för 10 s, CPU och RAM |
| `mspt` | Percentiler för ticktid (snitt, p50, p95, p99, max) över 10 s, 1 min och 5 min, plus de tyngsta tickfaserna |
| `health` | Ögonblicksbild av serverns hälsa: TPS, MSPT, CPU, RAM, antal per dimension, arbetarköer och toppar |
| `profile ...` | Inbyggd profilerare: `start`, `stop`, `status`, `cancel`, `spikes`, `entities`, `chunks`, `plugins`, `xray`, `monitor` ([Profilering av lagg på servern](profiling.md)) |
| `diag [full]` | Skriver en enda fil med det som behövs för att undersöka ett problem: versionen, maskinen, inställningarna, tickarna, de senaste kraschrapporterna, slutet av loggen och en profil ([En fil att lämna över](profiling.md#a-file-to-hand-over)) |
| `pregen ...` | Genererar ett område i förväg ([Så förgenererar du chunkar](../pregen.md)) |
| `restart`, `restart transfer`, `restart into <path>` | Startar om servern, och spelarna förblir anslutna där det går. Bara konsolen kan använda `restart into`, och RCON med `restart-into-from-rcon=true` ([Hot restart](../hosting.md#hot-restarts)) |
| `update [check\|rollback\|<tag>] [--plugins] [--force]` | Installerar den senaste versionen för samma Minecraft-version, säger om det finns en, eller går tillbaka till versionen före ([Uppdateringar och uppgraderingar](configuration.md#updates-and-upgrades)) |
| `update channel [release\|nightly]` | Säger om servern följer nightlyer eller stabila versioner, eller byter |
| `upgrade [check\|<version>] [--no-backup] [--no-plugins] [--force]` | Går över till en nyare Minecraft-version, eller listar de nyare ([Uppdateringar och uppgraderingar](configuration.md#updates-and-upgrades)) |
| `quarantine list`, `quarantine release <id>` | Listar det som kraschade servern och hålls borta från världen, eller släpper tillbaka en sak ([Karantän](../hosting.md#the-crash-report-and-the-quarantine)) |
| `agents [list]`, `agents add <name> <level>`, `agents remove <name>` | Listar AI-agenterna som kan använda servern, ger en av dem en nyckel eller tar tillbaka den ([AI-agenter](configuration.md#ai-agents)) |
| `moment [list]`, `moment save <name>`, `moment back <name> [run]`, `moment delete <name>` | Listar de sparade ögonblicken av servern, sparar ett, går tillbaka till ett eller tar bort ett ([Ögonblick](configuration.md#moments)) |
| `plugin ...` | Hittar, installerar, uppdaterar, tar bort och läser in pluginer på nytt ([Installera pluginer](installing-plugins.md)) |
| `flyspeed [<speed>]` | En spelares flyghastighet som en multipel av vanillas, upp till 1 000, för tester. Medan spelaren flyger växer hur långt en förflyttning får gå innan den är för snabb, så att en snabb flygtur inte skickas tillbaka |
| `dimension <dimension> [<player>]` | Tar en spelare till en annan dimension, för tester |
| `language [auto\|en\|zh\|ja\|es\|pt\|nb\|sv\|de\|pl]` | Visar eller byter språk för Calcites kommandon, meddelanden i spelet och (från konsolen) Calcites konsolgränssnitt och serverloggar |

En plugin gjord för Paper kan ta namnet på en av dem, som `/health`, precis som där. Loggen säger till en gång när den startar. Calcites egen heter då `/calcite:health`. Det namnet fungerar alltid, så använd det i skript.

## I chatten {#in-chat}

När en spelare kör ett av Calcites kommandon står svaret bredvid en färgad kant, så det är lätt att se var det börjar och slutar. Färgen säger hur det gick:

| Kant | Betydelse | Exempel |
| --- | --- | --- |
| Blå | Ett svar, en inställning du ändrade eller något som har börjat | `tps`, `flyspeed` eller en sida i pluginbutiken |
| Grön | Det är klart, eller så fanns det inget kvar att göra | En säkerhetskopia är sparad, eller så har du redan den senaste versionen |
| Gul | Det väntar på dig, eller så gick det på ett annat sätt än du bad om | En ny version eller en plugin som väntar på en omstart |
| Röd | Det blev inte gjort, och varför | En nedladdning som misslyckades |

Medan servern kontrollerar eller laddar ner något står det ovanför snabbfältet. När den börjar ladda ner en ny version eller göra en säkerhetskopia står det i chatten också. Håll pekaren över namnet på en plugin eller en förkortad text för att se resten, och klicka på orden inom hakparentes, till exempel `[Installera]`, för att gå vidare. Konsolen, RCON och kommandoblock får samma svar som vanlig text.

## Loggar {#logs}

Varje rad går till konsolen och till `logs/latest.log`, i Mojangs mönster, `[12:04:31] [Server thread/INFO]: ...`, och filen roteras som vanillas: vid starten och vid första raden varje dag, till `logs/<day>-<N>.log.gz`, högst sju per dag. Filen skrivs, roteras och komprimeras utanför servertråden, så en långsam disk håller aldrig upp en tick.
