---
title: Kartor över världar och generatorer
description: Rita en sparad värld eller en generators terräng som PNG, kontrollera att en generator gör samma chunkar varje gång och jämför bilderna i CI.
---

# Kartor över världar och generatorer

Tre kommandon visar terräng utan att starta en server eller spelet:

| Kommando | Vad det gör |
| --- | --- |
| `calcite --render WORLD` | Ritar en sparad värld. |
| `calcite --render-generator PLUGIN` | Ritar terrängen som generatorn i en plugin gör. |
| `calcite --check-generator PLUGIN` | Gör samma chunkar flera gånger och säger om de blev likadana. |

`vanilla` i stället för `PLUGIN` är spelets egen generator. Bilderna är PNG-filer och hamnar i mappen du står i, om inte `--out` säger något annat.

![Karta över 512 × 512 block vanillaterräng, sedd uppifrån](../../../../guide/images/map.png)

```sh
./calcite --render-generator vanilla --seed 5
```

```text
Ritade 1024 chunkar av minecraft:overworld, från -256, -256 till 255, 255, till vanilla-blocks.png (512 × 512 pixlar)
```

## Rita en sparad värld {#draw-a-saved-world}

Ange världens mapp:

```sh
./calcite --render world
```

Det ritar allt som är sparat av Övervärlden, uppifrån med norr överst. Det enda som behövs är världen: ingen EULA, inga pluginer och ingen av spelets filer.

- **Det ritar det som är sparat.** Om servern är igång kör du först `save-all flush` i konsolen. Världen kan vara öppen medan den ritas.
- **Det läser bara.** Chunkar som en äldre version sparade uppgraderas för bilden, och ingenting i världen ändras.
- **Det som inte kan ritas är genomskinligt:** chunkar som saknas eller inte är färdiga, som inte kan läsas eller som en nyare version sparade. De två sista räknas i det som skrivs ut. En chunk som servern håller på att skriva just då kan vara en av dem, så rita om bilden om det finns några.

## Rita en generator {#draw-a-generator}

`PLUGIN` är något av det här:

- en färdig `.calcite`-fil
- en mapp som `calcite --pack-plugin` tar emot
- en `.wasm`-fil med sitt manifest bredvid
- mappen med pluginens källkod

```sh
./calcite --render-generator my_generator --seed 5 --area -512,-512,511,511
```

