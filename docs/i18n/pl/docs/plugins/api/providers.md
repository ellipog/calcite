---
title: Dostawcy
description: Wszystkie mechanizmy gry, które wtyczka może zastąpić, w tym generowanie świata, walka i łupy, wraz z wywołaniami przekazywanymi do każdego z nich.
---

# Dostawcy

Wygenerowano za pomocą tools/gen_plugin_abi.calx na podstawie plugins/api/v1/calcite_v1.toml. Nie edytuj.

Za pomocą `provider_claim` wtyczka zgłasza obsługę dostawcy dla określonego celu lub wszystkich celów, aby opakować jego działanie lub je zastąpić. Host wywołuje funkcję `calcite_v1_on_call` wtyczki, przekazując `CallKind.provider` i uchwyt zgłoszenia. Dane wejściowe zaczynają się od ID operacji jako `u32` w formacie little-endian. Wtyczka ustawia dane wyjściowe za pomocą `invocation_output`. Warstwa opakowująca wywołuje `provider_call_next`, a implementacja zastępcza może wywołać `provider_call_vanilla`. Gdy dwie wtyczki zastępują obsługę tego samego celu u dostawcy działającego na wyłączność, wygrywa wtyczka o wyższym priorytecie, chyba że plik `plugins/overrides.toml` stanowi inaczej. Serwer zapisuje konflikt w dzienniku i powiadamia o nim operatorów na czacie.

## worldgen

Generowanie chunków dla danego wymiaru w wątkach roboczych obsługujących chunki, w całości lub etapami. Gdy wtyczka zastępuje jeden etap, pozostałe wykonuje standardowy generator gry.

| ID | Od wersji | Zakres | Funkcja | Wyłączność |
| --- | --- | --- | --- | --- |
| 0 | 1.0 | worldgen | `worldgen` | tak |

| Operacja | ID | Działanie | Dane wejściowe | Dane wyjściowe |
| --- | --- | --- | --- | --- |
| `stage` | 0 | Wykonuje jeden etap `WorldgenStage` dla danego chunka. | ID operacji. Odczytaj chunk za pomocą `worldgen_stage`, a jego sekcje za pomocą `worldgen_section_read`. | Dla `structure_starts` zwróć za pomocą `invocation_output` listę NBT tagów złożonych opisujących początki struktur w formacie zapisu świata. Nieprawidłowe dane początkowe powodują odrzucenie całego wyniku. Dla `complete` zwróć 16 identyfikatorów biomów (u32 little-endian, najpierw zmienia się X, potem Z) dla pominiętych sekcji powietrza. Zapisane sekcje mają 64 własne identyfikatory (X, potem Z, potem Y), po jednym na sześcian 4 × 4 × 4 bloków. Pozostałe etapy nie zwracają danych. Zapisuj sekcje, mapy wysokości, byty i byty blokowe za pomocą funkcji generowania świata. |
| `spawn_position` | 1 | Wybiera punkt odrodzenia świata. | ID operacji, a następnie uchwyt świata jako `u64` w formacie little-endian. | Pozycja typu `BlockPos`. |
| `locate_structure` | 2 | Wyszukuje najbliższą strukturę na potrzeby polecenia `/locate`. | ID operacji, a następnie tag złożony NBT: `structure`, czyli żądany identyfikator lub tag z `#`, `structures`, czyli lista identyfikatorów, które oznacza, oraz `from` jako tablica liczb int z X, Y i Z. | Pozycja typu `BlockPos` lub brak danych, jeśli w zasięgu nie ma takiej struktury. |
| `init` | 3 | Włącz tę operację za pomocą `provider_claim_ops`. Wykonuje się przy pierwszym użyciu zgłoszenia w kopii wtyczki działającej w wątku roboczym generatora. W przypadku zgłoszeń z włączoną operacją dane wejściowe etapu zawierają po ID operacji bajty z pamięci podręcznej. | ID operacji, następnie surowe ziarno jako `i64` oraz minimalna współrzędna Y i wysokość jako wartości `i32`, wszystko w formacie little-endian. Na końcu znajduje się ID świata w UTF-8. | Do 64 KiB niezmiennych danych pamięci podręcznej przekazanych przez `invocation_output`. |
| `shutdown` | 4 | Włącz tę operację razem z `init`. Wykonuje się, gdy pomyślnie zainicjowana kopia wtyczki w wątku roboczym generatora kończy pracę, o ile dostawca nie został wyłączony. | ID operacji, a następnie bajty z pamięci podręcznej. | Brak danych. |
| `locate_biome` | 5 | Wyszukuje najbliższy z podanych biomów na potrzeby polecenia `/locate biome`. | ID operacji, a następnie tag złożony NBT: `biomes` jako lista identyfikatorów i `from` jako tablica liczb int z X, Y i Z. | Pozycja typu `BlockPos` lub brak danych, jeśli w zasięgu nie ma żadnego. |
| `base_height` | 6 | Podaje wysokość terenu generatora w dowolnej kolumnie, do której podstawowa wersja gry dopasowuje swoje struktury. Działa w wątkach roboczych chunków i może zależeć tylko od ziarna, ustawień i pozycji. | ID operacji, następnie uchwyt świata jako `u64`, X i Z bloku jako `i32` oraz `Heightmap` jako `u32`, wszystko w formacie little-endian, a na końcu bajty z pamięci podręcznej w przypadku zgłoszenia z `init`. | Współrzędna Y nad najwyższym uwzględnianym blokiem jako `i32` w formacie little-endian. |

## chunk_storage

Starszy interfejs ABI do obsługi całych chunków. Nie pozwala otworzyć świata z przypisanym formatem zapisu. Aby zaoferować format uzgadniany z hostem, użyj `storage_claim`.

| ID | Od wersji | Zakres | Funkcja | Wyłączność |
| --- | --- | --- | --- | --- |
| 1 | 1.0 | worldgen | `dynamic_worlds` | tak |

| Operacja | ID | Działanie | Dane wejściowe | Dane wyjściowe |
| --- | --- | --- | --- | --- |
| `load` | 0 | Wczytuje chunk. | ID operacji, a następnie współrzędne X i Z chunka jako wartości `i32` w formacie little-endian. | Dane NBT chunka w postaci zapisywanej przez Anvil lub brak danych, jeśli chunk nie istnieje. |
| `save` | 1 | Zapisuje chunk. | ID operacji, współrzędne X i Z chunka jako wartości `i32` w formacie little-endian, a następnie jego dane NBT. | Brak danych. |
| `flush` | 2 | Utrwala wszystkie dotychczasowe zapisy, zanim serwer zgłosi zakończenie zapisu świata. | ID operacji. | Brak danych. |

