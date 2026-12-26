---
title: Testowanie wtyczki
description: Sprawdź komunikaty wtyczki i wpisy w dzienniku, a następnie przetestuj jej działanie w obu środowiskach wykonawczych i podczas odtwarzania nagrania.
---

# Testowanie wtyczki

Zacznij od poradnika [Twoja pierwsza natywna wtyczka w języku Calx](first-plugin.md). Użyj opisanego tam katalogu tymczasowego i programu testowego `src/try_hello.calx`. Zostaw katalog `plugins` działającego serwera bez zmian.

Możesz też [wyświetlić mapę i sprawdzić działanie generatora świata](../guide/maps.md#check-a-generator) bez pisania programu testowego.

## Sprawdzanie komunikatów i wpisów w dzienniku {#check-notices-and-logs}

Wywołaj `PluginHost.start` z ustawieniami testowanej wtyczki. Odczytaj komunikaty zaraz po uruchomieniu hosta i po każdym testowanym wywołaniu. Jeśli pojawi się `Notice.Refused` lub `Notice.Faulted`, test powinien zakończyć się niepowodzeniem. Sprawdź, czy `Notice.Loaded` zawiera oczekiwaną nazwę i wersję wtyczki, a `Notice.Log` właściwy identyfikator wtyczki i treść komunikatu. W przypadku `hello` spodziewaj się wersji `0.1.0` i komunikatu `Hello from Calx!`. Porównuj tylko te pola. Pomiń sformatowany wiersz konsoli i znacznik czasu. Na koniec zamknij hosta.

[Instancja live](live-instance.md#testing) wymaga serwera z załadowanymi światami, dlatego sprawdź jej działanie za pomocą poleceń na serwerze testowym.

## Nagrywanie i odtwarzanie {#record-and-replay}

Aby przetestować odtwarzanie, uruchom hosta za pomocą `PluginHost.before_packs_with_inputs` i obiektu `Link`, który będzie rejestrował decyzje. Na podstawie nagrania utwórz obiekt `Link` do odtwarzania. Uruchom nową instancję hosta z tym obiektem i przekaż jej te same dane wejściowe. Ponownie sprawdź wyniki i komunikaty. Upewnij się też, że podczas odtwarzania wykorzystano wszystkie zapisane decyzje. Jeśli działanie wtyczki zależy od przekroczenia limitu czasu, przekaż do testu zegar, którym możesz sterować. Test zadziała wtedy niezależnie od obciążenia komputera.

## Uruchamianie tego samego testu w obu środowiskach wykonawczych {#run-the-same-test-in-both-runtimes}

W katalogu głównym lokalnej kopii repozytorium Calcite uruchom test odtwarzania wskazań zegara. Program testowy kompiluje wtyczkę testową osobno w wersji natywnej i w wersji WASM. Każdą wersję uruchamia w osobnym procesie potomnym, dzięki czemu Windows może zwolnić bibliotekę natywną przed usunięciem plików testowych.

Najpierw pobierz plik JAR z wymaganą wersją serwera Vanilla.

```sh
calx oracle/fetch.calx
calx src/test/plugin_clock_replay.calx
```

Dodaj katalog z `wasm-ld` do zmiennej `PATH` i skonfiguruj Wasmtime zgodnie z poradnikiem [Budowanie wtyczki WASM](wasm.md). Upewnij się, że test rzeczywiście wykonano w obu środowiskach. W wynikach powinny pojawić się wpisy `native ok` i `wasm ok`, bez komunikatu o pominięciu Wasmtime. Przykład w `src/test/plugin_clock_replay.calx` pokazuje, jak ustalić, którą wtyczkę załadowano, wywołać jej funkcje i porównać decyzje podjęte podczas nagrywania i odtwarzania.
