---
title: Flera servrar på en port
description: Kör en lobby och andra Minecraft-servrar från en enda Calcite med network.toml. Profiler, servrar som stoppas när de är tomma, en servermeny, konsolen och det som kan gå fel.
---

# Flera servrar på en port

En enda Calcite kan köra flera servrar bakom en port, till exempel en lobby och en överlevnadsvärld. Du listar dem i en fil, `network.toml`, och ett kommando startar allihop. Spelarna går från den ena till den andra utan att koppla från, och de behöver varken moddar eller proxy.

Det fungerar på Linux och macOS.

## Skapa ett nätverk {#make-a-network}

1. Lägg programmet `calcite` i en ny, tom mapp.
2. Skapa en fil bredvid det med namnet `network.toml`:

   ```toml
   entry = "lobby"

   [servers.lobby]
   [servers.survival]
   ```

3. Starta det med `./calcite nogui`. Första gången stoppas det och ber dig godkänna Minecrafts EULA: läs den, sätt `eula=true` i `eula.txt` och starta igen.
4. Anslut till datorns adress. Du är på `lobby`. Skriv `/server survival`, eller tryck på Esc och välj **Servrar**.

Varje server får en egen mapp, med sin värld, sina spelare och sina inställningar:

```text
calcite
eula.txt
network.toml
servers/
  lobby/
  survival/
```

Har du redan en server flyttar du dess filer till `servers/survival/`, eller vad du nu kallar den.

## Så fungerar filen {#how-the-file-works}

| Del | Vad den är till för |
| --- | --- |
| Början av filen | Själva nätverket: porten, vilken server som tar emot nya spelare, vad serverlistan visar |
| `[menu]` | Hur servermenyn, som spelarna öppnar från Esc, ser ut |
| `[defaults]` | Inställningar för alla servrar |
| `[profiles.NAME]` | Inställningar för de servrar som ber om dem. Du väljer namnet, och hur många servrar som helst kan använda samma profil |
| `[servers.ID]` | En server. Id:t är namnet på dess mapp och det som spelarna skriver efter `/server` |

En inställning i en server går före den i profilen, och en i profilen går före `[defaults]`. Varje inställning avgörs för sig, så en server kan ändra en av profilens inställningar och behålla resten.

Ett id har 1 till 32 tecken bland `a-z`, `0-9`, `_` och `-`, och får inte vara `network`.

## Ett exempel {#an-example}

```toml
entry = "lobby"
motd = "Vårt nätverk"
icon = "icon.png"

[menu]
icon = "compass"
button = "Byt server"
title = "Vart vill du?"

[defaults]
view-distance = 10

[profiles.hub]
idle = true
tick-rate = 10
gamemode = "adventure"
difficulty = "peaceful"
menu-icon = "nether_star"
rules = { pvp = false, fall_damage = false }

[servers.lobby]
name = "Lobby"
profile = "hub"

[servers.lobby2]
name = "Lobby 2"
profile = "hub"
max-players = 50
menu = false

[servers.survival]
name = "Överlevnad"
difficulty = "hard"
menu-icon = "iron_sword"
rules = { keep_inventory = true }
deep-sleep = true
deep-sleep-after-seconds = 300
```

## Nätverkets inställningar {#the-networks-settings}

De står överst i filen, före den första raden inom `[hakparenteser]`.

| Inställning | Vad den gör |
| --- | --- |
| `entry` | Servern som tar emot nya spelare och dem som skickas bort från en annan. Den måste du ange |
| `port` | Porten som spelarna ansluter till. 25565 som standard |
| `ip` | Adressen som nätverket lyssnar på. Alla adresser som standard |
| `online-mode` | Kontrollerar spelarnas konton hos Mojang, för alla servrar. På som standard |
| `motd` | Texten i serverlistan. `entry`-serverns egen `motd` som standard |
| `icon` | Bilden i serverlistan, en PNG på 64 × 64 pixlar, angiven med sökvägen från `network.toml`. `entry`-serverns egen `server-icon.png` som standard |

