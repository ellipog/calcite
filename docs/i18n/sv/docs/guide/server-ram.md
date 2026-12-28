---
title: Hur mycket RAM behöver en Minecraft-server?
description: Hur mycket minne en Minecraft-server använder på Calcite och vanilla, uppmätt med 1 till 20 spelare, hur mycket Paper rekommenderar och vad som använder mest.
---

# Hur mycket RAM behöver en Minecraft-server?

Det beror mest på hur mycket av världen som är inläst: hur långt spelarna ser och hur långt ifrån varandra de är.

## Calcite {#calcite}

Calcite är inte ett Java-program, så du behöver inte ställa in hur mycket minne det får. Calcite tar det som behövs och lämnar tillbaka det när spelare loggar ut.

Calcite 1.0.0 på Linux med 4 processortrådar, i en ny värld med renderingsavstånd 10:

| Inloggade spelare | Använt minne | Kördes med en gräns på |
| --- | --- | --- |
| 1 | 300 MiB | 512 MiB |
| 20 på samma ställe | 320 MiB | 512 MiB |
| 5, långt ifrån varandra | 800 till 900 MiB | 1 GiB |
| 10, långt ifrån varandra | 1,2 till 1,3 GiB | 2 GiB |
| 20, långt ifrån varandra | 1,9 till 2,2 GiB | 3 GiB. Med 2 GiB tog minnet slut |

Utan någon inloggad använde servern 105 MiB.

Spelarna var bottar som gick omkring. De som var långt ifrån varandra var utspridda över 6 000 block ny terräng, så var och en hade sin egen del av världen inläst och ingen delade något. Det fanns inga pluginer, och processorn var en i9-13900K. Med alla dess 32 trådar tog 20 spelare långt ifrån varandra 2,2 till 2,6 GiB.

- **Ha minne över till en omstart.** Den nya servern startar innan den gamla stoppas, så under några sekunder körs två. Med 10 spelare långt ifrån varandra på 32 trådar steg minnesanvändningen från 1,6 till 2,3 GiB under en omstart.
- **Se vad servern använder just nu** med `tps` i konsolen.

### Använd mindre när ingen är inloggad {#use-less-while-nobody-is-online}

På Linux och macOS ställer du in det här i `calcite.properties`:

```properties
deep-sleep=true
```

Servern stängs av när ingen har varit inloggad på en minut och startar igen när någon ansluter. I viloläge på Linux använder den mindre än 1 MB. Världen står still under tiden. Se [Viloläge](../hosting.md#deep-sleep).

## Paper och andra Java-servrar {#paper-and-other-java-servers}

Hur mycket en Java-server får ställer du in med `-Xms` och `-Xmx`, med samma värde på båda:

```sh
java -Xms6G -Xmx6G -jar paper.jar --nogui
```

Servern fyller allt det medan den körs, behåller det när spelare loggar ut och behöver mer utöver det. Mojangs server för 26.4.1, med samma bottar på samma 4 trådar:

| Inloggade spelare | `-Xmx` | Använt minne |
| --- | --- | --- |
| 1 | `1G` | 1,4 GiB |
| 20 på samma ställe | `1G` | 1,4 GiB |
| 5, långt ifrån varandra | `1G` | 1,6 GiB |

[Papers dokumentation](https://docs.papermc.io/paper/aikars-flags/) rekommenderar minst 6 till 10 GB, hur få spelarna än är. För ett modpack ser du vad som står på modpackets sida.

- **Ge den inte allt.** Paper rekommenderar en `-Xmx` som är 1 000 till 1 500 MB lägre än det du får av din hostingleverantör, alltså `-Xmx6500M` på en server med 8 GB.
- **Mer är inte alltid bättre.** När servern har vad den behöver hjälper extra minne inte mot lagg.

## Vad som använder mest {#what-uses-the-most}

- **Renderingsavstånd.** Vid 10 har varje spelare 473 chunkar omkring sig. Vid 16 är det 1 057. Sänk `view-distance` i `server.properties` först.
- **Spelare långt ifrån varandra.** Var och en behöver sin egen del av världen. 20 spelare på samma ställe tog ungefär lika mycket som en.
- **Moddar och pluginer.** Kontrollera vad var och en uppger att den behöver.

Om servern laggar men har minne kvar hjälper inte mer minne. Titta på [profileraren](profiling.md) i stället.
