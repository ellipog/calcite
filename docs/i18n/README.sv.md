<img src="../../assets/logo/calcite-banner.png" alt="Calcite" width="100%">

<p align="center">
  <a href="../../README.md">English</a> · <a href="README.zh-CN.md">简体中文</a> · <a href="README.ja.md">日本語</a> · <a href="README.es.md">Español</a> · <a href="README.pt-BR.md">Português</a> · <a href="README.nb.md">Norsk</a> · <strong>Svenska</strong>
</p>

<p align="center">
  <a href="https://calcitemc.com/discord"><img alt="Discord" src="https://img.shields.io/badge/Discord-5865F2?logo=discord&amp;logoColor=white"></a>
</p>

En server för Minecraft Java Edition 26.4.1, skriven från grunden i [Calx](https://calxlang.com).

## Status

**Fas 7 pågår: stöd för pluginer är under utveckling.** Native Calx-pluginer (som körs direkt på datorn) och WebAssembly-pluginer i sandlåda delar samma API, `calcite_v1`. Pluginer kan redan spara data, schemalägga uppgifter, skicka meddelanden och ändra spelarnas inventarier. Arbetet fortsätter med händelser i spelet, hot reload och pluginkatalogen.

**Fas 0 till 6 har klarat sina krav.** Du kan ansluta med vanilla-klienten i onlineläge och använda signerad chatt. [Orakelriggen](../../rig/README.md) jämför inspelade spelsessioner med vanilla, bland annat mobb-AI, redstone, vätskor, strid, föremål och kommandon.

**Parallellism.** Världsgenerering, ljusberäkning, läsning och skrivning av chunkar, paketkodning, komprimering och sparande sker utanför tick-tråden. Den körande servern tickar fortfarande världen som en region. Parallell simulering av flera regioner är under utveckling.

## Benchmarks

De här [mätningarna](../../bench/README.md) är gjorda på en i9-13900K på Linux. Vanilla-världsgenerering (Calcite och Pumpkin) och ljus kördes på Minecraft 26.4.1, medan jämförelsen med Terralith och Terratonic och Java-referenserna kördes på 26.3.

- **Världsgenereringen matchar vanilla.** Övervärlden, Nether och End klarar testerna för världsgenerering på riggens rutnät av seeds. Med Terralith och Terratonic har varenda en av 264 utvalda chunkar det som måste stämma med vanilla. De block som skiljer sig är de som avgörs av i vilken ordning chunkarna dekoreras, och den ligger inte fast i vanilla heller.
- **Världar kan flyttas fram och tillbaka** mellan vanilla och Calcite, och världsgenerering, ljusberäkning och läsning och skrivning av chunkar ger identiska resultat på en tråd och på många, utifrån samma indatalogg.
- **Generering:** I [benchmarken för världsgenerering](../../bench/README.md#worldgen-benchmark) (Linux, median av 3 roterande omgångar), utan datapaket på Minecraft 26.4.1, förgenererar Calcite 599,2 chunkar per sekund genom hela servern på en tråd, 3 720,7 på 8 och 5 538,9 på 32 (mot Pumpkins 128,8, 518,9 och 1 346,2 på 26.4.1, och 26.3-referenserna för C2ME på 82,8, 664,6 och 1 265,4, Paper på 90,1, 668,2 och 796,9, och vanilla på 63,1, 229,6 och 253,0). Med Terralith och Terratonic på 26.3, konfigurerat som C2ME:s egen benchmark, klarar Calcite 239,5, 1 398,0 och 1 771,6 (mot C2ME:s 57,2, 442,8 och 848,7, Papers 60,9, 369,3 och 398,7, och vanillas 40,4, 86,5 och 90,2).
- **En riktig klient:** När Mojangs klient ansluter till en ny värld med renderingsavstånd 32 har den alla 3 725 chunkar på 3,2 s. När den flyger 25 gånger så snabbt som i vanilla, 269 block per sekund, har den i snitt 98,4 % av synfältet och aldrig under 93,6 %.
- **Minne:** Servern använder 176 MiB på tomgång, 791 MiB med en spelare som står stilla med renderingsavstånd 32, och högst 1 365 MiB medan den spelaren flyger i 25 gånger vanillas hastighet.
- **Ljus** beräknas 2,4 till 3,7 gånger så snabbt som med vanillas ljusmotor på riggens terrängtester, med exakt samma ljus ned till varje nibble.

Uppgiftsnummer i dokumentationen och i commits, som CAL-163 för Calcite och CLX-580 för Calx, är interna. Rapportera buggar och önskemål i [GitHub Issues](https://github.com/ellipog/calcite/issues). Kraven för varje fas finns i [byggplanen](../PLAN.md).

## Ladda ner

Det finns ingen utgåva ännu. Varje natt byggs den senaste commit som klarade testerna för Windows, Linux och macOS (x86-64 och ARM64): [calcitemc.com/download](https://calcitemc.com/sv/download) eller [GitHub Releases](https://github.com/ellipog/calcite/releases) (de senaste 30 dagarnas daterade nightly-versioner med ändringsloggar, plus underhållsversioner för äldre Minecraft-versioner). Det här är utvecklingsversioner, så säkerhetskopiera en värld innan du öppnar den med en av dem. På Linux behöver servern glibc och libcurl med CA-certifikat, som saknas i minimala containeravbildningar ([vad du behöver installera](https://calcitemc.com/sv/docs/start#download-a-nightly)). [Kom igång](sv/docs/guide/start.md) förklarar hur du startar en, eller bygger den själv.

## Dokumentation

- [Köra Calcite](sv/docs/guide/README.md): bygga och starta en server, dess inställningar, proxyer, konsolen, inspelning och flytt av världar
- [Docker och hostingpaneler](../guide/docker.md) (på engelska): avbildningen, Docker Compose och äggen för Pterodactyl och Pelican
- [Byggplan](../PLAN.md): faser, uppgifter och krav
- [Beslutslogg](../decisions.md): allt som är bestämt, och varför
- [Förgenerera chunkar](sv/docs/pregen.md): `/pregen`, Chunky inbyggt
- [Skriv din första Calx-plugin](../plugins/first-plugin.md) · [Paketera en plugin](../plugins/packaging.md) · [API-referens](../plugins/api/README.md) (på engelska)
- [Källkod](../../src/README.md): Calcites Calx-moduler och deras tester
- [Orakelriggen](../../rig/README.md): hur Calcite kontrolleras mot vanilla, bit för bit
- [Benchmarks](../../bench/README.md): servern tidtagen med 100 spelare, per commit; generering av en värld, med Terralith och Terratonic bredvid vanilla, Paper och C2ME, och utan dem bredvid Pumpkin, vanilla, Paper och C2ME; Mojangs egen klient som ansluter och flyger, med serverns minne; och ljusmotorn mot vanillas
- [Datagenerator och tabeller](../../oracle/datagen/README.md): tabellerna som Calcites kodgenerering läser, genererade från jar-filen
- [Webbplatsen](../../site/README.md): den offentliga webbplatsen och varumärkesguiden, byggd från filerna ovan

## Licens

Calcite är öppen källkod under [MIT-licensen](../../LICENSE).

Plugin-API:t och exempelpluginerna är MIT, så pluginer kan använda vilken licens som helst. Calx, språket som Calcite är skrivet i, är också MIT. [NOTICE](../../NOTICE) listar allt som har andra licenser, och [CONTRIBUTING](../../CONTRIBUTING.md) beskriver hur bidrag fungerar.

Calcite innehåller ingen kod eller några resurser från Mojang. Servern läser vanillas data från Mojangs officiella klient-jar: från spelets kopia om det är installerat, och annars genom att ladda ner bara den del av jar-filen som innehåller datan, första gången den startar.