## mob_ai

Sztuczna inteligencja (AI) danego typu moba działa w dwóch fazach, dzięki czemu w zatłoczonych regionach pierwszą fazę można wykonywać równolegle (CAL-1561). Po zastąpieniu AI danego typu gra uruchamia `sense` i `act` zamiast obsługi celów moba lub ticka systemu Brain. Ruch i pojazdy nadal obsługuje standardowy kod gry. Zgłoszenie w trybie `wrap` opakowuje AI danego typu. Każda warstwa przekazuje operację dalej za pomocą `provider_call_next` lub `provider_call_vanilla`, zgodnie z opisem w sekcji „Wraps” przewodnika po dostawcach. Dla `*`, bytów innych niż moby i mobów bez obsługiwanego mechanizmu planowania zwracany jest kod `unsupported`. W przypadku mobów korzystających z systemu Brain funkcje `brain_sensor_edit` i `brain_behavior_edit` pozwalają zmieniać wbudowane harmonogramy bez zgłaszania obsługi typu. Sekcja `[mob_ai]` w pliku `plugins/overrides.toml` rozstrzyga wybór spośród wtyczek zgłaszających ten sam typ. Operacja `goal` uruchamia bez zgłoszenia cele, które wtyczki dodają do wbudowanych celów typu za pomocą `goal_add`.

| ID | Od wersji | Zakres | Funkcja | Wyłączność |
| --- | --- | --- | --- | --- |
| 2 | 1.0 | region | `providers` | tak |

| Operacja | ID | Działanie | Dane wejściowe | Dane wyjściowe |
| --- | --- | --- | --- | --- |
| `sense` | 0 | Odczytuje stan świata bez wprowadzania zmian, zanim jakikolwiek byt poruszy się w tym ticku. Operacja obejmuje wszystkie moby w regionie objęte zgłoszeniem, w kolejności ich aktualizacji w ticku. Może działać w kilku wątkach jednocześnie. Funkcje `block_get`, `blocks_read` i `world_top_y` odczytują stan bloków sprzed pierwszego ruchu któregokolwiek bytu. Funkcje wprowadzające zmiany zwracają `wrong_phase`. Funkcje `random_u64` i `random_bytes` losują ze strumienia niezależnego od wszystkich standardowych generatorów gry. Jego ziarno zależy od ziarna świata, wtyczki, moba, czasu gry i operacji. | ID operacji, a następnie `EntitySnapshot` moba. | Do 4 KiB danych stanu, które host przechowuje i przekazuje do `act` w tym samym ticku. |
| `act` | 1 | Wydaje mobowi polecenia na początku jego tury. Operacja wykonuje się w wątku ticków w kolejności przetwarzania bytów. Funkcje `block_get`, `blocks_read` i `world_top_y` odczytują bieżący stan bloków z uwzględnieniem zmian z poprzednich tur. Polecenia obowiązują tylko po pomyślnym zakończeniu wywołania. Liczy się wyłącznie ostatnie polecenie każdego rodzaju. Dla ruchu jest to ostatnie z poleceń `mob_navigate` lub `mob_stop`, dla pozostałych czynności ostatnie wywołanie każdej z funkcji `mob_look_at`, `entity_set_velocity`, `mob_set_target`, `mob_attack`, `entity_damage` i `entity_heal`, a dla każdego efektu ostatnie z poleceń `entity_add_effect` lub `entity_remove_effect`. Serwer stosuje obrażenia, leczenie i efekty po powrocie z wywołania w kolejności tych ostatnich poleceń. Pozostałe polecenia wykonuje w chwili, w której normalnie uruchamiałby cele moba. Jeśli obrażenia zabiją moba, dalsze polecenia przepadają. Gdy żadna wtyczka nie zgłasza już obsługi danego typu lub przejmuje go inna wtyczka, moby tego typu porzucają cel wyznaczony przez poprzednią wtyczkę. Nadane przez nią efekty pozostają tak jak po `/effect give`. Funkcje zmieniające stan graczy lub wysyłające dane zwracają `wrong_phase`. Jeśli operacja `sense` zakończyła się niepowodzeniem, została pominięta lub zwróciła więcej niż 4 KiB danych albo jeśli mob po niej zginął, serwer pomija `act` dla tego moba i nie wydaje mu poleceń w tym ticku. | ID operacji, bieżący `EntitySnapshot` moba, a następnie stan zwrócony przez `sense`. | Brak danych. Do sterowania mobem użyj `mob_navigate`, `mob_stop`, `mob_look_at` i `entity_set_velocity`, do walki `mob_set_target` i `mob_attack`, a do zmiany stanu moba `entity_damage`, `entity_heal`, `entity_add_effect` i `entity_remove_effect`. |
| `goal` | 2 | Na żądanie selektora celów uruchamia dla jednego moba cel dodany przez `goal_add`. Operacja wykonuje się w wątku ticków w trakcie tury moba. Adresatem wywołania jest uchwyt celu. Fazy `can_use` i `can_continue`, podobnie jak `sense`, pozwalają tylko na odczyt. Funkcje wprowadzające zmiany zwracają `wrong_phase`. W fazach `start`, `stop` i `tick` można sterować mobem za pomocą `mob_navigate`, `mob_stop`, `mob_look_at`, `entity_set_velocity`, `mob_set_target` i `mob_attack`. Po powrocie z wywołania serwer wykonuje tylko ostatnie polecenie każdego rodzaju. Funkcje `entity_damage`, `entity_heal`, `entity_add_effect` i `entity_remove_effect` zwracają `wrong_phase`. Funkcje `block_get`, `blocks_read` i `world_top_y` odczytują bieżący stan bloków. Funkcja `entities_in_box` i odczyty za pomocą uchwytów innych mobów pokazują stan mobów sprzed pierwszego ruchu jakiegokolwiek bytu w tym ticku. W razie awarii, przekroczenia limitu czasu lub zwrócenia błędu wywołanie daje odpowiedź przeczącą w fazach `can_use` i `can_continue`, a w pozostałych fazach nie ma skutku. Jeśli faza `stop` się nie wykona, mob porzuca trasę i cel ataku w zakresie, w jakim sterował nimi dany cel AI. Serwer nie odpytuje celów wyłączonej wtyczki i uznaje ich odpowiedzi za przeczące do czasu usunięcia tych celów w następnym ticku. Jeśli wtyczka zastępuje AI danego typu za pomocą `mob_ai`, moby tego typu nie wykonują żadnych celów, w tym celów wtyczek. Funkcje zmieniające stan graczy lub wysyłające dane zwracają `wrong_phase`. | ID operacji, faza `GoalPhase` jako `u32` w formacie little-endian, a następnie bieżący `EntitySnapshot` moba. | W fazach `can_use` i `can_continue` jeden bajt. Wartość 1 oznacza „tak”, każda inna „nie”. W pozostałych fazach brak danych. |

