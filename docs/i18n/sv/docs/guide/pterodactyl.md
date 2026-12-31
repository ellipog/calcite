---
title: Ägg för Pterodactyl och Pelican
description: Sätt upp en Minecraft-server med Calcite på en Pterodactyl- eller Pelican-panel. Importera ägget, skapa servern, välj version och uppdatera den.
---

# Ägg för Pterodactyl och Pelican

Med Calcites ägg kan en Pterodactyl- eller Pelican-panel installera servern, starta och stoppa den och visa dess konsol. Du behöver en panel med en nod som fungerar och ett administratörskonto på den. Om ett hostingföretag driver panelen ber du dem importera ägget.

Stegen är provade på Pterodactyl 1.15.3 och 2.0.0 och på Pelican 1.0.1.

## 1. Importera ägget {#1-import-the-egg}

| Panel | Ägg | Var i administrationsdelen |
| --- | --- | --- |
| Pterodactyl 2 | [Ägg för Pterodactyl](https://raw.githubusercontent.com/ellipog/calcite/main/docker/eggs/pterodactyl/egg-calcite.json) | Eggs, sedan Import egg |
| Pterodactyl 1 | [Ägg för Pterodactyl](https://raw.githubusercontent.com/ellipog/calcite/main/docker/eggs/pterodactyl/egg-calcite.json) | Nests, sedan Import Egg. Välj ett nest, till exempel Minecraft |
| Pelican | [Ägg för Pelican](https://raw.githubusercontent.com/ellipog/calcite/main/docker/eggs/pelican/egg-calcite.json) | Eggs, sedan Import, sedan URL |

I Pterodactyl sparar du ägget som en fil och väljer filen. I Pelican klistrar du in äggets adress.

## 2. Skapa servern {#2-create-the-server}

1. Skapa en server i administrationsdelen. Välj ägare, nod och en port, som panelen kallar en allocation.
2. Välj ägget Calcite.
3. Under **Calcite build** skriver du `release` för den senaste stabila versionen, eller behåller `latest` för den senaste nightlyn. [Nightlyer och stabila versioner](start.md#nightlies-and-stable-releases) förklarar skillnaden.
4. Ange gränserna för minne, disk och CPU. 100 % CPU är en tråd, och i Pterodactyl betyder 0 ingen gräns.
5. Skapa servern. Panelen laddar sedan ner och installerar Calcite.

## 3. Starta den {#3-start-it}

1. Öppna servern och tryck på Start.
2. Första gången visar panelen Minecrafts EULA. Om du godkänner den trycker du på I Accept, och servern startar.
3. När konsolen säger `Done` ansluter du i Minecraft med nodens adress och serverns port, till exempel `203.0.113.5:25565`.
4. Vill du använda kommandon i spelet skriver du `op` och ditt spelarnamn i panelens konsol.

Stop-knappen sparar världen och stoppar servern. `restart` i konsolen startar om den medan [spelarna förblir anslutna](../hosting.md#hot-restarts).

## Uppdatera den {#update-it}

1. Säkerhetskopiera servern och stoppa den.
2. Vill du byta till en annan version ställer du in **Calcite build** under Startup.
3. Installera om servern under Settings.
4. Starta den.

En ominstallation byter ut programmet och behåller världen, inställningarna och pluginerna.

## Ändra inställningarna {#change-the-settings}

Ändra `server.properties` och `calcite.properties` under Files och starta om servern. [Inställningar](configuration.md) listar dem. Porten kommer från panelen: ägget skriver den till `server.properties` vid varje start.

[Docker](docker.md#pterodactyl-and-pelican) har alla äggets variabler, hot restart till en ny version och automatiska uppdateringar.
