---
title: Typy
description: Wszystkie typy wyliczeniowe i układy rekordów w API wtyczek wraz z wartościami, polami i rozmiarami.
---

# Typy

Wygenerowano za pomocą tools/gen_plugin_abi.calx na podstawie plugins/api/v1/calcite_v1.toml. Nie edytuj.

## Typy wyliczeniowe {#enums}

Wartości typów wyliczeniowych są przekazywane przez ABI jako `u32`. W typie wyliczeniowym flag każdej wartości odpowiada bit w zbiorze.

### LogLevel

Poziom ważności wpisu w dzienniku.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `trace` | 0 | Szczegółowy ślad wykonania pomocny w ustaleniu przyczyny problemu. |
| `debug` | 1 | Szczegółowe informacje do debugowania. |
| `info` | 2 | Informacje o normalnym przebiegu pracy. |
| `warn` | 3 | Sprawa wymagająca uwagi operatora. |
| `error` | 4 | Operacja zakończyła się niepowodzeniem. |

### GameMode

Tryb gry gracza.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `survival` | 0 | Tryb przetrwania. |
| `creative` | 1 | Tryb kreatywny. |
| `adventure` | 2 | Tryb przygodowy. |
| `spectator` | 3 | Tryb obserwatora. |

### Registry

Rejestry, w których można wyszukać lub zarejestrować ID z przestrzenią nazw.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `block` | 0 | Bloki. |
| `item` | 1 | Przedmioty. |
| `entity_type` | 2 | Typy bytów. |
| `block_entity_type` | 3 | Typy bytów blokowych. |
| `fluid` | 4 | Płyny. |
| `biome` | 5 | Biomy. |
| `dimension_type` | 6 | Typy wymiarów. |
| `sound_event` | 7 | Zdarzenia dźwiękowe. |
| `particle_type` | 8 | Typy cząsteczek. |
| `mob_effect` | 9 | Efekty statusu. |
| `enchantment` | 10 | Zaklęcia. |
| `data_component_type` | 11 | Typy komponentów danych wraz z kodekami protokołu sieciowego i NBT. |
| `menu` | 12 | Typy menu (ekranów). |
| `recipe_type` | 13 | Typy receptur. |
| `recipe_serializer` | 14 | Serializatory receptur. |
| `command_argument_type` | 15 | Typy argumentów poleceń. |
| `damage_type` | 16 | Typy obrażeń. |
| `potion` | 17 | Mikstury. |
| `attribute` | 18 | Atrybuty bytów. |
| `game_event` | 19 | Zdarzenia gry, np. wibracje wykrywane przez sculk. |
| `density_function` | 20 | Funkcje gęstości używane przy generowaniu świata. |
| `structure` | 21 | Struktury powstające podczas generowania świata. |
| `loot_table` | 22 | Tabele łupów. |
| `dimension` | 23 | Wymiary (definicje łączące typ wymiaru z generatorem). |
| `villager_profession` | 24 | Profesje osadników. |
| `map_decoration_type` | 25 | Wygląd znaczników umieszczanych na mapach przez `live_map_mark`. |

### Heightmap

Standardowe typy map wysokości w grze.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `world_surface_wg` | 0 | Najwyżej położony blok inny niż powietrze, ustalany podczas generowania świata. |
| `world_surface` | 1 | Najwyżej położony blok inny niż powietrze. |
| `ocean_floor_wg` | 2 | Najwyżej położony blok, który blokuje ruch, ustalany podczas generowania świata. |
| `ocean_floor` | 3 | Najwyżej położony blok, który blokuje ruch. |
| `motion_blocking` | 4 | Najwyżej położony blok, który blokuje ruch lub zawiera płyn. |
| `motion_blocking_no_leaves` | 5 | Tak jak `motion_blocking`, z pominięciem liści. |

### BlockMirror

Kierunek odbicia lustrzanego zaznaczonych bloków przed obrotem.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `none` | 0 | Pozostaw zaznaczenie bez zmian. |
| `left_right` | 1 | Odwróć oś Z, zamieniając miejscami północ i południe. |
| `front_back` | 2 | Odwróć oś X, zamieniając miejscami wschód i zachód. |
| `upside_down` | 4 | Odwróć oś Y, odwracając do góry nogami każdy blok, który może być tak ustawiony. |
| `upside_down_left_right` | 5 | Odwróć osie Y i Z, tak jak `upside_down` i `left_right` razem. |
| `upside_down_front_back` | 6 | Odwróć osie Y i X, tak jak `upside_down` i `front_back` razem. |

### BlockRotation

Obrót wokół osi Y widziany z góry.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `none` | 0 | Bez obrotu. |
| `clockwise_90` | 1 | Obróć o 90° zgodnie z ruchem wskazówek zegara, z północy na wschód. |
| `clockwise_180` | 2 | Obróć o 180°. |
| `counterclockwise_90` | 3 | Obróć o 90° przeciwnie do ruchu wskazówek zegara, z północy na zachód. |

### BlockUpdate

Sposób zastosowania zmiany bloku zgodny z flagami standardowej metody `setBlock`. Zwykle łączy się flagi `neighbors` i `clients`. Zbiór bitów.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `neighbors` | 1 | Zaktualizuj sąsiednie bloki. |
| `clients` | 2 | Wyślij zmianę do klientów. |
| `invisible` | 4 | Pomiń ponowne renderowanie bloku po stronie klientów. |
| `immediate` | 8 | Natychmiast wyrenderuj blok ponownie po stronie klientów. |
| `known_shape` | 16 | Pomiń aktualizację kształtów sąsiednich bloków. |
| `suppress_drops` | 32 | Pomiń wyrzucanie łupów z zastępowanego bloku. |
| `move_by_piston` | 64 | Tłok przesuwa blok. |
| `skip_shape_update_on_wire` | 128 | Pomiń aktualizację kształtu przewodów z czerwonego kamienia wokół bloku. |
| `skip_block_entity_sideeffects` | 256 | Usuwany byt blokowy nie wykonuje żadnych działań. W przypadku kontenera jego zawartość nie wypada. |
| `skip_on_place` | 512 | Pomiń wywołanie `onPlace` nowego bloku. |

### BlockPlaceFlag

Sposób postawienia lub usunięcia niestandardowego bloku zapisany w strukturze `BlockPlaceCall` w polu `moved`. Zbiór bitów.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `piston` | 1 | Tłok przesunął blok. |
| `skip_side_effects` | 2 | W przypadku `remove` blok usunięto z flagą `BlockUpdate` o nazwie `skip_block_entity_sideeffects`, tak jak robią to komendy `/setblock`, `/fill`, `/clone` i tłoki. Zawartość bytu blokowego nie wypada. |

### Priority

Kolejność wywoływania funkcji obsługi tego samego zdarzenia lub pakietu. W ramach jednego priorytetu najpierw uruchamiane są zależności, a następnie wtyczki według ID.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `early` | 0 | Na początku. Funkcja może zmienić wynik lub anulować operację. |
| `normal` | 1 | Domyślny priorytet. Funkcja może zmienić wynik lub anulować operację. |
| `late` | 2 | Po `normal`. Funkcja może zmienić wynik lub anulować operację. |
| `observe` | 3 | Na końcu. Funkcja widzi ostateczny wynik i nie może go zmienić. |

### CommandAnswer

Wartość zwracana po pomyślnym wywołaniu funkcji obsługującej komendę wtyczki.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `done` | 0 | Komenda została wykonana. To samo oznacza każda inna wartość większa lub równa zeru. |
| `unknown` | 1313820229 | Dla tego nadawcy taka komenda nie istnieje. Serwer wysyła mu standardową odpowiedź na nieznaną komendę. Wartość liczbową dobrano tak, by nie dało się jej zwrócić przypadkiem. |

### PermissionDefault

Kto ma dane uprawnienie, jeśli żaden dostawca uprawnień nie określi inaczej.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `everyone` | 0 | Każdy gracz. |
| `op_level_1` | 1 | Operatorzy na poziomie 1 lub wyższym. |
| `op_level_2` | 2 | Operatorzy na poziomie 2 lub wyższym. |
| `op_level_3` | 3 | Operatorzy na poziomie 3 lub wyższym. |
| `op_level_4` | 4 | Operatorzy na poziomie 4. |
| `nobody` | 5 | Nikt, dopóki uprawnienie nie zostanie nadane. |
| `not_op` | 6 | Każdy gracz, który nie jest operatorem. |

### DataOwner

Obiekt, do którego należy przechowywany rekord i wraz z którym jest przenoszony (D36).

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `global` | 0 | Globalna instancja wtyczki. Klucz ma wartość 0. |
| `player` | 1 | Gracz wskazany przez uchwyt gracza. Do zapisu służy UUID. |
| `entity` | 2 | Byt wskazany przez uchwyt bytu. Do zapisu służy UUID. Byt gracza jest utożsamiany z graczem. Zapisane rekordy bytu są usuwane, gdy byt ginie, znika w naturalny sposób lub zostaje usunięty z gry. Pozostają zachowane, gdy byt jest jedynie usuwany z pamięci. |
| `chunk` | 3 | Chunk wskazany przez uchwyt chunku. Rekord jest przenoszony wraz z chunkiem przy podziale i scalaniu regionów. |
| `world` | 4 | Świat wskazany przez uchwyt świata. |

### Lifetime

Okres przechowywania rekordu.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `saved` | 0 | Rekord jest zapisywany obok danych świata przy automatycznym zapisie i wyłączaniu serwera, a także w dzienniku ratunkowym. |
| `session` | 1 | Rekord pozostaje w pamięci do chwili, gdy powiązany z nim gracz opuści grę, byt zniknie lub zostanie usunięty z pamięci, chunk lub świat zostanie usunięty z pamięci albo serwer się zatrzyma. Rekord jest zachowywany podczas restartów na gorąco. |

### TaskOwner

Właściciel, za którym podąża zaplanowane zadanie. Zadanie wykonuje się w regionie, w którym w chwili uruchomienia znajduje się jego właściciel.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `global` | 0 | Instancja globalna. Klucz ma wartość 0. |
| `player` | 1 | Gracz. Po jego wylogowaniu zadanie jest usuwane. |
| `entity` | 2 | Byt. Gdy znika lub zostaje wyładowany, zadanie jest usuwane. Byt gracza jest traktowany jak sam gracz. |
| `chunk` | 3 | Chunk. Po jego wyładowaniu zadanie jest usuwane. Jeśli w wyznaczonym terminie chunk nie jest w pełni wczytany, serwer pomija bieżące wykonanie zadania. |

### MessageTarget

Miejsce docelowe wiadomości. Na barierze host dostarcza wiadomości w kolejności rosnących ID nadawców, a wiadomości od tego samego nadawcy w kolejności wysłania (D50).

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `global` | 0 | Globalna instancja wtyczki. Klucz ma wartość 0. |
| `player` | 1 | Region, w którym znajduje się gracz. |
| `entity` | 2 | Region, w którym znajduje się byt. Jeśli w chwili dostarczenia byt już nie istnieje lub został wyładowany, wiadomość przepada. |
| `chunk` | 3 | Region, w którym znajduje się chunk. Jeśli w chwili dostarczenia chunk nie jest wczytany, wiadomość przepada, chyba że jej flagi nakazują wczytanie chunka. |

### ProviderMode

Sposób, w jaki dostawca przejmuje obsługę mechanizmu gry.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `wrap` | 0 | Może wykonać własny kod przed wywołaniem kolejnego dostawcy i po nim. Do jego wywołania służy `provider_call_next`. Funkcje opakowujące zagnieżdżają się w kolejności priorytetów. |
| `replace` | 1 | Całkowicie zastępuje mechanizm dla danego celu. Każdy cel może przejąć tylko jedna wtyczka. Serwer zapisuje konflikt w dzienniku i powiadamia operatorów na czacie. |

### WorldOpenState

Stan otwierania świata dynamicznego na ostatniej barierze ticka.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `pending` | 0 | Świat nie został jeszcze udostępniony. |
| `ready` | 1 | Świat został udostępniony i można z niego korzystać. |
| `failed` | 2 | Nie udało się otworzyć świata. |

### VirtualKind

Rodzaje obiektów istniejących wyłącznie w pakietach.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `fake_block` | 0 | Bloki wyświetlane w miejsce rzeczywistych. |
| `fake_entity` | 1 | Byt istniejący tylko w pakietach, w tym byt wyświetlający. |
| `hologram` | 2 | Wiersze tekstu unoszące się w określonym miejscu. |
| `boss_bar` | 3 | Pasek bossa. |
| `scoreboard` | 4 | Panel boczny z konfigurowalnymi wynikami, cel na liście graczy lub pod nazwą gracza albo drużyna z regułami obowiązującymi u obserwatora. Tablica wyników świata pozostaje bez zmian. |
| `tab_list` | 5 | Sztuczny wpis na liście graczy pod klawiszem Tab, nagłówek i stopka tej listy lub zbiór graczy ukrytych na niej przed danym obserwatorem. |
| `dialog` | 6 | Okno dialogowe. |
| `camera` | 7 | Pozycja kamery, z której gracz widzi świat. |
| `world_border` | 8 | Granica świata widoczna tylko dla danego gracza. |

### FileOp

Rodzaj asynchronicznej operacji na plikach we własnym katalogu wtyczki.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `read` | 0 | Odczytuje cały plik. |
| `write` | 1 | Atomowo zastępuje plik. |
| `append` | 2 | Dopisuje dane na końcu pliku. |
| `delete` | 3 | Usuwa plik. |
| `list` | 4 | Zwraca nazwy pozycji w katalogu, po jednej w wierszu. |
| `entries` | 5 | Zwraca zawartość katalogu w kolejności nazw, po jednej pozycji w wierszu. Każdy wiersz zawiera rozdzielone spacjami wartości: rozmiar w bajtach (-1 dla katalogu), czas ostatniej modyfikacji w milisekundach od początku 1970 roku i nazwę. Dowiązania są pomijane. Dostępne od wersji 1.22. |

### PackSource

Źródło, z którego `resource_pack_publish` tworzy paczkę.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `file` | 0 | Gotowe archiwum ZIP z katalogu `plugins/<id>/files/`, udostępniane bez zmian. |
| `folder` | 1 | Katalog w `plugins/<id>/files/`, który Calcite pakuje do archiwum ZIP. Nazwy zaczynające się od kropki są pomijane. |
| `zip` | 2 | Bajty gotowego archiwum ZIP, udostępniane bez zmian. |
| `entries` | 3 | Pliki, które Calcite pakuje do archiwum ZIP. Bezimienny znacznik złożony NBT przypisuje każdej ścieżce w paczce, np. `assets/minecraft/lang/en_us.json`, zawartość pliku w postaci tablicy bajtów. |
| `bundle` | 4 | Gotowe archiwum ZIP z własnego katalogu `assets/` wtyczki, udostępniane bez zmian: z jej pliku `.calcite` albo z folderu wtyczki kompilowanej przez serwer. Serwer w wersji starszej niż 1.35 zwraca `bad_argument`. |

### SocketKind

Rodzaje gniazd asynchronicznych.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `tcp` | 0 | Połączenie TCP. |
| `udp` | 1 | Gniazdo UDP. |
| `websocket` | 2 | Połączenie WebSocket. |

### ProtocolState

Stany połączenia w protokole.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `handshake` | 0 | Uzgadnianie parametrów połączenia. |
| `status` | 1 | Zapytania o stan serwera. |
| `login` | 2 | Logowanie. |
| `configuration` | 3 | Konfiguracja. |
| `play` | 4 | Gra. |

### Direction

Kierunek przesyłania pakietu.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `serverbound` | 0 | Od klienta do serwera. |
| `clientbound` | 1 | Od serwera do klienta. |

### FrameDirection

Wartości kierunku zakodowane w `(target >> 8) & 0xFF` dla wywołań `CallKind.frame`.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `serverbound` | 0 | Od klienta do serwera. |
| `clientbound` | 1 | Od serwera do klienta. |
| `closed` | 2 | Połączenie zostało zamknięte. W tym wywołaniu dozwolony jest tylko odczyt. Funkcje sieciowe zmieniające stan zwracają `wrong_phase`. |
| `accepted` | 3 | Logowanie zostało zaakceptowane. Wywołanie następuje przed konfiguracją lub rozpoczęciem oczekiwania na potwierdzenie. ID pakietu wynosi zero. Na wejściu wtyczka otrzymuje ustalony profil w postaci nienazwanego tagu NBT z polami `name`, `uuid` (IntArray) i opcjonalnym polem `properties`. Aby wysłać odpowiedź na logowanie, użyj `frame_emit` z kierunkiem `clientbound`. Dla kierunku `serverbound` funkcja `frame_emit` zwraca błąd, podobnie jak funkcje `packet_cancel`, `packet_replace`, `frame_replace`, `connection_protocol_set`, `registry_remap_fallback`, `async_http` i `async_sql`. We wszystkich tych przypadkach kod błędu to `wrong_phase`. |

### CallKind

Powód, dla którego host wywołuje funkcję `calcite_v1_on_call` wtyczki. Do odczytu ewentualnych danych wejściowych służy `invocation_input`.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `event` | 0 | Zdarzenie. Celem wywołania jest ID zdarzenia. Tylko gdy wtyczka subskrybuje to samo zdarzenie z różnymi priorytetami, górne 32 bity zawierają priorytet powiększony o jeden. Na wejściu wtyczka otrzymuje złożony tag NBT z polami zdarzenia. |
| `command` | 1 | Komenda. Celem wywołania jest uchwyt komendy, a danymi wejściowymi są jej argumenty w postaci złożonego tagu NBT. |
| `task` | 2 | Uruchomiono zadanie. Celem wywołania jest numer funkcji zwrotnej przekazany do `task_schedule`, a danymi wejściowymi są wartości przechwycone przez zadanie. |
| `message` | 3 | Nadeszła wiadomość. Celem wywołania jest jej kanał, a danymi wejściowymi jest jej treść. |
| `provider` | 4 | Operacja dostawcy. Celem wywołania jest uchwyt dostawcy, a w przypadku dostawcy `mob_ai` i operacji `goal` uchwyt zwrócony przez `goal_add`. Szczegóły operacji i format danych wejściowych określa opis danej operacji dostawcy. |
| `service` | 5 | Inna wtyczka wywołała wyeksportowaną usługę. Celem wywołania jest uchwyt usługi. Dane wejściowe zawierają kolejno indeks funkcji jako u32 w porządku little-endian, ID wtyczki wywołującej poprzedzone jednym bajtem określającym jego długość w bajtach, a następnie dane wejściowe przekazane przez tę wtyczkę. Przed podjęciem działania w imieniu wtyczki usługa sprawdza jej ID. |
| `async` | 6 | Operacja asynchroniczna dobiegła końca. Celem wywołania jest numer funkcji zwrotnej. Wynik odczytaj za pomocą `async_result`. |
| `packet` | 7 | Przechwycono pakiet. Celem wywołania jest uchwyt subskrypcji. Pakiet odczytaj za pomocą `packet_read`. |
| `config_task` | 8 | Krok zadania konfiguracyjnego. Celem wywołania jest uchwyt zadania. Na początku wtyczka otrzymuje listę kanałów klienta rozdzielonych znakiem NUL. Lista może być pusta. Po nadejściu odpowiedzi wtyczka otrzymuje nazwę kanału jako ciąg znaków w formacie protokołu, a po niej przesłane dane. |
| `reload` | 9 | Wtyczkę przeładowano w trakcie pracy serwera, gdy wywołanie `calcite_v1_on_load` nowej wersji powiodło się i ta wersja przejęła obsługę. Cel wywołania ma wartość 0. Na wejściu wtyczka otrzymuje oznaczenie poprzedniej wersji w kodowaniu UTF-8. |
| `rpc` | 10 | Klient serwera zarządzania wywołał metodę zarejestrowaną za pomocą `rpc_register`. Celem wywołania jest uchwyt metody. Na wejściu wtyczka otrzymuje zawartość pola `params` żądania jako tekst JSON lub pusty ciąg, jeśli pole nie występuje. Wynik ustawiany za pomocą `invocation_output` to tekst JSON. Brak wyniku daje odpowiedź `null`. Ujemny kod stanu oznacza błąd -32603 z tekstem wyjściowym o rozmiarze do 1 KiB w polu `data`. Podobnie jak niepowodzenie usługi, nie jest to traktowane jako awaria wtyczki. W przypadku paniki lub przerwania po wyczerpaniu budżetu odpowiedź zawiera ten sam błąd bez pola `data`. |
| `callback` | 11 | Wywołanie jednej z funkcji zwrotnych wymienionych w polu `callbacks` niestandardowego bloku, przedmiotu lub typu bytu. Wywołanie trafia do wtyczki, która zarejestrowała dany typ. Celem jest uchwyt wpisu tego typu w rejestrze. Na wejściu wtyczka otrzymuje bit funkcji zwrotnej z `BlockCallback`, `ItemCallback` lub `EntityCallback` jako u32 w porządku little-endian, a następnie dane w formacie określonym dla tej funkcji. Funkcja działa w wątku ticka, w regionie bloku lub bytu, w ramach budżetu czasu na tick. Funkcje `use`, `before_break`, `break` i `interact` są wywoływane w chwili działania gracza. Pod koniec tury bytu wykonywana jest funkcja `tick`, a po niej `physics`. Po zakończeniu łańcucha operacji walki wykonywana jest funkcja `hurt`. Funkcje bloku `neighbor`, `place`, `tick` i `random_tick` są wywoływane pod koniec kroku, w którym wystąpiły odpowiednie zdarzenia, w kolejności ich wystąpienia. Funkcja może odczytywać i ustawiać bloki w swoim regionie. Odpowiedź może być pusta. Dla `use`, `fall_on`, `before_break`, `interact`, `finish` i `release` można zwrócić jeden bajt. Wartość 1 oznacza, że wtyczka obsłużyła akcję i należy pominąć metodę szablonu. Dla `drops`, `pick`, `stacked_on` i `stacked_on_me` można zwrócić stosy, dla `hurt` jeden bajt (1 oznacza przyjęcie trafienia), a dla `physics` wektor `Vec3`. Dla `neighbor`, `tick`, `random_tick` i `place` można zwrócić opóźnienie jako u32 w porządku little-endian w zakresie od 1 do 72000 ticków. Jeśli blok na danej pozycji nadal ma ten sam stan, serwer zaplanuje tam tick z podanym opóźnieniem. Każda inna odpowiedź oznacza niepowodzenie wywołania i kończy jego przetwarzanie. |
| `dialog` | 12 | Pierwsza prawidłowa odpowiedź gracza w wirtualnym oknie dialogowym. Trafia wyłącznie do właściciela okna w ramach budżetu klienta. Celem wywołania jest uchwyt wirtualnego obiektu. Na wejściu wtyczka otrzymuje złożony tag NBT zawierający player (uchwyt gracza typu Long), button (indeks przycisku typu Int liczony od zera) i fields (złożony tag z wartościami pól okna według ich nazw). Dla pola tekstowego wartością jest niezaufany ciąg typu String, dla pola wyboru opcji wybrane ID typu String, dla pola zaznaczenia 0 lub 1 typu Byte, a dla suwaka liczba typu Float. Zwracana wartość to kod stanu. Funkcja nie zwraca pakietu. |
| `service_undo` | 13 | Cofnięto wywołanie usługi, dla którego włączono obsługę cofania. Powiadomienie trafia do wtyczki po zakończeniu najbardziej zewnętrznego wywołania, w zakresie cofniętego wywołania, z pierwotnym uchwytem usługi i danymi wejściowymi. |
| `frame` | 14 | Surowa ramka protokołu z połączenia, którego obsługę wtyczka przejęła za pomocą `connection_translate`, albo powiadomienie o zamknięciu tego połączenia lub zaakceptowaniu logowania. Wartość `target` zawiera stan protokołu (`target & 0xFF`), kierunek `FrameDirection` (`(target >> 8) & 0xFF`, gdzie 0 oznacza serverbound, 1 clientbound, 2 closed, a 3 accepted) i ID pakietu w transmisji (`target >> 16` lub 0 dla `closed` i `accepted`). Dane wejściowe odczytywane przez `packet_read` lub `invocation_input` to treść pakietu bez jego długości i ID. Dla `closed` są puste, a dla `accepted` zawierają ustalony profil w formacie NBT. Użyj `packet_cancel`, aby odrzucić pakiet, `packet_replace`, aby zastąpić jego treść z zachowaniem ID, `frame_replace`, aby zmienić zarówno ID, jak i treść, lub `frame_emit`, aby wysłać dodatkowe ramki w dowolnym kierunku (tylko `clientbound` w przypadku `accepted`). Przy `closed` dozwolony jest wyłącznie odczyt. Jeśli wywołanie `frame` zakończy się niepowodzeniem lub pułapką, Calcite dla bezpieczeństwa rozłącza klienta. |
| `live` | 15 | Wywołanie instancji live wtyczki. Celem jest wartość `LiveCall`, a format danych wejściowych określa opis danego wywołania. |

### LiveCall

