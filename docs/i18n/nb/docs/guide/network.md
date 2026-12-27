---
title: Flere servere på én port
description: Kjør en lobby og andre Minecraft-servere fra én Calcite med network.toml. Profiler, servere som stopper når de er tomme, en servermeny, konsollen og det som kan gå galt.
---

# Flere servere på én port

Én Calcite kan kjøre flere servere bak én port, for eksempel en lobby og en survival-verden. Du fører dem opp i en fil, `network.toml`, og én kommando starter alle sammen. Spillerne går fra den ene til den andre uten å koble fra, og de trenger verken mods eller proxy.

Det fungerer på Linux og macOS.

## Lag et nettverk {#make-a-network}

1. Legg programmet `calcite` i en ny, tom mappe.
2. Ved siden av lager du en fil som heter `network.toml`:

   ```toml
   entry = "lobby"

   [servers.lobby]
   [servers.survival]
   ```

3. Start det med `./calcite nogui`. Første gang stopper det og ber deg godta Minecrafts EULA: Les den, sett `eula=true` i `eula.txt`, og start på nytt.
4. Koble til med adressen til maskinen. Du er på `lobby`. Skriv `/server survival`, eller trykk Esc og velg **Servere**.

Hver server får sin egen mappe, med verdenen, spillerne og innstillingene sine:

```text
calcite
eula.txt
network.toml
servers/
  lobby/
  survival/
```

Har du allerede en server, flytter du filene dens til `servers/survival/`, eller hva du nå kaller den.

## Slik virker filen {#how-the-file-works}

| Del | Hva den er til |
| --- | --- |
| Toppen av filen | Selve nettverket: porten, hvilken server som tar imot nye spillere, hva serverlisten viser |
| `[menu]` | Hvordan servermenyen, som spillerne åpner fra Esc, ser ut |
| `[defaults]` | Innstillinger for alle serverne |
| `[profiles.NAME]` | Innstillinger for de serverne som ber om dem. Du velger navnet, og så mange servere du vil, kan bruke samme profil |
| `[servers.ID]` | Én server. ID-en er navnet på mappen dens og det spillerne skriver etter `/server` |

En innstilling i en server går foran den i profilen, og en i profilen går foran `[defaults]`. Hver innstilling avgjøres for seg, så en server kan endre én av innstillingene i profilen og beholde resten.

En ID har 1 til 32 tegn blant `a-z`, `0-9`, `_` og `-`, og kan ikke være `network`.

## Et eksempel {#an-example}

```toml
entry = "lobby"
motd = "Nettverket vårt"
icon = "icon.png"

[menu]
icon = "compass"
button = "Bytt server"
title = "Hvor vil du?"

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
name = "Survival"
difficulty = "hard"
menu-icon = "iron_sword"
rules = { keep_inventory = true }
deep-sleep = true
deep-sleep-after-seconds = 300
```

## Innstillingene for nettverket {#the-networks-settings}

De står øverst i filen, før den første linjen i `[hakeparenteser]`.

| Innstilling | Hva den gjør |
| --- | --- |
| `entry` | Serveren som tar imot nye spillere og dem som sendes bort fra en annen. Denne må du oppgi |
| `port` | Porten spillerne kobler til på. 25565 som standard |
| `ip` | Adressen nettverket lytter på. Alle adresser som standard |
| `online-mode` | Sjekker spillernes kontoer hos Mojang, for alle serverne. På som standard |
| `motd` | Teksten i serverlisten. Som standard `motd` fra `entry`-serveren |
| `icon` | Bildet i serverlisten, en PNG på 64 × 64 piksler, angitt med stien fra `network.toml`. Som standard `server-icon.png` fra `entry`-serveren |

## Innstillingene for en server {#a-servers-settings}

Disse kan stå i `[defaults]`, i en profil og i en server:

