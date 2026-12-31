---
title: Så startar du om en Minecraft-server utan att sparka ut spelarna
description: Starta om eller uppdatera en Minecraft-server medan alla är anslutna, med Calcites restart-kommando, eller med en proxy eller /transfer på Paper, Fabric och vanilla.
---

# Så startar du om en Minecraft-server utan att sparka ut spelarna

Vanilla-, Paper-, Fabric- och NeoForge-servrar kopplar från alla när de stoppas. Det finns tre sätt att undvika det:

| Sätt | Fungerar med | Vad spelarna ser |
| --- | --- | --- |
| [Omstart i Calcite](#restart-calcite) | Calcite på Linux och macOS | En kort paus. De är kvar i världen |
| [En proxy och en server till](#use-a-proxy-and-a-second-server) | Paper och Calcite, och Fabric eller Forge med en modd för det | De flyttas till den andra servern, och tillbaka efteråt |
| [`/transfer` och en server till](#use-transfer-and-a-second-server) | Alla Java Edition-servrar sedan Minecraft 1.20.5 | De ansluter till den andra servern, och till den första igen efteråt |

## Starta om Calcite {#restart-calcite}

Skriv det här i serverns konsol, eller `/restart` i spelet som operatör på nivå 4:

```text
restart
```

Den nya serverprocessen startar medan den gamla fortfarande körs. När den nya är redo sparar den gamla processen världen och lämnar över spelarnas anslutningar till den nya. Ingen kopplas från eller ser en laddningsskärm. Med två spelare i en liten värld [tog pausen 0,14 sekunder](../hosting.md#how-long-it-takes). Den tar längre tid när det finns mer att spara.

Spelarna kan märka att:

- en kista eller en annan skärm som de hade öppen stängs;
- de måste börja om ifall de höll på att äta eller spänna en pilbåge.

Om den nya processen inte kan starta fortsätter den gamla med alla anslutna, och konsolen säger varför.

### Uppdatera utan att sparka ut någon {#update-without-kicking-anyone}

`update` installerar den nyaste versionen av Calcite och startar den på samma sätt:

```text
update
```

En ny Minecraft-version är en annan sak. `upgrade` flyttar servern till den, och spelarna behöver också den versionen, så de måste ansluta igen.

### Omstart på en bestämd tid {#restart-at-a-set-time}

Om Calcite är [installerat som en tjänst på Linux](start.md#install-it-with-one-command) kör du `crontab -e` och lägger till den här raden för att starta om den klockan 5 varje morgon:

```text
0 5 * * * ~/calcite/manage console restart
```

För en server som är installerad som root använder du `sudo crontab -e` och `/usr/local/bin/calcite console restart`. I Docker, med en container som heter `calcite`:

```text
0 5 * * * docker kill --signal USR2 calcite
```

På Pterodactyl eller Pelican skapar du ett schema som skickar kommandot `restart`.

De här stoppar servern först, så de kopplar från alla: `~/calcite/manage restart`, `systemctl restart`, `docker restart` och panelens omstartsknapp.

### Säg till spelarna {#tell-players-about-it}

Spelarna får inte veta något om en omstart om du inte ställer in det här i `calcite.properties`:

```properties
restart-messages=true
```

Då ser de ”Startar om … tillbaka om en stund” ovanför snabbfältet, och ”Tillbaka! (omstarten tog 312 ms)” efteråt. Du kan [ändra båda texterna](../hosting.md#hot-restart-settings).

### När spelarna ändå måste ansluta igen {#when-players-still-have-to-join-again}

- På Windows stoppar `restart` servern och startar den igen.
- Den som håller på att logga in när servern startar om måste försöka igen.
- Några få inställningar och pluginer kräver att servern stoppas först, till exempel `record-inputs` eller en plugin som lagrar världen. Se [Omstarter som stoppar servern först](../hosting.md#restarts-that-stop-first).

När du har lagt till en plugin med nya block eller föremål, eller ett datapaket som ändrar biom, ser spelarna en laddningsskärm en kort stund, men de är fortfarande anslutna.

## Använd en proxy och en server till {#use-a-proxy-and-a-second-server}

Spelarna ansluter till proxyn, och den kan flytta dem mellan servrar. Du behöver en server till som körs medan den första startar om. En tom värld räcker.

1. Sätt upp [Velocity](https://docs.papermc.io/velocity/getting-started/) framför din server. Dokumentationen säger [vilka servrar den fungerar med](https://docs.papermc.io/velocity/server-compatibility/) och vilka moddar Fabric och Forge behöver. För Calcite, se [Bakom en proxy](proxies.md).
2. Lista båda servrarna i `velocity.toml`. När någon ansluter eller sparkas ut från en server provar Velocity servrarna i `try` i tur och ordning:

   ```toml
   [servers]
   survival = "127.0.0.1:30066"
   lobby = "127.0.0.1:30067"

   try = ["survival", "lobby"]
   ```

3. Skriv `send all lobby` i Velocitys konsol före omstarten. De som fortfarande är på `survival` när den stoppas flyttas också till `lobby`.
4. Starta om servern. När den är uppe igen skriver du `send all survival`.

## Använd `/transfer` och en server till {#use-transfer-and-a-second-server}

Utan en proxy kan `/transfer` skicka spelarna till en annan server. De måste kunna nå båda adresserna.

1. Ställ in `accepts-transfers=true` i `server.properties` på båda servrarna och starta om dem en gång.
2. Skriv det här i den första serverns konsol före omstarten, med den andra serverns adress och port:

   ```text
   transfer lobby.example.com 25565 @a
   ```

3. Starta om den första servern. När den är uppe igen skickar du tillbaka alla från den andra serverns konsol:

   ```text
   transfer play.example.com 25565 @a
   ```

## Ändringar som inte kräver omstart {#changes-that-dont-need-a-restart}

| Vad du ändrade | Skriv det här i stället |
| --- | --- |
| Recept, loot tables, funktioner eller framsteg i ett datapaket | `reload`, eller `minecraft:reload` på Paper |
| `whitelist.json` | `whitelist reload` |
| En Calcite-plugin | `plugin update <id>` eller [`plugin reload <id>`](../plugins/reloading.md). Servern säger till om den ändå måste startas om |