Powody, dla których serwer wywołuje instancję live poza wywołaniami wspólnymi dla wszystkich wtyczek.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `start` | 1 | Światy są otwarte. Jest to pierwsze wywołanie instancji. Po awarii lub przeładowaniu następuje ponownie, przed wszystkimi innymi wywołaniami. Jeśli poprzednie wywołanie zakończyło się paniką, przekroczyło limit czasu lub wyczerpało pamięć, serwer zwalnia pamięć starej instancji i tworzy nową. Po zwróceniu ujemnego kodu stanu ta sama instancja zachowuje pamięć i zaczyna pracę od początku. Serwer ponownie wywołuje `chunk_load`, `entity_load` i `player_join` dla wszystkich obecnych chunków, bytów i graczy. Zmiany wprowadzone podczas nieudanego wywołania przez funkcje `live_*` pozostają w mocy. Serwer odrzuca zlecenia przekazane pozostałym funkcjom, w tym `data_write`. Brak danych wejściowych. |
| `stop` | 2 | Ostatnie wywołanie instancji, następujące po `save`. Serwer jest w trakcie wyłączania, tuż przed ostatnim zapisem, albo trwa przeładowywanie wtyczki. Jeśli po tym wywołaniu serwer odrzuci nową wersję wtyczki, poprzednia będzie nadal działać, a ta sama instancja ponownie otrzyma wywołanie `start`. Brak danych wejściowych. |
| `level_tick` | 3 | Zakończył się tick bytów blokowych danego świata. Na wejściu wtyczka otrzymuje uchwyt świata jako `u64` w porządku little-endian. |
| `tick_end` | 4 | Wszystkie światy zakończyły przetwarzanie ticka. Brak danych wejściowych. |
| `chunk_load` | 5 | W pełni wczytano chunk zawierający byty blokowe wtyczki. Na wejściu wtyczka otrzymuje uchwyt świata jako `u64`, współrzędne X i Z chunku jako `i32`, a następnie dla każdego z tych bytów współrzędne X, Y i Z jako `i32` i stan bloku jako `u32`. Wszystkie liczby są zapisane w porządku little-endian. |
| `save` | 6 | Serwer za chwilę zapisze wszystkie dane albo następnym wywołaniem będzie `stop`. Zapisz wprowadzone zmiany. Brak danych wejściowych. |
| `chunk_unload` | 7 | Chunk zawierający byty blokowe wtyczki nie jest już w pełni wczytany. Zapisz wprowadzone w nim zmiany. Dane wejściowe jak dla `chunk_load`. |
| `use_block` | 8 | Gracz używa dowolnego bloku, niezależnie od tego, co trzyma w ręce. Wywołanie następuje, zanim zareaguje blok lub trzymany przedmiot. Na wejściu wtyczka otrzymuje `BlockUseCall`. Zwróć jeden bajt o wartości 1, jeśli wtyczka obsłużyła akcję, lub 2, jeśli gracz ma użyć bloku mimo skradania się z przedmiotem w ręce. Zwykle użyłby wtedy tylko trzymanego przedmiotu. W pozostałych przypadkach zwróć 0. |
| `item_use_on` | 9 | Gracz używa jednego z przedmiotów wtyczki na bloku, który nie obsłużył tej akcji. Na wejściu wtyczka otrzymuje `BlockUseCall`. Zwróć bajt o wartości 1, jeśli wtyczka obsłużyła akcję, lub 0 w przeciwnym razie. |
| `item_use` | 10 | Gracz używa trzymanego przedmiotu w powietrzu. Na wejściu wtyczka otrzymuje `EntityInteractCall` bez wskazanego bytu. Zwróć bajt o wartości 1, jeśli wtyczka obsłużyła akcję, lub 0 w przeciwnym razie. |
| `use_entity` | 11 | Gracz wchodzi w interakcję z dowolnym bytem, niezależnie od tego, co trzyma w ręce. Wywołanie następuje, zanim byt zareaguje. Na wejściu wtyczka otrzymuje `EntityInteractCall`. Zwróć bajt o wartości 1, jeśli wtyczka obsłużyła akcję, lub 0 w przeciwnym razie. |
| `attack_block` | 12 | Gracz zaczyna niszczyć blok. Na wejściu wtyczka otrzymuje `BlockUseCall`. Zwróć bajt o wartości 1, jeśli wtyczka obsłużyła akcję i blok ma pozostać na miejscu, lub 0 w przeciwnym razie. |
| `attack_entity` | 13 | Gracz atakuje byt. Na wejściu wtyczka otrzymuje `EntityInteractCall`. Zwróć bajt o wartości 1, jeśli wtyczka obsłużyła akcję i byt nie ma otrzymać obrażeń, lub 0 w przeciwnym razie. |
| `menu_click` | 14 | Gracz kliknął w menu otwartym za pomocą `live_menu_open`. Na wejściu wtyczka otrzymuje `LiveMenuCall`. Wtyczka przenosi stosy i ponownie wysyła menu. |
| `menu_button` | 15 | Gracz nacisnął przycisk w menu otwartym za pomocą `live_menu_open`. Na wejściu wtyczka otrzymuje `LiveMenuCall`. |
| `menu_close` | 16 | Gracz zamknął menu otwarte za pomocą `live_menu_open`, opuścił grę, zginął lub otwarto mu inne menu w miejsce poprzedniego. Na wejściu wtyczka otrzymuje `LiveMenuCall`. Powiadomienie następuje po zakończeniu wywołania, które spowodowało zamknięcie menu. |
| `entity_load` | 17 | Byt jednego z typów wtyczki pojawił się w świecie jako nowy byt lub wraz ze swoim chunkiem albo był już w świecie podczas uruchamiania instancji. Wywołanie następuje też po zapisaniu danych obecnego w świecie bytu przez `/data` lub w inny sposób, z wyjątkiem własnych wywołań live wtyczki. Odczytaj wtedy ponownie dane przechowywane wraz z bytem. Na wejściu wtyczka otrzymuje `LiveEntityCall`, a następnie liczbę typu `u32` w porządku little-endian o wartości 1, jeśli byt był już w świecie i zapisano jego dane, lub 0 w przeciwnym razie. Jeśli byt utworzono przez wywołanie live, powiadomienie następuje po zakończeniu tego wywołania. |
| `entity_unload` | 18 | Byt jednego z typów wtyczki opuścił świat, ponieważ zapisano jego chunk, przeniesiono go do innego świata lub usunięto go na stałe. Na wejściu wtyczka otrzymuje `LiveEntityCall`, a następnie wartość 1 typu `u32` w porządku little-endian, jeśli byt usunięto na stałe, lub 0 w przeciwnym razie. Na tym etapie jest już za późno na zapisanie czegokolwiek wraz z bytem. Dane, które mają przetrwać, zapisuj za pomocą `live_entity_keep` na bieżąco przy każdej zmianie. |
| `living_drops` | 19 | Mob zginął, ale łupy jeszcze się nie pojawiły. Jeśli moba zabiło wywołanie live, powiadomienie następuje po zakończeniu tego wywołania. Zapytanie nie dotyczy graczy ani stojaków na zbroję. Na wejściu wtyczka otrzymuje `LiveEntityCall`, ID typu obrażeń poprzedzone jego długością jako `u32` w porządku little-endian, a następnie każdy stos zakodowany w ten sam sposób. Aby pozostawić łupy bez zmian, nie zwracaj nic. Aby je zastąpić, zwróć bajt o wartości 1, a po nim każdy nowy stos zakodowany w ten sam sposób. |
| `reload` | 20 | Ponownie wczytano paczki danych. Tagi, receptury i pozostałe dane mogły się zmienić. Brak danych wejściowych. |
| `player_join` | 21 | Gracz dołączył do gry i jest już w świecie albo był w nim w chwili uruchomienia instancji. Na wejściu wtyczka otrzymuje uchwyt gracza jako `u64` w porządku little-endian. |
| `player_leave` | 22 | Gracz za chwilę opuści grę. Jego dane nie zostały jeszcze zapisane, więc nadal można je odczytywać i zmieniać. Na wejściu wtyczka otrzymuje uchwyt gracza jako `u64` w porządku little-endian. |
| `payload` | 23 | Klient gracza wysłał niestandardowe dane kanałem, którego przestrzeń nazw to ID wtyczki, niezależnie od tego, czy kanał został zarejestrowany. Na wejściu wtyczka otrzymuje uchwyt gracza jako `u64` w porządku little-endian, nazwę kanału poprzedzoną jej długością jako `u32` w porządku little-endian, a następnie przesłane dane. |
| `block_entity_data` | 24 | Serwer zapisał dane NBT w jednym z bytów blokowych wtyczki. Dane mogą pochodzić z komend `/data`, `/setblock`, `/fill` i `/clone`, ze struktury lub z przedmiotu użytego do postawienia bloku. Wywołanie następuje również, gdy byt pojawił się w świecie bez wywołania `place` bloku, z danymi NBT lub bez nich. Tak działa opcja `strict` komend `/setblock`, `/fill`, `/clone` i `/place template`. Powiadomienie trafia do wtyczki pod koniec danego kroku, po wywołaniu `place` bloku, jeśli miało ono miejsce. Dane umieszczone przez strukturę, również w generowanym chunku, zawierają pole `calcite:placed` typu bajt o wartości 1, dopóki `live_block_entity_write` nie zapisze w ich miejsce innych danych. Zapisy samej wtyczki przez `live_block_entity_write` nie wywołują powiadomienia, a zapisy innej wtyczki wywołują je od wersji 1.173. Na wejściu wtyczka otrzymuje kolejno uchwyt świata jako `u64`, współrzędne X, Y i Z jako `i32` i stan bloku jako `u32` (wszystko w porządku little-endian), a następnie bieżącą zawartość bytu blokowego w formacie zwracanym przez `live_block_entity_read`. |
| `container_read` | 25 | Lej, wagonik z lejem, podajnik lub wytwarzacz próbuje włożyć stos do jednego z bloków wtyczki z polem `container` w definicji albo wyjąć z niego stos. Na wejściu wtyczka otrzymuje kolejno uchwyt świata jako `u64`, współrzędne X, Y i Z jako `i32`, stan bloku jako `u32` i stronę, z której następuje dostęp, jako `u32`. Wszystkie liczby są zapisane w porządku little-endian. Jeśli nie ma tam teraz kontenera, nie zwracaj nic. W przeciwnym razie zwróć bajt o wartości 1, a po nim dla każdego kolejnego slotu dostępnego z tej strony jego numer i długość stosu jako `u32` w porządku little-endian oraz sam stos. Wywołanie nadchodzi także wtedy, gdy instancja innej wtyczki używa bloku przez `live_container` i podobne funkcje, co wymaga pola `container_shared`. Jeśli nie podaje strony, strona ma wartość 6 i oznacza wszystkie sloty. |
| `container_may` | 26 | Czy do slotu zwróconego przez `container_read` można włożyć stos zgodnie z `canPlaceItem` i `canPlaceItemThroughFace` lub wyjąć go zgodnie z `canTakeItem` i `canTakeItemThroughFace`. Na wejściu wtyczka otrzymuje dane jak dla `container_read`, następnie numer slotu i wartość 1 przy wyjmowaniu lub 0 przy wkładaniu (obie liczby jako `u32` w porządku little-endian), a na końcu wkładany stos lub całą zawartość slotu przy wyjmowaniu. Zwróć bajt o wartości 1, jeśli operacja jest dozwolona, lub 0 w przeciwnym razie. Wtyczka obsługująca `container_fits` otrzymuje to zapytanie tylko przy wyjmowaniu stosu. |
| `container_set` | 27 | Slot zwrócony przez `container_read` zawiera teraz inny stos. Na wejściu wtyczka otrzymuje dane jak dla `container_read`, a następnie numer slotu jako `u32` w porządku little-endian i stos. |
| `chunk_watch` | 28 | Klient gracza za chwilę otrzyma chunk zawierający byty blokowe wtyczki. Zapisz ostatnie zmiany w tych bytach za pomocą `live_block_entity_write`, aby klient otrzymał aktualne dane. Na wejściu wtyczka otrzymuje uchwyt gracza jako `u64` w porządku little-endian, a następnie dane jak dla `chunk_load`. |
| `block_fit` | 29 | Komenda `/setblock` lub `/fill` za chwilę postawi jeden z bloków wtyczki, którego definicja zawiera funkcję zwrotną `shape`, albo blok taki właśnie postawiono w ramach struktury (`updateFromNeighbourShapes`). Na wejściu wtyczka otrzymuje kolejno uchwyt świata jako `u64`, współrzędne X, Y i Z jako `i32` i stan bloku jako `u32`, wszystko w porządku little-endian. Zwróć stan bloku dopasowany do sąsiednich bloków jako `u32` w porządku little-endian albo nie zwracaj nic, aby pozostawić stan bez zmian. Właściwości podane w komendzie zachowują swoje wartości. |
| `projectile_hit` | 30 | Pocisk trafił w dowolny blok. Wtyczka otrzymuje powiadomienie, jeśli co najmniej jeden z jej bloków ma funkcję zwrotną `projectile`. Wywołanie następuje pod koniec kroku, w którym doszło do trafienia. Rzucony przedmiot już wtedy zniknął, a skutki trafienia już wystąpiły, chyba że blok pochłonął pocisk zgodnie z polem `absorbs` swojej definicji. Na wejściu wtyczka otrzymuje kolejno uchwyty świata, pocisku i jego właściciela jako `u64` (ostatni uchwyt ma wartość 0, jeśli właściciel nie jest obecnym tu graczem), współrzędne X, Y i Z bloku jako `i32`, stan bloku i trafioną ścianę jako `u32`, punkt trafienia jako trzy wartości `f64`, typ pocisku poprzedzony jego długością jako `u32`, a na końcu stos odpowiadający rzuconemu przedmiotowi lub strzale, jeśli taki stos istnieje. Wszystkie liczby są zapisane w porządku little-endian. |
| `block_entity_read` | 31 | Serwer za chwilę odczyta jeden z bytów blokowych wtyczki. Odczyt może wynikać z komendy `/data`, `/clone`, `/loot` lub `/execute if` albo z tego, że gracz zapisuje strukturę za pomocą bloku struktur, wybiera blok wraz z danymi lub kopiuje go skrótem F3+I. Zapisz zmiany za pomocą `live_block_entity_write`. Od wersji 1.173 wywołanie następuje też przed `live_block_entity_read` innej wtyczki, czasem w środku ticku. Blok struktur, w którym zapis uruchamia sygnał czerwonego kamienia, odczytuje ostatnio zapisane dane. Dane wejściowe jak dla `block_fit`. Bez odpowiedzi. |
| `block_mined` | 32 | Gracz zniszczył blok. Wywołanie następuje tuż po tym, jak `mineBlock` zmniejszyło trwałość trzymanego przedmiotu, ale zanim cokolwiek wypadnie z bloku. Na wejściu wtyczka otrzymuje kolejno uchwyty gracza i świata jako `u64`, współrzędne X, Y i Z jako `i32`, poprzedni stan bloku jako `u32`, wartość 1 typu `u32`, jeśli wywołano `mineBlock`, lub 0 w trybie kreatywnym, a następnie stos, który gracz trzyma teraz w głównej ręce. Wszystkie liczby są zapisane w porządku little-endian. Bez odpowiedzi. |
| `entity_hit` | 33 | Żywy byt został trafiony w wyniku ataku gracza lub pchnięcia włócznią. Wywołanie następuje tuż przed metodą `hurtEnemy` broni, gdy obrażenia zostały już zadane, ale broń nie straciła jeszcze trwałości. Wskazana ręka to ta, w której znajduje się broń. Podczas wywołania nie można odczytywać ani zmieniać danych stojaka na zbroję. Na wejściu wtyczka otrzymuje `EntityInteractCall`. Bez odpowiedzi. |
| `entity_seen` | 40 | Gracz zaczyna widzieć byt, dla którego wtyczka zażądała powiadomienia przez `live_entity_spawn_data`. Na wejściu wtyczka otrzymuje `LiveEntityCall`, a następnie uchwyt gracza jako `u64` w porządku little-endian. Zwróć dodatkowe dane, które gracz ma otrzymać wraz z bytem, albo nie zwracaj nic, jeśli ma otrzymać tylko standardowe pakiety bytu. |
| `entity_dismount` | 41 | Pasażer zsiadł z bytu należącego do jednego z typów wtyczki. Mogło to nastąpić z inicjatywy pasażera, za sprawą wtyczki albo w wyniku usunięcia pasażera lub pojazdu. Na wejściu wtyczka otrzymuje `LiveEntityCall` dla pojazdu, uchwyt pasażera jako `u64` w porządku little-endian, a następnie wybraną przez serwer pozycję pasażera jako `Vec3`. Możesz nie zwracać nic lub zwrócić wektor `Vec3`, aby umieścić pasażera w innym miejscu. Dotyczy to również graczy. Serwer pomija odpowiedź, jeśli do tego czasu pojazd lub pasażer przestał istnieć. Jeśli zsiadanie wywołała funkcja live wtyczki, wtyczka może odebrać zdarzenie przez `live_event` przed końcem wywołania tej funkcji. W przeciwnym razie otrzyma powiadomienie po jego zakończeniu. |
| `entity_save` | 42 | Serwer za chwilę zapisze byt jednego z typów wtyczki wraz z chunkiem, światem lub graczem, który na nim jedzie, zapisze go w strukturze albo przeniesie do innego wymiaru. Wywołanie następuje też przed odczytem danych bytu przez `/data`, warunek `nbt=` w selektorze lub podobny mechanizm. Przy odczycie serwer wysyła to zapytanie najwyżej raz na tick. Wywołań live nie można zagnieżdżać, więc odczyty i operacje wykonywane w ramach takiego wywołania korzystają z ostatnio zachowanych danych. Na wejściu wtyczka otrzymuje `LiveEntityCall`. Zwróć dane, które mają być odtąd przechowywane wraz z bytem, w formacie przyjmowanym przez `live_entity_keep`, albo nie zwracaj nic, aby pozostawić je bez zmian. |
| `entity_tick` | 43 | Za chwilę rozpocznie się tick bytu typu wskazanego przez `live_entity_watch`, niezależnie od tego, czy byt jedzie na innym bycie. Na wejściu wtyczka otrzymuje `LiveEntityCall`. Bez odpowiedzi. |
| `item_come` | 44 | W świecie pojawił się byt reprezentujący jeden z przedmiotów wtyczki. Byt mógł zostać utworzony lub wczytany wraz z chunkiem. Wtyczka otrzymuje powiadomienie, jeśli zażądała go przez `live_entity_watch`. Żaden klient nie otrzymał jeszcze tego bytu, więc wtyczka może go usunąć za pomocą `live_entity_remove` i umieścić w jego miejscu własny byt. Na wejściu wtyczka otrzymuje `LiveEntityCall`. Bez odpowiedzi. |
| `craft` | 45 | Wynik wytwarzania według receptury obsługiwanej przez jeden z serializatorów `recipe_serializer` wtyczki z polem `crafting` w definicji. Wywołanie odpowiada metodom klasy `CustomRecipe` o nazwach `matches` i `assemble`. Dotyczy siatki stołu rzemieślniczego, gracza lub wytwarzacza i następuje przed sprawdzeniem dalszych receptur w kolejności ustalonej przez menedżera receptur. Na wejściu wtyczka otrzymuje szerokość i wysokość siatki jako `u32` w porządku little-endian po przycięciu siatki do zajętego obszaru jak w `CraftingInput`, a następnie ID receptury poprzedzone jego długością jako `u32` w porządku little-endian. Dalej w ten sam sposób zakodowane są stosy z kolejnych slotów, wiersz po wierszu, każdy z liczbą przedmiotów równą 1. Zwróć wynikowy stos albo nie zwracaj nic, jeśli receptura nie pasuje. Serwer zachowuje odpowiedź dla takiej samej zawartości siatki do ponownego wczytania receptur lub ponownego uruchomienia instancji, więc wynik nie może zależeć od innych czynników. |
| `map_mark_check` | 46 | Na mapie trzymanej w ręce ponownie narysowano obszar, w którym znajduje się jeden ze znaczników wtyczki (`checkBanners`). Wtyczka może zmienić znacznik za pomocą `live_map_mark` lub usunąć go za pomocą `live_map_unmark`, jeśli oznaczonego obiektu już nie ma. Wywołanie następuje krótko po narysowaniu kolumny bloków, w której umieszczono znacznik. Dotyczy tylko niezablokowanych map w wymiarach bez stropu. Na wejściu wtyczka otrzymuje kolejno uchwyt świata jako `u64`, ID mapy jako `i32`, klucz znacznika poprzedzony jego długością jako `u32`, a następnie dane znacznika. Wszystkie liczby są zapisane w porządku little-endian. Bez odpowiedzi. |
| `container_fits` | 60 | Odpowiednik `container_may` przy wkładaniu stosu, z jednym zapytaniem obejmującym wszystkie sloty. Wskaż, do których slotów zwróconych przez `container_read` można włożyć stos zgodnie z `canPlaceItem` i `canPlaceItemThroughFace`. Na wejściu wtyczka otrzymuje dane jak dla `container_read`, a następnie stos. Zwróć bajt o wartości 1, a po nim numery odpowiednich slotów jako `u32` w porządku little-endian, w dowolnej kolejności. Jeśli żaden slot nie pasuje, nie podawaj numerów. Pomiń sloty, w których obecnie nie ma miejsca na ten stos, bo i tak nic do nich nie trafi. Lej najpierw wysyła to zapytanie i odczytuje kontener tylko wtedy, gdy znajdzie się odpowiedni slot. Jeśli z danej strony blok nie udostępnia kontenera, zwróć sam bajt o wartości 1. Jeśli wtyczka nie zwróci nic lub zwróci 0, serwer będzie odtąd pytać o każdy slot osobno przez `container_may` aż do ponownego uruchomienia instancji. Dlatego obsługuj to zapytanie dla wszystkich kontenerów wtyczki albo dla żadnego. |
| `storage_read` | 61 | Instancja innej wtyczki odczytuje za pomocą `live_storage_read` magazyn zasobów bloku tej wtyczki, którego definicja ma `storage`. Dane wejściowe: uchwyt świata jako `u64`, X, Y i Z jako `i32`, stan bloku jako `u32`, strona jako `u32` (6, gdy jej nie podano) i rodzaj zasobu jako `u32` (`StorageKind`), wszystkie w formacie little-endian. Nie zwracaj niczego, jeśli blok nie ma po tej stronie magazynu tego rodzaju. W przeciwnym razie zwróć bajt 1, a potem każdy widok poprzedzony jego długością jako `u32`: długość wariantu jako `u32`, wariant oraz ilość i pojemność jako `i64`. Wariant jest pusty, gdy nie ma zasobu, a dla energii zawsze. W pozostałych przypadkach jest to identyfikator zasobu z czasu działania jako `u32`, a po nim, jeśli zasób ma komponenty, nienazwany binarny znacznik złożony NBT. |
| `storage_move` | 62 | Instancja innej wtyczki za pomocą `live_storage_move` wkłada zasób do bloku tej wtyczki, którego definicja ma `storage`, lub go z niego wyjmuje. Dane wejściowe jak w `storage_read`, a dalej największa ilość do przeniesienia jako `i64`, 1, aby wyjąć, lub 0, aby włożyć, jako `u32`, 1, aby tylko zasymulować, lub 0, aby przenieść, jako `u32`, oraz wariant. Wszystkie liczby są w formacie little-endian. Przenoszony jest tylko ten sam zasób z tymi samymi komponentami. Zwróć ilość, która została przeniesiona lub zostałaby przeniesiona, jako `i64`. Podczas symulacji niczego nie zmieniaj. Najpierw sprawdzaj, a zapisuj na końcu: gdy to wywołanie się nie powiedzie, wywołujący otrzyma `service_failed`, nawet jeśli zasób został już przeniesiony. Porównuj komponenty jako NBT, a nie bajt po bajcie, bo ich klucze mogą mieć dowolną kolejność. Bez komponentów nie ma znacznika złożonego, a pusty jest nieprawidłowy. Odpowiedz 0, gdy nic nie zostaje przeniesione: brak odpowiedzi na rzeczywiste przeniesienie jest uznawany za niepowodzenie. |
| `storage_slot_move` | 63 | Instancja innej wtyczki za pomocą `live_storage_slot_move` wkłada zasób do jednego slotu lub zbiornika bloku tej wtyczki, którego definicja ma `storage`, lub go z niego wyjmuje. Dane wejściowe jak w `storage_move`, ze slotem jako `u32` w formacie little-endian przed wariantem. Sloty są liczone od 0 w kolejności, w jakiej wtyczka podaje widoki w `storage_read` dla tej samej strony, więc podawaj też puste: slot musi zachować swój numer. Zwróć tylko bajt o wartości 0 i niczego nie przenoś, jeśli do magazynu nie można dotrzeć slot po slocie. W przeciwnym razie zwróć bajt o wartości 1 oraz ilość, która została przeniesiona lub zostałaby przeniesiona, jako `i64` w formacie little-endian: 0 dla slotu, którego nie ma. Reszta jest taka jak w `storage_move`. |
| `item_storage_read` | 64 | Instancja innej wtyczki za pomocą `live_item_storage_read` odczytuje, co zawiera przedmiot tej wtyczki, którego definicja ma `storage`. Dane wejściowe: rodzaj jako `u32` w formacie little-endian (`StorageKind`), a następnie stos z jednym przedmiotem, jak w wywołaniach live. Odpowiedz jak na `storage_read`: nic, gdy przedmiot nie zawiera niczego tego rodzaju, a w przeciwnym razie bajt o wartości 1 i widoki. |
| `item_storage_move` | 65 | Instancja innej wtyczki za pomocą `live_item_storage_move` pyta, czym stanie się przedmiot tej wtyczki, którego definicja ma `storage`, po włożeniu lub wyjęciu zasobu. Dane wejściowe: rodzaj jako `u32` (`StorageKind`), największa ilość jako `i64`, 1, aby wyjąć, lub 0, aby włożyć, jako `u32`, stos z jednym przedmiotem poprzedzony swoją długością jako `u32` oraz wariant jak w `storage_move`. Wszystkie liczby są w formacie little-endian. Nie odpowiadaj nic, gdy przedmiot nie zawiera niczego tego rodzaju. W przeciwnym razie zwróć bajt o wartości 1, przeniesioną ilość jako `i64` i stos w nowej postaci, z jednym przedmiotem lub pusty. Niczego więcej nie zmieniaj: wywołujący może odrzucić odpowiedź, a wtedy nic się nie stało. |

### LiveWatch

Rodzaje powiadomień, o które wtyczka może poprosić za pomocą `live_entity_watch`. Odpowiadające im bity można łączyć.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `come` | 1 | Wywołania `entity_load` i `entity_unload` dla obserwowanych bytów, tak jak dla własnych bytów wtyczki. |
| `tick` | 2 | Wywołanie `entity_tick` przed każdym tickiem obserwowanego bytu. |
| `items` | 4 | Tylko dla `minecraft:item`, bez łączenia z innymi bitami. Wywołanie `item_come` dla każdego bytu zawierającego jeden z przedmiotów wtyczki. |

### StorageKind

Zawartość magazynu na potrzeby `live_storage_read` i `live_storage_move` oraz wywołań `storage_read` i `storage_move` właściciela.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `item` | 1 | Przedmioty: wariant to identyfikator przedmiotu z czasu działania z opcjonalnymi komponentami, a ilości to liczba sztuk. |
| `fluid` | 2 | Płyny: wariant to identyfikator płynu z czasu działania z opcjonalnymi komponentami, a ilości podaje się w jednostkach droplet, 81000 na wiadro. |
| `energy` | 3 | Energia: warianty są puste, a ilości i pojemności to jednostki energii. |

### LiveUpdate