## pathfinding

Wyszukiwanie tras i koszty węzłów dla mobów.

| ID | Od wersji | Zakres | Funkcja | Wyłączność |
| --- | --- | --- | --- | --- |
| 3 | 1.0 | region | `providers` | nie |

| Operacja | ID | Działanie | Dane wejściowe | Dane wyjściowe |
| --- | --- | --- | --- | --- |
| `find_path` | 0 | Zastępuje wyszukiwanie trasy do jednego lub wielu celów. Przekazanie wyszukiwania standardowej implementacji zwraca znacznik. Wtyczki nie otrzymują wtedy trasy do odczytu ani modyfikacji. Po zakończeniu łańcucha serwer w razie otrzymania znacznika, awarii lub nieprawidłowej odpowiedzi wykonuje jedno standardowe wyszukiwanie bez wyceny węzłów przez wtyczki. Przy prawidłowej odpowiedzi zastępczej pomija to wyszukiwanie. | ID operacji, uchwyt moba jako `u64` w formacie little-endian, a następnie jeden lub więcej kolejnych celów typu `BlockPos` bez podawania ich liczby. | Uporządkowane rekordy `BlockPos`, pusta odpowiedź w przypadku braku trasy lub pojedynczy bajt zerowy, aby przekazać wyszukiwanie standardowej implementacji. |
| `node_cost` | 1 | Zastępuje standardową karę za przejście przez rozpatrywany węzeł, gdy mob objęty zgłoszeniem szuka trasy do jednego celu. Działa tylko wtedy, gdy `find_path` nie przechwytuje wyszukiwania. | ID operacji, uchwyt moba jako `u64` w formacie little-endian, a następnie `BlockPos`. | Koszt jako skończona wartość `f32` w formacie little-endian lub wartość ujemna, aby zablokować węzeł. |

## spawning

Naturalne i specjalne mechanizmy pojawiania się mobów. Określają, jakie moby pojawiają się w danym miejscu i czasie.

| ID | Od wersji | Zakres | Funkcja | Wyłączność |
| --- | --- | --- | --- | --- |
| 4 | 1.0 | region | `providers` | nie |

| Operacja | ID | Działanie | Dane wejściowe | Dane wyjściowe |
| --- | --- | --- | --- | --- |
| `natural` | 0 | Wybiera moby, które mają pojawić się naturalnie w danym chunku w tym ticku. Pole `regional` ma wartość 1, gdy `count` i `limit` dotyczą regionu, do którego należy chunk. Dzieje się tak, gdy dla danej kategorii ustalono limit regionalny za pomocą `caps`, a świat ma kilka regionów. W przeciwnym razie pole ma wartość 0, a liczba mobów i limit dotyczą całego świata. | ID operacji w formacie little-endian, a następnie jeden bezimienny tag złożony w binarnym formacie NBT z polami `world` (long), `chunk` (tablica współrzędnych X/Z typu int), `category` (string z przestrzenią nazw) i `caps` (`count` i `limit` typu int, `regional` i `local_eligible` typu byte). | Bajt `0` oznacza standardowe zasady gry. Można też zwrócić bezimienną listę w binarnym formacie NBT zawierającą do 16 tagów złożonych z polami `type` (string), `pos` (lista współrzędnych XYZ typu double) i `nbt` (tag złożony). Pusta lista anuluje próbę. |
| `special` | 1 | Uruchamia specjalny mechanizm pojawiania się mobów. | ID operacji w formacie little-endian, a następnie jeden bezimienny tag złożony w binarnym formacie NBT z polami `world` (long), `spawner` (string z przestrzenią nazw) i opcjonalnym polem `origin` (lista współrzędnych XYZ typu double). | Bajt `0` oznacza standardowe zasady gry. Można też zwrócić bezimienną listę w binarnym formacie NBT zawierającą do 16 tagów złożonych z polami `type` (string), `pos` (lista współrzędnych XYZ typu double) i `nbt` (tag złożony). Pusta lista anuluje próbę. |
| `spawner_block` | 2 | Operacja wykonuje się raz na każdy zaplanowany cykl bloku `minecraft:spawner`. Nie dotyczy wagoników. Zastąpienie obowiązuje tylko w tym cyklu. Serwer nadal obsługuje opóźnienia, limity liczby mobów w pobliżu i efekty. Pominięcie cyklu liczy się jako nieudane próby. | ID operacji w formacie little-endian, a następnie jeden bezimienny tag złożony w binarnym formacie NBT z polami `world` (long), `pos` (tablica współrzędnych XYZ typu int) i `spawn_data` (tag złożony). | Bajt `0` oznacza standardowe zasady gry, a bajt `1` pominięcie. Można też zwrócić bezimienny tag złożony SpawnData w binarnym formacie NBT (maksymalnie 16384 bajty). |
| `trial_spawner` | 3 | Operacja wykonuje się raz przy każdej zaplanowanej próbie przywołania mobów przez blok `minecraft:trial_spawner`. Zastąpienie obowiązuje tylko dla tej próby. Serwer nadal obsługuje efekty, opóźnienia i śledzenie UUID. Pominięcie liczy się jako nieudana próba. | ID operacji w formacie little-endian, a następnie jeden bezimienny tag złożony w binarnym formacie NBT z polami `world` (long), `pos` (tablica współrzędnych XYZ typu int), `spawn_data` (tag złożony) i `ominous` (byte). | Bajt `0` oznacza standardowe zasady gry, a bajt `1` pominięcie. Można też zwrócić bezimienny tag złożony SpawnData w binarnym formacie NBT (maksymalnie 16384 bajty). |
| `caps` | 4 | Raz na tick świata, przed filtrowaniem chunków, ustala limity naturalnie pojawiających się mobów z kategorii objętej zgłoszeniem. Pole `regional` ma wartość 1, gdy świat ma kilka regionów. Tylko wtedy obowiązuje limit regionalny, który w każdym regionie obejmuje wyłącznie należące do niego moby z danej kategorii. Gracze oddaleni od siebie znajdują się w osobnych regionach. Osobny region tworzy też obszar, w którym ticki nadal się wykonują z dala od wszystkich graczy, na przykład obszar utrzymywany w pamięci przez `/forceload`. Wybierz tę operację jawnie za pomocą `provider_claim_ops`. | ID operacji w formacie little-endian, a następnie jeden bezimienny tag złożony w binarnym formacie NBT z polami `world` (long), `category` (string z przestrzenią nazw), `count`, `global`, `region` i `local` (int) oraz `regional` (byte). | Bajt `0` oznacza standardowe zasady gry. Można też zwrócić bezimienny tag złożony w binarnym formacie NBT z opcjonalnymi limitami `global`, `region` i `local` typu int z zakresu 0..1024. Pominięte limity zachowują standardowe wartości. |
| `raid_wave` | 5 | Zgłoś obsługę `minecraft:raid`. Operacja jest wywoływana raz po wybraniu bloku, na którym ma pojawić się fala najazdu, zanim gra wylosuje jej skład. Przekazanie operacji do gry zwraca znacznik standardowej obsługi. W razie awarii lub nieprawidłowej odpowiedzi gra stosuje standardowe zasady. Pominięta fala liczy się jako jedna fala i nie zmienia normalnego odliczania. Serwer sprawdza cały zastępczy skład fali pod kątem limitów poszczególnych typów mobów, uwzględniając także jeźdźców, których sam dodaje i umieszcza na wierzchowcach. Serwer nadal zarządza stanem najazdu, dowódcami i ewidencją fal. | ID operacji w formacie little-endian, a następnie jeden bezimienny tag złożony w binarnym formacie NBT z polami `world` (long), `raid`, `wave` (numeracja od jedynki), `difficulty` i `omen` (int), `bonus` (byte), `pos` (tablica współrzędnych XYZ typu int) oraz `limits` (tablica wartości int w kolejności vindicator, evoker, pillager, witch, ravager, z uwzględnieniem jeźdźców). | Bajt `0` oznacza standardowe zasady gry, bajt `1` pominięcie fali, a po bajcie `2` następuje co najmniej jeden dziewięciobajtowy rekord. Każdy rekord zawiera indeks typu najeźdźcy zgodny z kolejnością limitów, a następnie przesunięcia X i Z względem bloku pojawienia się fali, zapisane jako f32 w formacie little-endian z przedziału [0, 1). Współrzędna Y zachowuje standardową wysokość pojawienia się fali. |
| `spawner_minecart` | 6 | Zarejestruj osobno `minecraft:spawner_minecart`. Wywołanie następuje raz przed próbami w danym cyklu. Po pominięciu wagonik nadal jest gotowy do działania. Zastąpienie danych dotyczy tylko tego cyklu. | ID operacji w formacie little-endian, a następnie bezimienny tag złożony w binarnym formacie NBT z polami `world` i `cart` (uchwyty typu long), `pos` (tablica współrzędnych XYZ bloku typu int) i `spawn_data` (tag złożony). | Bajt `0` oznacza standardowe zasady gry, a bajt `1` pominięcie. Można też zwrócić bezimienny tag złożony SpawnData w binarnym formacie NBT (maksymalnie 16384 bajty). |

