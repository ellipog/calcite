---
title: Ponowne wczytywanie wtyczek
description: Jak wczytać nową wersję wtyczki na działającym serwerze za pomocą /plugin reload, co zostanie zachowane i kiedy serwer odmówi wczytania.
---

# Ponowne wczytywanie wtyczek

Poleceniem `/plugin reload <id>` zastąpisz działającą wtyczkę jej aktualną wersją z katalogu `plugins/`. Gracze mogą w tym czasie pozostać na serwerze. Polecenie `/plugin reload <id> --cascade` wczyta następnie także wtyczki, które od niej zależą. Szczegóły znajdziesz w sekcji [Usługi](#services). Polecenie `/plugin reload all` ponownie wczytuje wszystkie działające wtyczki w pierwotnej kolejności. Polecenia te są dostępne dla właścicieli serwera (poziom uprawnień 4) i z konsoli.

Polecenie uruchamia też od nowa wtyczkę [wyłączoną z powodu awarii](capabilities-and-budgets.md#faults), z jej obecnego pliku. Działa ona wtedy tak jak po ponownym uruchomieniu serwera: jej awarie liczą się od zera, a jej wcześniejsze polecenia, węzły uprawnień, zadania, paski bossów i otwarte menu znikają. Zapisane rekordy pozostają. Wcześniejsze uchwyty do jej usług zwracają `stale_handle`, więc wtyczka, która je wywołuje, musi wyszukać je ponownie. Polecenie `/plugin reload` wydane w konsoli nie wywołuje `command_preprocess` dla wskazanej wtyczki, aby uszkodzona wtyczka nie policzyła tego jako kolejnej awarii.

## Jak przebiega zmiana wersji {#what-happens}

1. Odpowiedź na polecenie otrzymujesz od razu. Host przygotowuje nową wersję poza wątkiem ticków. Tak jak przy uruchamianiu serwera odnajduje plik wtyczki na podstawie jej identyfikatora, sprawdza go i ustala uprawnienia wtyczki. Następnie rozpakowuje, kompiluje lub kopiuje bibliotekę natywną albo kompiluje moduł WASM.
2. Pod koniec ticka host wywołuje `save` i `stop` dla [instancji live](live-instance.md#the-life-of-an-instance) starej wersji, jeśli wtyczka ją ma. Następnie wywołuje `on_unload` starej wersji i `on_load` nowej. W przypadku wtyczki z `follows = "paper"` i `whole_world` `on_unload` wykonuje się przed tym wszystkim, z użyczonymi jej światami i graczami serwera. To, co tam zrobi, jest gotowe, zanim wczyta się nowa wersja.
3. Jeśli wszystko się powiedzie, nowa wersja zajmuje miejsce starej w kolejności wczytywania. Jej funkcja `@on_reload` otrzymuje numer poprzedniej wersji, a gracze dostają nowe drzewo poleceń.
4. Operatorzy otrzymują potwierdzenie z numerami starej i nowej wersji oraz czasem trwania zmiany. W razie niepowodzenia poznają jego przyczynę.

Jeśli przygotowanie nowej wersji się nie powiedzie albo jej funkcja `on_load` zwróci błąd lub zostanie przerwana z powodu awarii, stara wersja działa dalej jak dotąd. Host przywraca jej polecenia, węzły uprawnień, zadania, obsługę zdarzeń, kontrolę nad mobami i konfigurację. Odrzuca wszystko, co nowa wersja zapisała, wysłała lub narysowała. Jeśli funkcja `on_unload` starej wersji już się wykonała, host nie wczytuje tej wersji ponownie, podobnie jak po nieudanym restarcie bez rozłączania graczy. Dla jej instancji live ponownie wywołuje `start`.

## Co zachowuje nowa wersja {#what-the-new-version-keeps}

| Co zostaje zachowane | Czego nowa wersja nie przejmuje |
| --- | --- |
| Trwałe rekordy i rekordy sesji. Jeśli pole `version` wskazuje starszą wersję rekordu, przy odczycie host przekazuje go do funkcji `@migrate`. | Polecenia i węzły uprawnień. Nowa wersja rejestruje własne w `on_load`. |
| Wiadomości oczekujące na dostarczenie do wtyczki. | Zaplanowane zadania. Nowa wersja sama planuje swoje zadania. |
| Strumienie liczb losowych wtyczki. | Asynchroniczne operacje wejścia i wyjścia rozpoczęte przez starą wersję. Host anuluje je tak jak przy wyładowaniu wtyczki. |
| Miejsce w kolejności wczytywania oraz kontrola nad tymi typami mobów, których obsługę wtyczka ponownie przejmie w `on_load`. | Subskrypcje zdarzeń. Nowa wersja ponownie subskrybuje zdarzenia w `on_load`. |
| Cele mobów, które nowa wersja ponownie dodaje w `on_load` w tej samej kolejności, z tym samym priorytetem i tym samym zakresem sterowania. Zachowują swoje miejsca na listach celów mobów, niezależnie od tego, czy są w tej chwili aktywne. Ich wywołania obsługuje nowa wersja. | Zmiany celów i ścieżek. Nowa wersja wprowadza własne zmiany w `on_load`. Jeśli pominie cel lub doda go inaczej, w następnym ticku serwer usunie go z list celów odpowiednich mobów bez wywoływania `stop`. Jeśli nowa wersja przestanie ustawiać dodatkowy koszt przejścia lub typ ścieżki, w tym samym ticku serwer przywróci odpowiednie wartości z wersji Vanilla. |
| Uchwyty innych wtyczek do usług, które wtyczka ponownie eksportuje w wymaganej przez nie wersji. | Wyniki wyszukiwania usług innych wtyczek. Nowa wersja wyszukuje te usługi ponownie. |
| | Zawartość pamięci [instancji live](live-instance.md#the-life-of-an-instance). Wcześniej host zleca tej instancji zapisanie danych. |
| | Obiekty wirtualne wtyczki. Po wczytaniu nowej wersji serwer usuwa je u wszystkich graczy. |

Host ponownie odczytuje konfigurację przed wywołaniem `on_load` nowej wersji, więc `Config.get` zwraca aktualną zawartość pliku. Wartości domyślne dodane przez nową wersję trafiają do pliku dopiero po przejęciu przez nią pracy. Jeśli host odrzuci nową wersję po wywołaniu `on_load`, plik pozostanie bez zmian.

```calx
import calcite.{AbiError, GlobalCtx, LOG_LEVEL_INFO}
import calcite.attrs.{on_reload}
import calcite.kit.{log}

@on_reload
pub fn reloaded(ctx: GlobalCtx, previous: String) ! AbiError {
    try log(ctx, LOG_LEVEL_INFO, "replaced {previous}")
}
```

Struktura odpowiadająca tej funkcji nosi jej nazwę zapisaną w konwencji `CamelCase` (tutaj `Reloaded`). Umieść ją razem z pozostałymi składnikami wtyczki w strukturze `@plugin`.

## Usługi {#services}

Gdy ponownie wczytujesz wtyczkę eksportującą [usługi](services.md), korzystające z nich wtyczki nadal działają. Host pamięta, jakie wymagania dotyczące wersji podała każda wtyczka przy wyszukiwaniu usługi. Jeśli wtyczka wyszukała tę samą usługę z ponad 16 różnymi wymaganiami, od tej pory akceptuje tylko dokładnie tę wersję, którą znalazła. Usługa zachowuje uchwyt, jeśli nowa wersja wtyczki eksportuje ją pod tą samą nazwą i w wersji spełniającej wymagania wszystkich korzystających z niej wtyczek. Mogą one nadal używać dotychczasowego uchwytu. Do chwili zmiany wywołania trafiają do starej wersji, a od następnego ticka do nowej.

Gdyby nowa wersja przestała eksportować usługę lub udostępniła ją w wersji niezgodnej z wymaganiami innej wtyczki, uchwyt używany przez tę wtyczkę straciłby ważność. Próby wywołania usługi zwracałyby wtedy `stale_handle`. Serwer odmawia wtedy ponownego wczytania i podaje nazwę wtyczki korzystającej z usługi oraz nazwę usługi. Wyjątek stanowi sytuacja, gdy w ramach tego samego polecenia serwer wczyta następnie także wtyczkę korzystającą z usługi. Jej nowa wersja ponownie wyszuka usługę w `on_load`. Wyjątek nie ma zastosowania, jeśli serwer odrzuci nową wersję tej wtyczki z innego powodu, np. ze względu na zmianę uprawnień.

Z opcją `--cascade` serwer po wczytaniu wskazanej wtyczki ponownie wczytuje wszystkie działające wtyczki, które wymieniają ją w sekcji `[dependencies]` lub wyszukały którąś z jej usług. Następnie robi to samo z wtyczkami zależnymi od nich i tak dalej. Zachowuje kolejność wczytywania i każdą wtyczkę wymienia osobno. Zależności każdej z nich sprawdza na podstawie sekcji `[dependencies]` jej nowej wersji. Dzięki temu wtyczka i wszystkie zależne od niej wtyczki mogą razem przejść na nową wersję główną. Jeśli nie uda się wczytać nowej wersji zależnej wtyczki, jej stara wersja nadal działa, ale przy wywołaniu usługi, która utraciła zgodność, otrzyma `stale_handle`. Polecenie `/plugin reload all` i tak wczytuje ponownie wszystkie wtyczki. Jeśli wtyczka korzystająca z usługi jest w kolejce za jej dostawcą, nie blokuje jego aktualizacji.

Jeśli wtyczka wyszuka usługę, a następnie jej ponowne wczytanie się nie powiedzie, host przywraca poprzednie wymagania tej wtyczki dotyczące wersji usługi. Obowiązują one także przy kolejnych próbach ponownego wczytania dostawcy usługi.

## Kiedy serwer odmawia ponownego wczytania {#when-its-refused}

W poniższych sytuacjach serwer odmawia ponownego wczytania wtyczki i pozostawia działającą wersję bez zmian.

- Serwer nagrywa lub odtwarza dane wejściowe. Nagranie nie może zawierać nowego kodu wtyczki.
- Serwer właśnie się zatrzymuje lub uruchamia ponownie.
- Serwer już przygotowuje inną zmianę wersji.
- Wtyczka ani nie działa, ani nie została wyłączona z powodu awarii, brakuje jej pliku lub dwa pliki mają ten sam identyfikator wtyczki.
- Bieżąca lub nowa wersja ma ustawienie `reloadable = false` w pliku `plugin.toml`.
- Wtyczka jest aktualnie używanym lokalnym dostawcą tożsamości lub tłumaczy protokół aktywnego połączenia.
- Wtyczka trafiła do kwarantanny z powodu awarii albo jest wtyczką natywną, którą od uruchomienia serwera wczytano ponownie już 32 razy.
- Nowa wersja nie przechodzi kontroli wykonywanych przy starcie serwera. Przyczyną może być wersja API lub protokołu, poziom zaufania albo błąd kompilacji.
- Wtyczka generuje teren, zmienia funkcje przechwytujące ruch sieciowy lub wprowadza w rejestrze zmianę, na którą nie pozwalają zasady operatora.
- Nowa wersja otrzymuje inne uprawnienia, ma inny poziom zaufania, wskazuje inny katalog danych albo jej pakiet zawiera inną paczkę danych.
- Zależna wtyczka nie akceptuje nowej wersji i nie zostanie następnie zastąpiona wersją, która ją akceptuje. Odmowa nastąpi też wtedy, gdy sama nowa wersja wymaga innej wtyczki, która nie działa na serwerze w wymaganej wersji.
- Nowa wersja uniemożliwia innej wtyczce dalsze korzystanie z jednej ze swoich usług, a serwer nie wczyta potem ponownie tej drugiej wtyczki.
- Nowa wersja usuwa pole ze zdarzenia zdefiniowanego przez wtyczkę, zmienia jego typ lub zmienia zasady modyfikacji jego wartości.
- Serwer nie może odczytać pliku konfiguracyjnego wtyczki.

Jeśli trzeba ponownie uruchomić serwer, komunikat o odmowie wskazuje polecenie `/restart`. Jeśli wystarczy dodać opcję `--cascade`, komunikat również o tym informuje.

Ustawienie `reconfigure` pozwala wtyczce dodawać, zmieniać i usuwać własne [receptury](registries.md#recipes) podczas `/plugin reload`. Jeśli zmieniają się tylko receptury, gracze kontynuują grę bez ponownej konfiguracji klienta.

Stara wersja wykonuje `on_unload`, zanim nowa wywoła `on_load`. Jeśli rejestracje lub usługi eksportowane przez nową wersję są niezgodne z dotychczasowymi albo wątki robocze nie mogą przełączyć się na nowe rejestry, stara wersja wznawia pracę z własnymi rejestracjami i usługami.

Przy domyślnym ustawieniu `plugin-reload-registry-policy=refuse` zmiana w synchronizowanych rejestrach wymaga użycia `/restart`. Ustaw `reconfigure`, aby zezwolić na dodawanie wpisów i [zgodne zmiany przedmiotów](registries.md#items-on-vanilla-clients) bez rozłączania graczy. Istniejące identyfikatory, zakresy stanów bloków i uchwyty pozostaną bez zmian. Wtyczka może też zastępować, wycofywać i przywracać własne przedmioty oparte na przedmiotach z vanilla. Pozostałe zmiany istniejących wpisów, z wyjątkiem własnych receptur wtyczki, oraz zmiany funkcji przechwytujących ruch sieciowy nadal wymagają `/restart`. Podczas nagrywania lub odtwarzania serwer odmawia ponownego wczytania wtyczek.

## Biblioteki natywne {#native-libraries}

Biblioteki natywnej nie można wyładować, więc przy każdym ponownym wczytaniu wtyczki natywnej host mapuje do pamięci osobną kopię biblioteki z katalogu `cache/plugins/reload/<run>/`. Najpierw zapisuje kopię w tym samym katalogu pod tymczasową nazwą, a potem zmienia jej nazwę na docelową. Dzięki temu po awarii nie zmapuje niekompletnej biblioteki. Host mapuje każdą kopię dopiero w chwili zmiany wersji pod koniec ticka, więc konstruktory biblioteki zawsze wykonują się w trakcie ticka. Stare wersje pozostają w pamięci do zatrzymania serwera. Dlatego od uruchomienia serwera każdą wtyczkę natywną można ponownie wczytać najwyżej 32 razy. Do limitu wlicza się też wersja odrzucona po zmapowaniu jej kopii. Przy starcie host usuwa kopie po zatrzymanych serwerach, ale zachowuje kopie działających serwerów korzystających z tego samego katalogu pamięci podręcznej. Host nie zatrzymuje wątków uruchomionych przez samą wtyczkę natywną. Zakończ je w `on_unload`, bo inaczej nadal będą wykonywać kod starej wersji.

Przy uruchamianiu serwera host mapuje samodzielną bibliotekę natywną (`plugins/<id>.so`, `.dylib` lub `.dll`) bezpośrednio z katalogu wtyczek. Windows nie pozwala zastąpić ani usunąć zmapowanego pliku. Najpierw zmień jego nazwę tak, aby nie kończyła się rozszerzeniem biblioteki, np. na `<id>.dll.old`. Następnie umieść nową wersję pod pierwotną nazwą. W przypadku pakietów i wtyczek dostarczanych w postaci kodu źródłowego host mapuje biblioteki z pamięci podręcznej, więc możesz od razu zastąpić pakiet lub kod źródłowy.

## Restarty bez rozłączania graczy {#hot-restarts}

Gdy uruchamiasz `/restart` z fazą przygotowawczą, nowy proces przygotowuje natywne wersje wtyczek, kompiluje moduły WASM i wypełnia pamięć podręczną paczek danych. Kod wtyczek zaczyna wykonywać dopiero wtedy, gdy stary proces zapisze i przekaże mu świat. Nowy proces wywołuje `on_load` z przywróconymi danymi sesji i wczytuje paczki tylko z tych wtyczek, które udało się uruchomić.

- Trwałe dane pozostają na dysku. Dla każdej pomyślnie wczytanej wtyczki nowy proces przejmuje dane sesji, zaplanowane zadania, wiadomości z kolejki i strumienie liczb losowych używane w grze. W przypadku danych przypisanych do graczy dotyczy to tylko tych graczy, których połączenia zostały przekazane. Zawartość pamięci wtyczek nie przechodzi do nowego procesu.
- Nowy proces nie przejmuje trwających operacji asynchronicznych. Uruchamia własne operacje i wykonuje przejęte zadania dopiero wtedy, gdy stary proces mu na to pozwoli.
- Jeśli zmieniają się tylko polecenia, klienci mogą pozostać w grze i otrzymać nowe drzewo poleceń. Inne zmiany w interfejsach mogą wymagać ponownej konfiguracji lub transferu. Jeśli nowy proces zawiedzie w okresie próbnym, stary proces wznawia pracę wraz ze swoimi wtyczkami.