Odbiorcy powiadomienia wysyłanego przez `live_block_update`.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `neighbors` | 0 | `updateNeighborsAt`: sześć sąsiednich bloków. |
| `neighbors_except` | 1 | `updateNeighborsAtExceptFromFacing`: sąsiednie bloki z wyjątkiem bloku po stronie wskazanej przez `side`. |
| `comparators` | 2 | `updateNeighbourForOutputSignal`: komparatory odczytujące sygnał z bloku. |
| `one` | 3 | `neighborChanged` dla samego bloku. |
| `clients` | 4 | `sendBlockUpdated`: serwer ponownie wysyła klientom blok i jego byt. |
| `shapes` | 5 | `updateNeighbourShapes`: sąsiednie bloki dopasowują swoje kształty do stanu `source` w danym miejscu. |
| `indirect` | 6 | `updateIndirectNeighbourShapes`: dalsze bloki, na które wpływa stan `source` w danym miejscu, jak w przypadku pyłu czerwonego kamienia. |

### LiveSignal

Rodzaj sygnału czerwonego kamienia odczytywanego przez `live_signal`.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `best` | 0 | `getBestNeighborSignal`: najsilniejszy sygnał, jaki blok otrzymuje od sąsiednich bloków. |
| `from` | 1 | `getSignal`: sygnał, który blok na podanej pozycji przekazuje blokowi po stronie przeciwnej do wskazanej przez `side`. |
| `direct_from` | 2 | `getDirectSignal`: kierunek jak dla `from`. |
| `direct_to` | 3 | `getDirectSignalTo`: najsilniejszy bezpośredni sygnał, jaki blok otrzymuje od sąsiednich bloków. |
| `analog` | 4 | `getAnalogOutputSignal`: sygnał, który odczytuje z bloku komparator po stronie wskazanej przez `side`. |

### TranslateFlag

Opcje przekazywane do `connection_translate` przy przejmowaniu połączenia w celu tłumaczenia surowych ramek. Zbiór bitów.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `own_login` | 1 | Wtyczka przejmuje wymianę komunikatów logowania, zastępując mechanizm Calcite 26.4.1 oparty na X25519. Calcite przekazuje wszystkie przychodzące ramki logowania do wywołań `frame` i czeka na `connection_login_complete` lub `connection_disconnect`. |
| `connection_heap` | 2 | Tylko w natywnym SDK Calx. Wywołania obsługujące ramki korzystają z osobnej sterty dla każdego przejętego połączenia. Na całym serwerze może być aktywnych do 256 takich stert. Do przechowywania trwałego stanu użyj calcite.abi.connection_frame. Limit sterty wtyczki obowiązuje osobno dla każdego połączenia. Zamknięcie połączenia, awaria lub wyładowanie wtyczki zwalnia stertę. Inne środowiska wykonawcze zwracają unsupported. |
| `notify_accepted` | 4 | Wymaga `own_login`. Żąda jednej ramki `accepted` po wszystkich kontrolach dostępu i ewentualnym oczekiwaniu związanym z powtórnym logowaniem. W razie odmowy powiadomienie nie jest wysyłane. |
| `legacy_login` | 8 | Calcite uwierzytelnia klientów z wydań od 1.8 do 26.3, dla których wtyczka tłumaczy protokół. Używa przy tym mechanizmu wymiany kluczy właściwego dla protokołu klienta. Ta opcja wyklucza się z `own_login`. |
| `resume` | 16 | Po restarcie na gorąco wtyczka może wznowić obsługę połączenia w fazie gry, dzięki czemu gracz pozostaje połączony. Nowy proces ponownie przekazuje wtyczkom dane klienta z uzgadniania parametrów połączenia. Wtyczka, która przejmie połączenie z tą flagą, otrzyma kierowane do klienta ramki `play` usuwające paski bossów i czyszczące listę graczy pod klawiszem Tab, a następnie `start_configuration`, konfigurację i `login` jak dla nowego gracza. Funkcja `connection_state_read` zwróci jej dane ostatnio zapisane w poprzednim procesie przez wtyczkę o tym samym ID. Bez tej flagi gracz musi ponownie dołączyć do serwera. |

### EventFlag

Informacje o bieżącym zdarzeniu zwracane przez `event_flags`. Zbiór bitów.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `cancellable` | 1 | Funkcja obsługi może anulować zdarzenie. Jeśli ten bit nie jest ustawiony, `event_cancel` zwraca `denied`. Nadal nie można cofnąć sprzeciwu zgłoszonego w `player_break_check` lub `block_break_check`. |
| `writable` | 2 | Funkcja obsługi może zmienić co najmniej jedno pole zdarzenia. Funkcja `event_set_field` może jednak odrzucić zmianę innego pola, np. gdy w zdarzeniu `block_break` wtyczka próbuje zmienić pole `drops` po pojawieniu się części łupów w świecie. |
| `cancelled` | 4 | Zdarzenie jest obecnie anulowane, co wskazuje również `event_cancelled`. |

### ParticleFlag

Sposób wyświetlania cząsteczki przez `particle_show`. Zbiór bitów.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `force` | 1 | Działa jak `/particle` z opcją `force`. Wyświetla cząsteczki w odległości do 512 bloków, także graczom, którzy ograniczyli ich wyświetlanie. Bez tej flagi klient nie wyświetla cząsteczek oddalonych o więcej niż 32 bloki. |

### BlockCallback

Funkcje zwrotne niestandardowego bloku wymienione w polu `callbacks` jego definicji. Każdej odpowiada jeden bit wskazujący, którą standardową metodę bloku obsługuje wtyczka.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `neighbor` | 1 | `neighborChanged`: zmienił się sąsiedni blok. Wywołanie następuje po wykonaniu metody szablonu, o ile blok nadal jest w tym samym stanie. Na wejściu wtyczka otrzymuje `BlockNeighborCall`, a instancja live dodatkowo pozycję zmiany jako `BlockPos`. |
| `tick` | 2 | `tick`: wykonano tick zaplanowany na pozycji bloku. Wywołanie następuje po wykonaniu metody szablonu. Na wejściu wtyczka otrzymuje `BlockTickCall`. |
| `random_tick` | 4 | `randomTick`: blok otrzymał losowy tick. Stany tego bloku podlegają losowym tickom. Wywołanie następuje po wykonaniu metody szablonu. Na wejściu wtyczka otrzymuje `BlockTickCall`. |
| `use` | 8 | `useWithoutItem` i `useItemOn`: gracz użył bloku. Wywołanie następuje przed wykonaniem metody szablonu. Na wejściu wtyczka otrzymuje `BlockUseCall`. |
| `break` | 16 | `playerDestroy`: gracz zniszczył blok. Wywołanie następuje po wykonaniu metody szablonu. Na wejściu wtyczka otrzymuje `BlockBreakCall`. |
| `place` | 32 | `onPlace`: postawiono blok. Wywołanie następuje po wykonaniu metody szablonu. Na wejściu wtyczka otrzymuje `BlockPlaceCall`. |
| `remove` | 64 | Blok został zastąpiony innym blokiem. Na wejściu wtyczka otrzymuje `BlockPlaceCall`, gdzie `state` oznacza poprzedni stan bloku, a `old` stan obecny. Jeśli w polu `moved` ustawiono flagę `skip_side_effects`, zawartość bloku nie wypada. |
| `shape` | 128 | `updateShape`: sąsiedni blok zmienił kształt. Wywołanie następuje po wykonaniu metody szablonu. Na wejściu wtyczka otrzymuje `BlockNeighborCall`, gdzie `source` wskazuje sąsiedni blok, a `orientation` określa jego położenie względem tego bloku (0 dół, 1 góra, 2 północ, 3 południe, 4 zachód, 5 wschód). |
| `inside` | 256 | `entityInside`: podczas ruchu w obrębie ticka obszar kolizji bytu wszedł w przestrzeń bloku, niezależnie od jego kształtu. Wywołanie następuje raz w danym ticku dla każdego takiego bloku, po przetworzeniu ticka wszystkich bytów w danym świecie, a w przypadku gracza po jego własnym ticku. Na wejściu wtyczka otrzymuje `BlockEntityCall`. |
| `land` | 512 | Byt poruszył się i znajduje się na tym bloku według `getOnPosLegacy`. Wywołanie następuje przy każdym własnym ruchu bytu, gdy stoi on na bloku, niezależnie od tego, czy na niego spadł. Odbywa się po tych samych tickach co `inside`. Na wejściu wtyczka otrzymuje `BlockEntityCall`. |
| `step_on` | 1024 | `stepOn`: byt stoi na tym bloku w chwili, gdy gra w danym ticku przetwarza wpływ bloków na byt. Wywołanie następuje co tick, po tych samych tickach co `inside`. Na wejściu wtyczka otrzymuje `BlockEntityCall`. |
| `fall_on` | 2048 | `fallOn`: byt upadł na blok. Na wejściu wtyczka otrzymuje `BlockEntityCall`, gdzie `amount` określa wysokość upadku. Wywołanie następuje przed zadaniem obrażeń od upadku, a w przypadku bytów innych niż gracz po tych samych tickach co `inside`. Odpowiedź 1 zapobiega obrażeniom, a w przypadku wagonika chroni jego pasażerów. W przeciwnym razie o tym, jaką część wysokości upadku uwzględnić, decyduje pole `fall_damage` bloku lub typ bloku wskazany w `counts_as`. Odpowiedź nie ma wpływu na spadający blok ani na wybuchający wagonik z TNT. |
| `projectile` | 4096 | `onProjectileHit`: pocisk trafił w blok. Na wejściu wtyczka otrzymuje `BlockEntityCall`, gdzie `side` i `at` określają miejsce trafienia, a `by` wskazuje gracza, który wystrzelił pocisk. Sam pocisk może już nie istnieć. |
| `minecart` | 8192 | Po bloku będącym torem przejechał wagonik. Wywołanie następuje w każdym ticku, a przy włączonym `minecart_improvements` na pierwszym torze w danym ticku. Odbywa się po tych samych tickach co `inside`. Na wejściu wtyczka otrzymuje `BlockEntityCall`. |
| `neighbor_changed_entity` | 16384 | Zmieniła się wartość, którą komparator odczytuje z sąsiedniego bloku na północy, południu, zachodzie lub wschodzie, np. w wyniku zmiany zawartości kontenera. Na wejściu wtyczka otrzymuje `BlockNeighborCall`, gdzie `source` wskazuje sąsiedni blok, a instancja live dodatkowo jego pozycję jako `BlockPos`. |
| `before_break` | 32768 | `playerWillDestroy`: gracz niszczy blok. Blok i jego byt wciąż istnieją. Na wejściu wtyczka otrzymuje `BlockBreakCall`. Po zwróceniu 1 blok pozostaje w stanie, w jakim zostawiła go wtyczka, i nic z niego nie wypada, tak jak wtedy, gdy `removeBlock` niczego nie zmienia. |
| `drops` | 65536 | `getDrops`: przy włączonym `block_drops` wtyczka ustala, co za chwilę wypadnie z bloku, zastępując tabelę łupów. Na wejściu otrzymuje `BlockEntityCall`, gdzie `entity` wskazuje byt, który zniszczył blok, lub ma wartość 0, a `amount` podaje promień wybuchu, który zniszczył blok, lub ma wartość 0. Dalej znajduje się narzędzie w postaci stosu w formacie używanym przez funkcje live. Jeśli nie było narzędzia, dalszych danych nie ma. Gdy blok niszczy gracz, blok i jego byt wciąż istnieją. W pozostałych przypadkach wywołanie następuje pod koniec kroku, przed metodą `remove` bloku. Zwróć kolejno wszystkie stosy, które mają wypaść, poprzedzając każdy jego długością w postaci `u32` w porządku little-endian. Jeśli wywołanie się nie powiedzie, o łupach decyduje tabela łupów. Gdy wtyczka odbiera zdarzenie przez `live_event`, nie zwraca odpowiedzi i sama wyrzuca stosy. |
| `pick` | 131072 | `getCloneItemStack`: gracz wybiera blok. Na wejściu wtyczka otrzymuje `BlockEntityCall`, gdzie `entity` wskazuje gracza, a `amount` ma wartość 1, jeśli na stos mają też trafić dane bloku, lub 0 w przeciwnym razie. Zwróć stos poprzedzony jego długością w postaci `u32` w porządku little-endian albo nie zwracaj nic, jeśli nie ma stosu. Jeśli wywołanie się nie powiedzie, gra wybiera przedmiot wskazany w polu `picked` danego stanu, a w razie jego braku przedmiot odpowiadający blokowi. |
| `open` | 262144 | `DoorBlock.setOpen`: mob lub ładunek wiatru otwiera albo zamyka blok z polem `door` w definicji. Na wejściu wtyczka otrzymuje `BlockEntityCall`, gdzie `entity` wskazuje moba lub ma wartość 0, a `amount` wynosi 1 przy otwieraniu i 0 przy zamykaniu. Wtyczka ustawia stan bloku, odtwarza dźwięk i wywołuje zdarzenie gry. Bez tej funkcji zwrotnej zmienia się tylko pole `open`. |

### EntityCallback

Funkcje zwrotne niestandardowego typu bytu wymienione w polu `callbacks` jego definicji. Każdej odpowiada jeden bit.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `tick` | 1 | Tick bytu po wykonaniu metody szablonu. Na wejściu wtyczka otrzymuje `EntityTickCall`. |
| `physics` | 2 | Ruch i fizyka bytu. Na wejściu wtyczka otrzymuje `EntityPhysicsCall`. Wywołanie następuje po `tick`. Zwróć wektor `Vec3`, aby przesunąć byt z uwzględnieniem kolizji, albo nie zwracaj nic, aby pozostał w miejscu. |
| `collide` | 4 | Kolizja bytu z innymi bytami, w tym z jego pasażerami. Na wejściu wtyczka otrzymuje `EntityCollideCall`. Funkcja zgłasza jedynie nakładanie się obszarów kolizji, bez odpychania bytów. |
| `interact` | 8 | Interakcja gracza z bytem przed wykonaniem metody szablonu. Na wejściu wtyczka otrzymuje `EntityInteractCall`. |
| `hurt` | 16 | Obrażenia zadane bytowi. Na wejściu wtyczka otrzymuje `EntityHurtCall`. Wywołanie następuje po zakończeniu łańcucha operacji walki. Odpowiedź 1 oznacza przyjęcie trafienia, a 0 lub brak odpowiedzi powoduje jego zignorowanie. |

### ItemCallback

Funkcje zwrotne niestandardowego przedmiotu wymienione w polu `callbacks` jego definicji. Każdej odpowiada jeden bit. Funkcje są wywoływane w chwili działania gracza, a `dispense` pod koniec ticka dozownika. Wszystkie korzystają z budżetu czasu na tick.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `use_tick` | 1 | `onUseTick`: gracz używał przedmiotu przez kolejny tick. Wywołanie następuje przed odjęciem tego ticka od pozostałego czasu użycia. W przypadku przedmiotów do spożycia najpierw pojawiają się cząsteczki i odtwarzany jest dźwięk. Dla stosu z komponentem `minecraft:kinetic_weapon` funkcja nie jest wywoływana. Na wejściu wtyczka otrzymuje `ItemUseCall`. |
| `finish` | 2 | `finishUsingItem`: upłynęły wszystkie ticki potrzebne do użycia przedmiotu. Na wejściu wtyczka otrzymuje `ItemUseCall`. Zwróć 1, jeśli wtyczka obsłużyła użycie przedmiotu. W ręce gracza pozostanie wtedy to, co trzymał w niej po wywołaniu. W przeciwnym razie przedmiot zostanie zużyty zgodnie z komponentem `minecraft:consumable`. W obu przypadkach gra następnie stosuje czas odnowienia i komponent `minecraft:use_remainder`. |
| `release` | 4 | `releaseUsing`: gracz zwolnił przycisk przed zakończeniem używania przedmiotu, nadal trzymając ten sam przedmiot. Na wejściu wtyczka otrzymuje `ItemUseCall`. Zwróć 1, jeśli wtyczka wykonała akcję. Gra zastosuje wtedy czas odnowienia i komponent `minecraft:use_remainder`. |
| `stacked_on` | 8 | `overrideStackedOnOther`: gracz kliknął slot, trzymając ten przedmiot na kursorze. Na wejściu wtyczka otrzymuje `ItemClickCall`. Aby zachować standardowy efekt kliknięcia, nie zwracaj nic. Aby go zmienić, zwróć nową zawartość slotu, a następnie kursora. Każdy stos poprzedź jego długością jako `u32` w porządku little-endian. Jeśli slot nie dopuszcza takiej zmiany, gra jej nie wprowadza, a kliknięcie nie ma skutku. |
| `stacked_on_me` | 16 | `overrideOtherStackedOnMe`: gracz kliknął slot zawierający ten przedmiot. Kursor był pusty albo znajdował się na nim inny stos, który nie obsłużył kliknięcia. Dane wejściowe i odpowiedź mają taki sam format jak dla `stacked_on`. |
| `dispense` | 32 | `DispenseBehavior.execute`: dozownik wybrał ten przedmiot do wydania. Na wejściu wtyczka otrzymuje `ItemDispenseCall`. Zwróć 1, aby zużyć jeden przedmiot ze stosu i wywołać dźwięk oraz dym dozownika. W przeciwnym razie o wyniku decyduje komponent `minecraft:dispense_behavior` przedmiotu. |

### GoalSelector

Selektor celów moba, którego dotyczy zmiana celu.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `goals` | 0 | Cele sterujące zachowaniem moba (`goalSelector`). |
| `targets` | 1 | Cele służące do wyboru przeciwnika (`targetSelector`). |

### GoalPhase

Zapytanie, które selektor celów moba kieruje do celu wtyczki w ramach operacji dostawcy `mob_ai` o nazwie `goal`.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `can_use` | 0 | Czy można rozpocząć realizację celu (`canUse`). |
| `can_continue` | 1 | Czy można kontynuować realizację celu (`canContinueToUse`). |
| `start` | 2 | Rozpoczęcie realizacji celu (`start`). |
| `stop` | 3 | Zakończenie realizacji celu (`stop`). |
| `tick` | 4 | Realizacja celu w bieżącym ticku (`tick`). |

### MoveCause

Przyczyna ruchu gracza. Obecnie `player_move_block` zgłasza tylko `walk`.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `walk` | 0 | Samodzielny ruch gracza. |
| `teleport` | 1 | Teleportacja. |
| `vehicle` | 2 | Ruch pojazdu, którym podróżuje gracz. |
| `pushed` | 3 | Popchnięcie przez byt, tłok lub wodę. |

### TeleportRelative

Które składowe teleportacji są względne na początku zdarzenia. Zbiór bitów.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `x` | 1 | Przesuń względem bieżącej współrzędnej X gracza. |
| `y` | 2 | Przesuń względem bieżącej współrzędnej Y gracza. |
| `z` | 4 | Przesuń względem bieżącej współrzędnej Z gracza. |
| `yaw` | 8 | Obróć względem bieżącego kierunku patrzenia gracza w poziomie. |
| `pitch` | 16 | Obróć względem bieżącego kąta patrzenia gracza w pionie. |
| `velocity_x` | 32 | Zachowaj prędkość wzdłuż osi X. |
| `velocity_y` | 64 | Zachowaj prędkość wzdłuż osi Y. |
| `velocity_z` | 128 | Zachowaj prędkość wzdłuż osi Z. |
| `rotate_velocity` | 256 | Przed zachowaniem składowych prędkości obróć jej wektor zgodnie ze zmianą kierunku patrzenia w poziomie i w pionie. |

### TeleportCause

Przyczyna teleportacji gracza poza odrodzeniem.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `command` | 0 | Polecenie serwera. |
| `plugin` | 1 | Wywołanie przez wtyczkę funkcji teleportacji gracza. |
| `portal` | 2 | Przejście przez portal. |
| `ender_pearl` | 3 | Upadek perły Endu. |
| `chorus_fruit` | 4 | Zjedzenie owocu refrenusu. |

### Adoption

Sposób, w jaki serwer zachował sesję gracza podczas restartu na gorąco.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `kept` | 0 | Gracz pozostał w grze na tym samym połączeniu. |
| `reconfigured` | 1 | Gracz zachował połączenie i ponownie przeszedł konfigurację. |
| `transferred` | 2 | Gracz został przekierowany na inny serwer i wrócił przez nowe połączenie. |

### Hand

Ręka używana podczas interakcji.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `main` | 0 | Główna ręka. |
| `off` | 1 | Druga ręka. |

### ResourcePackAction

Informacja od klienta o stanie paczki zasobów.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `successfully_loaded` | 0 | Paczka została wczytana. |
| `declined` | 1 | Klient odmówił przyjęcia paczki. |
| `failed_download` | 2 | Nie udało się pobrać paczki. |
| `accepted` | 3 | Klient przyjął propozycję pobrania paczki. |
| `downloaded` | 4 | Pobieranie zakończyło się pomyślnie. |
| `invalid_url` | 5 | Adres URL był nieprawidłowy. |
| `failed_reload` | 6 | Nie udało się wczytać pobranej paczki. |
| `discarded` | 7 | Klient odrzucił paczkę. |

### VirtualInteractAction

Czynność, którą gracz próbował wykonać na wirtualnym bycie.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `attack` | 0 | Atak. |
| `interact` | 1 | Interakcja dowolną ręką. |

### Face

Ściana bloku.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `down` | 0 | -Y. |
| `up` | 1 | +Y. |
| `north` | 2 | -Z. |
| `south` | 3 | +Z. |
| `west` | 4 | -X. |
| `east` | 5 | +X. |

### LootAction

Żądanie wtyczki, która zarezerwowała pojemnik, gdy gracz go otwiera.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `none` | 0 | Odmów otwarcia lub wycofaj wcześniejsze żądanie. |
| `resume` | 1 | Wznów zapisany widok bez ponownego losowania łupów. |
| `roll` | 2 | Wylosuj łupy z tabeli dla tego gracza. |

### ClickAction

Działanie kliknięcia w ekwipunku zgodne ze standardowymi typami kliknięć w grze.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `pickup` | 0 | Podniesienie lub odłożenie przedmiotu. |
| `quick_move` | 1 | Kliknięcie z wciśniętym klawiszem Shift. |
| `swap` | 2 | Zamiana z zawartością slotu na pasku szybkiego dostępu lub z przedmiotem w drugiej ręce. |
| `clone` | 3 | Kopiowanie środkowym przyciskiem myszy w trybie kreatywnym. |
| `throw` | 4 | Wyrzucenie przedmiotu. |
| `quick_craft` | 5 | Przeciągnięcie kursora po slotach. |
| `pickup_all` | 6 | Zebranie przedmiotów dwukrotnym kliknięciem. |

### SpawnReason

Przyczyna pojawienia się bytu.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `natural` | 0 | Naturalne pojawienie się bytu, w tym patrole, fantomy, oblężenia, koty i wędrowni handlarze. |
| `spawner` | 1 | Spawner lub próbny spawner. |
| `spawn_egg` | 2 | Jajo przyzywające. |
| `breeding` | 3 | Rozmnażanie, wyklucie się lub powielenie się shulkera albo otuszka. |
| `command` | 4 | Polecenie. |
| `plugin` | 5 | Wtyczka. |
| `chunk_generation` | 6 | Generowanie chunka wraz ze strukturami. |
| `structure` | 7 | Struktura umieszczona w świecie, np. poleceniem `/place`. |
| `conversion` | 8 | Przemiana innego bytu, np. wyleczenie osadnika zombie. |
| `other` | 9 | Wszystko inne, np. upuszczony przedmiot, pocisk, spadający blok, zbudowany golem lub najazd. |

### OrbSource

Nagroda, która utworzyła kulę doświadczenia. W kolejnych wersjach mogą pojawić się inne.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `bottle` | 0 | Rozbiła się butelka z doświadczeniem. |
| `trade` | 1 | Kupiec przyznał nagrodę za wymianę. |
| `breeding` | 2 | Zwierzęta się rozmnożyły. |
| `fishing` | 3 | Gracz wyciągnął zdobycz na wędce. |

### WorldgenStage

Etapy generowania chunka, które dostawca generatora świata może zastąpić lub otoczyć własną logiką.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `structure_starts` | 0 | Rozmieszcza punkty początkowe struktur. |
| `biomes` | 1 | Wypełnia bufory biomów. |
| `terrain` | 2 | Wypełnia bufory stanów bloków danymi o podstawowym ukształtowaniu terenu. |
| `surface_and_carvers` | 3 | Stosuje połączone reguły kształtowania powierzchni i drąży jaskinie oraz wąwozy. Wartość 4 nie oznacza osobnego etapu. |
| `features` | 5 | Rozmieszcza elementy terenu i części struktur. |
| `initial_mobs` | 6 | Tworzy pierwsze moby w chunku. Funkcja opakowująca może zachować lub wyłączyć domyślne tworzenie mobów i dodać własne byty. Nie może sprawdzać ani modyfikować mobów tworzonych przez podstawową wersję gry. |
| `complete` | 9 | Tworzy niezależny chunk z powietrza, wraz z biomami i elementami terenu. Calcite oblicza mapy wysokości. Narzędzia pomijają początkowe pojawianie się mobów z gry podstawowej i porównują byty przekazane przez generator. Tylko w narzędziach generatora. |

### PathType