## combat

Wzory stosowane przy obliczaniu obrażeń i uwzględnianiu pancerza, zaklęć, odrzutu, ataków zamaszystych, tarcz i niewrażliwości na obrażenia. Celem zgłoszenia jest typ bytu, którego dotyczy operacja, w tym `minecraft:player`, lub `*` dla wszystkich typów. Zgłoszenie konkretnego typu zastępuje dla niego zgłoszenie `*` tej samej wtyczki. Każda operacja uruchamia łańcuch obsługi danego bytu. Najpierw działają warstwy opakowujące zgłoszone dla jego typu i dla `*`, w kolejności malejącego priorytetu, a przy równym priorytecie w kolejności wczytania. Następnie działa implementacja zastępcza wybrana spośród zgłoszeń dla danego typu obejmujących tę operację, a jeśli ich brak, spośród zgłoszeń `*`. O wyborze wtyczki decyduje sekcja `[combat]` w pliku `plugins/overrides.toml`. Jeśli żadna wtyczka nie zgłasza bezpośrednio danego typu, przypisanie wtyczki do tego typu rozstrzyga wybór spośród zgłoszeń `*`. Na końcu działa standardowa implementacja gry. Każda warstwa może przekazać operację dalej tylko raz, używając albo `provider_call_next`, albo `provider_call_vanilla`. Funkcja `provider_claim_ops` ogranicza zgłoszenie do wybranych operacji. Operacje wykonują się w wątku ticków w trakcie obsługi trafienia, więc dozwolony jest tylko odczyt. Funkcje wprowadzające zmiany zwracają `wrong_phase`, a `service_call` i `event_fire` zwracają `denied`. Odczyt bytów obejmuje byty ze świata, w którym znajduje się dany byt, oraz graczy online według stanu na początku ticka, przed obsługą pakietów. Jeśli do trafienia doszło w zadaniu między tickami, na przykład w wyniku polecenia RCON, obowiązuje stan z początku zadania. Jeśli trafienie wynika ze zmian wprowadzanych przez wtyczki między tickami poza zadaniem, obowiązuje stan z chwili zastosowania zmian. Odczyt nie zwraca więc wartości bieżących. Jeśli napastnik lub byt bezpośrednio zadający obrażenia przemieścił się wcześniej w tym ticku, odczyt zwróci jego wcześniejszą pozycję. Nie znajdzie bytu, który nie jest mobem ani graczem, na przykład pocisku. Jeśli napastnik w międzyczasie się odrodził, zmienił wymiar lub dołączył do gry, `DamageSource` podaje jego aktualny uchwyt. Funkcja `entity_snapshot` jeszcze go nie zna i zwraca `stale_handle`. Po przeładowaniu w trakcie ticka odczyt bytów zwraca stan z końca przeładowania. Odczyt bloków uwzględnia ich stan w chwili trafienia, tak jak w operacjach obsługujących cele mobów. Dane wejściowe `EntitySnapshot` danego bytu oraz pola `DamageSource` również odpowiadają chwili trafienia. Funkcje `random_u64` i `random_bytes` losują ze strumienia niezależnego od wszystkich standardowych generatorów gry. Jego ziarno zależy od ziarna świata, wtyczki, operacji, bytu, czasu gry i liczby wcześniejszych wywołań `combat` przy tej samej wartości czasu gry. Gra przekazuje już wylosowane dane wejściowe, więc łańcuch przekazujący każdą operację dalej bez zmian daje standardowy wynik dla każdego trafienia. W razie awarii wywołania, przekroczenia limitu czasu, zwrócenia błędu lub odpowiedzi spoza zakresu serwer stosuje dla tego trafienia standardową odpowiedź. Tak samo postępuje, jeśli pierwsza wtyczka obsługująca operację została wyłączona w trakcie ticka. Gdy zawiedzie dalsza warstwa, warstwa, która przekazała jej operację, zamiast odpowiedzi otrzymuje kod stanu. Kod `service_failed` oznacza awarię dalszej warstwy, odpowiedź spoza zakresu lub przekroczenie jej własnego limitu czasu, `budget_exceeded` oznacza wyczerpanie czasu warstwy przekazującej, a `stale_handle` wyłączenie wtyczki dalszej warstwy w trakcie ticka. W pozostałych przypadkach przekazywany jest błąd zwrócony przez dalszą warstwę. Jeśli zgłoszenie dla typu moba obejmuje `damage`, `invulnerability` lub `knockback`, serwer aktualizuje tego moba wyłącznie w wątku ticków. Zgłoszenie `*` obejmujące te operacje przenosi tam wszystkie moby z wyjątkiem typów, które ta sama wtyczka zgłosiła osobno bez żadnej z tych operacji. Po przeniesieniu mobów kolejność skutków ich działań względem działań mobów w innych regionach może się zmienić. Dotyczy to na przykład przydzielania ID i ziaren upuszczanym przedmiotom. Pakiety mogą więc różnić się od tych z przebiegu bez wtyczki. Są jednak takie same przy jednym i przy wielu wątkach roboczych oraz przy ponownym odtworzeniu przebiegu.

