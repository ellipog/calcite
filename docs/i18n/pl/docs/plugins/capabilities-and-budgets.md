---
title: Uprawnienia wtyczek i budżety czasu
description: O jakie uprawnienia może poprosić wtyczka, ile czasu i pamięci ma do dyspozycji przy każdym wywołaniu i co się dzieje w razie awarii.
---

# Uprawnienia wtyczek i budżety czasu

Wtyczka prosi o uprawnienia w pliku `plugin.toml`. Każde wywołanie wtyczki ma określony budżet czasu i limit pamięci. Panika lub przekroczenie budżetu liczy się jako awaria. Gdy awarie zdarzają się zbyt często, serwer wyłącza wtyczkę aż do kolejnego uruchomienia.

## Uprawnienia wtyczek {#capabilities}

Uprawnienie określa, co wolno wtyczce. Przykładowe uprawnienia to `files` i `net_http`. Wtyczka wymienia potrzebne uprawnienia w pliku `plugin.toml`.

```toml
id = "notes"
version = "0.1.0"
api_version = "1.0"
capabilities = ["files", "net_http"]
```

Domyślnie (`require-trusted-plugins=false`) Calcite przyznaje znane uprawnienia z pliku `plugin.toml` z wyjątkiem [`ore_settings`](data-and-config.md#server-ore-settings), `pause_hold`, `recovery_read`, `recovery_history`, `recovery_write`, `recovery_compensate` i uprawnień wymienionych w `deny` w pliku `plugins/capabilities.toml`. Właściciel musi jawnie nadać wszystkie te sześć uprawnień nawet zaufanym wtyczkom. Dla nich `deny` ma pierwszeństwo przed `grant`. Jeśli wtyczka automatycznie otrzyma rozszerzone uprawnienia, których operator sam jej wcześniej nie przyznał, Calcite wypisze je w dzienniku przy starcie. Są to uprawnienia spoza grupy 9 podstawowych.

Aby włączyć tryb ścisły, ustaw `require-trusted-plugins=true` w pliku `calcite.properties`. W tym trybie serwer przyznaje na żądanie 9 z 41 uprawnień. Pozostałe 32 musi przyznać operator w pliku `plugins/capabilities.toml`. Wpis na liście `deny` odbiera uprawnienie.

```toml
[plugins.notes]
grant = ["net_http"]
deny = ["files"]
```

W trybie ścisłym wtyczka o identyfikatorze z listy `trusted-plugins` otrzymuje na żądanie wszystkie uprawnienia z szesnastoma wyjątkami. Uprawnienia `session_op`, `action_audit`, `udp_listen`, `mine_from_origin`, `mining_observer`, `visibility_control`, `reserved_loot`, `broadcast_filter`, `ore_settings`, `pause_hold`, `recovery_read`, `recovery_history`, `recovery_write`, `recovery_compensate`, `mine_as_player` i `protect_mining` nadal trzeba przyznać jawnie. System uprawnień nie izoluje kodu natywnego w piaskownicy. W [dokumentacji API](api/README.md#capabilities) sprawdzisz, które uprawnienia wtyczki otrzymują na żądanie. Przy ustawieniu `require-trusted-plugins=true` serwer uwzględnia zgodę dostawcy uprawnień na wykonanie wbudowanego polecenia Minecrafta tylko wtedy, gdy sama wtyczka ma uprawnienie `session_op`. Odmowa obowiązuje zawsze.

Serwer wczyta wtyczkę, nawet jeśli nie otrzymała wszystkich wymaganych uprawnień. W konsoli zobaczysz, których jej brakuje. Dla każdego z nich `has_capability` zwróci fałsz, a każda funkcja wymagająca tego uprawnienia zwróci `missing_capability`. Jeśli nowa wersja wtyczki miałaby otrzymać inny zestaw uprawnień, serwer odmówi [ponownego wczytania wtyczki](reloading.md). Aby zmiana weszła w życie, trzeba wtedy ponownie uruchomić serwer. Jeśli poprawna konfiguracja odbiera uprawnienia do przywracania, wtyczka traci je przy następnym ponownym wczytaniu, nawet gdy nie uda się wczytać nowej wersji.

Aby [odczytywać migawki ekwipunku](inventories.md#inventory-recovery), poproś o `recovery_read` w pliku `plugin.toml`. Właściciel może nadać to uprawnienie wtyczce `records` w pliku `plugins/capabilities.toml`.

```toml
[plugins.records]
grant = ["recovery_read"]
```

Jeśli błąd wyłączy wtyczkę, jej reguły `reserved_loot` nadal obowiązują. Gdy wtyczki brakuje, nie uda się jej wczytać lub nie ma uprawnienia, pojemniki pozostają bez ochrony.

### Działanie serwera bez graczy {#keeping-an-empty-server-ticking}

Poproś o `pause_hold` i zwróć się do właściciela o przyznanie uprawnienia w `plugins/capabilities.toml`. Aby praca trwała po wyjściu ostatniego gracza, wywołaj `server_pause_hold(PAUSE_HOLD_UNTIL_RELEASED)` w `on_load`, poleceniu globalnym lub zadaniu globalnym. Po zakończeniu wywołaj `server_pause_hold(PAUSE_HOLD_RELEASE)`. Powtórzenie żądania nie zwiększa ich liczby. Wstrzymany serwer wznowi pracę światów od następnego ticka. Gdy wycofano ostatnie żądanie i nikt nie gra, odliczanie `pause-when-empty-seconds` zaczyna się od nowa.

Zamiast `PAUSE_HOLD_UNTIL_RELEASED` możesz podać liczbę ticków serwera. Żądanie wygaśnie wtedy samo. Wtyczka ma tylko jedno żądanie, więc każde wywołanie zastępuje to, co zostało z poprzedniego. Serwer zapisuje w logu początek i koniec. Wszystko to wymaga API 1.123.

Świat bez graczy nadal podlega regule samej gry. Po 300 tickach jego byty i byty blokowe zatrzymują się i nie dostaje on `level_tick`. Jeśli praca ich wymaga, utrzymuj wczytany chunk tego świata poleceniem `/forceload`.

`server_paused()` zwraca ostatnią decyzję o wstrzymaniu pustego serwera. Odczyt nie wpływa na odliczanie. Żądanie działa od następnej decyzji. Ta wartość jest niezależna od `/tick freeze`.

```toml
[plugins.nightwatch]
grant = ["pause_hold"]
```

Wyłączenie wtyczki usuwa jej żądanie. Po udanym przeładowaniu lub ponownym uruchomieniu serwera wtyczka musi ponowić żądanie. Jeśli przeładowanie się nie powiedzie, pozostaje poprzednia wersja. Zmiana uprawnień wymaga ponownego uruchomienia serwera. Żądanie nie anuluje `/tick freeze` ani nie blokuje zamknięcia serwera. Dopóki trwa, serwer nie przechodzi w [głębokie uśpienie](../hosting.md#deep-sleep).

## Budżety czasu {#budgets}

| Wywołanie | Budżet |
|---|---|
| Większość wywołań w trakcie ticka, w tym obsługa zdarzeń, poleceń i zadań | Wszystkie te wywołania wtyczki w danym ticku mają wspólny budżet, domyślnie 10 ms. Każde kolejne wywołanie ma do dyspozycji tyle czasu, ile jeszcze zostało w budżecie na ten tick. |
| Te same wywołania we wtyczce z uprawnieniem [`hold_tick`](#plugins-that-may-be-slow) oraz obsługa przez nią danych od klienta | 5 s lub jedna piąta wartości `crash-hang-seconds` albo `max-tick-time`, jeśli daje to krótszy czas. |
| Obsługa danych od klienta, np. przez procedurę obsługi `"player_move"`, lub wywołanie [metody RPC](services.md#management-rpc-methods) wtyczki przez klienta zarządzającego serwerem | Każde wywołanie ma do dyspozycji cały budżet na tick. Łączny czas wywołań danego klienta ogranicza jego udział w jednym dodatkowym budżecie na tick (zobacz [nadmiar żądań](events.md#floods)). |
| Etap generowania świata | Budżet na generowanie świata, domyślnie 500 ms na każdy etap generowania każdego chunka. |
| Operacja na świecie wykonywana przez wtyczkę, która go przechowuje | Budżet na generowanie świata na każde wywołanie i co najmniej 10 s czasu rzeczywistego (zobacz [jak serwer mierzy czas](#what-a-budget-measures)). |
| Wywołanie funkcji przechwytującej surowy pakiet wysyłany przez serwer | Wszystkie wywołania wtyczki obsługujące wychodzące pakiety w danym ticku dzielą osobny budżet na tick, niezależny od pozostałych wywołań (zobacz [surowe pakiety](raw-packets.md#budget)). |
| Wywołanie [usługi](services.md#time) wtyczki przez inną wtyczkę lub obsługa [zdarzenia z innej wtyczki](events.md#a-plugins-own-events) | Osobny budżet na tick dla każdego wywołania, niezależny od pozostałych wywołań wtyczki w tym ticku. Górną granicą jest czas pozostały wywołującemu pomniejszony o 1 ms. |
| [Warstwa](providers.md#wraps) `"mob_ai"` przejmuje wywołanie od poprzedniej warstwy. | Jak przy innych wywołaniach w tym ticku wtyczka ma do dyspozycji resztę swojego budżetu na tick, ale najwyżej tyle czasu, ile zostało wywołującemu po odjęciu 1 ms. Czas pracy warstwy nie obciąża budżetu wywołującego. |
| Każde wywołanie wtyczki z [instancją live](live-instance.md#limits) z wyjątkiem dwóch powyższych przypadków, generowania świata, obsługi ramek surowych pakietów, `on_load` i `on_unload` | Niezależnie od budżetu na tick każde wywołanie ma do dyspozycji 5 s lub jedną piątą wartości `crash-hang-seconds` albo `max-tick-time`, jeśli daje to krótszy czas. Na wywołanie `start` instancja ma dwa razy tyle czasu. |
| `on_load`, `on_unload`, `on_reload` oraz procedury obsługi zdarzeń `"server_started"` i `"server_stopping"` | 5 s |

Gdy wtyczka wyczerpie budżet na dany tick, serwer pomija jej kolejne wywołania w tym ticku. Nie liczy tego jako awarii. Wiadomości, zadania jednorazowe i wyniki [operacji asynchronicznych](async-io.md) nie przepadają, tylko [czekają do następnego ticka](tasks-and-messages.md#messages).

Serwer ma własny limit czasu na zakończenie ticka, niezależny od budżetu wtyczki. Limit ten nie dotyczy poleceń wydanych z konsoli lub przez RCON. Serwer wykonuje je nawet wtedy, gdy tick już się opóźnia. Jeśli limit czasu serwera przerwie wywołanie, zanim wtyczka wyczerpie swój budżet, host odrzuci oczekujące zmiany z tego wywołania. Wiadomość lub zadanie jednorazowe dostanie wtedy [jeszcze jedną próbę](tasks-and-messages.md#messages) w następnym ticku. Takie przerwanie nie liczy się jako awaria i nie powoduje wyłączenia wtyczki. Podczas odtwarzania serwer przerwie wywołanie w zarejestrowanym miejscu. Dziennik podaje wtyczkę i funkcję obsługi, najwyżej raz na minutę dla każdej z nich. Wtyczka, która potrzebuje więcej czasu, może poprosić o `hold_tick`. Na serwerze, który nie nadąża, wtyczki nadal mają do dyspozycji pierwszą dziesiątą część każdego ticka, czyli 5 ms przy 20 tickach na sekundę. Limit nie dotyczy funkcji obsługi zdarzeń, które mogą anulować. Serwer wywołuje je nawet w spóźnionym ticku, ale nie robi tego z funkcjami `Observe`. Własny budżet wtyczki nadal obowiązuje. Po jego wyczerpaniu serwer pomija jej funkcje obsługi, a to, co mogłyby anulować, dochodzi do skutku, chyba że spowodował to pakiet gracza.

Domyślne budżety operator ustawia za pomocą `plugin-tick-budget-ms` (od 1 do 1000), `plugin-call-wait-ms` (od 50 do 10000) i `plugin-worldgen-budget-ms` (od 1 do 60000) w pliku `calcite.properties`. Dla poszczególnych wtyczek może je zmienić w pliku `plugins/capabilities.toml`. Tam `tick-budget-ms` może wynosić do 60000, `wait-ms` od 50 do 10000, a `worldgen-budget-ms` do 600000.

```toml
[plugins.notes]
tick-budget-ms = 20
wait-ms = 250
worldgen-budget-ms = 1000
heap-mb = 512
```

W przypadku translatora protokołu ustawienie `frame-budget-ms` określa osobny limit dla każdej ramki przychodzącej i wychodzącej oraz dla powiadomienia o zamknięciu połączenia (od 1 do 60000 ms). Po świeżej instalacji translator ma 20 ms na ramkę, a na zwykłe operacje w ticku przypada 10 ms. Jeśli pominiesz `frame-budget-ms`, serwer w pierwszej kolejności uwzględni wartość `tick-budget-ms` ustawioną jawnie dla tej wtyczki, a następnie własny limit na tick, o ile różni się on od domyślnego. Czas obsługi ramek przychodzących nadal obciąża część budżetu przypisaną wysyłającemu je klientowi. Awaria translatora nadal powoduje rozłączenie klienta.

### Wtyczki, które mogą potrzebować więcej czasu {#plugins-that-may-be-slow}

Paper czeka na zakończenie działania kodu wtyczki i nie przerywa jego wykonania. Dlatego wtyczka przekonwertowana z Javy prosi o uprawnienie `hold_tick`. Serwer czeka wtedy do 5 sekund na jej wywołania w ticku, zamiast przerywać je po 10 ms. Nie przerywa ich też po upływie własnego limitu czasu na tick. Jeśli ustawisz `tick-budget-ms` dla konkretnej wtyczki, podana wartość zastąpi limit 5 sekund. Budżety pozostałych wtyczek się nie zmienią.

Gdy taka wtyczka wstrzyma pracę serwera na co najmniej 50 ms w jednym ticku, w dzienniku pojawi się czas opóźnienia i nazwa odpowiedzialnej za nie procedury obsługi. Serwer zapisuje taki komunikat najwyżej raz na 10 sekund. Wywołanie, które się zawiesi, zostanie przerwane po 5 sekundach, na długo przed ponownym uruchomieniem serwera przez mechanizm `crash-hang-seconds`. Gdy wszystkie takie wtyczki łącznie opóźnią tick o sekundę, serwer pominie ich kolejne wywołania w tym ticku, tak jak po wyczerpaniu budżetu.

Przy ustawieniu `require-trusted-plugins=true` musisz przyznać uprawnienie `hold_tick` jawnie lub oznaczyć wtyczkę jako zaufaną. Bez tego uprawnienia wtyczka nadal się wczyta ze zwykłym budżetem 10 ms, a w konsoli pojawi się ostrzeżenie, że może przestać działać.

### Jak serwer mierzy czas {#what-a-budget-measures}

Do budżetu wlicza się czas procesora zużyty przez wątek wtyczki na obsługę wywołania, w tym na wykonanie funkcji hosta. Czas oczekiwania wątku na przydział procesora, np. przy przeciążeniu maszyny lub korzystaniu z pamięci wymiany, nie wlicza się do budżetu. Dodatkowo obowiązuje limit czasu rzeczywistego. Jeśli wywołanie trwa ponad czterokrotność swojego budżetu i jednocześnie co najmniej tyle, ile wynosi limit oczekiwania, przekracza budżet bez względu na zużyty czas procesora. Uśpiony wątek lub wątek czekający na zwolnienie blokady albo na operację wejścia lub wyjścia może więc wstrzymywać tick do limitu oczekiwania, ale nie dłużej. Limit oczekiwania wynosi domyślnie jedną sekundę; ustawia go `plugin-call-wait-ms` (od 50 do 10000 ms) w `calcite.properties` oraz `wait-ms` w sekcji `[plugins.<id>]` pliku `plugins/capabilities.toml`. Limit oczekiwania może być dłuższy niż `crash-hang-seconds` lub `max-tick-time`; ponowne uruchomienie po zawieszeniu i tak najpierw zatrzyma serwer. Wtyczki, którym wolno wstrzymywać tick, i instancje live zachowują dłuższy limit półtora raza budżetu. W systemach Linux i Windows od czasu rzeczywistego odejmuje się czas, przez który system nie dopuszczał wątku do procesora, np. gdy wszystkie procesory były zajęte albo kontener wyczerpał swój limit czasu procesora. W systemie Windows opóźnienie to jednak się liczy, jeśli w podobnym czasie wątek również był uśpiony lub na coś czekał. W systemie macOS liczy się zawsze. W tych przypadkach system nie podaje, jak długo trwało opóźnienie. Translator protokołu ma co najmniej 1 sekundę czasu rzeczywistego na ramkę, bo każde przekroczenie budżetu powoduje rozłączenie gracza. Czasu wywołań dotyczących [katalogu danych](data-and-config.md#the-data-folder) nie wlicza się do żadnego z tych dwóch pomiarów.

Wtyczka przechowująca świat ma co najmniej 10 sekund czasu rzeczywistego na każde wywołanie dotyczące tego świata, bo musi czekać na operacje dyskowe. Przez okres określony w `plugin-fault-window-seconds` po awarii tej wtyczki znów obowiązuje limit równy czterokrotności budżetu. Dzięki temu wtyczka, która zawiesza się przy każdym wywołaniu, nie blokuje długo polecenia `save-all flush`.

### Jak serwer przerywa wywołanie {#how-a-call-is-stopped}

- **Kod natywny.** Kod skompilowany z opcją `--plugin` zlicza zużycie paliwa przy każdym przejściu do następnej iteracji pętli i przy wejściu do funkcji. Na każdą milisekundę budżetu przypada 1 000 000 jednostek paliwa. Gdy paliwo się skończy, wywołanie zatrzymuje się natychmiast. Wywołanie może też przekroczyć budżet, zanim wyczerpie paliwo, np. jeśli większość czasu spędza w kodzie hosta lub w uśpieniu. Zatrzyma się wtedy przy następnym wywołaniu funkcji hosta. Jeśli nie wywoła już żadnej, wykona się do końca. W obu przypadkach serwer odnotuje awarię.
- **WebAssembly.** Zużycie paliwa odpowiada liczbie wykonanych instrukcji. Na każdą milisekundę budżetu przypada 2 000 000 instrukcji, więc nieskończona pętla zatrzyma się na tej samej instrukcji na każdej maszynie. Silnik sprawdza też czas co milisekundę i przerywa wywołanie około 1 ms po przekroczeniu pełnego budżetu lub limitu czasu rzeczywistego (w Windows po 16 ms). Jeśli w chwili zakończenia wywołania okaże się, że zajęło ono więcej czasu, niż pozostało w budżecie na ten tick, serwer odnotuje awarię.

## Pamięć {#memory}

Limit pamięci określa ustawienie `plugin-heap-mb` w pliku `calcite.properties` (domyślnie 256 MiB, zakres od 1 do 1024 MiB) lub ustawienie `heap-mb` dla konkretnej wtyczki. Gdy `plugin-heap-mb` ma wartość 256, wtyczka z uprawnieniem [`hold_tick`](#plugins-that-may-be-slow) bez własnego ustawienia `heap-mb` otrzymuje 512 MiB.

- **Kod natywny.** Każde wywołanie korzysta z własnej sterty wtyczki, która może rosnąć do wyznaczonego limitu. Po zakończeniu wywołania host przywraca stertę do stanu początkowego. Zapełnienie sterty wywołuje panikę, którą serwer liczy jako awarię. Między wywołaniami wtyczka przechowuje swój stan w hoście (np. [dane i konfigurację](data-and-config.md)) oraz w uchwytach uzyskanych przy rejestracji w `on_load`. Wtyczka z uprawnieniem `live` ma też [instancję live](live-instance.md), która zachowuje zawartość pamięci.
- **WebAssembly.** Limit dotyczy pamięci liniowej każdej instancji. Pamięć ta zachowuje zawartość między wywołaniami i nigdy się nie kurczy. Wszystkie wywołania wtyczki korzystają z jednej instancji. Wtyczka generująca teren ma do 16 dodatkowych instancji na potrzeby poszczególnych etapów generowania świata. Moduł nie może powiększyć pamięci ponad limit. Próba jego przekroczenia we wtyczce napisanej w języku Calx wywołuje panikę, którą serwer liczy jako awarię.

Wtyczki natywnej napisanej w innym języku, np. C lub Rust, nie obejmuje żadne z tych ograniczeń. Jej wywołania działają bezpośrednio w pamięci serwera: paliwo nie jest zliczane, nie ma limitu pamięci, a pamięć przydzielona w wywołaniu nie jest zwalniana po jego zakończeniu ani po awarii. Wywołanie, które przekroczy budżet, nadal zatrzyma się przy następnym wywołaniu funkcji hosta, ale pozostawi otwarte lub zablokowane wszystko, co wcześniej otworzyło lub zablokowało. Jeśli nie wywoła żadnej, wykona się do końca, więc nieskończona pętla wstrzyma serwer do czasu, aż mechanizm `crash-hang-seconds` uruchomi go ponownie. Instaluj taką wtyczkę tylko wtedy, gdy ufasz jej autorowi, albo skompiluj ją do WebAssembly, gdzie ograniczenia działają w każdym języku.

## Awarie {#faults}

Serwer odnotowuje awarię w trzech przypadkach.

- Podczas wywołania dochodzi do paniki lub, w przypadku WebAssembly, do pułapki.
- Wywołanie wyczerpuje paliwo lub przekracza budżet czasu.
- Funkcja `on_call` zwraca ujemny kod statusu. Wyjątkiem są usługi i procedury obsługi zdarzeń innych wtyczek. W ich przypadku kod statusu trafia z powrotem do wywołującego.

We wszystkich tych przypadkach oprócz ujemnego kodu statusu serwer zapisuje plik `crash-reports/plugin-<time>-<id>.txt`. Ma on taki sam układ jak raporty o awariach w podstawowej wersji gry.

W razie awarii wtyczka traci tylko bieżące wywołanie. Następne wykonuje się jak zwykle. Po panice, pułapce lub przerwaniu wywołania z powodu przekroczenia budżetu wtyczka WebAssembly otrzymuje na kolejne wywołanie nową instancję.

- Wszystko, co przechowuje host, pozostaje dostępne. Dotyczy to rekordów, zadań, procedur obsługi, poleceń, rejestracji wtyczki jako dostawcy, usług i uchwytów oraz wszystkiego, na co wtyczka czeka, np. pliku.
- Wszystko, co moduł przechowywał między wywołaniami we własnej pamięci, przepada. We wtyczce napisanej w języku Calx dotyczy to tylko danych w `Global` z modułu `std.memory`. Po awarii ta pamięć jest pusta. We wtyczkach napisanych w C lub w Rust wszystkie zmienne statyczne wracają do wartości początkowych, a `on_load` nie uruchamia się ponownie, by je ustawić. Dane, które mają przetrwać awarię, przechowuj w [rekordzie](data-and-config.md). Jeśli potrzebnej wartości brakuje w pamięci podręcznej, kod, który jej używa, powinien ponownie ją odczytać. Funkcja `on_unload` też wykona się w nowej instancji. Jeśli zapisuje zmienne statyczne, musi najpierw sprawdzić, czy zostały wczytane. W przeciwnym razie nadpisze rekord ich wartościami początkowymi.

Wtyczka, która prosi o [`hold_tick`](#plugins-that-may-be-slow), jest zamiast tego uruchamiana od początku. Wtyczka przekonwertowana z Javy przechowuje w tej pamięci cały swój stan. W nowej instancji przestałaby działać i nie zgłaszałaby żadnych błędów. Do końca ticku nie jest wywoływana. Potem jest [wczytywana ponownie](reloading.md) z działającego kodu, z `on_load`, ale bez `on_unload`, więc traci to, czego nie zapisała. Awaria liczy się do limitu jak każda inna, a wtyczka, której nie da się uruchomić ponownie, zostaje wyłączona. Nie dzieje się tak, gdy serwer nagrywa swoje dane wejściowe, ani w przypadku wtyczki z `reloadable = false`, generującej teren lub dodającej pliki do swojej paczki danych. Ich kolejne wywołania kończą się awarią, dopóki nie uruchomisz serwera ponownie lub nie zostaną wyłączone po osiągnięciu limitu awarii.

Wtyczka, która [przechowuje światy](../../../../plugins/STORAGE.md), korzysta w tym celu z osobnej instancji. W razie awarii podczas takiego wywołania serwer zamyka tę instancję i otwiera nową. Dotyczy to zarówno wtyczek natywnych, jak i WebAssembly.

Po zatrzymaniu [instancja live](live-instance.md#faults) traci zawartość pamięci i uruchamia się od nowa.

Jeśli translator protokołu ulegnie awarii podczas przetwarzania ramki, we wpisie w dzienniku i w raporcie znajdziesz też informacje o przetwarzanym pakiecie, graczu i rozmiarze treści pakietu, np. `in play/minecraft:container_set_content to Steve, 214312 bytes`. W przypadku pakietu od starszego klienta serwer podaje jego numer w protokole tego klienta.

Po osiągnięciu limitu `plugin-fault-limit` awarii (domyślnie 5) w ciągu `plugin-fault-window-seconds` sekund (domyślnie 60) serwer wyłącza wtyczkę. Przestaje ją wywoływać, zwalnia jej stertę i wyświetla komunikat w terminalu, w dzienniku oraz na czacie operatorów. Wtyczka pozostaje wyłączona do ponownego uruchomienia serwera, ponieważ polecenie `/plugin reload` działa tylko na uruchomionych wtyczkach. Jeśli wtyczka właśnie generuje świat, serwer wyłączy ją po zakończeniu tej pracy. Jeśli serwer wyłączy dostawcę uprawnień, tylko operatorzy poziomu 4 zachowają dostępne uprawnienia wtyczek do czasu ponownego uruchomienia serwera lub przejęcia tej funkcji przez inną wtyczkę. Ustawienie `plugin-permission-fallback=true` przywraca wartości domyślne. Gracze mogą wtedy uzyskać uprawnienia, których wcześniej im odmówiono. Ta sama zasada obowiązuje, gdy `permissions` w pliku `plugins/overrides.toml` wskazuje poprawny identyfikator wtyczki, ale żadna wtyczka nie zarządza uprawnieniami. Jeśli zdarzy się to przy uruchamianiu serwera, Calcite zapisze ostrzeżenie w dzienniku. Po poprawieniu przypisania uruchom serwer ponownie. Calcite sprawdza ten wpis przy starcie i wtedy, gdy ponownie wczytywana wtyczka przejmuje, zachowuje lub oddaje tę funkcję.

Translator protokołu może przydzielić każdemu połączeniu osobną stertę (`TRANSLATE_FLAG_CONNECTION_HEAP`). Jeśli w wywołaniu dla jednego klienta zgłosi panikę lub zwróci błąd, serwer rozłączy tylko tego klienta. Taka awaria nie wlicza się do limitu, więc pozostali gracze ze starszą wersją gry nie tracą połączenia. W każdym przedziale czasu serwer tworzy osobny wpis w dzienniku i raport tylko dla pierwszych 5 takich awarii. Następnie podaje w jednym wierszu liczbę pozostałych. Wywołanie, które przekroczy swój budżet, wlicza się do limitu, bo opóźnia serwer wszystkim graczom.

Ustaw `plugin-fault-limit=0`, aby serwer nigdy nie wyłączał wtyczek z powodu awarii. Może się to przydać np. w przypadku translatora, od którego zależą wszyscy gracze korzystający ze starszej wersji gry. Aby zmienić limit tylko dla jednej wtyczki, ustaw `fault-limit` (od 0 do 1000) w sekcji `[plugins.<id>]` w pliku `plugins/capabilities.toml`. Ta wartość zastąpi dla niej ogólny limit serwera.

Przy limicie równym 0 serwer nadal przerywa wywołanie zakończone awarią i rozłącza klienta, jeśli translator uległ awarii podczas przetwarzania jego ramki. W każdym przedziale czasu serwer tworzy osobny wpis w dzienniku i raport tylko dla pierwszych 5 awarii. Następnie serwer podaje w jednym wierszu liczbę pozostałych awarii.

## Kwarantanna {#quarantine}

Izolacja zaufanej wtyczki natywnej ma swoje granice. Awaria w kodzie `unsafe`, np. błąd segmentacji, kończy pracę całego serwera. Każde wywołanie działa w kontekście `plugin:<id>:<handler>`, dzięki czemu raport o awarii wskazuje wtyczkę, a serwer obejmuje ją [kwarantanną](../hosting.md#the-crash-report-and-the-quarantine). Przy następnym uruchomieniu serwer nie wczyta tej wtyczki, dopóki operator nie usunie jej wpisu poleceniem `quarantine release`. Numer wpisu można sprawdzić za pomocą `quarantine list`.
