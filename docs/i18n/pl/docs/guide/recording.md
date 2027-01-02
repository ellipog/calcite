---
title: Nagrywanie i odtwarzanie
description: Jak nagrywać dane wejściowe serwera i odtwarzać je w sposób deterministyczny.
---

# Nagrywanie i odtwarzanie

Calcite potrafi nagrać wszystko, co dociera do serwera z zewnątrz, a następnie to odtworzyć. Błąd zgłoszony przez gracza możesz odtworzyć tyle razy, ile chcesz, zawsze w tym samym ticku i z tymi samymi pakietami. Po wprowadzeniu poprawki odtwórz nagranie jeszcze raz, żeby sprawdzić, czy błąd zniknął.

## Nagrywanie {#record}

W pliku `calcite.properties` włącz nagrywanie.

```properties
record-inputs=true
```

Od tej pory przy każdym uruchomieniu serwera w folderze `recordings/` powstaje nowy dziennik danych wejściowych. Nazwa pliku zawiera datę i kolejny numer w danym dniu, np. `2026-10-28-1.inputs`, potem `-2` i tak dalej. Calcite zapisuje w nim, co i kiedy serwer odebrał z sieci. Rejestruje też każdy tick, odczyty zegara, wylosowane bajty, odpowiedzi usług Mojang, każdy wiersz wpisany w konsoli i dane odczytane z plików świata. Dane trafiają do dziennika w kolejności, w jakiej serwer ich potrzebował. Calcite zapisuje też skrót każdego wysłanego pakietu i każdego wiersza dziennika serwera.

Jeśli korzystasz z wtyczek, Calcite rejestruje też, jak upływ czasu wpływał na ich wywołania w trakcie ticków oraz przy wczytywaniu wtyczek i usuwaniu ich z pamięci. Zapisuje, które wywołania przekroczyły limit czasu, które serwer pominął z powodu wyczerpania budżetu wtyczki na dany tick i kiedy wystąpił każdy błąd. Podczas odtwarzania serwer kieruje się tymi zapisami zamiast bieżącymi wskazaniami zegara. Dzięki temu nawet na szybszym lub wolniejszym komputerze serwer przerywa wywołania, pomija je i wyłącza wtyczki dokładnie w tych samych momentach co podczas nagrywania. W trakcie nagrywania nie możesz przeładowywać wtyczek bez restartu serwera.

Wtyczka z uprawnieniem `world_files`, np. tworząca kopie zapasowe, odczytuje całe światy. Dziennik zawiera tylko liczbę bajtów z każdego takiego odczytu i ich sumę kontrolną. Odtwarzanie nie może przekazać wtyczce ich zawartości, więc informuje o tym, gdy do niego dojdzie, i od tego miejsca przestaje być zgodne.

Po każdej iteracji pętli dziennik zapisuje osobny wątek, więc wątek ticków nigdy nie czeka na dysk. Obliczenie skrótu każdego wysłanego chunka o rozmiarze 7 KB zajmuje około mikrosekundy. Po wyłączeniu nagrywania ten koszt znika.

Dziennik zawiera dane przesłane przez graczy i klucz prywatny serwera. Nie udostępniaj go nikomu.

## Odtwarzanie {#replay}

Uruchom serwer w tym samym folderze i podaj ścieżkę do dziennika.

```sh
./calcite --replay recordings/2026-10-28-1.inputs
```

Serwer działa bez dostępu do sieci. Za każdym razem, gdy potrzebuje danych z zewnątrz, pobiera je z dziennika. Sprawdza też, czy wysyła te same pakiety i zapisuje w dzienniku serwera te same wiersze co podczas nagrywania.

```text
Replayed recordings/2026-10-28-1.inputs: 55 ticks, 8 packets and lines compared, 0 different
```

Przy pierwszej rozbieżności serwer zatrzymuje odtwarzanie i wskazuje, gdzie ją wykrył, np. `at tick 5, connection 2 was sent packet 0x02 of 40 bytes, where the recording sent connection 2 packet 0x03 of 3 bytes`.

Dziennik nie zawiera plików, które serwer odczytuje przy uruchamianiu, więc do odtwarzania użyj tych samych ustawień i tego samego świata. Podczas odtwarzania serwer nie zapisuje niczego w świecie, a komunikaty wypisuje tylko w konsoli.

Host wtyczek ma osobny mechanizm odtwarzania. Opisuje go rozdział [Asynchroniczne operacje wejścia i wyjścia](../plugins/async-io.md).

## Dlaczego to działa {#why-it-works}

Tick serwera jest deterministyczny. Gdy serwer otrzymuje te same dane w tej samej kolejności, wykonuje te same operacje niezależnie od liczby wątków. Wszystkie dane z zewnątrz przechodzą przez jeden punkt, w którym Calcite je nagrywa. Podczas odtwarzania ich źródłem jest dziennik. Każdy test sieciowy w zestawie testów Calcite nagrywa swój scenariusz i go odtwarza. Dzięki temu testy sprawdzają, czy każdą z badanych ścieżek wykonania da się dokładnie odtworzyć.