| ID | Od wersji | Zakres | Funkcja | Wyłączność |
| --- | --- | --- | --- | --- |
| 5 | 1.0 | region | `providers` | nie |

| Operacja | ID | Działanie | Dane wejściowe | Dane wyjściowe |
| --- | --- | --- | --- | --- |
| `damage` | 0 | Po uwzględnieniu zużycia pancerza oblicza obrażenia pozostałe po zastosowaniu pancerza, efektu Odporność, zaklęć i odporności wiedźmy. Gra wykorzystuje wynik w standardowy sposób do rozliczenia absorpcji i zdrowia oraz aktualizacji rejestru walki i statystyk. | ID operacji jako `u32` w formacie little-endian, `EntitySnapshot` ofiary, `DamageSource`, a następnie `DamageIn`. | Obrażenia pozostałe do rozliczenia przez absorpcję i zdrowie jako `f32` w formacie little-endian o wartości co najmniej 0. Standardowa implementacja stosuje redukcje w kolejności podanej w `DamageIn`. Najpierw uwzględnia pancerz, potem efekt Odporność, ochronę i na końcu odporność wiedźmy. |
| `attack_strength` | 1 | Zastępuje obliczone dla napastnika obrażenia bazowe, zanim ofiara ataku wręcz otrzyma obrażenia. Gra nadal oddzielnie dolicza standardowe obrażenia od zaklęć. W przypadku graczy operacja decyduje też o ataku zamaszystym i trafieniu krytycznym. Obrażenia od ataku zamaszystego są obliczane na podstawie nowej wartości bazowej. W przypadku mobów obie flagi mają na wejściu wartość zero, a w odpowiedzi są ignorowane. | ID operacji jako `u32` w formacie little-endian, a następnie bezimienny tag złożony NBT z polami `attacker` (uchwyt bytu typu Long), `weapon` (tag złożony stosu przedmiotów, pusty w przypadku ataku bez broni) i `vanilla` (przygotowana odpowiedź jako tag złożony). Przy ataku gracza dochodzi pole `sprint_knockback` (Byte, 0 lub 1), występujące tylko na wejściu. | Bezimienny tag złożony NBT o rozmiarze do 128 bajtów z polami `damage` (skończona, nieujemna wartość Float), `sweep` i `critical` (Byte, 0 lub 1). |
| `invulnerability` | 2 | Przed operacją `damage` określa, jak okres ochrony po poprzednich obrażeniach wpływa na bieżące trafienie. Wynik `excess` ustawia `last_hurt` na wartość obrażeń tego trafienia. Wynik `full` robi to samo. Gra najpierw sprawdza na standardowych zasadach ochronę po odrodzeniu i inne formy niewrażliwości niezwiązane z okresem ochrony po obrażeniach. | ID operacji jako `u32` w formacie little-endian, `EntitySnapshot` ofiary, `DamageSource`, a następnie `CooldownIn`. | Odpowiedź typu `CooldownOut`. Jeśli dany typ obrażeń nie omija okresu ochrony i do końca tego okresu pozostało więcej niż 10 ticków, standardowa gra zwraca `ignore` dla obrażeń nieprzekraczających `last_hurt`, a dla większych `excess`. W pozostałych przypadkach zwraca `full` z okresem ochrony wynoszącym 20 ticków. Poza zakresem są nieznany wynik, `full` z okresem ochrony spoza przedziału od 0 do 1200 ticków oraz `excess` dla obrażeń nieprzekraczających `last_hurt`. |
| `knockback` | 3 | Oblicza odrzut żywej ofiary po trafieniu lub wybuchu wszędzie tam, gdzie standardowa gra stosuje odrzut, nawet jeśli odporność całkowicie go niweluje. Gdy wybuch odrzuca gracza lub sterowanego przez niego moba, serwer wysyła klientowi zmianę prędkości wynikającą z odpowiedzi, ponieważ to klient steruje ruchem. Gdy gracza odrzuca trafienie, serwer wysyła wynik w tych samych przypadkach, w których gra standardowo wysyła dane ruchu po zadaniu obrażeń. Spowolnienie napastnika po ataku i obsługa stojaków na zbroję pozostają bez zmian. Obowiązują też standardowe zasady przy trafieniu siedzącego smoka Endu, którego cios nie odrzuca, oraz siarkowego sześcianu trzymającego blok, który porusza się zgodnie z kierunkiem celowania. Wybuch odrzuca oba te byty i wywołuje dla nich tę operację, podobnie jak trafienie siarkowego sześcianu strzałą. Gra nadal samodzielnie obsługuje unieruchomionego trzeszcza, którego nic nie może popchnąć, oraz graczy, których wybuch nie odrzuca (jadących na innym bycie, obserwujących lub latających w trybie kreatywnym). Bez zmian pozostają także pchnięcia inne niż odrzut, na przykład odepchnięcie pobliskich bytów przy miażdżącym uderzeniu buławą. | ID operacji jako `u32` w formacie little-endian, `EntitySnapshot` ofiary z prędkością i flagą kontaktu z podłożem sprzed odrzutu, `DamageSource`, a następnie `KnockbackIn`. | Nowa prędkość ofiary jako `Vec3`. Każda składowa musi być skończona i mieć wartość bezwzględną co najwyżej 10. W standardowej grze `p` jest iloczynem `strength` i różnicy między jednością a `resistance`. Dla `hurt`, `attack`, `sweep` i `shield` prędkość pozostaje bez zmian, jeśli `p` nie przekracza 0. W przeciwnym razie od połowy prędkości poziomej odejmuje się znormalizowany wektor kierunku pomnożony przez `p`. Jeśli ofiara stoi na ziemi, do połowy prędkości pionowej dodaje się `p` i ogranicza wynik od góry do 0.4. Dla `projectile`, gdy `p` wynosi co najmniej 0 i kierunek ma niezerową składową poziomą, do prędkości dodaje się znormalizowany wektor kierunku pomnożony przez `p` oraz 0.1 w górę. Dla `explosion` do prędkości dodaje się wektor kierunku pomnożony przez `p`, o ile wynik jest skończony. |
| `shield` | 4 | Operacja jest wywoływana dla trafionego gracza, gdy obrażenia są dodatnie, po sprawdzeniu czasu używania przedmiotu, możliwości ominięcia blokady i przebicia, a przed zużyciem tarczy. Gra zachowuje standardową kolejność obsługi zużycia, reakcji napastnika, odepchnięć, czasu odnowienia i dźwięków. Czas wyłączenia ma zastosowanie tylko wtedy, gdy standardowa gra pozwala wyłączyć przedmiot służący do blokowania. | ID operacji jako `u32` w formacie little-endian, a następnie bezimienny tag złożony NBT z polami `victim` (uchwyt bytu typu Long), `damage` (Float), `angle` (Double w radianach), `reductions` (lista tagów złożonych opisujących redukcję obrażeń, w tym kąty w poziomie), `blocked` (Float, obrażenia zablokowane według standardowych zasad) i `disable_seconds` (Float, standardowy czas wyłączenia dla danej broni). | Dwie skończone wartości `f32` w formacie little-endian. Pierwsza określa zablokowane obrażenia od 0 do pełnej wartości zadawanych obrażeń, a druga czas wyłączenia od 0 do 60 sekund. Można też przekazać standardowy czas wyłączenia bez zmian. |
| `sweep` | 5 | Operacja wykonuje się w łańcuchu atakującego gracza dla każdego dodatkowego celu spełniającego warunki ataku zamaszystego, w standardowej kolejności. Może pomijać cele, ale nie może dodawać nowych ani zmieniać ich kolejności. W przypadku stojaków na zbroję liczy się tylko decyzja o trafieniu. Host nadal stosuje reguły dotyczące drużyn, zasięgu, zaklęć, czasu odnowienia i PvP. | W formacie little-endian kolejno ID operacji (`u32`), uchwyty bytów napastnika i potencjalnego celu (dwie wartości `u64`) oraz standardowe obrażenia od ataku zamaszystego dla tego celu przed uwzględnieniem zaklęć i przeskalowaniem według siły ataku (`f32`). | W formacie little-endian wartość `u32` (0 – pomiń cel, 1 – traf cel), a następnie skończona, nieujemna wartość bazowych obrażeń od ataku zamaszystego dla tego celu jako `f32`. Standardowa gra uwzględnia cel i zwraca obrażenia podane na wejściu. |

