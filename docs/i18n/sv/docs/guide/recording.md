---
title: Inspelning och uppspelning
description: Spela in serverns indata och spela upp dem deterministiskt.
---

# Inspelning och uppspelning

Calcite kan spela in allt som kommer in till servern utifrån och spela upp det igen. En bugg som en spelare hittat kan spelas upp på samma tick, med samma paket, hur många gånger du vill, och spelas upp igen med en rättning för att se att den är borta.

## Spela in {#record}

I `calcite.properties`:

```properties
record-inputs=true
```

Varje start skriver då en ny indatalogg i `recordings/`, namngiven efter dagen: `2026-10-28-1.inputs`, sedan `-2` och så vidare. Den innehåller vad nätverket gav servern och när, varje tick, klockan, de slumpbytes servern drog, Mojangs svar, varje rad som skrevs i konsolen och vad servern läste av världens filer, i den ordning servern bad om dem, med en hash av varje paket den skickade och varje rad den loggade.

Med pluginer inlästa innehåller den också vad klockan bestämde om deras anrop, under ticken och när de läses in och laddas ur: vilka som fick slut på tid, vilka som hoppades över för att deras plugin hade använt upp sin tid för ticken, och när varje fel kom. En uppspelning följer dessa, inte sin egen klocka, så den stoppar, hoppar över och inaktiverar pluginer vid samma anrop på en snabbare eller långsammare dator. Pluginer kan inte laddas om under drift medan servern spelar in.

En plugin med behörigheten `world_files`, till exempel en som gör säkerhetskopior, läser hela världar. Loggen har bara hur många byte varje sådan läsning gav och deras kontrollsumma. En uppspelning kan inte ge pluginen innehållet, så den säger till när den kommer till en sådan läsning och är inte längre densamma därifrån.

En egen tråd skriver loggen efter varje varv i loopen, så ticken väntar aldrig på disken. Inspelningen kostar ungefär en mikrosekund för varje skickad chunk på 7 kB, för att hasha den. När den är av kostar den ingenting.

Loggen innehåller det spelarna skickade och serverns privata nyckel. Behåll den för dig själv.

## Spela upp {#replay}

Starta servern i samma mapp med loggen:

```sh
./calcite --replay recordings/2026-10-28-1.inputs
```

Den körs utan nätverk, får det loggen innehåller överallt där den skulle ha frågat omvärlden, och kontrollerar att den skickar och loggar det den gjorde:

```text
Replayed recordings/2026-10-28-1.inputs: 55 ticks, 8 packets and lines compared, 0 different
```

En uppspelning som går en annan väg stannar vid den första skillnaden och säger var, till exempel `at tick 5, connection 2 was sent packet 0x02 of 40 bytes, where the recording sent connection 2 packet 0x03 of 3 bytes`.

Filerna som servern läser när den startar finns inte i loggen, så spela upp med samma inställningar och värld. En uppspelning skriver ingenting till världen och loggar bara till konsolen.

Pluginvärdens separata väg för uppspelning beskrivs i [Asynkron I/O](../plugins/async-io.md).

## Varför det fungerar {#why-it-works}

Serverns tick är deterministisk: med samma indata, i samma ordning, gör den samma sak, på en tråd eller många. Allt som kommer utifrån går genom ett ställe, som loggen spelar in och som en uppspelning ersätter. Varje nätverkstest i Calcites egen testsvit spelar in sitt scenario och spelar upp det, så varje väg som testerna tar kontrolleras för att spelas upp exakt.