Klasyfikacja bloków przy wyznaczaniu ścieżki, zgodna z typem `PathType` i kolejnością jego wartości w podstawowej wersji gry. W nawiasach podano domyślną karę dla każdej wartości.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `blocked` | 0 | `BLOCKED`, blok, przez który mob nie może przejść (-1). |
| `open` | 1 | `OPEN`, powietrze lub blok, przez który mob może przejść (0). |
| `walkable` | 2 | `WALKABLE`, wolny blok nad solidnym podłożem, na którym mob może stanąć (0). |
| `walkable_door` | 3 | `WALKABLE_DOOR` (0). |
| `drop_down` | 4 | `DROP_DOWN`, klapa, liść lilii wodnej lub duży spadkoliść (0). |
| `powder_snow` | 5 | `POWDER_SNOW` (-1). |
| `on_top_of_powder_snow` | 6 | `ON_TOP_OF_POWDER_SNOW`, wolny blok nad sypkim śniegiem (0). |
| `fence` | 7 | `FENCE`, płot, murek lub zamknięta furtka (-1). |
| `lava` | 8 | `LAVA` (-1). |
| `water` | 9 | `WATER` (8). |
| `water_border` | 10 | `WATER_BORDER`, wolny blok obok wody (8). |
| `rail` | 11 | `RAIL` (0). |
| `unpassable_rail` | 12 | `UNPASSABLE_RAIL` (-1). |
| `fire_in_neighbor` | 13 | `FIRE_IN_NEIGHBOR`, wolny blok obok ognia lub lawy (8). |
| `fire` | 14 | `FIRE`, ogień, lawa, blok magmy, kocioł z lawą lub rozpalone ognisko (16). |
| `damaging_in_neighbor` | 15 | `DAMAGING_IN_NEIGHBOR`, wolny blok obok bloku zadającego obrażenia (8). |
| `damaging` | 16 | `DAMAGING`, kaktus lub krzew słodkich jagód (-1). |
| `door_open` | 17 | `DOOR_OPEN` (0). |
| `door_wood_closed` | 18 | `DOOR_WOOD_CLOSED`, zamknięte drzwi, które można otworzyć ręcznie (-1). |
| `door_iron_closed` | 19 | `DOOR_IRON_CLOSED`, zamknięte drzwi, których nie można otworzyć ręcznie (-1). |
| `breach` | 20 | `BREACH`, powietrze nad wodą, przez które może wyskoczyć delfin (4). |
| `leaves` | 21 | `LEAVES` (-1). |
| `sticky` | 22 | `STICKY`, blok miodu (8). |
| `avoid_in_air` | 23 | `AVOID_IN_AIR`, kakao (0). |
| `damage_cautious` | 24 | `DAMAGE_CAUTIOUS`, róża Withera lub spiczasty naciek (0). |
| `on_top_of_drop_down` | 25 | `ON_TOP_OF_DROP_DOWN`, wolny blok nad blokiem, z którego można spaść (0). |
| `big_mobs_close_to_danger` | 26 | `BIG_MOBS_CLOSE_TO_DANGER` (4). |

### HitCooldown

Sposób rozliczenia trafienia z uwzględnieniem okresu niewrażliwości ofiary na obrażenia. Jest to wynik operacji dostawcy `combat` o nazwie `invulnerability`.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `ignore` | 0 | Trafienie jest ignorowane i nie ma żadnych skutków. |
| `excess` | 1 | Ofiara otrzymuje tylko tę część obrażeń, która przekracza obrażenia od trafienia rozpoczynającego okres niewrażliwości. Nie ma odrzutu, animacji obrażeń ani nowego okresu niewrażliwości. |
| `full` | 2 | Ofiara otrzymuje pełne obrażenia wraz z odrzutem i animacją obrażeń. Rozpoczyna się nowy okres niewrażliwości. |

### KnockbackKind

Źródło odrzutu ofiary w operacji dostawcy `combat` o nazwie `knockback`.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `hurt` | 0 | Podstawowy odrzut przy otrzymaniu obrażeń, o sile 0.4, w kierunku od źródła obrażeń lub zgodnie z kierunkiem lotu pocisku. Taki sam odrzut wywołuje pchnięcie włócznią. |
| `attack` | 1 | Dodatkowy odrzut w walce wręcz wynikający z atrybutu `attack_knockback` atakującego, jego broni lub sprintu, a także odrzut przy uderzeniu rogami kozy lub szarży łodzika. |
| `sweep` | 2 | Odrzut każdego bytu trafionego atakiem zamaszystym. |
| `shield` | 3 | Odrzut gracza po uderzeniu częściowo zablokowanym tarczą. |
| `projectile` | 4 | Odrzut przy trafieniu strzałą lub trójzębem wynikający z właściwości broni. |
| `explosion` | 5 | Odrzut wywołany wybuchem. |

### BlockRuleAction

Działanie bloku zastępujące wykonanie jego własnego kodu, określone w polu `action` struktury `BlockRuleAnswer`.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `vanilla` | 0 | Wykonuje się własny kod bloku, tak jak wtedy, gdy żadna wtyczka nie przejęła jego obsługi. |
| `keep` | 1 | Żaden kod się nie wykonuje, a blok pozostaje bez zmian. |
| `set` | 2 | Blok przyjmuje stan podany w odpowiedzi i nic więcej się nie wykonuje. |

### VirtualMenuPhase

Co się stało ze śledzonym menu wirtualnym.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `opened` | 0 | Menu się otworzyło. |
| `click` | 1 | W bieżącym menu nastąpiło kliknięcie, którego nie anulowano. |
| `closed` | 2 | Widok został zamknięty i nie jest już ważny. |
| `rejected` | 3 | Nie udało się otworzyć wskazanego menu. |

### VisibilityProfile

Zakres widoczności dla danego gracza przy włączonym `hide-ores-raycast`, ustawiany przez `player_set_visibility_profile`. Profil może jedynie ograniczyć widoczność względem ustawień operatora. W kolejnych wersjach mogą pojawić się inne profile.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `ordinary` | 0 | Ustawienia operatora. |
| `strict_rays` | 1 | Promienie są prowadzone wyłącznie z bieżącego położenia oczu gracza, z pominięciem ich przewidywanego położenia. |

### WorldFlag

Właściwości świata zapisane w bitach pola `WorldState.flags`. Zbiór bitów.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `raining` | 1 | Pada deszcz zgodnie z wartością z `weather_change`. Gracze widzą, jak deszcz nasila się przez około pięć sekund. |
| `thundering` | 2 | Burza jest włączona zgodnie z wartością z `weather_change`. Gracze widzą ją tylko wtedy, gdy jednocześnie pada deszcz. |
| `has_weather` | 4 | W świecie występują zjawiska pogodowe. Bez tego bitu nigdy nie pada ani nie grzmi. |
| `has_clock` | 8 | Świat ma zegar, który wyznacza w nim czas. |
| `fixed_time` | 16 | Typ świata sprawia, że niebo wygląda zawsze tak samo, jak w Netherze i Endzie. Zegar w Endzie nadal działa. |
| `time_running` | 32 | Zegar działa, gdy nie jest wstrzymany i obowiązuje reguła gry `advance_time`. Polecenie `/tick freeze` nie wpływa na ten bit, choć zatrzymuje zegar. |
| `hardcore` | 64 | Świat serwera działa w trybie hardcore. |
| `pvp` | 128 | Gracze mogą zadawać sobie nawzajem obrażenia. |
| `spawning` | 256 | Moby pojawiają się samoistnie. |

### WorldStateField

Właściwość, której dotyczy zdarzenie `world_state_change`. Określa zawartość pól `before` i `after`. W kolejnych wersjach mogą pojawić się inne właściwości.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `time` | 0 | `WorldState.time` po zmianie innej niż naturalny upływ czasu. |
| `weather` | 1 | Bity `raining` i `thundering` typu `WorldFlag`. Wartość 0 oznacza pogodę bez opadów, 1 deszcz, 3 burzę, a 2 burzę bez deszczu, którą gracze widzą jako pogodę bez opadów. |
| `difficulty` | 2 | `WorldState.difficulty`. |
| `pvp` | 3 | Czy gracze mogą zadawać sobie nawzajem obrażenia (0 lub 1). |
| `spawning` | 4 | Czy moby pojawiają się samoistnie (0 lub 1). |
| `time_running` | 5 | Czy zegar działa (0 lub 1). Polecenie `/tick freeze` nie zmienia tej wartości. |

### StateCause

Przyczyna zmiany stanu świata lub reguły gry. W kolejnych wersjach mogą pojawić się inne przyczyny.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `command` | 0 | Polecenie, niezależnie od tego, kto je wykonał. |
| `sleep` | 1 | Gracze przespali noc. |
| `cycle` | 2 | Naturalny cykl pogody. |
| `plugin` | 3 | Wywołanie `world_set_*` przez wtyczkę. |
| `client` | 4 | Operator korzystający z menu gry. |
| `management` | 5 | Serwer zarządzania. |
| `test` | 6 | Środowisko testu gry. |

### BlockFlag

Cechy stanu bloku zapisane jako bity `BlockInfo.flags`. Sprawdzaj tylko potrzebne bity, ponieważ późniejsze wersje mogą ustawiać kolejne. Zbiór bitów.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `air` | 1 | Powietrze, powietrze jaskiniowe lub powietrze pustki. |
| `solid` | 2 | Blok stały według zasad gry, które opierają się głównie na wielkości kształtu kolizji. Płyta jest stała, a dywan nie. |
| `replaceable` | 4 | Blok postawiony w tym miejscu zajmuje jego miejsce, tak jak w przypadku niskiej trawy i wody. |
| `liquid` | 8 | Woda, lawa lub kolumna bąbelków. Zalany blok nie ma tej flagi, choć ma pole `fluid`. |
| `fluid_source` | 16 | Płyn w bloku jest źródłem. |
| `full_cube` | 32 | Wszystkie sześć ścian kształtu kolizji pokrywa się ze ścianami sześcianu jednostkowego. |
| `opaque` | 64 | Pełny sześcian, który zasłania to, co jest za nim, tak jak kamień, a inaczej niż szkło. |
| `conductor` | 128 | Blok przewodzi sygnał redstone. |
| `needs_tool` | 256 | Z bloku nic nie wypada, jeśli nie zostanie zniszczony odpowiednim narzędziem. |
| `lava_burns` | 512 | Pobliska lawa może podpalić blok. |
| `random_ticks` | 1024 | Blok otrzymuje losowe ticki, tak jak uprawy. |
| `collides` | 2048 | Coś może zderzyć się z blokiem, ponieważ jego kształt kolizji nie jest pusty. |
| `falls` | 4096 | Blok spada, gdy nic go nie podtrzymuje, tak jak piasek, kowadło, rusztowanie i wiszący spiczasty naciek. |
| `held_by_block_entity` | 8192 | Tylko byt blokowy nie pozwala tłokowi przesunąć bloku, więc `BlockInfo.push` ma wartość `blocked`, choć sam blok dałoby się przesunąć, jak w przypadku skrzyni. To, co przenosi bloki razem z danymi, może go zabrać, ale obsydianu ani bloku z `immoveable` już nie. |

### PushReaction

Reakcja bloku na tłok podana w `BlockInfo.push`.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `moves` | 0 | Tłok pcha i ciągnie blok. |
| `pushes` | 1 | Tłok pcha blok, ale nigdy go nie ciągnie, tak jak w przypadku glazurowanej terakoty. |
| `breaks` | 2 | Tłok niszczy blok. |
| `blocked` | 3 | Tłok nie może przesunąć bloku, tak jak w przypadku obsydianu, skały macierzystej, wysuniętego tłoka i większości bloków z bytem blokowym. |

### BlockShapeKind

Określa, który kształt bloku zwraca `block_shape`.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `collision` | 0 | Kształt, z którym zderzają się byty. Woda i lawa go nie mają. |
| `outline` | 1 | Kształt, na który wskazuje gracz, rysowany wokół bloku, na który patrzy. |

### SoundSource

Ustawienie głośności, któremu podlega dźwięk.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `master` | 0 | Głośność główna. |
| `music` | 1 | Muzyka. |
| `records` | 2 | Szafy grające i bloki dźwiękowe. |
| `weather` | 3 | Pogoda. |
| `blocks` | 4 | Bloki. |
| `hostile` | 5 | Wrogie moby. |
| `neutral` | 6 | Przyjazne moby. |
| `players` | 7 | Gracze. |
| `ambient` | 8 | Dźwięki otoczenia. |
| `voice` | 9 | Głos. |
| `ui` | 10 | Interfejs. |

### LiveClip

Kształt bloku uwzględniany przy sprawdzaniu przecięcia z linią (`ClipContext.Block`).

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `collider` | 0 | Kształt kolizyjny bloku. |
| `outline` | 1 | Obrys bloku. |
| `visual` | 2 | Widoczny kształt bloku. |
| `fall_damage` | 3 | Kształt kolizyjny bloku lub cały blok, jeśli zeruje on wysokość upadku. |

### LiveClipFluid

Płyny uwzględniane przy sprawdzaniu przecięcia z linią (`ClipContext.Fluid`).

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `none` | 0 | Żadne płyny. |
| `source` | 1 | Tylko źródła płynów. |
| `any` | 2 | Wszystkie płyny. |
| `water` | 3 | Woda. |

### LiveExplosion

Wpływ wybuchu na bloki (`Level.ExplosionInteraction`).

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `none` | 0 | Nie wpływa na bloki. |
| `block` | 1 | Niszczy bloki tak jak wybuch łóżka. |
| `mob` | 2 | Niszczy bloki, jeśli moby mogą je niszczyć. |
| `tnt` | 3 | Niszczy bloki tak jak wybuch TNT. |
| `trigger` | 4 | Aktywuje bloki tak jak ładunek wiatru. |

### LiveLight

Rodzaj światła odczytywanego przez `live_light`.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `sky` | 0 | Światło nieba bez nocnego przyciemnienia. |
| `block` | 1 | Światło emitowane przez bloki. |
| `both` | 2 | `getMaxLocalRawBrightness`: wyższy z dwóch poziomów światła po uwzględnieniu bieżącego przyciemnienia nieba. |

### LiveEntities

Byty zwracane przez `live_entities`. Zbiór bitów.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `players` | 1 | Gracze. |
| `items` | 2 | Byty przedmiotów. |
| `living` | 4 | Pozostałe żywe byty. |
| `own` | 8 | Byty typów zdefiniowanych przez wtyczkę. |
| `others` | 16 | Pozostałe byty. |

### LiveRemove

Sposób usuwania bytu przez `live_entity_remove`.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `discard` | 0 | Byt znika jak po wywołaniu `discard`. |
| `kill` | 1 | Byt ginie jak po wywołaniu `kill` i wypadają z niego łupy. |

### LivePlace

Sposób przemieszczania bytu przez `live_entity_place`.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `set` | 0 | `setPos` wraz z ustawieniem obrotu bytu. Klienci widzą ruch bytu do nowej pozycji. W przypadku gracza zmiana zachodzi tylko po stronie serwera. |
| `teleport` | 1 | `teleportTo`: klienci od razu widzą byt na nowej pozycji. |

### LiveMover

Źródło ruchu bytu (`MoverType`).

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `self` | 0 | Sam byt. |
| `player` | 1 | Gracz. |
| `piston` | 2 | Tłok. |
| `shulker_box` | 3 | Shulkerowa skrzynia. |
| `shulker` | 4 | Shulker. |

### LiveField

Pole liczbowe bytu. Flagi mają wartość 0 lub 1. Odległości podaje się w blokach.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `on_ground` | 0 | Czy byt znajduje się na ziemi. |
| `fall_distance` | 1 | Odległość, jaką byt pokonał podczas spadania, w blokach. |
| `fire_ticks` | 2 | Liczba ticków, przez które byt będzie płonął. |
| `no_gravity` | 3 | Czy na byt nie działa grawitacja. |
| `air` | 4 | Zapas powietrza bytu w tickach. |
| `invulnerable` | 5 | Czy byt jest niewrażliwy na obrażenia. |
| `silent` | 6 | Czy byt nie wydaje żadnych dźwięków. |
| `glowing` | 7 | Czy byt ma świetlisty obrys. |
| `invisible` | 8 | Czy byt jest niewidzialny. |
| `head_yaw` | 9 | Kąt obrotu głowy bytu wokół osi pionowej w stopniach. Własny byt wtyczki ma tę wartość od chwili jej pierwszego ustawienia. Serwer wysyła ją tak samo jak w przypadku żywych bytów. Wartość nie jest zapisywana. |
| `body_yaw` | 10 | Kąt obrotu ciała bytu wokół osi pionowej w stopniach. Serwer nie wysyła tej wartości, ponieważ klienci obliczają ją samodzielnie. W przypadku własnych bytów wtyczki pole nie ma wpływu na ich zachowanie. |
| `health` | 11 | Zdrowie bytu w połówkach serca. |
| `item_age` | 12 | Wiek bytu przedmiotu w tickach. |
| `pickup_delay` | 13 | Liczba ticków, przez które nie można podnieść przedmiotu reprezentowanego przez ten byt. |
| `portal_cooldown` | 14 | Liczba ticków, przez które byt nie może użyć portalu. |
| `exhaustion` | 15 | Wartość dodawana do poziomu wyczerpania gracza. Na każde 4 punkty wyczerpania gracz traci jeden punkt nasycenia lub jeden punkt na pasku głodu. |
| `no_physics` | 16 | Czy byt przenika przez bloki. |
| `sneaking` | 17 | Czy byt się skrada. |
| `fire_immune` | 18 | Czy byt przedmiotu, gracz lub własny byt wtyczki jest odporny na obrażenia od ognia. Ustawienie nie jest zapisywane dla graczy ani własnych bytów wtyczki. |
| `gliding` | 64 | Czy żywy byt szybuje, niezależnie od tego, czy ma założone elytry. Jeśli gracz nie może szybować, serwer przerwie lot w następnym ticku tego gracza. |
| `closed` | 65 | Czy na ten byt można wsiąść wyłącznie za pomocą `live_entity_ride` z opcją `force` lub komendy `/ride`. Własne byty wtyczki zawsze mają to ograniczenie. Ustawienie nie jest zapisywane. |
| `shaken` | 66 | Poziom uszkodzeń łódki lub wagonika. Pojazd trzęsie się jak po uderzeniu, a poziom uszkodzeń spada o 1 w każdym ticku. Pojazd rozpada się, gdy kolejne uderzenie zwiększy tę wartość powyżej 40. |
| `sitting` | 67 | Czy wilk, kot, papuga lub łodzik znajduje się w pozycji siedzącej. Od wersji 1.175 także to, czy siedzi lis lub panda. |
| `float_ticks` | 68 | Liczba ticków, przez które gracz unosi się w powietrzu sam lub wraz z pojazdem, którym steruje. Serwer wyrzuca gracza z gry, jeśli trwa to dłużej niż 80 ticków. Jeśli wtyczka utrzymuje gracza w powietrzu, ustawiaj tę wartość na 0 w każdym ticku. |
| `furnace_fuel` | 69 | Zapas paliwa wagonika z piecem w tickach. |
| `step_height` | 70 | Bazowa wartość atrybutu określającego wysokość stopnia, na który żywy byt może wejść bez skoku, w blokach. Ta wartość jest zapisywana. |
| `xxa` | 71 | Składowa własnego ruchu moba w lewo (`xxa`). Wartości poniżej 0 oznaczają ruch w prawo. Ustawienie obowiązuje, dopóki mob nie zdecyduje o kolejnym ruchu. |
| `zza` | 72 | Składowa własnego ruchu moba do przodu (`zza`). Wartości poniżej 0 oznaczają ruch do tyłu. Ustawienie obowiązuje, dopóki mob nie zdecyduje o kolejnym ruchu. |
| `no_action_time` | 73 | Liczba ticków bezczynności żywego bytu. Po przekroczeniu 100 ticków mob przestaje się swobodnie przechadzać. W przypadku pozostałych bytów wartość nie ma wpływu na zachowanie. |
| `breathes` | 74 | Sposób oddychania gracza. Wartość 0 oznacza standardowe zasady gry, 1 pozwala oddychać również pod wodą, tak jak przy efekcie oddychania pod wodą, a 2 uniemożliwia oddychanie w każdym miejscu, tak jak wtedy, gdy oczy gracza są pod wodą. Ustawienie nie jest zapisywane. |
| `unseen` | 75 | Czy moby widzą gracza tylko z odległości do 2 bloków (`getVisibilityPercent` zwraca 0), a te, które go ścigają lub są na niego rozgniewane, porzucają ten cel co 16 własnych ticków. Ustawienie nie jest zapisywane. |
| `box_width` | 76 | Szerokość obszaru kolizji gracza w blokach. Ustaw 0, aby ponownie używać domyślnej szerokości dla bieżącej pozy gracza. Ustawienie nie jest zapisywane. |
| `box_height` | 77 | Wysokość obszaru kolizji gracza w blokach. Ustaw 0, aby ponownie używać domyślnej wysokości dla bieżącej pozy gracza. Ustawienie nie jest zapisywane. |
| `box_eyes` | 78 | Wysokość oczu gracza nad stopami w blokach. Ustaw 0, aby ponownie używać domyślnej wysokości dla bieżącej pozy gracza. Ustawienie nie jest zapisywane. |
| `heavy` | 79 | Czy gracz pod wodą ma być traktowany tak, jakby nie był zanurzony (`isUnderWater`), dzięki czemu chodzi po dnie i nie zaczyna pływać. Nie wpływa to na oddychanie ani szybkość kopania. Ustawienie nie jest zapisywane. |
| `damage_cooldown` | 80 | Liczba ticków pozostałych w liczniku, który ogranicza obrażenia żywego bytu do nadwyżki ponad ostatnio otrzymane obrażenia (`damageCooldownTime`). Ograniczenie obowiązuje, dopóki wartość licznika przekracza 10. |
| `needs_sync` | 81 | Czy przy najbliższej aktualizacji bytu wysłać jego pozycję i ruch (`needsSync`), nawet jeśli zgodnie z harmonogramem nie trzeba jeszcze ich wysyłać. |
| `fishing_max_distance` | 82 | Jak daleko od wędkarza może być ten haczyk, w blokach, powyżej 0 i do 512. Początkowo 32. Nowy limit jest sprawdzany w następnym ticku lub przy zwijaniu żyłki. |
| `air_drag` | 83 | Tylko do odczytu. Część prędkości pionowej zachowywana w powietrzu, z uwzględnieniem bieżącego modyfikatora oporu u żywych bytów. |
| `default_gravity` | 84 | Tylko do odczytu. Przyspieszenie grawitacyjne w blokach na tick do kwadratu, także gdy grawitacja jest wyłączona. Obejmuje bieżące modyfikatory atrybutów i mniejszą wartość dla wagonika w wodzie. |
| `gravity` | 85 | Tylko do odczytu. Ta sama liczba albo 0, gdy grawitacja jest wyłączona. Nie obejmuje efektów takich jak powolne opadanie. |
| `interested` | 86 | Czy lis lub wilk przekrzywia głowę. Lis z włączoną SI i bez żywego celu przestaje w następnym ticku. |
| `crouching` | 87 | Czy lis się przyczaja. Z włączoną SI i bez żywego celu przestaje w następnym ticku. |
| `sleeping` | 88 | Czy lis śpi. Z włączoną SI budzi go woda, burza lub cel. |
| `pouncing` | 89 | Czy lis rzuca się na zdobycz. Zmienia to tylko jego pozę, a lis nie skacze. |
| `faceplanted` | 90 | Czy lis ma głowę wbitą w śnieg. Z włączoną SI wydostaje się po około 2 sekundach. |
| `defending` | 91 | Czy lis broni kogoś, komu ufa. Kończy się to, gdy straci cel. |
| `rolling` | 92 | Czy panda się turla. Trwa to 32 ticki, po czym się kończy. |
| `on_back` | 93 | Czy panda leży na plecach. |
| `sneezing` | 94 | Czy panda zaraz kichnie. Zapis 0 przerywa to i ustawia `sneeze_ticks` na 0. |
| `sneeze_ticks` | 95 | Od ilu ticków panda zbiera się do kichnięcia, od 0 do 20. Gdy `sneezing` jest włączone, kicha w ticku po 20. |
| `eating_ticks` | 96 | Od ilu ticków panda je, od 0 do 32767, albo 0, gdy nie je. Jeśli nie siedzi lub niczego nie trzyma, przestaje w następnym ticku. |
| `unhappy_ticks` | 97 | Przez ile jeszcze ticków panda będzie kręcić głową, od 0 do 32767. |
| `lying` | 98 | Czy kot leży. |
| `head_up` | 99 | Czy kot odpoczywa z uniesioną głową, jak tuż przed położeniem się na łóżku. |
| `rearing` | 100 | Czy koń, osioł, muł, nieumarły koń lub niedźwiedź polarny stoi na tylnych nogach. Koń stoi tak, dopóki nie zapiszesz 0, ktoś go nie dosiądzie albo sam nie stanie dęba. |
| `dashing` | 101 | Czy wielbłąd lub łodzik wykonuje zryw. Zapis 1 rozpoczyna czas oczekiwania na kolejny zryw, ale nie popycha zwierzęcia. |
| `dancing` | 102 | Czy otuszek lub piglin tańczy. Zapis 0 przerywa taniec. Po zapisie 1 piglin tańczy, dopóki go nie zatrzymasz. Aby zaczął otuszek, wskaż szafę grającą w `live_mob_spot_set`. |
| `playing_dead` | 103 | Czy aksolotl udaje martwego. Z włączoną SI zapis 1 działa przez 200 ticków, jak po otrzymaniu ciosu. |
| `shivering` | 104 | Czy magmołaz drży i jest spowolniony. Z włączoną SI w każdym ticku ponownie sprawdza, w czym stoi. |
| `resting` | 105 | Czy nietoperz wisi i odpoczywa. Z włączoną SI odlatuje, gdy nie ma nad sobą pełnego bloku. |
| `sniffer_state` | 106 | Co robi niuchacz: 0 nic, 1 zachwyca się, 2 wącha, 3 niucha, 4 szuka, 5 kopie, 6 wstaje. Przejście do 1, 2, 3 lub 6 słychać. Gdy kopie, po 120 tickach upuszcza nasiono. |
| `golem_state` | 107 | Co robi miedziany golem przy skrzyni: 0 nic, 1 wyjmuje przedmiot, 2 nie ma czego wyjąć, 3 wkłada przedmiot, 4 nie ma na niego miejsca. |
| `wet` | 108 | Tylko do odczytu. Czy wilk jest mokry, dopóki się nie otrzepie. |
| `max_temper` | 109 | Tylko do odczytu. Najwyższy temperament, jaki może mieć koń, wielbłąd lub lama tego rodzaju. Im bliżej tej wartości, tym łatwiej oswoić zwierzę. |
| `going_home` | 110 | Tylko do odczytu. Czy żółw wraca na swoją rodzimą plażę. |
| `laying_egg` | 111 | Tylko do odczytu. Czy żółw kopie, aby złożyć jaja. |
| `school_size` | 112 | Tylko do odczytu. Ile ryb liczy ławica prowadzona przez tego dorsza, łososia lub rybę tropikalną, razem z przewodnikiem, albo 1. |
| `max_school_size` | 113 | Tylko do odczytu. Ile ryb tego rodzaju może liczyć ławica. |
| `shearable` | 114 | Tylko do odczytu. Czy nożyce coś by teraz zdziałały w przypadku owcy, mooshrooma, bagniaka, śnieżnego golema, kostki siarki lub miedzianego golema. |
| `can_explode` | 115 | Tylko do odczytu. Czy kostka siarki ma w sobie blok, który wybucha, i nie jest jeszcze odpalona. |
| `aggressive` | 116 | Czy mob jest agresywny, jak podczas ataku: zombie podnosi ręce, a szkielet celuje. Z włączoną SI jego atak znów to zmienia. |
| `screaming` | 117 | Czy enderman ma otwartą paszczę i krzyczy zamiast wydawać zwykłe dźwięki. Z włączoną SI zmienia się to, gdy znajdzie lub straci cel. |
| `stared_at` | 118 | Czy enderman zauważył, że gracz się w niego wpatruje. Z włączoną SI kończy się to, gdy straci cel. |
| `charging` | 119 | Czy dręczyciel szarżuje, ghast zaraz strzeli albo piglin lub rozbójnik ładuje kuszę. Włączenie zmienia tylko wygląd moba i nie rozpoczyna ataku. |
| `spell` | 120 | Zaklęcie, które pokazuje przywoływacz lub iluzjoner: 0 żadne, 1 przywołanie dręczycieli, 2 szczęki, 3 zabarwienie owcy na czerwono, 4 zniknięcie, 5 oślepienie. Niczego to nie rzuca. Z włączoną SI koniec następnego zaklęcia ustawia 0. |
| `celebrating` | 121 | Czy wiedźma, illager lub dewastator świętuje, jak robią to najeźdźcy po upadku wioski. |
| `laser` | 122 | Czy laser strażnika jest włączony. Zapis 1 kieruje go na cel strażnika albo daje `conflict`, gdy celu nie ma. |
| `portals` | 123 | Czy wither może przechodzić przez portale. Nie może, dopóki tego nie włączysz, a ustawienie nie jest zapisywane. |
| `drinking_ticks` | 124 | Przez ile jeszcze ticków wiedźma pije miksturę, od 0 do 32767, albo 0, gdy nie pije. Zapis daje `conflict`, gdy wiedźma nie pije. |
| `laser_ticks` | 125 | Od ilu ticków strażnik atakuje, licząc od -10, a -10, gdy nie atakuje. Jego laser włącza się przy 0 i trafia przy 80, a u prastrażnika przy 60. Zapis daje `conflict`, gdy nie atakuje. |
| `dance_ticks` | 126 | Przez ile jeszcze ticków piglin tańczy. Zapis 0 przerywa taniec, a 2147483647 trwa, dopóki go nie zatrzymasz. |
| `ticks_outside_raid` | 127 | Licznik najeźdźcy do opuszczenia najazdu, od 0 do 32767. Najazd zwiększa go, gdy najeźdźca jest bezczynny poza wioską, i wypuszcza go przy 30. |
| `gone_in_peaceful` | 128 | Tylko do odczytu. Czy pokojowy poziom trudności usuwa moba tego rodzaju. |
| `moving` | 129 | Tylko do odczytu. Czy strażnik dokądś płynie. |
| `active` | 130 | Tylko do odczytu. Czy trzeszcz jest aktywny, czyli czy spojrzał na niego gracz w pobliżu. |
| `drinking` | 131 | Tylko do odczytu. Czy wiedźma pije miksturę, także w ostatnim ticku, gdy licznik wskazuje już zero. |

