---
title: Profilowanie lagów na serwerze
description: Sprawdź we wbudowanym profilerze Calcite, co powoduje lagi na serwerze Minecraft. Co pokazują /tps, /mspt, /health i /profile, raport w przeglądarce oraz perf w Linuksie.
---

# Profilowanie lagów na serwerze

Jeśli chcesz krok po kroku znaleźć i usunąć przyczynę lagów, zacznij od poradnika [Jak naprawić lagi na serwerze](lag.md). Ta strona opisuje wszystkie polecenia i zawartość raportu.

Calcite ma wbudowany profiler, stale rejestruje skoki opóźnień i udostępnia polecenia do sprawdzania wydajności na bieżąco. Profile możesz przeglądać na stronie [calcitemc.com/pl/profile](https://calcitemc.com/pl/profile). Wszystko to działa w systemach Linux, Windows i macOS bez dodatkowych uprawnień ani dostępu do powłoki.

## Sprawdzanie wydajności na bieżąco {#live-commands}

| Polecenie | Poziom uprawnień | Co zobaczysz |
| --- | --- | --- |
| `/tps` | 2 (gamemaster) | Średnie kroczące TPS z ostatnich 5 s, 10 s, 1 min, 5 min i 15 min, medianę, p95 i maksimum MSPT z 10 s, użycie procesora i pamięci RAM przez proces serwera. Jeśli serwer wczytał wtyczki, zobaczysz też ich czas pracy na tick |
| `/mspt` | 2 (gamemaster) | Czas trwania ticków (średnia, p50, p95, p99 i maksimum) z ostatnich 10 s, 1 min i 5 min, najbardziej czasochłonne fazy ticka, udział wtyczek w czasie ticka, trzy najwolniejsze wtyczki oraz udział ochrony przed X-ray w czasie ticka, jeśli jest włączona |
| `/health` | 2 (gamemaster) | Pełny obraz stanu serwera, w tym TPS, MSPT, użycie CPU i RAM, wczytane i aktywne chunki, byty, byty blokowe, kolejki wątków roboczych, ostatnie skoki opóźnień, wczytane i wyłączone wtyczki, ich czas pracy na tick, błędy i zużycie pamięci na stercie. Jeśli działa ochrona przed X-ray, zobaczysz też jej warstwy, czas pracy na tick w wątku ticków i poza nim oraz zużycie pamięci |
| `/profile ...` | 3 (admin) | Wbudowany profiler do szczegółowej analizy wydajności i skoków opóźnień |

## Wbudowany profiler {#built-in-profiler}

Nagrywanie możesz rozpocząć i zakończyć na czacie lub w konsoli.

```text
/profile start 30s
/profile stop
/profile stop --share
/profile stop --local
```

Przy `start` możesz podać czas nagrywania, np. `30s` lub `2m`. Po tym czasie nagrywanie zakończy się automatycznie. Możesz też podać opcję `--share` lub `--local`, a potem zmienić ten wybór przy `stop`. Jeśli nie podasz czasu, nagrywanie potrwa do wywołania `/profile stop`. Polecenie `/profile stop --private` przesyła profil bez udostępniania go, niezależnie od opcji podanych przy `start`.

Podczas nagrywania Calcite mierzy czas trwania każdej fazy ticka osobno dla każdego wymiaru. Pomiary obejmują czas między tickami, zaplanowane zadania, funkcje z paczek danych, ticki bloków i płynów, poszczególne etapy przetwarzania chunków, zdarzenia bloków, byty, byty blokowe, obsługę sieci i zapis danych. Calcite wskazuje najbardziej obciążone chunki i podaje czas przetwarzania każdego aktywnego typu bytów i bytów blokowych. Osobno mierzy czas wykonywania każdej funkcji z paczki danych, każdej procedury obsługi wtyczki i każdego elementu ochrony przed X-ray.

Calcite mierzy też czas pozostałych czynności składających się na tick, takich jak obsługa kolejek wtyczek i zapytania do usług Mojang, oraz najdłuższych operacji w obrębie faz, np. zapisu danych i wysyłania chunków. W Linuksie raport pokazuje dla każdego ticka, jak długo wątek ticków pracował i jak długo czekał na przydział czasu procesora. Jeśli serwer ma limit czasu procesora, zobaczysz też, jak często go wyczerpywał. Gdy wątek przez większość długiego ticka czekał na procesor, komputerowi brakowało mocy obliczeniowej albo serwer wyczerpał limit. Jeśli wątek ani nie pracował, ani nie czekał na procesor, mógł go blokować dysk lub inny wątek. Na serwerze wirtualnym część czasu mógł też przejąć host. Raport pokazuje, jaką część takiego ticka mógł maksymalnie zająć host. Dla każdego długiego ticka przeglądarka profili wyświetla najdłuższe operacje i wskazuje przyczynę opóźnienia, o ile wyniki pomiarów pozwalają ją ustalić. W trakcie nagrywania te pomiary wydłużają każdy tick o około 0,01 ms, a przy limicie czasu procesora o 0,03 ms.

Raport pokazuje też pracę pozostałych wątków serwera. Dla każdej grupy, np. wątków generujących chunki lub zapisujących pliki regionów, podaje liczbę wątków, a dla niektórych grup także liczbę zadań w toku pod koniec każdego ticka. W Linuksie zobaczysz też, jaką część czasu wątki pracowały, a jaką czekały na procesor. Dowiesz się, ile chunków zamówionych przez serwer nie było jeszcze gotowych. Sprawdzisz też, na co, jak często i jak długo czekał sam wątek ticków, np. na pilnie potrzebny chunk lub na zapis plików na dysku. Jeśli oczekiwanie zajęło co najmniej jedną dziesiątą czasu długiego ticka, zobaczysz je w przeglądarce profili. W Linuksie Calcite odczytuje dane wątków co 10 sekund. Przy 60 wątkach zajmuje to około 0,5 ms. Ten odczyt nie wydłuża czasu żadnego ticka w raporcie. Raport podaje też, ile chunków w każdym ticku wczytano, wygenerowano, oświetlono, zapisano i wysłano oraz ile tej pracy zostało na koniec ticka. Przeglądarka profili pokazuje sumy oraz to, co zrobił każdy wolny tick.

Mniej więcej co 5 sekund raport zapisuje, ile jest chunków, bytów, aktywnych bytów blokowych i graczy oraz ile pamięci używa serwer, w tym ile zajmują wczytane chunki, wtyczki, anti-xray i pliki odwzorowane w pamięci. W przypadku wtyczki jest to najwięcej, ile zajęła od wczytania. W długim profilu dzieje się to rzadziej. Raport liczy też, ile razy wymuszono zapis plików regionów i dziennika ratunkowego na dysk oraz ile to trwało. W Linuksie podaje również, ile serwer odczytał z dysku i na nim zapisał, liczbę błędów stron oraz to, jak często jego wątki musiały oddać procesor. Gdy czas bytów, bytów blokowych, chunków lub sieci albo pamięć urosły co najmniej o jedną czwartą bardziej niż liczba tego, czego dotyczą, przeglądarka profili pokaże to wśród wniosków. Potrzebny jest do tego profil trwający około 40 sekund lub dłużej.

Raport liczy też wysłane i odebrane pakiety: ile było ich każdego rodzaju, ich rozmiar przed kompresją, a dla wysłanych także po niej, oraz ile dostali gracze z największą ilością danych, najwyżej 100. Gracze to tylko numery w kolejności, w jakiej profil ich napotkał, a kto dołączy ponownie, dostaje nowy numer. Do tego dochodzi czas kodowania i kompresji pakietów na wszystkich wątkach oraz czas, w którym wątek ticków przekazywał je do sieci. Gracz z inną wersją gry, wpuszczony przez wtyczkę, używa rodzajów pakietów, których serwer nie zna, więc są one oznaczone jako nieznane.

Po zakończeniu nagrywania możesz otworzyć raport lokalnie lub w przeglądarce.

- Calcite zapisuje pełny raport lokalnie w pliku `debug/profiling/calcite-<timestamp>.calcite-profile.json`. Obok powstaje plik o tej samej nazwie z rozszerzeniem `.txt`. Zwykłym tekstem opisuje, co zajęło czas, z myślą o agencie AI lub osobie, która woli czytać, niż otwierać przeglądarkę profili.
- Jeśli nie podasz `--local` ani nie ustawisz `profile-upload=false` w pliku `calcite.properties`, Calcite w tle przesyła kopię skompresowaną programem gzip na adres podany w `profile-url` (domyślnie `https://calcitemc.com`) i wyświetla link, który możesz kliknąć. Przesyłanie nigdy nie blokuje ticka.
- Domyślnie przesłane profile są **dostępne tymczasowo**. Każdy, kto zna losowo wygenerowany adres, może przeglądać profil, dopóki sesja jest otwarta, najwyżej przez 2 godziny. Sesja jest przypisana do pierwszej karty przeglądarki, w której otwarto link. Profil znika 15 sekund po zamknięciu tej karty. Jeśli nikt nie otworzy linku, wygaśnie on po 15 minutach. Aby utworzyć publiczny link ważny przez 24 godziny, kliknij w przeglądarce profili **Udostępnij na 24 godziny** lub wpisz `/profile stop --share`.
- Profile nigdy nie zawierają nazw graczy, ich identyfikatorów UUID ani adresów IP. Zawierają współrzędne najbardziej obciążonych chunków, identyfikatory wymiarów i funkcji z paczek danych, informacje o systemie operacyjnym, procesorze i pamięci RAM oraz identyfikator commitu serwera.
- Profil podaje też szczegóły kompilacji serwera, w tym commit, gałąź i informację o lokalnych zmianach. Sprawdzisz w nim model procesora, liczbę wątków w każdej puli, ustawienia i reguły gry wpływające na wydajność oraz to, czy serwer wykrył, że działa w kontenerze. Calcite zawsze pomija nazwę świata oraz ustawienia zawierające dowolny tekst, ścieżkę, adres lub port. Podaje nazwy paczek danych z wersji vanilla, a w przypadku pozostałych paczek tylko ich liczbę.

Polecenie `/profile` ma też inne podpolecenia.

| Podpolecenie | Działanie |
| --- | --- |
| `/profile status` | Pokazuje czas od początku nagrywania i liczbę zarejestrowanych ticków. |
| `/profile cancel` | Przerywa nagrywanie i odrzuca nagranie bez zapisywania ani przesyłania go. |
| `/profile spikes` | Wyświetla ostatnie skoki opóźnień, które stale działający rejestrator wykrył automatycznie. Rejestruje on ticki trwające co najmniej tyle, ile wynosi `profile-spike-ms` (domyślnie 50 ms). |
| `/profile entities` | Pokazuje bieżącą liczbę bytów i aktywnych bytów blokowych według typu i wymiaru. |
| `/profile chunks` | Pokazuje, w których wczytanych chunkach jest łącznie najwięcej bytów i bytów blokowych. Kliknij współrzędne, aby wstawić polecenie teleportacji `/tp`. |
| `/profile plugins` | Pokazuje dla każdej wtyczki czas pracy na tick, liczbę wywołań, średni i najdłuższy czas wywołania, liczbę przekroczeń budżetu i błędów, zużycie pamięci na stercie oraz najbardziej czasochłonne procedury obsługi. W trakcie nagrywania wartości dotyczą okresu od jego rozpoczęcia. |
| `/profile xray` | Pokazuje czas i miejsce wykonywania każdego elementu ochrony przed X-ray, wartości liczników i zużycie pamięci. Podczas nagrywania dane obejmują okres od jego rozpoczęcia, a poza nim od uruchomienia serwera. |
| `/profile monitor [ms\|stop]` | Zgłasza na czacie lub w konsoli ticki trwające dłużej niż `ms` milisekund (domyślnie 50). Komunikaty pojawiają się najwyżej raz na sekundę. |

Jeśli w wolnym ticku najwięcej czasu zajmuje faza `chunks`, polecenia `/profile spikes` i `/profile monitor` pokazują w nawiasie, która część tej fazy trwała najdłużej. Raport z `/diag` i plik `debug/snapshots/stall-<time>.txt` również podają nazwę tej części fazy i czas jej trwania. Ten czas jest już wliczony w sumę dla `chunks` ze wszystkich wymiarów. Na przykład `chunk_unload` mierzy czas usuwania chunków z pamięci. `tick_and_events` obejmuje czas od aktualizacji biletów do rozesłania zmian, w tym obsługę ticków chunków, upuszczonych przedmiotów i zdarzeń.

Polecenie `/perf start|stop` z wersji vanilla korzysta z tego samego profilera, który mierzy czas wykonywania poszczególnych fragmentów kodu. Zapisuje pełne wyniki w postaci drzewa w plikach `server/profiling.txt` i `server/profile.json` wewnątrz archiwum `debug/profiling/*.zip`. Archiwum możesz przeciągnąć bezpośrednio na stronę [`calcitemc.com/profile`](https://calcitemc.com/pl/profile).

## Plik diagnostyczny do przekazania {#a-file-to-hand-over}

Jeśli serwer reaguje z opóźnieniem, zawiesza się lub uległ awarii, poleceniem `/diag` utworzysz jeden plik tekstowy dla osoby, która będzie szukać przyczyny. Polecenie wymaga uprawnień poziomu 4 i działa też w konsoli. Przez 10 sekund profiluje serwer, po czym zapisuje plik `debug/diag/diag-<time>.txt` w folderze serwera i podaje, która część ticków zajęła najwięcej czasu. Nie przesyła żadnych danych.

W pliku znajdziesz następujące informacje.

- te same dane o wersji, komputerze, pamięci, wątkach, ustawieniach i regułach gry co w profilu
- czasy trwania ticków, ostatnie skoki opóźnień, informacje o bytach i najbardziej obciążonych chunkach wraz z ich współrzędnymi oraz czas pracy każdej wtyczki
- trzy najnowsze raporty o awariach z ostatnich 30 dni
- trzy najnowsze migawki długich ticków z ostatnich 30 dni
- ostatnie ostrzeżenia i błędy z dziennika, do 500 wierszy, a jeśli od uruchomienia serwera minęło mniej niż pół godziny, także ostrzeżenia i błędy z poprzedniego dziennika
- treść profilu opisana zwykłym tekstem
- profil, który możesz otworzyć w przeglądarce profili, jeśli zapiszesz tę część w osobnym pliku

Jeśli trwa już nagrywanie innego profilu, Calcite od razu zapisuje plik bez profilu.

Calcite pomija nazwy graczy, ich identyfikatory UUID i adresy, treść czatu, polecenia, ziarno świata oraz ścieżki spoza folderu serwera. Z dziennika wybiera tylko te wiersze, o których wiadomo, że można je bezpiecznie udostępnić. W przypadku pozostałych ostrzeżeń, np. z wtyczek, zachowuje czas wystąpienia, a treść zastępuje oznaczeniem `[left out]`. Dzięki temu możesz odszukać komunikat w dzienniku serwera. Jeśli wiersz zawiera wartość ustawienia, którego Calcite nie udostępnia, np. hasło, w jej miejscu zobaczysz `[setting]`. Zanim przekażesz plik, przeczytaj go.

Polecenie `/diag full` zachowuje wszystkie wiersze dziennika wraz z nazwami, adresami, treścią czatu, poleceniami i ścieżkami. Nadal pomija ziarno świata i wartości ustawień.

## Wtyczki {#plugins}

Calcite zawsze mierzy czas każdego wywołania wtyczki, nawet gdy nie nagrywasz profilu. Każdej wtyczce przypisuje czas jej własnej pracy. Gdy procedura obsługi jednej wtyczki wywołuje usługę innej, czas wykonania usługi trafia do wiersza wtyczki, która ją udostępnia. Inaczej działa limit `plugin-tick-budget-ms`. Czas oczekiwania na usługę wlicza się do budżetu wtyczki, która zdecydowała się ją wywołać. Etapy wykonywane przez wątki robocze, np. generowanie świata, przebiegają poza tickiem i są rozliczane osobno.

W statystykach wtyczki każda procedura obsługi ma osobny wiersz. Dotyczy to m.in. `on_load`, `command`, `task` i procedur obsługi poszczególnych zdarzeń. W każdym wierszu znajdziesz liczbę wywołań, łączny czas ich wykonania, czas najdłuższego wywołania, liczbę przekroczeń budżetu i liczbę błędów. Czas pracy wtyczki na tick to średnia krocząca z mniej więcej ostatniej minuty.

Rozmiar sterty wtyczki, który pokazują `/health`, `/profile plugins`, raport profilera i `calcite:plugins`, oznacza największą ilość pamięci zajmowanej przez wtyczkę w jednej chwili. Wtyczka natywna zwalnia stertę po każdym wywołaniu. Widzisz więc maksymalne zużycie pamięci przez pojedyncze wywołanie od chwili wczytania wtyczki, z uwzględnieniem stert roboczych używanych przy generowaniu świata. W przypadku wtyczki WASM jest to największe zużycie pamięci od chwili wczytania wtyczki, nawet jeśli po błędzie powstała już jej nowa instancja. Polecenie `/health` sumuje maksymalne wartości dla wszystkich wtyczek, więc wynik może przekraczać ilość pamięci, jaką kiedykolwiek zajmowały jednocześnie.

- Jeśli w danym ticku pracowały wtyczki, komunikat o skoku opóźnienia i wynik polecenia `/profile monitor` wskazują wtyczkę, która zajęła najwięcej czasu, oraz jej najwolniejszą procedurę obsługi.
- W raporcie profilera znajdziesz listę `plugins` z wierszami każdej wtyczki z okresu nagrywania. Obejmują one m.in. czas pracy w wątkach roboczych, przekroczenia budżetu i błędy. Raport podaje też czas pracy wtyczek w każdym ticku i przy każdym skoku opóźnienia. W podsumowaniu `plugin_ns` oznacza czas pracy wtyczek w trakcie ticków, a `plugin_between_ns` czas między nimi, np. obsługę zdarzeń wywołanych pakietami od graczy. Suma tych wartości odpowiada sumie czasów ze wszystkich wierszy.
- Po [przeładowaniu wtyczki bez restartu serwera](../plugins/reloading.md) jej wiersze pozostają w raporcie, więc pomiary obejmują obie wersje. Procedura `on_reload` ma osobny wiersz.
- Pasek stanu konsoli pokazuje liczbę włączonych wtyczek i czas ich pracy na tick.
- Gdy włączysz `enable-query`, pełne zapytanie zwraca listę włączonych wtyczek wraz z wersjami, tak jak w Bukkit. Jeśli ustawisz `query-plugins=false` w pliku `calcite.properties`, lista będzie pusta, tak jak w wersji vanilla.
- W odpowiedzi na `calcite:plugins` serwer zarządzania zwraca w formacie JSON wiersze każdej wtyczki, w tym etapy wykonywane przez wątki robocze, oraz zarejestrowane przez nią metody RPC do zarządzania serwerem. Polecenie `rpc.discover` nie wymienia tej metody, więc zwracany dokument pozostaje taki sam jak w wersji vanilla.

## Ochrona przed X-ray {#anti-xray}

Gdy ochrona przed X-ray jest włączona, Calcite stale mierzy czas pracy jej dziesięciu elementów, nawet gdy nie nagrywasz profilu. Działają one w trzech grupach wątków. Tylko praca w wątku ticków może bezpośrednio opóźniać serwer.

| Gdzie działa | Elementy | Czy może wydłużać ticki? |
| --- | --- | --- |
| Wątek ticków | `rays` (odbieranie wyników sprawdzania widoczności i przekazywanie informacji o zmianach), `sight` (odsłanianie ukrytych bloków, gdy znajdą się w polu widzenia gracza), `far` (odsłanianie odległych sekcji), `keep` (przechowywanie pakietów odsłaniających bloki), `block_changes` (przekazywanie informacji o zmianach bloków do mechanizmu sprawdzania widoczności), `repair` (wysyłanie danych o blokach odsłoniętych wskutek zmiany i usuwanie zbędnych już atrap rud) | Tak. Te operacje zajmują część ticka, głównie w fazach obsługi sieci i przetwarzania chunków. |
| Wątki śledzenia promieni | `watch` (śledzenie promieni w celu sprawdzenia widoczności), `reach` (sprawdzanie widoczności odległych sekcji) | Nie. Działają równolegle z tickiem. |
| Wątki zapisujące pakiety chunków | `writer` (ukrywanie bloków przy zapisie pakietów chunków), `decoys` (umieszczanie w tych pakietach atrap rud) | Nie. Te wątki działają równolegle z tickiem i zapisują wszystkie pakiety chunków. |

- `/mspt` pokazuje, jaką część czasu pracy wątku ticków zajęła ochrona przed X-ray w ostatnich 10 s, 1 min i 5 min. Podaje też jej czas pracy na tick w wątkach śledzenia promieni i zapisu pakietów chunków.
- `/health` pokazuje warstwy ochrony, czas pracy każdej z nich na tick w ostatniej minucie i bieżące zużycie pamięci. Znajdziesz tu też przycisk wywołujący `/profile xray`.
- Jeśli ochrona przed X-ray zajęła co najmniej jedną dziesiątą ticka, komunikat o skoku opóźnienia i wynik polecenia `/profile monitor` wskazują ją oraz jej najwolniejszy element.
- Sekcja `hide_ores` w raporcie profilera pokazuje tryb i warstwy ochrony. Podaje czas pracy ochrony w wątku ticków łącznie, w przeliczeniu na tick, jako udział w czasie pracy wątku oraz w ticku, w którym ochrona zajęła najwięcej czasu. Znajdziesz tu także czas pracy w wątkach śledzenia promieni i zapisu pakietów chunków, a dla każdego elementu łączny czas pracy, liczbę ticków i najdłuższy czas wykonania. Raport zawiera też wartości liczników z okresu nagrywania oraz bieżące i najwyższe zużycie pamięci od uruchomienia serwera. W podsumowaniu znajdziesz pola `xray_ns`, `xray_share` i `xray_off_tick_ns`, przy każdym ticku pole `xray_ns`, a przy każdym skoku opóźnienia pola `xray_ns`, `xray_part` i `xray_part_ns`. W widoku drzewa elementy działające podczas wysyłania chunków znajdziesz w fazie obsługi sieci, w kroku `send_chunks` pod nazwą `hide_ores`.
- Liczniki pokazują, ile wysłano chunków z ukrytymi blokami, ile bloków zastąpiono innymi i ile dołączono atrap rud. Przy sprawdzaniu widoczności rejestrują liczbę kroków, sprawdzonych linii widzenia, kroków przerwanych po wyczerpaniu budżetu czasu i przejść przez odległe sekcje. Zliczają też odsłonięte i ponownie ukryte bloki, sekcje odsłonięte w całości, wysłane byty blokowe i ich rozmiar w bajtach oraz zmiany pokazane z opóźnieniem jednego ticka. Zobaczysz również, ile razy serwer odpowiedział na pytanie klienta o ukryty przed nim blok i ile razy zadziałał limit takich odpowiedzi.
- Zestawienie zużycia pamięci obejmuje obszary monitorowane przy sprawdzaniu widoczności, odległe sekcje, dane terenu odczytywane przy śledzeniu promieni, pamięć podręczną odsłoniętych bloków w poszczególnych światach i przechowywane w niej pakiety chunków. Dla każdej pozycji podaje też maksymalne zużycie pamięci. Zobaczysz również, ile bloków ukrytych pierwotnie w chunkach serwer pokazał graczom.
- Gdy wyłączysz ochronę przed X-ray, Calcite nie zbiera ani nie wyświetla tych danych. Profil nie zawiera wtedy sekcji `hide_ores`.
- W żadnym wierszu nie ma nazw graczy. Wartości liczników i czasy są zsumowane dla wszystkich graczy.

## Profilowanie podczas odtwarzania i porównania A/B {#replay-profiling-and-ab-diffs}

Podczas deterministycznego odtwarzania nagrania możesz uruchomić wbudowany profiler Calcite.

```sh
./calcite --replay recordings/2026-12-10-1.inputs --profile before.calcite-profile.json
```

Przeciągnij plik `before.calcite-profile.json` na stronę [`calcitemc.com/profile`](https://calcitemc.com/pl/profile), kliknij **Porównaj z plikiem** i wybierz `after.calcite-profile.json`. Zobaczysz dokładne różnice dla poszczególnych faz i bytów przy identycznych danych wejściowych. Treść w postaci zwykłego tekstu znajdziesz obok, w plikach `before.calcite-profile.txt` i `after.calcite-profile.txt`.

## Ostrzeżenia o przeciążeniu {#overload-warnings}

Podobnie jak serwer vanilla, Calcite ostrzega, gdy opóźnienie pętli ticków przekroczy `1 s + 20 * step` (2 s przy 20 TPS), a od poprzedniego ostrzeżenia upłynęło co najmniej `10 s + 100 * step` czasu gry (15 s, czyli 300 ticków przy 20 TPS). W pliku `logs/latest.log` i przy ustawieniu `console-style=vanilla` komunikat brzmi dokładnie tak jak w wersji vanilla. Zobaczysz tam `Can't keep up! Is the server overloaded? Running Xms or Y ticks behind`.

Ponieważ między ostrzeżeniami musi upłynąć 300 ticków, przy stałym przeciążeniu komunikat podaje opóźnienie nagromadzone przez cały ten okres. Nie musi to oznaczać jednego długiego zawieszenia. Przy średnim czasie 85 ms na tick wykonanie 300 ticków zajmuje około 25,5 s czasu rzeczywistego, podczas gdy w grze mija 15 s. Mniej więcej co 25 s zobaczysz więc ostrzeżenie o opóźnieniu rzędu 10 500 ms (około 210 ticków). Przy ustawieniu `console-style=calcite` komunikat podaje wprost długość tego okresu i średni czas ticka, np. `10500 ms behind over the last 25 s (avg 85 ms/tick), skipping 210 ticks`. Za pomocą `/mspt` lub `/profile spikes` odróżnisz stałe przeciążenie od sporadycznych zawieszeń.

Ostrzeżenie wskazuje też, która część ticka zajmowała najwięcej czasu, gdy narastało opóźnienie, i jaki był jej udział w tym czasie. Podaje czas najdłuższego ticka, liczbę wczytanych chunków i zużycie pamięci przez serwer. Przy ustalaniu najbardziej czasochłonnej części i najdłuższego ticka Calcite uwzględnia najwyżej 600 ostatnich ticków. W pliku `logs/latest.log` i przy ustawieniu `console-style=vanilla` te informacje pojawiają się w osobnym wierszu tuż po komunikacie z wersji vanilla, np. `Slowest part: entities, 62%. Worst tick: 412 ms. Loaded chunks: 2304. Memory: 3.10 GB`. Przy ustawieniu `console-style=calcite` znajdziesz je na końcu tego samego wiersza. Komunikat `The delay came between two ticks` oznacza, że większość opóźnienia powstała między tickami, np. wskutek wstrzymania pracy maszyny.

Jeśli tick trwa co najmniej 5 sekund i serwer zdoła go zakończyć, Calcite dodatkowo zapisuje plik `debug/snapshots/stall-<time>.txt` i odnotowuje to w dzienniku. Plik zawiera czasy poszczególnych części tego ticka i 100 poprzednich ticków. Dane pochodzą ze stale działającego rejestratora, więc nie musisz ponownie wywoływać zawieszenia z włączonym profilerem. Calcite zapisuje najwyżej jeden taki plik na minutę i zachowuje pięć najnowszych. Jeśli serwer nie zdoła dokończyć ticka, informacje o nim znajdziesz w raporcie o awarii przygotowanym przez mechanizm nadzoru (watchdog).

## Profilowanie użycia procesora w kodzie natywnym za pomocą `perf` w Linuksie {#native-cpu-profiling-with-linux-perf}

W nocnych wydaniach Calcite dla Linuksa każda funkcja zachowuje wskaźnik ramki stosu. Dzięki temu `perf record -g` może odtworzyć cały stos wywołań dla każdej próbki. Pliki wykonywalne zachowują też symbole, więc w wynikach zobaczysz nazwy funkcji. Nie udało się zmierzyć dodatkowego kosztu zachowania wskaźników ramek. W sześciu próbach z tym samym nagraniem odtwarzanie trwało od 8,7 do 10,4 s ze wskaźnikami i od 9,2 do 10,6 s bez nich.

### Wątek serwera {#the-server-thread}

Serwer przetwarza ticki w pierwszym wątku procesu. Jego identyfikator jest taki sam jak identyfikator procesu. Poniższe polecenie pobiera z tego wątku 499 próbek na sekundę przez 15 sekund.

```sh
perf record -F 499 -g -t "$(pidof calcite)" -o calcite.data -- sleep 15
```

Jeśli użyjesz `-p` zamiast `-t`, pomiar obejmie wszystkie wątki, w tym wątki robocze generatora chunków i obsługi sieci. Podczas pomiaru wpisz w konsoli `tick query` lub `tps`.

Wyniki odczytasz za pomocą poniższych poleceń.

| Polecenie | Co zobaczysz |
| --- | --- |
| `perf report -i calcite.data --children --sort symbol -g none` | Odsetek próbek przypadających na każdą funkcję wraz z funkcjami, które wywołuje |
| `perf report -i calcite.data --no-children --sort symbol -g none` | Odsetek próbek przypadających na własny kod każdej funkcji |
| `perf report -i calcite.data --no-children --sort symbol -g caller --symbol-filter=NAME` | Stosy wywołań, które doprowadziły do wywołania `NAME` |

Nazwa funkcji składa się ze ścieżki modułu i ścieżki funkcji, połączonych za pomocą `__`. Przykładowo `server_level__Level__structure_starts_at` oznacza funkcję `Level.structure_starts_at` w pliku `src/server/level.calx`.

### Dlaczego warto unikać `--call-graph dwarf` {#not---call-graph-dwarf}

Przy każdej próbce opcja `--call-graph dwarf` kopiuje najwyżej 64 KB stosu i na podstawie tej kopii odtwarza stos wywołań. Niektóre funkcje wykonywane w każdym ticku same zajmują na stosie więcej miejsca. Na przykład `Network.tick_level` zajmuje 150 KB. Dlatego odtworzony stos urywa się już jedną lub dwie ramki powyżej miejsca pobrania próbki. Z opcją `-g` narzędzie perf podąża za wskaźnikami ramek.

### W Dockerze {#in-docker}

Aby korzystać z perf w kontenerze, uruchom kontener z opcją `--cap-add PERFMON`. Możesz też zbierać próbki za pomocą perf na hoście. Podaj wtedy identyfikator procesu serwera widoczny na hoście.

### Własna kompilacja {#your-own-build}

Jeśli kompilujesz Calcite z kodu źródłowego, ustaw `CALX_PROFILE=1`, aby zachować wskaźniki ramek stosu.

```sh
CALX_PROFILE=1 calx build --release src/calcite.calx -o calcite
```

Wersje dla systemu Windows nie potrzebują tych wskaźników. Profilery w tym systemie odtwarzają stos wywołań na podstawie tabel, które zawiera każdy program dla architektury x64.
