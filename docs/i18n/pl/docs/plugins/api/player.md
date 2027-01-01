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

Zmienia tryb gry gracza tak jak `/gamemode`. Od API 1.180 funkcja obsługująca `player_game_mode_change` może temu zapobiec.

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

Rozłącza gracza z podaniem powodu, tak jak `/kick`. Żądanie trafia do kolejki. Po zakończeniu procedury obsługi lub funkcji zwrotnej, która je zgłosiła, serwer wywołuje `player_kick` tak jak przy `/kick`. Po anulowaniu zdarzenia gracz pozostaje na serwerze. Wtyczka może sprawdzić wynik we własnej funkcji obsługi `player_kick`.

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

Zwraca byt gracza z tego regionu do użycia w `entity_snapshot`. Odrodzenie, zmiana świata lub rozłączenie unieważnia uchwyt. Przyjmują go też pozostałe funkcje obsługujące byty, z wyjątkiem `entity_remove`, `entity_nbt_merge` i `entity_nbt_remove`, które dla gracza zwracają `denied`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 144 | 1.0 | region, net, server, live | brak | `core` | odporne na zmiany wersji |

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

Wynik: `bytes`. Bezimienny tag złożony NBT z polem tekstowym value i opcjonalnym polem tekstowym signature lub pusty tag złożony dla domyślnego wyglądu. Jeśli wtyczka z `follows = "paper"` zmieniła nazwę, pod którą widać gracza, takie wtyczki dostają też `joined`, nazwę, z którą gracz dołączył, oraz bajt `free`, równy 1, gdy nikt inny nie był tu pod nową nazwą.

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
| `skin` | `bytes` | Bezimienny tag złożony NBT z polem value w kodowaniu Base64 i opcjonalnym polem signature z podpisem, również w kodowaniu Base64. Użyj standardowej właściwości textures z adresami URL tekstur Minecrafta. Wtyczka z `follows = "paper"` może zamiast tego podać tag złożony z samym ciągiem `name` i w ten sposób zmienić nazwę, pod którą widać gracza. |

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

## player_merchant_preview

Rezerwuje przyszłe oferty i wysyła podgląd, jeśli menu tego samego osadnika jest nadal otwarte, a klient zgłosił kanał. Dane zawierają 0 dla pustej listy lub 1 i oferty zapisane w formacie podstawowej gry. Oferty są zapisywane i odblokowywane przy awansie. Brak `protocol` w `plugin.toml` powoduje zwrócenie `unsupported`. Oferty są losowane w miejscu pobytu osadnika w chwili podglądu. Ceny pomijają reputację i efekt Bohater wioski. Reset pozwala ponownie wylosować mapy odkrywcy z podstawowej gry do chwili odblokowania poziomu. Wtedy serwer szuka celów w tle z bieżącej pozycji osadnika. Oferty pojawiają się, gdy mapy są gotowe. Jeśli serwer nie znajdzie celu, próbuje innej niewykorzystanej oferty z tego samego zestawu. Odroczenie dotyczy tylko modyfikatora mapy odkrywcy z filtrem odrzucającym z podstawowej gry. Przy innym układzie pakietu danych wyszukiwanie może odbywać się w trakcie tego samego ticka. Zestawy z już utworzonymi mapami pozostają bez zmian. Zbyt duże pakiety są pomijane bez błędu. Po resecie lub awansie ponownie poproś o podgląd. `not_found` bez otwartego menu lub zarejestrowanego kanału. `bad_argument` dla wędrownego handlarza. `denied` przy braku uprawnień do kanału.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 444 | 1.54 | region, server, live | `world_write` | `raw_packets` | zależne od wersji protokołu |