### LiveSlot

Miejsce, w którym byt przechowuje stos.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `main_hand` | 0 | Główna ręka. |
| `off_hand` | 1 | Druga ręka. |
| `feet` | 2 | Stopy. |
| `legs` | 3 | Nogi. |
| `chest` | 4 | Klatka piersiowa. |
| `head` | 5 | Głowa. |
| `body` | 6 | Ciało, np. miejsce na zbroję konia. |
| `saddle` | 7 | Siodło. |
| `item` | 8 | Upuszczony przedmiot, przedmiot na wyświetlaczu lub w ramce, stos podnoszony ze strzały lub trójzębu, stos małej lub dużej kuli ognia albo pierwsze pole `item` typu wtyczki. Przed 1.93 tylko upuszczony przedmiot i typ wtyczki: pozostałe dawały `bad_argument`. |

### LiveActKind

Działanie wykonywane przez `live_act`.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `use_item_on` | 0 | Używa bloku na wskazanej pozycji, a następnie przedmiotu ze stosu na tym bloku, tak jak przy kliknięciu prawym przyciskiem myszy. |
| `use_item` | 1 | Używa przedmiotu ze stosu w powietrzu. |
| `use_entity` | 2 | Wchodzi w interakcję z bytem, a następnie używa na nim przedmiotu ze stosu. |
| `attack_entity` | 3 | Uderza byt. |
| `hit_block` | 4 | Rozpoczyna niszczenie bloku jak przy kliknięciu lewym przyciskiem myszy, ale nie niszczy bloku. |
| `break_block` | 5 | Niszczy blok za pomocą przedmiotu ze stosu (`ServerPlayerGameMode.destroyBlock`). |
| `place_only` | 6 | Używa przedmiotu ze stosu na bloku bez wcześniejszego użycia samego bloku. |
| `use_block` | 7 | Używa bloku z przedmiotem ze stosu w ręce. Wywołuje `useItemOn`, a następnie `useWithoutItem` i na tym kończy, niezależnie od tego, czy gracz się skrada. |
| `eat` | 8 | Gracz wskazany przez `entity` natychmiast zjada lub wypija jeden przedmiot ze stosu (`finishUsingItem`). Akcja nie ma skutku, jeśli gracz nie może zjeść danego pożywienia lub stos nie zawiera jedzenia ani napoju. Odczytywane są tylko `entity` i rodzaj akcji. Pozostałości po spożyciu, które nie mieszczą się na stosie, trafiają do gracza. |

### LiveMenuInput

Akcja gracza w menu wtyczki (`ContainerInput`).

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `pickup` | 0 | Gracz kliknął slot. |
| `quick_move` | 1 | Gracz kliknął slot z wciśniętym klawiszem Shift. |
| `swap` | 2 | Gracz wskazał slot kursorem i nacisnął klawisz cyfry lub klawisz zamiany przedmiotów w rękach. |
| `clone` | 3 | Gracz kliknął slot środkowym przyciskiem myszy. |
| `throw` | 4 | Gracz wskazał slot kursorem i nacisnął klawisz wyrzucania przedmiotu. |
| `quick_craft` | 5 | Gracz przeciągnął kursor po slotach. |
| `pickup_all` | 6 | Gracz dwukrotnie kliknął slot. |

### DataFolderKind

Rodzaj obiektu wskazywanego przez ścieżkę w katalogu danych wtyczki.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `file` | 0 | Plik. |
| `folder` | 1 | Katalog. |

### SoundCategory

Suwak, którym klient reguluje głośność danego dźwięku.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `master` | 0 | Tylko głośność główna. |
| `music` | 1 | Muzyka. |
| `record` | 2 | Szafy grające i bloki dźwiękowe. |
| `weather` | 3 | Pogoda. |
| `block` | 4 | Bloki. |
| `hostile` | 5 | Wrogie stworzenia. |
| `neutral` | 6 | Przyjazne stworzenia. |
| `player` | 7 | Gracze. |
| `ambient` | 8 | Dźwięki otoczenia i środowiska. |
| `voice` | 9 | Głos i mowa. |
| `ui` | 10 | Interfejs. |

### ProjectilePhase

Co gracz zamierza zrobić z przedmiotem.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `load` | 0 | Załadować kuszę. |
| `launch` | 1 | Oddać salwę lub wystrzelić pojedynczy pocisk. |

### FishingHookState

Stan haczyka wędki.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `flying` | 0 | Haczyk jest w locie. |
| `hooked` | 1 | Haczyk zaczepił się o byt. |
| `bobbing` | 2 | Haczyk unosi się na wodzie. |

### LiveRaidStatus

Stan najazdu, w którym bierze udział najeźdźca.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `none` | 0 | Poza najazdem. |
| `ongoing` | 1 | Nadal trwa. |
| `victory` | 2 | Wygrali gracze. |
| `loss` | 3 | Wygrali najeźdźcy. |
| `stopped` | 4 | Przerwany. |

### QuitCause

Dlaczego gracz opuścił serwer.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `disconnected` | 0 | Druga strona zamknęła połączenie lub dokładna przyczyna jest nieznana. |
| `kicked` | 1 | Sesję zakończyło wyrzucenie gracza, blokada lub usunięcie z listy dozwolonych graczy. |
| `timed_out` | 2 | Upłynął czas oczekiwania na odczyt lub odpowiedź na pakiet podtrzymujący połączenie. |
| `fault` | 3 | Nie udało się odczytać, przetworzyć lub zakodować pakietu. |
| `server` | 4 | Serwer zakończył sesję z innego powodu, na przykład zbyt wielu wiadomości. |
| `transferred` | 5 | Brama zwolniła gracza, by mógł przejść na inny serwer. |
| `replaced` | 6 | To samo konto zalogowało się ponownie, tutaj lub na innym serwerze sieci. |
| `idle` | 7 | Gracz był nieaktywny dłużej, niż pozwala serwer. |

### FishingHookProgress

Zmiana podczas unoszenia się haczyka na wodzie. W kolejnych wersjach mogą pojawić się inne.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `lured` | 0 | Ryba zaczyna się zbliżać do haczyka. |
| `bite` | 1 | Ryba bierze. Gracz może ją wyciągnąć. |
| `missed` | 2 | Ryba uciekła, zanim gracz zwinął żyłkę. |

### HealSource

Co przywraca zdrowie w zdarzeniu `entity_heal`. W kolejnych wersjach mogą pojawić się inne.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `regeneration` | 0 | Efekt regeneracji przywraca zdrowie bytowi. |
| `passive` | 1 | Mob sam odzyskuje zdrowie. |
| `wither_spawn` | 2 | Wither odzyskuje zdrowie podczas pojawiania się. |
| `instant_effect` | 3 | Natychmiastowy efekt przywraca zdrowie. |
| `peaceful` | 4 | Gracz odzyskuje zdrowie dzięki pokojowemu poziomowi trudności. |
| `food` | 5 | Gracz odzyskuje zdrowie dzięki jedzeniu lub nasyceniu. |
| `interaction` | 6 | Gracz karmi lub naprawia moba. |
| `wither_skull` | 7 | Czaszka withera zabija byt i leczy tego, kto ją wystrzelił. |

### LiveExplodeFlag

Z czego składa się `flags` w `live_explode_with_source`. Późniejsze wersje mogą dodać kolejne.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `include_source` | 1 | Eksplozja może zranić i odrzucić również swoje źródło. Obowiązują zwykłe zasady ochrony. |
| `require_owner` | 2 | Przypisuje obrażenia od zapalonego TNT lub pocisku właścicielowi wczytanemu w tym samym świecie. Brak właściciela uniemożliwia eksplozję. |

### PauseHold

Dwie specjalne wartości `ticks` w `server_pause_hold`.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `release` | 0 | Wycofuje żądanie tej wtyczki. |
| `until_released` | 4294967295 | Działa, dopóki wtyczka go nie wycofa. |

### NetPayloadKind

Powód wywołania sieciowego. Kolejne wersje mogą dodać więcej przypadków, ale dane, które już mają jeden z nich, go zachowają.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `task_start` | 1 | Rozpoczyna się zadanie konfiguracji. Na wejściu są kanały zgłoszone przez klienta, rozdzielone bajtami NUL. |
| `task_reply` | 2 | Zadanie konfiguracji otrzymuje kanał w postaci ciągu protokołu, a po nim dane. |
| `login_declined` | 3 | Klient odrzucił zapytanie przy logowaniu. Wejście jest puste. |
| `login_reply` | 4 | Klient odpowiedział na zapytanie przy logowaniu. Odpowiedź może być pusta. |
| `config_payload` | 5 | Kanał otrzymał dane w trakcie konfiguracji poza trwającym zadaniem właściciela. |
| `play_payload` | 6 | Kanał otrzymał dane w trakcie gry. |

### SoundFlag

Z czego składa się `flags` w `SoundOptions`. Zbiór bitów.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `seed` | 1 | Użyj `seed`, także zera. |
| `inline` | 2 | Wyślij pełną definicję, nawet jeśli klient zna dźwięk pod identyfikatorem. |
| `range` | 4 | Użyj `range`. Wymaga `inline`. |

### StatisticEdit

Bezpośrednia zmiana statystyki gracza.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `set` | 1 | Zastępuje licznik wartością nieujemną. |
| `increase` | 2 | Dodaje wartość dodatnią. |
| `decrease` | 3 | Odejmuje wartość dodatnią. |

### LootAdd

Z czego składa się `flags` w `loot_table_add`. Zbiór bitów.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `data_packs` | 1 | Dodaj pule także tam, gdzie tabelę dostarcza paczka danych świata. |

### LiveMobLink

Inny byt, z którym mob jest powiązany lub za którym goni, dla `live_mob_link`.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `tongue_target` | 0 | Cel języka żaby. |
| `caravan_head` | 1 | Lama, za którą idzie ta lama. |
| `caravan_tail` | 2 | Tylko do odczytu. Lama, która idzie za tą lamą. |
| `school_leader` | 3 | Tylko do odczytu. Ryba, za którą płynie ten dorsz, łosoś lub ryba tropikalna. |
| `target` | 4 | Tylko do odczytu. Za kim goni mob. |
| `wololo_target` | 5 | Owca, którą przywoływacz barwi na czerwono swoim zaklęciem. |
| `head_target` | 6 | Za kim goni środkowa głowa withera. Z włączoną SI następny tick przywraca jej własny cel withera. |
| `left_head_target` | 7 | Za kim goni lewa głowa withera. Z włączoną SI strzela do celu, dopóki ma go w zasięgu wzroku nie dalej niż 30 bloków, a w przeciwnym razie odpuszcza. |
| `right_head_target` | 8 | To samo dla prawej głowy withera. |

### LiveMobSpot

Blok, który pamięta mob, dla `live_mob_spot`.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `jukebox` | 0 | Szafa grająca, przy której tańczy otuszek. |
| `flight` | 1 | Blok, w którego stronę leci nietoperz. Często sam wybiera inny. |
| `treasure` | 2 | Skarb, do którego prowadzi delfin. Nakarmiony delfin, ruszając w drogę, szuka nowego. |

### LiveRaidCount

Co `live_raid_set` zmienia w najeździe.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `omen` | 0 | Poziom omenu, od 0 do 5. Powyżej 1 najazd ma falę dodatkową, a gdy ta już nadeszła, poziom zostaje powyżej 1. |
| `waves` | 1 | Ile fal ma przed falą dodatkową, od 1 do 32767 i nie mniej, niż już nadeszło. Fala po siódmej ma niewielu najeźdźców albo żadnego, tak samo jak fala dodatkowa po niej. |

### BlockCheck

Jak stan bloku sprawdziłby się na danej pozycji, jako bity z `block_check`. Sprawdzaj tylko potrzebne bity, bo późniejsze wersje mogą ustawiać kolejne. Zbiór bitów.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `survives` | 1 | Może tam pozostać, jak pochodnia na kamieniu. To, że miejsce zajmuje coś innego, nie ma znaczenia. |
| `suffocates` | 2 | Dusi tego, kto ma w nim głowę. Shulkerowa skrzynia musi być zamknięta. |

### RecipeStation

Które receptury ma sprawdzić `live_station_preview`.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `furnace` | 0 | Przetapianie w piecu. |
| `blast_furnace` | 1 | Przetapianie w wielkim piecu. |
| `smoker` | 2 | Wędzenie w wędzarce. |
| `campfire` | 3 | Pieczenie na ognisku. |
| `stonecutter` | 4 | Wszystkie pasujące receptury przecinarki do kamienia w kolejności z menu. |
| `smithing` | 5 | Pierwsza pasująca receptura przekształcenia lub zdobienia zbroi na stole kowalskim. |
| `brewing` | 6 | Pierwsza receptura warzenia pasująca do butelki i składnika. |

### FishingHookTimer

Odliczanie haczyka unoszącego się na wodzie. Naraz biegnie tylko jedno i tylko wtedy, gdy haczyk jest w wodzie.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `none` | 0 | Żadne odliczanie nie biegnie. Haczyk unoszący się na wodzie dostaje następne oczekiwanie w swoim najbliższym ticku w wodzie. |
| `wait` | 1 | Do chwili, gdy ryba zacznie się zbliżać. |
| `approach` | 2 | Do chwili, gdy zbliżająca się ryba zacznie brać. |
| `bite` | 3 | Do chwili, gdy ryba ucieknie. Do tego czasu wędkarz może ją wyciągnąć. |

### PlayerView

Co klient gracza wie o innym graczu lub bycie, dla `player_set_view`. Późniejsze wersje mogą dodać kolejne wartości.

| Wartość | Liczba | Znaczenie |
| --- | --- | --- |
| `shown` | 0 | Tak jak bez wtyczki. |
| `unlisted` | 1 | Gracz, którego nie ma na liście graczy pod klawiszem Tab, ale nadal widać go w świecie. |
| `hidden` | 2 | W ogóle niewidoczny. Gracza nie ma też na liście pod klawiszem Tab ani na pasku lokalizatora. |
| `hidden_unlisted` | 3 | Ukryty i dodatkowo usunięty z listy graczy. Dotyczy tylko graczy. |

## Układy rekordów {#layouts}

Układy określają rekordy o stałej strukturze w formacie little-endian, identyczne w C, Calx i WASM. Przesunięcia i rozmiary są podane w bajtach.

### Uuid

UUID podzielony na dwie połowy tak jak w klasie `UUID` języka Java. Rozmiar 16 B, wyrównanie do 8.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `most` | `u64` | 0 | Bardziej znaczące 64 bity. |
| `least` | `u64` | 8 | Mniej znaczące 64 bity. |

### BlockPos

Pozycja bloku. Rozmiar 12 B, wyrównanie do 4.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `x` | `i32` | 0 | Współrzędna X. |
| `y` | `i32` | 4 | Współrzędna Y. |
| `z` | `i32` | 8 | Współrzędna Z. |

### Vec3

Pozycja lub wektor. Rozmiar 24 B, wyrównanie do 8.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `x` | `f64` | 0 | Współrzędna X. |
| `y` | `f64` | 8 | Współrzędna Y. |
| `z` | `f64` | 16 | Współrzędna Z. |

### Location

Świat, pozycja i obrót. Rozmiar 40 B, wyrównanie do 8.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | Uchwyt świata. |
| `x` | `f64` | 8 | Współrzędna X. |
| `y` | `f64` | 16 | Współrzędna Y. |
| `z` | `f64` | 24 | Współrzędna Z. |
| `yaw` | `f32` | 32 | Kąt obrotu w poziomie w stopniach. |
| `pitch` | `f32` | 36 | Kąt nachylenia w pionie w stopniach. |

### BlockBox

Prostopadłościenny obszar bloków wraz z oboma narożnikami. Bufory do zbiorczego przetwarzania bloków zawierają po jednym stanie typu `u32` na blok, w kolejności według Y, potem Z, a następnie X. Rozmiar 24 B, wyrównanie do 4.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `min_x` | `i32` | 0 | Najmniejsza współrzędna X. |
| `min_y` | `i32` | 4 | Najmniejsza współrzędna Y. |
| `min_z` | `i32` | 8 | Najmniejsza współrzędna Z. |
| `max_x` | `i32` | 12 | Największa współrzędna X. |
| `max_y` | `i32` | 16 | Największa współrzędna Y. |
| `max_z` | `i32` | 20 | Największa współrzędna Z. |

### EntitySnapshot

Stan bytu w chwili wywołania. Rozmiar 96 B, wyrównanie do 8.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | Uchwyt bytu. |
| `kind` | `u64` | 8 | Uchwyt `registry_entry` typu bytu. |
| `uuid_most` | `u64` | 16 | Bardziej znacząca połowa UUID bytu. |
| `uuid_least` | `u64` | 24 | Mniej znacząca połowa UUID bytu. |
| `x` | `f64` | 32 | Współrzędna X. |
| `y` | `f64` | 40 | Współrzędna Y. |
| `z` | `f64` | 48 | Współrzędna Z. |
| `vx` | `f64` | 56 | Prędkość wzdłuż osi X w blokach na tick. |
| `vy` | `f64` | 64 | Prędkość wzdłuż osi Y w blokach na tick. |
| `vz` | `f64` | 72 | Prędkość wzdłuż osi Z w blokach na tick. |
| `yaw` | `f32` | 80 | Kąt obrotu wokół osi pionowej w stopniach. |
| `pitch` | `f32` | 84 | Kąt pochylenia w stopniach. |
| `health` | `f32` | 88 | Zdrowie lub 0, jeśli byt nie jest żywy. |
| `flags` | `u32` | 92 | Flaga 1 oznacza kontakt z podłożem, 2 skradanie się, 4 sprint, 8 płonięcie, 16 niewidzialność, 32 świecenie, 64 żywy byt, a 128 gracza. |

### PlayerInfo

Wpis gracza w katalogu według stanu na początku ticka. Rozmiar 88 B, wyrównanie do 8.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `player` | `u64` | 0 | Uchwyt gracza. |
| `world` | `u64` | 8 | Świat, w którym znajduje się gracz. |
| `uuid_most` | `u64` | 16 | Bardziej znacząca połowa UUID gracza. |
| `uuid_least` | `u64` | 24 | Mniej znacząca połowa UUID gracza. |
| `x` | `f64` | 32 | Współrzędna X. |
| `y` | `f64` | 40 | Współrzędna Y. |
| `z` | `f64` | 48 | Współrzędna Z. |
| `game_mode` | `u32` | 56 | Tryb gry gracza (`GameMode`). |
| `ping_ms` | `u32` | 60 | Opóźnienie połączenia gracza w milisekundach. |
| `name_len` | `u32` | 64 | Liczba wykorzystanych bajtów pola `name`. |
| `name` | `u8[16]` | 68 | Pole pozostaje puste, jeśli nazwa nie mieści się w 16 bajtach ASCII. Pełną nazwę odczytasz za pomocą `player_name`. |
| `reserved` | `u32` | 84 | Wartość zerowa. |

### ChunkSection

Zbiorcze dane sekcji chunka o wymiarach 16x16x16. Bieżące identyfikatory stanów bloków i indeksy biomów są przekazywane przez ABI w jednej operacji na sekcję. Rozmiar 16648 B, wyrównanie do 4.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `states` | `u32[4096]` | 0 | Identyfikatory stanów bloków pod indeksami wyznaczanymi przez `(y * 16 + z) * 16 + x`. |
| `biomes` | `u32[64]` | 16384 | Bieżące identyfikatory biomów dla poszczególnych komórek 4x4x4, pod indeksami wyznaczanymi przez `(y * 4 + z) * 4 + x`. |
| `non_air` | `u32` | 16640 | Liczba stanów innych niż powietrze. Host oblicza ją ponownie przy zapisie. |
| `reserved` | `u32` | 16644 | Wartość zerowa. |

### StageInfo

Etap generowania chunka obsługiwany przez bieżące wywołanie generatora świata. Rozmiar 40 B, wyrównanie do 8.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | Uchwyt świata. |
| `dimension` | `u64` | 8 | Uchwyt `registry_entry` typu wymiaru. |
| `chunk_x` | `i32` | 16 | Współrzędna X chunka. |
| `chunk_z` | `i32` | 20 | Współrzędna Z chunka. |
| `min_y` | `i32` | 24 | Współrzędna Y najniższego bloku świata. |
| `height` | `i32` | 28 | Wysokość świata w blokach. |
| `stage` | `u32` | 32 | Etap generowania według `WorldgenStage`. |
| `reserved` | `u32` | 36 | Wartość zerowa. |

### Abilities

Zdolności gracza w postaci, w jakiej podstawowa wersja gry je przechowuje i przesyła w pakiecie zdolności gracza. Rozmiar 12 B, wyrównanie do 4.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `flags` | `u32` | 0 | Flaga 1 oznacza niewrażliwość na obrażenia, 2 lot, 4 możliwość latania, a 8 natychmiastowe budowanie (tryb kreatywny). |
| `fly_speed` | `f32` | 4 | Prędkość lotu. Domyślna wartość w grze to 0.05. |
| `walk_speed` | `f32` | 8 | Prędkość chodzenia. Domyślna wartość w grze to 0.1. |

### BlockTickCall

Dane funkcji zwrotnej `tick` lub `random_tick` własnego bloku po 4-bajtowym polu z bitem funkcji zwrotnej albo dane wejściowe operacji `random_tick` dostawcy po identyfikatorze operacji. Rozmiar 24 B, wyrównanie do 8.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | Uchwyt świata. |
| `x` | `i32` | 8 | Współrzędna X. |
| `y` | `i32` | 12 | Współrzędna Y. |
| `z` | `i32` | 16 | Współrzędna Z. |
| `state` | `u32` | 20 | Identyfikator stanu bloku w bieżącej sesji serwera. |

### BlockNeighborCall

Dane funkcji zwrotnej `neighbor` własnego bloku, po 4-bajtowym polu z bitem funkcji zwrotnej. Rozmiar 40 B, wyrównanie do 8.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | Uchwyt świata. |
| `x` | `i32` | 8 | Współrzędna X. |
| `y` | `i32` | 12 | Współrzędna Y. |
| `z` | `i32` | 16 | Współrzędna Z. |
| `state` | `u32` | 20 | Identyfikator stanu bloku w bieżącej sesji serwera. |
| `source` | `u64` | 24 | Uchwyt `registry_entry` bloku, który wywołał zmianę, taki jak w standardowej metodzie `neighborChanged` gry. |
| `moved` | `u32` | 32 | Wartość 1, jeśli tłok przesunął ten blok, w przeciwnym razie 0. |
| `orientation` | `u32` | 36 | Indeks orientacji `Orientation` przekazanej wraz z aktualizacją, zwracany przez standardową metodę `getIndex` gry. Mieści się w zakresie od 0 do 47, jeśli w świecie włączono eksperyment `redstone_experiments`. W przeciwnym razie wynosi 4294967295, czyli maksymalną wartość typu `u32`. |

### BlockEntityCall

Dane o działaniu bytu na własny blok wtyczki, po 4-bajtowym polu z bitem funkcji zwrotnej. Rozmiar 80 B, wyrównanie do 8.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | Uchwyt świata. |
| `x` | `i32` | 8 | Współrzędna X. |
| `y` | `i32` | 12 | Współrzędna Y. |
| `z` | `i32` | 16 | Współrzędna Z. |
| `state` | `u32` | 20 | Identyfikator stanu bloku w bieżącej sesji serwera. |
| `entity` | `u64` | 24 | Uchwyt bytu, również wtedy, gdy jest to byt gracza. |
| `by` | `u64` | 32 | Uchwyt gracza, który jest tym bytem lub odpowiada za jego działanie, albo 0. |
| `side` | `u32` | 40 | Ściana bloku, z którą zetknął się byt. Wartość 0 oznacza dolną, 1 górną, 2 północną, 3 południową, 4 zachodnią, a 5 wschodnią. |
| `reserved` | `u32` | 44 | Wartość zerowa. |
| `amount` | `f64` | 48 | Wielkość określona przez daną funkcję zwrotną. |
| `at_x` | `f64` | 56 | Współrzędna X pozycji bytu lub miejsca uderzenia. |
| `at_y` | `f64` | 64 | Współrzędna Y pozycji bytu lub miejsca uderzenia. |
| `at_z` | `f64` | 72 | Współrzędna Z pozycji bytu lub miejsca uderzenia. |

