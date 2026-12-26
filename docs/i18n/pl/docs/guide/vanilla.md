---
title: Światy i zgodność z wersją vanilla
description: Dowiedz się, jak sprawdzamy zgodność z wersją vanilla, gdzie Calcite celowo działa inaczej i jak przenieść świat.
---

# Światy i zgodność z wersją vanilla

Wszędzie tam, gdzie różnicę mógłby zauważyć gracz lub gdzie mogłaby ona wpłynąć na działanie farmy albo paczki danych, Calcite ma działać dokładnie tak jak oryginalny serwer Minecrafta, co do bitu. Wyjątkiem są błędy i luki w wersji vanilla, które Calcite naprawia i dokumentuje.

## Jak sprawdzamy zgodność {#how-its-checked}

System testowy przekazuje te same dane wejściowe do kodu serwera vanilla i do kodu Calcite, a następnie porównuje wyniki bit po bicie. W przypadku liczb zmiennoprzecinkowych porównuje ich zapis binarny, więc nawet najmniejsza różnica oznacza błąd. Wyniki serwera vanilla rejestrujemy raz, a ich sumy kontrolne zapisujemy w repozytorium. Po każdej zmianie porównujemy z nimi wyniki Calcite. Testy obejmują między innymi następujące obszary.

- **Generowanie świata.** Dla wszystkich ziaren z zestawu testowego świat podstawowy, Nether i End są zgodne z wersją vanilla blok po bloku. W testach z paczkami Terralith i Terratonic sprawdziliśmy 264 chunki. W każdym z nich zgadzają się wszystkie bloki, których położenie wersja vanilla określa jednoznacznie. Różnice dotyczą tylko bloków, których rozmieszczenie zależy od kolejności dekorowania chunków. Również serwer vanilla nie ustala tej kolejności z góry.
- **Oświetlenie.** We wszystkich testach poziom światła (od 0 do 15) dla każdego bloku jest taki sam jak w wersji vanilla.
- **Protokół.** W testach logowania i konfiguracji wszystkie pakiety są identyczne jak w wersji vanilla. W oficjalnym kliencie Mojang możesz dołączyć do serwera, chodzić po świecie i pisać na czacie.
- **Zapis świata.** Świat utworzony w wersji vanilla, a następnie wczytany i zapisany przez Calcite, możesz ponownie otworzyć w wersji vanilla.
- **Zgodność niezależnie od liczby wątków.** Gdy odtworzysz na jednym wątku sesję nagraną na wielu wątkach, otrzymasz te same pakiety i wpisy w dzienniku.

W [pliku README systemu testowego](../../../../../rig/README.md) znajdziesz opis jego działania i instrukcję uruchamiania.

## Przenoszenie świata {#moving-a-world}

Calcite odczytuje i zapisuje światy w formacie vanilla. Dotyczy to plików regionów, pliku `level.dat`, danych graczy i wszystkich pozostałych plików. Możesz więc przenieść świat z serwera vanilla lub Paper do Calcite i z powrotem.

### Do Calcite {#to-calcite}

1. Zatrzymaj stary serwer i skopiuj cały jego folder w bezpieczne miejsce.
2. [Zainstaluj Calcite](start.md) w nowym folderze, uruchom go raz i zatrzymaj.
3. Usuń nowy świat, czyli folder `world` w folderze Calcite, i skopiuj w jego miejsce stary. Jeśli ma inną nazwę, wpisz ją w `level-name` w pliku `server.properties`.
4. Aby zachować ustawienia i listy graczy, skopiuj też `server.properties`, `ops.json`, `whitelist.json`, `banned-players.json` i `banned-ips.json`.
5. Uruchom Calcite.