## physics

Przemieszczenie podczas ruchu mobów sterowanych przez serwer i objętych zgłoszeniem. Grawitacja, opór, napór płynów i lot pocisków nie mają tu osobnych punktów przechwytywania.

| ID | Od wersji | Zakres | Funkcja | Wyłączność |
| --- | --- | --- | --- | --- |
| 6 | 1.0 | region | `providers` | nie |

| Operacja | ID | Działanie | Dane wejściowe | Dane wyjściowe |
| --- | --- | --- | --- | --- |
| `move` | 0 | Operacja wykonuje się w trakcie ruchu moba objętego zgłoszeniem, przed sprawdzeniem kolizji. Standardowa implementacja zwraca zamierzone przemieszczenie. Host nadal obsługuje kolizje i skutki upadku. | ID operacji, a następnie `EntitySnapshot` bytu i zamierzone przemieszczenie jako `Vec3`. | Przemieszczenie, które należy wypróbować, jako `Vec3` o skończonych składowych. Na każdej osi obowiązuje limit 10 bloków, chyba że przemieszczenie pozostawiono bez zmian. |

## block_rules

Zachowanie bloków standardowych i niestandardowych. Celem zgłoszenia jest ID jednego bloku. Nie można podać `*`. Obsługę niestandardowego bloku można zgłosić, zanim jego wtyczka go zarejestruje. Jeśli po wczytaniu rejestrów wszystkich wtyczek cel nie odpowiada żadnemu blokowi, zgłoszenie nie ma skutku. Każda operacja uruchamia łańcuch obsługi bloku w miejscu, w którym gra wykonałaby jego standardowy kod. Najpierw działają warstwy opakowujące w kolejności malejącego priorytetu, a przy równym priorytecie w kolejności wczytania. Następnie działa implementacja zastępcza wybrana spośród wtyczek przez sekcję `[block_rules]` w pliku `plugins/overrides.toml`, a na końcu implementacja standardowa. W danym ticku obowiązują zgłoszenia wtyczek włączonych na jego początku, a w zadaniu między tickami zgłoszenia wtyczek włączonych na początku zadania. Ten serwer wykonuje wszystkie trzy operacje. Standardowa odpowiedź nie uruchamia żadnego kodu w trakcie wywołania. Własny kod bloku wykonuje się po zakończeniu łańcucha, więc łańcuch przekazujący każdą operację dalej niczego nie zmienia. W razie awarii wywołania, przekroczenia limitu czasu, zwrócenia błędu lub odpowiedzi spoza zakresu serwer przyjmuje standardową odpowiedź.

| ID | Od wersji | Zakres | Funkcja | Wyłączność |
| --- | --- | --- | --- | --- |
| 7 | 1.0 | region | `providers` | nie |

