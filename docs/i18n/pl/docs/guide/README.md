---
title: Jak prowadzić serwer Calcite
description: Instalacja, konfiguracja, wstępne generowanie chunków, serwery proxy, konsola i profilowanie.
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
2. [Gra ze znajomymi](friends.md)
3. [Konfiguracja](configuration.md)
4. [Restarty, awarie i hosting](../hosting.md)
5. [Jak zrestartować serwer Minecraft bez wyrzucania graczy](restart-without-kicking.md)
6. [Docker i panele hostingowe](docker.md)
7. [Wstępne generowanie chunków](../pregen.md)
8. [Serwer za proxy](proxies.md)
9. [Konsola](console.md)
10. [Instalowanie wtyczek](installing-plugins.md)
11. [Jak uruchomić serwer Create z wtyczkami](create-server.md)
12. [Nagrywanie i odtwarzanie](recording.md)
13. [Światy i zgodność z wersją vanilla](vanilla.md)
14. [Mapy światów i generatorów](maps.md)
15. [Profilowanie](profiling.md)
16. [Twoja pierwsza natywna wtyczka w języku Calx](../plugins/first-plugin.md)
