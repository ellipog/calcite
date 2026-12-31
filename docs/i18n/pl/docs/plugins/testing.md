---
title: Testowanie wtyczki
description: Przetestuj wtyczkę na prawdziwym serwerze z graczami albo na samym hoście, w obu środowiskach wykonawczych i podczas odtwarzania nagrania.
---

# Testowanie wtyczki

`plugins/test` w repozytorium Calcite to pakiet do pisania testów, a `plugins/samples/template` to mała wtyczka, która z niego korzysta. Jedno polecenie kompiluje wtyczkę w wersji natywnej i WASM. Potem każdy test działa na osobnym serwerze z własnym światem i graczami.

## Testowanie na prawdziwym serwerze {#test-on-a-real-server}

Potrzebujesz:

- lokalnej kopii repozytorium Calcite i Calx.
- nocnej wersji Calcite nowszej niż z 29 grudnia 2026 albo Calcite 1.2 lub nowszego, rozpakowanego ze wszystkimi plikami. Wasmtime jest w archiwum obok serwera.
- programu `wasm-ld` w ścieżce `PATH`, do wersji WASM. W Linuksie i Homebrew jest w pakiecie `lld`, a w Windows w LLVM.

Uruchom testy szablonu:

```sh
cd plugins/samples/template
calx tests/welcome.calx --server /path/to/calcite --accept-eula
```

Opcja `--accept-eula` oznacza, że akceptujesz [EULA Minecrafta](https://aka.ms/MinecraftEULA). Wystarczy raz na każdym komputerze.

| Argument | Działanie |
| --- | --- |
| `gift` | Uruchamia tylko testy z tym tekstem w nazwie |
| `--native` | Testuje tylko wersję natywną |
| `--wasm` | Testuje tylko wersję WASM |
| `--server` | Serwer Calcite używany w testach. Bez tej opcji używany jest serwer ze zmiennej `CALCITE` albo `calcite` ze ścieżki `PATH` |
| `--limit` | Ile sekund może trwać test, zanim zostanie przerwany i uznany za nieudany, domyślnie 600 |

Jeśli któryś test się nie powiedzie, polecenie kończy się ze statusem 1, więc możesz użyć go w CI bez zmian.

### Pisanie testu {#write-a-test}

Skopiuj `plugins/samples/template`, aby zacząć własną wtyczkę. W pliku `calx.toml` ustaw `calcite` na `plugins/sdk` w lokalnej kopii repozytorium, a w `tests/calx.toml` ustaw `calcite_test` na `plugins/test`.

Test to funkcja, która dostaje `Game`:

```calx
import calcite_test.{Game, run_tests}

fn it_gives_one_gift(g: mut Game) {
    var bob = g.player("bob")
    bob.says("/gift")
    bob.has("bread", 3)
    bob.says("/gift")
    bob.hears("You've had your gift")
    bob.has("bread", 3)
}

fn main() {
    run_tests("..", [("gives one gift", it_gives_one_gift)])
}
```

Świat jest płaski, z trawą na y -61, więc gracze stoją na y -60. Zawsze jest południe i bezchmurnie. Moby się nie pojawiają, ogień się nie rozprzestrzenia, a uprawy nie rosną, chyba że test to zmieni. Gracze są w trybie przetrwania i nie są operatorami. W poleceniach `bob` nazywa się `AI-bob`. Na serwerze mieści się najwyżej 8 graczy.

| Cel | Funkcje |
| --- | --- |
| Wykonanie polecenia | `g.command`, `g.command_fails`, `g.answers` |
| Upływ czasu | `g.runs(200)` wykonuje 200 ticków najszybciej, jak się da |
| Sprawdzenie świata | `g.has_block`, `g.has_entities`, `g.logs` |
| Czat i polecenia gracza | `bob.says`, `bob.hears`, `bob.doesnt_hear` |
| Obsługa menu | `bob.sees_menu`, `bob.clicks`, `bob.closes_menu`, `bob.sees_no_menu` |
| Sprawdzenie gracza | `bob.has`, `bob.has_health`, `bob.is_at` |
| Chodzenie i budowanie | `bob.goes_to`, `bob.breaks`, `bob.holds`, `bob.uses` |
| Używanie przedmiotów i walka | `bob.uses_item`, `bob.uses_on`, `bob.attacks` |
| Sprawdzenie czegoś innego | `g.until("the shop is open", \|game\| ...)` |

Sprawdzenie czeka, aż warunek będzie spełniony, najwyżej 100 ticków. Inną liczbę podasz w `ticks`, na przykład `bob.hears("Time's up", ticks: 600)`. Wszystkie funkcje są opisane w `plugins/test/calcite_test.calx`.

### Pliki i ponowne uruchomienia {#files-and-restarts}

- Pliki z `tests/server/` są kopiowane na każdy serwer przed jego uruchomieniem, na przykład `tests/server/plugins/welcome/config.toml`.
- `g.writes` zapisuje plik, gdy serwer działa. Wtyczka czyta swoje ustawienia podczas ładowania, więc wywołaj potem `g.restarts()`. Gracze muszą wtedy dołączyć ponownie przez `bob.joins()`.
- `g.restarts()` zachowuje świat i zapisane dane. Tak sprawdzisz, co wtyczka pamięta.
- `g.logs` znajduje tylko to, co serwer wypisał od ostatniego uruchomienia.
- Katalog `data/` z samej paczki wtyczki ładuje się tylko w wersji natywnej. Aby przetestować paczkę danych w obu, umieść jej przestrzenie nazw w `tests/server/plugins/<id>/data/`, na przykład `data/welcome/function/`.

### Gdy test się nie powiedzie {#when-a-test-fails}

Wynik podaje wiersz w teście, czego oczekiwano i co było naprawdę, poprzedni krok oraz to, co wtyczka zapisała w dzienniku. Katalog serwera zostaje razem ze światem i dziennikami, a ostatni wiersz mówi, gdzie jest.

Jeśli wtyczka wywoła panikę albo przekroczy limit czasu, test się nie powiedzie, nawet gdy wszystkie sprawdzenia przeszły.

## Testowanie samego hosta {#test-the-host-alone}

Reszta tej strony opisuje testowanie wtyczki w programie, bez serwera. Przydaje się w pracy nad samym Calcite i do tego, czego serwer nie pokaże, na przykład odtwarzania nagrań.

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
