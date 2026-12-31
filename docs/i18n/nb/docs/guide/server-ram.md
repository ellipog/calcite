---
title: Hvor mye RAM trenger en Minecraft-server?
description: Hvor mye minne en Minecraft-server bruker på Calcite og vanilla, målt med 1 til 20 spillere, hvor mye Paper anbefaler, og hva som bruker mest.
---

# Hvor mye RAM trenger en Minecraft-server?

Det kommer mest an på hvor mye av verdenen som er lastet: hvor langt spillerne ser, og hvor langt fra hverandre de er.

## Calcite {#calcite}

Calcite er ikke et Java-program, så du trenger ikke å stille inn hvor mye minne det får. Calcite tar det som trengs, og gir det tilbake når spillere logger av.

Calcite 1.0.0 på Linux med 4 prosessortråder, i en ny verden med render distance 10:

| Påloggede spillere | Minne brukt | Kjørte med en grense på |
| --- | --- | --- |
| 1 | 300 MiB | 512 MiB |
| 20 på samme sted | 320 MiB | 512 MiB |
| 5, langt fra hverandre | 800 til 900 MiB | 1 GiB |
| 10, langt fra hverandre | 1,2 til 1,3 GiB | 2 GiB |
| 20, langt fra hverandre | 1,9 til 2,2 GiB | 3 GiB. Med 2 GiB gikk serveren tom for minne |

Uten noen pålogget brukte serveren 105 MiB.

Spillerne var boter som gikk rundt. De som var langt fra hverandre, var spredt over 6 000 blokker med nytt terreng, så hver av dem hadde sin egen del av verdenen lastet, og ingen delte noe. Det var ingen plugins, og prosessoren var en i9-13900K. Med alle de 32 trådene i bruk tok 20 spillere langt fra hverandre 2,2 til 2,6 GiB.

- **Ha nok minne til en omstart.** Den nye serveren starter før den gamle stopper, så i noen sekunder kjører det to. Med 10 spillere langt fra hverandre på 32 tråder steg minnebruken fra 1,6 til 2,3 GiB under en omstart.
- **Se hva serveren bruker nå** med `tps` i konsollen.

### Bruk mindre når ingen er pålogget {#use-less-while-nobody-is-online}

På Linux og macOS setter du dette i `calcite.properties`:

```properties
deep-sleep=true
```

Serveren slår seg av når ingen har vært pålogget på ett minutt, og starter igjen når noen logger på. I dvale på Linux bruker den mindre enn 1 MB. Verdenen står stille imens. Se [Dvale](../hosting.md#deep-sleep).

## Paper og andre Java-servere {#paper-and-other-java-servers}

Hvor mye en Java-server får, setter du med `-Xms` og `-Xmx`, med samme verdi på begge:

```sh
java -Xms6G -Xmx6G -jar paper.jar --nogui
```

Serveren fyller opp alt dette mens den kjører, beholder det når spillere logger av, og trenger mer i tillegg. Mojangs server for 26.4.1, med de samme botene på de samme 4 trådene:

| Påloggede spillere | `-Xmx` | Minne brukt |
| --- | --- | --- |
| 1 | `1G` | 1,4 GiB |
| 20 på samme sted | `1G` | 1,4 GiB |
| 5, langt fra hverandre | `1G` | 1,6 GiB |

[Dokumentasjonen til Paper](https://docs.papermc.io/paper/aikars-flags/) anbefaler minst 6 til 10 GB, uansett hvor få spillere det er. For en modpack ser du hva som står på siden til modpacken.

- **Ikke gi den alt.** Paper anbefaler en `-Xmx` som er 1 000 til 1 500 MB lavere enn det du får av hosten, altså `-Xmx6500M` på en server med 8 GB.
- **Mer er ikke alltid bedre.** Når serveren har det den trenger, hjelper ikke ekstra minne mot lag.

## Hva som bruker mest {#what-uses-the-most}

- **Render distance.** På 10 har hver spiller 473 chunker rundt seg. På 16 er det 1 057. Senk `view-distance` i `server.properties` først.
- **Spillere langt fra hverandre.** Hver av dem trenger sin egen del av verdenen. 20 spillere på samme sted tok omtrent like mye som én.
- **Mods og plugins.** Sjekk hva hver av dem oppgir at den trenger.

Hvis serveren lagger, men har minne igjen, hjelper det ikke med mer minne. Se på [profileren](profiling.md) i stedet.
