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

Världar kan flyttas fram och tillbaka: Calcite läser och skriver vanillas format, regionfilerna, `level.dat`, spelardata och resten, så en värld kan flyttas från vanilla till Calcite och tillbaka. Ha ändå en säkerhetskopia: Calcite är inte släppt än.

En värld från Paper 26.4.1 öppnas som den är. Paper sparar seeden, spelreglerna, vädret, tiden, den kringvandrande handlaren och de schemalagda funktionerna i varje dimensions mapp, och Calcite använder Overworlds för hela världen. Papers egna filer lämnas som de är.

Calcite uppgraderar en värld från en äldre version som vanilla uppgraderar den, med vanillas datarättningar från 1.9 och framåt. Som vanilla läser den allt äldre som om det kom från 1.9. En värld som fortfarande är i McRegion-formatet, från före 1.2, öppnas inte.

## Datapaket {#data-packs}

En världs datapaket, i dess mapp `datapacks`, läses in som vanilla läser in dem, med sina overlays och filter, och datapaket för världsgenerering som Terralith och Terratonic genererar som de gör i vanilla. Vanillas egen data kommer från Mojangs klient-jar, läst från ett installerat spel eller nedladdad första gången. Calcite innehåller ingen kod eller några resurser från Mojang.

## Avsiktliga skillnader {#deliberate-differences}

Varje ställe där Calcite avsiktligt skiljer sig från vanilla finns listat, med de riggfall det täcker, så att en rättning aldrig döljer ett fel och ett fel aldrig går igenom som en rättning. Var och en är en bugg i vanilla som Calcite rättar (`bug`), en exploit som stängs (`exploit`), något där Calcite gör mer än vanilla (`feature`), Calcite som säger vad det är (`identity`), en genväg som spelare inte kan märka men riggen kan (`performance`), eller vanilla som beror på sin JVM eller sitt system (`platform`).

<!-- differences -->

Listan, med fallen för varje skillnad, finns i [`rig/differences/`](../../../../../rig/differences/README.md).
