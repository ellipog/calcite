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

Calcite odczytuje i zapisuje światy w formacie vanilla. Dotyczy to plików regionów, pliku `level.dat`, danych graczy i wszystkich pozostałych plików. Możesz więc przenieść świat z serwera vanilla do Calcite i z powrotem. Na wszelki wypadek zrób kopię zapasową, bo Calcite nie ma jeszcze stabilnego wydania.

Świat z serwera Paper 26.4.1 możesz otworzyć bez żadnych zmian. Paper zapisuje ziarno świata, reguły gry, pogodę, czas, dane wędrownego handlarza i zaplanowane funkcje osobno w folderze każdego wymiaru. Calcite stosuje dane z wymiaru podstawowego do całego świata. Pliki specyficzne dla Paper pozostają bez zmian.

Calcite aktualizuje starsze światy tak samo jak serwer vanilla, stosując poprawki do danych wprowadzone w Minecrafcie od wersji 1.9. Podobnie jak serwer vanilla traktuje wcześniejsze dane tak, jakby pochodziły z wersji 1.9. Nie otwiera światów sprzed wersji 1.2, które nadal są zapisane w formacie McRegion.

## Paczki danych {#data-packs}

Paczki danych znajdują się w folderze `datapacks` w katalogu świata. Calcite wczytuje je wraz z nakładkami i filtrami tak samo jak serwer vanilla. Paczki do generowania świata, takie jak Terralith i Terratonic, również generują taki sam teren jak w wersji vanilla. Dane z oryginalnej gry pochodzą z pliku JAR klienta Minecrafta. Calcite odczytuje je z zainstalowanej gry lub pobiera przy pierwszym uruchomieniu. Sam Calcite nie zawiera kodu ani zasobów firmy Mojang.

## Celowe różnice {#deliberate-differences}

Każdą celową różnicę względem wersji vanilla dokumentujemy wraz z przypadkami testowymi, których dotyczy. Dzięki temu poprawka nie ukryje błędu, a błędu nie uznamy za poprawkę. Każda różnica ma swoją kategorię. Calcite naprawia błąd wersji vanilla (`bug`), usuwa lukę, którą można wykorzystać w grze (`exploit`), oferuje dodatkową funkcję (`feature`), przedstawia się jako Calcite (`identity`) lub stosuje optymalizację zauważalną tylko dla systemu testowego (`performance`). Do kategorii `platform` należą przypadki, w których działanie serwera vanilla zależy od maszyny wirtualnej Javy lub systemu operacyjnego.

<!-- differences -->

Listę różnic wraz z przypadkami testowymi znajdziesz w katalogu [`rig/differences/`](../../../../../rig/differences/README.md).