## En servers inställningar {#a-servers-settings}

De här kan stå i `[defaults]`, i en profil och i en server:

| Inställning | Vad den gör |
| --- | --- |
| Alla i `server.properties` | Till exempel `gamemode`, `difficulty`, `max-players` eller `level-seed`, med samma namn. Se [listan](configuration.md#serverproperties) |
| Alla i `calcite.properties` | Till exempel `heartbeat` eller `hide-ores`, med samma namn. Se [filen](configuration.md#calciteproperties) |
| `rules` | Spelregler, till exempel `rules = { keep_inventory = true, random_tick_speed = 3 }` |
| `idle` | `true` stannar världen, som `/tick freeze` gör: inget växer, och mobbar, tid och väder står still. Spelarna kan fortfarande röra sig, chatta och använda kommandon |
| `tick-rate` | Hur många tick per sekund servern kör, från 1 till 10 000. 20 som standard |
| `menu` | `false` utelämnar servern ur menyn. Med `/server` kommer man fortfarande dit |
| `menu-icon` | [Ikonen](#icons) framför serverns namn i menyn. Ingen som standard |

De här kan bara stå i en enskild server:

| Inställning | Vad den gör |
| --- | --- |
| `name` | Namnet som spelarna ser. Id:t som standard |
| `profile` | Profilen som servern använder |

`server-port`, `server-ip` och `online-mode` hör till nätverket, så en server kan inte ha egna. Den kan inte heller ha `velocity-forwarding`, `velocity-secret`, `crash-guard`, `crash-keep-players` eller `record-inputs`.

## Menyn {#the-menu}

Spelarna öppnar den från Esc. Den har en knapp för varje server utom den de är på. De här inställningarna står under `[menu]`, och du kan utelämna vilka du vill:

| Inställning | Vad den gör |
| --- | --- |
| `button` | Texten på knappen i Esc-menyn |
| `title` | Texten överst i menyn |
| `icon` | [Ikonen](#icons) framför båda texterna |

Utan `button` eller `title` ser spelarna **Servrar** på sitt eget språk. En text som du skriver själv är densamma för alla.

Har Esc-menyn fler knappar av den här sorten, från ett datapaket eller från `bug-report-link`, visar spelet en enda knapp som öppnar en lista med allihop.

### Ikoner {#icons}

En ikon är lika hög som texten bredvid. Den är en av spelets egna bilder, så spelarna laddar inte ner något. Både `icon` under `[menu]` och `menu-icon` tar emot det här:

| Du skriver | Spelarna ser |
| --- | --- |
| `"iron_sword"` | Ett föremål, med namnet det har i kommandon som `/give` |
| `"block/grass_block_side"` | En sida av ett block, med namnet på dess bild |
| `"player:Notch"` | En spelares huvud |
| `""` | Ingen ikon, för en server vars profil har en |

- **De flesta block har ingen platt bild**, bara 3D-bilden i inventariet. Calcite säger till om det när den startar, och du kan använda en av blockets sidor i stället.
- **Namn efter `block/` eller `item/` kontrolleras inte**, eftersom bara spelet har bilderna. Ser du en lila och svart ruta är namnet fel.

`icon` överst i filen är något annat: din egen bild i serverlistan.

## Vanliga upplägg {#common-setups}

### En lobby som kräver lite {#a-lobby-that-costs-little}

`idle` stannar världen, och lägre `tick-rate` och `simulation-distance` ger servern mindre att göra:

```toml
[profiles.hub]
idle = true
tick-rate = 10
view-distance = 6
simulation-distance = 3
gamemode = "adventure"
spawn-protection = 0

[servers.lobby]
profile = "hub"
```

### Servrar som stoppas när de är tomma {#servers-that-stop-while-empty}

Med `deep-sleep` sparar en server som har stått tom ett tag, stoppas och lämnar tillbaka sitt minne:

```toml
[servers.survival]
deep-sleep = true
deep-sleep-after-seconds = 300
```

Den startar igen när någon ska dit. De får veta att den startar och spelar vidare där de är tills den är redo. `entry`-servern startar alltid tillsammans med nätverket. RCON, query och hanteringsservern håller en server vaken. Se [Viloläge](../hosting.md#deep-sleep).

### Din egen värld {#your-own-world}

Stoppa nätverket och lägg världen i `servers/ID/world/`, med dess `level.dat` direkt i `world`. Utan en `level.dat` skapar Calcite en ny värld där. [Flytta från vanilla eller Paper](vanilla.md) säger mer om världar från andra servrar.

### RCON på mer än en server {#rcon-on-more-than-one-server}

Var och en behöver en egen port:

```toml
[defaults]
enable-rcon = true
rcon.password = "välj ett långt lösenord"

[servers.lobby]
rcon.port = 25575

[servers.survival]
rcon.port = 25576
```

## Vad spelarna ser {#what-players-see}

- **Att byta server.** De skriver `/server survival`, eller öppnar menyn från Esc. Bara `/server` säger var de är och vilka servrar som finns.
- **Att skickas tillbaka.** En spelare som sparkas ut eller bannlyses från en server, eller vars server stoppas eller kraschar, hamnar på `entry`-servern och får veta varför. Den som sparkas ut från `entry`-servern kopplas från.
- **Serverlistan.** Den visar spelarna på alla servrar, av summan av alla servrars `max-players`.
- **En inloggning per spelare.** Ansluter en spelare igen med samma konto stängs den första anslutningen, oavsett vilken server den är på.

I övrigt delar servrarna ingenting: inventarier, operatörer, bannlysningar och vitlistor har varje server för sig.

## Konsolen {#the-console}

Varje rad börjar med servern den kommer från, till exempel `[survival]`. Det du skriver går till nätverket tills du väljer en server.

| Kommando | Vad det gör |
| --- | --- |
| `servers` | Listar servrarna och hur det står till med var och en |
| `use survival` | Skickar det du skriver till `survival` från och med då |
| `use network` | Går tillbaka till nätverket |
| `start survival`, `stop survival` | Startar eller stoppar en server. En som du stoppar förblir stoppad tills du startar den |
| `restart survival`, `restart` | Startar om en server, eller alla i tur och ordning. Spelarna är kvar på den |
| `stop` | Stoppar allt |

För att göra dig själv till operatör på `survival` skriver du `use survival` och sedan `op YourName`.

`update` och `upgrade` byter ut programmet som alla servrar kör, men startar bara om den server du skriver dem till. Skriv `stop` efteråt och starta nätverket igen, så att allt kör det nya.

## Ändra filen {#changing-the-file}

Calcite läser `network.toml` när nätverket startar, så skriv `stop` och starta det igen. `restart` läser den inte.

- **Att ta bort en inställning** ur filen ångrar den inte: servern behåller det senaste värdet. Skriv det värde du vill ha i stället.
- **Att ta bort en server** ur filen raderar aldrig dess mapp.

## När det inte startar {#when-it-doesnt-start}

Calcite kontrollerar hela filen först. Är något fel ändrar den ingenting, startar ingenting och listar alla fel med var de finns:

```text
network.toml: servers.lobby.idel: there's no such setting here.
```

| Det står | Gör så här |
| --- | --- |
| `there's no such setting here` | Kontrollera stavningen. Raden fortsätter med det som finns |
| `it's a game rule. Put it in rules` | Skriv den som `rules = { pvp = false }` |
| `it's the network's` | Flytta den till början av filen, med namnet som raden anger |
| `there's no [servers.lobby]` | `entry` anger en server som inte finns i filen |
| `port 25575 is lobby's rcon.port already` | Ge varje server en egen port |
| `icon.png has to be a PNG of 64 by 64 pixels` | Ändra bildens storlek, eller spara den som PNG |
| `stone is a block, which has no flat picture` | Använd en av blockets sidor, till exempel `block/stone`, eller ett föremål |