Jeśli Calcite zainstalowano w Linuksie jako root lub używasz Dockera, skopiowane pliki muszą należeć do użytkownika, na którego koncie działa serwer. W przypadku instalatora jest to `calcite`, a w [obrazie Dockera](docker.md#data) użytkownik o UID 1000.

Przy przejściu z serwera Paper:

- Wtyczki do Paper, ich dane i własne ustawienia Paper nie działają w Calcite.
- Świat z serwera Paper 26.4.1 możesz otworzyć bez żadnych zmian. Paper zapisuje ziarno świata, reguły gry, pogodę, czas, dane wędrownego handlarza i zaplanowane funkcje osobno w folderze każdego wymiaru. Calcite stosuje dane z wymiaru podstawowego do całego świata. Pliki specyficzne dla Paper pozostają bez zmian.
- Paper w wersjach starszych niż 26.1 przechowuje Nether i End poza folderem świata. Zanim Calcite po raz pierwszy otworzy świat, skopiuj do jego folderu `world_nether/DIM-1` i `world_the_end/DIM1` jako `DIM-1` i `DIM1`. Bez nich Calcite utworzy nowy Nether i End.
- Jeśli Calcite otworzył już taki świat, a w nowym Netherze i Endzie nikogo jeszcze nie było, zatrzymaj serwer. Skopiuj istniejące foldery spośród `region`, `entities` i `poi` z `world_nether/DIM-1` do `world/dimensions/minecraft/the_nether` oraz z `world_the_end/DIM1` do `world/dimensions/minecraft/the_end`. W ten sposób nie przeniesiesz chunków wczytanych na stałe ani granic świata.

### Z powrotem na serwer vanilla lub Paper {#back-to-vanilla-or-paper}

1. Zatrzymaj Calcite poleceniem `stop`. Jeśli uległ awarii, uruchom go ponownie i dopiero wtedy zatrzymaj, bo przy uruchamianiu przywraca w świecie ostatnie chwile sprzed awarii.
2. Skopiuj cały jego folder w bezpieczne miejsce.
3. Skopiuj folder świata na drugi serwer w miejsce jego świata. Serwer ten musi używać tej samej wersji Minecrafta co Calcite lub nowszej.

Nie będzie tam bloków dodanych przez wtyczki Calcite.

Świat pochodzący z serwera Paper 26.4.1 zachowa tam reguły gry, czas, pogodę i zaplanowane funkcje, które Paper zapisał jako ostatnie. Zmiany wprowadzone w nich w Calcite nie zostaną przeniesione.

### Starsze światy {#older-worlds}

Calcite aktualizuje starsze światy tak samo jak serwer vanilla, stosując poprawki do danych wprowadzone w Minecrafcie od wersji 1.9. Podobnie jak serwer vanilla traktuje wcześniejsze dane tak, jakby pochodziły z wersji 1.9. Nie otwiera światów sprzed wersji 1.2, które nadal są zapisane w formacie McRegion. Zaktualizowanego świata nie otworzysz już w starszej wersji.

## Paczki danych {#data-packs}

Paczki danych znajdują się w folderze `datapacks` w katalogu świata. Calcite wczytuje je wraz z nakładkami i filtrami tak samo jak serwer vanilla. Paczki do generowania świata, takie jak Terralith i Terratonic, również generują taki sam teren jak w wersji vanilla. Dane z oryginalnej gry pochodzą z pliku JAR klienta Minecrafta. Calcite odczytuje je z zainstalowanej gry lub pobiera przy pierwszym uruchomieniu. Sam Calcite nie zawiera kodu ani zasobów firmy Mojang.

## Celowe różnice {#deliberate-differences}

Każdą celową różnicę względem wersji vanilla dokumentujemy wraz z przypadkami testowymi, których dotyczy. Dzięki temu poprawka nie ukryje błędu, a błędu nie uznamy za poprawkę. Każda różnica ma swoją kategorię. Calcite naprawia błąd wersji vanilla (`bug`), usuwa lukę, którą można wykorzystać w grze (`exploit`), oferuje dodatkową funkcję (`feature`), przedstawia się jako Calcite (`identity`) lub stosuje optymalizację zauważalną tylko dla systemu testowego (`performance`). Do kategorii `platform` należą przypadki, w których działanie serwera vanilla zależy od maszyny wirtualnej Javy lub systemu operacyjnego.

<!-- differences -->

Listę różnic wraz z przypadkami testowymi znajdziesz w katalogu [`rig/differences/`](../../../../../rig/differences/README.md).
