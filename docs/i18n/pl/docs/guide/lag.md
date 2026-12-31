---
title: Jak naprawić lagi na serwerze
description: Znajdź poleceniami /tps i /profile przyczynę lagów na serwerze Minecraft i usuń ją, czy to moby, farmy, wtyczki, nowy teren, czy sam komputer.
---

# Jak naprawić lagi na serwerze

Serwer Minecraft wykonuje 20 ticków na sekundę (TPS), więc każdy tick ma 50 milisekund. Gdy ticki trwają dłużej, moby, uprawy i redstone zwalniają dla wszystkich. `/profile` nagrywa ticki i pokazuje, co zajmuje czas.

Polecenia z tego poradnika działają na czacie, a bez `/` także w konsoli serwera. Na czacie `/tps` wymaga poziomu uprawnień 2, a `/profile` poziomu 3. Osoba, której nadasz uprawnienia operatora poleceniem `op`, ma poziom 4.

## 1. Sprawdź, czy to wina serwera {#1-check-that-its-the-server}

Użyj `/tps`, gdy występują lagi:

```text
TPS (5s, 10s, 1m, 5m, 15m): 2.2, 2.6, 14.0, 14.8, 14.8
MSPT (10s med/p95/max): 14.81 / 470.49 / 1388.99 ms  |  CPU 2.5%  |  RAM 939 MB / 42.75 GB
```

MSPT to liczba milisekund, które zajmuje jeden tick.

| Co widzisz | Co to znaczy |
| --- | --- |
| TPS równe 20 i najwyższe MSPT poniżej 50 | Serwer nadąża. Jeśli ktoś nadal ma lagi, sprawdź jego połączenie lub komputer. |
| TPS równe lub bliskie 20 i najwyższe MSPT znacznie powyżej 50 | Kilka ticków trwa za długo i gracze zauważają krótkie przycięcia. |
| TPS poniżej 20 | Serwer nie nadąża. |

## 2. Nagraj profil {#2-record-a-profile}

1. Użyj `/profile start 60s`, gdy występują lagi.
2. Po minucie nagrywanie zakończy się samo i dostaniesz link.
3. Otwórz link i przeczytaj sekcję **Wnioski** blisko góry strony. Znajdziesz tam najważniejsze przyczyny i to, jaką część każdego ticka zajmują.

Jeśli lagi pojawiają się i znikają, użyj `/profile spikes`. Polecenie wyświetla ostatnie wolne ticki i to, co zajęło czas w każdym z nich. Serwer zawsze je nagrywa. `/profile monitor` pokazuje wolne ticki na bieżąco, dopóki nie użyjesz `/profile monitor stop`.

Raport trafia na calcitemc.com i zostaje usunięty po zamknięciu. Aby pokazać go komuś innemu, kliknij **Udostępnij na 24 godziny**. Jeśli nie chcesz niczego przesyłać, użyj `/profile start 60s --local` i upuść wskazany plik na stronie [calcitemc.com/profile](https://calcitemc.com/pl/profile). Zawartość raportu opisuje sekcja [Wbudowany profiler](profiling.md#built-in-profiler).

## 3. Usuń przyczynę {#3-fix-what-it-found}

### Za dużo mobów lub przedmiotów {#too-many-mobs-or-items}

W sekcji „Wnioski” widzisz na przykład „Byty: 98% czasu przetwarzania ticka” albo „villager: 464,81 ms na tick”. „Obciążony chunk (1, 0)” wskazuje miejsce i podaje polecenie, które cię tam przeniesie.

- `/profile entities` liczy moby i przedmioty każdego rodzaju.
- `/profile chunks` wyświetla najbardziej zapełnione chunki. Kliknij współrzędne, aby się tam teleportować.

Trzymaj mniej zwierząt i osadników w jednym miejscu. `/kill @e[type=minecraft:item]` usuwa wszystkie przedmioty leżące na ziemi we wczytanych chunkach. To samo działa dla moba, na przykład `minecraft:villager`, ale znikną też moby z nazwami i nie da się tego cofnąć.

Powyższe liczby pochodzą z testu z 2500 osadników w jednej zagrodzie. Po ich usunięciu serwer wrócił do 20 TPS.

### Leje i inne maszyny {#hoppers-and-other-machines}

W sekcji „Wnioski” pojawia się blok, na przykład `hopper`. `/profile entities` liczy również takie bloki, w części „Top Block Entities”. Rozbierz te, których nie potrzebujesz.

Jeśli wyróżniają się wagoniki, łodzie lub spadający piasek, [ograniczą je dwa ustawienia](configuration.md#lag-machines).

### Duża część świata działa naraz {#much-of-the-world-running-at-once}

Moby, uprawy i redstone działają w chunkach w zasięgu `simulation-distance` od każdego gracza. Jeśli gracze są rozproszeni, a żaden mob ani chunk się nie wyróżnia, zmniejsz tę wartość w `server.properties`, na przykład z 10 do 5, i użyj `/restart`. Dla jednego gracza liczba aktywnych chunków na serwerze testowym spadła wtedy z 441 do 121. `/health` pokazuje ją jako „ticking”. Farmy położone dalej stoją, dopóki ktoś się do nich nie zbliży.

### Gracze wyruszają w nowe miejsca {#players-going-to-new-places}

Nowy teren wymaga dużo czasu procesora. Wygeneruj go, zanim dotrą tam gracze, poleceniem [`/pregen`](../pregen.md):

```text
pregen radius 5000
pregen start
```

### Wtyczki {#plugins}

`/profile plugins` pokazuje, ile czasu na tick zajmuje każda wtyczka. Zaktualizuj wolną wtyczkę poleceniem `/plugin update <id>` albo usuń ją poleceniem `/plugin remove <id>`, a potem użyj `/restart`.

### Za mało czasu procesora {#too-little-processor-time}

W sekcji „Wnioski” widzisz „Wolne ticki, którym zabrakło czasu CPU” albo „Wolne ticki ograniczone limitem CPU”. Ticki były gotowe do wykonania, ale komputer był zajęty lub wyczerpał się limit CPU w twoim planie hostingowym. Zatrzymaj inne programy na komputerze, zwiększ limit albo zmniejsz `simulation-distance`. Raport zawiera te informacje tylko wtedy, gdy serwer działa w Linuksie.

### Wolny dysk {#a-slow-disk}

W sekcji „Wnioski” widzisz „Wolne ticki oczekujące na dysk lub wątek”. Sprawdź, czy z dysku nie korzystała wtedy kopia zapasowa lub inny program, i trzymaj świat na dysku SSD.

## 4. Sprawdź, czy pomogło {#4-check-that-it-worked}

Użyj `/tps` ponownie po 10 sekundach. Dwie pierwsze wartości TPS i MSPT pochodzą z ostatnich sekund, a pozostałe nadal uwzględniają czas, gdy występowały lagi.

## Jeśli potrzebujesz pomocy {#if-you-need-help}

`/diag` profiluje serwer przez 10 sekund i zapisuje w `debug/diag/` plik tekstowy, który możesz komuś przekazać. Polecenie wymaga poziomu uprawnień 4. Przeczytaj plik, zanim go udostępnisz. Jego zawartość opisuje sekcja [Plik diagnostyczny do przekazania](profiling.md#a-file-to-hand-over).
