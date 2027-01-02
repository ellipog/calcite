---
title: Dokumentacja calcite_v1
description: Zasady działania API wtyczek Calcite, w tym konwencja wywołań, wersjonowanie, uprawnienia wtyczek i statusy, a także osobna strona dla każdej grupy funkcji.
---

# Dokumentacja calcite_v1

Wygenerowano za pomocą tools/gen_plugin_abi.calx na podstawie plugins/api/v1/calcite_v1.toml. Nie edytuj.

Wersja 1.193 na podstawie [`plugins/api/v1/calcite_v1.toml`](../../../../../../plugins/api/v1/calcite_v1.toml). Opis projektu znajduje się w [`docs/plugins/DESIGN.md`](../../../../../plugins/DESIGN.md) (D2274).

Stabilny, płaski interfejs ABI między Calcite a wtyczkami. Wtyczki natywne korzystają z niego przez tablicę funkcji hosta przekazaną do `calcite_v1_bind`. Wtyczki WASM importują te same funkcje z modułu `calcite_v1`. Argumentami są wyłącznie proste wartości języka C i WASM: liczby całkowite i zmiennoprzecinkowe, 64-bitowe uchwyty, token kontekstu oraz pary złożone ze wskaźnika do pamięci własnej wtyczki i długości danych.

## Konwencja wywołań {#calling-convention}