Pluginen kopieras innan den laddas, så ingenting i dess mapp ändras. En plugin utan WebAssembly byggs från sin källkod. Då behövs Calx, och SDK:n där pluginens `calx.toml` säger, bredvid dess mapp eller i `plugins/sdk`. Pluginens kod körs sedan på din dator utan sandlåda, så ange bara en du litar på. Precis som på en server kan ett färdigbyggt native bibliotek inte generera terräng: se [Världsgenerering](../plugins/worldgen.md#when-it-runs).

Chunkarna görs som `/pregen` gör dem, i en tillfällig mapp som tas bort efteråt. Spelets data kommer från `cache` i mappen du står i, där en server lägger dem. Om de inte finns där betyder `eula=true` i `eula.txt` att du godkänner [Minecrafts EULA](https://aka.ms/MinecraftEULA), och då laddas de ner.

## Flaggor {#options}

`--render` och `--render-generator` tar de här:

| Flagga | Vad den gör | Utan den |
| --- | --- | --- |
| `--view blocks` | Det översta blocket i varje kolumn. Sluttningar skuggas, och vatten är mörkare ju djupare det är. | Den här vyn |
| `--view biomes` | En färg för varje biom. | |
| `--view heights` | Markens höjd: blått upp till havsnivån, sedan grönt, gult, brunt och vitt. | |
| `--area X1,Z1,X2,Z2` | Blocken i två motsatta hörn. | Allt som är sparat, eller för en generator 512 × 512 block runt 0, 0 |
| `--slice X1,Z1,X2,Z2` | Skär genom marken längs en linje och visar den från sidan. | En karta uppifrån |
| `--y LOW,HIGH` | Det lägsta och det högsta blocket i ett snitt. | Hela dimensionens höjd |
| `--dimension ID` | Dimensionen, till exempel `minecraft:the_nether`. | `minecraft:overworld` |
| `--scale N` | En pixel för varje N × N block, upp till 1024. | 1 |
| `--out FILE.png` | Bildens fil. Finns den redan ersätts den. | Ett nytt namn, till exempel `world-the_nether-biomes.png` |

`--render-generator` tar också de här:

| Flagga | Vad den gör | Utan den |
| --- | --- | --- |
| `--seed N` | Världens seed, ett tal eller text som i `server.properties`. | 0 |
| `--view density` | Ritar en densitetsfunktion, den som `--function` anger. | |
| `--function ID` | Densitetsfunktionen, till exempel `minecraft:overworld/final_density`. | |
| `--y N` | Höjden som en densitetsfunktion ritas på i en karta. | 64 |

Varje block har färgen för sitt kartfärgsnummer, och varje biom har en egen. Färgerna är Calcites, inte spelets. Ett block eller en biom från en plugin eller ett datapaket får en färg gjord av namnet, samma i alla bilder.

## Skär genom marken {#cut-through-the-ground}

Ett snitt visar grottor, överhäng och vad marken består av. Linjens första ände är till vänster:

```sh
./calcite --render-generator vanilla --seed 5 --slice -256,0,255,0 --y -64,160
```

![Ett snitt genom 512 block vanillaterräng, med grottor under marken](../../../../guide/images/slice.png)

Linjen kan gå åt vilket håll som helst, och bilden är lika bred som linjen är lång. Luft är genomskinlig. Med `--view biomes` är en biom blekare där det inte finns något block. `--view heights` och `--area` kan inte användas med ett snitt.

## Titta på en densitetsfunktion {#look-at-a-density-function}

Vanillas generator, och datapaket som Terralith, formar marken med densitetsfunktioner: sten där värdet är över 0, luft eller vatten där det är under. `--view density` ritar en av dem, brunt över 0, blått under och vitt vid 0. Det här är snittet ovan:

```sh
./calcite --render-generator vanilla --seed 5 --slice -256,0,255,0 --y -64,160 --view density --function minecraft:overworld/final_density
```

![Värdena för funktionen final_density i samma snitt, bruna i marken och blå i luften](../../../../guide/images/density.png)

```text
Ritade ett snitt av minecraft:overworld/final_density, från -256, 0 till 255, 0 och höjd -64 till 160, till vanilla-density-slice.png (512 × 225 pixlar)
Värdena går från -0.45833334 till 0.43309215: blått under 0, brunt över 0 och vitt vid 0
```

Färgerna är starkast vid värdet som är längst från 0 i bilden, så två bilder kan se likadana ut med olika värden. Den sista raden visar skillnaden.

## Kontrollera en generator {#check-a-generator}

En generator måste göra samma chunk varje gång, i vilken ordning chunkarna än efterfrågas och hur många trådar som än gör dem. Annars får två servrar med samma seed olika världar.

```sh
./calcite --check-generator my_generator --seed 5
```

```text
Samma med --workers 1,4,8, och med --workers 8 i omvänd ordning. Chunkar: 1024 av minecraft:overworld, från -256, -256 till 255, 255
```

Det gör chunkarna på 1, 4 och 8 trådar, sedan på 8 igen i omvänd ordning, och jämför deras block, biomer och entiteter med den första omgången. `--workers 1,16` provar andra antal, upp till 8 stycken. Det tar också `--seed`, `--area` och `--dimension`.

Om en chunk skiljer sig säger det vilken, och det första blocket eller den första biomen som inte är samma, och avslutar med status 1:

```text
Chunk 3, -2 är inte samma med --workers 4 som med --workers 1
Blocket på 51, 64, -27 var minecraft:granite och är nu minecraft:diorite
```

Den vanliga orsaken är tillstånd som pluginen behåller mellan chunkar, till exempel en räknare eller en egen slumpgenerator. Använd [`worldgen_seed()`](../plugins/worldgen.md#calls) i stället.

En sak kontrolleras inte. På en server med spelare placeras träd och malm i den ordning chunkarna efterfrågas, som i vanilla, så där två chunkar möts kan de skilja sig från gång till gång. Kontrollen placerar dem efter position, som `/pregen` gör.

## Jämför bilder i CI {#compare-pictures-in-ci}

Samma chunkar ger samma fil, byte för byte. En bild i pluginens repo visar därför när dess terräng ändras. Rita den med en fast seed och ett fast område, committa den och låt CI rita den igen över den gamla:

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

Skriptet stannar vid det första kommandot som misslyckas, och `git diff` misslyckas när en bild har ändrats. Om ändringen är avsedd committar du de nya bilderna, och pull requesten visar dem bredvid de gamla.

- Behåll mappen `cache` mellan körningarna, så laddas spelets data ner bara en gång.
- En nyare version av Calcite eller Minecraft kan också ändra en bild. Rita bilderna igen när du byter.
- Vill du se var två bilder skiljer sig kan du använda [ImageMagick](https://imagemagick.org): `compare before.png after.png difference.png`.

En bild visar markens yta eller ett snitt. `--check-generator` jämför varje block, men bara mellan sina egna omgångar, inte mellan två versioner av pluginen.

## Gränser {#limits}

- **Storlek:** 67 108 864 pixlar, till exempel 8 192 × 8 192. En större bild avvisas innan något ritas, och meddelandet säger vilken `--scale` som är den minsta som går.
- **Chunkar som en generator gör:** 262 144, lika många som 8 192 × 8 192 block har.
- **Minne:** en sparad värld ritad i den största storleken tar omkring 700 MB. En generator tar omkring 600 MB för 1 024 chunkar och omkring 1,1 GB för 16 384.
- **Tid:** på en Intel Core i9-13900K med 32 trådar tar en karta över 1 024 chunkar från en generator under en sekund, en över 16 384 chunkar 4,5 sekunder och kontrollen av 1 024 chunkar omkring 6 sekunder.

Ett kommando som inte kan göra det du ber om säger varför och avslutar med status 1. Ctrl+C stoppar det, och det tar bort det som det har gjort.
