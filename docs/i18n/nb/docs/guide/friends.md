---
title: Minecraft-server for venner
description: Kjør en Minecraft-server på din egen datamaskin og la venner bli med, på samme wifi eller over internett med portåpning, og se hva du sjekker når de ikke kommer inn.
---

# Minecraft-server for venner

Du kan kjøre en Minecraft-server på din egen datamaskin og spille på den med venner. [Kom i gang](start.md) viser hvordan du installerer den. Selv kobler du til fra samme maskin på `localhost`. Andre trenger adressen til maskinen og en vei gjennom brannmuren og ruteren. Alle trenger Minecraft: Java Edition i versjonen serveren viser når den starter. Har serveren din en annen `server-port` enn 25565, bruker du den i stegene her og setter den etter adressen, som i `192.168.1.20:25570`.

## På samme nettverk {#on-the-same-network}

1. Finn adressen til datamaskinen. Installasjonen viser den. Ellers kjører du `ipconfig` på Windows og ser etter IPv4-adresse, eller `hostname -I` på Linux. Den begynner ofte med `192.168.`
2. Slipp serveren gjennom brannmuren. Windows spør første gang den starter: Tillat private nettverk. På Linux bruker du linjen for din brannmur, hvis en er på:

   ```sh
   sudo ufw allow 25565/tcp
   ```

   ```sh
   sudo firewall-cmd --permanent --add-port=25565/tcp && sudo firewall-cmd --reload
   ```

3. I Minecraft åpner vennen din Flerspiller, Legg til server, og skriver inn adressen.

## Over internett {#over-the-internet}

Ruteren må sende Minecraft-tilkoblingene videre til datamaskinen serveren kjører på. Det kalles portvideresending. Innstillingene ser forskjellige ut fra ruter til ruter, men stegene er de samme:

1. Gi datamaskinen en fast adresse på nettverket i ruterens innstillinger, ofte kalt en DHCP-reservasjon.
2. Legg til en regel for portvideresending: TCP, port 25565, til den adressen og samme port.
3. Finn den offentlige adressen din ved å søke på nettet etter «hva er min IP» (IPv4-adressen, den med punktum), og send den til vennene dine. De legger den til i Flerspiller.

Be en venn prøve. Mange rutere lar deg ikke koble til med din egen offentlige adresse fra innsiden av nettverket.

Er ikke ruterens egen internettadresse den samme som den offentlige du fant, deler leverandøren én adresse mellom flere kunder, og da kan ikke videresending fungere. Be leverandøren om en offentlig adresse, koble alle sammen med en app for private nettverk, som Tailscale, eller lei en server.

## Før du åpner den mot internett {#before-you-open-it-to-the-internet}

- Slå på hvitelisten, så bare de du har på listen kan koble til: Skriv `whitelist on` og `whitelist add <navn>` i serverens konsoll.
- La `online-mode=true` stå. Da kontrollerer Mojang at spillerne er den de gir seg ut for å være.
- Videresend bare serverens port.
- Ta sikkerhetskopi av verdenen: Stopp serveren og kopier mappen.

## Når en venn ikke kommer inn {#when-a-friend-cant-join}

| Minecraft sier | Sjekk |
| --- | --- |
| Connection refused | Kjører serveren, og er porten riktig? Med en annen `server-port` enn 25565 slutter adressen med den, som i `203.0.113.5:25570`. |
| Connection timed out | Brannmuren eller portvideresendingen slipper den ikke inn, eller adressen har endret seg. |
| You are not white-listed on this server! | Skriv `whitelist add <navn>` i konsollen. |
| Incompatible client eller Outdated client | De trenger Minecraft-versjonen serveren er laget for. |