| Operacja | ID | Działanie | Dane wejściowe | Dane wyjściowe |
| --- | --- | --- | --- | --- |
| `neighbor_changed` | 0 | Zmiana sąsiedniego bloku odpowiada standardowemu wywołaniu `neighborChanged` przy każdej aktualizacji sąsiada. Akcja `set` ustawia blok tak jak `setBlock` z flagami o wartości 3. W przypadku niestandardowego bloku kod szablonu, a po nim wywołanie zwrotne `neighbor`, wykonują się tylko dla odpowiedzi `vanilla`. Po `keep` lub `set` żaden z tych kroków się nie wykonuje. | ID operacji jako `u32` w formacie little-endian, a następnie `BlockNeighborCall`. | Odpowiedź typu `BlockRuleAnswer`. Standardowa wartość to `vanilla`. Nieznana akcja lub `set` ze stanem nieznanym serwerowi oznacza odpowiedź spoza zakresu. |
| `random_tick` | 1 | Stan bloku obsługujący losowe ticki otrzymał taki tick. Samo zgłoszenie obsługi nie włącza ticków dla danego stanu. Akcja `set` ustawia blok z flagami o wartości 3. Kod szablonu niestandardowego bloku i jego wywołanie zwrotne `random_tick` wykonują się tylko dla odpowiedzi `vanilla`. Płyn nadal otrzymuje osobny losowy tick na podstawie stanu z chwili wylosowania bloku. | ID operacji jako `u32` w formacie little-endian, a następnie `BlockTickCall`. | Odpowiedź typu `BlockRuleAnswer`. Standardowa wartość to `vanilla`. Nieznana akcja lub `set` ze stanem nieznanym serwerowi oznacza odpowiedź spoza zakresu. |
| `redstone_power` | 2 | Moc słabego lub bezpośredniego sygnału emitowanego przez daną ścianę bloku. Zgłoszenie obsługi nie zmienia tego, czy blok jest źródłem sygnału ani tego, czy przewodzi sygnał redstone. Operacja nigdy nie jest wywoływana podczas generowania świata. | ID operacji jako `u32` w formacie little-endian, a następnie `BlockPowerCall`. | Jedna wartość `i32` w formacie little-endian z zakresu od 0 do 15. Standardowa implementacja odczytuje moc sygnału samego bloku bez ponownego uruchamiania łańcucha. |

## loot

Losowanie łupów z tabeli wskazanej w zgłoszeniu.

| ID | Od wersji | Zakres | Funkcja | Wyłączność |
| --- | --- | --- | --- | --- |
| 8 | 1.0 | region | `providers` | nie |

| Operacja | ID | Działanie | Dane wejściowe | Dane wyjściowe |
| --- | --- | --- | --- | --- |
| `roll` | 0 | Operacja jest wywoływana po standardowym losowaniu z tabeli. W razie niepowodzenia host używa stosów wylosowanych przez grę. | ID operacji, a następnie bezimienny tag złożony w binarnym formacie NBT z polami `table` (string), `seed` i `world` (long) oraz `luck` (float). Jeśli są dostępne przy danym losowaniu, dochodzą pola `origin`, `tool`, `state`, `damage_type` oraz byty z kontekstu łupów pod standardowymi nazwami z gry. | Bezimienna lista w binarnym formacie NBT zawierająca zapisane stosy przedmiotów. Pusta lista oznacza, że nic nie wypadnie. |

## recipes

Dopasowywanie receptur i ich wyniki. Można przejąć `minecraft:crafting`, `minecraft:smithing`, `minecraft:smelting`, `minecraft:blasting`, `minecraft:smoking` lub `minecraft:campfire_cooking`.

| ID | Od wersji | Zakres | Funkcja | Wyłączność |
| --- | --- | --- | --- | --- |
| 9 | 1.0 | region | `providers` | nie |

| Operacja | ID | Działanie | Dane wejściowe | Dane wyjściowe |
| --- | --- | --- | --- | --- |
| `match` | 0 | Wywoływane po tym, jak vanilla wyszuka recepturę. Odpowiedź obowiązuje w danym świecie do zmiany receptur lub przejęć, ale piec i ognisko pytają ponownie po 20 tickach. W razie błędu host używa receptury dopasowanej przez vanillę, a receptura z `calcite:by_claim` nie pasuje. | ID operacji w porządku little-endian, a następnie binarny tag złożony NBT bez nazwy: `type` (tekst), `world`, czyli ID świata, w którym to się dzieje (tekst), oraz `inputs`, lista z zapisanym stosem przedmiotów dla każdego miejsca, zawsze w liczbie 1, albo pustym tagiem złożonym dla pustego miejsca. Przy wytwarzaniu jest to siatka bez pustych brzegów, a także `width` i `height` (liczby całkowite) oraz `crafter` (bajt, 1, jeśli pyta crafter). Przy kowalstwie są to szablon, przedmiot bazowy i dodatek. Przy pieczeniu jest to jeden przedmiot. | Brak danych, jeśli żadna receptura nie pasuje, w przeciwnym razie binarny tag złożony NBT bez nazwy: `recipe`, czyli ID receptury tego typu (tekst), opcjonalnie `result`, czyli powstający stos przedmiotów, a przy wytwarzaniu opcjonalnie `remaining`, lista tego, co zostaje w każdym miejscu, z pustym tagiem złożonym, gdy nie zostaje nic. Bez `result` obowiązuje to, co receptura sama tworzy z tych przedmiotów, a bez `remaining` każdy przedmiot zostawia to samo co w vanilli. |

## trades

Oferty osadników i wędrownych handlarzy.

| ID | Od wersji | Zakres | Funkcja | Wyłączność |
| --- | --- | --- | --- | --- |
| 10 | 1.0 | region | `providers` | nie |

| Operacja | ID | Działanie | Dane wejściowe | Dane wyjściowe |
| --- | --- | --- | --- | --- |
| `offers` | 0 | Generuje zestaw ofert, gdy handlarz potrzebuje nowych. W razie niepowodzenia host korzysta ze standardowego mechanizmu gry. | ID operacji, a następnie bezimienny tag złożony w binarnym formacie NBT z polami `trader` i `profession` typu string oraz `level` typu int. | Bezimienna lista zapisanych ofert w binarnym formacie NBT. Pusta lista oznacza pominięcie zestawu. Opcjonalny bajt `calcite:keep_special_price` równy 1 zachowuje `specialPrice`, gdy osadnik oblicza cenę dla klienta. Popyt nadal ma znaczenie. |

## auth

Tylko jedna wtyczka z uprawnieniami `providers` i `auth` może zgłosić obsługę tego dostawcy w trybie zastępowania (replace). Pusty cel lub `*` obejmuje wyłącznie bezpośrednie logowania w trybie offline. Aby obsługiwać tożsamości lokalne, zgłoś `local:identity`. Serwer musi działać w trybie online bez przekazywania danych przez Velocity, ufać wtyczce i wskazywać ją w ustawieniu `local-identity-provider`. W trybie online zwykłe logowania klientów Java nadal uwierzytelnia Mojang. Obowiązują standardowe warunki przyjęcia gracza na serwer.

| ID | Od wersji | Zakres | Funkcja | Wyłączność |
| --- | --- | --- | --- | --- |
| 11 | 1.0 | net | `providers` | tak |

