<img src="../../assets/logo/calcite-banner.png" alt="Calcite" width="100%">

<p align="center">
  <a href="../../README.md">English</a> · <a href="README.zh-CN.md">简体中文</a> · <a href="README.ja.md">日本語</a> · <a href="README.es.md">Español</a> · <a href="README.pt-BR.md">Português</a> · <strong>Norsk</strong> · <a href="README.sv.md">Svenska</a>
</p>

<p align="center">
  <a href="https://calcitemc.com/discord"><img alt="Discord" src="https://img.shields.io/badge/Discord-5865F2?logo=discord&amp;logoColor=white"></a>
</p>

En server for Minecraft Java Edition 26.4.1, skrevet fra bunnen av i [Calx](https://calxlang.com).

## Status

**Fase 7 er i gang.** Nå utvikler vi støtte for plugins. Native Calx-plugins (som kjører direkte på maskinen) og WebAssembly-plugins i sandbox bruker samme API, `calcite_v1`. Plugins kan allerede lagre data, planlegge oppgaver, sende meldinger og endre spillernes inventar. Vi jobber videre med hendelser i spillet, hot reload og pluginkatalogen.

**Fase 0 til 6 er godkjent.** Du kan koble til med vanilla-klienten i online-modus og bruke signert chat. [Orakelriggen](../../rig/README.md) sammenligner opptak av spilløkter med vanilla. Det gjelder blant annet mob-AI, redstone, væsker, kamp, items og kommandoer.

**Parallell kjøring.** Verdensgenerering, lysberegning, lesing og skriving av chunker, koding av pakker, komprimering og lagring skjer utenfor tick-tråden. Når serveren kjører, behandler den fortsatt hele verdenen som én region i hver tick. Vi jobber med å simulere flere regioner samtidig.

## Benchmarks

Disse [målingene](../../bench/README.md) er gjort på en i9-13900K på Linux. Vanilla-verdensgenerering (Calcite og Pumpkin) og lysberegning ble kjørt på Minecraft 26.4.1, mens sammenligningen med Terralith og Terratonic og Java-referansene er fra 26.3.

- **Verdensgenereringen er lik vanilla.** Oververdenen, Nether og Enden består testene for verdensgenerering på riggens rutenett av seeds. Med Terralith og Terratonic har hver eneste av 264 utvalgte chunker det som må være likt vanilla. Blokkene som er ulike, er de som avhenger av rekkefølgen chunkene blir dekorert i, og den ligger ikke fast i vanilla heller.
- **Verdener kan flyttes begge veier** mellom vanilla og Calcite. Verdensgenerering, lysberegning og lesing og skriving av chunker gir helt like resultater på én tråd og på mange, ut fra den samme inndataloggen.
- **Generering:** I [benchmarken for verdensgenerering](../../bench/README.md#worldgen-benchmark) (Linux, median av 3 roterende runder), uten datapacks på Minecraft 26.4.1, forhåndsgenererer Calcite 599,2 chunker i sekundet gjennom hele serveren på én tråd, 3 720,7 på 8 og 5 538,9 på 32 (mot 128,8, 518,9 og 1 346,2 for Pumpkin på 26.4.1, og 26.3-tallene for C2ME på 82,8, 664,6 og 1 265,4, Paper på 90,1, 668,2 og 796,9, og vanilla på 63,1, 229,6 og 253,0). Med Terralith og Terratonic på 26.3, satt opp slik C2ME setter opp sin egen benchmark, klarer Calcite 239,5, 1 398,0 og 1 771,6 (mot 57,2, 442,8 og 848,7 for C2ME, 60,9, 369,3 og 398,7 for Paper, og 40,4, 86,5 og 90,2 for vanilla).
- **En ekte klient:** Når Mojangs klient kommer inn i en ny verden med render distance 32, har den alle 3 725 chunkene på 3,2 s. Når den flyr 25 ganger så fort som i vanilla, 269 blokker i sekundet, har den i snitt 98,4 % av synsfeltet sitt og aldri under 93,6 %.
- **Minne:** Serveren bruker 176 MiB når den går på tomgang, 791 MiB med én spiller som står stille med render distance 32, og høyst 1 365 MiB mens den spilleren flyr i 25 ganger vanilla-fart.
- **Lys** beregnes 2,4 til 3,7 ganger så fort som med lysmotoren i vanilla på terrengtestene i riggen, med nøyaktig det samme lyset ned til hver nibble.

Oppgavenumre som CAL-163 for Calcite og CLX-580 for Calx i dokumentasjonen og commitene er interne. Meld fra om feil og ønsker i [GitHub Issues](https://github.com/ellipog/calcite/issues). [Byggeplanen](../PLAN.md) viser kravene til hver fase.

## Last ned

Det finnes ingen utgivelse ennå. Hver natt blir den nyeste commiten som besto testene, bygd for Windows, Linux og macOS (x86-64 og ARM64): [calcitemc.com/download](https://calcitemc.com/nb/download) eller [GitHub Releases](https://github.com/ellipog/calcite/releases) (de siste 30 dagene med daterte nightly-versjoner og endringslogger, pluss vedlikeholdsversjoner for eldre Minecraft-versjoner). Dette er utviklingsversjoner, så ta sikkerhetskopi av verdenen før du åpner den med en av dem. På Linux trenger serveren glibc og libcurl med CA-sertifikater, noe som mangler i minimale containerimages ([hva du må installere](https://calcitemc.com/nb/docs/start#download-a-nightly)). [Kom i gang](nb/docs/guide/start.md) forklarer hvordan du starter en av dem, eller bygger den selv.

## Dokumentasjon

- [Kjøre Calcite](nb/docs/guide/README.md): bygge og starte en server, innstillingene, proxyer, konsollen, opptak og flytting av verdener
- [Docker og serverpaneler](nb/docs/guide/docker.md) – Docker-imaget, Docker Compose og egg for Pterodactyl og Pelican
- [Byggeplan](../PLAN.md): faser, oppgaver og krav
- [Beslutningslogg](../decisions.md): alt som er bestemt, og hvorfor
- [Forhåndsgenerere chunker](nb/docs/pregen.md): `/pregen`, Chunky innebygd
- [Skriv din første Calx-plugin](nb/docs/plugins/first-plugin.md) · [Pakk en plugin](nb/docs/plugins/packaging.md) · [API-referanse](nb/docs/plugins/api/README.md)
- [Kildekode](../../src/README.md): Calx-modulene til Calcite og testene deres
- [Orakelriggen](../../rig/README.md): hvordan Calcite sjekkes mot vanilla, bit for bit
- [Benchmarks](../../bench/README.md): serveren målt med 100 spillere, per commit. Generering av en verden med Terralith og Terratonic, ved siden av vanilla, Paper og C2ME, og uten pakkene ved siden av Pumpkin, vanilla, Paper og C2ME. Mojangs egen klient som kommer inn og flyr, med minnebruken til serveren. Lysmotoren sammenlignet med den i vanilla
- [Datagenerator og tabeller](../../oracle/datagen/README.md): tabellene som kodegenereringen i Calcite leser, generert fra jar-filen
- [Nettsiden](../../site/README.md): den offentlige nettsiden og merkevareguiden, bygd fra filene ovenfor

## Lisens

Calcite er åpen kildekode under [MIT-lisensen](../../LICENSE).

Plugin-API-et og eksempelpluginene er MIT, så plugins kan bruke hvilken lisens som helst. Calx, språket Calcite er skrevet i, er også MIT. [NOTICE](../../NOTICE) lister opp alt som har andre lisenser, og [CONTRIBUTING](../../CONTRIBUTING.md) forklarer hvordan du kan bidra.

Calcite inneholder ingen kode eller ressurser fra Mojang. Serveren leser dataene til vanilla fra Mojangs offisielle klient-jar: fra kopien til spillet hvis det er installert, og ellers ved å laste ned bare den delen av jar-filen som inneholder dataene, første gang den starter.
