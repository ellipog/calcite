---
title: Världar och vanilla
description: Kontroller mot vanilla, avsiktliga skillnader och flytt av världar.
---

# Världar och vanilla

Calcite ska göra det vanilla gör, bit för bit, överallt där en spelare, en farm eller ett datapaket skulle kunna märka skillnad. Undantagen är vanillas buggar och exploits, som Calcite rättar och listar.

## Hur det kontrolleras {#how-its-checked}

En orakelrigg kör samma indata genom vanillas serverkod och genom Calcites och jämför resultaten bit för bit: flyttal som råa bitar, så att det som nästan stämmer räknas som fel. Vanillas resultat spelas in en gång och deras hashar checkas in, och Calcite bedöms mot dem vid varje ändring. Riggen täcker bland annat:

- **Världsgenerering.** Övervärlden, Nether och End klarar testerna för världsgenerering på riggens rutnät av seeds, block för block. Med Terralith och Terratonic har varenda en av 264 utvalda chunkar det som måste stämma med vanilla. De block som skiljer sig är de som avgörs av i vilken ordning chunkarna dekoreras, och den ligger inte fast i vanilla heller.
- **Ljus.** Varje block får samma ljusnivå, från 0 till 15, som i vanilla, i varje test.
- **Protokollet.** Testerna för inloggning och konfiguration stämmer med vanilla paket för paket, och Mojangs egen klient ansluter, går och chattar.
- **Sparfiler.** En värld som vanilla skapat, och som Calcite läst in och sparat, går att läsa i vanilla igen.
- **Lockstep.** En session som spelats in på många trådar och spelas upp på en ger samma paket och rader.

Hur riggen fungerar, och hur du kör den, står i [dess README](../../../../../rig/README.md).

## Flytta en värld {#moving-a-world}

Calcite läser och skriver vanillas format, regionfilerna, `level.dat`, spelardata och resten, så en värld kan flyttas från vanilla eller Paper till Calcite och tillbaka.

### Till Calcite {#to-calcite}

1. Stoppa den gamla servern och kopiera hela dess mapp till ett säkert ställe.
2. [Installera Calcite](start.md) i en ny mapp, starta den en gång och stoppa den.
3. Radera den nya världen, `world` i Calcites mapp, och kopiera dit den gamla i stället. Har den ett annat namn sätter du `level-name` i `server.properties` till det namnet.
4. Vill du behålla inställningarna och spelarlistorna kopierar du också `server.properties`, `ops.json`, `whitelist.json`, `banned-players.json` och `banned-ips.json`.
5. Starta Calcite.

Om du installerade som root på Linux, eller använder Docker, måste de kopierade filerna tillhöra användaren som servern körs som: `calcite` med installationsprogrammet, uid 1000 i [Docker-avbildningen](docker.md#data).

Från Paper:

- Papers pluginer, deras data och Papers egna inställningar fungerar inte i Calcite.
- En värld från Paper 26.4.1 öppnas som den är. Paper sparar seeden, spelreglerna, vädret, tiden, den kringvandrande handlaren och de schemalagda funktionerna i varje dimensions mapp, och Calcite använder Overworlds för hela världen. Papers egna filer lämnas som de är.
- Paper före 26.1 har Nether och End utanför världens mapp. Innan Calcite öppnar världen för första gången kopierar du `world_nether/DIM-1` och `world_the_end/DIM1` till världens mapp, som `DIM-1` och `DIM1`. Utan dem skapar Calcite ett nytt Nether och ett nytt End.
- Om Calcite redan har öppnat en sådan värld, och ingen har varit i dess nya Nether och End, stoppar du servern och kopierar mapparna `region`, `entities` och `poi`, de som finns, från `world_nether/DIM-1` till `world/dimensions/minecraft/the_nether` och från `world_the_end/DIM1` till `world/dimensions/minecraft/the_end`. Tvångsladdade chunkar och världsgränser följer inte med på det sättet.

### Tillbaka till vanilla eller Paper {#back-to-vanilla-or-paper}

1. Stoppa Calcite med `stop`. Om servern har kraschat startar du den igen och stoppar den sedan, eftersom de sista ögonblicken före kraschen läggs tillbaka i världen när den startar.
2. Kopiera hela dess mapp till ett säkert ställe.
3. Kopiera världens mapp till den andra servern, i stället för världen som finns där. Den servern måste köra samma Minecraft-version som Calcite eller en nyare.

Block som Calcites pluginer har lagt till försvinner där.

En värld som kom från Paper 26.4.1 fortsätter där med de spelregler, den tid, det väder och de schemalagda funktioner som Paper sparade senast. Ändringar av dem i Calcite följer inte med.

### Äldre världar {#older-worlds}

Calcite uppgraderar en värld från en äldre version som vanilla uppgraderar den, med vanillas datarättningar från 1.9 och framåt. Som vanilla läser den allt äldre som om det kom från 1.9. En värld som fortfarande är i McRegion-formatet, från före 1.2, öppnas inte. När en värld har uppgraderats kan den inte längre öppnas i den gamla versionen.

## Datapaket {#data-packs}

En världs datapaket, i dess mapp `datapacks`, läses in som vanilla läser in dem, med sina overlays och filter, och datapaket för världsgenerering som Terralith och Terratonic genererar som de gör i vanilla. Vanillas egen data kommer från Mojangs klient-jar, läst från ett installerat spel eller nedladdad första gången. Calcite innehåller ingen kod eller några resurser från Mojang.

## Avsiktliga skillnader {#deliberate-differences}

Varje ställe där Calcite avsiktligt skiljer sig från vanilla finns listat, med de riggfall det täcker, så att en rättning aldrig döljer ett fel och ett fel aldrig går igenom som en rättning. Var och en är en bugg i vanilla som Calcite rättar (`bug`), en exploit som stängs (`exploit`), något där Calcite gör mer än vanilla (`feature`), Calcite som säger vad det är (`identity`), en genväg som spelare inte kan märka men riggen kan (`performance`), eller vanilla som beror på sin JVM eller sitt system (`platform`).

<!-- differences -->

Listan, med fallen för varje skillnad, finns i [`rig/differences/`](../../../../../rig/differences/README.md).
