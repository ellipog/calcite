---
title: Minecraft-Server für Freunde
description: Betreibe einen Minecraft-Server auf deinem eigenen Rechner und lass Freunde beitreten, im selben WLAN oder per Portfreigabe über das Internet. Hier steht auch, was du bei Verbindungsproblemen prüfst.
---

# Minecraft-Server für Freunde

Du kannst einen Minecraft-Server auf deinem eigenen Rechner betreiben und mit Freunden darauf spielen. Wie du ihn installierst, steht unter [Erste Schritte](start.md). Läuft der Server auf deinem eigenen Rechner, erreichst du ihn dort unter `localhost`. Andere brauchen seine Adresse. Außerdem müssen Firewall und Router die Verbindung zulassen. Alle brauchen Minecraft: Java Edition in der Version, die der Server beim Start anzeigt. Hast du für `server-port` einen anderen Port als 25565 eingestellt, verwende ihn bei den folgenden Schritten und hänge ihn an die Adresse an, etwa `192.168.1.20:25570`.

## Im selben Netzwerk {#on-the-same-network}

1. Ermittle die Adresse des Rechners. Das Installationsprogramm zeigt sie an. Alternativ kannst du unter Windows mit `ipconfig` nach der IPv4-Adresse suchen. Unter Linux verwendest du `hostname -I`. Die Adresse beginnt oft mit `192.168.`
2. Lass den Server durch die Firewall. Windows fragt beim ersten Start nach. Erlaube den Zugriff für private Netzwerke. Ist unter Linux eine Firewall aktiv, führe den dazu passenden Befehl aus.

   ```sh
   sudo ufw allow 25565/tcp
   ```

   ```sh
   sudo firewall-cmd --permanent --add-port=25565/tcp && sudo firewall-cmd --reload
   ```

3. Deine Freunde wählen in Minecraft „Mehrspieler“ und dann „Server hinzufügen“. Dort geben sie die Adresse ein.

## Über das Internet {#over-the-internet}

Dein Router muss die Minecraft-Verbindungen an den Rechner weiterleiten, auf dem der Server läuft. Das nennt man Portweiterleitung. Die Menüs unterscheiden sich je nach Router, die Schritte sind aber dieselben.

1. Weise dem Rechner in den Routereinstellungen eine feste Adresse in deinem Netzwerk zu. Die Option heißt oft „DHCP-Reservierung“.
2. Richte eine Portweiterleitung ein. Leite TCP-Port 25565 an dieselbe Portnummer auf dieser Adresse weiter.
3. Suche im Internet nach „Wie ist meine IP?“ und schicke deinen Freunden deine öffentliche IPv4-Adresse. Das ist die Adresse mit den Punkten. Sie tragen sie unter „Mehrspieler“ ein.

Bitte jemanden außerhalb deines Netzwerks, die Verbindung zu testen. Bei vielen Routern erreichst du den Server aus dem eigenen Netzwerk nicht über deine öffentliche Adresse.

Stimmt die Internetadresse deines Routers nicht mit der ermittelten öffentlichen Adresse überein, teilen sich möglicherweise mehrere Kunden deines Anbieters eine Adresse. In diesem Fall reicht die Portweiterleitung am eigenen Router nicht aus. Frage deinen Anbieter nach einer öffentlichen Adresse, verbinde alle Mitspieler über eine App wie Tailscale in einem privaten Netzwerk oder miete einen Server.

## Bevor du den Server über das Internet zugänglich machst {#before-you-open-it-to-the-internet}

- Aktiviere die Whitelist, damit nur eingetragene Spieler beitreten können. Gib in der Serverkonsole `whitelist on` und dann `whitelist add <name>` ein.
- Lass `online-mode=true` eingestellt. So prüft Mojang die Identität der Spieler.
- Leite nur den Port des Servers weiter.
- Sichere die Welt. Halte den Server an und kopiere den Weltordner.

## Wenn jemand nicht beitreten kann {#when-a-friend-cant-join}

| Meldung in Minecraft | Was du prüfen kannst |
| --- | --- |
| Connection refused | Läuft der Server und stimmt der Port? Ist für `server-port` ein anderer Wert als 25565 eingetragen, muss der Port am Ende der Adresse stehen, etwa `203.0.113.5:25570`. |
| Connection timed out | Die Firewall oder die Portweiterleitung lässt die Verbindung nicht durch, oder die Adresse hat sich geändert. |
| You are not white-listed on this server! | Gib `whitelist add <name>` in der Konsole ein. |
| Incompatible client oder Outdated client | Deine Freunde brauchen die Minecraft-Version, für die der Server ausgelegt ist. |