| Innstilling | Hva den gjør |
| --- | --- |
| Alle i `server.properties` | For eksempel `gamemode`, `difficulty`, `max-players` eller `level-seed`, med samme navn. Se [listen](configuration.md#serverproperties) |
| Alle i `calcite.properties` | For eksempel `heartbeat` eller `hide-ores`, med samme navn. Se [filen](configuration.md#calciteproperties) |
| `rules` | Gamerules, for eksempel `rules = { keep_inventory = true, random_tick_speed = 3 }` |
| `idle` | `true` stanser verdenen, slik `/tick freeze` gjør: Ingenting vokser, og mobs, tid og vær står stille. Spillerne kan fortsatt bevege seg, chatte og bruke kommandoer |
| `tick-rate` | Hvor mange tick i sekundet serveren kjører, fra 1 til 10 000. 20 som standard |
| `menu` | `false` holder serveren utenfor menyen. Med `/server` kommer man fortsatt dit |
| `menu-icon` | [Ikonet](#icons) foran navnet på serveren i menyen. Ikke noe ikon som standard |

Disse kan bare stå i en enkelt server:

| Innstilling | Hva den gjør |
| --- | --- |
| `name` | Navnet spillerne ser. ID-en som standard |
| `profile` | Profilen serveren bruker |

`server-port`, `server-ip` og `online-mode` hører til nettverket, så en server kan ikke ha sine egne. Den kan heller ikke ha `velocity-forwarding`, `velocity-secret`, `crash-guard`, `crash-keep-players` eller `record-inputs`.

## Menyen {#the-menu}

Spillerne åpner den fra Esc. Den har en knapp for hver server unntatt den de er på. Disse innstillingene står under `[menu]`, og du kan utelate hvilke du vil:

| Innstilling | Hva den gjør |
| --- | --- |
| `button` | Teksten på knappen i Esc-menyen |
| `title` | Teksten øverst i menyen |
| `icon` | [Ikonet](#icons) foran begge tekstene |

Uten `button` eller `title` ser spillerne **Servere** på sitt eget språk. En tekst du skriver selv, er den samme for alle.

Har Esc-menyen flere knapper av denne typen, fra en datapack eller fra `bug-report-link`, viser spillet én knapp som åpner en liste over alle sammen.

### Ikoner {#icons}

Et ikon er like høyt som teksten ved siden av. Det er et av spillets egne bilder, så spillerne laster ikke ned noe. Både `icon` under `[menu]` og `menu-icon` godtar dette:

| Du skriver | Spillerne ser |
| --- | --- |
| `"iron_sword"` | Et item, med navnet det har i kommandoer som `/give` |
| `"block/grass_block_side"` | Én side av en blokk, med navnet på bildet |
| `"player:Notch"` | Hodet til en spiller |
| `""` | Ikke noe ikon, for en server som har en profil med ikon |

- **De fleste blokker har ikke noe flatt bilde**, bare 3D-bildet i inventaret. Calcite sier fra om det når den starter, og du kan bruke en av sidene til blokken i stedet.
- **Navn etter `block/` eller `item/` blir ikke sjekket**, for bare spillet har bildene. Ser du en lilla og svart firkant, er navnet feil.

`icon` øverst i filen er noe annet: ditt eget bilde i serverlisten.

## Vanlige oppsett {#common-setups}

### En lobby som krever lite {#a-lobby-that-costs-little}

`idle` stanser verdenen, og lavere `tick-rate` og `simulation-distance` gir serveren mindre å gjøre:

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

### Servere som stopper når de er tomme {#servers-that-stop-while-empty}

Med `deep-sleep` lagrer og stopper en server som har stått tom en stund, og gir fra seg minnet:

```toml
[servers.survival]
deep-sleep = true
deep-sleep-after-seconds = 300
```

Den starter igjen når noen skal dit. De får beskjed om at den starter, og spiller videre der de er til den er klar. `entry`-serveren starter alltid sammen med nettverket. RCON, query og administrasjonsserveren holder en server våken. Se [Dvale](../hosting.md#deep-sleep).

### Din egen verden {#your-own-world}

Stopp nettverket og legg verdenen i `servers/ID/world/`, med `level.dat` rett i `world`. Uten en `level.dat` lager Calcite en ny verden der. [Flytt fra vanilla eller Paper](vanilla.md) sier mer om verdener fra andre servere.

### RCON på mer enn én server {#rcon-on-more-than-one-server}

Hver av dem trenger sin egen port:

```toml
[defaults]
enable-rcon = true
rcon.password = "velg et langt passord"

[servers.lobby]
rcon.port = 25575

[servers.survival]
rcon.port = 25576
```

## Hva spillerne ser {#what-players-see}

- **Å bytte server.** De skriver `/server survival`, eller åpner menyen fra Esc. `/server` alene sier hvor de er og hvilke servere som finnes.
- **Å bli sendt tilbake.** En spiller som blir kicket eller bannet fra en server, eller er på en server som stopper eller krasjer, havner på `entry`-serveren og får vite hvorfor. Den som blir kicket fra `entry`-serveren, blir koblet fra.
- **Serverlisten.** Den viser spillerne på alle serverne, av summen av `max-players` for alle sammen.
- **Én innlogging per spiller.** Kobler en spiller til igjen med samme konto, lukkes den første tilkoblingen, uansett hvilken server den er på.

Ellers deler serverne ingenting: Inventar, operatører, bannede spillere og hvitelister har hver server for seg selv.

## Konsollen {#the-console}

Hver linje starter med serveren den kommer fra, for eksempel `[survival]`. Det du skriver, går til nettverket til du velger en server.

| Kommando | Hva den gjør |
| --- | --- |
| `servers` | Lister opp serverne og hvordan det står til med hver av dem |
| `use survival` | Sender det du skriver, til `survival` fra da av |
| `use network` | Går tilbake til nettverket |
| `start survival`, `stop survival` | Starter eller stopper én server. En du stopper, forblir stoppet til du starter den |
| `restart survival`, `restart` | Starter én server på nytt, eller alle etter tur. Spillerne blir værende på den |
| `stop` | Stopper alt |

For å gjøre deg selv til operatør på `survival` skriver du `use survival` og så `op YourName`.

`update` og `upgrade` bytter ut programmet som alle serverne kjører, men bare serveren du skriver dem til, starter på nytt. Skriv `stop` etterpå og start nettverket igjen, så alt sammen kjører det nye.

## Endre filen {#changing-the-file}

Calcite leser `network.toml` når nettverket starter, så skriv `stop` og start det igjen. `restart` leser den ikke.

- **Å ta en innstilling ut** av filen opphever den ikke: Serveren beholder den siste verdien. Skriv verdien du vil ha, i stedet.
- **Å ta en server ut** av filen sletter aldri mappen dens.

## Når det ikke starter {#when-it-doesnt-start}

Calcite sjekker hele filen først. Er noe galt, endrer den ingenting, starter ingenting og lister opp alle feilene med hvor de er:

```text
network.toml: servers.lobby.idel: there's no such setting here.
```

| Det står | Gjør dette |
| --- | --- |
| `there's no such setting here` | Sjekk skrivemåten. Linjen fortsetter med det som finnes |
| `it's a game rule. Put it in rules` | Skriv den som `rules = { pvp = false }` |
| `it's the network's` | Flytt den til toppen av filen, med navnet linjen oppgir |
| `there's no [servers.lobby]` | `entry` nevner en server som ikke er i filen |
| `port 25575 is lobby's rcon.port already` | Gi hver server sin egen port |
| `icon.png has to be a PNG of 64 by 64 pixels` | Endre størrelsen på bildet, eller lagre det som PNG |
| `stone is a block, which has no flat picture` | Bruk en av sidene til blokken, for eksempel `block/stone`, eller et item |
