---
title: Så förgenererar du chunkar
description: Förgenerera chunkarna i en Minecraft-värld med /pregen innan spelarna utforskar den, så att de slipper vänta på ny terräng. Underkommandona är desamma som i modden Chunky.
---

# Så förgenererar du chunkar

Calcite kan generera chunkarna i ett område i förväg, som modden Chunky gör, så att spelare som utforskar där aldrig behöver vänta på världsgenereringen. Det är inbyggt, så det finns inget att installera. Kommandot är `/pregen`, med Chunkys underkommandon, så de fungerar likadant. Bara konsolen och operatörer på nivå 4 kan använda det, eftersom det kan hålla alla generatortrådar upptagna i timmar.

## Snabbstart {#quick-start}

```
pregen radius 5000
pregen start
```

Det genererar varje chunk inom 5 000 block från 0, 0 i en kvadrat, i den dimension du är i, eller i Övervärlden från konsolen. Konsolen berättar hur det går var 5:e sekund, och panelen visar hur långt det har kommit och hur snabbt det går:

```
Förgenerering i minecraft:overworld: 36 466 av 62 500 chunkar (58,35 %), 2 071 per sekund, 19 s har gått, 13 s kvar, vid 63, 30
Förgenereringen i minecraft:overworld är klar: 62 500 chunkar på 31 s, 1 956 per sekund
```

## Välj vad som ska genereras {#choosing-what-to-generate}

Varje spelare, och konsolen, har ett eget urval. Det börjar som Chunkys standard: en kvadrat 500 block runt 0, 0, region för region. En spelares urval glöms när spelaren lämnar. De här kommandona ändrar det, och nästa `pregen start` använder det:

| Kommando | Vad det gör |
| --- | --- |
| `pregen dimension <dimension>` | Dimensionen, till exempel `minecraft:the_nether`. Chunkys `pregen world <dimension>` fungerar också. Tills den är vald är det den dimension du är i. |
| `pregen center [<x> <z>]` | Mittpunkten, i block. Utan `x` och `z` är det där du står. |
| `pregen spawn` | Mittpunkten vid världens spawnpunkt. |
| `pregen radius <radius> [<radius_z>]` | Radien, i block. En rektangel eller en ellips kan ha en annan längs `z`. |
| `pregen shape <shape>` | `square`, `rectangle`, `circle`, `ellipse`, `diamond`, `triangle`, `pentagon`, `hexagon` eller `star`. Den första spetsen på en triangel, femhörning, sexhörning eller stjärna pekar mot norr. |
| `pregen pattern <pattern>` | I vilken ordning chunkarna genereras: `region`, en regionfils 32 × 32 chunkar åt gången, vilket skriver varje fil i ett svep och är snabbast; `concentric`, kvadratiska ringar ut från mitten; `spiral`, en spiral ut från den; eller `loop`, rad för rad. |
| `pregen worldborder` | En kvadrat lika stor som den vidaste världsgränsen, 29 999 984 block runt 0, 0, vad världens egen gräns än är satt till. |
| `pregen selection` | Säger vad urvalet är nu och hur många chunkar det innehåller. |

En chunk är med i området när dess mitt ligger inom formen.

## Köra uppgifter {#running-tasks}

| Kommando | Vad det gör |
| --- | --- |
| `pregen start` | Börjar generera urvalet. Varje dimension kan ha en uppgift åt gången. |
| `pregen pause` | Pausar alla uppgifter. De chunkar som är på gång blir klara först. |
| `pregen continue` | Fortsätter med alla pausade uppgifter. |
| `pregen cancel` | Avbryter alla uppgifter. |
| `pregen progress` | Säger hur det går för varje uppgift. |
| `pregen quiet <seconds>` | Hur ofta konsolen får veta hur det går för uppgifterna: var 5:e sekund tills det ändras. |
| `pregen silent` | Stänger av förloppsraderna, även dem i chatten hos spelaren som startade en uppgift, eller sätter på dem igen. Start, avslut, paus och avbrott sägs fortfarande. |

Spelaren som startade en uppgift får veta det i chatten varje gång ytterligare en tiondel är klar, och när den är färdig. Operatörer får veta när en uppgift startar, pausas, fortsätter eller avbryts, som vanilla berättar om andra kommandon.

## Så fungerar det {#how-it-works}

En uppgift håller upp till 1 024 chunkar åt gången, eller, när ingen är inloggad, 64 för varje generatortråd, från 192 till 1 536. Den läser in var och en med en egen biljett (ticket) och släpper den när chunken är helt genererad och belyst. Chunken sparas sedan och laddas ur, så minnet ligger stilla hur stort området än är. En chunk som redan är sparad som helt genererad läses in i stället för att genereras igen.

Uppgifter överlever omstarter och krascher. Hur långt var och en har kommit sparas i världens `data/calcite/pregen.dat`: när den startar, pausas, fortsätter, avbryts eller blir klar, var 30:e sekund medan den körs, och varje gång världen sparas. När servern startar fortsätter varje uppgift där den var, pausad om den var pausad. De chunkar den arbetade med när den stoppades genereras igen eller läses in.