```c
int32_t calcite_v1_player_merchant_preview(uint64_t ctx, uint64_t player, const uint8_t* channel_ptr, size_t channel_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz z otwartym menu handlu. |
| `channel` | `str` | Kanał fazy gry zarejestrowany przez wtyczkę. |

W razie powodzenia zwraca 0.

## player_enchantment_seed

Odczytuje ziarno, na podstawie którego stół do zaklinania tworzy oferty gracza. Zmienia się ono po każdym zaklęciu. Nie uwzględnia oczekujących zmian.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 447 | 1.61 | region, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_enchantment_seed(uint64_t ctx, uint64_t player, int32_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz w tym regionie. |

Wynik: `i32`. Ziarno.

## player_set_enchantment_seed

Po pomyślnym wywołaniu ustawia ziarno ofert stołu do zaklinania. Otwarty stół oblicza oferty ponownie w następnym takcie. Ten sam przedmiot, ziarno i biblioteczki dają te same oferty. Podanie obecnej wartości nic nie zmienia.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 448 | 1.61 | region, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_set_enchantment_seed(uint64_t ctx, uint64_t player, int32_t seed);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz w tym regionie. |
| `seed` | `i32` | Ziarno. Gracz zapisany z wartością 0 dostaje losowe ziarno przy następnym dołączeniu. |

W razie powodzenia zwraca 0.

## player_post_effects

Wylicza w kolejności efekty przetwarzania obrazu gracza wraz ze zmianami z tego wywołania.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 457 | 1.74 | region, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_post_effects(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz w tym regionie. |

Wynik: `bytes`. Nienazwana lista NBT z ciągami zawierającymi pełne identyfikatory efektów.

## player_set_post_effects

Zastępuje listę po udanym wywołaniu. Zachowuje pierwsze wystąpienie każdego identyfikatora. Pusta lista usuwa wszystkie efekty.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 458 | 1.74 | region, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_set_post_effects(uint64_t ctx, uint64_t player, const uint8_t* effects_ptr, size_t effects_len, uint32_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz w tym regionie. |
| `effects` | `bytes` | Nienazwana lista NBT do 1024 ciągów. Zarówno dane wejściowe, jak i lista z pełnymi identyfikatorami muszą się zmieścić w 1 MiB. |

Wynik: `bool`. Czy lista się zmieniła.

## player_change_post_effect

Dodaje brakujący efekt na końcu albo usuwa pierwsze dopasowanie.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 459 | 1.74 | region, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_change_post_effect(uint64_t ctx, uint64_t player, const uint8_t* effect_ptr, size_t effect_len, uint32_t add, uint32_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz w tym regionie. |
| `effect` | `str` | Identyfikator efektu. Domyślna przestrzeń nazw to `minecraft`. |
| `add` | `bool` | True dodaje, false usuwa. |

Wynik: `bool`. Czy lista się zmieniła.

## player_resend_post_effects

Po udanym wywołaniu ponownie wysyła bieżącą listę, nawet jeśli się nie zmieniła.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 460 | 1.74 | region, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_resend_post_effects(uint64_t ctx, uint64_t player);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz w tym regionie. |

W razie powodzenia zwraca 0.

## player_chunk_sent

Sprawdza wysłanie chunka w świecie gracza. Nie wczytuje go. Zwraca `stale_handle` dla gracza, który wyszedł albo zginął i nie jest w żadnym świecie, `out_of_region` dla gracza w innym regionie, `wrong_phase`, gdy klient jest ponownie konfigurowany lub gracz zmienia świat, `not_found`, gdy widok jest ukryty podczas zapisu lub odtwarzania, oraz `unsupported` w wywołaniu, które nie ma dostępu do połączenia.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 463 | 1.77 | region, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_chunk_sent(uint64_t ctx, uint64_t player, int32_t chunk_x, int32_t chunk_z, uint32_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz w tym regionie. |
| `chunk_x` | `i32` | X chunka. |
| `chunk_z` | `i32` | Z chunka. |

Wynik: `bool`. Prawda od wysłania chunka przez serwer, dopóki traktuje go jako wysłany. Nie potwierdza odbioru.

## player_sent_chunks

Kopiuje chunki wysłane graczowi, które serwer nadal uznaje za wysłane. Wywołanie wymaga dostępu do gracza. Zwraca `stale_handle` dla gracza, który wyszedł albo zginął i nie jest w żadnym świecie, `out_of_region` dla gracza w innym regionie, `wrong_phase`, gdy klient jest ponownie konfigurowany lub gracz zmienia świat, `not_found`, gdy widok jest ukryty podczas zapisu lub odtwarzania, oraz `unsupported` w wywołaniu, które nie ma dostępu do połączenia.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 464 | 1.77 | region, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_sent_chunks(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz w tym regionie. |

Wynik: `bytes`. Wszystkie wartości w kolejności little-endian: rozmiar nagłówka jako `u32` (obecnie 32), zasięg widzenia jako `i32`, uchwyt świata jako `u64`, następnie środek X, środek Z i szerokość jako `i32` oraz 4 bajty zerowe. Po nagłówku następuje jeden bit na chunk, od najniższego bitu każdego bajtu, z dopełnieniem do 8 bajtów: wiersze według X, a w wierszu według Z, od środka minus połowa szerokości zaokrąglona w dół. Ustawiony bit oznacza wysłany chunk. Szerokość 0 oznacza, że widoku jeszcze nie ma. Późniejsza wersja może wydłużyć nagłówek, więc pomiń tyle bajtów, ile podaje. Odczytuje to `SentChunks.read`.

## player_spin_attack

Rozpoczyna atak obrotowy gracza po udanym wywołaniu lub go kończy. Pchnięcie, uniesienie i dźwięk trójzębu są oddzielne. Zwraca `denied` dla obserwatora lub gracza, który na czymś jedzie.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 474 | 1.85 | region, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_spin_attack(uint64_t ctx, uint64_t player, int32_t ticks, float damage, const uint8_t* item_ptr, size_t item_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Żywy gracz w tym regionie. |
| `ticks` | `i32` | Czas trwania w tickach, od 1 do 1200, lub 0, aby zakończyć trwający atak. |
| `damage` | `f32` | Skończone, nieujemne obrażenia podstawowe przed uwzględnieniem odnowienia i innych modyfikatorów. |
| `item` | `bytes` | Stos NBT jako oddzielna broń lub pusty ciąg bajtów dla ataku bez broni. |

W razie powodzenia zwraca 0.

## player_teleport_request

Zleca teleportację gracza, gdy docelowe chunki będą gotowe. Wymaga subskrypcji `player_teleport_result`. Żądanie czeka na barierę także w tym samym regionie. Poza własnym wywołaniem lub bez subskrypcji zwraca `wrong_phase`, a przy 8 podróżach oczekujących dla tego gracza lub 256 na serwerze (łącznie dla wszystkich wtyczek) `budget_exceeded`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 479 | 1.89 | region, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_teleport_request(uint64_t ctx, uint64_t player, const uint8_t* to_ptr, size_t to_len, int64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz w tym regionie. |
| `to` | [`layout:Location`](types.md#location) | Bezwzględne miejsce docelowe. |

Wynik: `i64`. Dodatni numer żądania. Jeszcze nie potwierdza dotarcia do celu.

## player_reconfigure

Prosi o ponowną konfigurację gracza będącego w grze. Wymaga też `modded_clients`. W najbliższym punkcie synchronizacji ticku liczy się pierwsze żądanie dla danego gracza. Po synchronizacji rejestrów uruchamia się tylko wybrane zadanie tej wtyczki. W jego sieciowym wywołaniu zwrotnym użyj `config_task_finish`, aby wznowić grę lub odrzucić klienta. Powodzenie oznacza umieszczenie żądania w kolejce. Zwraca `conflict` dla zajętego gracza, `unsupported` dla klienta tłumaczonego lub połączonego przez bramę oraz podczas nagrywania, `denied` dla zadania innej wtyczki i `wrong_phase` dla gracza, który nie żyje lub jest już konfigurowany.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 484 | 1.100 | region, server, live | `player_admin` | `modded_clients` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_reconfigure(uint64_t ctx, uint64_t player, uint64_t task);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz w tym regionie. |
| `task` | [`handle:config_task`](README.md#handles) | Zadanie konfiguracji zarejestrowane przez tę wtyczkę. |

W razie powodzenia zwraca 0.

## player_ally_rules

Odczytuje tymczasowe reguły sojuszu tej wtyczki dla gracza, uwzględniając zmiany w bieżącym wywołaniu.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 493 | 1.112 | region, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_ally_rules(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz w tym regionie. |

Wynik: `bytes`. Tag złożony NBT w formacie sieciowym z tagiem złożonym dla każdego klucza reguły, który zawiera `team`. Kolejne wersje mogą dodać pola.

## player_set_ally_rule

Dodaje lub zastępuje regułę gracza. Dopóki wskazana drużyna istnieje, jej moby i stojaki na zbroję są uznawane za sojuszników. Przynależność do drużyny i PvP pozostają bez zmian. Piąty klucz łącznie dla wszystkich wtyczek zwraca `budget_exceeded`. Kolejne wersje mogą pozwolić na więcej. Reguły wygasają po rozłączeniu gracza, wyłączeniu lub przeładowaniu wtyczki albo ponownym uruchomieniu serwera.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 494 | 1.112 | region, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_set_ally_rule(uint64_t ctx, uint64_t player, const uint8_t* key_ptr, size_t key_len, const uint8_t* team_ptr, size_t team_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz w tym regionie. |
| `key` | `str` | Klucz w przestrzeni nazw tej wtyczki, do 128 bajtów. |
| `team` | `str` | Nazwa drużyny do 128 bajtów: litery ASCII, cyfry, kropki, podkreślenia, łączniki lub plusy, tak jak w `/team add`. |

W razie powodzenia zwraca 0.

## player_remove_ally_rule

Usuwa jedną regułę tej wtyczki dla gracza. Jeśli klucz nie istnieje, nic się nie zmienia.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 495 | 1.112 | region, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_remove_ally_rule(uint64_t ctx, uint64_t player, const uint8_t* key_ptr, size_t key_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz w tym regionie. |
| `key` | `str` | Klucz w przestrzeni nazw tej wtyczki, do 128 bajtów. |

W razie powodzenia zwraca 0.

## player_change_server

Przenosi gracza na inny serwer sieci w ramach istniejącego połączenia. Zlecenie trafia do kolejki. Po zakończeniu funkcji obsługi lub funkcji zwrotnej, która zleciła przeniesienie, wywoływane jest `player_change_server`, a anulowanie odrzuca zlecenie. Gracz gra tutaj dalej, dopóki drugi serwer nie ma dla niego miejsca. Jeśli go nie ma, gracz zostaje i dowiaduje się z czatu dlaczego. Zwraca `not_found` dla serwera spoza sieci, `bad_argument` dla tego serwera i `denied` w funkcji obsługi `player_transfer` lub `player_change_server`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 511 | 1.136 | region, server, live | `player_admin` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_change_server(uint64_t ctx, uint64_t player, const uint8_t* server_ptr, size_t server_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz w tym regionie. |
| `server` | `str` | ID serwera w `network.toml`. |

W razie powodzenia zwraca 0.

## player_menu_view

Odczytuje zatwierdzony stan menu podczas wywołania regionu lub serwera z dostępem do ekwipunku. Zwraca `wrong_phase` podczas tury moba, gdy obsługa kliknięcia lub receptury zajmuje menu, gdy wymagane encje są niedostępne lub gdy usługa, dostawca albo `mob_ai` odczytuje śledzony widok. Zwraca `denied` dla nieśledzonego widoku lub widoku innej wtyczki, `conflict` dla nieprawidłowego pojemnika lub takiego, któremu dodano `LootTable`, `unsupported` dla ekranu instancji działającej na żywo i `budget_exceeded` powyżej 1 MiB.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 526 | 1.147 | region, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_menu_view(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz w tym regionie. |

Wynik: `bytes`. Bezimienny złożony znacznik NBT. Oprócz opcjonalnego stosu `carried` zawiera `viewer` (Long), `serial` (Long), `window` (Int), `state` (Int), `menu` (String), `size` (Int). Znacznik `contents` używa indeksów dziesiętnych i pomija puste miejsca. Dodatkowe pola zależą od menu. Odczytuje go `MenuView.read`. Dodatkowe pola tworzą jedną z tych grup (`view` + `revision` (Long), `furnace` (IntArray), `brewing` (IntArray), `selected` (Int) + `choices` (List<String>), `hint` + `active` (Int) + `offers` (List<Compound>)). `menu` zawiera identyfikator menu, `mount` dla wierzchowca lub `inventory` dla siatki wytwarzania gracza. Wytwarzacz ma tu dziewięć pól wejściowych bez pola wyniku. W późniejszych wersjach mogą pojawić się dodatkowe pola.

## player_sound_with

Jak `player_sound` z opcjami odtwarzania. Pakiet zawiera stały zasięg. Serwer wysyła go do odbiorcy niezależnie od odległości.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 532 | 1.151 | region, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_sound_with(uint64_t ctx, uint64_t player, const uint8_t* sound_ptr, size_t sound_len, uint32_t category, const uint8_t* at_ptr, size_t at_len, float volume, float pitch, const uint8_t* options_ptr, size_t options_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz. |
| `sound` | `str` | Identyfikator dźwięku, np. `minecraft:entity.enderman.teleport`. |
| `category` | [`enum:SoundCategory`](types.md#soundcategory) | Suwak regulujący głośność tego dźwięku. |
| `at` | [`layout:Vec3`](types.md#vec3) | Pozycja w świecie gracza. |
| `volume` | `f32` | Głośność. Wartość 1 oznacza normalną głośność. |
| `pitch` | `f32` | Wysokość dźwięku. Wartość 1 oznacza normalną wysokość. |
| `options` | [`layout:SoundOptions`](types.md#soundoptions) | Opcjonalne ustawienia wariantu, kodowania i zasięgu dźwięku. Nieużywane pola ustaw na zero. |

W razie powodzenia zwraca 0.

## player_sky

Odczytuje czas i pogodę ustawione dla gracza wraz z oczekującymi zmianami z tego wywołania. Osobisty czas dotyczy tylko domyślnego zegara. Gracz z innego regionu daje `out_of_region`. Późniejsze wersje mogą dodać kolejne wartości `mode` i `weather`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 536 | 1.153 | region, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_sky(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz w tym regionie. |

Wynik: `bytes`. Złożony znacznik NBT zawierający `mode` i `ticks` z `player_set_time`, `weather` z `player_set_weather` (liczby całkowite) i `has_weather` (bajt). Jeśli istnieje domyślny zegar, `clock` zawiera `name`, `ticks`, `fraction` i `rate` w postaci wysyłanej przez serwer.

## player_profile_by_name

Kolejkuje wyszukanie profilu po nazwie konta. Najpierw zasubskrybuj `player_profile_result`. Zapytania są niedostępne w dostawcach, obsłudze usług, podpowiedziach poleceń, instancjach live i `server_stopping` oraz podczas wyładowywania wtyczki.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 557 | 1.160 | global, server, live | `net_http` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_profile_by_name(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint32_t cache_only, int64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `name` | `str` | Od jednego do szesnastu znaków ASCII, tylko litery, cyfry i podkreślenia. Wyszukiwanie po nazwie może odczytać ważne powiązanie z UUID. Nie tworzy tożsamości offline ani nie zmienia zapisanych użytkowników czy ich kolejności według ostatniego użycia. |
| `cache_only` | `bool` | Sprawdź tylko pamięć podręczną. Nie wysyłaj żądania sieciowego. |

Wynik: `i64`. Dodatni numer zwrócony przez zapytanie.

## player_profile_by_uuid

Kolejkuje wyszukanie profilu po UUID. Najpierw zasubskrybuj `player_profile_result`. Zapytania są niedostępne w dostawcach, obsłudze usług, podpowiedziach poleceń, instancjach live i `server_stopping` oraz podczas wyładowywania wtyczki.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 558 | 1.160 | global, server, live | `net_http` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_profile_by_uuid(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len, uint32_t cache_only, int64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | UUID konta. |
| `cache_only` | `bool` | Sprawdź tylko pamięć podręczną. Nie wysyłaj żądania sieciowego. |

Wynik: `i64`. Dodatni numer zwrócony przez zapytanie.

## player_advancement

Odczytuje obecny stan gracza w jednym postępie. W wywołaniu na żywo obejmuje to, co samo wywołanie właśnie zaliczyło lub cofnęło. Zwraca `bad_argument` dla błędnie sformatowanego identyfikatora, `not_found` dla nieznanego postępu, `budget_exceeded` powyżej 1 MiB oraz `unsupported` w wywołaniu bez dostępu do połączenia gracza.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 588 | 1.171 | region, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_advancement(uint64_t ctx, uint64_t player, const uint8_t* id_ptr, size_t id_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz w tym regionie. |
| `id` | `str` | Identyfikator postępu. Domyślna przestrzeń nazw to `minecraft`. |

Wynik: `bytes`. Nienazwany tag złożony NBT z ciągiem znaków `id`, flagą bajtową `done` i listą `criteria`. Każde kryterium to tag złożony z ciągiem znaków `name` i, jeśli gracz je ma, wartością long `obtained` w milisekundach od 1970 roku UTC. Gra zapisuje pełne sekundy, więc milisekundy znikają po ponownym wczytaniu stanu. Późniejsze wersje mogą dodać pola.

## player_send_to

Wysyła graczowi online, wskazanemu przez UUID, wiadomość systemową lub wyświetla wiersz tekstu nad paskiem szybkiego dostępu, niezależnie od tego, w którym świecie się znajduje. Wiadomość zostaje wysłana po pomyślnym zakończeniu wywołania. Jeśli gracz nie jest online lub właśnie wychodzi, funkcja zwraca 0 bez błędu, więc gracz, który wyszedł, nie spowoduje niepowodzenia handlera. Wartość 1 oznacza, że wiadomość trafiła do kolejki, a nie że gracz ją otrzymał.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 616 | 1.186 | region, global, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_send_to(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len, const uint8_t* text_ptr, size_t text_len, uint32_t overlay);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | UUID gracza. |
| `text` | `bytes` | Wiadomość jako komponent tekstowy NBT. |
| `overlay` | `bool` | Czy wyświetlić wiadomość nad paskiem szybkiego dostępu zamiast na czacie. |

Zwraca 1 dla odpowiedzi twierdzącej i 0 dla przeczącej.

## players_known

Wszyscy, którzy mają zapisane dane na tym serwerze, niezależnie od tego, czy są online. Funkcja odczytuje nazwy plików, więc służy do list, o które ktoś poprosił, a nie do użycia w każdym ticku. Gracza, który jest tu po raz pierwszy, nie ma na liście, dopóki nie zostanie zapisany.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1514 | 1.900 | server | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_players_known(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Wynik: `bytes`. Lista NBT złożonych tagów z `uuid` i `seen`, czyli czasem ostatniego zapisu w milisekundach od 1970 roku.

## player_advancement_read

Jak daleko gracz jest z postępem, z uwzględnieniem tego, co przyznało i odebrało to wywołanie. Zwraca `not_found`, jeśli nie ma postępu o tym ID.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1520 | 1.900 | server | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_advancement_read(uint64_t ctx, uint64_t player, const uint8_t* id_ptr, size_t id_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz. |
| `id` | `str` | ID postępu. Domyślna przestrzeń nazw to `minecraft`. |

Wynik: `bytes`. Złożony tag NBT z `done` i `criteria`, czyli złożonym tagiem spełnionych kryteriów według nazwy, każde z czasem w milisekundach od 1970 roku.

## player_advancement_change

Przyznaje graczowi jedno kryterium postępu lub je odbiera. Ostatnie brakujące kryterium kończy postęp, z nagrodami i wiadomością. Zwraca `not_found`, jeśli nie ma postępu o tym ID.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1521 | 1.900 | server | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_advancement_change(uint64_t ctx, uint64_t player, const uint8_t* id_ptr, size_t id_len, const uint8_t* criterion_ptr, size_t criterion_len, uint32_t grant, uint32_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz. |
| `id` | `str` | ID postępu. Domyślna przestrzeń nazw to `minecraft`. |
| `criterion` | `str` | Nazwa kryterium. |
| `grant` | `bool` | Czy je przyznać. |

Wynik: `bool`. Czy to coś zmienia: false dla kryterium, którego postęp nie ma, które gracz już ma lub którego nie ma przy odbieraniu.

## player_select_slot

Zmienia slot paska szybkiego dostępu trzymany przez gracza.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1534 | 1.900 | server | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_select_slot(uint64_t ctx, uint64_t player, int32_t slot);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz. |
| `slot` | `i32` | Slot od 0 do 8. |

W razie powodzenia zwraca 0.

## player_cooldown

Jak długo gracz musi czekać, aby ponownie użyć grupy przedmiotów.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1535 | 1.900 | server | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_cooldown(uint64_t ctx, uint64_t player, const uint8_t* group_ptr, size_t group_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz. |
| `group` | `str` | Grupa: ID przedmiotu lub ta z jego `use_cooldown`. |

Zwraca liczbę elementów. Liczba ticków, 0, jeśli nie musi czekać.

## player_set_cooldown

Ustawia, jak długo gracz musi czekać, aby ponownie użyć grupy przedmiotów.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1536 | 1.900 | server | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_set_cooldown(uint64_t ctx, uint64_t player, const uint8_t* group_ptr, size_t group_len, int32_t ticks);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz. |
| `group` | `str` | Grupa: ID przedmiotu lub ta z jego `use_cooldown`. |
| `ticks` | `i32` | Liczba ticków lub 0, aby zakończyć oczekiwanie. |

W razie powodzenia zwraca 0.

## recipe_book_read

Receptury w książce receptur gracza.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1546 | 1.900 | server | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_recipe_book_read(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz. |

Wynik: `bytes`. Lista NBT z ID każdej z nich, w kolejności dodania.

## recipe_book_change

Dodaje receptury do książki receptur gracza lub je z niej usuwa. ID, którym nie odpowiada żadna receptura, są pomijane.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1547 | 1.900 | server | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_recipe_book_change(uint64_t ctx, uint64_t player, const uint8_t* recipes_ptr, size_t recipes_len, uint32_t learn, int32_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz. |
| `recipes` | `bytes` | Lista NBT z ID receptur. |
| `learn` | `bool` | Czy je dodać. |

Wynik: `i32`. Ilu receptur dotyczyła zmiana.

## player_add

Tworzy gracza bez klienta. Jest on na liście graczy i w świecie jak każdy inny, a przy wyjściu jego dane są zapisywane. Za każdym razem zaczyna od nowa, bez zapisanych danych poza statystykami i postępami. Wlicza się do `max-players`, ale zmieści się także na pełnym serwerze. Wtyczka przekazuje mu ticki, ruchy i kliknięcia przez `entity_act` i w ten sam sposób każe mu wyjść, jak opisuje przewodnik o graczach. Gracz wychodzi też razem z wtyczką oraz przed restartem na gorąco. Wszyscy widzą, że dołącza, a `player_join` następuje po zakończeniu wywołania. Nie ma logowania, więc nie są sprawdzane ani bany, ani biała lista. Zwraca `conflict`, gdy gracz o tym UUID jest online lub ma je jakiś byt, `budget_exceeded` powyżej 1000 takich graczy oraz `wrong_phase` w obsłudze większości zdarzeń i dla wtyczki natywnej. Powód podaje `last_error`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1666 | 1.900 | server | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_add(uint64_t ctx, uint64_t world, const uint8_t* uuid_ptr, size_t uuid_len, const uint8_t* name_ptr, size_t name_len, const uint8_t* with_ptr, size_t with_len, uint64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat, w którym pojawi się gracz. |
| `uuid` | [`layout:Uuid`](types.md#uuid) | UUID gracza. |
| `name` | `str` | Nazwa gracza, od 1 do 16 znaków. |
| `with` | `bytes` | Złożony tag NBT: `at`, czyli pozycja jako trzy liczby double, oraz w razie potrzeby `yaw` i `pitch` jako liczby float, `textures` i `signature` skórki w postaci podawanej przez Mojang, `options`, czyli złożony tag z danymi czynności `options`, a także `address` i `port`, które `get_client` poda potem jako miejsce, z którego łączy się gracz. |

Wynik: [`handle:player`](README.md#handles). Gracz.