### ItemUseCall

Dane użycia niestandardowego przedmiotu po 4-bajtowym polu z bitem wywołania zwrotnego. Dalej znajduje się używany stos w formacie przyjmowanym przez funkcje instancji live. Rozmiar 32 B, wyrównanie do 8.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | Uchwyt świata. |
| `player` | `u64` | 8 | Uchwyt gracza. |
| `hand` | `u32` | 16 | 0 dla ręki głównej, 1 dla drugiej ręki. |
| `remaining` | `i32` | 20 | Liczba ticków pozostałych do końca użycia. |
| `duration` | `i32` | 24 | Czas użycia w tickach. |
| `reserved` | `u32` | 28 | Wartość zerowa. |

### ItemClickCall

Dane o kliknięciu w menu przekazywane funkcji obsługującej własny przedmiot wtyczki, po 4-bajtowym polu z bitem funkcji zwrotnej. Dalej znajduje się zawartość slotu, a następnie stos trzymany na kursorze. Każdy z tych stosów jest poprzedzony swoją długością zapisaną jako `u32` w formacie little-endian. Rozmiar 32 B, wyrównanie do 8.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | Uchwyt świata. |
| `player` | `u64` | 8 | Uchwyt gracza. |
| `slot` | `u32` | 16 | Kliknięty slot w menu. |
| `button` | `u32` | 20 | 0 dla przycisku głównego, 1 dla pomocniczego. |
| `changeable` | `u32` | 24 | 1, jeśli gracz może wyjąć zawartość slotu i włożyć ją z powrotem (`allowModification`), w przeciwnym razie 0. |
| `reserved` | `u32` | 28 | Wartość zerowa. |

### ItemDispenseCall

Dane dozownika tuż przed wyrzuceniem niestandardowego przedmiotu. Znajdują się po 4-bajtowym polu z bitem wywołania zwrotnego. Po nich następuje cały stos ze slotu dozownika. Rozmiar 32 B, wyrównanie do 8.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | Uchwyt świata. |
| `x` | `i32` | 8 | Współrzędna X dozownika. |
| `y` | `i32` | 12 | Współrzędna Y dozownika. |
| `z` | `i32` | 16 | Współrzędna Z dozownika. |
| `side` | `u32` | 20 | Kierunek, w którym zwrócony jest dozownik, zgodnie z kolejnością w `Direction`. |
| `slot` | `u32` | 24 | Slot dozownika. |
| `reserved` | `u32` | 28 | Wartość zerowa. |

### BlockUseCall

Dane funkcji zwrotnej `use` własnego bloku, po 4-bajtowym polu z bitem funkcji zwrotnej. Rozmiar 72 B, wyrównanie do 8.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | Uchwyt świata. |
| `x` | `i32` | 8 | Współrzędna X. |
| `y` | `i32` | 12 | Współrzędna Y. |
| `z` | `i32` | 16 | Współrzędna Z. |
| `state` | `u32` | 20 | Identyfikator stanu bloku w bieżącej sesji serwera. |
| `player` | `u64` | 24 | Uchwyt gracza. |
| `hand` | `u32` | 32 | Wartość 0 oznacza główną rękę, a 1 drugą rękę. |
| `face` | `u32` | 36 | Kliknięta ściana bloku. Wartość 0 oznacza dolną, 1 górną, 2 północną, 3 południową, 4 zachodnią, a 5 wschodnią. |
| `flags` | `u32` | 40 | Flaga 1 oznacza skradanie się, a 2 trzymanie przedmiotu w tej ręce. |
| `reserved` | `u32` | 44 | Wartość zerowa. |
| `hit_x` | `f64` | 48 | Współrzędna X miejsca kliknięcia. |
| `hit_y` | `f64` | 56 | Współrzędna Y miejsca kliknięcia. |
| `hit_z` | `f64` | 64 | Współrzędna Z miejsca kliknięcia. |

### BlockBreakCall

Dane funkcji zwrotnej `break` własnego bloku, po 4-bajtowym polu z bitem funkcji zwrotnej. Rozmiar 32 B, wyrównanie do 8.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | Uchwyt świata. |
| `x` | `i32` | 8 | Współrzędna X. |
| `y` | `i32` | 12 | Współrzędna Y. |
| `z` | `i32` | 16 | Współrzędna Z. |
| `state` | `u32` | 20 | Bieżący identyfikator stanu bloku sprzed zniszczenia. |
| `player` | `u64` | 24 | Uchwyt gracza. |

### BlockPlaceCall

Dane funkcji zwrotnej `place` własnego bloku, po 4-bajtowym polu z bitem funkcji zwrotnej. Rozmiar 32 B, wyrównanie do 8.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | Uchwyt świata. |
| `x` | `i32` | 8 | Współrzędna X. |
| `y` | `i32` | 12 | Współrzędna Y. |
| `z` | `i32` | 16 | Współrzędna Z. |
| `state` | `u32` | 20 | Identyfikator stanu bloku w bieżącej sesji serwera. |
| `old` | `u32` | 24 | Bieżący identyfikator stanu zastąpionego bloku. |
| `moved` | `u32` | 28 | Sposób umieszczenia lub usunięcia bloku zapisany w bitach `BlockPlaceFlag`. |

### EntityTickCall

Dane funkcji zwrotnej `tick` własnego bytu, po 4-bajtowym polu z bitem funkcji zwrotnej. Rozmiar 48 B, wyrównanie do 8.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | Uchwyt bytu. |
| `world` | `u64` | 8 | Uchwyt świata. |
| `x` | `f64` | 16 | Współrzędna X. |
| `y` | `f64` | 24 | Współrzędna Y. |
| `z` | `f64` | 32 | Współrzędna Z. |
| `ticks` | `u32` | 40 | Liczba ticków od powstania bytu, łącznie z bieżącym tickiem. |
| `reserved` | `u32` | 44 | Wartość zerowa. |

### EntityInteractCall

Dane funkcji zwrotnej `interact` własnego bytu, po 4-bajtowym polu z bitem funkcji zwrotnej. Rozmiar 56 B, wyrównanie do 8.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | Uchwyt bytu. |
| `world` | `u64` | 8 | Uchwyt świata. |
| `player` | `u64` | 16 | Uchwyt gracza. |
| `hand` | `u32` | 24 | Wartość 0 oznacza główną rękę, a 1 drugą rękę. |
| `flags` | `u32` | 28 | Flaga 1 oznacza, że poniżej podano współrzędne punktu, a 2 oznacza skradanie się. |
| `x` | `f64` | 32 | Współrzędna X miejsca kliknięcia przez gracza względem pozycji bytu. |
| `y` | `f64` | 40 | Współrzędna Y miejsca kliknięcia przez gracza względem pozycji bytu. |
| `z` | `f64` | 48 | Współrzędna Z miejsca kliknięcia przez gracza względem pozycji bytu. |

### EntityPhysicsCall

Dane funkcji zwrotnej `physics` własnego bytu, po 4-bajtowym polu z bitem funkcji zwrotnej. Funkcja jest wywoływana po `tick`. Zwróć `Vec3`, aby przemieścić byt z uwzględnieniem kolizji, lub nie zwracaj niczego, aby pozostał w miejscu. Rozmiar 72 B, wyrównanie do 8.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | Uchwyt bytu. |
| `world` | `u64` | 8 | Uchwyt świata. |
| `x` | `f64` | 16 | Współrzędna X. |
| `y` | `f64` | 24 | Współrzędna Y. |
| `z` | `f64` | 32 | Współrzędna Z. |
| `vx` | `f64` | 40 | Ruch wzdłuż osi X w blokach na tick. |
| `vy` | `f64` | 48 | Ruch wzdłuż osi Y w blokach na tick. |
| `vz` | `f64` | 56 | Ruch wzdłuż osi Z w blokach na tick. |
| `flags` | `u32` | 64 | Flaga 1 oznacza kontakt z podłożem. |
| `reserved` | `u32` | 68 | Wartość zerowa. |

### EntityCollideCall

Dane funkcji zwrotnej `collide` własnego bytu, po 4-bajtowym polu z bitem funkcji zwrotnej. Funkcja zgłasza jedynie nakładanie się bytów, bez ich odpychania. Rozmiar 32 B, wyrównanie do 8.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | Uchwyt bytu. |
| `world` | `u64` | 8 | Uchwyt świata. |
| `other` | `u64` | 16 | Uchwyt drugiego bytu. |
| `other_kind` | `u64` | 24 | Uchwyt `registry_entry` typu drugiego bytu. |

### EntityHurtCall

Dane funkcji zwrotnej `hurt` własnego bytu, po 4-bajtowym polu z bitem funkcji zwrotnej. Funkcja jest wywoływana po przetworzeniu całego łańcucha operacji walki. Odpowiedź 1 oznacza przyjęcie trafienia, a 0 lub brak odpowiedzi powoduje jego zignorowanie. Rozmiar 48 B, wyrównanie do 8.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | Uchwyt bytu. |
| `world` | `u64` | 8 | Uchwyt świata. |
| `damage_type` | `u64` | 16 | Uchwyt `registry_entry` typu obrażeń. |
| `attacker` | `u64` | 24 | Uchwyt atakującego lub 0, jeśli go nie ma. |
| `amount` | `f32` | 32 | Obrażenia. |
| `reserved` | `u32` | 36 | Wartość zerowa. |
| `direct` | `u64` | 40 | Uchwyt bytu, który bezpośrednio zadał obrażenia (`getDirectEntity`), np. strzały atakującego, lub 0, jeśli takiego bytu nie ma. |

### WorldBorderState

Rzeczywista granica wczytanego świata. Rozmiar 40 B, wyrównanie do 8.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `center_x` | `f64` | 0 | Współrzędna X środka w blokach. |
| `center_z` | `f64` | 8 | Współrzędna Z środka w blokach. |
| `diameter` | `f64` | 16 | Bieżąca średnica w blokach. |
| `target` | `f64` | 24 | Docelowa średnica w blokach. |
| `remaining_ticks` | `i64` | 32 | Liczba ticków do końca bieżącej zmiany średnicy lub zero. |

### DamageSource

Źródło obrażeń od trafienia w postaci przekazywanej operacjom dostawcy `combat`. Rozmiar 56 B, wyrównanie do 8.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `damage_type` | `u64` | 0 | Uchwyt `registry_entry` typu obrażeń. |
| `attacker` | `u64` | 8 | Uchwyt bytu, któremu przypisano obrażenia (`getEntity`), lub 0, jeśli go nie ma. |
| `direct` | `u64` | 16 | Uchwyt bytu, który bezpośrednio zadał obrażenia (`getDirectEntity`), np. strzały, lub 0, jeśli takiego bytu nie ma. |
| `x` | `f64` | 24 | Współrzędna X pozycji źródła (`getSourcePosition`), jeśli w polu `flags` ustawiono flagę 512. |
| `y` | `f64` | 32 | Współrzędna Y pozycji źródła. |
| `z` | `f64` | 40 | Współrzędna Z pozycji źródła. |
| `flags` | `u32` | 48 | Flagi wynikające z tagów typu obrażeń. Wartość 1 oznacza pominięcie zbroi, 2 pominięcie efektów, 4 pominięcie odporności, 8 pominięcie zaklęć, 16 pominięcie okresu niewrażliwości na obrażenia, 32 pocisk, 64 eksplozję, 128 brak odrzutu, 256 skalowanie obrażeń z poziomem trudności, a 512 obecność pozycji źródła. |
| `reserved` | `u32` | 52 | Wartość zerowa. |

### DamageIn

Dostawca `combat` otrzymuje na wejściu operacji `damage` wartości, których podstawowa wersja gry używa do obliczania redukcji obrażeń przez zbroję, efekt Odporności, zaklęcia ochronne i właściwości wiedźmy. Wszystkie potrzebne losowania gra wykonuje z wyprzedzeniem. Rozmiar 28 B, wyrównanie do 4.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `amount` | `f32` | 0 | Obrażenia docierające do zbroi po uwzględnieniu zmian wprowadzonych przez sam trafiony byt i okresu niewrażliwości na obrażenia. |
| `armor` | `f32` | 4 | Punkty zbroi trafionego bytu po uwzględnieniu zużycia wskutek trafienia. Jest to zaokrąglona w dół wartość atrybutu `armor`, również gdy obrażenia omijają zbroję. |
| `toughness` | `f32` | 8 | Wartość atrybutu `armor_toughness` po uwzględnieniu zużycia zbroi wskutek trafienia. |
| `armor_share` | `f32` | 12 | Jeśli w polu `flags` ustawiono flagę 1, jest to wylosowany ułamek obrażeń pochłaniany przez zbroję po uwzględnieniu efektów `armor_effectiveness` broni, od 0 do 1. W przeciwnym razie obowiązuje standardowy wzór gry na działanie zbroi. |
| `protection` | `f32` | 16 | Wylosowana wartość ochrony przed tymi obrażeniami zapewnianej przez zaklęty ekwipunek. Wynosi 0, gdy gra nie wykonuje losowania, np. gdy efekt Odporności pochłonął wszystkie obrażenia. |
| `resistance` | `i32` | 20 | Wzmocnienie efektu Odporności lub -1, jeśli byt nie ma tego efektu. |
| `flags` | `u32` | 24 | Flaga 1 wskazuje, że `armor_share` zawiera skuteczność zbroi wobec broni. Flaga 2 oznacza, że trafiony byt jest wiedźmą, flaga 4, że sam zadał sobie obrażenia, a flaga 8, że typ obrażeń ma tag `#witch_resistant_to`. |

### CooldownIn

Dostawca `combat` otrzymuje na wejściu operacji `invulnerability` dane o trafieniu i pozostałym czasie niewrażliwości trafionego bytu na obrażenia. Rozmiar 12 B, wyrównanie do 4.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `amount` | `f32` | 0 | Obrażenia od trafienia po uwzględnieniu zmian wprowadzonych przez sam trafiony byt. |
| `last_hurt` | `f32` | 4 | Obrażenia od trafienia, które rozpoczęło okres niewrażliwości, czyli `lastHurt`. |
| `cooldown` | `i32` | 8 | Liczba ticków pozostałych do końca okresu niewrażliwości, czyli `invulnerableTime`. |

### CooldownOut

Odpowiedź dostawcy `combat` na operację `invulnerability`. Rozmiar 8 B, wyrównanie do 4.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `outcome` | `u32` | 0 | Wynik typu `HitCooldown`. |
| `cooldown` | `i32` | 4 | Dla wyniku `full` czas rozpoczynającego się okresu niewrażliwości, od 0 do 1200 ticków. W podstawowej wersji gry wynosi 20 ticków. W pozostałych przypadkach pole jest ignorowane. |

### KnockbackIn

Dane wejściowe używane przez dostawcę `combat` w operacji `knockback` obejmują te same parametry odrzutu co w standardowej grze. Kierunek, który gra wyznacza losowo, jest już wylosowany. Rozmiar 48 B, wyrównanie do 8.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `strength` | `f64` | 0 | Standardowa siła odrzutu przed uwzględnieniem odporności ofiary wynosi 0.4 dla `hurt` i `sweep`. Dla `attack` wynika z samego ataku, dla `shield` wynosi 0.5, a dla `projectile` jest równa sześciu dziesiątym siły odrzutu broni. Dla `explosion` jest to iloczyn współczynnika bliskości ofiary względem środka wybuchu, ułamka jej ciała widocznego z tego punktu i mnożnika odrzutu wybuchu, który ustawia na przykład wichrowy ładunek. |
| `resistance` | `f64` | 8 | Odporność ofiary na odrzut określa atrybut `knockback_resistance`, a dla `explosion` atrybut `explosion_knockback_resistance` po zadaniu obrażeń przez wybuch. |
| `x` | `f64` | 16 | Składowa X wektora kierunku. Dla `hurt`, `attack`, `sweep` i `shield` jest to poziomy wektor wskazujący kierunek, z którego działa odrzut. Standardowa funkcja `knockback` przyjmuje go bez normalizacji. Dla `projectile` jest to pozioma składowa ruchu strzały, a dla `explosion` wektor jednostkowy skierowany od środka wybuchu lub wektor zerowy. |
| `y` | `f64` | 24 | Składowa Y wektora kierunku dla `explosion`, w pozostałych przypadkach 0. |
| `z` | `f64` | 32 | Składowa Z wektora kierunku. |
| `kind` | `u32` | 40 | Rodzaj odrzutu według `KnockbackKind`. |
| `flags` | `u32` | 44 | Flagi bitowe. 1 oznacza, że gra wylosowała kierunek za pomocą generatora liczb losowych ofiary. Dzieje się tak, gdy dla podanego kierunku `x * x + z * z` jest mniejsze niż 1.0E-5, a odporność nie niweluje całego odrzutu. |

### BlockPowerCall

Dane wejściowe operacji `redstone_power` dla bloku, po 4-bajtowym identyfikatorze operacji. Rozmiar 32 B, wyrównanie do 8.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | Uchwyt świata. |
| `x` | `i32` | 8 | Współrzędna X. |
| `y` | `i32` | 12 | Współrzędna Y. |
| `z` | `i32` | 16 | Współrzędna Z. |
| `state` | `u32` | 20 | Identyfikator stanu bloku w bieżącej sesji serwera. |
| `face` | `u32` | 24 | Indeks Direction z podstawowej wersji gry określający kierunek od odczytującego do bloku. Kolejno są to dół, góra, północ, południe, zachód i wschód. |
| `direct` | `u32` | 28 | Wartość 0 oznacza słaby sygnał (`getSignal`), a 1 sygnał bezpośredni (`getDirectSignal`). |

### BlockRuleAnswer

Odpowiedź dostawcy `block_rules` na operacje `neighbor_changed` i `random_tick`. Rozmiar 8 B, wyrównanie do 4.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `action` | `u32` | 0 | Akcja typu `BlockRuleAction`. |
| `state` | `u32` | 4 | Dla akcji `set` bieżący identyfikator stanu, który ma przyjąć blok. W pozostałych przypadkach pole jest ignorowane. |

### FluidTickCall

Aktywny, zaplanowany tick cieczy zgodny z jej bieżącym typem. Rozmiar 40 B, wyrównanie do 8.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | Uchwyt świata. |
| `x` | `i32` | 8 | Współrzędna X bloku. |
| `y` | `i32` | 12 | Współrzędna Y bloku. |
| `z` | `i32` | 16 | Współrzędna Z bloku. |
| `state` | `u32` | 20 | Identyfikator stanu bloku w bieżącej sesji serwera. |
| `fluid` | `u32` | 24 | Identyfikator cieczy w rejestrze. |
| `amount` | `i32` | 28 | Ilość cieczy od 1 do 8. |
| `flags` | `u32` | 32 | Bit 0 oznacza źródło. Jeśli ilość cieczy wynosi 8 i blok nie jest źródłem, ciecz spływa w dół. |
| `reserved` | `u32` | 36 | Wartość zerowa. |

### FluidSpreadCall

Miejsce, do którego ma popłynąć ciecz, wybrane podczas jej zaplanowanego ticka. Rozmiar 56 B, wyrównanie do 8.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | Uchwyt świata. |
| `x` | `i32` | 8 | Współrzędna X miejsca początkowego. |
| `y` | `i32` | 12 | Współrzędna Y miejsca początkowego. |
| `z` | `i32` | 16 | Współrzędna Z miejsca początkowego. |
| `to_x` | `i32` | 20 | Współrzędna X miejsca docelowego. |
| `to_y` | `i32` | 24 | Współrzędna Y miejsca docelowego. |
| `to_z` | `i32` | 28 | Współrzędna Z miejsca docelowego. |
| `state` | `u32` | 32 | Bieżący identyfikator stanu bloku w miejscu początkowym. |
| `to_state` | `u32` | 36 | Bieżący identyfikator stanu bloku w miejscu docelowym. |
| `fluid` | `u32` | 40 | Identyfikator proponowanej cieczy w rejestrze. |
| `amount` | `i32` | 44 | Proponowana ilość cieczy. |
| `flags` | `u32` | 48 | Bit 0 oznacza proponowane źródło. |
| `direction` | `u32` | 52 | Kierunek przepływu. Wartość 0 oznacza dół, 2 północ, 3 południe, 4 zachód, a 5 wschód. |

### FluidTickAnswer

Decyzja dotycząca zaplanowanego ticka cieczy. Rozmiar 20 B, wyrównanie do 4.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `action` | `u32` | 0 | Wartość 0 oznacza standardowe działanie gry, 1 zachowanie bieżącego stanu, a 2 nadpisanie ustawień. Pozostałe pola są uwzględniane tylko przy nadpisywaniu. |
| `drop_off` | `i32` | 4 | Ilość cieczy tracona na każdy blok, od 1 do 8. |
| `slope` | `i32` | 8 | Maksymalna odległość poszukiwania spadku terenu, od 1 do 4 bloków. |
| `delay` | `i32` | 12 | Podstawowe opóźnienie od 1 do 1200 ticków. Standardowy mnożnik dla lawy nadal obowiązuje. |
| `converts` | `u32` | 16 | Wartość 0 lub 1 określa, czy dwa sąsiednie źródła mogą utworzyć nowe źródło. |

### Merchant

Dane handlarza, z którym gracz ma otwarte menu handlu, według stanu w chwili wywołania. Rozmiar 24 B, wyrównanie do 8.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | Uchwyt bytu handlarza. |
| `xp` | `i32` | 8 | Doświadczenie osadnika zdobyte w handlu lub 0 dla wędrownego handlarza. |
| `level` | `i32` | 12 | Poziom osadnika od 1 do 5 lub 0 dla wędrownego handlarza. |
| `flags` | `u32` | 16 | Flagi bitowe. 1 – handlarz jest osadnikiem, a nie wędrownym handlarzem, 2 – ma stanowisko pracy. |
| `reserved` | `u32` | 20 | Wartość zerowa. |

### FoodStatus

Poziom najedzenia i nasycenie gracza. Rozmiar 8 B, wyrównanie do 4.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `food` | `i32` | 0 | Poziom najedzenia od 0 do 20. |
| `saturation` | `f32` | 4 | Nasycenie od 0 do poziomu najedzenia. |

### Aabb

Prostopadłościan wyznaczony przez dwa przeciwległe narożniki. Rozmiar 48 B, wyrównanie do 8.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `min_x` | `f64` | 0 | Najmniejsza współrzędna X. |
| `min_y` | `f64` | 8 | Najmniejsza współrzędna Y. |
| `min_z` | `f64` | 16 | Najmniejsza współrzędna Z. |
| `max_x` | `f64` | 24 | Największa współrzędna X. |
| `max_y` | `f64` | 32 | Największa współrzędna Y. |
| `max_z` | `f64` | 40 | Największa współrzędna Z. |

### LiveWorld

Czas, pogoda i wysokość świata. Rozmiar 64 B, wyrównanie do 8.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `game_time` | `i64` | 0 | Liczba ticków działania świata według `getGameTime`. |
| `day_time` | `i64` | 8 | Wskazanie zegara świata w tickach. W wymiarze Overworld podaje je `getOverworldClockTime`. |
| `seed` | `i64` | 16 | Ziarno świata. |
| `rain` | `f32` | 24 | Natężenie deszczu od 0 do 1. |
| `thunder` | `f32` | 28 | Natężenie burzy od 0 do 1. |
| `min_y` | `i32` | 32 | Najniżej położony blok świata. |
| `height` | `i32` | 36 | Wysokość świata w blokach. |
| `sea_level` | `i32` | 40 | Poziom morza. |
| `sky_darken` | `i32` | 44 | Stopień przyciemnienia nieba w porównaniu z południem według `getSkyDarken`. |
| `difficulty` | `u32` | 48 | Poziom trudności (0 – pokojowy, 1 – łatwy, 2 – normalny, 3 – trudny). |
| `flags` | `u32` | 52 | Flagi bitowe. 1 – pada deszcz, 2 – trwa burza, 4 – świat ma niebo, 8 – świat ma strop, 16 – woda wyparowuje, 32 – czas płynie, 64 – ticki serwera są wstrzymane. Kolejne bity odpowiadają regułom gry 128 `block_drops`, 256 `water_source_conversion`, 512 `lava_source_conversion`, 1024 `entity_drops` i 2048 `mob_griefing`. Bit 4096 oznacza eksperyment `minecart_improvements` (`useExperimentalMovement`). |
| `tick_rate` | `f32` | 56 | Liczba ticków na sekundę, standardowo 20. |
| `max_entity_cramming` | `i32` | 60 | Reguła gry `max_entity_cramming`. |

### LiveMap

Dane mapy. Rozmiar 32 B, wyrównanie do 8.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | Uchwyt świata przedstawionego na mapie lub 0, jeśli ten świat nie jest otwarty. |
| `center_x` | `i32` | 8 | Współrzędna X środka mapy. |
| `center_z` | `i32` | 12 | Współrzędna Z środka mapy. |
| `scale` | `u32` | 16 | Skala mapy od 0 do 4. Szerokość piksela w blokach oblicza się, przesuwając liczbę 1 w lewo o tyle bitów, ile wynosi skala. |
| `counted` | `i32` | 20 | Liczba oznaczeń mapy wliczanych do limitu (`trackCount`). Po przekroczeniu 256 standardowa gra nie dodaje kolejnego sztandaru (`isTrackedCountOverLimit`). |
| `flags` | `u32` | 24 | Flagi bitowe. 1 – mapa jest zablokowana, 2 – pokazuje graczy, którzy ją noszą, i ramki, w których się znajduje, 4 – pokazuje graczy i ramki niezależnie od odległości. |
| `reserved` | `u32` | 28 | Wartość zerowa. |

### LivePortalExit

Miejsce, do którego prowadzi portal. Rozmiar 40 B, wyrównanie do 8.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | Uchwyt świata. |
| `x` | `f64` | 8 | Współrzędna X. |
| `y` | `f64` | 16 | Współrzędna Y. |
| `z` | `f64` | 24 | Współrzędna Z. |
| `yaw` | `f32` | 32 | Kąt obrotu przy przejściu przez portal w stopniach. |
| `reserved` | `u32` | 36 | Wartość zerowa. |