| Operacja | ID | Działanie | Dane wejściowe | Dane wyjściowe |
| --- | --- | --- | --- | --- |
| `login` | 0 | Bezpośrednie logowanie w trybie offline lub żądanie użycia tożsamości lokalnej. W drugim przypadku nazwa musi zaczynać się od kropki, a połączenie musi pochodzić z adresu `127.0.0.1` lub jego odpowiednika w formacie IPv4-mapped. | ID operacji jako u32 w formacie little-endian, a następnie bezimienny tag złożony NBT z polami `connection` i `token` (long) oraz `name` i `address` (string). Żądanie lokalne zawiera dodatkowo `bridge` (byte o wartości 1), `bridge_id` (UUID z komunikatu hello jako string) i `peer_port` (źródłowy port TCP jako int). | Podejmij decyzję za pomocą `auth_complete` w tym wywołaniu albo zwróć 1 i dokończ logowanie później w globalnym wywołaniu zwrotnym, używając tokenu. Zakończenie wywołania bez żadnej z tych czynności oznacza odmowę logowania. W przypadku tożsamości lokalnej jednorazowo porównaj nazwę, ID żądania i port z danymi aktywnej sesji. Zwróć tę samą nazwę i stały UUID, w którym starsze 64 bity są wyzerowane, a młodsza połowa zawiera niezerowy 64-bitowy ID konta. |

## permissions

Obsługa sprawdzania uprawnień. Wyniki są przechowywane w pamięci podręcznej osobno dla każdego regionu przez czas trwania ticka.

| ID | Od wersji | Zakres | Funkcja | Wyłączność |
| --- | --- | --- | --- | --- |
| 12 | 1.0 | region | `providers` | tak |

| Operacja | ID | Działanie | Dane wejściowe | Dane wyjściowe |
| --- | --- | --- | --- | --- |
| `check` | 0 | Zwraca wynik sprawdzenia uprawnienia. | ID operacji, uchwyt gracza jako `u64` w formacie little-endian, a następnie nazwa węzła uprawnienia w UTF-8. | Jeden bajt (1 – przyznano uprawnienie, 0 – odmówiono, 2 – brak decyzji, więc obowiązuje domyślne ustawienie węzła). |

## view

Zmiana danych bloków i bytów wysyłanych do poszczególnych graczy. Pozwala tworzyć wirtualne światy i zmieniać wygląd bytów osobno dla każdego gracza.

| ID | Od wersji | Zakres | Funkcja | Wyłączność |
| --- | --- | --- | --- | --- |
| 13 | 1.0 | region | `providers` | nie |

| Operacja | ID | Działanie | Dane wejściowe | Dane wyjściowe |
| --- | --- | --- | --- | --- |
| `chunk` | 0 | Modyfikuje dane chunka przed wysłaniem ich graczowi. | ID operacji, uchwyt gracza jako `u64` w formacie little-endian, a następnie współrzędne X i Z chunka jako wartości `i32` w formacie little-endian. | Brak danych lub rekordy `ChunkSection` do wysłania zamiast rzeczywistych sekcji. Rekordy poprzedza współrzędna Y najniższej sekcji jako `i32` w formacie little-endian. |
| `entity` | 1 | Określa, jak gracz widzi dany byt. | ID operacji, uchwyt gracza, a następnie uchwyt bytu. Oba uchwyty mają typ `u64` i format little-endian. | Jeden bajt (0 – pokaż, 1 – ukryj), a następnie opcjonalny uchwyt typu bytu, pod którego postacią ma się pojawić dany byt. |

## fluid_rules

Zaplanowane rozlewanie się wody i lawy. Zgłoś obsługę `minecraft:water` lub `minecraft:lava`. Warstwy opakowujące działają w kolejności malejącego priorytetu, a przy równym priorytecie w kolejności wczytania. Po nich działają wybrana implementacja zastępcza i implementacja standardowa. Wywołania pozwalają wyłącznie na odczyt. W razie awarii lub nieprawidłowej odpowiedzi obowiązują standardowe zasady gry.

| ID | Od wersji | Zakres | Funkcja | Wyłączność |
| --- | --- | --- | --- | --- |
| 14 | 1.0 | region | `providers` | nie |

| Operacja | ID | Działanie | Dane wejściowe | Dane wyjściowe |
| --- | --- | --- | --- | --- |
| `scheduled_tick` | 0 | Operacja wykonuje się po sprawdzeniu bieżącego stanu płynu, przed jakąkolwiek zmianą lub losowaniem. | ID operacji jako `u32` w formacie little-endian, a następnie `FluidTickCall`. | Odpowiedź typu `FluidTickAnswer`. Standardowa implementacja zwraca akcję 0 bez wykonywania ticka w ramach wywołania. |
| `spread` | 1 | Operacja wykonuje się przed umieszczeniem płynu w wybranym miejscu. Pominięcie tego miejsca nie powoduje ponownego wyszukiwania spadku terenu. | ID operacji jako `u32` w formacie little-endian, a następnie `FluidSpreadCall`. | Wartość `u32` w formacie little-endian (0 – umieść płyn zgodnie ze standardowymi zasadami, 1 – pomiń to miejsce). |

## feature

Własny typ elementu generowanego w świecie zdefiniowany przez wtyczkę. Celem zgłoszenia jest ID tego typu, na przykład `create:layered_ore`. Nie można wskazać typu wbudowanego w grę. W plikach `worldgen/feature` paczek danych można wtedy podać ten typ w polu `type`. Takie elementy można umieszczać za pomocą `/place feature`, definicji rozmieszczenia elementów i biomów. Operacja działa w wątku umieszczającym element. Może działać w kilku wątkach jednocześnie i nigdy nie korzysta z instancji live wtyczki.

| ID | Od wersji | Zakres | Funkcja | Wyłączność |
| --- | --- | --- | --- | --- |
| 15 | 1.22 | worldgen | `feature_types` | tak |

| Operacja | ID | Działanie | Dane wejściowe | Dane wyjściowe |
| --- | --- | --- | --- | --- |
| `place` | 0 | Umieszcza jeden element świata (`Feature.place`). Do odczytu i zapisu świata używa funkcji `worldgen_height`, `worldgen_blocks_read` i `worldgen_blocks_write`, a do losowania `worldgen_random_next`. W razie niepowodzenia wywołanie przestaje umieszczać bloki. To, co już umieściło, pozostaje w świecie. | ID operacji, następnie współrzędne X, Y i Z punktu początkowego, najniższa współrzędna Y świata i jego wysokość. Wszystkie te wartości to 4-bajtowe liczby w formacie little-endian. Dalej znajduje się definicja elementu w formacie JSON z paczki danych, zakodowana w UTF-8. | Jeden bajt o wartości 1, jeśli udało się cokolwiek umieścić. W przeciwnym razie brak danych lub 0. |