- Każda funkcja przyjmuje token kontekstu jako pierwszy argument i zwraca wartość typu `i32`. Wartość ujemna oznacza [status](#statuses). Wartość nieujemna oznacza powodzenie. Zależnie od funkcji może to być 0, liczba elementów, wartość typu bool lub długość wyniku w bajtach.
- Typ `bool` jest reprezentowany przez wartość `u32` równą 0 lub 1, typ wyliczeniowy przez `u32`, a uchwyty i tokeny kontekstu przez `u64`.
- Argument typu `str`, `bytes` lub argument o określonym układzie danych składa się ze wskaźnika na obszar pamięci wtyczki i długości tego obszaru. Typ `str` używa kodowania UTF-8. Układ danych opisuje bajty rekordu w formacie little-endian, a `layouts:` oznacza kilka rekordów zapisanych jeden po drugim.
- Wynik skalarny jest zapisywany pod adresem wskazanym przez wskaźnik wyjściowy przekazany jako ostatni argument. Wynik typu `str`, `bytes` lub wynik o określonym układzie danych trafia do bufora, którego wskaźnik i pojemność przekazuje się na końcu listy argumentów. Funkcja zwraca pełną długość wyniku. Jeśli przekracza ona pojemność bufora, funkcja niczego w nim nie zapisuje, a host przechowuje bajty do końca bieżącego wywołania wtyczki, po czym je usuwa. Kod wywołujący może więc powiększyć bufor i odczytać dane za pomocą `take_result` bez ponownego wykonania funkcji. SDK robi to automatycznie.
- Wtyczki natywne wywołują funkcje za pośrednictwem tabeli `CalciteHostV1` przekazywanej do `calcite_v1_bind`. Sloty tabeli są uporządkowane według identyfikatorów funkcji, a każda funkcja przyjmuje jako pierwszy argument wskaźnik `host` z tabeli. Wtyczki WASM importują każdą funkcję po nazwie z modułu `calcite_v1`. W obu przypadkach moduł `calcite.abi` z SDK wywołuje `calcite_v1_<name>`. Natywna warstwa pośrednia definiuje te funkcje na podstawie tabeli, a na platformie `wasm32` są to importy.
- Host wywołuje wtyczkę wyłącznie przez jej [eksporty](#exports), a wtyczka pobiera dane wejściowe każdego wywołania za pomocą `invocation_input`. Dzięki temu host nigdy nie zapisuje niczego w pamięci wtyczki bez jej żądania.
- Każde wywołanie podlega takim samym kontrolom we wtyczkach natywnych i WASM. Host sprawdza, czy token jest identyczny z tokenem wystawionym dla aktywnego wywołania, czy funkcja akceptuje jego zakres i czy trwa faza ładowania, jeśli funkcja tego wymaga. Sprawdza też dostępność odpowiedniej możliwości API i wymagane uprawnienie.

## Wersjonowanie {#versioning}

- Wtyczka skompilowana dla wersji głównej N działa na każdym hoście w wersji głównej N (D35). Host najpierw odczytuje `calcite_v1_plugin_abi`, a w przypadku innej wersji głównej odmawia załadowania wtyczki i wyświetla jasny komunikat.
- Wersja podrzędna może jedynie dodawać funkcje, zdarzenia, dostawców, wartości typów wyliczeniowych, statusy, możliwości i uprawnienia wtyczek. Każdy element ma oznaczenie wersji, w której go dodano. Identyfikatory funkcji są kolejne, bez luk, i nigdy nie używa się ich ponownie.
- Wtyczka sprawdza `has_feature`, zanim skorzysta z jakiejkolwiek możliwości poza `core`. Funkcja z nowszej wersji podrzędnej zwraca na starszym hoście `unsupported`. Natywna warstwa pośrednia sprawdza pola `fn_count` i `struct_size` tabeli oraz to, czy wskaźniki w jej slotach są różne od NULL. W przypadku nieznanego importu WASM host wiąże go z funkcją zastępczą, która zwraca ten status.
- Funkcje oznaczone jako powiązane z wersją protokołu odczytują lub zapisują surowe pakiety. Korzystająca z nich wtyczka deklaruje zakres `protocol` w pliku `plugin.toml`. Gdy wersja protokołu serwera wykracza poza ten zakres, host odmawia załadowania wtyczki, a `/upgrade` domyślnie przerywa aktualizację. Pozostałe funkcje są odporne na zmiany wersji, ponieważ identyfikatory są ustalane na podstawie nazw podczas ładowania i nigdy nie są zapisywane na stałe w kodzie wtyczki.

## Strony {#pages}

| Strona | Zakres |
| --- | --- |
| [Podstawy](core.md) | Wersja ABI, dostępne możliwości, uprawnienia wtyczki, błędy, rejestrowanie komunikatów oraz dane wejściowe i wyjściowe bieżącego wywołania. |
| [Serwer, czas i losowość](server.md) | Czas gry, czas rzeczywisty w danym ticku, spis graczy, wiadomości do wszystkich i własne deterministyczne strumienie liczb losowych wtyczki (D44). |
| [Identyfikatory z przestrzenią nazw](id.md) | Zamiana identyfikatorów z przestrzenią nazw na uchwyty podczas ładowania. Dzięki temu w kodzie wtyczki nie zapisuje się na stałe identyfikatorów liczbowych gry, a po aktualizacji gry Minecraft nie trzeba ponownie kompilować wtyczki. |
| [Tekst](text.md) | Komponenty tekstowe przekazywane przez ABI w formacie NBT, którego używa też protokół. |
| [Gracze](player.md) | Dostęp do graczy przez uchwyty, w tym do ich nazw, pozycji, wiadomości, teleportacji, trybów gry i połączeń. |
| [Byty](entity.md) | Dostęp do bytów przez uchwyty i zbiorcze pobieranie migawek ich stanu. |
| [Światy](world.md) | Światy, w tym tworzone podczas pracy serwera, oraz mapy wysokości, dźwięki i cząsteczki. |
| [Bloki i chunki](block.md) | Stany bloków odczytywane i ustawiane pojedynczo lub zbiorczo w prostopadłościennych obszarach i sekcjach chunków oraz dane NBT bytów blokowych. |
| [Ekwipunki i przedmioty](inventory.md) | Dostęp do ekwipunków przez uchwyty, wirtualne pojemniki i stosy przedmiotów w formacie NBT. |
| [Funkcje obsługi zdarzeń](event.md) | Subskrypcje zdarzeń, modyfikowanie i anulowanie bieżącego zdarzenia oraz zdarzenia definiowane przez wtyczki. |
| [Polecenia](command.md) | Drzewa poleceń Brigadier rejestrowane podczas ładowania, odpowiedzi dla nadawców i polecenia konsoli. |
| [Uprawnienia](permission.md) | Węzły uprawnień, ich wartości domyślne dla poszczególnych poziomów operatora oraz sprawdzanie uprawnień. |
| [Dane trwałe i dane sesji](data.md) | Rekordy NBT zarządzane przez hosta dla poszczególnych graczy, bytów, chunków i światów lub dla instancji globalnej, zapisywane razem ze światem oraz w dzienniku ratunkowym (D36). |
| [Konfiguracja](config.md) | Plik `config.toml` wtyczki. |
| [Zadania](task.md) | Zadania opóźnione i cykliczne, które podążają za właścicielem między regionami. |
| [Wiadomości](message.md) | Wiadomości przesyłane między instancjami wtyczki oraz do innych wtyczek, dostarczane w ustalonej kolejności na barierze synchronizacji (D16, D50). |
| [Usługi](service.md) | Usługi o określonych typach, które jedna wtyczka eksportuje, a inne wywołują. Działają zarówno we wtyczkach natywnych, jak i WASM. |
| [Własne rejestry](registry.md) | Wtyczka rejestruje wpisy podczas ładowania. Nowe identyfikatory trafiają na koniec synchronizowanych rejestrów. Zasady ponownego ładowania opisano przy `registry_register` i `recipe_register`. |
| [Funkcje dostawców](provider.md) | Zgłaszanie obsługi mechanizmów gry w celu ich opakowania lub zastąpienia oraz wywoływanie następnego dostawcy lub standardowego dostawcy gry. |
| [Generowanie świata](worldgen.md) | Sekcje, mapy wysokości, byty i byty blokowe dostępne na danym etapie generowania chunka w kontekście generowania świata. |
| [Obiekty wirtualne](virtual.md) | Obiekty widoczne dla wybranych graczy wyłącznie za pośrednictwem pakietów. |
| [Asynchroniczne wejście i wyjście](async.md) | Operacje wejścia i wyjścia wykonywane poza tickiem. Ich wyniki trafiają do ticka jako zarejestrowane dane wejściowe, dzięki czemu `--replay` odtwarza je bez dostępu do systemów zewnętrznych (D21). |
| [Protokół i połączenia](net.md) | Surowe pakiety, uzgadnianie połączenia, własne kanały danych, zadania konfiguracyjne, zmiana mapowania rejestrów i decyzje o logowaniu. Funkcje obsługujące surowe pakiety są powiązane z wersją protokołu. |
| [Zarządzanie przez RPC](rpc.md) | Metody dodawane przez wtyczkę do API JSON-RPC serwera zarządzania i wywoływane przez jego klientów. |
| [Paczki zasobów](resource_pack.md) | Paczki publikowane przez wtyczkę podczas pracy serwera i adresy, z których gracze pobierają poszczególne paczki. |
| [Aktywna instancja](live.md) | Funkcje wywoływane przez aktywną instancję wtyczki. Każda działa natychmiast i widzi skutki poprzednich wywołań. Pozycje mogą leżeć w dowolnym wczytanym chunku dowolnego świata. Gdy funkcja przyjmuje lub zwraca stos, najpierw przekazuje się bieżący identyfikator przedmiotu jako `u32` w formacie little-endian, potem liczbę sztuk jako `i32` w formacie little-endian, a na końcu ewentualne zmiany komponentów w postaci bezimiennego złożonego tagu NBT w formacie binarnym. Usunięty komponent zapisuje się jako `!` i jego identyfikator. Brak bajtów oznacza pusty stos. W zwracanym stosie pomija się komponent, którego nie da się zakodować. Jeśli przedmiot nie jest zarejestrowany, zwracany stos jest pusty. Pozycja oddalona od zera o więcej niż 30,000,000 bloków wzdłuż osi x lub z albo 20,000,000 wzdłuż osi y oraz dane NBT o głębokości przekraczającej 496 poziomów powodują błąd `bad_argument`. Jeśli inna wtyczka za pomocą `world_guards_set` chroni obszar przed działaniami wtyczek, próba zabronionej zmiany zwraca `conflict` lub false, gdy funkcja informuje, czy coś się zmieniło. Ochrona nie blokuje działań własnych bytów i bloków tej wtyczki, ale uniemożliwia umieszczanie tam nowych. |
| [Folder danych](data_folder.md) | Synchroniczny odczyt i zapis w jednym folderze w `plugins/`. Ścieżki są względne wobec tego folderu, a nazwy rozdziela znak `/`. Jeśli `data_folder` w `plugin.toml` jest listą, ścieżka zaczyna się od nazwy swojego folderu. Jeśli wywołanie się nie powiedzie, funkcja zwraca `not_found`, gdy brakuje pliku lub któregoś folderu na ścieżce, `denied`, gdy ścieżka prowadzi poza folder lub system odmawia dostępu, `budget_exceeded` po przekroczeniu limitu wywołań lub bajtów oraz `io_error` w pozostałych przypadkach. Funkcja `last_error` podaje wtedy opis przyczyny. Czas spędzony w tych wywołaniach nie wlicza się do limitów wtyczki. |
| [Bazy danych w folderze danych](database.md) | Bazy danych SQLite w folderze danych wtyczki, obsługiwane wywołanie po wywołaniu, tak jak przez własny interfejs SQLite. Służą kodowi, który ma własny sterownik bazy danych, np. wtyczce przekonwertowanej z Javy. `async_sql` jest prostsze i nie wstrzymuje ticka. SQL nie sięga do żadnego pliku poza folderem: `ATTACH` przekazane do `database_run` jako jedyne przyjmuje ścieżkę w folderze, a każde inne, podobnie jak `VACUUM INTO`, tylko bazę danych w pamięci. Każde wywołanie zwraca odpowiedź zaczynającą się od 33 bajtów w formacie little-endian: kod wyniku SQLite (`i32`), flagi (`u8`: 1 dla otwartej transakcji, 2, jeśli wywołanie się nie powiodło, bo SQLite musiałby czekać na blokadę, którą może mieć inne połączenie wtyczki, 4 dla wywołania, które trwa dalej poza tickiem), `changes()`, `total_changes()` i ID ostatnio wstawionego wiersza (po `i64`) oraz długość opisu błędu SQLite (`u32`), który znajduje się na końcu odpowiedzi. Błąd SQLite także jest taką odpowiedzią. Nieudane wywołanie zwraca `bad_handle` dla nieistniejącej bazy danych lub instrukcji, `denied` dla ścieżki poza folderem i `budget_exceeded` po przekroczeniu limitów folderu danych. Czas spędzony w tych wywołaniach nie wlicza się do limitów wtyczki. |
| [Strony internetowe](web.md) | Ścieżki na porcie serwera, z których żądania trafiają do programu na tym komputerze, oraz adres, pod którym znajdzie je przeglądarka gracza. |
| [Zdarzenia](events.md) | Wszystkie zdarzenia, ich zakresy i pola. |
| [Dostawcy](providers.md) | Wszystkie wymienne mechanizmy gry i ich operacje. |
| [Typy](types.md) | Typy wyliczeniowe i układy rekordów do operacji zbiorczych. |

## Statusy {#statuses}

| Status | Kod | Znaczenie |
| --- | --- | --- |
| `ok` | 0 | Wywołanie zakończyło się powodzeniem. |
| `bad_argument` | -1 | Argument jest poza zakresem, wartość typu wyliczeniowego nie jest zdefiniowana lub obszar wskazany przez wskaźnik i długość wykracza poza pamięć wtyczki. |
| `bad_handle` | -2 | Wymagany uchwyt ma wartość null lub podano uchwyt niewłaściwego rodzaju. |
| `stale_handle` | -3 | Numer generacji uchwytu nie zgadza się już z numerem generacji jego slotu. Gracz opuścił serwer, byt został usunięty lub zadanie się zakończyło. |
| `unsupported` | -4 | Ten host nie udostępnia funkcji lub mechanizmu, do którego ona należy, albo funkcję dodano w nowszej wersji pobocznej API. Najpierw sprawdź jej dostępność za pomocą `has_feature`. |
| `wrong_scope` | -5 | Zakres tego tokenu kontekstu nie pozwala wywołać tej funkcji. Dzieje się tak na przykład przy próbie wywołania funkcji regionalnej z wątku roboczego generatora świata. |
| `wrong_phase` | -6 | W tej fazie nie można użyć funkcji. Może ona być dostępna tylko podczas ładowania wtyczki, przed wczytaniem świata, a ładowanie już się zakończyło. Funkcja może też wprowadzać zmiany w wywołaniu pozwalającym tylko na odczyt, takim jak operacja dostawcy `mob_ai` o nazwie `sense`. Inną przyczyną jest próba przekazania wywołania dostawcy dalej poza tym wywołaniem lub po raz drugi w jego trakcie. |
| `missing_capability` | -7 | Wtyczce nie przyznano uprawnienia wymaganego przez tę funkcję. |
| `stale_context` | -8 | Token kontekstu nie odpowiada żadnemu aktywnemu wywołaniu lub należy do wywołania, które już się zakończyło. Jego widoki nie są już dostępne. |
| `not_found` | -9 | Wskazany obiekt nie istnieje. Może to być ID, świat, gracz, usługa lub zapisany rekord. |
| `denied` | -10 | Host odrzucił żądanie, na przykład dlatego, że inna wtyczka anulowała teleportację lub gracz nie ma wymaganego uprawnienia. |
| `out_of_region` | -11 | Pozycja lub byt znajduje się poza chunkami należącymi do regionu, z którego pochodzi wywołanie. Aby tam dotrzeć, wyślij wiadomość. |
| `conflict` | -12 | Nazwa, ID lub cel dostawcy działającego na wyłączność są już zajęte przez inną wtyczkę. |
| `bad_utf8` | -13 | Argument tekstowy nie jest poprawnym ciągiem UTF-8. |
| `bad_layout` | -14 | Długość bufora danych zbiorczych nie odpowiada układowi danych lub nie można zdekodować bajtów NBT. |
| `budget_exceeded` | -15 | Wtyczka przekroczyła przydzielony jej budżet na tick lub generowanie świata, więc host przerwał wywołanie. Zwraca to również wywołanie dotyczące pojemnika lub magazynu innej wtyczki, gdy wyczerpał się na to czas w ticku: tamta wtyczka nie została zapytana, a wywołujący działa dalej. |
| `protocol_mismatch` | -16 | Wywołanie powiązane z konkretną wersją protokołu nie jest zgodne z wersją używaną przez serwer lub z zakresem `protocol` zadeklarowanym przez wtyczkę. |
| `io_error` | -17 | Operacja asynchroniczna nie powiodła się z przyczyn niezależnych od wtyczki. Błąd wystąpił w sieci, na dysku lub w bazie danych. |
| `pending` | -18 | Operacja asynchroniczna jeszcze się nie zakończyła. |
| `internal` | -19 | Po stronie hosta wystąpił błąd, którego wtyczka nie może naprawić. Host zapisuje szczegóły w dzienniku. |
| `service_failed` | -20 | Podczas obsługi żądania przez usługę wywołaną za pomocą `service_call` lub dostawcę wywołanego za pomocą `provider_call_next` wystąpił błąd typu panic lub trap, przekroczono własny budżet usługi lub dostawcy albo zwrócono odpowiedź większą niż 1 MiB. Żadna z wprowadzonych zmian nie została zachowana. Także wtedy, gdy zawiodła wtyczka, której pojemnika lub magazynu dotyczyło wywołanie. Mogła wcześniej coś zmienić. |

## Zakresy {#scopes}

| Zakres | Wartość tokenu | Typ w SDK | Zastosowanie |
| --- | --- | --- | --- |
| `region` | 1 | `RegionCtx` | Tick regionu obejmuje zdarzenia, polecenia graczy, zadania dotyczące graczy, bytów i chunków oraz wiadomości kierowane na wskazaną pozycję. Widoki wszystkich obiektów w regionie zachowują ważność do zakończenia funkcji obsługi (D16, D50). |
| `global` | 2 | `GlobalCtx` | Faza globalna przebiega w jednym wątku. Obejmuje ładowanie i wyładowywanie wtyczek, czasomierze `@every`, wiadomości do instancji globalnej i polecenia konsoli. Komunikacja z regionami odbywa się wyłącznie przez wiadomości. |
| `worldgen` | 3 | `WorldgenCtx` | Wątek roboczy obsługujący chunki wykonuje etap generowania lub wywołanie dotyczące przechowywania chunka. Wywołania nie zachowują stanu, a ziarno losowania zależy od ziarna świata, wtyczki, chunka i etapu. Dzięki temu wywołania mogą działać w dowolnej kolejności i równolegle. |
| `net` | 4 | `NetCtx` | Obsługa sieciowa połączenia przed tickiem regionu lub poza nim. Obejmuje zapytania o status, logowanie, konfigurację, surowe pakiety i niestandardowe dane. |
| `storage` | 5 | `StorageCtx` | Wątek roboczy obsługujący przechowywanie danych dla przypisanej instancji dostawcy. Uchwyt magazynu danych nie jest ważny w innych wywołaniach. |
| `server` | 6 | `ServerCtx` | Cały serwer w jednym wątku, gdy żaden region nie wykonuje ticka. Dla wtyczki z uprawnieniem `whole_world` ten zakres zastępuje zakres regionalny lub globalny przy obsłudze każdego zdarzenia, polecenia, zadania, wiadomości i wyniku operacji asynchronicznej. Serwer traktuje wszystkich graczy online oraz wszystkie bloki i byty z dowolnego regionu i świata tak, jakby znajdowali się w tym samym regionie. Kolejne odczyty w ramach wywołania uwzględniają wprowadzone w nim zmiany. Serwer stosuje je po pomyślnym zakończeniu wywołania. Ładowanie i wyładowywanie wtyczek, dostawcy oraz usługi zachowują dotychczasowe zakresy. Dodano w wersji 1.20. |
| `live` | 7 | `LiveCtx` | Instancja live wtyczki działa w wątku serwera między kolejnymi krokami jego pracy. Obsługuje wywołania `LiveCall` i wywołania zwrotne wtyczki. Zmiany w świecie wchodzą w życie natychmiast. Wymagane jest uprawnienie `live`. |

## Tokeny kontekstu {#context-tokens}

Token kontekstu to wartość typu `u64`, którą host tworzy dla każdego wywołania. Bity od 0 do 31 zawierają numer slotu wywołania, bity od 32 do 55 jego numer seryjny, a zakres (1 region, 2 global, 3 worldgen, 4 net, 5 storage, 6 server, 7 live) zajmuje bity od 56 do 59. Bity od 60 do 63 zawierają flagi, przy czym bit 60 oznacza fazę wczytywania. Każda funkcja przyjmuje token jako pierwszy argument. Jeśli token nie jest identyczny z tym, który host utworzył dla aktywnego wywołania, funkcja zwraca `stale_context`.

## Uchwyty {#handles}

Uchwyt to liczba typu `u64`. Bity od 0 do 31 zawierają indeks slotu, bity od 32 do 55 generację slotu, a bity od 56 do 63 rodzaj uchwytu. Zero oznacza pusty uchwyt. Jeśli generacja uchwytu nie zgadza się już z generacją slotu, użycie uchwytu powoduje błąd `stale_handle`. W przypadku uchwytu `registry_entry` indeks jest bieżącym identyfikatorem liczbowym wpisu w jego rejestrze, przekazywanym w buforach zbiorczych jako `u32`. Wyjątkiem jest etap wykrywania paczek. Własny wpis w rejestrze opartym na paczkach ma wtedy ustawiony bit 31 indeksu. Uchwyt nadal działa z `id_name`. Aby uzyskać identyfikator liczbowy, po załadowaniu ponownie wyszukaj wpis po nazwie.

| Rodzaj | Kod | Czy można przechowywać | Co reprezentuje |
| --- | --- | --- | --- |
| `player` | 1 | tak | Gracz online lub gracz znany serwerowi. |
| `entity` | 2 | tak | Byt we wczytanym chunku. |
| `world` | 3 | tak | Wczytany świat (wymiar). |
| `chunk` | 4 | tak | Kolumna chunka służąca do obsługi danych i zadań chunka. |
| `inventory` | 5 | nie | Ekwipunek pojemnika lub gracza albo wirtualny pojemnik. |
| `registry_entry` | 6 | tak | Wpis ważny do końca bieżącego uruchomienia serwera. Jego indeks jest bieżącym identyfikatorem, chyba że podczas wykrywania paczek ustawiono bit 31. Aby uzyskać ostateczny identyfikator, po załadowaniu wyszukaj wpis po nazwie. |
| `task` | 7 | tak | Zaplanowane zadanie. |
| `scratch` | 8 | nie | Bufor tymczasowy hosta przechowujący duży wynik. Dane odczytuje się fragmentami od podanego przesunięcia za pomocą `scratch_read`. Bufor zwalnia się przez `scratch_free` lub automatycznie po zakończeniu wywołania. |
| `connection` | 9 | nie | Połączenie klienta od chwili rozpoczęcia uzgadniania połączenia. W wywołaniu sieciowym wartość `0x0900000000000000` (rodzaj 9, generacja i slot równe zeru) oznacza bieżące połączenie. Wywołania regionalne i globalne wymagają aktywnego uchwytu. |
| `config_task` | 10 | tak | Zadanie konfiguracyjne zarejestrowane przez wtyczkę. |
| `virtual_object` | 11 | tak | Obiekt widoczny dla wybranych graczy wyłącznie za pośrednictwem pakietów. |
| `async_op` | 12 | tak | Asynchroniczna operacja wejścia lub wyjścia w toku albo już zakończona. |
| `service` | 13 | tak | Usługa eksportowana przez wtyczkę na potrzeby innych wtyczek. |
| `subscription` | 14 | tak | Subskrypcja zdarzenia lub pakietu. |
| `provider` | 15 | tak | Zgłoszenie obsługi mechanizmu gry. |
| `command` | 16 | tak | Zarejestrowane polecenie. |
| `rpc_method` | 17 | tak | Metoda zarejestrowana w API JSON-RPC serwera zarządzania. |
| `filter` | 18 | nie | Filtr określający, które byty interesują wtyczkę, tworzony podczas jej ładowania. |

## Możliwości {#features}

| Możliwość | Bit | Od wersji | Zakres |
| --- | --- | --- | --- |
| `core` | 0 | 1.0 | Zapis do dziennika, czas, identyfikatory, tekst, gracze, byty, światy, bloki, ekwipunki, zdarzenia, polecenia, uprawnienia, dane, konfiguracja, zadania i wiadomości. Każdy host udostępnia te funkcje. |
| `worldgen` | 1 | 1.0 | Dostawcy generatorów świata oraz funkcje odczytu i zapisu sekcji chunka na danym etapie generowania. |
| `dynamic_worlds` | 2 | 1.0 | Tworzenie i wyładowywanie światów w trakcie działania serwera z obsługą własnych generatorów i mechanizmów przechowywania chunków. |
| `custom_registries` | 3 | 1.0 | Rejestrowanie własnych bloków, stanów bloków, przedmiotów, komponentów danych, bytów, bytów blokowych, płynów, menu, receptur, cząsteczek i dźwięków przed wczytaniem świata. |
| `providers` | 4 | 1.0 | Przejmowanie obsługi wymiennych mechanizmów gry, takich jak sztuczna inteligencja (AI) mobów, wyznaczanie ścieżek, pojawianie się mobów, walka, fizyka, reguły bloków, łupy, receptury, handel, przechowywanie chunków, uwierzytelnianie, uprawnienia i indywidualne widoki graczy. |
| `virtual` | 5 | 1.0 | Obiekty istniejące wyłącznie w pakietach, wyświetlane wybranym graczom. Należą do nich wirtualne bloki i byty, hologramy, paski bossów, boczne tablice wyników, drużyny, wpisy na liście graczy pod klawiszem Tab, kamery oraz granice świata widoczne tylko dla danego gracza. Dla pozostałych rodzajów host zwraca `unsupported`. |
| `async_io` | 6 | 1.0 | Operacje HTTP, dostęp do plików w katalogu wtyczki, osobna baza SQLite dla każdej wtyczki i obsługa gniazd poza tickiem. Wyniki trafiają do ticka jako zarejestrowane dane wejściowe (D21). |
| `raw_packets` | 7 | 1.0 | Dostęp do surowych pakietów i uzgadniania parametrów połączenia dla określonych wersji protokołu. Korzystająca z niego wtyczka deklaruje zakres `protocol` w pliku `plugin.toml`. |
| `modded_clients` | 8 | 1.0 | Zadania konfiguracyjne, kanały własnych danych i osobne mapowanie rejestrów dla każdego połączenia. Służą do przenoszenia modów klienta na serwer. |
| `services` | 9 | 1.0 | Usługi eksportowane przez jedną wtyczkę i wywoływane przez inne, także między wtyczkami natywnymi a wtyczkami WASM. |
| `plugin_events` | 10 | 1.0 | Zdarzenia, które jedna wtyczka definiuje i wywołuje, a inne subskrybują. Obsługują je wtyczki natywne i WebAssembly. Wtyczki działające w innych środowiskach wykonawczych nie mają tej możliwości. |
| `management_rpc` | 11 | 1.0 | Metody dodawane przez wtyczkę do API JSON-RPC serwera zarządzania. |
| `resource_packs` | 12 | 1.8 | Paczki zasobów publikowane przez wtyczkę podczas działania serwera. Gracze pobierają je bezpośrednio z portu serwera lub z adresu podanego przez operatora. |
| `live` | 14 | 1.22 | Aktywna instancja z pamięcią zachowywaną między wywołaniami wtyczki (z wyjątkiem wywołań dotyczących generowania świata i surowych pakietów) oraz funkcjami bezpośredniego odczytu i zmiany świata. Tylko dla wtyczek natywnych. |
| `feature_types` | 15 | 1.22 | Własne typy elementów terenu udostępniane przez wtyczkę paczkom danych do generowania świata. Gotowa biblioteka natywna również ma tę możliwość. |
| `storage_jobs` | 17 | 1.44 | Zadania dla dostawcy `storage_claim`: serwer informuje go, które rekordy wkrótce odczyta, wykonuje w innych wątkach zleconą przez niego pracę i pyta o prace konserwacyjne, gdy nic innego nie ma do zrobienia. Operacje opisuje przewodnik dla dostawców zapisu. |
| `data_folder` | 13 | 1.20 | Jeden katalog w `plugins/`, w którym wtyczka może bezpośrednio odczytywać i zapisywać dane. Może to być np. katalog, z którego korzystała wcześniej jako wtyczka Java. |
| `web` | 16 | 1.28 | Strony internetowe na porcie serwera lub na porcie ustawionym przez operatora, obsługiwane przez program na tym komputerze. Host z ustawieniem `plugin-web=false` nie udostępnia tej funkcji. |
| `complete_worldgen` | 18 | 1.132 | Tylko --render-generator i --check-generator z jedną wtyczką udostępniają ten etap. Na serwerze jest niedostępny. |

## Uprawnienia wtyczek {#capabilities}

Wtyczka żąda uprawnień w `plugin.toml`. Domyślnie otrzymuje te, których operator nie odmówił w `plugins/capabilities.toml`, z wyjątkiem `ore_settings`, `recovery_read`, `recovery_history`, `recovery_write`, `recovery_compensate` i `pause_hold`, które zawsze wymagają jawnej zgody w tym pliku. Przy `require-trusted-plugins=true` dla uprawnień nadawanych na żądanie nie trzeba nic więcej. Pozostałe należy nadać w tym pliku lub, jeśli dane uprawnienie na to pozwala, dodać wtyczkę do `trusted-plugins` (D15, D2514).

| Uprawnienie | Bit | Przyznawane na żądanie | Na co pozwala |
| --- | --- | --- | --- |
| `events` | 0 | tak | Wtyczka może subskrybować zdarzenia i zmieniać ich wynik. |
| `commands` | 1 | tak | Wtyczka może rejestrować komendy i odpowiadać ich nadawcom. |
| `world_write` | 2 | tak | Wtyczka może modyfikować bloki, byty blokowe, byty i ekwipunki. |
| `player_admin` | 3 | tak | Wtyczka może wyrzucać graczy z serwera, przenosić ich na inne serwery, zmieniać ich tryb gry lub umiejętności oraz nadawać im uprawnienia, także do wszystkich poleceń Minecrafta, takich jak `/op`. Przy ustawieniu `require-trusted-plugins=true` węzeł polecenia Minecrafta lub `minecraft.commandblock` ustawiony na true liczy się tylko wtedy, gdy wtyczka ma również `session_op`. |
| `persistence` | 4 | tak | Wtyczka może przechowywać dane trwałe i dane sesji obok danych świata (D36). |
| `messaging` | 5 | tak | Wtyczka może wysyłać wiadomości do innych wtyczek, definiować zdarzenia wtyczek oraz eksportować i wywoływać usługi. |
| `virtual` | 6 | tak | Wtyczka może wyświetlać graczom obiekty istniejące wyłącznie w pakietach oraz wirtualne kontenery. |
| `files` | 7 | tak | Wtyczka może odczytywać i zapisywać pliki we własnym katalogu. |
| `sqlite` | 8 | tak | Wtyczka może korzystać z własnej bazy danych SQLite. |
| `registries` | 9 | nie | Wtyczka może rejestrować własną zawartość, co wpływa na zapisane światy i na to, jakie dane muszą rozpoznawać klienci. Może też dodać paczkę danych, która zmienia dane gry, dopóki wtyczka jest wczytana. |
| `providers` | 10 | nie | Wtyczka może opakować mechanizm gry własnym kodem lub zastąpić go w całości. Przy ustawieniu `require-trusted-plugins=true` zgoda dostawcy uprawnień na wykonanie wbudowanej komendy Minecrafta obowiązuje tylko wtedy, gdy wtyczka ma też uprawnienie `session_op`. Odmowa obowiązuje zawsze. |
| `dynamic_worlds` | 11 | nie | Wtyczka może tworzyć światy i usuwać je z pamięci. |
| `console` | 12 | nie | Wtyczka może wykonywać polecenia z poziomu konsoli oraz umieszczać w utworzonej przez siebie paczce danych funkcje, struktury i generowanie świata, które mogą uruchamiać polecenia. |
| `net_http` | 13 | nie | Wtyczka może wysyłać żądania HTTP i HTTPS do innych hostów. |
| `sockets` | 14 | nie | Wtyczka może otwierać połączenia TCP, UDP i WebSocket. |
| `raw_packets` | 15 | nie | Wtyczka może odczytywać, zmieniać i anulować surowe pakiety wysyłane i odbierane przez klientów, wysyłać własne surowe pakiety oraz modyfikować przebieg uzgadniania połączenia. |
| `auth` | 16 | nie | Jako dostawca uwierzytelniania wtyczka może decydować o logowaniach albo wpuścić gracza pod inną nazwą lub z innym UUID. |
| `modded_clients` | 17 | nie | Wtyczka może rejestrować kanały danych niestandardowych i zadania konfiguracyjne, wysyłać dane niestandardowe oraz zmieniać mapowanie ID wpisów rejestru osobno dla każdego połączenia. Może też rejestrować przedmioty bez `base`, które wyświetli tylko zmodyfikowany klient, bloki, które standardowy klient wyświetli inaczej, niż przedstawia je serwer, oraz byty o wymiarach innych niż w standardowym szablonie `template`. |
| `session_op` | 18 | nie | Wtyczka może zmieniać poziomy uprawnień operatora graczy będących na serwerze do czasu ich rozłączenia. Przy ustawieniu `require-trusted-plugins=true` potrzebuje tego uprawnienia także po to, aby nadawać graczom polecenia Minecrafta za pomocą `player_set_permissions`. Przy `require-trusted-plugins=true` nawet zaufana wtyczka musi otrzymać je wprost. Dostawca uprawnień również go wtedy potrzebuje, aby jego zgoda na wykonanie polecenia Minecrafta była wiążąca. |
| `management_rpc` | 19 | nie | Wtyczka może rejestrować metody JSON-RPC w API serwera zarządzania. Klienci tego serwera wywołują je za pomocą tajnego klucza do zarządzania. |
| `moderation` | 20 | nie | Wtyczka może sprawdzać, którym graczom zablokowano dostęp do serwera, nakładać takie blokady i warunkowo je zdejmować. |
| `mine_as_player` | 21 | nie | Po wydobyciu bloku przez gracza wtyczka może zlecić dodatkowe akcje wydobycia na zasadach trybu przetrwania. Przy ustawieniu `require-trusted-plugins=true` nawet zaufana wtyczka musi otrzymać to uprawnienie wprost. |
| `protect_mining` | 22 | nie | Wtyczka może zablokować wydobycie przez gracza, zanim blok zostanie usunięty. Przy ustawieniu `require-trusted-plugins=true` nawet zaufana wtyczka musi otrzymać to uprawnienie wprost. |
| `action_audit` | 23 | nie | Wtyczka może odczytywać dane bytów blokowych i ekwipunków z zapisów poszczególnych akcji oraz blokować wydobycie przed rozpoczęciem symulacji. Przy ustawieniu `require-trusted-plugins=true` nawet zaufana wtyczka musi otrzymać to uprawnienie wprost. |
| `udp_listen` | 24 | nie | Wtyczka może nasłuchiwać przychodzących datagramów UDP i odpowiadać nadawcom, od których niedawno odebrała dane. Przy ustawieniu `require-trusted-plugins=true` nawet zaufana wtyczka musi otrzymać to uprawnienie wprost. |
| `mine_from_origin` | 25 | nie | Wtyczka może wywołać `try_break_as_player` poza zwykłym zasięgiem gracza, w odległości do 16 bloków od pierwotnego miejsca wydobycia lub w zasięgu ustalonym przez operatora dla tej wtyczki. Wymagane jest też uprawnienie `mine_as_player`. Przy ustawieniu `require-trusted-plugins=true` nawet zaufana wtyczka musi otrzymać oba uprawnienia wprost. |
| `mining_observer` | 26 | nie | Wtyczka ma ograniczony dostęp do danych o przebiegu wydobycia i o tym, jak wyświetlane są pobliskie bloki. W trybie ścisłym nawet zaufana wtyczka musi otrzymać to uprawnienie wprost. |
| `visibility_control` | 27 | nie | Wtyczka może tymczasowo zaostrzać ograniczenia widoczności dla lokalnego gracza. W trybie ścisłym nawet zaufana wtyczka musi otrzymać to uprawnienie wprost. |
| `whole_world` | 28 | nie | Wtyczka ma dostęp do każdego gracza, bloku i bytu na serwerze z dowolnego wywołania. Obsługa zdarzeń, komend, zadań, wiadomości i wyników operacji asynchronicznych wtyczki odbywa się w zakresie `server`, w jednym wątku, gdy żaden region nie przetwarza ticka. |
| `live` | 31 | nie | Wtyczka może zachowywać zawartość pamięci między wywołaniami i natychmiast zmieniać stan wszystkich światów, bytów i graczy bezpośrednio w wątku serwera, bez limitu czasu na tick. Serwer nie wczyta wtyczki z tym uprawnieniem, jeśli nie jest ona natywna lub zbudowano ją za pomocą SDK w wersji wcześniejszej niż 1.22. |
| `hold_tick` | 30 | nie | Wtyczka ma do 5 sekund na obsługę ticka. Tak długiego czasu może wymagać kod napisany dla Paper. Inne wtyczki są zatrzymywane po wyczerpaniu budżetu czasu na tick. Serwer czeka na zakończenie pracy wtyczki i odnotowuje takie sytuacje w dzienniku. Przy ustawieniu `require-trusted-plugins=true` wtyczka musi mieć to uprawnienie od operatora lub należeć do zaufanych. |
| `data_folder` | 29 | nie | Wtyczka może synchronicznie odczytywać i zapisywać dane w katalogu wskazanym przez `data_folder` w pliku `plugin.toml`, czyli `plugins/<data_folder>/`. Przy ustawieniu `require-trusted-plugins=true` wtyczka musi mieć to uprawnienie od operatora lub należeć do zaufanych. |
| `world_files` | 61 | nie | Wtyczka może odczytywać pliki wszystkich światów na tym serwerze za pomocą `world_file_open`. Obejmuje to ekwipunek, skrzynię Endu i pozycję każdego gracza. Przy ustawieniu `require-trusted-plugins=true` potrzebna jest zgoda operatora albo zaufana wtyczka. |
| `server_log` | 62 | nie | Wtyczka otrzymuje każdy wiersz, który serwer zapisuje w logu, w zdarzeniu `log_lines`. Log może zawierać prywatne dane: adresy IP graczy, ich wypowiedzi i wykonywane polecenia, także z hasłami. Przy ustawieniu `require-trusted-plugins=true` potrzebna jest zgoda operatora albo zaufana wtyczka. |
| `tcp_listen` | 60 | nie | Wtyczka może otwierać porty TCP i przyjmować połączenia w zakresie, na jaki pozwala `listen` w `plugins/capabilities.toml`. Przy ustawieniu `require-trusted-plugins=true` nawet zaufana wtyczka musi otrzymać to uprawnienie wprost. |
| `web` | 32 | nie | Wtyczka może przekazywać żądania WWW z zewnątrz do programu na tym komputerze, który wcześniej był dostępny tylko z niego. |
| `reserved_loot` | 33 | nie | Wtyczka może rezerwować nieotwarte skrzynie i beczki według tabeli łupów. W trybie ścisłym nawet zaufana wtyczka musi otrzymać to uprawnienie wprost. |
| `ore_settings` | 34 | nie | Zmienia cztery ustawienia rud w `calcite.properties` na następne uruchomienie. Właściciel musi wyraźnie nadać to uprawnienie nawet zaufanym wtyczkom przy `require-trusted-plugins=false`. |
| `pause_hold` | 35 | nie | Pozwala pustemu serwerowi przetwarzać kolejne ticki. Właściciel musi jawnie nadać to uprawnienie nawet zaufanej wtyczce. Odmowa ma pierwszeństwo. |
| `broadcast_filter` | 36 | nie | Odczytuje i filtruje wiadomości systemowe wysyłane przez `server_broadcast`, w tym uprawnienie i listę odbiorców. W trybie ścisłym nawet zaufane wtyczki wymagają jawnej zgody. |
| `recovery_read` | 37 | nie | Wtyczka może odczytywać migawki i wyniki przywracania. W obu trybach właściciel musi wyraźnie nadać to uprawnienie nawet zaufanym wtyczkom. Odmowa ma pierwszeństwo. |
| `recovery_history` | 38 | nie | Wtyczka może śledzić zatwierdzone zmiany ekwipunku i zgony. W obu trybach właściciel musi wyraźnie nadać to uprawnienie nawet zaufanym wtyczkom. Odmowa ma pierwszeństwo. |
| `recovery_write` | 39 | nie | Wtyczka może zlecać przywracanie po sprawdzeniu bieżącego stanu. W obu trybach właściciel musi wyraźnie nadać to uprawnienie nawet zaufanym wtyczkom. Odmowa ma pierwszeństwo. |
| `recovery_compensate` | 40 | nie | Wtyczka z prawem zapisu przy przywracaniu może przyznawać rekompensaty. W obu trybach właściciel musi wyraźnie nadać to uprawnienie nawet zaufanym wtyczkom. Odmowa ma pierwszeństwo. |

### Importy według uprawnień {#imports-by-capability}

Jeśli plik `plugin.wasm` importuje jedną z tych funkcji `calcite_v1`, wtyczka musi zażądać odpowiedniego uprawnienia w pliku `plugin.toml`. Przed przekazaniem zgłoszenia do recenzji katalog wtyczek porównuje importy przesłanego pliku z tą tabelą. Funkcje spoza tabeli nie wymagają uprawnień.

| Uprawnienie | Importy |
| --- | --- |
| `events` | `event_subscribe`, `event_lookup`, `event_subscribe_filtered`, `event_set_required`, `event_levels` |
| `commands` | `command_register`, `command_add`, `command_remove` |
| `world_write` | `player_teleport`, `entity_spawn`, `entity_remove`, `entity_teleport`, `entity_set_velocity`, `entity_damage`, `entity_heal`, `entity_add_effect`, `entity_nbt_merge`, `block_set`, `blocks_write`, `block_entity_nbt_merge`, `chunk_section_write`, `inventory_set`, `team_create`, `team_remove`, `team_format`, `player_set_team`, `entity_remove_effect`, `player_heal`, `container_set_loot_table`, `player_merchant_reset`, `player_give_experience`, `player_set_food`, `world_set_border_size`, `world_set_border_center`, `world_set_pvp`, `world_set_spawning`, `world_set_difficulty`, `world_set_time`, `world_set_weather`, `terrain_request`, `world_restore`, `player_grant_sequence`, `player_grant_items`, `player_teleport_cost`, `player_equipment_effects`, `world_guards_set`, `world_edit`, `world_edit_read`, `world_edit_end`, `world_copy`, `player_teleport_cost_points`, `player_give_levels`, `player_set_experience`, `block_decay_leaves`, `chunk_load`, `player_move_by`, `crafting_transfer`, `world_guards_read`, `player_merchant_preview`, `player_item_sequence`, `player_item_transaction`, `player_set_enchantment_seed`, `player_set_post_effects`, `player_change_post_effect`, `player_resend_post_effects`, `entity_swing`, `entity_hurt_animation`, `player_spin_attack`, `projectile_hit_entity`, `player_teleport_request`, `entity_nbt_remove`, `player_ally_rules`, `player_set_ally_rule`, `player_remove_ally_rule`, `entity_damage_with`, `world_set_void_damage`, `terrain_request_batch`, `entity_display_update`, `player_drop_slot`, `player_drop_stack`, `world_drop_item`, `world_feature_preview`, `world_set_game_rule`, `world_set_border_effects`, `scoreboard_change`, `player_advancement_change`, `menu_open`, `menu_close`, `menu_set_title`, `menu_set_property`, `player_select_slot`, `player_set_cooldown`, `recipe_add`, `recipe_remove`, `recipe_reset`, `recipe_book_change`, `menu_set_offers`, `entity_act`, `world_act`, `block_act`, `world_change`, `map_change`, `menu_leave`, `block_update`, `chunks_load`, `connection_go_on`, `connection_act`, `advancement_load`, `advancement_remove`, `player_add`, `brew_mix_add`, `brew_mix_remove`, `brew_mix_reset` |
| `player_admin` | `player_set_game_mode`, `player_kick`, `player_transfer`, `player_set_abilities`, `player_reconfigure`, `player_change_server`, `player_run_command`, `player_set_permissions`, `player_run_command_now`, `permission_answers` |
| `persistence` | `data_read`, `data_write`, `data_remove`, `player_data_read`, `player_data_write` |
| `messaging` | `event_define`, `event_fire`, `message_send_plugin`, `service_export`, `service_lookup`, `service_call`, `server_plugins`, `plugin_services`, `plugin_description` |
| `virtual` | `inventory_open_virtual`, `virtual_create`, `virtual_update`, `virtual_show`, `virtual_hide`, `virtual_destroy`, `player_set_prefix`, `player_set_prefix_layer`, `player_open_book`, `inventory_track_virtual`, `inventory_edit_virtual`, `inventory_close_virtual`, `inventory_set_virtual_title`, `player_set_skin`, `player_reset_skin`, `inventory_set_virtual_interactive`, `player_set_suffix`, `pause_dialog_set`, `dialog_show`, `world_set_biome_remap`, `world_clear_biome_remap` |
| `files` | `async_file` |
| `sqlite` | `async_sql` |
| `registries` | `registry_register`, `block_states_register`, `recipe_register`, `data_pack_file`, `loot_table_add`, `data_pack_put`, `data_pack_read` |
| `providers` | `provider_claim`, `permission_invalidate`, `mob_navigate`, `mob_stop`, `mob_look_at`, `mob_set_target`, `mob_attack`, `goal_remove`, `goal_move`, `goal_add`, `path_malus_set`, `path_block_type_set`, `provider_claim_ops`, `worldgen_claim`, `brain_sensor_edit`, `brain_behavior_edit`, `worldgen_generator` |
| `dynamic_worlds` | `world_create`, `world_unload`, `storage_claim`, `world_open_state`, `storage_file_read`, `storage_file_replace`, `storage_file_rename`, `storage_file_remove`, `storage_file_sync`, `world_snapshot`, `world_rollback`, `world_delete`, `storage_file_read_at`, `storage_file_write_at`, `storage_file_size`, `storage_current_handle`, `world_template_list`, `world_regenerate`, `world_open`, `world_close`, `terrain_next`, `terrain_make`, `world_move_out`, `world_remove`, `world_clone` |
| `console` | `command_run_console`, `server_set_setting`, `command_run_now` |
| `net_http` | `async_http`, `player_profile_by_name`, `player_profile_by_uuid` |
| `sockets` | `async_socket`, `async_start_tls` |
| `raw_packets` | `packet_intercept`, `packet_read`, `packet_replace`, `packet_cancel`, `packet_send`, `handshake_read`, `handshake_replace`, `packet_intercept_for`, `connection_translate`, `frame_replace`, `frame_emit`, `connection_protocol_set`, `connection_disconnect`, `connection_set_encryption`, `connection_set_compression`, `connection_login_complete`, `registry_remap_fallback`, `connection_server_steers`, `connection_clicks_by_item`, `connection_use_once`, `connection_resend`, `connection_resend_chunk`, `connection_resend_light`, `frame_next`, `connection_loads_pack` |
| `auth` | `auth_complete` |
| `modded_clients` | `channel_register`, `custom_payload_send`, `config_task_register`, `config_task_finish`, `registry_remap`, `custom_payload_channel`, `pack_registry_send`, `recipe_stream`, `recipe_holders_stream`, `net_payload_kind`, `channel_open`, `channel_close`, `player_send_payload`, `channel_open_quietly` |
| `session_op` | `player_set_op_level`, `player_clear_op_level` |
| `management_rpc` | `rpc_register` |
| `moderation` | `player_ban_create`, `player_ban_read`, `player_ban_pardon`, `access_read`, `access_change` |
| `mine_as_player` | `try_break_as_player`, `break_blocks_as_player`, `break_batch_result` |
| `action_audit` | `world_changes_watch`, `world_changes_read` |
| `udp_listen` | `async_udp_listen` |
| `mining_observer` | `player_mining_views`, `mining_visibility_settings`, `mining_visibility_stats` |
| `visibility_control` | `player_visibility_profile`, `player_set_visibility_profile` |
| `whole_world` | `argument_look` |
| `live` | `live_event`, `live_block_get`, `live_blocks_read`, `live_block_set`, `live_block_break`, `live_block_update`, `live_signal`, `live_signal_set`, `live_tick_schedule`, `live_block_entity_read`, `live_block_entity_write`, `live_chunk_state`, `live_worlds`, `live_world`, `live_clip`, `live_collide`, `live_level_event`, `live_destroy_progress`, `live_sound`, `live_particles`, `live_game_event`, `live_explode`, `live_drops`, `live_loot`, `live_light`, `live_biome`, `live_survives`, `live_entities`, `live_entity`, `live_entity_by_uuid`, `live_entity_spawn`, `live_item_spawn`, `live_entity_remove`, `live_entity_place`, `live_entity_move`, `live_entity_motion`, `live_entity_set`, `live_entity_read`, `live_entity_write`, `live_entity_kept`, `live_entity_keep`, `live_entity_client`, `live_entity_slot`, `live_entity_hurt`, `live_entity_ride`, `live_entity_riders`, `live_entity_stack`, `live_entity_stack_set`, `live_watchers`, `live_chunk_watchers`, `live_player`, `live_player_stack`, `live_player_stack_set`, `live_player_give`, `live_player_cooldown`, `live_player_grant`, `live_player_stat_add`, `live_player_using`, `live_menu_open`, `live_menu_slots`, `live_menu_slot`, `live_menu_number`, `live_menu_close`, `live_container`, `live_container_read`, `live_container_set`, `live_container_side`, `live_container_may`, `live_tag`, `live_resources`, `live_resource`, `live_item`, `live_burn_time`, `live_act`, `live_stack_encode`, `live_stack_decode`, `live_stack_json`, `live_may_build`, `live_craft`, `live_player_stacks`, `live_block_shape`, `live_block_entity_client`, `live_portal_exit`, `live_entity_effect`, `live_fluid_tick`, `live_scores`, `live_objective_add`, `live_score_set`, `live_player_stat_value`, `live_text_resolve`, `live_entity_level`, `live_entity_box`, `live_entity_seat`, `live_entity_held`, `live_entity_spawn_data`, `live_entity_numbered`, `live_entity_extra`, `live_entity_watch`, `live_block_projectile`, `live_entity_attacked`, `live_entity_event`, `live_tree`, `live_entity_through`, `live_dispense`, `live_entity_block_effects`, `live_may_build_as`, `live_block_boxes`, `live_may_use`, `live_entity_swing`, `live_map`, `live_map_mark`, `live_map_unmark`, `live_map_mark_data`, `live_data_fix`, `live_block_placed`, `live_guarded`, `live_chunk_pause`, `live_storage_read`, `live_storage_move`, `live_entity_swing_animation`, `live_entity_get`, `live_entity_hurt_animation`, `live_minecart_explode`, `live_raider`, `live_raider_join`, `live_raider_leave`, `live_player_hook`, `live_hook_pull`, `live_hook_retrieve`, `live_craft_preview`, `live_item_info`, `live_fluid_info`, `live_sign_editor`, `live_sign_editor_set`, `live_explode_with_source`, `live_score_triggerable`, `live_score_set_triggerable`, `live_player_stack_cooldown`, `live_environment`, `live_environment_at`, `live_entity_sounds`, `live_clip_hits`, `live_entity_weapon`, `live_player_stat_edit`, `live_team`, `live_team_of`, `live_team_entry`, `live_team_members`, `live_team_edit`, `live_team_move`, `live_spawner`, `live_cart_spawner`, `live_spawner_edit`, `live_cart_spawner_edit`, `live_spawner_reset`, `live_cart_spawner_reset`, `live_trial_spawner`, `live_entity_active_item`, `live_actor_controls`, `live_projectile_state`, `live_arrow_edit`, `live_projectile_can_hit`, `live_objective`, `live_objective_edit`, `live_score`, `live_score_edit`, `live_score_reset`, `live_equipment_apply`, `live_conversion_state`, `live_conversion_edit`, `live_mob_timer`, `live_mob_timer_set`, `live_creeper_fuse`, `live_creeper_fuse_edit`, `live_bee_timers`, `live_bee_timers_edit`, `live_explode_at`, `live_storage_slot_move`, `live_player_revoke`, `live_scoreboard_names`, `live_display_slot`, `live_objective_remove`, `live_team_page`, `live_entry_reset`, `live_item_storage_read`, `live_item_storage_move`, `live_mob_link`, `live_mob_link_set`, `live_mob_spot`, `live_mob_spot_set`, `live_raids`, `live_raid_heroes`, `live_raid_set` |
| `hold_tick` | `async_wait` |
| `data_folder` | `data_folder_read`, `data_folder_write`, `data_folder_append`, `data_folder_stat`, `data_folder_list`, `data_folder_make`, `data_folder_remove`, `data_folder_rename`, `database_open`, `database_close`, `database_run`, `database_prepare`, `database_step`, `database_reset`, `database_set`, `database_columns`, `database_copy`, `database_result`, `data_folder_space`, `data_folder_set_modified`, `world_folder_stat`, `world_folder_list`, `data_folder_read_part` |
| `world_files` | `world_file_open`, `world_file_read`, `world_file_close` |
| `tcp_listen` | `async_tcp_listen` |
| `web` | `web_route`, `web_url` |
| `ore_settings` | `ore_setting` |
| `pause_hold` | `server_pause_hold` |
| `recovery_read` | `recovery_query`, `recovery_result` |
| `recovery_history` | `recovery_watch` |
| `recovery_write` | `recovery_apply` |

## Eksporty {#exports}

| Symbol | Sygnatura w C | Co zwraca | Co robi |
| --- | --- | --- | --- |
| `calcite_v1_plugin_abi` | `uint32_t calcite_v1_plugin_abi(void)` | Wersja ABI, dla której skompilowano wtyczkę, w postaci `major << 16 \| minor`. | Host odczytuje tę wartość w pierwszej kolejności. Jeśli wersja główna wtyczki różni się od wersji głównej hosta, host odrzuca wtyczkę i podaje zrozumiały powód (D35). |
| `calcite_v1_bind` | `uint32_t calcite_v1_bind(const CalciteHostV1* host)` | W razie powodzenia wersja ABI wtyczki lub 0, jeśli tablica jest nieprawidłowa albo jej wersja główna jest inna. | Tylko dla wtyczek natywnych. Przekazuje wtyczce tablicę funkcji hosta, którą natywna warstwa pośrednia SDK przechowuje i wykorzystuje do wywołań. Host wywołuje tę funkcję raz, po `calx_init` i przed `on_load`. Tylko dla wtyczek natywnych. |
| `calcite_v1_on_load` | `int32_t calcite_v1_on_load(uint64_t ctx)` | W razie powodzenia zero lub więcej. Ujemny kod stanu przerywa wczytywanie, a host zapisuje go w dzienniku. | Host wywołuje tę funkcję w kontekście globalnym podczas wczytywania wtyczki. Tutaj zarejestruj polecenia, uprawnienia, zdarzenia, rejestry, dostawców i usługi. |
| `calcite_v1_on_unload` | `int32_t calcite_v1_on_unload(uint64_t ctx)` | W razie powodzenia zero lub więcej. | Host wywołuje tę funkcję w kontekście globalnym podczas wyładowywania wtyczki, przed ponownym wczytaniem, przekazaniem obsługi przy restarcie na gorąco lub wyłączeniem serwera. Dane należące do hosta pozostają u niego. |
| `calcite_v1_on_call` | `int32_t calcite_v1_on_call(uint64_t ctx, uint32_t kind, uint64_t target, uint32_t input_len)` | W razie powodzenia zero lub więcej. Ujemny kod stanu wlicza się do limitu błędów, po którego osiągnięciu wtyczka zostaje automatycznie wyłączona (D25). | Obsługuje wszystkie pozostałe wywołania wtyczki przez hosta, w tym zdarzenia, polecenia, zadania, wiadomości, operacje dostawców, usługi, zakończenia operacji asynchronicznych, pakiety i zadania konfiguracyjne. |
