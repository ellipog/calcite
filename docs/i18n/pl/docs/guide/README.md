---
title: Jak prowadzić serwer Calcite
description: Poradniki o prowadzeniu serwera Minecraft z Calcite. Instalacja, gra ze znajomymi, przejście z vanilla lub Paper, Docker, Pterodactyl, lagi, wtyczki i ustawienia.
---

# Jak prowadzić serwer Calcite

## Co już działa {#what-works-today}

Calcite przeszedł wszystkie testy przewidziane w etapach od 0 do 6 [planu rozwoju](../../../../PLAN.md). W etapie 7, poświęconym wtyczkom, pozostały dwa cele. W katalogu wtyczek mają się pojawić mody serwerowe przeniesione do Calcite, a wtyczki mają zyskać możliwość samodzielnego zapisywania światów. W grze Minecraft: Java Edition możesz już korzystać z poniższych funkcji.

- Znajdziesz serwer na liście i dołączysz do niego bezpośrednio lub przez proxy Velocity. Możesz grać w trybie online z kontem Mojang albo w trybie offline.
- Możesz pisać na czacie. Calcite sprawdza podpisy wiadomości tak samo jak serwer vanilla.
- Możesz zwiedzać świat podstawowy, Nether i End, także z paczkami danych takimi jak Terralith. Calcite generuje światy tak samo jak serwer vanilla, a do zapisu i odczytu używa tego samego formatu.
- W trybie przetrwania możesz niszczyć i stawiać bloki, używać bloków i przedmiotów, zarządzać ekwipunkiem, wytwarzać przedmioty, przetapiać surowce, warzyć mikstury, zaklinać i handlować. Moby pojawiają się i zachowują jak w wersji vanilla. Możesz je też rozmnażać. Tak samo działają mechanizmy z redstone’u, płyny, ticki bloków, walka, efekty, łupy i postępy. Możesz też odeprzeć najazd i walczyć ze smokiem Endu lub Witherem.

Dla każdej z tych funkcji system testowy porównuje pakiet po pakiecie odpowiedzi Calcite i serwera vanilla. [Celowe różnice](../../../../../rig/differences/README.md) są udokumentowane. Działają polecenia znane z wersji vanilla, w tym `ban`, `whitelist` i `op`, a także funkcje, predykaty, modyfikatory przedmiotów i receptury z paczek danych oraz polecenia `/reload` i `/datapack`. Gdy spróbujesz użyć funkcji, której Calcite jeszcze nie obsługuje, w konsoli zobaczysz komunikat „… isn't in Calcite yet”. [Wtyczki](installing-plugins.md) zainstalujesz poleceniem `/plugin`.

W systemach Linux i macOS gracze pozostają połączeni z serwerem zarówno podczas restartu po aktualizacji, jak i w razie awarii. W razie awarii tracą postępy co najwyżej z ostatniej ćwierci sekundy gry. Więcej na ten temat znajdziesz w poradniku [Restarty, awarie i hosting](../hosting.md).

## Spis treści {#pages}

1. [Pierwsze kroki](start.md)
2. [Serwer Minecraft dla znajomych](friends.md)
3. [Przejście z serwera vanilla lub Paper](vanilla.md)
4. [Konfiguracja](configuration.md)
5. [Ile RAM-u potrzebuje serwer Minecraft?](server-ram.md)
6. [Restarty, awarie i hosting](../hosting.md)
7. [Jak zrestartować serwer Minecraft bez wyrzucania graczy](restart-without-kicking.md)
8. [Serwer Minecraft w Dockerze](docker.md)
9. [Szablon (egg) dla paneli Pterodactyl i Pelican](pterodactyl.md)
10. [Jak naprawić lagi na serwerze](lag.md)
11. [Profilowanie lagów na serwerze](profiling.md)
12. [Jak wstępnie wygenerować chunki](../pregen.md)
13. [Serwer za proxy](proxies.md)
14. [Kilka serwerów na jednym porcie](network.md)
15. [Jak wpuścić na serwer starsze wersje Minecrafta](older-versions.md)
16. [Jak zablokować X-ray na serwerze Minecraft](stop-xray.md)
17. [Konsola](console.md)
18. [Instalowanie wtyczek](installing-plugins.md)
19. [Jak uruchomić serwer Create z wtyczkami](create-server.md)
20. [Jak używać Distant Horizons na serwerze](distant-horizons.md)
21. [Nagrywanie i odtwarzanie](recording.md)
22. [Mapy światów i generatorów](maps.md)
23. [Jak zrobić wtyczkę do Minecrafta bez Javy](plugin-without-java.md)
24. [Twoja pierwsza natywna wtyczka w języku Calx](../plugins/first-plugin.md)
