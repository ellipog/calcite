---
title: Calcite betreiben
description: Anleitungen für den Betrieb eines Minecraft-Servers mit Calcite. Einrichtung, Freunde, Umzug von Vanilla oder Paper, Docker, Pterodactyl, Lags, Plugins und Einstellungen.
---

# Calcite betreiben

## Vanilla-Parität {#what-works-today}

Calcite bietet volle Vanilla-Parität für Minecraft: Java Edition. Mit einem Client stehen dir diese Möglichkeiten offen.

- Du findest den Server in der Serverliste und kannst ihm direkt oder über einen Velocity-Proxy beitreten. Das geht im Onlinemodus mit einem Mojang-Konto oder im Offlinemodus.
- Du kannst im Chat schreiben. Calcite prüft signierte Nachrichten wie Vanilla.
- Du kannst die Oberwelt, den Nether und das Ende erkunden, auch mit Datenpaketen wie Terralith. Calcite generiert die Welten wie Vanilla und speichert und lädt sie im Vanilla-Format.
- Auch der Überlebensmodus funktioniert wie in Vanilla. Du kannst Blöcke abbauen und platzieren, Blöcke und Gegenstände benutzen, dein Inventar verwalten, craften, schmelzen, brauen, verzaubern und handeln. Mobs spawnen und verhalten sich wie in Vanilla. Auch die Zucht funktioniert. Redstone, Flüssigkeiten und Block-Ticks funktionieren ebenso wie Kämpfe, Effekte, Beute und Fortschritte. Auch Überfälle, der Enderdrache und der Wither sind dabei.

Das Orakel-Testsystem vergleicht all diese Funktionen Paket für Paket und Bit für Bit mit Mojangs Server. Die [bewussten Abweichungen](../../../../../rig/differences/README.md) (etwa behobene Fehler und Exploits) sind dokumentiert; jede andere Abweichung ist ein Fehler. Vanilla-Befehle wie `ban`, `whitelist` und `op` funktionieren ebenso wie Funktionen, Prädikate, Gegenstandsmodifikatoren und Rezepte aus Datenpaketen sowie `/reload` und `/datapack`. Stößt ein Spieler dennoch einmal auf einen noch nicht umgesetzten Randfall, protokolliert Calcite dies in der Konsole als „… isn't in Calcite yet“, damit es gemeldet und behoben werden kann. [Plugins](installing-plugins.md) installierst du mit `/plugin`.

Unter Linux und macOS bleiben Spieler verbunden, wenn der Server mit einem neuen Build neu startet oder abstürzt. Bei einem Absturz geht höchstens etwa eine Viertelsekunde Spielfortschritt verloren. Mehr dazu unter [Neustarts, Abstürze und Hosting](../hosting.md).

## Übersicht {#pages}

1. [Erste Schritte](start.md)
2. [Minecraft-Server für Freunde](friends.md)
3. [Umzug von Vanilla oder Paper](vanilla.md)
4. [Konfiguration](configuration.md)
5. [Wie viel RAM braucht ein Minecraft-Server?](server-ram.md)
6. [Neustarts, Abstürze und Hosting](../hosting.md)
7. [Minecraft-Server neu starten, ohne Spieler zu kicken](restart-without-kicking.md)
8. [Minecraft-Server in Docker](docker.md)
9. [Egg für Pterodactyl und Pelican](pterodactyl.md)
10. [Server-Lags beheben](lag.md)
11. [Server-Lags mit dem Profiler untersuchen](profiling.md)
12. [Chunks vorgenerieren](../pregen.md)
13. [Betrieb hinter einem Proxy](proxies.md)
14. [Mehrere Server auf einem Port](network.md)
15. [Ältere Minecraft-Versionen auf deinen Server lassen](older-versions.md)
16. [Xray auf einem Minecraft-Server verhindern](stop-xray.md)
17. [Die Konsole](console.md)
18. [Plugins installieren](installing-plugins.md)
19. [Einen Create-Server mit Plugins betreiben](create-server.md)
20. [Distant Horizons auf einem Server verwenden](distant-horizons.md)
21. [Aufzeichnung und Wiedergabe](recording.md)
22. [Karten von Welten und Generatoren](maps.md)
23. [Ein Minecraft-Plugin ohne Java erstellen](plugin-without-java.md)
24. [Dein erstes natives Calx-Plugin](../plugins/first-plugin.md)
