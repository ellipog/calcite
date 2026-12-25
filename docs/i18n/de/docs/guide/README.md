---
title: Calcite betreiben
description: Einrichtung, Konfiguration, Vorgenerierung, Proxys, Konsole und Profiling.
---

# Calcite betreiben

## Was heute schon funktioniert {#what-works-today}

Calcite hat alle Prüfungen der Phasen 0 bis 6 im [Projektplan](../../../../PLAN.md) bestanden. In Phase 7 geht es um Plugins. Zwei Ziele stehen noch aus. Portierungen serverseitiger Mods sollen im Plugin-Verzeichnis erscheinen und Plugins sollen Welten selbst speichern können.

Mit einem Client für Minecraft: Java Edition stehen dir schon heute diese Möglichkeiten offen.

- Du findest den Server in der Serverliste und kannst ihm direkt oder über einen Velocity-Proxy beitreten. Das geht im Onlinemodus mit einem Mojang-Konto oder im Offlinemodus.
- Du kannst im Chat schreiben. Calcite prüft signierte Nachrichten wie Vanilla.
- Du kannst die Oberwelt, den Nether und das Ende erkunden, auch mit Datenpaketen wie Terralith. Calcite generiert die Welten wie Vanilla und speichert und lädt sie im Vanilla-Format.

Auch der Überlebensmodus funktioniert wie in Vanilla. Du kannst Blöcke abbauen und platzieren, Blöcke und Gegenstände benutzen, dein Inventar verwalten, craften, schmelzen, brauen, verzaubern und handeln. Mobs spawnen und verhalten sich wie in Vanilla. Auch die Zucht funktioniert. Redstone, Flüssigkeiten und Block-Ticks funktionieren ebenso wie Kämpfe, Effekte, Beute und Fortschritte. Auch Überfälle, der Enderdrache und der Wither sind dabei.

Das Testsystem vergleicht all diese Funktionen Paket für Paket mit dem Vanilla-Server. Die [bewussten Abweichungen](../../../../../rig/differences/README.md) sind dokumentiert. Vanilla-Befehle wie `ban`, `whitelist` und `op` funktionieren ebenso wie Funktionen, Prädikate, Gegenstandsmodifikatoren und Rezepte aus Datenpaketen sowie `/reload` und `/datapack`. Sobald du eine Funktion aufrufst, die Calcite noch nicht unterstützt, erscheint in der Konsole die Meldung „… isn't in Calcite yet“. [Plugins](../../../../guide/installing-plugins.md) (auf Englisch) installierst du mit `/plugin`.

Unter Linux und macOS bleiben Spieler verbunden, wenn der Server mit einem neuen Build neu startet oder abstürzt. Bei einem Absturz geht höchstens etwa eine Viertelsekunde Spielfortschritt verloren. Mehr dazu unter [Neustarts, Abstürze und Hosting](../../../../hosting.md) (auf Englisch).

## Übersicht {#pages}

1. [Erste Schritte](start.md)
2. [Mit Freunden spielen](friends.md)
3. [Konfiguration](../../../../guide/configuration.md) (auf Englisch)
4. [Neustarts, Abstürze und Hosting](../../../../hosting.md) (auf Englisch)
5. [Docker und Hosting-Panels](../../../../guide/docker.md) (auf Englisch)
6. [Chunks vorgenerieren](../../../../pregen.md) (auf Englisch)
7. [Betrieb hinter einem Proxy](proxies.md)
8. [Die Konsole](console.md)
9. [Plugins installieren](../../../../guide/installing-plugins.md) (auf Englisch)
10. [Aufzeichnung und Wiedergabe](../../../../guide/recording.md) (auf Englisch)
11. [Welten und Vanilla](../../../../guide/vanilla.md) (auf Englisch)
12. [Karten von Welten und Generatoren](../../../../guide/maps.md) (auf Englisch)
13. [Profiling](../../../../guide/profiling.md) (auf Englisch)
14. [Dein erstes natives Calx-Plugin](../../../../plugins/first-plugin.md) (auf Englisch)
