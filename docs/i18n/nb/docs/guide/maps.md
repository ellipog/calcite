---
title: Kart over verdener og generatorer
description: Tegn en lagret verden eller terrenget fra en generator som PNG, ovenfra, i snitt eller i 3D, sjekk at en generator lager de samme chunkene hver gang, og sammenlign bildene i CI.
---

# Kart over verdener og generatorer

Tre kommandoer viser terreng uten å starte en server eller spillet:

| Kommando | Hva den gjør |
| --- | --- |
| `calcite --render WORLD` | Tegner en lagret verden. |
| `calcite --render-generator PLUGIN` | Tegner terrenget som generatoren i en plugin lager. |
| `calcite --check-generator PLUGIN` | Lager de samme chunkene flere ganger og sier om de ble like. |

`vanilla` i stedet for `PLUGIN` er spillets egen generator. Bildene er PNG-filer og havner i mappen du står i, hvis ikke `--out` sier noe annet.

![Kart over 512 × 512 blokker vanilla-terreng, sett ovenfra](../../../../guide/images/map.png)

```sh
./calcite --render-generator vanilla --seed 5
```

```text
Tegnet 1024 chunker av minecraft:overworld, fra -256, -256 til 255, 255, til vanilla-blocks.png (512 × 512 piksler)
```

## Tegn en lagret verden {#draw-a-saved-world}

Oppgi mappen til verdenen:

```sh
./calcite --render world
```

Det tegner alt som er lagret av Oververdenen, sett ovenfra med nord øverst. Alt som trengs er verdenen: ingen EULA, ingen plugins og ingen av spillets filer.

- **Den tegner det som er lagret.** Er serveren i gang, kjører du `save-all flush` i konsollen først. Verdenen kan være i bruk mens den tegnes.
- **Den bare leser.** Chunker som en eldre versjon lagret, blir oppgradert for bildet. Ingenting i verdenen endres.
- **Det som ikke kan tegnes, blir gjennomsiktig:** chunker som mangler eller ikke er ferdige, som ikke kan leses, eller som en nyere versjon lagret. De to siste blir talt opp i det som skrives ut. En chunk som serveren holder på å skrive akkurat da, kan være en av dem, så tegn på nytt hvis det er noen.

## Tegn en generator {#draw-a-generator}

`PLUGIN` er en av disse:

- en ferdig `.calcite`-fil
- en mappe som `calcite --pack-plugin` godtar
- en `.wasm`-fil med manifestet ved siden av
- mappen med kildekoden til pluginen

```sh
./calcite --render-generator my_generator --seed 5 --area -512,-512,511,511
```

