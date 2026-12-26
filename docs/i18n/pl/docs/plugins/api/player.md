---
title: Gracze
description: Wyszukuj graczy, odczytuj ich nazwy i pozycje, wysyłaj im wiadomości, teleportuj ich, lecz i zmieniaj ich stan.
---

# Gracze

Wygenerowano za pomocą tools/gen_plugin_abi.calx na podstawie plugins/api/v1/calcite_v1.toml. Nie edytuj.

Dostęp do graczy przez uchwyty, w tym do ich nazw, pozycji, wiadomości, teleportacji, trybów gry i połączeń.

## player_by_uuid

Wyszukuje po UUID gracza znanego serwerowi, niezależnie od tego, czy jest online.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 25 | 1.0 | region, global, net, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_by_uuid(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len, uint64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | UUID. |

Wynik: [`handle:player`](README.md#handles). Gracz.

## player_by_name

Wyszukuje gracza znanego serwerowi po nazwie, bez rozróżniania wielkości liter.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 26 | 1.0 | region, global, net, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_by_name(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `name` | `str` | Nazwa. |

Wynik: [`handle:player`](README.md#handles). Gracz.

## player_name

Nazwa gracza.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 27 | 1.0 | region, global, net, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_name(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz. |

Wynik: `str`. Nazwa.

## player_uuid

UUID gracza.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 28 | 1.0 | region, global, net, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_uuid(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz. |

Wynik: [`layout:Uuid`](types.md#uuid). UUID.

## player_online

Czy gracz był online na początku tego ticka.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 29 | 1.0 | region, global, net, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_online(uint64_t ctx, uint64_t player);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz. |

Zwraca 1 dla odpowiedzi twierdzącej i 0 dla przeczącej.

## player_send

Wysyła graczowi wiadomość systemową lub wyświetla wiersz tekstu nad paskiem szybkiego dostępu.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 30 | 1.0 | region, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_send(uint64_t ctx, uint64_t player, const uint8_t* text_ptr, size_t text_len, uint32_t overlay);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz w tym regionie. |
| `text` | `bytes` | Wiadomość jako komponent tekstowy NBT. |
| `overlay` | `bool` | Czy wyświetlić wiadomość nad paskiem szybkiego dostępu zamiast na czacie. |

W razie powodzenia zwraca 0.

## player_location

Pozycja gracza i kierunek, w którym patrzy.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 31 | 1.0 | region, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_location(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz w tym regionie. |

Wynik: [`layout:Location`](types.md#location). Położenie.

## player_teleport

Zleca teleportację gracza. W obrębie regionu teleportacja następuje natychmiast. W przeciwnym razie serwer przekazuje gracza do nowego regionu przy barierze synchronizacji po wczytaniu docelowych chunków.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 32 | 1.0 | region, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_teleport(uint64_t ctx, uint64_t player, const uint8_t* to_ptr, size_t to_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz w tym regionie. |
| `to` | [`layout:Location`](types.md#location) | Miejsce docelowe. |

W razie powodzenia zwraca 0.

## player_game_mode

Tryb gry gracza.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 33 | 1.0 | region, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_game_mode(uint64_t ctx, uint64_t player, uint32_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz w tym regionie. |

Wynik: [`enum:GameMode`](types.md#gamemode). Tryb gry.

## player_set_game_mode

Zmienia tryb gry gracza tak jak `/gamemode`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 34 | 1.0 | region, server, live | `player_admin` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_set_game_mode(uint64_t ctx, uint64_t player, uint32_t mode);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz w tym regionie. |
| `mode` | [`enum:GameMode`](types.md#gamemode) | Nowy tryb gry. |

W razie powodzenia zwraca 0.

## player_kick

Rozłącza gracza z podaniem powodu. Host jeszcze nie obsługuje tej funkcji, więc zwraca ona `unsupported`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 35 | 1.0 | region, net, server, live | `player_admin` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_kick(uint64_t ctx, uint64_t player, const uint8_t* reason_ptr, size_t reason_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz. |
| `reason` | `bytes` | Powód jako komponent tekstowy NBT. |

W razie powodzenia zwraca 0.

## player_locale

Język ustawiony w kliencie gracza.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 36 | 1.0 | region, net, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_locale(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz. |

Wynik: `str`. Kod języka i regionu, np. `en_us`.

## player_inventory

Własny ekwipunek gracza ma 41 slotów. Sloty od 0 do 8 to pasek szybkiego dostępu, od 9 do 35 to pozostała część ekwipunku, od 36 do 39 to kolejno stopy, nogi, tułów i głowa, a 40 to druga ręka. Zmiany wchodzą w życie po zakończeniu wywołania.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 37 | 1.0 | region, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_inventory(uint64_t ctx, uint64_t player, uint64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz w tym regionie. |

Wynik: [`handle:inventory`](README.md#handles). Ekwipunek dostępny na czas tego wywołania.

## player_connection

Połączenie gracza do przesyłania niestandardowych danych i surowych pakietów.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 38 | 1.0 | region, net, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_connection(uint64_t ctx, uint64_t player, uint64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz. |

Wynik: [`handle:connection`](README.md#handles). Połączenie.

## player_transfer

Przenosi gracza na inny serwer tak jak `/transfer`. Zlecenie trafia do kolejki. Po zakończeniu funkcji obsługi lub funkcji zwrotnej, która zleciła przeniesienie, wyzwalane jest zdarzenie `player_transfer`, tak jak w przypadku `/transfer`. Anulowanie zdarzenia anuluje przeniesienie. Wtyczka zlecająca przeniesienie poznaje wynik we własnej funkcji obsługi zdarzenia `player_transfer`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 39 | 1.0 | region, server, live | `player_admin` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_transfer(uint64_t ctx, uint64_t player, const uint8_t* server_ptr, size_t server_len, uint32_t port);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz w tym regionie. |
| `server` | `str` | Nazwa hosta lub adres serwera. |
| `port` | `u32` | Port serwera. |

W razie powodzenia zwraca 0.

## team_create

Dodaje do kolejki utworzenie trwałej drużyny na tablicy wyników, jeśli taka drużyna jeszcze nie istnieje.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 137 | 1.0 | global, region, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_team_create(uint64_t ctx, const uint8_t* team_ptr, size_t team_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `team` | `str` | Nazwa drużyny o długości od 1 do 16 znaków. Dozwolone są litery ASCII, cyfry, kropki, podkreślenia i łączniki. |

W razie powodzenia zwraca 0.

## team_remove

Dodaje do kolejki usunięcie rzeczywistej drużyny wraz z przypisaniami jej członków, jeśli drużyna istnieje.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 138 | 1.0 | global, region, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_team_remove(uint64_t ctx, const uint8_t* team_ptr, size_t team_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `team` | `str` | Nazwa drużyny. |

W razie powodzenia zwraca 0.

## team_format

Dodaje do kolejki zmianę formatowania rzeczywistej drużyny. Nieistniejące drużyny są pomijane. Pozostałe ustawienia drużyny pozostają bez zmian.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 139 | 1.0 | global, region, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_team_format(uint64_t ctx, const uint8_t* team_ptr, size_t team_len, int32_t color, const uint8_t* prefix_ptr, size_t prefix_len, const uint8_t* suffix_ptr, size_t suffix_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `team` | `str` | Nazwa drużyny. |
| `color` | `i32` | Kolor z podstawowej wersji gry od 0 do 15 lub -1, aby przywrócić domyślny kolor. |
| `prefix` | `str` | Tekst ze znacznikami przed nazwą każdego członka drużyny, do 256 bajtów. |
| `suffix` | `str` | Tekst ze znacznikami po nazwie każdego członka drużyny, do 256 bajtów. |

W razie powodzenia zwraca 0.

## player_set_team

Dodaje do kolejki zmianę faktycznej przynależności do drużyny. Nowa drużyna zastępuje poprzednią. Nieistniejące drużyny są pomijane.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 140 | 1.0 | global, region, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_set_team(uint64_t ctx, uint64_t player, const uint8_t* team_ptr, size_t team_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz online. |
| `team` | `str` | Nazwa drużyny lub pusty ciąg, aby ją opuścić. |

W razie powodzenia zwraca 0.

## player_set_prefix

Dodaje do kolejki ustawienie prefiksu na czas sesji przy nazwie nadawcy na czacie, na liście graczy pod klawiszem Tab i na osobnej etykiecie nad głową. Nie zmienia drużyn ani podpisanej treści.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 141 | 1.0 | global, region, server, live | `virtual` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_set_prefix(uint64_t ctx, uint64_t player, const uint8_t* prefix_ptr, size_t prefix_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz online. |
| `prefix` | `str` | Tekst ze znacznikami o długości do 256 bajtów lub pusty ciąg, aby usunąć prefiks tej wtyczki. |

W razie powodzenia zwraca 0.

## player_set_op_level

Dodaje do kolejki ustawienie poziomu operatora tylko na czas sesji. Poziom obowiązuje do usunięcia ustawienia, rozłączenia gracza lub wyładowania wtyczki. Funkcja nie zapisuje zmian w ops.json.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 142 | 1.0 | global, region, server, live | `session_op` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_set_op_level(uint64_t ctx, uint64_t player, int32_t level);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz online. |
| `level` | `i32` | Obowiązujący poziom operatora, od 0 do 4. |

W razie powodzenia zwraca 0.

## player_clear_op_level

Dodaje do kolejki usunięcie ustawienia wtyczki, co przywróci aktualny poziom operatora zapisany na stałe.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 143 | 1.0 | global, region, server, live | `session_op` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_clear_op_level(uint64_t ctx, uint64_t player);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz online. |

W razie powodzenia zwraca 0.

## player_entity

Zwraca byt gracza z tego regionu do użycia w `entity_snapshot`. Odrodzenie, zmiana świata lub rozłączenie unieważnia uchwyt. Przyjmują go też pozostałe funkcje obsługujące byty, z wyjątkiem `entity_remove` i `entity_nbt_merge`, które dla gracza zwracają `denied`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 144 | 1.0 | region, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_entity(uint64_t ctx, uint64_t player, uint64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz w tym regionie. |

Wynik: [`handle:entity`](README.md#handles). Byt gracza.

## player_abilities

Umiejętności gracza. Określają, czy może latać, czy aktualnie lata, czy jest niewrażliwy na obrażenia oraz z jaką prędkością lata i chodzi.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 145 | 1.0 | region, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_abilities(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz w tym regionie. |

Wynik: [`layout:Abilities`](types.md#abilities). Umiejętności.

## player_set_abilities

Zmienia umiejętności gracza i po pomyślnym zakończeniu wywołania wysyła je do jego klienta. Odczyty uwzględniają zmiany umiejętności i trybu gry w kolejności wywołań. Zmiana trybu aktualizuje flagi, zachowując obie prędkości. Zatwierdzając przejście do trybu kreatywnego, serwer sprawdza, czy gracz znajdujący się tuż nad ziemią wylądował.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 146 | 1.0 | region, server, live | `player_admin` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_set_abilities(uint64_t ctx, uint64_t player, const uint8_t* abilities_ptr, size_t abilities_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz w tym regionie. |
| `abilities` | [`layout:Abilities`](types.md#abilities) | Dozwolone są tylko bity od 0 do 3. Flagę lotu można ustawić tylko wtedy, gdy gracz ma prawo latać. Obie prędkości muszą być liczbami skończonymi z przedziału od 0 do 1 włącznie. |

W razie powodzenia zwraca 0.

## player_heal

Po pomyślnym zakończeniu wywołania leczy żywego gracza w tym regionie, najwyżej do jego aktualnego maksimum zdrowia. Jeśli zdrowie się zmieniło, serwer wysyła jego nowy stan do klienta podczas zwykłego ticka gracza.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 164 | 1.0 | region, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_heal(uint64_t ctx, uint64_t player, float amount);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz w tym regionie. |
| `amount` | `f32` | Skończona, nieujemna liczba punktów zdrowia do dodania. Nie wskrzesza martwego gracza. |

W razie powodzenia zwraca 0.

## player_play_sound

Wysyła dźwięk tylko do wskazanego gracza w regionie, z którego pochodzi wywołanie. Serwer nie sprawdza odległości.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 166 | 1.0 | region, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_play_sound(uint64_t ctx, uint64_t player, uint64_t sound, const uint8_t* at_ptr, size_t at_len, float volume, float pitch);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz będący odbiorcą. |
| `sound` | [`handle:registry_entry`](README.md#handles) | Zdarzenie dźwiękowe. |
| `at` | [`layout:Vec3`](types.md#vec3) | Pozycja w świecie gracza. |
| `volume` | `f32` | Głośność. Wartość 1 oznacza normalną głośność. |
| `pitch` | `f32` | Wysokość dźwięku. Wartość 1 oznacza normalną wysokość. |

W razie powodzenia zwraca 0.

## player_particles

Wysyła cząsteczki tylko do wskazanego gracza w regionie, z którego pochodzi wywołanie. Serwer nie sprawdza odległości. Dla typów cząsteczek z opcjami funkcja zwraca `unsupported`. Do ich wyświetlenia użyj `particle_show`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 167 | 1.0 | region, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_particles(uint64_t ctx, uint64_t player, uint64_t particle, const uint8_t* at_ptr, size_t at_len, const uint8_t* spread_ptr, size_t spread_len, int32_t count, float speed);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz będący odbiorcą. |
| `particle` | [`handle:registry_entry`](README.md#handles) | Typ cząsteczki. |
| `at` | [`layout:Vec3`](types.md#vec3) | Pozycja w świecie gracza. |
| `spread` | [`layout:Vec3`](types.md#vec3) | Rozrzut wzdłuż każdej osi. |
| `count` | `i32` | Liczba cząsteczek. |
| `speed` | `f32` | Prędkość cząsteczek. |

W razie powodzenia zwraca 0.

## player_prefix

Odczytuje z migawki gracza obowiązujący prefiks nadany przez wtyczki. Warstwy tymczasowe poprzedzają prefiks bazowy. Funkcja nie uwzględnia formatowania drużyny z tablicy wyników ani zapisów oczekujących w kolejce.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 172 | 1.0 | global, region, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_prefix(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz online. |

Wynik: `bytes`. Prefiks jako komponent tekstowy NBT lub pusty komponent tekstowy, jeśli nie ma prefiksu.

## player_set_prefix_layer

Dodaje do kolejki tymczasową warstwę prefiksu dla wtyczki wywołującej funkcję. Ostatnio dodana warstwa jest pierwsza, a aktualizacja warstwy nie zmienia jej pozycji. Warstwy poprzedzają prefiks bazowy i znikają po rozłączeniu gracza, wyładowaniu wtyczki lub jej pomyślnym przeładowaniu.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 173 | 1.0 | global, region, server, live | `virtual` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_set_prefix_layer(uint64_t ctx, uint64_t player, const uint8_t* prefix_ptr, size_t prefix_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz online. |
| `prefix` | `str` | Tekst ze znacznikami o długości do 256 bajtów lub pusty ciąg, aby usunąć tylko warstwę tej wtyczki. |

W razie powodzenia zwraca 0.

## connection_player

Gracz korzystający z bieżącego połączenia w fazie gry, np. nadawca danych niestandardowych. Jego uchwyt ma ten sam numer slotu i generację co uchwyt połączenia.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 174 | 1.0 | net | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_connection_player(uint64_t ctx, uint64_t connection, uint64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Bieżące połączenie. |

Wynik: [`handle:player`](README.md#handles). Gracz.

## player_merchant

Handlarz, którego menu handlu gracz ma otwarte. Jeśli gracz nie ma otwartego menu handlu, funkcja zwraca `not_found`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 175 | 1.0 | region, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_merchant(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz w tym regionie. |

Wynik: [`layout:Merchant`](types.md#merchant). Handlarz.

## player_merchant_reset

Losuje nowe oferty dla osadnika, którego menu handlu gracz ma otwarte, i wyświetla je graczowi. Losowanie przebiega tak jak przy wyborze pierwszych ofert osadnika w podstawowej wersji gry, z uwzględnieniem jego profesji i poziomu. Zmiana wchodzi w życie po zakończeniu wywołania, jeśli menu jest nadal otwarte. Funkcja zwraca `not_found`, gdy gracz nie ma otwartego menu handlu, a `bad_argument`, gdy jest to menu wędrownego handlarza.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 176 | 1.0 | region, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_merchant_reset(uint64_t ctx, uint64_t player);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz w tym regionie. |

W razie powodzenia zwraca 0.

## player_give_experience

Po pomyślnym zakończeniu wywołania przyznaje żywemu graczowi w tym regionie punkty doświadczenia tak jak `/xp add <player> <points> points`. Aktualizuje poziom, pasek doświadczenia i sumę punktów, po czym ponownie wysyła je do klienta.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 177 | 1.0 | region, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_give_experience(uint64_t ctx, uint64_t player, int32_t points);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz w tym regionie. |
| `points` | `i32` | Liczba punktów doświadczenia do dodania. Wartość ujemna odejmuje punkty, ale ich liczba nie spadnie poniżej 0. |

W razie powodzenia zwraca 0.

## player_send_title

Po pomyślnym zakończeniu wywołania wysyła jednemu graczowi czasy wyświetlania tytułu, a następnie podtytuł i tytuł.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 185 | 1.1 | region, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_send_title(uint64_t ctx, uint64_t player, const uint8_t* title_ptr, size_t title_len, const uint8_t* subtitle_ptr, size_t subtitle_len, int32_t fade_in, int32_t stay, int32_t fade_out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz w tym regionie. |
| `title` | `bytes` | Tytuł jako komponent tekstowy NBT lub pusty ciąg bajtów, aby pozostawić go bez zmian. |
| `subtitle` | `bytes` | Podtytuł jako komponent tekstowy NBT lub pusty ciąg bajtów, aby pozostawić go bez zmian. |
| `fade_in` | `i32` | Nieujemny czas pojawiania się tytułu w tickach. |
| `stay` | `i32` | Nieujemny czas pełnej widoczności tytułu w tickach. |
| `fade_out` | `i32` | Nieujemny czas zanikania tytułu w tickach. |

W razie powodzenia zwraca 0.

## player_clear_title

Po pomyślnym zakończeniu wywołania usuwa tytuł i podtytuł z ekranu jednego gracza.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 186 | 1.1 | region, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_clear_title(uint64_t ctx, uint64_t player, uint32_t reset);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz w tym regionie. |
| `reset` | `bool` | Czy przywrócić również domyślne czasy wyświetlania ustawione w kliencie. |

W razie powodzenia zwraca 0.

## player_food

Odczytuje poziom głodu i nasycenia gracza, uwzględniając zmiany przygotowane w tym wywołaniu.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 187 | 1.1 | region, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_food(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz w tym regionie. |

Wynik: [`layout:FoodStatus`](types.md#foodstatus). Poziom głodu i nasycenia.

## player_set_food

Po pomyślnym zakończeniu wywołania ustawia poziom głodu i nasycenia oraz synchronizuje te wartości z klientem. Nie zmienia poziomu wyczerpania.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 188 | 1.1 | region, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_set_food(uint64_t ctx, uint64_t player, int32_t food, float saturation);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz w tym regionie. |
| `food` | `i32` | Poziom głodu od 0 do 20. |
| `saturation` | `f32` | Nasycenie od 0 do aktualnego poziomu głodu. |

W razie powodzenia zwraca 0.

## player_open_book

Po pomyślnym zakończeniu wywołania otwiera jednemu graczowi zapisaną książkę bez zmiany zawartości ekwipunku. Klient nie wysyła zdarzeń zmiany strony ani zamknięcia książki.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 189 | 1.1 | region, server, live | `virtual` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_open_book(uint64_t ctx, uint64_t player, const uint8_t* book_ptr, size_t book_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz w tym regionie. |
| `book` | `bytes` | Stos zapisanych książek w postaci bezimiennego tagu złożonego NBT z polem written_book_content. Strony są wysyłane bez zmian. |

W razie powodzenia zwraca 0.

## player_selected_slot

Aktualnie wybrany przez gracza slot paska szybkiego dostępu (od 0 do 8, zgodnie z numeracją slotów paska w `player_inventory`).

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 198 | 1.1 | region, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_selected_slot(uint64_t ctx, uint64_t player, uint32_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz w tym regionie. |

Wynik: `u32`. Indeks wybranego slotu paska szybkiego dostępu, od 0 do 8.

## player_ban_create

Po pomyślnym wykonaniu polecenia globalnego lub zaplanowanej funkcji zwrotnej nakłada na gracza blokadę i rozłącza go, jeśli jest online. Jeśli blokada jest już aktywna lub na zastosowanie czeka inna zmiana dotycząca tego gracza, funkcja zwraca conflict.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 202 | 1.1 | global, server, live | `moderation` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_ban_create(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len, const uint8_t* name_ptr, size_t name_len, int64_t expires, const uint8_t* reason_ptr, size_t reason_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | UUID gracza. |
| `name` | `str` | Nazwa gracza. |
| `expires` | `i64` | Czas wygaśnięcia w milisekundach od początku epoki Uniksa lub zero dla blokady bezterminowej. Przy zapisie termin jest zaokrąglany w górę do pełnej sekundy. |
| `reason` | `str` | Powód blokady lub pusty ciąg znaków, aby użyć domyślnego powodu. |

W razie powodzenia zwraca 0.

## player_ban_read

Podczas wykonywania polecenia globalnego lub zaplanowanej funkcji zwrotnej odczytuje aktywną blokadę gracza bez uwzględniania oczekujących zmian. Jeśli nie ma aktywnej blokady, zwraca not_found.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 203 | 1.1 | global, server, live | `moderation` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_ban_read(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | UUID gracza. |

Wynik: `bytes`. Tag złożony NBT zawierający pola tekstowe entry, name i source, pole created w milisekundach od początku epoki Uniksa, opcjonalne pole expires w tych samych jednostkach oraz opcjonalne pole reason. Wartość entry jest ważna tylko do ponownego uruchomienia serwera.

## player_ban_pardon

Po pomyślnym wykonaniu polecenia globalnego lub zaplanowanej funkcji zwrotnej zdejmuje blokadę gracza, o ile nadal aktywny jest ten sam wpis. Zwraca not_found, gdy nie ma aktywnej blokady, lub conflict, gdy aktywny jest inny wpis albo na zastosowanie czeka inna zmiana.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 204 | 1.1 | global, server, live | `moderation` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_ban_pardon(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len, const uint8_t* entry_ptr, size_t entry_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | UUID gracza. |
| `entry` | `str` | Ciąg znaków z pola entry zwrócony przez player_ban_read. |

W razie powodzenia zwraca 0.

## player_skin

Odczytuje widoczną właściwość textures gracza online z ostatniej migawki. Pomija zmiany oczekujące w kolejce. Użyj `kit.player_head`, aby uzyskać stos z jedną głową o tym wyglądzie lub zwykłą głową, jeśli właściwość nie występuje.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 234 | 1.6 | global, region, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_skin(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz online. |

Wynik: `bytes`. Bezimienny tag złożony NBT z polem tekstowym value i opcjonalnym polem tekstowym signature lub pusty tag złożony dla domyślnego wyglądu.

## player_set_skin

Dodaje do kolejki tymczasową warstwę tekstur tej wtyczki. Nowe warstwy trafiają na początek. Aktualizacja warstwy nie zmienia jej pozycji. Klienci innych graczy mogą odrzucić teksturę lub podpis. Funkcja nie zmienia konta ani nie wymusza lokalnego odrodzenia. Klient samego gracza otrzymuje zmianę przy zwykłym odrodzeniu lub przy zmianie wymiaru poza trybem obserwatora.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 235 | 1.6 | global, region, server, live | `virtual` | `virtual` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_set_skin(uint64_t ctx, uint64_t player, const uint8_t* skin_ptr, size_t skin_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz online. |
| `skin` | `bytes` | Bezimienny tag złożony NBT z polem value w kodowaniu Base64 i opcjonalnym polem signature z podpisem, również w kodowaniu Base64. Użyj standardowej właściwości textures z adresami URL tekstur Minecrafta. |

W razie powodzenia zwraca 0.

## player_reset_skin

Usuwa tylko warstwę tekstur tej wtyczki. Warstwy wygasają również po rozłączeniu gracza, wyładowaniu wtyczki lub jej pomyślnym przeładowaniu.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 236 | 1.6 | global, region, server, live | `virtual` | `virtual` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_reset_skin(uint64_t ctx, uint64_t player);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz online. |

W razie powodzenia zwraca 0.

## player_experience

Odczytuje zatwierdzony stan doświadczenia gracza z początku wykonywania tej funkcji zwrotnej. Pomija oczekujące zmiany.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 241 | 1.6 | region, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_experience(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz w tym regionie. |

Wynik: [`layout:ExperienceStatus`](types.md#experiencestatus). Poziom, postęp i zapisana suma punktów.

## player_advancement_done

Sprawdza, czy gracz zdobył postęp. Zwraca `bad_argument` dla błędnie sformatowanego identyfikatora i `not_found` dla nieznanego postępu.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 242 | 1.6 | region, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_advancement_done(uint64_t ctx, uint64_t player, const uint8_t* id_ptr, size_t id_len, uint32_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz w tym regionie. |
| `id` | `str` | Identyfikator postępu. Domyślna przestrzeń nazw to `minecraft`. |

Wynik: `bool`. Wartość true, jeśli gracz zdobył postęp, lub false, jeśli postęp jest znany, ale jeszcze niezdobyty.

## player_teleport_cost

Dodaje teleportację do kolejki i pobiera opłatę w poziomach dopiero po udanym przeniesieniu gracza. Przy zerowym koszcie używa `player_teleport`. Przy dodatnim koszcie serwer anuluje teleportację bez pobrania opłaty, jeśli w chwili przenoszenia zmienił się świat docelowy, docelowy chunk nie jest wczytany lub gracz ma za mało poziomów. Można zmieniać współrzędne w obrębie wskazanego świata.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 243 | 1.6 | region, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_teleport_cost(uint64_t ctx, uint64_t player, const uint8_t* to_ptr, size_t to_len, int32_t levels);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz w tym regionie. |
| `to` | [`layout:Location`](types.md#location) | Miejsce docelowe. |
| `levels` | `i32` | Liczba poziomów do pobrania. Przy ujemnym koszcie funkcja zwraca `bad_argument`. |

W razie powodzenia zwraca 0.

## player_equipment_effects

Zastępuje pasywne premie tej wtyczki dla bieżącej migawki ze zdarzenia player_equipment_changed. Zwykłe efekty tego samego typu mają pierwszeństwo. Spośród premii z wyposażenia obowiązuje ta o najwyższym wzmocnieniu. Premie wygasają po zmianie wyposażenia, śmierci, rozłączeniu, utracie uprawnienia lub przeładowaniu wtyczki i nigdy nie są zapisywane. Nieaktualne zmiany są usuwane z kolejki.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 247 | 1.7 | region, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_equipment_effects(uint64_t ctx, uint64_t player, int64_t revision, const uint8_t* rows_ptr, size_t rows_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz, którego dotyczy to zdarzenie zmiany wyposażenia. |
| `revision` | `i64` | Dodatni numer wersji z bieżącego zdarzenia. |
| `rows` | `bytes` | Tag złożony NBT przypisujący maksymalnie ośmiu identyfikatorom efektów z przestrzeni nazw minecraft wzmocnienia typu Int (od 0 do 255). Pusty tag usuwa premie. Obsługiwane efekty to speed, haste, strength, jump_boost, resistance, fire_resistance, water_breathing, night_vision, slow_falling i dolphins_grace. |

W razie powodzenia zwraca 0.

## player_mining_views

Odczytuje do 32 ostatnich obserwacji dotyczących wydobywania bloków przez jednego gracza online w tym regionie. Dane z pakietów wskazują, co trafiło do kolejki do wyświetlenia. Nie potwierdzają odbioru ani tego, co gracz widział lub zamierzał zrobić. Brakujące lub nieobsługiwane obserwacje pozostają nieznane.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 253 | 1.9 | region, server, live | `mining_observer` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_mining_views(uint64_t ctx, uint64_t player, int64_t after, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz aktualnie połączony z serwerem i znajdujący się w tym regionie. |
| `after` | `i64` | Odczyt zaczyna się po tym numerze sekwencyjnym. Zacznij od zera. Wartości ujemne są niedozwolone. |

Wynik: `bytes`. Bezimienny tag złożony NBT zawierający sesję, świat, kursor, flagę luki w danych oraz uporządkowane wpisy. Pola opisano w przewodniku po zdarzeniach.

## mining_visibility_settings

Odczytuje aktywne ustawienia widoczności rud bez ujawniania ziaren światów ani kluczy używanych do rozmieszczania pozornych złóż.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 254 | 1.9 | global, region, server, live | `mining_observer` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_mining_visibility_settings(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Wynik: `bytes`. Złożony znacznik NBT bez nazwy zawierający ustawienia.

## mining_visibility_stats

Odczytuje zbiorcze liczniki widoczności rud bez ujawniania tożsamości ani pozycji graczy.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 255 | 1.9 | global, region, server, live | `mining_observer` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_mining_visibility_stats(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Wynik: `bytes`. Złożony znacznik NBT bez nazwy zawierający liczniki.

## player_visibility_profile

Odczytuje bieżącą dzierżawę profilu widoczności oraz obsługiwane ograniczenia dla jednego gracza w tym regionie.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 256 | 1.9 | region, server, live | `visibility_control` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_visibility_profile(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Bieżąca sesja gracza. |

Wynik: `bytes`. Bezimienny tag NBT zawierający świat, numer wersji, profil, liczbę pozostałych ticków, ustawienia promieni i atrap oraz informację o dostępności ścisłego śledzenia promieni.

## player_set_visibility_profile

Dodaje do kolejki tymczasowe ustawienie bardziej restrykcyjnego profilu z użyciem numeru wersji zwróconego przez player_visibility_profile. Tylko wtyczka, do której należy dzierżawa, może ją odnowić lub usunąć. Ustawienia świata określone przez operatora pozostają minimalnym poziomem ograniczeń. Aby potwierdzić zmianę, odczytaj profil ponownie w następnej klatce.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 257 | 1.9 | region, server, live | `visibility_control` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_set_visibility_profile(uint64_t ctx, uint64_t player, int64_t revision, uint32_t profile, int32_t ticks);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Bieżąca sesja gracza. |
| `revision` | `i64` | Numer wersji profilu w bieżącym świecie. W razie niezgodności funkcja zwraca conflict. |
| `profile` | [`enum:VisibilityProfile`](types.md#visibilityprofile) | Wartość `ordinary` usuwa dzierżawę tej wtyczki. Dla wartości niedostępnej na tym serwerze funkcja zwraca `bad_argument`, a dla `strict_rays` bez `hide-ores-raycast` zwraca `unsupported`. |
| `ticks` | `i32` | Czas dzierżawy od 1 do 1200 ticków serwera lub zero przy jej usuwaniu. |

W razie powodzenia zwraca 0.

## player_set_time

Po pomyślnym zakończeniu wywołania pokazuje jednemu graczowi indywidualną porę dnia na domyślnym zegarze świata, w którym gracz aktualnie przebywa. Czas na serwerze i u innych graczy pozostaje bez zmian. Ustawienie obowiązuje do ponownej zmiany, wyjścia gracza, ponownego uruchomienia serwera, zatrzymania wtyczki lub jej przeładowania. Jeśli czas ustawią dwie wtyczki, obowiązuje ostatnie ustawienie.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 265 | 1.11 | region, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_set_time(uint64_t ctx, uint64_t player, int32_t mode, int32_t ticks);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz w tym regionie. |
| `mode` | `i32` | Wartość 0 oznacza czas świata, 1 zatrzymuje czas na wartości `ticks`, a 2 przesuwa czas do przodu o `ticks` względem czasu świata. |
| `ticks` | `i32` | Liczba ticków zegara. Doba ma 24,000 ticków. Wartości ujemne są dozwolone tylko w trybie 2. W trybie 0 parametr jest ignorowany. |

W razie powodzenia zwraca 0.

## player_set_weather

Po pomyślnym zakończeniu wywołania wyświetla jednemu graczowi indywidualną pogodę w światach, w których występują zjawiska pogodowe. Pogoda na serwerze i u innych graczy pozostaje bez zmian, a pioruny nadal uderzają w tych samych miejscach. Ustawienie obowiązuje tak długo jak w przypadku `player_set_time`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 266 | 1.11 | region, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_set_weather(uint64_t ctx, uint64_t player, int32_t weather);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz w tym regionie. |
| `weather` | `i32` | Wartość 0 oznacza bezchmurną pogodę, 1 deszcz, 2 burzę, a -1 pogodę świata. |

W razie powodzenia zwraca 0.

## player_teleport_cost_points

Działa jak `player_teleport_cost` z ceną w punktach doświadczenia, które mają taką samą wartość na każdym poziomie. Gracz może wydać punkty potrzebne do osiągnięcia bieżącego poziomu oraz punkty zgromadzone na pasku. Zapisana suma punktów nie określa dostępnego salda. Opłata jest pobierana dopiero po udanym przeniesieniu gracza. Przy zerowym koszcie funkcja używa `player_teleport`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 270 | 1.15 | region, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_teleport_cost_points(uint64_t ctx, uint64_t player, const uint8_t* to_ptr, size_t to_len, int32_t points);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz w tym regionie. |
| `to` | [`layout:Location`](types.md#location) | Miejsce docelowe. |
| `points` | `i32` | Liczba punktów do pobrania. Przy ujemnym koszcie funkcja zwraca `bad_argument`. |

W razie powodzenia zwraca 0.

## player_give_levels

Po pomyślnym zakończeniu wywołania dodaje żywemu graczowi w tym regionie pełne poziomy tak jak `/xp add <player> <levels> levels`. Stopień wypełnienia paska pozostaje bez zmian.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 271 | 1.15 | region, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_give_levels(uint64_t ctx, uint64_t player, int32_t levels);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz w tym regionie. |
| `levels` | `i32` | Liczba poziomów do dodania. Wartość ujemna odejmuje poziomy. Po odjęciu większej liczby poziomów, niż gracz posiada, pozostaje poziom 0 i pusty pasek. |

W razie powodzenia zwraca 0.

## player_set_experience

Po pomyślnym zakończeniu wywołania zastępuje poziom, stan paska i zapisaną sumę punktów doświadczenia żywego gracza oraz wysyła je do klienta. Podanie wartości odczytanych wcześniej przez `player_experience` dokładnie przywraca poprzedni stan doświadczenia. Funkcja nie odtwarza dźwięku awansu na wyższy poziom.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 272 | 1.15 | region, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_set_experience(uint64_t ctx, uint64_t player, const uint8_t* experience_ptr, size_t experience_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz w tym regionie. |
| `experience` | [`layout:ExperienceStatus`](types.md#experiencestatus) | Poziom od 0 do 238609311, postęp od 0 włącznie do 1 wyłącznie oraz suma punktów nie mniejsza niż 0. |

W razie powodzenia zwraca 0.

## player_show_experience

Pokazuje graczowi inny poziom i stan paska, np. na potrzeby odliczania, bez zmiany doświadczenia. Widok pozostaje do następnego wysłania rzeczywistego doświadczenia, np. po jego zmianie lub odrodzeniu gracza. Aby przywrócić poprzedni widok, wyświetl wartości odczytane przez `player_experience`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 273 | 1.15 | region, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_show_experience(uint64_t ctx, uint64_t player, int32_t level, float progress);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz w tym regionie. |
| `level` | `i32` | Wyświetlany poziom, co najmniej 0. Przy wartości 0 liczba się nie wyświetla. |
| `progress` | `f32` | Wyświetlany stopień wypełnienia paska, od 0 do 1. |

W razie powodzenia zwraca 0.

## player_has_played

Sprawdza, czy gracz był już na tym serwerze, niezależnie od tego, czy jest teraz online. Warunek jest spełniony, jeśli serwer ma zapisane dane gracza lub miał je w chwili jego dołączenia. Funkcje `player_by_name` i `player_uuid` pozwalają uzyskać UUID gracza, który jest offline.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 282 | 1.20 | net, server | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_has_played(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | UUID gracza. |

Zwraca 1 dla odpowiedzi twierdzącej i 0 dla przeczącej.

## player_op_level

Poziom operatora gracza, niezależnie od tego, czy jest online.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 296 | 1.20 | region, global, net, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_op_level(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | UUID gracza. |

Zwraca liczbę elementów. Od 1 do 4 lub 0, jeśli gracz nie jest operatorem.

## player_sound

Odtwarza jednemu graczowi dźwięk o nazwie podanej tak jak w `/playsound`. Działa też z dźwiękami dostępnymi wyłącznie w paczce zasobów.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 297 | 1.20 | region, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_sound(uint64_t ctx, uint64_t player, const uint8_t* sound_ptr, size_t sound_len, uint32_t category, const uint8_t* at_ptr, size_t at_len, float volume, float pitch);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz. |
| `sound` | `str` | Identyfikator dźwięku, np. `minecraft:entity.enderman.teleport`. |
| `category` | [`enum:SoundCategory`](types.md#soundcategory) | Suwak regulujący głośność tego dźwięku. |
| `at` | [`layout:Vec3`](types.md#vec3) | Pozycja w świecie gracza. |
| `volume` | `f32` | Głośność. Wartość 1 oznacza normalną głośność. |
| `pitch` | `f32` | Wysokość dźwięku. Wartość 1 oznacza normalną wysokość. |

W razie powodzenia zwraca 0.

## player_move_by

Przesuwa gracza o podaną odległość w bieżącym świecie, tak jak `/tp @s ~100 ~ ~`. Klient dodaje przesunięcie do pozycji gracza w chwili odbioru. Gracz może dalej iść i rozglądać się bez zakłóceń. Funkcja `player_teleport` przerywa obie te czynności. Poza tym funkcja działa jak `player_teleport`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 424 | 1.24 | region, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_move_by(uint64_t ctx, uint64_t player, const uint8_t* by_ptr, size_t by_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz w tym regionie. |
| `by` | [`layout:Vec3`](types.md#vec3) | Przesunięcie wzdłuż każdej osi. |

W razie powodzenia zwraca 0.

## player_set_suffix

Dodaje do kolejki ustawienie tekstu ze znacznikami, który pojawia się za nazwą gracza jako nadawcy na czacie i na liście graczy pod klawiszem Tab, po tym, co dodaje drużyna. Na etykiecie nad głową, która jest osobnym wierszem nad nazwą, następuje po prefiksie. Nie zmienia drużyn ani podpisanych wiadomości. Widoczny jest sufiks tylko jednej wtyczki naraz, a ustawienie nowego zastępuje sufiks innej wtyczki. Sufiks zostaje zachowany po przeładowaniu wtyczki, a znika po rozłączeniu gracza lub wyłączeniu wtyczki.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 429 | 1.29 | global, region, server, live | `virtual` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_set_suffix(uint64_t ctx, uint64_t player, const uint8_t* suffix_ptr, size_t suffix_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz online. |
| `suffix` | `str` | Tekst ze znacznikami o długości do 256 bajtów, bez znaków sterujących, lub pusty ciąg, aby usunąć sufiks tej wtyczki. Sufiks innej wtyczki pozostaje. |

W razie powodzenia zwraca 0.

## player_suffix

Odczytuje z migawki gracza sufiks nadany przez wtyczki. Nie uwzględnia tego, co drużyna dodaje za nazwą, ani zapisów oczekujących w kolejce.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 430 | 1.29 | global, region, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_suffix(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz online. |

Wynik: `bytes`. Sufiks jako komponent tekstowy NBT lub pusty komponent tekstowy, jeśli nie ma sufiksu.

## players_known

Alle med lagrede data på denne serveren, pålogget eller ikke. Kallet leser navnene på filene, så det er for en liste noen har bedt om, og ikke for hvert tick. En spiller som er her for første gang, er ikke med før vedkommende er lagret.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 514 | 1.31 | server | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_players_known(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Wynik: `bytes`. En NBT-liste med samlinger som har `uuid` og `seen`, når de sist ble lagret, i millisekunder siden 1970.

## player_advancement_read

Hvor langt en spiller har kommet med en advancement, etter det dette kallet har gitt og tatt tilbake. `not_found` hvis ingen har denne ID-en.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 520 | 1.31 | server | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_advancement_read(uint64_t ctx, uint64_t player, const uint8_t* id_ptr, size_t id_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren. |
| `id` | `str` | ID-en til advancementen. Standard navnerom er `minecraft`. |

Wynik: `bytes`. En NBT-sammensetning med `done` og `criteria`, en sammensetning av kriteriene spilleren har, etter navn, hvert med når det ble oppnådd, i millisekunder siden 1970.

## player_advancement_change

Gir en spiller ett kriterium i en advancement, eller tar det tilbake. Det siste en advancement trenger, fullfører den, med belønninger og melding. `not_found` hvis ingen advancement har denne ID-en.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 521 | 1.31 | server | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_advancement_change(uint64_t ctx, uint64_t player, const uint8_t* id_ptr, size_t id_len, const uint8_t* criterion_ptr, size_t criterion_len, uint32_t grant, uint32_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren. |
| `id` | `str` | ID-en til advancementen. Standard navnerom er `minecraft`. |
| `criterion` | `str` | Navnet på kriteriet. |
| `grant` | `bool` | Om det skal gis. |

Wynik: `bool`. Om det endrer noe: usann for et kriterium advancementen ikke har, et spilleren alt har, eller et spilleren ikke har når det skal tas tilbake.

## player_select_slot

Får en spiller til å holde en annen plass på hurtiglinjen.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 534 | 1.31 | server | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_select_slot(uint64_t ctx, uint64_t player, int32_t slot);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren. |
| `slot` | `i32` | Plassen, 0 til 8. |

W razie powodzenia zwraca 0.

## player_cooldown

Hvor lenge en spiller må vente før en gruppe gjenstander kan brukes igjen.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 535 | 1.31 | server | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_cooldown(uint64_t ctx, uint64_t player, const uint8_t* group_ptr, size_t group_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren. |
| `group` | `str` | Gruppen: ID-en til en gjenstand, eller den i `use_cooldown`. |

Zwraca liczbę elementów. Tick, 0 hvis spilleren ikke må vente.

## player_set_cooldown

Setter hvor lenge en spiller må vente før en gruppe gjenstander kan brukes igjen.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 536 | 1.31 | server | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_set_cooldown(uint64_t ctx, uint64_t player, const uint8_t* group_ptr, size_t group_len, int32_t ticks);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren. |
| `group` | `str` | Gruppen: ID-en til en gjenstand, eller den i `use_cooldown`. |
| `ticks` | `i32` | Tick, eller 0 for å avslutte ventetiden. |

W razie powodzenia zwraca 0.

## recipe_book_read

Oppskriftene i oppskriftsboka til en spiller.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 546 | 1.31 | server | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_recipe_book_read(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren. |

Wynik: `bytes`. En NBT-liste med ID-en til hver, i rekkefølgen de kom.

## recipe_book_change

Legger oppskrifter i oppskriftsboka til en spiller, eller tar dem ut av den. ID-er som ikke hører til noen oppskrift, hoppes over.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 547 | 1.31 | server | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_recipe_book_change(uint64_t ctx, uint64_t player, const uint8_t* recipes_ptr, size_t recipes_len, uint32_t learn, int32_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren. |
| `recipes` | `bytes` | En NBT-liste med ID-ene til oppskriftene. |
| `learn` | `bool` | Om de skal legges i boka. |

Wynik: `i32`. Hvor mange oppskrifter det endret.

## player_add

Lager en spiller uten klient: i spillerlisten og i verdenen som alle andre, og lagret når hen forlater serveren. Spilleren begynner på nytt hver gang, uten noe av det som er lagret, bortsett fra statistikk og fremskritt. Den teller mot `max-players`, men en full server har plass til den. Pluginen gir spilleren tick, steg og klikk med `entity_act` og får den til å forlate serveren med samme funksjon, slik veiledningen om spillere beskriver. Spilleren går også ut med pluginen og før en rask omstart. Alle ser spilleren bli med, og `player_join` kommer når kallet er over. Det er ingen innlogging, så verken utestengelser eller tillatelseslisten sjekkes. Returnerer `conflict` når en spiller med samme UUID er inne eller en entitet har den, `budget_exceeded` etter 1000 slike spillere, og `wrong_phase` i de fleste hendelsers behandlere og til en innebygd plugin. `last_error` har grunnen.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 666 | 1.31 | server | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_add(uint64_t ctx, uint64_t world, const uint8_t* uuid_ptr, size_t uuid_len, const uint8_t* name_ptr, size_t name_len, const uint8_t* with_ptr, size_t with_len, uint64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen spilleren kommer til. |
| `uuid` | [`layout:Uuid`](types.md#uuid) | UUID-en til spilleren. |
| `name` | `str` | Navnet til spilleren, på 1 til 16 tegn. |
| `with` | `bytes` | En NBT-compound: `at`, plassen som tre double-verdier, og ved behov `yaw` og `pitch`, float-verdier, og skinnets `textures` og `signature`, slik Mojang gir dem, og `options`, en compound med det handlingen `options` tar, og `address` og `port`, som `get_client` så sier at spilleren kommer fra. |

Wynik: [`handle:player`](README.md#handles). Spilleren.
