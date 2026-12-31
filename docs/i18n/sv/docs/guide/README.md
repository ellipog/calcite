---
title: Köra Calcite
description: Guider till att köra en Minecraft-server med Calcite. Installation, vänner, flytt från vanilla eller Paper, Docker, Pterodactyl, lagg, pluginer och inställningar.
---

# Köra Calcite

## Det här fungerar i dag {#what-works-today}

Calcite har klarat kraven för fas 0 till 6 i sin [plan](../../../../PLAN.md). Fas 7, pluginer, har två krav kvar: listningar av porterade moddar för serversidan i pluginkatalogen, och pluginer som själva lagrar världar. En Minecraft: Java Edition-klient kan:

- hitta servern i serverlistan och ansluta, i onlineläge med Mojangs konton eller i offlineläge, direkt eller genom en Velocity-proxy
- chatta, med signerad chatt som kontrolleras som vanilla kontrollerar den
- utforska världar som genereras som vanilla genererar dem, i Övervärlden, Nether och End, med datapaket som Terralith, medan servern sparar och läser in dem i vanillas format
- spela överlevnad som i vanilla: bryta, placera och använda block och föremål, inventarier, tillverkning, smältning, bryggning, förtrollning och byteshandel; mobbar med sin AI, avel och spawning; redstone, vätskor och blocktick; strid, effekter, loot och framsteg; räder, Enderdraken och Wither.

Riggen jämför var och en av dessa med vanillas egen server, paket för paket. De [skillnader](../../../../../rig/differences/README.md) som Calcite behåller med avsikt finns listade. Vanillas kommandon fungerar, bland dem `ban`, `whitelist` och `op`, tillsammans med funktioner, predikat, föremålsmodifierare och recept från datapaket, `/reload` och `/datapack`. En funktion som Calcite inte har ännu skrivs i konsolen när någon stöter på den, som ”… isn't in Calcite yet”. [Pluginer](installing-plugins.md) installeras med `/plugin`.

På Linux och macOS förblir spelarna anslutna medan servern startar om med en ny version, och genom en krasch, som kostar högst ungefär en kvarts sekund av spelet: se [Omstarter, krascher och hosting](../hosting.md).

## Sidor {#pages}

1. [Kom igång](start.md)
2. [Minecraft-server för vänner](friends.md)
3. [Flytta från vanilla eller Paper](vanilla.md)
4. [Inställningar](configuration.md)
5. [Hur mycket RAM behöver en Minecraft-server?](server-ram.md)
6. [Omstarter, krascher och hosting](../hosting.md)
7. [Så startar du om en Minecraft-server utan att sparka ut spelarna](restart-without-kicking.md)
8. [Minecraft-server i Docker](docker.md)
9. [Ägg för Pterodactyl och Pelican](pterodactyl.md)
10. [Så fixar du lagg på servern](lag.md)
11. [Profilering av lagg på servern](profiling.md)
12. [Så förgenererar du chunkar](../pregen.md)
13. [Bakom en proxy](proxies.md)
14. [Flera servrar på en port](network.md)
15. [Så låter du äldre Minecraft-versioner ansluta till din server](older-versions.md)
16. [Så stoppar du x-ray på en Minecraft-server](stop-xray.md)
17. [Konsolen](console.md)
18. [Installera pluginer](installing-plugins.md)
19. [Så kör du en Create-server med pluginer](create-server.md)
20. [Så använder du Distant Horizons på en server](distant-horizons.md)
21. [Inspelning och uppspelning](recording.md)
22. [Kartor över världar och generatorer](maps.md)
23. [Så gör du en Minecraft-plugin utan Java](plugin-without-java.md)
24. [Din första native Calx-plugin](../plugins/first-plugin.md)