### LiveHit

Punkt przecięcia linii z blokiem. Rozmiar 48 B, wyrównanie do 8.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `x` | `f64` | 0 | Współrzędna X punktu trafienia lub końca linii. |
| `y` | `f64` | 8 | Współrzędna Y punktu trafienia lub końca linii. |
| `z` | `f64` | 16 | Współrzędna Z punktu trafienia lub końca linii. |
| `block_x` | `i32` | 24 | Współrzędna X bloku. |
| `block_y` | `i32` | 28 | Współrzędna Y bloku. |
| `block_z` | `i32` | 32 | Współrzędna Z bloku. |
| `side` | `u32` | 36 | Trafiona ściana (0 – dolna, 1 – górna, 2 – północna, 3 – południowa, 4 – zachodnia, 5 – wschodnia). |
| `hit` | `u32` | 40 | 1, jeśli linia trafiła w blok, w przeciwnym razie 0. |
| `inside` | `u32` | 44 | 1, jeśli linia zaczyna się wewnątrz bloku, w przeciwnym razie 0. |

### LiveEntity

Bieżący stan bytu. Rozmiar 248 B, wyrównanie do 8.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | Uchwyt bytu. |
| `kind` | `u64` | 8 | Uchwyt `registry_entry` typu bytu. |
| `uuid_most` | `u64` | 16 | Bardziej znacząca połowa UUID bytu. |
| `uuid_least` | `u64` | 24 | Mniej znacząca połowa UUID bytu. |
| `world` | `u64` | 32 | Świat, w którym znajduje się byt. |
| `vehicle` | `u64` | 40 | Uchwyt bytu, na którym jedzie dany byt, lub smoka Endu, którego częścią jest dany byt. W pozostałych przypadkach 0. |
| `x` | `f64` | 48 | Współrzędna X. |
| `y` | `f64` | 56 | Współrzędna Y stóp. |
| `z` | `f64` | 64 | Współrzędna Z. |
| `vx` | `f64` | 72 | Prędkość wzdłuż osi X w blokach na tick. Dla gracza jest to jego ostatnie przemieszczenie. |
| `vy` | `f64` | 80 | Prędkość wzdłuż osi Y w blokach na tick. |
| `vz` | `f64` | 88 | Prędkość wzdłuż osi Z w blokach na tick. |
| `min_x` | `f64` | 96 | Najmniejsza współrzędna X bryły ograniczającej byt. |
| `min_y` | `f64` | 104 | Najmniejsza współrzędna Y bryły ograniczającej byt. |
| `min_z` | `f64` | 112 | Najmniejsza współrzędna Z bryły ograniczającej byt. |
| `max_x` | `f64` | 120 | Największa współrzędna X bryły ograniczającej byt. |
| `max_y` | `f64` | 128 | Największa współrzędna Y bryły ograniczającej byt. |
| `max_z` | `f64` | 136 | Największa współrzędna Z bryły ograniczającej byt. |
| `fall_distance` | `f64` | 144 | Droga przebyta podczas spadania w blokach. |
| `yaw` | `f32` | 152 | Kąt obrotu w poziomie w stopniach. |
| `pitch` | `f32` | 156 | Kąt nachylenia w pionie w stopniach. |
| `head_yaw` | `f32` | 160 | Kąt obrotu głowy w poziomie w stopniach. |
| `eye_height` | `f32` | 164 | Wysokość oczu nad stopami. |
| `health` | `f32` | 168 | Zdrowie lub 0 dla bytu, który nie jest istotą żywą. |
| `step_height` | `f32` | 172 | Maksymalna wysokość przeszkody, na którą byt może wejść bez skoku (`maxUpStep`). |
| `age` | `i32` | 176 | Liczba ticków od powstania bytu, a w przypadku bytu przedmiotu jego wiek. |
| `id` | `i32` | 180 | Sieciowy ID bytu. |
| `flags` | `u32` | 184 | Flagi bitowe określają stan bytu. 1 – stoi na ziemi, 2 – skrada się, 4 – biegnie sprintem, 8 – płonie, 16 – jest niewidzialny, 32 – świeci, 64 – jest istotą żywą, 128 – jest graczem, 256 – zginął lub został usunięty, 512 – jest bytem przedmiotu, 1024 – znajduje się w wodzie, 2048 – jest młody, 4096 – nie podlega grawitacji, 8192 – ma pasażerów, 16384 – inne byty się z nim zderzają, 32768 – inne byty go popychają, 65536 – jest obserwatorem, 131072 – ogień nie zadaje mu obrażeń, 262144 – tłoki go ignorują (`PushReaction.IGNORE_ENTITY`, pozostałe byty przesuwają), 524288 – przenika przez bloki (`noPhysics`), 1048576 – szybuje, 2097152 – ma oczy pod wodą, 4194304 – znajduje się w lawie, 8388608 – jest częścią smoka Endu. Skradający się byt nie odbija się też od podłoża. |
| `item` | `u32` | 188 | Dla bytu przedmiotu jest to ID przedmiotu nadany w czasie działania gry, w pozostałych przypadkach 0. |
| `xo` | `f64` | 192 | Współrzędna X na początku ostatniego ticka bytu. |
| `yo` | `f64` | 200 | Współrzędna Y na początku ostatniego ticka bytu. |
| `zo` | `f64` | 208 | Współrzędna Z na początku ostatniego ticka bytu. |
| `leash_holder` | `u64` | 216 | Byt trzymający smycz lub 0. |
| `xxa` | `f32` | 224 | Wartość sterująca samodzielnym ruchem bytu w lewo (`xxa`). Wynosi 0 dla bytów, które nie poruszają się w ten sposób, oraz dla graczy, których ruchem sterują klienci. |
| `zza` | `f32` | 228 | Wartość sterująca samodzielnym ruchem bytu do przodu (`zza`), analogicznie do `xxa`. |
| `step_base` | `f32` | 232 | Bazowa wartość atrybutu wysokości kroku, którą ustawia `live_entity_set`. Dla bytu bez atrybutów jest to `step_height`. |
| `air` | `i32` | 236 | Zapas powietrza w tickach. |
| `no_action_time` | `i32` | 240 | Liczba ticków bezczynności moba według `getNoActionTime`. |
| `category` | `u32` | 244 | Kategoria mobów przypisana do tego typu bytu (0 – potwory, 1 – stworzenia, 2 – stworzenia otoczenia, 3 – aksolotle, 4 – podziemne stworzenia wodne, 5 – stworzenia wodne, 6 – stworzenia otoczenia wodnego, 7 – pozostałe). Wszystkie kategorie poza pierwszą są przyjazne. |

### LivePlayer

Bieżący stan gracza. Rozmiar 112 B, wyrównanie do 8.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `player` | `u64` | 0 | Uchwyt gracza. |
| `entity` | `u64` | 8 | Uchwyt bytu gracza. |
| `connection` | `u64` | 16 | Uchwyt połączenia gracza. |
| `world` | `u64` | 24 | Świat, w którym znajduje się gracz. |
| `x` | `f64` | 32 | Współrzędna X. |
| `y` | `f64` | 40 | Współrzędna Y stóp. |
| `z` | `f64` | 48 | Współrzędna Z. |
| `eye_y` | `f64` | 56 | Współrzędna Y oczu gracza. |
| `block_reach` | `f64` | 64 | Zasięg interakcji gracza z blokami. |
| `entity_reach` | `f64` | 72 | Zasięg interakcji gracza z bytami. |
| `yaw` | `f32` | 80 | Kąt obrotu w poziomie w stopniach. |
| `pitch` | `f32` | 84 | Kąt nachylenia w pionie w stopniach. |
| `game_mode` | `u32` | 88 | Tryb gry gracza (`GameMode`). |
| `selected` | `u32` | 92 | Wybrany slot paska szybkiego dostępu od 0 do 8. |
| `flags` | `u32` | 96 | Flagi bitowe określają stan gracza. 1 – skrada się, 2 – biegnie sprintem, 4 – stoi na ziemi, 8 – leci, 16 – może budować, 32 – nie zużywa stawianych bloków, 64 – nie może otrzymać obrażeń, 128 – pływa, 256 – jest leworęczny, 512 – nie żyje, 1024 – używa przedmiotu, 2048 – znajduje się w wodzie. |
| `food` | `i32` | 100 | Poziom najedzenia od 0 do 20. |
| `levels` | `i32` | 104 | Poziomy doświadczenia. |
| `using_ticks` | `i32` | 108 | Liczba ticków pozostałych do końca używania przedmiotu trzymanego w ręce. |

### LiveAct

Czynność wykonywana przez `live_act`, jej miejsce i wykonawca. Rozmiar 104 B, wyrównanie do 8.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `owner_most` | `u64` | 0 | Bardziej znacząca połowa UUID gracza, w którego imieniu wykonywana jest czynność, lub 0. |
| `owner_least` | `u64` | 8 | Mniej znacząca połowa tego identyfikatora. |
| `entity` | `u64` | 16 | Byt, z którym nawiązano interakcję lub który uderzono, albo 0. |
| `x` | `f64` | 24 | Współrzędna X pozycji wykonawcy. |
| `y` | `f64` | 32 | Współrzędna Y stóp wykonawcy. |
| `z` | `f64` | 40 | Współrzędna Z pozycji wykonawcy. |
| `hit_x` | `f64` | 48 | Współrzędna X punktu kliknięcia. |
| `hit_y` | `f64` | 56 | Współrzędna Y punktu kliknięcia. |
| `hit_z` | `f64` | 64 | Współrzędna Z punktu kliknięcia. |
| `yaw` | `f32` | 72 | Kierunek, w którym zwrócony jest wykonawca, w stopniach. |
| `pitch` | `f32` | 76 | Kąt nachylenia wzroku w dół w stopniach. |
| `block_x` | `i32` | 80 | Współrzędna X bloku. |
| `block_y` | `i32` | 84 | Współrzędna Y bloku. |
| `block_z` | `i32` | 88 | Współrzędna Z bloku. |
| `kind` | `u32` | 92 | Rodzaj czynności według `LiveActKind`. |
| `side` | `u32` | 96 | Ściana bloku (0 – dolna, 1 – górna, 2 – północna, 3 – południowa, 4 – zachodnia, 5 – wschodnia). |
| `flags` | `u32` | 100 | Flagi bitowe. 1 oznacza skradanie się, 2 działanie jak w trybie kreatywnym. |

### LiveMenuCall

Dane wejściowe wywołań instancji live `menu_click`, `menu_button` i `menu_close`. Rozmiar 24 B, wyrównanie do 8.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `player` | `u64` | 0 | Uchwyt gracza. |
| `window` | `u32` | 8 | Numer okna zwrócony przez `live_menu_open`. |
| `slot` | `i32` | 12 | Kliknięty slot lub -999 w przypadku kliknięcia poza menu. Dla `menu_button` jest to przycisk. |
| `button` | `i32` | 16 | Przycisk myszy, slot paska szybkiego dostępu lub etap przeciągania w postaci wysłanej przez klienta. |
| `input` | `u32` | 20 | Rodzaj interakcji z menu według `LiveMenuInput`. |

### LiveEntityCall

Początek danych wejściowych wywołań instancji live dotyczących jednego bytu. Rozmiar 32 B, wyrównanie do 8.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | Uchwyt bytu. |
| `world` | `u64` | 8 | Uchwyt świata. |
| `kind` | `u64` | 16 | Uchwyt `registry_entry` typu bytu. |
| `source` | `u64` | 24 | Sprawca w przypadku `living_drops` lub 0. |

### ExperienceStatus

Doświadczenie gracza na początku wywołania funkcji zwrotnej. Rozmiar 12 B, wyrównanie do 4.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `level` | `i32` | 0 | Bieżący poziom. |
| `progress` | `f32` | 4 | Stopień wypełnienia paska doświadczenia do następnego poziomu wyrażony jako ułamek. |
| `total` | `i32` | 8 | Zapisany licznik `XpTotal`, niezależny od poziomu i postępu. |

### WorldInfo

Wczytany świat i wysokość dostępna do budowania. Rozmiar 16 B, wyrównanie do 8.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | Uchwyt świata. |
| `min_y` | `i32` | 8 | Współrzędna Y najniższego bloku. |
| `height` | `i32` | 12 | Wysokość w blokach. Współrzędna Y najwyższego bloku wynosi `min_y + height - 1`. |

### PluginLimits

Limity zasobów dostępnych dla kodu wtyczki na tym serwerze. Rozmiar 16 B, wyrównanie do 8.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `memory_bytes` | `u64` | 0 | Maksymalna ilość pamięci w bajtach. Serwer zatrzymuje wtyczkę, jeśli potrzebuje ona więcej pamięci. |
| `stack_bytes` | `u64` | 8 | Maksymalne użycie stosu przez wywołanie w bajtach. Wartość 0 oznacza wtyczkę natywną, której wywołania korzystają ze stosu serwera. Serwer przerywa wywołanie po przekroczeniu limitu. |

### WorldState

Czas, pogoda i ustawienia wczytanego świata. Rozmiar 48 B, wyrównanie do 8.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `time` | `i64` | 0 | Liczba ticków odmierzonych przez zegar świata lub 0, jeśli świat nie ma zegara. |
| `day` | `i64` | 8 | Liczba dni zawartych w `time` lub 0, gdy `day_length` wynosi 0. |
| `dimension_type` | `u64` | 16 | Uchwyt `registry_entry` typu wymiaru świata. |
| `day_length` | `u32` | 24 | Liczba ticków na dobę według zegara świata. Standardowy zegar wymiaru Overworld odmierza 24000 ticków na dobę. Dla zegara bez podziału na dni wartość wynosi 0. |
| `moon_phase` | `u32` | 28 | 0 – pełnia, 1 – Księżyc garbaty ubywający, 2 – ostatnia kwadra, 3 – sierp ubywający, 4 – nów, 5 – sierp przybywający, 6 – pierwsza kwadra, 7 – Księżyc garbaty przybywający. |
| `difficulty` | `u32` | 32 | 0 – pokojowy, 1 – łatwy, 2 – normalny, 3 – trudny. |
| `flags` | `u32` | 36 | Bity `WorldFlag`. |
| `reserved` | `u32[2]` | 40 | Wartość zerowa. |

### BlockInfo

Właściwości stanu bloku, takie same niezależnie od miejsca, w którym się znajduje. Rozmiar 96 B, wyrównanie do 8.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `block` | `u64` | 0 | Uchwyt `registry_entry` bloku. |
| `block_entity` | `u64` | 8 | Uchwyt `registry_entry` typu bytu blokowego lub 0, jeśli blok go nie ma. |
| `fluid` | `u64` | 16 | Uchwyt `registry_entry` płynu w bloku, np. wody w zalanym bloku, lub 0 w razie braku płynu. |
| `state` | `u32` | 24 | ID stanu bloku, którego dotyczy zapytanie, nadane w czasie działania serwera. |
| `default_state` | `u32` | 28 | Domyślny stan bloku. |
| `flags` | `u32` | 32 | Bity `BlockFlag`. |
| `push` | `u32` | 36 | Wartość `PushReaction`. |
| `hardness` | `f32` | 40 | Określa, jak długo trwa zniszczenie bloku. 1.5 dla kamienia, 0 dla bloku niszczonego natychmiast, -1 dla bloku niezniszczalnego. |
| `blast_resistance` | `f32` | 44 | Odporność na wybuchy, 6 dla kamienia. |
| `light` | `u32` | 48 | Emitowane światło, od 0 do 15. |
| `opacity` | `u32` | 52 | Ilość światła, jaką blok odbiera światłu, które przez niego przechodzi, od 0 do 15. |
| `fluid_amount` | `u32` | 56 | Ilość płynu w bloku. 0 oznacza brak, a 8 źródło lub płyn spadający. |
| `ignite_odds` | `u32` | 60 | Określa, jak łatwo ogień obok bloku przenosi się na niego. 0 oznacza nigdy, 5 dotyczy desek, a 60 niskiej trawy. |
| `burn_odds` | `u32` | 64 | Określa, jak łatwo ogień obok bloku go spala. 0 oznacza nigdy, a 20 dotyczy desek. |
| `sturdy` | `u32` | 68 | Ściany, które utrzymają blok wymagający pełnej ściany, np. dźwignię, drabinę lub pochodnię na ścianie. Każdej odpowiada jeden bit. 1 oznacza dół, 2 górę, 4 północ, 8 południe, 16 zachód, 32 wschód. Stojąca pochodnia i latarnia potrzebują tylko środka ściany, więc mogą się też znajdować na płocie, który nie ma żadnego z tych bitów. |
| `item` | `u64` | 72 | Uchwyt `registry_entry` przedmiotu, którym stawia się blok, np. pochodni dla pochodni na ścianie i nasion pszenicy dla pszenicy, lub 0, jeśli takiego przedmiotu nie ma, jak w przypadku ognia i wody. |
| `slipperiness` | `f32` | 80 | Określa, jak daleko ślizgają się po bloku byty. 0.6 dla większości bloków, 0.98 dla lodu, 0.989 dla niebieskiego lodu lodowcowego. |
| `map_color` | `u32` | 84 | Podstawowy kolor bloku na mapach. 0 oznacza brak, 1 trawę, a 12 wodę. Mapa zapisuje tę wartość pomnożoną przez 4 i powiększoną o odcień od 0 do 3. |
| `reserved` | `u32[2]` | 88 | Zera. |

### TaskInfo

Oczekujące zadanie wywołującej wtyczki. Rozmiar 56 B, wyrównanie do 8.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `task` | `u64` | 0 | Uchwyt zadania. |
| `delay` | `u32` | 8 | Liczba ticków do terminu, 0 gdy termin już nadszedł. |
| `period` | `u32` | 12 | Liczba ticków między wykonaniami, 0 dla zadania jednorazowego. |
| `callback` | `u32` | 16 | Numer funkcji zwrotnej. |
| `owner` | `u32` | 20 | Rodzaj właściciela jako `TaskOwner`. |
| `uuid_most` | `u64` | 24 | Bardziej znacząca połowa UUID gracza lub bytu albo 0 przy innym właścicielu. |
| `uuid_least` | `u64` | 32 | Mniej znacząca połowa UUID gracza lub bytu albo 0 przy innym właścicielu. |
| `world` | `u64` | 40 | Uchwyt świata chunka albo 0 przy innym właścicielu i gdy świat nie jest wczytany. |
| `chunk_x` | `i32` | 48 | Współrzędna X chunka albo 0 przy innym właścicielu. |
| `chunk_z` | `i32` | 52 | Współrzędna Z chunka albo 0 przy innym właścicielu. |

### DataFolderStat

Informacje uzyskane przez `data_folder_stat`. Rozmiar 24 B, wyrównanie do 8.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `size` | `u64` | 0 | Rozmiar pliku w bajtach lub 0 dla folderu. |
| `modified` | `i64` | 8 | Czas ostatniej zmiany w milisekundach od początku 1970 roku. |
| `kind` | `u32` | 16 | Rodzaj wpisu typu `DataFolderKind`. |
| `reserved` | `u32` | 20 | Wartość zerowa. |

### GameEventInfo

Jak serwer powiadamia odbiorców o zdarzeniu w grze. Rozmiar 8 B, wyrównanie do 4.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `range` | `i32` | 0 | Promień w blokach, w którym serwer szuka sekcji z odbiorcami. Każdy odbiorca sprawdza też własny zasięg. |
| `frequency` | `i32` | 4 | Częstotliwość wibracji od 1 do 15 lub 0 dla zdarzenia bez częstotliwości wibracji. |

### LiveRaider

Udział najeźdźcy w najazdach w jego świecie. Rozmiar 32 B, wyrównanie do 8.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | Uchwyt świata, w którym obowiązuje identyfikator najazdu. |
| `raid` | `i32` | 8 | Identyfikator najazdu. Najpierw sprawdź `raid_status`, bo zero też może być identyfikatorem. |
| `wave` | `i32` | 12 | Fala, do której dołączył najeźdźca, lub zero poza najazdem. |
| `raid_status` | `u32` | 16 | Wartość `LiveRaidStatus`. Wynosi `none`, jeśli żaden najazd nie uwzględnia tego najeźdźcy. |
| `leader` | `u32` | 20 | 1, jeśli przewodzi tej fali. Dowódca patrolu nie musi dowodzić falą. |
| `active` | `u32` | 24 | 1, jeśli najazd trwa. Przez pewien czas po jego zakończeniu nadal wynosi 1, a gdy środek najazdu nie jest wczytany, wynosi 0. |
| `can_join` | `u32` | 28 | 1, jeśli mob może być rekrutowany. Liczą się też zdrowie, czas bezczynności i pozycja. |

### BlockConditions

Stan, biom i klimat w miejscu jednego wczytanego bloku. Rozmiar 24 B, wyrównanie do 8.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `biome` | `u64` | 0 | Uchwyt wpisu w rejestrze dla biomu ustalonego dokładnie w miejscu tego bloku. |
| `temperature` | `f32` | 8 | Temperatura po zastosowaniu modyfikatora biomu i poprawki wysokości względem poziomu morza w tym świecie. |
| `downfall` | `f32` | 12 | Wartość opadów dla tego samego biomu, niezależna od bieżącej pogody. |
| `state` | `u32` | 16 | Identyfikator stanu bloku w czasie działania serwera. |
| `suffocating` | `u32` | 20 | 1, jeśli blok powoduje tu duszenie, w przeciwnym razie 0. Shulkerowa skrzynia musi mieć zamknięte wieko. |

### LiveRayHit

Jedno trafienie bloku lub płynu na odcinku. Rozmiar 48 B, wyrównanie do 8.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `x` | `f64` | 0 | Współrzędna X punktu trafienia. |
| `y` | `f64` | 8 | Współrzędna Y punktu trafienia. |
| `z` | `f64` | 16 | Współrzędna Z punktu trafienia. |
| `block_x` | `i32` | 24 | Współrzędna X komórki. |
| `block_y` | `i32` | 28 | Współrzędna Y komórki. |
| `block_z` | `i32` | 32 | Współrzędna Z komórki. |
| `side` | `u32` | 36 | Trafiona ściana (0 – dolna, 1 – górna, 2 – północna, 3 – południowa, 4 – zachodnia, 5 – wschodnia). |
| `fluid` | `u32` | 40 | 1 dla płynu, 0 dla bloku. |
| `inside` | `u32` | 44 | 1, jeśli punkt w jednej tysięcznej długości pierwotnego odcinka leży wewnątrz kształtu, w przeciwnym razie 0. Przy wartości 1 ten punkt jest zwracany jako miejsce trafienia. |

### WorldVoid

Obrażenia od pustki dla żywych istot we wczytanym świecie. Rozmiar 16 B, wyrównanie do 8.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `offset` | `f64` | 0 | Wysokość względem dolnej granicy budowania. Wartości ujemne ustawiają próg obrażeń poniżej tej granicy. Wartość domyślna to -64. Obrażenia dotyczą tylko bytów poniżej progu. |
| `amount` | `f32` | 8 | Obrażenia na uderzenie przed zastosowaniem zwykłych zasad. Zero pomija uderzenie. |
| `enabled` | `u32` | 12 | 1 dla włączonej zasady, 0 dla wyłączonej. |

### SoundOptions

Opcjonalne ustawienia wariantu, kodowania i zasięgu dźwięku. Nieużywane pola ustaw na zero. Rozmiar 16 B, wyrównanie do 8.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `seed` | `i64` | 0 | Z bitem 1 użyj tego ziarna, także zera, bez pobierania liczby losowej ze świata. |
| `range` | `f32` | 8 | Z bitem 4 skończony, nieujemny promień w blokach. Wymaga bitu 2. |
| `flags` | `u32` | 12 | Bity `SoundFlag`: 1 dla ziarna, 2 dla pełnej definicji nawet przy znanym identyfikatorze i 4 dla stałego zasięgu. Inne bity są nieprawidłowe. |

### LiveProjectile

Bieżący stan pocisku. Nieużywane pola mają wartość zero. Wartości ze znakiem są zwracane tak, jak je zapisano, nawet przy nietypowych stanach liczników. Rozmiar 48 B, wyrównanie do 8.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `owner_most` | `u64` | 0 | Starsze 64 bity UUID właściciela. `flags & 1` wskazuje obecność właściciela nawet wtedy, gdy cały UUID składa się z zer. |
| `owner_least` | `u64` | 8 | Młodsze 64 bity UUID właściciela. |
| `base_damage` | `f64` | 16 | Podstawowe obrażenia strzał zwykłych i widmowych. |
| `grounded_ticks` | `i32` | 24 | Licznik znikania wbitych strzał i trójzębów. Może się wyzerować i nie mierzy wieku pocisku. |
| `glow_ticks` | `i32` | 28 | Czas świecenia po trafieniu widmową strzałą, w tickach. |
| `family` | `u32` | 32 | 1 strzała, 2 widmowa strzała, 3 trójząb, 4 rzucony obiekt (także haczyki i rakiety), 5 kula ognia (także pociski shulkera). Późniejsze wersje mogą dodać rodziny. |
| `flags` | `u32` | 36 | 1 ma właściciela, 2 opuścił właściciela, 4 wystrzelony, 8 wbity (strzały i trójzęby), 16 krytyczny (tylko strzały). |
| `pickup` | `i32` | 40 | Podnoszenie strzał i trójzębów. 0 nigdy, 1 dozwolone, 2 tylko w trybie kreatywnym. |
| `pierce` | `i32` | 44 | Poziom przeszycia strzał zwykłych i widmowych. |

### LiveArrowEdit

Wybrane zmiany zwykłej lub widmowej strzały. Niewybrane wartości są ignorowane. Rozmiar 32 B, wyrównanie do 8.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `base_damage` | `f64` | 0 | Skończona wartość od 0 do 2147483647 włącznie. |
| `fields` | `u32` | 8 | Połącz 1 podnoszenie, 2 trafienie krytyczne, 4 przeszycie, 8 podstawowe obrażenia i 16 czas świecenia. Wybierz co najmniej jedno pole i nie ustawiaj innych bitów. |
| `pickup` | `i32` | 12 | 0 nigdy, 1 dozwolone, 2 tylko w trybie kreatywnym. |
| `critical` | `u32` | 16 | 0 wyłączone, 1 włączone. |
| `pierce` | `i32` | 20 | Poziom przeszycia od 0 do 127. |
| `glow_ticks` | `i32` | 24 | Co najmniej 0 ticków, tylko dla widmowych strzał. |
| `reserved` | `u32` | 28 | Musi wynosić zero nawet wtedy, gdy inne pola są ignorowane. |

