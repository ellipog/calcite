---
title: Minecraft-server för vänner
description: Kör en Minecraft-server på din egen dator och låt vänner ansluta, på samma wifi eller över internet med öppnad port, och se vad du kontrollerar när de inte kommer in.
---

# Minecraft-server för vänner

Du kan köra en Minecraft-server på din egen dator och spela på den med vänner. [Kom igång](start.md) visar hur du installerar den. En server på din egen dator når du från samma dator på `localhost`. Andra behöver dess adress och en väg genom brandväggen och routern. Alla behöver Minecraft: Java Edition i den version som servern visar när den startar. Har din server en annan `server-port` än 25565 använder du den i stegen här och skriver den efter adressen, som i `192.168.1.20:25570`.

## På samma nätverk {#on-the-same-network}

1. Ta reda på datorns adress. Installationen visar den. Annars kör du `ipconfig` på Windows och letar efter IPv4-adress, eller `hostname -I` på Linux. Den börjar ofta med `192.168.`
2. Släpp igenom servern i brandväggen. Windows frågar första gången den startar: tillåt privata nätverk. På Linux använder du raden för din brandvägg, om en är på:

   ```sh
   sudo ufw allow 25565/tcp
   ```

   ```sh
   sudo firewall-cmd --permanent --add-port=25565/tcp && sudo firewall-cmd --reload
   ```

3. I Minecraft öppnar din vän Flerspelarläge, Lägg till server, och anger adressen.

## Över internet {#over-the-internet}

Din router måste skicka Minecrafts anslutningar vidare till datorn som servern körs på, vilket kallas portvidarebefordran. Inställningarna ser olika ut i olika routrar, men stegen är desamma:

1. Ge datorn en fast adress i ditt nätverk i routerns inställningar, ofta kallat en DHCP-reservation.
2. Lägg till en regel för portvidarebefordran: TCP, port 25565, till den adressen och samma port.
3. Ta reda på din publika adress genom att söka på webben efter ”vad är min IP” (IPv4-adressen, den med punkter), och skicka den till dina vänner. De lägger till den i Flerspelarläge.

Be en vän prova. Många routrar låter dig inte ansluta via din egen publika adress inifrån ditt nätverk.

Om routerns egen internetadress inte är den publika du hittade delar din leverantör en adress mellan flera kunder, och då kan vidarebefordran inte fungera. Be leverantören om en publik adress, koppla ihop alla med en app för privata nätverk, som Tailscale, eller hyr en server.

## Innan du öppnar den mot internet {#before-you-open-it-to-the-internet}

- Slå på vitlistan, så att bara de du har på listan kan ansluta: skriv `whitelist on` och `whitelist add <namn>` i serverns konsol.
- Låt `online-mode=true` vara kvar. Då kontrollerar Mojang att spelarna är de som de utger sig för att vara.
- Vidarebefordra bara serverns port.
- Säkerhetskopiera världen: stoppa servern och kopiera dess mapp.

## När en vän inte kommer in {#when-a-friend-cant-join}

| Minecraft säger | Kontrollera |
| --- | --- |
| Connection refused | Körs servern, och är porten rätt? Med en annan `server-port` än 25565 slutar adressen med den, som i `203.0.113.5:25570`. |
| Connection timed out | Brandväggen eller portvidarebefordran släpper inte in den, eller så har adressen ändrats. |
| You are not white-listed on this server! | Skriv `whitelist add <namn>` i konsolen. |
| Incompatible client eller Outdated client | De behöver den Minecraft-version som servern är till för. |
