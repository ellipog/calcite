---
title: Slik starter du en Minecraft-server på nytt uten å kicke spillerne
description: Start en Minecraft-server på nytt eller oppdater den mens alle er tilkoblet, med Calcites restart-kommando, eller med en proxy eller /transfer på Paper, Fabric og vanilla.
---

# Slik starter du en Minecraft-server på nytt uten å kicke spillerne

Vanilla-, Paper-, Fabric- og NeoForge-servere kobler fra alle når de stopper. Det er tre måter å unngå det på:

| Måte | Fungerer med | Hva spillerne ser |
| --- | --- | --- |
| [Omstart i Calcite](#restart-calcite) | Calcite på Linux og macOS | En kort pause. De blir i verdenen |
| [En proxy og en server til](#use-a-proxy-and-a-second-server) | Paper og Calcite, og Fabric eller Forge med en mod for det | De flyttes til den andre serveren, og tilbake etterpå |
| [`/transfer` og en server til](#use-transfer-and-a-second-server) | Alle Java Edition-servere siden Minecraft 1.20.5 | De kobler til den andre serveren, og til den første igjen etterpå |

## Start Calcite på nytt {#restart-calcite}

Skriv dette i serverens konsoll, eller `/restart` i spillet som operatør på nivå 4:

```text
restart
```

Den nye serverprosessen starter mens den gamle fortsatt kjører. Når den nye er klar, lagrer den gamle prosessen verdenen og gir spillernes tilkoblinger videre til den nye. Ingen blir koblet fra eller ser en lasteskjerm. Med to spillere i en liten verden [tok pausen 0,14 sekunder](../hosting.md#how-long-it-takes). Den tar lengre tid når det er mer å lagre.

Spillerne kan merke at:

- en kiste eller en annen skjerm de hadde åpen, lukkes;
- de må begynne på nytt hvis de holdt på å spise eller spenne en bue.

Hvis den nye prosessen ikke klarer å starte, kjører den gamle videre med alle tilkoblet, og konsollen sier hvorfor.

### Oppdater uten å kicke noen {#update-without-kicking-anyone}

`update` installerer den nyeste versjonen av Calcite og starter den på samme måte:

```text
update
```

En ny Minecraft-versjon er noe annet. `upgrade` flytter serveren til den, og spillerne trenger også den versjonen, så de må koble til på nytt.

### Omstart til fast tid {#restart-at-a-set-time}

Er Calcite [installert som en tjeneste på Linux](start.md#install-it-with-one-command), kjører du `crontab -e` og legger til denne linjen for å starte den på nytt klokken 5 hver morgen:

```text
0 5 * * * ~/calcite/manage console restart
```

For en server installert som root bruker du `sudo crontab -e` og `/usr/local/bin/calcite console restart`. I Docker, med en container som heter `calcite`:

```text
0 5 * * * docker kill --signal USR2 calcite
```

På Pterodactyl eller Pelican lager du en tidsplan som sender kommandoen `restart`.

Disse stopper serveren først, så de kobler fra alle: `~/calcite/manage restart`, `systemctl restart`, `docker restart` og panelets omstartsknapp.

### Si fra til spillerne {#tell-players-about-it}

Spillerne får ikke beskjed om en omstart med mindre du setter dette i `calcite.properties`:

```properties
restart-messages=true
```

Da ser de «Starter på nytt … tilbake om et øyeblikk» over hotbaren, og «Tilbake! (omstarten tok 312 ms)» etterpå. Du kan [endre begge tekstene](../hosting.md#hot-restart-settings).

### Når spillerne likevel må koble til på nytt {#when-players-still-have-to-join-again}

- På Windows stopper `restart` serveren og starter den igjen.
- Den som er i ferd med å logge inn når serveren starter på nytt, må prøve igjen.
- Noen få innstillinger og plugins krever at serveren stopper først, som `record-inputs` eller en plugin som lagrer verdenen. Se [Omstarter som stopper serveren først](../hosting.md#restarts-that-stop-first).

Etter at du har lagt til en plugin med nye blokker eller items, eller en datapack som endrer biomer, ser spillerne en lasteskjerm et øyeblikk, men de er fortsatt tilkoblet.

## Bruk en proxy og en server til {#use-a-proxy-and-a-second-server}

Spillerne kobler til proxyen, og den kan flytte dem mellom servere. Du trenger en server til som kjører mens den første starter på nytt. En tom verden holder.

1. Sett opp [Velocity](https://docs.papermc.io/velocity/getting-started/) foran serveren din. Dokumentasjonen sier [hvilke servere den fungerer med](https://docs.papermc.io/velocity/server-compatibility/) og hvilke mods Fabric og Forge trenger. For Calcite, se [Bak en proxy](proxies.md).
2. Før opp begge serverne i `velocity.toml`. Når noen kobler til eller blir kicket fra en server, prøver Velocity serverne i `try` i rekkefølge:

   ```toml
   [servers]
   survival = "127.0.0.1:30066"
   lobby = "127.0.0.1:30067"

   try = ["survival", "lobby"]
   ```

3. Før omstarten skriver du `send all lobby` i konsollen til Velocity. De som fortsatt er på `survival` når den stopper, flyttes også til `lobby`.
4. Start serveren på nytt. Når den er oppe igjen, skriver du `send all survival`.

## Bruk `/transfer` og en server til {#use-transfer-and-a-second-server}

Uten en proxy kan `/transfer` sende spillerne til en annen server. De må kunne nå begge adressene.

1. Sett `accepts-transfers=true` i `server.properties` på begge serverne, og start dem på nytt én gang.
2. Før omstarten skriver du dette i konsollen til den første serveren, med adressen og porten til den andre:

   ```text
   transfer lobby.example.com 25565 @a
   ```

3. Start den første serveren på nytt. Når den er oppe igjen, sender du alle tilbake fra konsollen til den andre:

   ```text
   transfer play.example.com 25565 @a
   ```

## Endringer som ikke krever omstart {#changes-that-dont-need-a-restart}

| Hva du endret | Skriv dette i stedet |
| --- | --- |
| Oppskrifter, loot tables, funksjoner eller advancements i en datapack | `reload`, eller `minecraft:reload` på Paper |
| `whitelist.json` | `whitelist reload` |
| En Calcite-plugin | `plugin update <id>` eller [`plugin reload <id>`](../plugins/reloading.md). Serveren sier fra hvis den likevel må startes på nytt |