Pluginen kopieres før den lastes, så ingenting i mappen dens endres. En plugin uten WebAssembly bygges fra kildekoden. Da trengs Calx, og SDK-en der pluginens `calx.toml` sier, ved siden av mappen dens eller i `plugins/sdk`. Koden i pluginen kjører deretter på maskinen din uten sandkasse, så bruk bare en du stoler på. Som på en server kan ikke et ferdigbygd native bibliotek generere terreng: se [Verdensgenerering](../plugins/worldgen.md#when-it-runs).

Chunkene lages slik `/pregen` lager dem, i en midlertidig mappe som fjernes etterpå. Spillets data hentes fra `cache` i mappen du står i, der en server legger dem. Er de ikke der, betyr `eula=true` i `eula.txt` at du godtar [Minecrafts EULA](https://aka.ms/MinecraftEULA), og da lastes de ned.

## Valg {#options}

`--render` og `--render-generator` tar disse:

| Valg | Hva det gjør | Uten det |
| --- | --- | --- |
| `--view blocks` | Den øverste blokken i hver kolonne. Skråninger får skygge, og vann er mørkere jo dypere det er. | Denne visningen |
| `--view biomes` | Én farge for hvert biom. | |
| `--view heights` | Høyden på bakken: blå opp til havnivå, deretter grønn, gul, brun og hvit. | |
| `--area X1,Z1,X2,Z2` | Blokkene i to motsatte hjørner. | Alt som er lagret, eller for en generator 512 × 512 blokker rundt 0, 0 |
| `--slice X1,Z1,X2,Z2` | Skjærer gjennom bakken langs en linje og viser den fra siden. | Et kart sett ovenfra |
| `--look YAW,PITCH` | Viser blokkene i 3D, sett fra hvilken side som helst. [Flere valg](#look-at-it-in-3d) hører til. | Et kart sett ovenfra |
| `--y LOW,HIGH` | Den laveste og den høyeste blokken i et snitt eller et 3D-bilde. | Hele høyden til dimensjonen |
| `--only BLOCKS` | Viser bare [disse blokkene](#show-only-some-blocks). | Alle blokker |
| `--without BLOCKS` | Utelater disse blokkene. | Alle blokker |
| `--dimension ID` | Dimensjonen, for eksempel `minecraft:the_nether`. | `minecraft:overworld` |
| `--scale N` | Én piksel for hver N × N blokker, opptil 1024. | 1 |
| `--out FILE.png` | Filen til bildet. Finnes den fra før, blir den erstattet. | Et nytt navn, for eksempel `world-the_nether-biomes.png` |

`--render-generator` tar også disse:

| Valg | Hva det gjør | Uten det |
| --- | --- | --- |
| `--seed N` | Seedet til verdenen, et tall eller tekst som i `server.properties`. | 0 |
| `--view density` | Tegner en tetthetsfunksjon, den `--function` sier. | |
| `--function ID` | Tetthetsfunksjonen, for eksempel `minecraft:overworld/final_density`. | |
| `--y N` | Høyden en tetthetsfunksjon tegnes i på et kart. | 64 |

Hver blokk har fargen til kartfargenummeret sitt, og hvert biom har sin egen. Fargene er Calcites, ikke spillets. En blokk eller et biom fra en plugin eller en datapack får en farge laget av navnet, den samme i alle bilder.

## Skjær gjennom bakken {#cut-through-the-ground}

Et snitt viser huler, overheng og hva bakken består av. Den første enden av linjen er til venstre:

```sh
./calcite --render-generator vanilla --seed 5 --slice -256,0,255,0 --y -64,160
```

![Et snitt gjennom 512 blokker vanilla-terreng, med huler under bakken](../../../../guide/images/slice.png)

Linjen kan gå i alle retninger, og bildet er like bredt som linjen er lang. Luft er gjennomsiktig. Med `--view biomes` er biomet blekere der det ikke er noen blokk. `--view heights` og `--area` kan ikke brukes med et snitt.

## Se på en tetthetsfunksjon {#look-at-a-density-function}

Vanillas generator, og datapacks som Terralith, former bakken med tetthetsfunksjoner: stein der verdien er over 0, luft eller vann der den er under. `--view density` tegner en av dem, brunt over 0, blått under og hvitt ved 0. Dette er snittet over:

```sh
./calcite --render-generator vanilla --seed 5 --slice -256,0,255,0 --y -64,160 --view density --function minecraft:overworld/final_density
```

![Verdiene til funksjonen for endelig tetthet i det samme snittet, brune i bakken og blå i luften](../../../../guide/images/density.png)

```text
Tegnet et snitt av minecraft:overworld/final_density, fra -256, 0 til 255, 0 og høyde -64 til 160, til vanilla-density-slice.png (512 × 225 piksler)
Verdiene går fra -0.45833334 til 0.43309215: blått under 0, brunt over 0 og hvitt ved 0
```

Fargene er sterkest ved verdien som er lengst fra 0 i bildet, så to bilder kan se like ut selv om verdiene er forskjellige. Den siste linjen viser forskjellen.

## Se det i 3D {#look-at-it-in-3d}

`--look` viser blokkene med den virkelige formen deres. Det tar en yaw og en pitch i grader, de to tallene etter «Facing» på spillets F3-skjerm: en yaw på 0 ser mot sør, 90 mot vest, 180 mot nord og -90 mot øst, og en pitch på 90 ser rett ned.

```sh
./calcite --render-generator vanilla --seed 5 --area -128,-128,127,127 --look 45,30
```

![256 × 256 blokker vanilla-terreng i 3D, med huler og innsjøer i sidene der det er skåret av](../../../../guide/images/3d.png)

Alene gir det et isometrisk bilde med hele området i. Disse valgene hører til:

| Valg | Hva det gjør | Uten det |
| --- | --- | --- |
| `--fov DEGREES` | Tegner i perspektiv, med så mange grader fra topp til bunn, 1 til 170. | Isometrisk, eller 70 med `--from` |
| `--from X,Y,Z` | Hvor kameraet står. | Der alt får plass |
| `--size W,H` | Bredden og høyden på bildet i piksler. | 1280,960 |
| `--structures` | Tegner en boks rundt hver struktur og en rundt hver av delene. | Ingen bokser |
| `--structure ID` | Viser én struktur og ingenting rundt den. | Hele området |

- **Hver blokk har én farge,** den samme som på et kart, lysere på toppen enn på sidene. Det er ingen teksturer, lys eller skygger, og ingen mobber eller andre entiteter.
- **Vann, glass, is og slim er gjennomsiktige,** like mye der de er tykke som der de er tynne.
- **Vil du se hva som er i bakken,** tar du av toppen med `--y`, for eksempel `--y -64,30`.
- **Vil du nærmere,** tegner du først med `--fov`. Da skrives det ut hvor kameraet står, og `--from` tar et sted videre derfra.
- **Andre visninger:** `--view biomes` og `--view heights` farger de samme formene. `--view density`, `--slice` og `--scale` kan ikke brukes med `--look`.

`--structure` leter etter strukturen i området, og tar den som er nærmest midten hvis det er flere:

```sh
./calcite --render-generator vanilla --seed 5 --area 0,512,511,1023 --look 45,30 --structure minecraft:village_plains
```

![En slettelandsby for seg selv i 3D, med hus, stier og åkrer](../../../../guide/images/village.png)

Finnes det ingen, lister den opp strukturene som er der.

## Vis bare noen blokker {#show-only-some-blocks}

`--only` og `--without` tar blokker og blokktagger med komma mellom, på et kart, i et snitt og i 3D. En tagg begynner med `#` og må stå i anførselstegn, siden de fleste skall ellers leser resten av linjen som en kommentar. Dette viser hvor diamantene er:

```sh
./calcite --render-generator vanilla --seed 5 --area -64,-64,63,63 --look 45,30 --only "#minecraft:diamond_ores"
```

For en lagret verden trenger tagger spillets data, som kommer fra samme sted som for en generator. Tagger fra verdenens egne datapacks er ikke kjent.

## Sjekk en generator {#check-a-generator}

En generator må lage den samme chunken hver gang, uansett hvilken rekkefølge chunkene blir bedt om i, og hvor mange tråder som lager dem. Gjør den ikke det, får to servere med samme seed ulike verdener.

```sh
./calcite --check-generator my_generator --seed 5
```

```text
Likt med --workers 1,4,8, og med --workers 8 i motsatt rekkefølge. Chunker: 1024 av minecraft:overworld, fra -256, -256 til 255, 255
```

Den lager chunkene på 1, 4 og 8 tråder, og så på 8 igjen i motsatt rekkefølge, og sammenligner blokker, biomer og entiteter med den første runden. `--workers 1,16` prøver andre tall, opptil 8 av dem. Den tar også `--seed`, `--area` og `--dimension`.

Er en chunk ulik, sier den hvilken, og den første blokken eller det første biomet som ikke er likt, og avslutter med status 1:

```text
Chunk 3, -2 er ikke lik med --workers 4 og med --workers 1
Blokken på 51, 64, -27 var minecraft:granite og er nå minecraft:diorite
```

Den vanlige årsaken er tilstand som pluginen beholder mellom chunker, for eksempel en teller eller en egen tilfeldighetsgenerator. Bruk [`worldgen_seed()`](../plugins/worldgen.md#calls) i stedet.

Én ting blir ikke sjekket. På en server med spillere plasseres trær og malm i den rekkefølgen chunkene blir bedt om, som i vanilla, så der to chunker møtes, kan de bli ulike fra gang til gang. Sjekken plasserer dem etter posisjon, slik `/pregen` gjør.

## Sammenlign bilder i CI {#compare-pictures-in-ci}

De samme chunkene gir den samme filen, byte for byte. Et bilde som ligger i pluginens repo, viser derfor når terrenget endrer seg. Tegn det med fast seed og område, commit det, og la CI tegne det på nytt over det gamle:

```sh
set -e
curl -fsSL https://calcitemc.com/download/archive/calcite-linux-x64.tar.gz | tar xz
cd calcite
echo eula=true > eula.txt
./calcite --check-generator ../my_generator.calcite --seed 5
./calcite --render-generator ../my_generator.calcite --seed 5 --out ../maps/blocks.png
./calcite --render-generator ../my_generator.calcite --seed 5 --slice -256,0,255,0 --out ../maps/slice.png
cd ..
git diff --exit-code -- maps
```

Skriptet stopper ved den første kommandoen som mislykkes, og `git diff` mislykkes når et bilde er endret. Er endringen ønsket, committer du de nye bildene, og pull requesten viser dem ved siden av de gamle.

- Behold `cache`-mappen mellom kjøringene, så lastes spillets data ned bare én gang.
- En nyere versjon av Calcite eller Minecraft kan også endre et bilde. Tegn bildene på nytt når du bytter.
- Vil du se hvor to bilder er ulike, kan du bruke [ImageMagick](https://imagemagick.org): `compare before.png after.png difference.png`.

Et bilde viser bare det som er synlig i det. `--check-generator` sammenligner alle blokkene, men bare mellom sine egne runder, ikke mellom to versjoner av pluginen.

## Grenser {#limits}

- **Størrelse:** 67 108 864 piksler, for eksempel 8 192 × 8 192. Et større bilde blir avvist før noe tegnes. For et kart eller et snitt sier meldingen hvilken `--scale` som er den minste som går, og i 3D hjelper en mindre `--size`.
- **Chunker en generator lager:** 262 144, like mange som det er i 8 192 × 8 192 blokker.
- **Minne:** en lagret verden tegnet i største størrelse bruker omtrent 700 MB. En generator bruker omtrent 600 MB for 1 024 chunker og omtrent 1,1 GB for 16 384.
- **Tid:** på en Intel Core i9-13900K med 32 tråder tar et kart over 1 024 chunker fra en generator under ett sekund, et over 16 384 chunker 4,5 sekunder, og sjekken av 1 024 chunker omtrent 6 sekunder.
- **I 3D:** 4 096 chunker, like mange som det er i 1 024 × 1 024 blokker, i et bilde på høyst 16 384 piksler hver vei. På den samme prosessoren tar 1 024 chunker omtrent 600 MB og 1,3 sekunder, og 4 096 tar omtrent 900 MB og 2,5 sekunder, eller 1 GB og 10 sekunder i det største bildet.

En kommando som ikke kan gjøre det den blir bedt om, sier hvorfor og avslutter med status 1. Ctrl+C stopper den, og den fjerner det den har laget.