### LiveConversion

Stan jednego rodzaju przemiany żywego moba. Odliczanie może być aktywne nawet wtedy, gdy pozostało zero ticków. Rozmiar 32 B, wyrównanie do 8.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `player_most` | `u64` | 0 | Starsza połowa UUID gracza, któremu przypisano leczenie, lub zero. |
| `player_least` | `u64` | 8 | Młodsza połowa UUID gracza, któremu przypisano leczenie, lub zero. |
| `elapsed` | `i32` | 16 | Liczba ticków wystawienia na działanie wody, sypkiego śniegu lub warunków zombifikacji. Przy leczeniu wynosi zero. Po ustaniu ekspozycji może wynosić -1. |
| `remaining` | `i32` | 20 | Liczba ticków pozostałych do końca odliczania lub -1, gdy odliczanie jest nieaktywne albo chodzi o zombifikację. |
| `flags` | `u32` | 24 | Bity 1 trwa przemiana, 2 odporność na zombifikację, 4 wyłączona SI, 8 przypisany gracz leczący, 16 wystawienie na działanie otoczenia. Przy zombifikacji bit aktywności oznacza, że mob spełnia warunki w tym miejscu i w tej chwili. |
| `reserved` | `u32` | 28 | Zero. |

### LiveConversionEdit

Zmienia wybrane pola jednego rodzaju przemiany. Pozostałe pola muszą mieć wartość zero. Rozmiar 24 B, wyrównanie do 8.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `player_most` | `u64` | 0 | Starsza połowa UUID gracza, któremu przypisano leczenie. |
| `player_least` | `u64` | 8 | Młodsza połowa UUID gracza, któremu przypisano leczenie. |
| `ticks` | `i32` | 16 | Liczba ticków odliczania. Wartość -1 zatrzymuje odliczanie i zeruje czas ekspozycji. Przy zombifikacji podaj od 0 do 300 ticków, które już upłynęły. |
| `fields` | `u32` | 20 | Bity 1 ustaw ticki, 2 przypisz lub usuń gracza leczącego, 4 gracz przypisany, 8 ustaw odporność, 16 odporny, 32 rozpocznij leczenie bez dźwięku. Leczenie zachowuje przypisanie gracza tylko podczas aktywnego odliczania. |

### LiveMobTimer

Jeden licznik czasu moba. Znaczenie ticków zależy od rodzaju licznika. Rozmiar 8 B, wyrównanie do 4.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `ticks` | `i32` | 0 | Ticki pozostałe do końca życia dręczyciela, ticki przeżyte przez endermita lub czas oczekiwania na powielenie się otuszka. |
| `flags` | `u32` | 4 | Bity 1 licznik obecny, 2 wymagana trwałość, 4 otuszek może się powielić, 8 SI wyłączona. Dręczyciel bez limitu życia zwraca zero ticków i zeruje bit 1. |

### LiveCreeperFuse

Stan lontu creepera przed następnym tickiem. Rozmiar 24 B, wyrównanie do 4.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `elapsed` | `i32` | 0 | Liczba ticków, przez które creeper już pęczniał. Przy krótkim loncie po upadku wartość może być ujemna. |
| `duration` | `i32` | 4 | Liczba ticków, po której creeper wybucha. |
| `radius` | `i32` | 8 | Podstawowy promień wybuchu przed podwojeniem przez naładowanie. |
| `direction` | `i32` | 12 | Wskazuje, czy creeper pęcznieje, czy się kurczy. |
| `flags` | `u32` | 16 | Bity 1 lont zapalony, 2 creeper naładowany, 4 SI wyłączona. |
| `reserved` | `u32` | 20 | Zero. |

### LiveCreeperEdit

Zmienia stan lontu creepera na miejscu. Pominięte pola muszą mieć wartość zero. Rozmiar 16 B, wyrównanie do 4.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `elapsed` | `i32` | 0 | Liczba ticków, które upłynęły, od zera do nowego czasu palenia włącznie. |
| `duration` | `i32` | 4 | Czas palenia lontu od 1 do 32767 ticków. |
| `radius` | `i32` | 8 | Podstawowy promień od 0 do 64. |
| `fields` | `u32` | 12 | Bity 1 ustaw czas, który upłynął, 2 ustaw czas palenia, 4 ustaw promień, 8 ustaw zapłon, 16 lont zapalony, 32 ustaw naładowanie, 64 creeper naładowany. Po zgaszeniu lontu creeper zaczyna się kurczyć. |

### LiveBeeTimers

Liczniki i flagi pszczoły przed następnym tickiem. Rozmiar 24 B, wyrównanie do 4.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `without_nectar` | `i32` | 0 | Ticki bez nektaru od zapylenia. |
| `hive_delay` | `i32` | 4 | Ticki, po których pszczoła może wejść do ula. |
| `crops` | `i32` | 8 | Liczba upraw, których wzrost pszczoła przyspieszyła od zapylenia. |
| `since_sting` | `i32` | 12 | Ticki od użądlenia. |
| `anger_ticks` | `i32` | 16 | Pozostały czas gniewu w tickach, najwyżej 2147483647. |
| `flags` | `u32` | 20 | Bity 1 ma nektar, 2 już użądliła, 4 obraca się, 8 zapyla, 16 SI wyłączona. |

### LiveBeeEdit

Zmienia razem liczniki i flagi pszczoły. Niewybrane pola muszą mieć wartość zero. Rozmiar 24 B, wyrównanie do 4.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `without_nectar` | `i32` | 0 | Nieujemna liczba ticków bez nektaru. Podaj zero, jeśli po zmianie pszczoła będzie miała nektar. |
| `hive_delay` | `i32` | 4 | Nieujemny czas oczekiwania na wejście do ula. |
| `crops` | `i32` | 8 | Nieujemna liczba upraw. |
| `since_sting` | `i32` | 12 | Liczba ticków od użądlenia, od 0 do 1200. |
| `anger_ticks` | `i32` | 16 | Nieujemna liczba ticków gniewu. Zero kończy gniew, a pszczoła z włączoną SI porzuca cel w następnym ticku. |
| `fields` | `u32` | 20 | Bity 1 ustaw ticki bez nektaru, 2 ustaw czas oczekiwania na wejście do ula, 4 ustaw liczbę upraw, 8 ustaw ticki od użądlenia, 16 ustaw gniew, 32 ustaw stan nektaru, 64 ma nektar, 128 ustaw stan użądlenia, 256 już użądliła. |

### LiveRaid

Najazd w świecie. Rozmiar 64 B, wyrównanie do 8.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `ticks` | `i64` | 0 | Od ilu ticków trwa. |
| `id` | `i32` | 8 | Jego identyfikator w świecie. Może nim być zero. |
| `raid_status` | `u32` | 12 | Wartość `LiveRaidStatus`. |
| `x` | `i32` | 16 | X jego środka. |
| `y` | `i32` | 20 | Y jego środka. |
| `z` | `i32` | 24 | Z jego środka. |
| `omen` | `i32` | 28 | Poziom omenu, od 0 do 5. |
| `waves` | `i32` | 32 | Ile fal ma przed falą dodatkową. |
| `spawned` | `i32` | 36 | Ile fal już nadeszło, razem z dodatkową. |
| `raiders` | `i32` | 40 | Ilu najeźdźców bierze w nim udział. |
| `heroes` | `i32` | 44 | Ilu graczy zwraca `live_raid_heroes`. |
| `health` | `f32` | 48 | Łączne zdrowie jego wczytanych najeźdźców. |
| `started` | `u32` | 52 | 1, gdy zaczął już wysyłać fale. |
| `active` | `u32` | 56 | 1, dopóki jego środek jest wczytany. |
| `bonus` | `u32` | 60 | 1, jeśli ma falę dodatkową. |

### BlockSignals

Sygnały redstone przy bloku. Każde pole ma 4 bity na stronę, o wartości od 0 do 15: dół w 4 najniższych, potem góra, północ, południe, zachód i wschód. Rozmiar 16 B, wyrównanie do 4.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `received` | `u32` | 0 | Sygnał, który blok po danej stronie daje temu blokowi. |
| `direct` | `u32` | 4 | Moc, którą blok po danej stronie bezpośrednio zasila ten blok, tak jak przekaźnik blok przed sobą. |
| `given` | `u32` | 8 | Sygnał, który ten blok daje blokowi po danej stronie. |
| `dust` | `u32` | 12 | Moc przewodu redstone po danej stronie, 0 dla każdego innego bloku. |

### ServerPlaySettings

Ustawienia gry na serwerze. Dla każdego przełącznika 1 oznacza włączenie, a 0 wyłączenie. Rozmiar 88 B, wyrównanie do 4.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `view_distance` | `i32` | 0 | Skonfigurowana odległość renderowania w chunkach. |
| `active_view_distance` | `i32` | 4 | Odległość renderowania używana przez serwer z uwzględnieniem wymuszonego promienia. |
| `simulation_distance` | `i32` | 8 | Odległość symulacji w chunkach. |
| `idle_minutes` | `i32` | 12 | Limit bezczynności w minutach. |
| `pause_seconds` | `i32` | 16 | Liczba sekund do wstrzymania pustego serwera. |
| `spawn_radius` | `i32` | 20 | Promień ochrony punktu odrodzenia w blokach. |
| `max_world_size` | `i32` | 24 | Bezwzględny limit granicy świata w blokach. |
| `max_chained_updates` | `i32` | 28 | Limit łańcuchowych aktualizacji sąsiednich bloków. |
| `entity_range_percent` | `i32` | 32 | Zasięg rozsyłania danych o bytach w procentach. |
| `game_mode` | `i32` | 36 | Aktualny domyślny tryb gry (`GameMode`). |
| `difficulty` | `i32` | 40 | Poziom trudności od 0 (pokojowy) do 3 (trudny). |
| `allow_flight` | `u32` | 44 | Zezwalaj na latanie. |
| `force_game_mode` | `u32` | 48 | Wymuszaj domyślny tryb gry przy dołączaniu. |
| `hardcore` | `u32` | 52 | Tryb hardcore. |
| `generate_structures` | `u32` | 56 | Generuj struktury. |
| `hide_online_players` | `u32` | 60 | Ukrywaj graczy online w odpowiedziach na pytania o stan serwera. |
| `accept_transfers` | `u32` | 64 | Przyjmuj transfery. |
| `use_allowlist` | `u32` | 68 | Korzystaj z listy dozwolonych graczy. |
| `enforce_allowlist` | `u32` | 72 | Sprawdzaj graczy ponownie po zmianie listy dozwolonych graczy. |
| `secure_profiles` | `u32` | 76 | Skonfigurowana wartość `enforce-secure-profile`. |
| `status_replies` | `u32` | 80 | Odpowiadaj na pytania o stan serwera. |
| `log_ips` | `u32` | 84 | Zapisuj adresy sieciowe w dzienniku. |

### LoadedChunkCounts

Statystyki w pełni wczytanych chunków jednego świata. Rozmiar 20 B, wyrównanie do 4.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `chunks` | `u32` | 0 | Liczba w pełni wczytanych chunków. |
| `block_entities` | `u32` | 4 | Liczba różnych pozycji bytów blokowych, w tym tych, które czekają na wczytanie. |
| `pending` | `u32` | 8 | Ile z tych pozycji nadal czeka na wczytanie. |
| `tickers` | `u32` | 12 | Ile pozycji ma przypisaną funkcję aktualizacji co tick. |
| `eligible` | `u32` | 16 | Ile przypisanych funkcji aktualizacji spełnia warunki dotyczące chunka, granicy świata i kwarantanny. Funkcja może nadal być uśpiona. |

### MiningPreview

Jak przedmiot trzymany w ręce wydobywa blok. Nie sprawdza uprawnień, zasięgu ani łupów. Rozmiar 32 B, wyrównanie do 4.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `state` | `u32` | 0 | Stan bloku użyty w obliczeniach. |
| `base_speed` | `f32` | 4 | Szybkość wynikająca z reguł narzędzia przed zastosowaniem modyfikatorów gracza. |
| `speed` | `f32` | 8 | Szybkość po uwzględnieniu atrybutów, efektów oraz tego, czy gracz jest w wodzie i czy stoi na ziemi. |
| `progress` | `f32` | 12 | Postęp niszczenia bloku w ciągu jednego ticka w trybie przetrwania, od zera do jednego. Dla niezniszczalnych bloków wynosi zero. |
| `damage_per_block` | `i32` | 16 | Zużycie trwałości określone przez komponent narzędzia lub -1, jeśli go brakuje. |
| `needs_tool` | `u32` | 20 | Jeden, jeśli do uzyskania przedmiotów z bloku potrzebne jest odpowiednie narzędzie. |
| `correct_for_drops` | `u32` | 24 | Jeden, jeśli pierwsza pasująca reguła określająca przydatność narzędzia pozwala uzyskać przedmioty z bloku. |
| `creative` | `u32` | 28 | Jeden, jeśli komponent narzędzia pozwala niszczyć bloki w trybie kreatywnym. |

### LivingRecovery

Strzały, żądła i ochrona żywego bytu przed kolejnymi trafieniami. Czas jest odliczany w tickach tego bytu. Rozmiar 24 B, wyrównanie do 4.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `arrows` | `i32` | 0 | Liczba strzał tkwiących w ciele. |
| `arrow_ticks` | `i32` | 4 | Liczba ticków do wypadnięcia strzały. Jeśli w ciele tkwią strzały, zero rozpoczyna nowe odliczanie. |
| `stingers` | `i32` | 8 | Liczba pszczelich żądeł tkwiących w ciele. |
| `stinger_ticks` | `i32` | 12 | Liczba ticków do wypadnięcia żądła. Jeśli w ciele tkwią żądła, zero rozpoczyna nowe odliczanie. |
| `damage_cooldown` | `i32` | 16 | Pozostały czas odnowienia po obrażeniach w tickach. |
| `last_hurt` | `f32` | 20 | Próg obrażeń przy kolejnym trafieniu. Może się różnić od liczby utraconych punktów zdrowia. |

### RecoveryPatch

Zmiany stanu regeneracji żywego bytu stosowane jednocześnie. Niewybrane wartości pozostaw wyzerowane. Rozmiar 28 B, wyrównanie do 4.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `fields` | `u32` | 0 | Ustaw bity 1 dla liczby strzał, 2 dla czasu strzał, 4 dla liczby żądeł, 8 dla czasu żądeł, 16 dla czasu odnowienia po obrażeniach i 32 dla progu kolejnego trafienia. Wybierz co najmniej jedno pole. |
| `arrows` | `i32` | 4 | Nowa liczba strzał, od 0 do 30. Zmiana samej liczby zachowuje czas odliczania. |
| `arrow_ticks` | `i32` | 8 | Nowy czas odliczania dla strzał w tickach, równy zeru lub większy. |
| `stingers` | `i32` | 12 | Nowa liczba żądeł, od 0 do 30. Zmiana samej liczby zachowuje czas odliczania. |
| `stinger_ticks` | `i32` | 16 | Nowy czas odliczania dla żądeł w tickach, równy zeru lub większy. |
| `damage_cooldown` | `i32` | 20 | Nowy czas odnowienia po obrażeniach w tickach, równy zeru lub większy. |
| `last_hurt` | `f32` | 24 | Nowy próg, skończony i nieujemny. |

### HitSource

Reguły i pozycja źródła obrażeń dla trafienia, które wywołało to zdarzenie. Rozmiar 32 B, wyrównanie do 8.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `x` | `f64` | 0 | Współrzędna X lub zero, gdy pozycja źródła nie jest widoczna. |
| `y` | `f64` | 8 | Współrzędna Y lub zero, gdy pozycja źródła nie jest widoczna. |
| `z` | `f64` | 16 | Współrzędna Z lub zero, gdy pozycja źródła nie jest widoczna. |
| `flags` | `u32` | 24 | Dziesięć najmniej znaczących bitów odpowiada polom `DamageSource`. Bit 1024 oznacza jawnie podaną pozycję. Bit 2048 oznacza, że byt trafiający bezpośrednio różni się od sprawcy obrażeń. |
| `exhaustion` | `f32` | 28 | Wyczerpanie związane z głodem dla tego typu obrażeń przed zastosowaniem reguł gracza. |

### FishingHook

Haczyk wędki w obecnym stanie. Liczniki są w tickach i podane tak, jak ma je haczyk, więc ten, który nie biegnie, może być zerem lub liczbą ujemną. Rozmiar 88 B, wyrównanie do 8.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `owner_most` | `u64` | 0 | Górne 64 bity UUID wędkarza, które pozostaje także pod jego nieobecność. `flags & 1` oznacza, że UUID jest podany, nawet jeśli składa się z samych zer. |
| `owner_least` | `u64` | 8 | Dolne 64 bity UUID wędkarza. |
| `caught` | `u64` | 16 | Uchwyt bytu na haczyku lub 0. Gdy ustawiono `flags & 2`, 0 oznacza, że byt jest w innym regionie lub już nie istnieje. To, co już nie istnieje, haczyk puszcza w następnym ticku. |
| `state` | `u32` | 24 | Co robi haczyk, wartość `FishingHookState`. |
| `timer` | `u32` | 28 | Trwające odliczanie, wartość `FishingHookTimer`. |
| `wait` | `i32` | 32 | Liczba ticków, zanim ryba zacznie się zbliżać. |
| `approach` | `i32` | 36 | Liczba ticków, zanim zbliżająca się ryba zacznie brać. |
| `bite` | `i32` | 40 | Liczba ticków do ucieczki ryby. |
| `out_of_water` | `i32` | 44 | Liczba ticków, które unoszący się haczyk spędził ostatnio poza wodą, najwyżej 10. Każdy tick z powrotem w wodzie odejmuje jeden. |
| `luck` | `i32` | 48 | Premia do szczęścia, jaką wędka miała przy zarzuceniu. |
| `lure` | `i32` | 52 | Liczba ticków, o które wędka skraca każde oczekiwanie, według stanu przy zarzuceniu. |
| `fish_angle` | `f32` | 56 | Gdzie jest zbliżająca się ryba, w stopniach, które mogą przekroczyć 360 w obie strony. Jest `approach / 10` bloków od haczyka, razy sinus wzdłuż X i cosinus wzdłuż Z. |
| `flags` | `u32` | 60 | Bity: 1 podano UUID wędkarza, 2 byt na haczyku, 4 branie, tak jak widzą je klienci, 8 otwarta woda, 16 Przynęta skraca oczekiwania, 32 deszcz przyspiesza rybę, 64 zadaszenie ją spowalnia. Gra sprawdza wodę tylko wtedy, gdy ryba się zbliża lub bierze. Po nieudanym teście bit 8 pozostaje wyłączony, dopóki ta ryba nie zniknie. |
| `wait_min` | `i32` | 64 | Najkrótsze możliwe następne oczekiwanie, w tickach przed odjęciem `lure`. Wartość gry to 100. |
| `wait_max` | `i32` | 68 | Najdłuższe możliwe następne oczekiwanie. Wartość gry to 600. |
| `approach_min` | `i32` | 72 | Najkrótsze możliwe następne zbliżanie się, w tickach. Wartość gry to 20. |
| `approach_max` | `i32` | 76 | Najdłuższe możliwe następne zbliżanie się. Wartość gry to 80. |
| `angle_min` | `f32` | 80 | Pierwszy kąt, od którego może ruszyć następna ryba, w stopniach jak w `fish_angle`. Wartość gry to 0. |
| `angle_max` | `f32` | 84 | Ostatni kąt, od którego może ruszyć następna ryba. Wartość gry to 360. |

### LiveHookEdit

Wybiera, z czego rzut losuje późniejsze oczekiwania i zbliżania się. Niewybrane pola muszą być zerami. Rozmiar 28 B, wyrównanie do 4.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `wait_min` | `i32` | 0 | Najkrótsze oczekiwanie w tickach przed odjęciem Przynęty, co najmniej 1. |
| `wait_max` | `i32` | 4 | Najdłuższe oczekiwanie, co najmniej `wait_min`. Jeśli Przynęta skraca oczekiwania, musi być większe niż `lure` wędki. |
| `approach_min` | `i32` | 8 | Najkrótsze zbliżanie się w tickach, co najmniej 1. |
| `approach_max` | `i32` | 12 | Najdłuższe zbliżanie się, od `approach_min` do 80. |
| `angle_min` | `f32` | 16 | Pierwszy kąt, od którego może ruszyć ryba, w stopniach, co najmniej -360. 0 to południe, a 90 to wschód. |
| `angle_max` | `f32` | 20 | Ostatni kąt, od którego może ruszyć ryba, od `angle_min` do 360. |
| `fields` | `u32` | 24 | Bity 1 ustaw oczekiwania, 2 ustaw zbliżania się, 4 ustaw kąty, 8 ustaw Przynętę, 16 Przynęta skraca oczekiwania, 32 ustaw deszcz, 64 deszcz przyspiesza rybę, 128 ustaw niebo, 256 zadaszenie spowalnia rybę. |

### PlayerCounters

Wartości, które serwer liczy dla gracza. Rozmiar 40 B, wyrównanie do 8.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `idle_ms` | `i64` | 0 | Milisekundy od ostatniej czynności gracza, liczone tak jak dla `player-idle-timeout`. |
| `attack_ticks` | `i32` | 8 | Ticki od chwili, gdy siła ataku zaczęła się liczyć od nowa. |
| `attack_period` | `f32` | 12 | Ticki do pełnego ataku przy bieżącej szybkości ataku. Nieskończoność przy szybkości 0. |
| `experience_cooldown` | `i32` | 16 | Ticki do chwili, gdy gracz może zebrać następną kulę doświadczenia. Wartość ujemna uniemożliwia zbieranie kul, dopóki się jej nie zmieni. Wraca do 0 po odrodzeniu, przy dołączeniu i po hot restarcie. |
| `exhaustion` | `f32` | 20 | Wyczerpanie z głodu. Powyżej 4 następny tick odejmuje 4 i zużywa punkt nasycenia, a gdy go brak, punkt głodu. |
| `food_timer` | `i32` | 24 | Ticki naliczone do następnego leczenia jedzeniem lub obrażeń z głodu. Tylko do odczytu. |
| `warning_level` | `i32` | 28 | Ostrzeżenia sculkowych wrzeszczydeł, od 0 do 4. |
| `since_warning` | `i32` | 32 | Ticki od ostatniego ostrzeżenia. Przy 12000 poziom spada o 1, a liczenie zaczyna się od nowa. |
| `warning_cooldown` | `i32` | 36 | Ticki do chwili, gdy wrzeszczydło może znów ostrzec gracza. |

### PlayerCountersEdit

Zmienia razem kilka liczników gracza. Niewybrane pola muszą być zerowe. Rozmiar 24 B, wyrównanie do 4.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `experience_cooldown` | `i32` | 0 | Ticki do chwili, gdy gracz może zebrać następną kulę doświadczenia. Wartość ujemna uniemożliwia zbieranie kul, dopóki się jej nie zmieni. Wraca do 0 po odrodzeniu, przy dołączeniu i po hot restarcie. |
| `exhaustion` | `f32` | 4 | Wyczerpanie z głodu, od 0 do 40. |
| `warning_level` | `i32` | 8 | Ostrzeżenia wrzeszczydeł, od 0 do 4. |
| `since_warning` | `i32` | 12 | Ticki od ostatniego ostrzeżenia, co najmniej 0. |
| `warning_cooldown` | `i32` | 16 | Ticki do chwili, gdy wrzeszczydło może znów ostrzec gracza, co najmniej 0. |
| `fields` | `u32` | 20 | Bity 1 zaczyna atak od nowa, 2 uznaje gracza za aktywnego teraz, 4 ustawia oczekiwanie na doświadczenie, 8 ustawia wyczerpanie, 16 ustawia poziom ostrzeżeń, 32 ustawia ticki od ostrzeżenia, 64 ustawia oczekiwanie na ostrzeżenie, 128 na koniec ostrzega jak wrzeszczydło, z wyjątkiem czasu oczekiwania. |

### FoodRates

Jak często jedzenie leczy gracza, a głód zadaje mu obrażenia, w tickach. Rozmiar 12 B, wyrównanie do 4.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `saturated_heal_period` | `i32` | 0 | Ticki między leczeniami przy poziomie głodu 20, dopóki zostało nasycenie. Co najmniej 1, zwykle 10. |
| `heal_period` | `i32` | 4 | Ticki między pozostałymi leczeniami, które wymagają poziomu głodu 18 lub więcej. Co najmniej 1, zwykle 80. |
| `starve_period` | `i32` | 8 | Ticki między obrażeniami przy poziomie głodu 0. Co najmniej 1, zwykle 80. Obrażenia wcześniej niż 10 ticków po poprzednich nic nie robią. |

### MobNavigation

Sposób, w jaki mob znajduje swoje trasy i nimi podąża. Rozmiar 24 B, wyrównanie do 8.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `flags` | `u32` | 0 | Flaga 1 oznacza, że mob może unosić się na wodzie, 2 że może otwierać drzwi, 4 że może przechodzić przez otwarte drzwi, a 8 że jest na trasie. |
| `way` | `u32` | 4 | Sposób poruszania się: 0 chodzi, 1 chodzi i się wspina, 2 chodzi i pływa, 3 lata, 4 pływa. |
| `most_nodes` | `i32` | 8 | Największa liczba węzłów, które odwiedza jedno wyszukiwanie. |
| `length` | `f32` | 12 | Jak daleko może prowadzić trasa, w blokach. |
| `speed` | `f64` | 16 | Modyfikator prędkości, z którym mob ostatnio szedł trasą. Wartość 1 oznacza zwykłą prędkość chodzenia moba. |

### MobBehavior

Jak mob zachowuje się samodzielnie. Rozmiar 16 B, wyrównanie do 4.

| Pole | Typ | Przesunięcie | Znaczenie |
| --- | --- | --- | --- |
| `flags` | `u32` | 0 | Flaga 1 oznacza, że mob działa samodzielnie, o ile nie ma `NoAI`, 2 że stoi w świetle dnia, które by go podpaliło, gdyby mógł płonąć, a 4 że znika na poziomie pokojowym. |
| `peaceful` | `u32` | 4 | Co wtyczka wybrała dla niego na poziomie pokojowym: 0 nic, więc decyduje jego typ, 1 znika, 2 zostaje. |
| `head_turn` | `f32` | 8 | O ile stopni jego głowa obraca się w każdym ticku, gdy na coś patrzy. |
| `head_tilt` | `f32` | 12 | O ile stopni najwyżej patrzy w górę lub w dół. |