Om en plugin som genererar en dimensions chunkar stängs av pausas uppgiften där, och du får veta det. Åtgärda felet i pluginen, starta om servern och kör `pregen continue`.

Spelarna går först. Medan en spelares chunkar läses in i dimensionen, när spelaren ansluter eller reser in i ny terräng, startar en uppgift inga nya chunkar, och förloppsraden säger `viker för spelarna`. Den fortsätter när spelarens chunkar är på plats. På vår testdator hade en riktig klient som anslöt med renderingsavstånd 32 fått 90 % av sina chunkar efter 2,8 s utan förgenerering, och efter 3,5 till 3,7 s med en förgenerering igång.

En förgenererad chunk är den chunk som en spelare som gick dit skulle ha genererat, bortsett från detaljer som malm och klumpar av granit. De beror på i vilken ordning chunkarna genereras, som i vanilla, och kan skilja sig där två förgenereringar möts eller där en startades om.

På vår testdator, med 32 trådar, förgenereras Övervärlden i en ny värld med ungefär 2 000 chunkar per sekund: en radie på 2 000 block, 62 500 chunkar, tar 31 sekunder, och servern använder högst 764 MB. Det går lika snabbt som Calcite genererar chunkar, så det går snabbare med fler kärnor. `chunk-workers` i calcite.properties anger hur många trådar som genererar chunkar.

[Kalkylatorn för förgenerering](https://calcitemc.com/sv/pregeneration-calculator) visar antal chunkar, tid och diskutrymme för en radie eller världsgräns.

## Med ett grafikkort {#with-a-graphics-card}

Ett grafikkort kan räkna ut det mesta av terrängen i varje ny chunk: stenen, grottorna och vattnet och lavan i dem. Processorn sköter fortfarande biomer, markytan, malm, strukturer, växter och ljus. Med servern på fyra kärnor av en Core i9-13900K tog ett RTX 4090 över 5 till 10 % av processorns arbete med att förgenerera Övervärlden. Det tar över mer där terrängen är en större del av arbetet. Den lilla grafikdelen som är inbyggd i en processor kan vara för långsam för att hjälpa.

Det är avstängt tills `gpu-worldgen` i calcite.properties säger något annat:

| `gpu-worldgen` | När grafikkortet används |
| --- | --- |
| `off` | Aldrig. Det är standard. |
| `pregen` | Medan `/pregen` körs. Kortet släpps en minut efteråt, och chunkarna genereras på processorn igen. |
| `always` | Till alla nya chunkar, även medan någon spelar. |

Om du vill generera en värld innan du öppnar servern sätter du `gpu-worldgen=pregen`, startar servern och kör `pregen start` från konsolen innan någon ansluter. Du behöver inte ändra tillbaka något efteråt: när uppgiften är klar använder servern inte längre grafikkortet.

Chunkarna är desamma med och utan grafikkort. Innan Calcite använder ett kort får det räkna några tusen tal, och blir något svar ett annat än processorns används det inte. Därefter räknar kortet ut varje chunk två gånger, och processorn räknar också ut de första 16 och sedan en av 16. Om två svar för samma chunk skiljer sig åt används kortet inte igen förrän servern har startats om, och det står i loggen. Så upptäcks ett kort som gör fel ibland innan en felaktig chunk hamnar i världen. Ett kort som gör samma fel båda gångerna upptäcks först när processorn också räknar ut den chunken, så det kan hinna bli några felaktiga chunkar innan dess. Loggen säger då vilka regionfiler som har chunkar som kortet har gjort, så att du kan generera dem på nytt. Använd inte ett kort som är instabilt eller för hårt överklockat.

Kortet behöver en drivrutin med OpenCL, som följer med den vanliga grafikdrivrutinen på Windows och kan vara ett eget paket på Linux, och dubbel precision, som Apples inte har. Det har provats med ett NVIDIA-kort och ett AMD-kort. Har datorn flera väljer `gpu-worldgen-device` ett av dem efter en del av namnet, till exempel `nvidia`. Första gången tar det några sekunder för drivrutinen att kompilera det den ska köra, och under tiden genererar processorn chunkarna.

Ingenting väntar på grafikkortet. En chunk som det inte hinner med genereras på processorn. Finns det inget grafikkort eller ingen drivrutin säger servern varför och genererar allt på processorn. Drivrutinen körs i en egen process, så servern fortsätter även om den kraschar eller hänger sig: den provar kortet igen efter några sekunder och låter det vara efter tre fel i rad.

Vissa chunkar genereras alltid på processorn: de som ligger intill chunkar från en äldre version och blandas med dem, och de i en dimension vars datapaket använder något som grafikkortet inte kan räkna ut exakt. Med vissa datapaket gör kortet bara en del av terrängen i en dimension och sparar mindre. När en dimension lämnas utanför eller bara görs till en del står det i loggen, tillsammans med orsaken.
