---
title: Verdener og vanilla
description: Sjekk av samsvar med vanilla, bevisste forskjeller og flytting av verdener.
---

# Verdener og vanilla

Calcite skal gjøre det samme som vanilla, helt ned på bitnivå, overalt der en spiller, en farm eller en datapack kan merke forskjell. Unntakene er bugs og exploits i vanilla, som Calcite retter og lister opp.

## Slik blir det sjekket {#how-its-checked}

Orakelriggen kjører de samme inndataene gjennom serverkoden til vanilla og gjennom Calcite, og sammenligner resultatene bit for bit. Flyttall sammenlignes som rå bits, så selv det minste avvik regnes som feil. Resultatene fra vanilla tas opp én gang, og hashene av dem blir committet. Deretter blir Calcite målt mot dem ved hver endring. Riggen dekker blant annet dette:

- **Verdensgenerering.** Oververdenen, Nether og Enden består testene for verdensgenerering på riggens rutenett av seeds, blokk for blokk. Med Terralith og Terratonic har hver eneste av 264 utvalgte chunker det som må være likt vanilla. Blokkene som er ulike, er de som avhenger av rekkefølgen chunkene blir dekorert i, og den ligger ikke fast i vanilla heller.
- **Lys.** Hver blokk får samme lysnivå som i vanilla, fra 0 til 15, i alle testscenarioene.
- **Protokollen.** Testene for innlogging og konfigurasjon er like vanilla pakke for pakke, og Mojangs egen klient kommer inn, går rundt og chatter.
- **Lagring.** En verden som vanilla har laget, og som Calcite har lastet inn og lagret, kan leses inn igjen i vanilla.
- **Lockstep.** En økt som er tatt opp på mange tråder og spilt av på én, gir de samme pakkene og linjene.

Hvordan riggen virker, og hvordan du kjører den, står i [README-filen dens](../../../../../rig/README.md).

## Flytt en verden {#moving-a-world}

Calcite leser og skriver vanilla-formatet, med regionfilene, `level.dat`, spillerdata og resten, så en verden kan flyttes fra vanilla eller Paper til Calcite og tilbake.

### Til Calcite {#to-calcite}

1. Stopp den gamle serveren, og kopier hele mappen dens til et trygt sted.
2. [Installer Calcite](start.md) i en ny mappe, start den én gang, og stopp den.
3. Slett den nye verdenen, `world` i Calcite-mappen, og kopier den gamle dit i stedet. Har den et annet navn, setter du `level-name` i `server.properties` til det navnet.
4. Vil du beholde innstillingene og spillerlistene, kopierer du også `server.properties`, `ops.json`, `whitelist.json`, `banned-players.json` og `banned-ips.json`.
5. Start Calcite.

Hvis du installerte som root på Linux, eller bruker Docker, må de kopierte filene tilhøre brukeren serveren kjører som. Det er `calcite` med installasjonsprogrammet og uid 1000 i [Docker-imaget](docker.md#data).

Fra Paper:

- Paper-plugins, dataene deres og Papers egne innstillinger virker ikke i Calcite.
- En verden fra Paper 26.4.1 åpnes som den er. Paper lagrer seeden, spillreglene, været, tiden, den omreisende handelsmannen og de planlagte funksjonene i mappen til hver dimensjon, og Calcite bruker Overworlds for hele verdenen. Filene til Paper forblir som de er.
- Paper før 26.1 har Nether og Enden utenfor verdensmappen. Før Calcite åpner verdenen for første gang, kopierer du `world_nether/DIM-1` og `world_the_end/DIM1` inn i verdensmappen, som `DIM-1` og `DIM1`. Uten dem lager Calcite et nytt Nether og en ny End.
- Hvis Calcite allerede har åpnet en slik verden, og ingen har vært i det nye Nether eller den nye Enden, stopper du serveren og kopierer mappene `region`, `entities` og `poi`, de som finnes, fra `world_nether/DIM-1` til `world/dimensions/minecraft/the_nether` og fra `world_the_end/DIM1` til `world/dimensions/minecraft/the_end`. Tvangslastede chunker og verdensgrenser blir ikke med på den måten.

### Tilbake til vanilla eller Paper {#back-to-vanilla-or-paper}

1. Stopp Calcite med `stop`. Har serveren krasjet, starter du den igjen og stopper den etterpå. De siste øyeblikkene før krasjet legges tilbake i verdenen når den starter.
2. Kopier hele mappen dens til et trygt sted.
3. Kopier verdensmappen til den andre serveren, i stedet for verdenen som ligger der. Den serveren må kjøre samme Minecraft-versjon som Calcite eller en nyere.

Blokker som Calcite-plugins har lagt til, blir borte der.

En verden som kom fra Paper 26.4.1, fortsetter der med spillreglene, tiden, været og de planlagte funksjonene Paper lagret sist. Endringer du har gjort i dem i Calcite, blir ikke med.

### Eldre verdener {#older-worlds}

Calcite oppgraderer en verden fra en eldre versjon på samme måte som vanilla gjør, med vanillas datafikser fra 1.9 og oppover. Alt som er eldre, leser den som om det var fra 1.9, akkurat som vanilla. En verden som fortsatt er i McRegion-formatet, fra før 1.2, åpnes ikke. Når en verden er oppgradert, kan den ikke lenger åpnes i den gamle versjonen.

## Datapacks {#data-packs}

Datapackene til en verden, i `datapacks`-mappen dens, lastes inn slik vanilla laster dem, med overlays og filtre. Datapacks for verdensgenerering, som Terralith og Terratonic, genererer det samme som i vanilla. Dataene til vanilla selv kommer fra Mojangs klient-jar, som leses fra et installert spill eller lastes ned første gang. Calcite inneholder ingen kode eller ressurser fra Mojang.

## Bevisste forskjeller {#deliberate-differences}

Hvert sted der Calcite med vilje gjør noe annet enn vanilla, står på listen, sammen med testene i riggen det gjelder. Slik skjuler en rettelse aldri en feil, og en feil blir aldri godkjent som en rettelse. Hver forskjell er en `bug` i vanilla som Calcite retter, en `exploit` som Calcite tetter, en `feature` der Calcite gjør mer enn vanilla, at Calcite sier hva det er (`identity`), en snarvei som spillerne ikke kan merke, men som riggen kan (`performance`), eller at vanilla avhenger av JVM-en eller systemet sitt (`platform`).

<!-- differences -->

Listen, med testene for hver forskjell, ligger i [`rig/differences/`](../../../../../rig/differences/README.md).
