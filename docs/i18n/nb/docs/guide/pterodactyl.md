---
title: Egg for Pterodactyl og Pelican
description: Sett opp en Minecraft-server med Calcite i et Pterodactyl- eller Pelican-panel. Importer egget, opprett serveren, velg versjon og oppdater den.
---

# Egg for Pterodactyl og Pelican

Med egget til Calcite kan et Pterodactyl- eller Pelican-panel installere serveren, starte og stoppe den og vise konsollen. Du trenger et panel med en node som virker, og en administratorkonto på det. Er det et hostingfirma som driver panelet, ber du dem importere egget.

Stegene er prøvd på Pterodactyl 1.15.3 og 2.0.0 og på Pelican 1.0.1.

## 1. Importer egget {#1-import-the-egg}

| Panel | Egg | Hvor i administrasjonsdelen |
| --- | --- | --- |
| Pterodactyl 2 | [Egg for Pterodactyl](https://raw.githubusercontent.com/ellipog/calcite/main/docker/eggs/pterodactyl/egg-calcite.json) | Eggs, så Import egg |
| Pterodactyl 1 | [Egg for Pterodactyl](https://raw.githubusercontent.com/ellipog/calcite/main/docker/eggs/pterodactyl/egg-calcite.json) | Nests, så Import Egg. Velg et nest, for eksempel Minecraft |
| Pelican | [Egg for Pelican](https://raw.githubusercontent.com/ellipog/calcite/main/docker/eggs/pelican/egg-calcite.json) | Eggs, så Import, så URL |

I Pterodactyl lagrer du egget som en fil og velger filen. I Pelican limer du inn adressen til egget.

## 2. Opprett serveren {#2-create-the-server}

1. Opprett en server i administrasjonsdelen. Velg eier, node og en port, som panelet kaller en allocation.
2. Velg egget Calcite.
3. Under **Calcite build** skriver du `release` for den nyeste stabile utgivelsen, eller beholder `latest` for den nyeste nightlyen. [Nightlyer og stabile utgivelser](start.md#nightlies-and-stable-releases) forklarer forskjellen.
4. Sett grensene for minne, disk og CPU. 100 % CPU er én tråd, og i Pterodactyl betyr 0 ingen grense.
5. Opprett serveren. Panelet laster så ned og installerer Calcite.

## 3. Start den {#3-start-it}

1. Åpne serveren og trykk på Start.
2. Første gang viser panelet EULA-en til Minecraft. Er du enig, trykker du på I Accept, og serveren starter.
3. Når konsollen sier `Done`, kobler du til i Minecraft med adressen til noden og porten til serveren, for eksempel `203.0.113.5:25565`.
4. Vil du bruke kommandoer i spillet, skriver du `op` og spillernavnet ditt i konsollen i panelet.

Stop-knappen lagrer verdenen og stopper serveren. `restart` i konsollen starter den på nytt mens [spillerne forblir tilkoblet](../hosting.md#hot-restarts).

## Oppdater den {#update-it}

1. Ta en sikkerhetskopi av serveren og stopp den.
2. Vil du bytte til en annen versjon, setter du **Calcite build** under Startup.
3. Installer serveren på nytt under Settings.
4. Start den.

En ny installasjon bytter ut programmet og beholder verdenen, innstillingene og pluginene.

## Endre innstillingene {#change-the-settings}

Endre `server.properties` og `calcite.properties` under Files, og start serveren på nytt. [Konfigurasjon](configuration.md) viser innstillingene. Porten kommer fra panelet: Egget skriver den til `server.properties` ved hver start.

[Docker](docker.md#pterodactyl-and-pelican) har alle variablene i egget, hot restart til en ny versjon og automatiske oppdateringer.
