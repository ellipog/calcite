---
title: Slik forhåndsgenererer du chunker
description: Forhåndsgenerer chunkene i en Minecraft-verden med /pregen før spillerne utforsker den, så de slipper å vente på nytt terreng. Underkommandoene er de samme som i Chunky-modden.
---

# Slik forhåndsgenererer du chunker

Calcite kan generere chunkene i et område på forhånd, slik Chunky-modden gjør, så spillere som utforsker der, aldri må vente på verdensgenerering. Det er innebygd, så du trenger ikke installere noe. Kommandoen er `/pregen`, med de samme underkommandoene som i Chunky, så det du kan fra før, gjelder fortsatt. Bare konsollen og operatører på nivå 4 kan bruke den, fordi den kan holde alle generatortrådene opptatt i timevis.

## Kom raskt i gang {#quick-start}

```
pregen radius 5000
pregen start
```

Det genererer alle chunker innenfor 5 000 blokker fra 0, 0 i et kvadrat, i dimensjonen du er i, eller i Oververdenen hvis du bruker konsollen. Konsollen forteller hvordan det går hvert 5. sekund, og dashboardet viser hvor langt det har kommet, og hvor fort det går:

```
Forhåndsgenerering i minecraft:overworld: 36 466 av 62 500 chunker (58,35 %), 2 071 i sekundet, 19 s brukt, 13 s igjen, ved 63, 30
Forhåndsgenerering i minecraft:overworld er ferdig: 62 500 chunker på 31 s, 1 956 i sekundet
```

## Velg hva som skal genereres {#choosing-what-to-generate}

Hver spiller, og konsollen, har sitt eget utvalg. Det starter som standardvalget i Chunky: et kvadrat på 500 blokker rundt 0, 0, region for region. Utvalget til en spiller blir glemt når spilleren forlater serveren. Disse kommandoene endrer utvalget, og neste `pregen start` bruker det:

| Kommando | Hva den gjør |
| --- | --- |
| `pregen dimension <dimension>` | Dimensjonen, for eksempel `minecraft:the_nether`. `pregen world <dimension>` fra Chunky virker også. Før den er satt, er det dimensjonen du er i. |
| `pregen center [<x> <z>]` | Midtpunktet, i blokker. Uten `x` og `z` er det der du står. |
| `pregen spawn` | Midtpunktet på spawn i verdenen. |
| `pregen radius <radius> [<radius_z>]` | Radiusen, i blokker. Et rektangel eller en ellipse kan ha en annen radius langs `z`. |
| `pregen shape <shape>` | `square`, `rectangle`, `circle`, `ellipse`, `diamond`, `triangle`, `pentagon`, `hexagon` eller `star`. Den første spissen på en trekant, femkant, sekskant eller stjerne peker mot nord. |
| `pregen pattern <pattern>` | Rekkefølgen chunkene genereres i: `region`, 32 × 32 chunker fra én regionfil om gangen, som skriver hver fil i én omgang og er raskest; `concentric`, kvadratiske ringer utover fra midtpunktet; `spiral`, én spiral utover fra det; eller `loop`, rad for rad. |
| `pregen worldborder` | Et kvadrat på størrelse med den største world borderen du kan ha, uansett hva den er satt til i verdenen: 29 999 984 blokker rundt 0, 0. |
| `pregen selection` | Viser hva utvalget er nå, og hvor mange chunker det inneholder. |

En chunk er med i området når midten av den ligger innenfor formen.

## Kjør oppgaver {#running-tasks}

| Kommando | Hva den gjør |
| --- | --- |
| `pregen start` | Begynner å generere utvalget. Hver dimensjon kan ha én oppgave om gangen. |
| `pregen pause` | Setter alle oppgaver på pause. Chunkene som er under arbeid, blir ferdige først. |
| `pregen continue` | Fortsetter alle oppgaver som står på pause. |
| `pregen cancel` | Avbryter alle oppgaver. |
| `pregen progress` | Viser hvordan det går med hver oppgave. |
| `pregen quiet <seconds>` | Hvor ofte konsollen får vite hvordan det går med oppgavene: hvert 5. sekund til du endrer det. |
| `pregen silent` | Slår av disse fremdriftslinjene, eller slår dem på igjen. Det gjelder også dem i chatten til spilleren som startet en oppgave. Start, fullføring, pause og avbrudd meldes fortsatt. |

Spilleren som startet en oppgave, får beskjed i chatten hver gang en ny tidel er ferdig, og når den er fullført. Operatører får beskjed når en oppgave starter, settes på pause, fortsetter eller avbrytes, slik vanilla varsler dem om andre kommandoer.

## Slik virker det {#how-it-works}

En oppgave holder opptil 1 024 chunker samtidig. Når ingen er pålogget, holder den i stedet 64 for hver generatortråd, men minst 192 og høyst 1 536. Den laster hver chunk med sin egen ticket og slipper den når chunken er ferdig generert og har fått lys. Deretter lagres chunken og lastes ut, slik at minnebruken holder seg flat uansett hvor stort området er. En chunk som allerede er lagret ferdig generert, blir lest, ikke generert på nytt.

Oppgavene overlever omstarter og krasj. Hvor langt hver oppgave har kommet, lagres i `data/calcite/pregen.dat` i verdenen: når den starter, settes på pause, fortsetter, avbrytes eller blir ferdig, hvert 30. sekund mens den kjører, og hver gang verdenen lagres. Når serveren starter, fortsetter hver oppgave der den var, og den står på pause hvis den sto på pause. Chunkene den holdt på med da den stoppet, blir generert på nytt eller lest.

