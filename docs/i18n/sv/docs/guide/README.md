---
title: Köra Calcite
description: Installation, inställningar, förgenerering, proxyer, konsolen och profilering.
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
2. [Spela med vänner](friends.md)
3. [Inställningar](configuration.md)
4. [Omstarter, krascher och hosting](../hosting.md)
5. [Så startar du om en Minecraft-server utan att sparka ut spelarna](restart-without-kicking.md)
6. [Docker och hostingpaneler](docker.md)
7. [Förgenerera chunkar](../pregen.md)
8. [Bakom en proxy](proxies.md)
9. [Konsolen](console.md)
10. [Installera pluginer](installing-plugins.md)
11. [Så kör du en Create-server med pluginer](create-server.md)
12. [Inspelning och uppspelning](recording.md)
13. [Världar och vanilla](vanilla.md)
14. [Kartor över världar och generatorer](maps.md)
15. [Profilering](profiling.md)
16. [Din första native Calx-plugin](../plugins/first-plugin.md)
