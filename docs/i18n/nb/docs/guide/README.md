---
title: Kjøre Calcite
description: Veiledninger for å kjøre en Minecraft-server med Calcite. Oppsett, venner, flytting fra vanilla eller Paper, Docker, Pterodactyl, lag, plugins og innstillinger.
---

# Kjøre Calcite

## Vanilla-paritet {#what-works-today}

Calcite har full vanilla-paritet for Minecraft: Java Edition. En klient kan:

- finne serveren i serverlisten og koble til, i online-modus med Mojang-kontoer eller i offline-modus, direkte eller gjennom en Velocity-proxy
- chatte, med signert chat som sjekkes slik vanilla sjekker den
- utforske verdener som genereres slik vanilla genererer dem, i Oververdenen, Nether og Enden, med datapacks som Terralith, mens serveren lagrer og laster dem i vanillas format
- spille survival som i vanilla: knuse, plassere og bruke blokker og items, inventar, crafting, smelting, brygging, enchanting og handel; mobs med AI, avl og spawning; redstone, væsker og tick for blokker; kamp, effekter, loot og advancements; raid, Enderdragen og Wither.

Orakelriggen sammenligner alt dette med Mojangs server, pakke for pakke og bit for bit. De [bevisste forskjellene](../../../../../rig/differences/README.md) som Calcite beholder med vilje (for eksempel rettede feil og exploits), er listet opp, og alt annet som avviker, er en feil. Vanillas kommandoer virker, blant dem `ban`, `whitelist` og `op`, sammen med funksjoner, predikater, item-modifikatorer og oppskrifter fra datapacks, `/reload` og `/datapack`. Hvis en spiller noen gang støter på et uimplementert kanttilfelle, logger Calcite det i konsollen som «… isn't in Calcite yet» slik at det kan rapporteres og fikses. [Plugins](installing-plugins.md) installeres med `/plugin`.

På Linux og macOS holder spillerne seg tilkoblet mens serveren starter på nytt med en ny versjon, og gjennom et krasj, som koster høyst omtrent et kvart sekund med spilling: se [Omstarter, krasj og hosting](../hosting.md).

## Sider {#pages}

1. [Kom i gang](start.md)
2. [Minecraft-server for venner](friends.md)
3. [Flytt fra vanilla eller Paper](vanilla.md)
4. [Konfigurasjon](configuration.md)
5. [Hvor mye RAM trenger en Minecraft-server?](server-ram.md)
6. [Omstarter, krasj og hosting](../hosting.md)
7. [Slik starter du en Minecraft-server på nytt uten å kicke spillerne](restart-without-kicking.md)
8. [Minecraft-server i Docker](docker.md)
9. [Egg for Pterodactyl og Pelican](pterodactyl.md)
10. [Slik fikser du lag på serveren](lag.md)
11. [Profilering av lag på serveren](profiling.md)
12. [Slik forhåndsgenererer du chunker](../pregen.md)
13. [Bak en proxy](proxies.md)
14. [Flere servere på én port](network.md)
15. [Slik lar du eldre Minecraft-versjoner koble til serveren din](older-versions.md)
16. [Slik stopper du x-ray på en Minecraft-server](stop-xray.md)
17. [Konsollen](console.md)
18. [Installere plugins](installing-plugins.md)
19. [Slik kjører du en Create-server med plugins](create-server.md)
20. [Slik bruker du Distant Horizons på en server](distant-horizons.md)
21. [Opptak og avspilling](recording.md)
22. [Kart over verdener og generatorer](maps.md)
23. [Slik lager du en Minecraft-plugin uten Java](plugin-without-java.md)
24. [Din første native Calx-plugin](../plugins/first-plugin.md)