Slås en plugin som genererer chunkene i en dimensjon av, settes oppgaven der på pause, og du får beskjed. Rett feilen i pluginen, start serveren på nytt og kjør `pregen continue`.

Spillerne går først. Mens chunkene til en spiller lastes i dimensjonen, for eksempel når spilleren kobler til eller reiser inn i nytt terreng, starter ikke oppgaven på nye chunker, og fremdriftslinjen viser `viker for spillerne`. Den fortsetter når chunkene til spilleren er på plass. På testmaskinen vår hadde en ekte klient som koblet til med render distance 32, fått 90 % av chunkene sine etter 2,8 s uten forhåndsgenerering, og etter 3,5 til 3,7 s med en forhåndsgenerering i gang.

En forhåndsgenerert chunk er den chunken en spiller som gikk dit, ville ha generert, bortsett fra detaljer som malm og klumper av granitt. De avhenger av rekkefølgen chunkene genereres i, som i vanilla, og kan være annerledes der to forhåndsgenereringer møtes, eller der en ble startet på nytt.

På testmaskinen vår, med 32 tråder, forhåndsgenereres Oververdenen i en ny verden med omtrent 2 000 chunker i sekundet: en radius på 2 000 blokker, 62 500 chunker, tar 31 sekunder, og serveren bruker høyst 764 MB. Det går like fort som Calcite genererer chunker, så det går raskere med flere kjerner. `chunk-workers` i calcite.properties bestemmer hvor mange tråder som genererer chunker.

[Kalkulatoren for forhåndsgenerering](https://calcitemc.com/nb/pregeneration-calculator) viser antall chunker, tid og diskplass for en radius eller verdensgrense.

## Med et skjermkort {#with-a-graphics-card}

Et skjermkort kan regne ut det meste av terrenget i hver nye chunk: steinen, hulene og vannet og lavaen i dem. Prosessoren tar seg fortsatt av biomer, overflaten, malm, strukturer, planter og lys. Med serveren på fire kjerner av en Core i9-13900K tok et RTX 4090 over 5 til 10 % av prosessorens arbeid med å forhåndsgenerere Oververdenen. Det tar over mer der terrenget er en større del av arbeidet. Den lille grafikken som er innebygd i en prosessor, kan være for treg til å hjelpe.

Dette er av til `gpu-worldgen` i calcite.properties sier noe annet:

| `gpu-worldgen` | Når skjermkortet brukes |
| --- | --- |
| `off` | Aldri. Dette er standard. |
| `pregen` | Mens `/pregen` kjører. Kortet slippes ett minutt etterpå, og chunkene genereres på prosessoren igjen. |
| `always` | Til alle nye chunker, også mens noen spiller. |

Vil du generere en verden før du åpner serveren, setter du `gpu-worldgen=pregen`, starter serveren og kjører `pregen start` fra konsollen før noen blir med. Du trenger ikke endre noe tilbake etterpå: Når oppgaven er ferdig, bruker ikke serveren skjermkortet lenger.

Chunkene er de samme med og uten skjermkort. Før Calcite bruker et kort, får det noen tusen regnestykker, og blir et av svarene et annet enn prosessorens, brukes det ikke. Deretter regner kortet ut hver chunk to ganger, og prosessoren regner også ut de første 16 og deretter én av 16. Hvis to svar for samme chunk er forskjellige, brukes ikke kortet igjen før serveren er startet på nytt, og det står i loggen. Slik oppdages et kort som gjør feil av og til, før en feil chunk havner i verdenen. Et kort som gjør samme feil begge gangene, oppdages først når prosessoren også regner ut den chunken, så det kan rekke å bli noen feil chunker før det. Loggen sier da hvilke regionfiler som har chunker kortet har laget, så du kan generere dem på nytt. Ikke bruk et kort som er ustabilt eller overklokket for hardt.

Kortet må ha en driver med OpenCL, som følger med den vanlige skjermkortdriveren på Windows og kan være en egen pakke på Linux, og dobbel presisjon, som Apples ikke har. Det er prøvd med ett NVIDIA-kort og ett AMD-kort. Har maskinen flere, velger `gpu-worldgen-device` et av dem etter en del av navnet, for eksempel `nvidia`. Første gang bruker driveren noen sekunder på å kompilere det den skal kjøre, og imens genererer prosessoren chunkene.

Ingenting venter på skjermkortet. En chunk det ikke rekker, genereres på prosessoren. Finnes det ikke noe skjermkort eller noen driver, sier serveren hvorfor og genererer alt på prosessoren. Driveren kjører i en egen prosess, så serveren fortsetter selv om den krasjer eller henger: Den prøver kortet igjen etter noen sekunder og lar det være etter tre feil på rad.

Noen chunker genereres alltid på prosessoren: de som ligger inntil chunker fra en eldre versjon og blandes med dem, og de i en dimensjon der datapakken bruker noe skjermkortet ikke kan regne ut nøyaktig. Med noen datapakker gjør kortet bare en del av terrenget i en dimensjon, og sparer mindre. Når en dimensjon holdes utenfor eller bare gjøres delvis, står det i loggen, sammen med grunnen.
