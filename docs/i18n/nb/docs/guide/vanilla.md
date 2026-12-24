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

Verdener kan flyttes begge veier. Calcite leser og skriver vanilla-formatet, med regionfilene, `level.dat`, spillerdata og resten, så en verden kan flyttes fra vanilla til Calcite og tilbake. Ta sikkerhetskopi likevel, for Calcite er ikke utgitt ennå.

En verden fra Paper 26.4.1 åpnes som den er. Paper lagrer seeden, spillreglene, været, tiden, den omreisende handelsmannen og de planlagte funksjonene i mappen til hver dimensjon, og Calcite bruker Overworlds for hele verdenen. Filene til Paper forblir som de er.

Calcite oppgraderer en verden fra en eldre versjon på samme måte som vanilla gjør, med vanillas datafikser fra 1.9 og oppover. Alt som er eldre, leser den som om det var fra 1.9, akkurat som vanilla. En verden som fortsatt er i McRegion-formatet, fra før 1.2, åpnes ikke.

## Datapacks {#data-packs}

Datapackene til en verden, i `datapacks`-mappen dens, lastes inn slik vanilla laster dem, med overlays og filtre. Datapacks for verdensgenerering, som Terralith og Terratonic, genererer det samme som i vanilla. Dataene til vanilla selv kommer fra Mojangs klient-jar, som leses fra et installert spill eller lastes ned første gang. Calcite inneholder ingen kode eller ressurser fra Mojang.

## Bevisste forskjeller {#deliberate-differences}

Hvert sted der Calcite med vilje gjør noe annet enn vanilla, står på listen, sammen med testene i riggen det gjelder. Slik skjuler en rettelse aldri en feil, og en feil blir aldri godkjent som en rettelse. Hver forskjell er en `bug` i vanilla som Calcite retter, en `exploit` som Calcite tetter, en `feature` der Calcite gjør mer enn vanilla, at Calcite sier hva det er (`identity`), en snarvei som spillerne ikke kan merke, men som riggen kan (`performance`), eller at vanilla avhenger av JVM-en eller systemet sitt (`platform`).

<!-- differences -->

Listen, med testene for hver forskjell, ligger i [`rig/differences/`](../../../../../rig/differences/README.md).
